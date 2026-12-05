#!/usr/bin/env node
// WP-12: crawl a running (built) storefront from / and /ne, follow every internal
// href, and report every 4xx/5xx with the pages that link to it. LOCAL ONLY.
//
//   node scripts/crawl-links.mjs [BASE] [--queries]   # default http://localhost:3980
//
// Query strings are dropped (every distinct path is visited once); --queries keeps them,
// which follows every filter, sort and page combination (about 30,000 URLs, 8 minutes).
//
// Skips the admin (/sysuser), API routes, Next internals, mailto:, tel:, wa.me and
// other hosts. Exit code 1 when any internal link answers 4xx/5xx.

const KEEP_QUERIES = process.argv.includes("--queries");
const BASE = (process.argv.slice(2).find((a) => !a.startsWith("--")) ?? process.env.BASE ?? "http://localhost:3980").replace(/\/$/, "");
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error(`Refusing to crawl ${BASE}: local servers only.`);
  process.exit(2);
}
const SKIP = /^\/(sysuser|api|_next|upload|\.well-known)(\/|$)/;
const STATIC = /\.(png|jpe?g|webp|gif|svg|ico|pdf|mp3|m4a|mp4|xml|txt|css|js|json|woff2?)(\?|$)/i;

const seen = new Map(); // path -> status
const linkedFrom = new Map(); // path -> Set(path)
const queue = ["/", "/ne"];
const enqueue = (path, from) => {
  if (!linkedFrom.has(path)) linkedFrom.set(path, new Set());
  linkedFrom.get(path).add(from);
  if (!seen.has(path) && !queue.includes(path)) queue.push(path);
};

function hrefsOf(html) {
  return [...html.matchAll(/<a\s[^>]*?href="([^"]*)"/gi)].map((m) => m[1].replace(/&amp;/g, "&"));
}

function normalise(href, from) {
  if (!href || href.startsWith("#") || /^(mailto:|tel:|javascript:|whatsapp:)/i.test(href)) return null;
  let u;
  try {
    u = new URL(href, `${BASE}${from}`);
  } catch {
    return null;
  }
  if (u.origin !== BASE) return null; // external (and the production host in absolute links is out of scope)
  const path = u.pathname.replace(/(.)\/$/, "$1") + (KEEP_QUERIES ? u.search : "");
  if (SKIP.test(u.pathname)) return null;
  return path;
}

async function visit(path) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, { redirect: "manual", headers: { accept: "text/html" } });
  } catch (e) {
    seen.set(path, `ERR ${e.message}`);
    return;
  }
  seen.set(path, res.status);
  if (res.status >= 300 && res.status < 400) {
    const to = normalise(res.headers.get("location") ?? "", path);
    if (to) enqueue(to, path);
    return;
  }
  if (res.status !== 200 || STATIC.test(path)) return;
  if (!(res.headers.get("content-type") ?? "").includes("text/html")) return;
  const html = await res.text();
  for (const h of hrefsOf(html)) {
    const p = normalise(h, path);
    if (p && !STATIC.test(p)) enqueue(p, path);
  }
}

const workers = Array.from({ length: 4 }, async () => {
  while (true) {
    const path = queue.shift();
    if (path === undefined) {
      // another worker may still add links: wait briefly, then stop when the queue stays empty
      await new Promise((r) => setTimeout(r, 400));
      if (queue.length === 0) return;
      continue;
    }
    if (seen.has(path)) continue;
    seen.set(path, "…");
    await visit(path);
  }
});
await Promise.all(workers);

const bad = [...seen].filter(([, s]) => typeof s !== "number" || s >= 400);
const byStatus = {};
for (const [, s] of seen) byStatus[s] = (byStatus[s] ?? 0) + 1;
console.log(`crawled ${seen.size} internal URLs:`, JSON.stringify(byStatus));
for (const [p, s] of bad) {
  console.log(`  ${s}  ${p}  <- ${[...(linkedFrom.get(p) ?? [])].slice(0, 3).join(", ")}`);
}
console.log(bad.length ? `${bad.length} broken internal link(s)` : "no broken internal links");
process.exit(bad.length ? 1 : 0);
