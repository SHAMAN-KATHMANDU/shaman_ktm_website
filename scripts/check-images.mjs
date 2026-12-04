#!/usr/bin/env node
// WP-12: image audit of storefront pages (local server only).
//   node scripts/check-images.mjs [BASE]
// Every <img> must come from next/image (srcset + sizes), carry width and height or be a
// "fill" image inside a sized frame, and only the few images above the fold may be eager.
const BASE = (process.argv[2] ?? "http://localhost:3980").replace(/\/$/, "");
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) process.exit(2);
const get = async (p) => (await fetch(`${BASE}${p}`)).text();
const home = await get("/");
const products = await get("/products");
const first = (h, prefix) => h.match(new RegExp(`href="${prefix}/([^"/?#]+)"`))?.[1];
const routes = ["/", "/ne", "/products", `/products/${first(products, "/products")}`, `/collections/${first(home, "/collections")}`, "/energy", "/stories", "/contact", "/bundles"];
const MAX_EAGER = 8;
let bad = 0;
for (const r of routes) {
  const html = await get(r);
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  const problems = [];
  let eager = 0;
  for (const tag of imgs) {
    const fill = /data-nimg="fill"/.test(tag);
    const sized = /\bwidth="\d+"/.test(tag) && /\bheight="\d+"/.test(tag);
    if (/facebook\.com\/tr/.test(tag)) continue; // the noscript pixel
    if (!/loading="lazy"/.test(tag) && !/shaman_gold_icon/.test(tag)) eager++; // no loading attribute = eager (what priority renders)
    if (!/srcSet=/.test(tag)) problems.push(`no srcset: ${tag.slice(0, 90)}`);
    if (!fill && !sized) problems.push(`no width/height: ${tag.slice(0, 90)}`);
    if (/alt=""/.test(tag) === false && !/alt="/.test(tag)) problems.push(`no alt: ${tag.slice(0, 90)}`);
  }
  if (eager > MAX_EAGER) problems.push(`${eager} eager images (limit ${MAX_EAGER})`);
  if (problems.length) bad++;
  console.log(`${problems.length ? "FAIL" : "PASS"}  ${r}  ${imgs.length} images, ${eager} eager${problems.length ? "\n    " + problems.slice(0, 5).join("\n    ") : ""}`);
}
process.exit(bad ? 1 : 0);
