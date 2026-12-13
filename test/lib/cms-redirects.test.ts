// SEO audit 2026-12: redirects saved in the admin / MCP were never applied.
import { beforeEach, describe, expect, it, vi } from "vitest";

const findMany = vi.fn();
vi.mock("@/lib/db", () => ({ prisma: { redirect: { findMany } } }));
const { cmsRedirectFor, resetCmsRedirects } = await import("@/lib/cms-redirects");

beforeEach(() => {
  resetCmsRedirects();
  findMany.mockReset();
});

describe("cmsRedirectFor", () => {
  it("finds an enabled redirect, ignoring a trailing slash and case", async () => {
    findMany.mockResolvedValue([{ fromPath: "/collections/new-arrivals", toPath: "/products?sort=newest", statusCode: 308 }]);
    expect(await cmsRedirectFor("/Collections/New-Arrivals/")).toEqual({ to: "/products?sort=newest", status: 308 });
    expect(await cmsRedirectFor("/collections/other")).toBeNull();
  });
  it("reads the table once per minute, not per request", async () => {
    findMany.mockResolvedValue([]);
    await cmsRedirectFor("/a");
    await cmsRedirectFor("/b");
    expect(findMany).toHaveBeenCalledTimes(1);
  });
  it("ignores a redirect to itself and an unknown status code", async () => {
    findMany.mockResolvedValue([
      { fromPath: "/x", toPath: "/x/", statusCode: 308 },
      { fromPath: "/y", toPath: "/z", statusCode: 200 },
    ]);
    expect(await cmsRedirectFor("/x")).toBeNull();
    expect(await cmsRedirectFor("/y")).toEqual({ to: "/z", status: 308 });
  });
  it("serves nothing (never throws) when the database is down", async () => {
    findMany.mockRejectedValue(new Error("down"));
    expect(await cmsRedirectFor("/a")).toBeNull();
  });
});
