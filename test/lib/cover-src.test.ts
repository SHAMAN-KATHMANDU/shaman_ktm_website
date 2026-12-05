import { describe, expect, it } from "vitest";
import { coverSrc } from "@/lib/cover-src";

const BUCKET = "https://ims-shaman-photos.s3.ap-south-1.amazonaws.com";

describe("coverSrc", () => {
  it("serves our bucket as is and local files as paths", () => {
    expect(coverSrc(`${BUCKET}/uploads/a.png`, BUCKET)).toBe(`${BUCKET}/uploads/a.png`);
    expect(coverSrc("/singing%20bowl%201.png", BUCKET)).toBe("/singing%20bowl%201.png");
  });

  it("turns the shop's own domain into the local path", () => {
    expect(coverSrc("https://www.shamankathmandu.com/singing%20bowl%201.png", BUCKET)).toBe(
      "/singing%20bowl%201.png",
    );
  });

  it("leaves out anything next/image would refuse", () => {
    for (const u of ["https://example.invalid/a.png", "//evil.test/a.png", "not a url", "", null, undefined])
      expect(coverSrc(u, BUCKET)).toBeNull();
  });
});
