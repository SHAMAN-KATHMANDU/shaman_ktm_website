#!/usr/bin/env node
// WP-12: brand voice 9.11 on the RENDERED pages: title at most 60 characters, description at
// most 155, for every category, collection, service, story and CMS page, a sample of products,
// and the fixed pages, in English and Nepali (local server only).
//   node scripts/check-seo-lengths.mjs [BASE]
// A value that comes from a CMS SEO field is used as typed, so an over-length one is listed
// for the owner (not a code failure). A value built by a template or fallback must fit.
const BASE = (process.argv[2] ?? "http://localhost:3980").replace(/\/$/, "");
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) process.exit(2);
const text = async (p) => (await fetch(`${BASE}${p}`)).text();
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

const routes = new Set(["/", "/products", "/energy", "/stories", "/bundles", "/contact", "/wholesale", "/pages/about", "/pages/faq", "/pages/privacy", "/pages/terms", "/search", "/cart"]);
// Slugs come from the links of the index pages.
const hrefs = new Set();
for (const idx of ["/", "/products", "/energy", "/stories", "/collections/" + "x"]) {
  for (const m of (await text(idx)).matchAll(/href="(\/(?:categories|collections|energy|stories|products)\/[^"/?#]+)"/g)) hrefs.add(m[1]);
}
let nProducts = 0;
for (const h of [...hrefs]) {
  if (h.startsWith("/products/")) {
    if (nProducts++ % 4 !== 0) continue; // a quarter of the products
  }
  routes.add(h);
}

let checked = 0;
const over = [];
for (const r of routes) {
  for (const locale of ["en", "ne"]) {
    const path = locale === "ne" ? (r === "/" ? "/ne" : `/ne${r}`) : r;
    const res = await fetch(`${BASE}${path}`);
    if (res.status !== 200) continue;
    const html = await res.text();
    const head = html.slice(0, html.indexOf("</head>"));
    const title = decode(head.match(/<title>([^<]*)<\/title>/)?.[1] ?? "");
    const desc = decode(head.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "");
    checked++;
    if (title.length > 60) over.push({ path, field: "title", len: title.length, value: title });
    if (desc.length > 155) over.push({ path, field: "description", len: desc.length, value: desc });
  }
}
console.log(`checked ${checked} rendered pages (${routes.size} routes x 2 languages)`);
for (const o of over) console.log(`OVER ${o.field} ${o.len}  ${o.path}\n     ${o.value}`);
console.log(over.length ? `${over.length} value(s) over the limit` : "all titles at most 60 and descriptions at most 155");
process.exit(over.length ? 1 : 0);
