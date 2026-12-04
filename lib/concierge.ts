import { formatNpr } from "@/lib/format";

// WhatsApp messages and numbers for "Reserve this piece" and the two concierge
// panels (WP-06; D-63, D-65, D-107, D-108). Pure, so it is unit tested.

export interface ConciergeLabels {
  /** First line; "{name}" is the piece. */
  greeting: string;
  /** "Price: {price}" */
  price: string;
  priceOnEnquiry: string;
  /** "SKU: {sku}" */
  sku: string;
  /** "Preferred showroom: {name}" */
  showroom: string;
}

export interface ConciergeMessageInput {
  labels: ConciergeLabels;
  name: string;
  /** Absolute URL on the canonical host. */
  url: string;
  /** Show a price line: a number is NPR, "enquiry" is the enquiry wording, undefined omits the line. */
  price?: number | "enquiry";
  /** Pass only a SKU no other product or variation shares (D-107). */
  sku?: string | null;
  showroomName?: string | null;
}

export function buildConciergeMessage(i: ConciergeMessageInput): string {
  const { labels: l } = i;
  const priceText =
    i.price === undefined
      ? null
      : i.price === "enquiry"
        ? l.priceOnEnquiry
        : formatNpr(i.price);
  return [
    l.greeting.replace("{name}", i.name),
    i.url,
    priceText && l.price.replace("{price}", priceText),
    i.sku && l.sku.replace("{sku}", i.sku),
    i.showroomName && l.showroom.replace("{name}", i.showroomName),
  ]
    .filter(Boolean)
    .join("\n");
}

/** The chosen showroom's WhatsApp, else the site's main number. Digits only. */
export function conciergeNumber(
  mainNumber: string,
  showroom?: { whatsapp: string } | null,
): string {
  return (showroom?.whatsapp.replace(/\D/g, "") || mainNumber).replace(/\D/g, "");
}

export function whatsappLink(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
