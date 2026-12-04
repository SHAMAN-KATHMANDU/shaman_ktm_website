import { describe, expect, it } from "vitest";
import { buildConciergeMessage, conciergeNumber, whatsappLink } from "@/lib/concierge";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { BANNED_WORDS } from "@/lib/brand-voice/check";

const en = getDictionary("en").product;
const ne = getDictionary("ne").product;
const labels = (p: typeof en) => ({
  greeting: p.msgReserve,
  price: p.msgPrice,
  priceOnEnquiry: p.msgPriceOnEnquiry,
  sku: p.msgSku,
  showroom: p.msgShowroom,
});
const base = {
  labels: labels(en),
  name: "Singing Bowl, Brass",
  url: "https://www.shamankathmandu.com/products/singing-bowl",
};

describe("concierge message", () => {
  it("names the piece, its absolute URL and the NPR price", () => {
    const msg = buildConciergeMessage({ ...base, price: 4500 });
    expect(msg.split("\n")).toEqual([
      "Hello, I would like to reserve this piece: Singing Bowl, Brass",
      "https://www.shamankathmandu.com/products/singing-bowl",
      "Price: NPR 4,500",
    ]);
    expect(new URL(msg.split("\n")[1]).host).toBe("www.shamankathmandu.com");
  });

  it("uses the enquiry wording when there is no price to show", () => {
    expect(buildConciergeMessage({ ...base, price: "enquiry" })).toContain("Price: price on enquiry");
  });

  it("adds the SKU line only when one is passed (unique), and the showroom only when chosen", () => {
    expect(buildConciergeMessage({ ...base, price: 100 })).not.toMatch(/SKU|showroom/i);
    const msg = buildConciergeMessage({ ...base, price: 100, sku: "SB-01", showroomName: "Thamel" });
    expect(msg).toContain("SKU: SB-01");
    expect(msg.endsWith("Preferred showroom: Thamel")).toBe(true);
  });

  it("panel messages carry no price or SKU", () => {
    const msg = buildConciergeMessage({ ...base, labels: { ...base.labels, greeting: en.msgViewing } });
    expect(msg).toBe(
      "Hello, I would like to book a private viewing of: Singing Bowl, Brass\nhttps://www.shamankathmandu.com/products/singing-bowl",
    );
  });

  it("is built in Nepali from the Nepali strings", () => {
    const msg = buildConciergeMessage({ ...base, labels: labels(ne), price: 4500, showroomName: "Thamel" });
    expect(msg).toContain("आरक्षित");
    expect(msg).toContain("मूल्य: NPR 4,500");
    expect(msg).toContain("रुचाएको शोरुम: Thamel");
  });
});

describe("concierge number and link", () => {
  it("uses the showroom's WhatsApp, else the main number, digits only", () => {
    expect(conciergeNumber("9779820151135", { whatsapp: "+977 98-1111-2222" })).toBe("9779811112222");
    expect(conciergeNumber("9779820151135", null)).toBe("9779820151135");
    expect(conciergeNumber("9779820151135", { whatsapp: "" })).toBe("9779820151135");
  });

  it("builds a wa.me link with the encoded message", () => {
    const url = whatsappLink("9779820151135", "a b\nc&d");
    expect(url).toBe("https://wa.me/9779820151135?text=a%20b%0Ac%26d");
  });
});

describe("panel strings", () => {
  const keys = [
    "reserve", "reserveShowroom", "reserveShowroomAny", "reserveNotePriced", "reserveNoteEnquiry",
    "viewingLink", "viewingBody", "viewingCta", "deliveryLink", "deliveryBody", "deliveryCta",
    "msgReserve", "msgViewing", "msgDelivery",
  ] as const;

  it.each(keys)("%s is filled in both languages and Nepali is its own text", (k) => {
    expect(en[k].trim()).not.toBe("");
    expect(ne[k].trim()).not.toBe("");
    expect(ne[k]).not.toBe(en[k]);
    expect(ne[k]).toMatch(/[ऀ-ॿ]/);
  });

  it("follows the brand voice: no banned words, no exclamation marks, no emoji", () => {
    for (const p of [en, ne]) {
      for (const k of keys) {
        const text = p[k].toLowerCase();
        for (const w of BANNED_WORDS) expect(text).not.toContain(w.toLowerCase());
        expect(text).not.toContain("!");
        expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
      }
    }
  });
});
