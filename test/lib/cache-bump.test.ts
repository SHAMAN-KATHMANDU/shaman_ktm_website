// WP-12: a save must show on the very next request. `revalidateTag(tag, "max")`
// is stale-while-revalidate (the first read after a save still got the old page),
// so every save expires the tag at once.

import { beforeEach, describe, expect, it, vi } from "vitest";

const { revalidateTag, product } = vi.hoisted(() => ({
  revalidateTag: vi.fn(),
  product: { findFirst: vi.fn() },
}));
vi.mock("next/cache", () => ({ revalidateTag }));
vi.mock("@/lib/auth/guard", () => ({ adminGuard: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { product, collection: {}, category: {} } }));

import { bumpTags } from "@/lib/api/server/respond";
import { CACHE_TAGS } from "@/lib/api/server/tags";
import { slugExists } from "@/lib/slug-guard";

describe("bumpTags", () => {
  beforeEach(() => vi.clearAllMocks());

  it("expires every tag immediately, never stale-while-revalidate", () => {
    bumpTags(CACHE_TAGS.products, CACHE_TAGS.homepage);
    expect(revalidateTag).toHaveBeenCalledTimes(2);
    for (const call of revalidateTag.mock.calls) expect(call[1]).toEqual({ expire: 0 });
    expect(revalidateTag.mock.calls.map((c) => c[0])).toEqual(["products", "homepage"]);
  });

  it("also forgets what the proxy's slug guard remembers, so a just-published piece is not a 404", async () => {
    product.findFirst.mockResolvedValueOnce(null);
    expect(await slugExists("products", "new-piece")).toBe(false);
    product.findFirst.mockResolvedValueOnce({ id: "p1" });
    bumpTags(CACHE_TAGS.products);
    expect(await slugExists("products", "new-piece")).toBe(true);
  });
});
