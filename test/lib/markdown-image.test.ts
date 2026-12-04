import { describe, it, expect } from "vitest";
import { renderMarkdown } from "@/lib/markdown";

describe("renderMarkdown images", () => {
  it("renders ![alt](url) for site paths and https addresses", () => {
    expect(renderMarkdown("![A bowl](/bowl.png)")).toContain('<img src="/bowl.png" alt="A bowl"');
    expect(renderMarkdown("![x](https://media.example.com/a.jpg)")).toContain('src="https://media.example.com/a.jpg"');
  });

  it("never turns other schemes into an image and still escapes the alt text", () => {
    expect(renderMarkdown("![x](javascript:alert(1))")).not.toContain("<img");
    expect(renderMarkdown('![<b>"hi"</b>](/a.png)')).not.toContain("<b>");
  });

  it("leaves ordinary links alone", () => {
    expect(renderMarkdown("[home](/contact)")).toContain('<a href="/contact"');
  });
});
