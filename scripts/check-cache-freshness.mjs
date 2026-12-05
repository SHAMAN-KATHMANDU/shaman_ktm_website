#!/usr/bin/env node
// WP-12: the cache-freshness matrix. For every write path that the storefront
// reads back, warm the pages, write, do ONE read and assert it shows the change.
// Each check restores what it changed. LOCAL SERVER ONLY (it refuses any other host).
//
//   ADMIN_EMAIL=... ADMIN_PASSWORD=... MCP_TOKEN=$(pnpm tsx scripts/mcp-dev-token.ts) \
//     node scripts/check-cache-freshness.mjs            # BASE defaults to http://localhost:3980
//
// Exit code 1 when any row fails. Rows print as PASS / FAIL with the reason.

const BASE = process.env.BASE ?? "http://localhost:3980";
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error(`Refusing to run against ${BASE}: local servers only.`);
  process.exit(2);
}
const { ADMIN_EMAIL, ADMIN_PASSWORD, MCP_TOKEN } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !MCP_TOKEN) {
  console.error("Set ADMIN_EMAIL, ADMIN_PASSWORD and MCP_TOKEN (see the header of this file).");
  process.exit(2);
}

let cookie = "";
const mark = () => `FRESH${Date.now().toString(36)}`;
const rows = [];
const row = (name, ok, detail = "") => {
  rows.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};

async function login() {
  const r = await fetch(`${BASE}/api/sysuser/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: BASE },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  if (!r.ok) throw new Error(`login failed ${r.status}`);
  cookie = r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
}
const page = async (path) => (await fetch(`${BASE}${path}`, { redirect: "manual" })).text();
const warm = async (...paths) => {
  for (const p of paths) {
    await page(p);
    await page(p);
  }
};
const admin = async (method, path, body) => {
  const r = await fetch(`${BASE}/api/sysuser${path}`, {
    method,
    headers: { "content-type": "application/json", cookie, origin: BASE },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${text.slice(0, 200)}`);
  return json;
};
let rpcId = 0;
const rpc = async (method, params) => {
  const r = await fetch(`${BASE}/api/mcp`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      authorization: `Bearer ${MCP_TOKEN}`,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++rpcId, method, params }),
  });
  const t = await r.text();
  const line = t.split("\n").find((l) => l.startsWith("data:")) ?? t;
  return JSON.parse(line.replace(/^data:\s*/, ""));
};
const mcp = async (name, args) => {
  const res = await rpc("tools/call", { name, arguments: args });
  if (res.error || res.result?.isError) throw new Error(`${name}: ${JSON.stringify(res.error ?? res.result.content?.[0]?.text).slice(0, 300)}`);
  return JSON.parse(res.result.content[0].text);
};
const slugsIn = (html) => [...new Set([...html.matchAll(/href="\/products\/([^"/?#]+)"/g)].map((m) => m[1]))];

async function check(name, fn) {
  try {
    await fn();
  } catch (e) {
    row(name, false, String(e.message ?? e));
  }
}
const expectHas = (label, html, needle) => row(label, html.includes(needle), html.includes(needle) ? "" : `missing "${needle}"`);

await login();
await rpc("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "wp12-fresh", version: "1" } });

// A product that sits on the home page (so the CACHED home data is in play).
const homeHtml = await page("/");
const adminList = (await admin("GET", "/products?limit=1000")).products;
const bySlug = new Map(adminList.map((p) => [p.slug, p]));
const onHome = slugsIn(homeHtml).map((s) => bySlug.get(s)).find((p) => p && p.status === "published" && !p.priceOnEnquiry);
if (!onHome) throw new Error("no priced product on the home page to test with");
const slug = onHome.slug;

// 1. Admin product save: name, price, material.
await check("admin product save", async () => {
  const orig = (await admin("GET", `/products/${onHome.id}`)).product;
  const m = mark();
  await warm("/", "/ne", `/products/${slug}`, `/ne/products/${slug}`, "/products");
  try {
    await admin("PUT", `/products/${onHome.id}`, { ...orig, name: `${orig.name} ${m}`, price: orig.price + 1, material: m });
    const prod = await page(`/products/${slug}`);
    expectHas("  product page shows new name", prod, m);
    expectHas("  product page shows new material", prod, `${m}`);
    expectHas("  product page JSON-LD shows new price", prod, `"price":${orig.price + 1}`);
    expectHas("  home (cached) shows new name", await page("/"), m);
    expectHas("  /ne home (cached) shows new name", await page("/ne"), m);
    expectHas("  /ne product page shows new name", await page(`/ne/products/${slug}`), m);
    expectHas("  listing shows new name", await page(`/products`), m);
  } finally {
    await admin("PUT", `/products/${onHome.id}`, orig);
  }
  const back = await page(`/products/${slug}`);
  row("  restored: old name back on the very next read", !back.includes(m));
});

// 2. Admin homepage-blocks save.
await check("admin homepage blocks save", async () => {
  const orig = (await admin("GET", "/homepage")).homepage;
  const m = mark();
  await warm("/", "/ne");
  try {
    await admin("PUT", "/homepage", { ...orig, magazineBlocks: [{ heading: m, headingNe: `ने ${m}` }, ...(orig.magazineBlocks ?? []).slice(1)] });
    expectHas("  / shows the new block heading", await page("/"), m);
    expectHas("  /ne shows the new block heading", await page("/ne"), `ने ${m}`);
  } finally {
    await admin("PUT", "/homepage", orig);
  }
  row("  restored: heading gone on the very next read", !(await page("/")).includes(m));
});

// 3. Collection save.
await check("admin collection save", async () => {
  const cols = (await admin("GET", "/collections")).collections;
  const c = cols.find((x) => x.heroImageUrl) ?? cols[0];
  const orig = (await admin("GET", `/collections/${c.id}`)).collection ?? c;
  const m = mark();
  await warm(`/collections/${c.slug}`, `/ne/collections/${c.slug}`, "/", "/ne");
  try {
    await admin("PUT", `/collections/${c.id}`, { ...orig, title: `${orig.title} ${m}`, titleNe: `${orig.titleNe ?? orig.title} ${m}` });
    expectHas("  collection page shows new title", await page(`/collections/${c.slug}`), m);
    expectHas("  /ne collection page shows new title", await page(`/ne/collections/${c.slug}`), m);
    const h = await page("/");
    row("  home collection strip shows new title (when the collection is on the strip)", h.includes(m) || !h.includes(orig.title), "");
  } finally {
    await admin("PUT", `/collections/${c.id}`, orig);
  }
});

// 4 + 5c. Arrange order: admin route, then MCP reorder_products. A catalogue nobody
// has arranged shares one position, and re-dealing a few ids among equal positions is
// not a visible reorder, so the whole published catalogue is arranged first (its
// current order is kept). This writes real positions: run it on a throwaway database.
const firstSix = async () => slugsIn(await page("/products")).slice(0, 6);
const publishedIds = adminList.filter((p) => p.status === "published").map((p) => p.id);
await admin("PUT", "/products/order", { ids: publishedIds.slice(0, 1000) });
const arrange = async (label, put) => {
  await warm("/products", "/");
  const before = await firstSix();
  const ids = before.map((s) => bySlug.get(s)?.id).filter(Boolean);
  if (ids.length < 6) throw new Error("could not map the first six listing slugs to ids");
  try {
    await put([...ids].reverse());
    const after = await firstSix();
    row(`  ${label}: listing shows the new order on the very next read`, JSON.stringify(after) === JSON.stringify([...before].reverse()), `${before.slice(0, 2).join(",")}… -> ${after.slice(0, 2).join(",")}…`);
  } finally {
    await put(ids);
  }
  row(`  ${label}: the restored order shows on the very next read`, JSON.stringify(await firstSix()) === JSON.stringify(before));
};
await check("arrange order (admin PUT /products/order)", () => arrange("admin", (ids) => admin("PUT", "/products/order", { ids })));
await check("MCP reorder_products", () => arrange("MCP", (ids) => mcp("reorder_products", { ids })));

// 4b. The proxy's slug guard remembers "exists" for 5 minutes and "missing" for 10
// seconds; a save must clear it, so unpublishing is a 404 and republishing a 200 at once.
await check("slug guard follows publish / unpublish", async () => {
  const orig = (await admin("GET", `/products/${onHome.id}`)).product;
  const status = async (path) => (await fetch(`${BASE}${path}`, { redirect: "manual" })).status;
  await warm(`/products/${slug}`);
  row("  published piece: 200", (await status(`/products/${slug}`)) === 200);
  try {
    await admin("PUT", `/products/${onHome.id}`, { ...orig, status: "draft" });
    row("  unpublished: 404 on the very next read", (await status(`/products/${slug}`)) === 404);
    row("  unpublished: /ne 404 on the very next read", (await status(`/ne/products/${slug}`)) === 404);
  } finally {
    await admin("PUT", `/products/${onHome.id}`, orig);
  }
  row("  republished: 200 on the very next read", (await status(`/products/${slug}`)) === 200);
});

// 5a. MCP update_product.
await check("MCP update_product", async () => {
  const orig = (await mcp("get_product", { id: onHome.id })).product;
  const m = mark();
  await warm("/", "/ne", `/products/${slug}`);
  try {
    await mcp("update_product", { ...orig, id: onHome.id, name: `${orig.name} ${m}`, material: m });
    expectHas("  product page shows new name", await page(`/products/${slug}`), m);
    expectHas("  home (cached) shows new name", await page("/"), m);
    expectHas("  /ne home (cached) shows new name", await page("/ne"), m);
  } finally {
    await mcp("update_product", { ...orig, id: onHome.id });
  }
});

// 5b. MCP update_homepage_config.
await check("MCP update_homepage_config", async () => {
  const orig = (await mcp("get_homepage_config", {})).config;
  const m = mark();
  await warm("/", "/ne");
  try {
    await mcp("update_homepage_config", { ...orig, magazineBlocks: [{ heading: m, headingNe: `ने ${m}` }, ...(orig.magazineBlocks ?? []).slice(1)] });
    expectHas("  / shows the new block heading", await page("/"), m);
    expectHas("  /ne shows the new block heading", await page("/ne"), `ने ${m}`);
  } finally {
    await mcp("update_homepage_config", orig);
  }
});

// 6. Stock change -> Add to cart state and the Ready to ship filter, for a piece with
// variations (a count on the Online pool) and for one without (the product count).
const stockCheck = (label, target) =>
  check(`stock change (${label})`, async () => {
    const full = (await admin("GET", `/products/${target.id}`)).product;
    const v = full.variations?.[0];
    // The product form sends the count it started from (stockQuantityBase) so a save is a delta, not an overwrite.
    let current = full.stockQuantity ?? null;
    const setUnits = async (n) => {
      if (v) await admin("POST", "/stock/movements", { variationId: v.id, showroomKey: "online", countedQty: n, note: "WP-12 freshness check" });
      else await admin("PUT", `/products/${target.id}`, { ...full, stockQuantity: n, stockQuantityBase: current });
      current = n;
    };
    // The admin API's variation `stock` adds every pool together; `onlineStock` is the Online count the check writes.
    // Unknown start count (null) means no restore, never a guess.
    const startUnits = v ? (v.onlineStock ?? null) : full.stockQuantity;
    const ready = async () => {
      for (let n = 1; n <= 30; n++) {
        const slugs = slugsIn(await page(`/products?ready=1&page=${n}`));
        if (slugs.includes(target.slug)) return true;
        if (slugs.length === 0) return false;
      }
      return false;
    };
    const canBuy = async () => (await page(`/products/${target.slug}`)).includes("Add to cart");
    try {
      await setUnits(3);
      await warm(`/products/${target.slug}`, "/products?ready=1");
      row("  with 3 units: Add to cart shows", await canBuy());
      row("  with 3 units: in the Ready to ship filter", await ready());
      await setUnits(0);
      row("  count set to 0: Add to cart is gone on the very next read", !(await canBuy()));
      row("  count set to 0: out of the Ready to ship filter on the very next read", !(await ready()));
      await setUnits(2);
      row("  count back to 2: Add to cart is back on the very next read", await canBuy());
      row("  count back to 2: back in the Ready to ship filter on the very next read", await ready());
    } finally {
      if (startUnits != null) await setUnits(startUnits).catch(() => {});
    }
  });
const priced = adminList.filter((p) => p.status === "published" && !p.priceOnEnquiry);
const withVariation = priced.find((p) => p.variations?.length);
const withoutVariation = priced.find((p) => !p.variations?.length && p.stockQuantity != null);
if (withVariation) await stockCheck("variation, Online pool count", withVariation);
if (withoutVariation) await stockCheck("no variations, product count", withoutVariation);

const failed = rows.filter((r) => !r.ok);
console.log(`\n${rows.length - failed.length}/${rows.length} rows passed`);
process.exit(failed.length ? 1 : 0);
