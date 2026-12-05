#!/usr/bin/env node
// WP-12: the <head> of every kind of storefront page, English and Nepali.
//   node scripts/check-seo-head.mjs [BASE]      # default http://localhost:3980 (local only)
// For each route and locale it checks: html lang, a title and a description inside
// <head>, a canonical with the locale prefix, hreflang alternates (en, ne, x-default)
// pointing both ways, and JSON-LD that parses. A /ne page whose title is still English
// is reported as "English content" (a Nepali title needs Nepali content: D-111), not as
// a markup failure.

const BASE = (process.argv[2] ?? "http://localhost:3980").replace(/\/$/, "");
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error("local servers only");
  process.exit(2);
}
const get = async (p) => (await fetch(`${BASE}${p}`, { redirect: "manual" })).text();
const first = (html, re) => html.match(re)?.[1];
const slugOf = (html, prefix) => first(html, new RegExp(`href="${prefix}/([^"/?#]+)"`));

const products = await get("/products");
const stories = await get("/stories");
const energy = await get("/energy");
const home = await get("/");
const routes = [
  "/",
  "/products",
  `/products/${slugOf(products, "/products")}`,
  `/collections/${slugOf(home, "/collections")}`,
  `/categories/${slugOf(products, "/categories")}`,
  "/energy",
  `/energy/${slugOf(energy, "/energy")}`,
  "/stories",
  `/stories/${slugOf(stories, "/stories")}`,
  "/bundles",
  "/contact",
  "/wholesale",
  "/pages/about",
  "/pages/faq",
  "/pages/privacy",
  "/pages/terms",
  "/search",
  "/cart",
].filter((r) => !r.includes("undefined"));

let bad = 0;
const rows = [];
for (const route of routes) {
  for (const locale of ["en", "ne"]) {
    const path = locale === "ne" ? (route === "/" ? "/ne" : `/ne${route}`) : route;
    const res = await fetch(`${BASE}${path}`, { redirect: "manual" });
    const html = await res.text();
    const headEnd = html.indexOf("</head>");
    const head = headEnd > 0 ? html.slice(0, headEnd) : "";
    const lang = first(html, /<html[^>]*\slang="([^"]+)"/);
    const title = first(head, /<title>([^<]*)<\/title>/);
    const desc = first(head, /<meta name="description" content="([^"]*)"/);
    const canonical = first(head, /<link rel="canonical" href="([^"]*)"/);
    const alts = Object.fromEntries([...head.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    const barePath = route === "/" ? "" : route;
    const problems = [];
    if (res.status !== 200) problems.push(`status ${res.status}`);
    // A noindex page (cart, search) needs no canonical or hreflang.
    const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);
    if (lang !== locale) problems.push(`lang=${lang}`);
    if (!title) problems.push("no <title> in head");
    if (!desc && !noindex) problems.push("no description in head");
    const wantCanon = locale === "ne" ? `/ne${barePath}` : barePath;
    if (!noindex && (!canonical || !canonical.endsWith(wantCanon || ""))) problems.push(`canonical=${canonical}`);
    if (!noindex) {
      if (!alts.en?.endsWith(barePath) || !alts.ne?.endsWith(`/ne${barePath}`) || !alts["x-default"]) problems.push(`hreflang=${JSON.stringify(alts)}`);
    }
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    for (const j of ld) {
      try {
        JSON.parse(j.replace(/\\u003c/g, "<"));
      } catch {
        problems.push("JSON-LD does not parse");
      }
    }
    const englishTitleOnNe = locale === "ne" && title && !/[ऀ-ॿ]/.test(title);
    rows.push({ path, ok: problems.length === 0, note: englishTitleOnNe ? "English content in the title (no Nepali content yet)" : "", problems });
    if (problems.length) bad++;
  }
}
for (const r of rows) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.path}${r.note ? "   [" + r.note + "]" : ""}${r.problems.length ? "   " + r.problems.join("; ") : ""}`);
console.log(`\n${rows.length - bad}/${rows.length} pages have a complete head`);
process.exit(bad ? 1 : 0);
