import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/site/cards/product-card";
import { Rail } from "./rail";
import { localizeHref, type Locale } from "@/lib/i18n/locale";
import type { ProductSummary } from "@/lib/api/types";

interface Props {
  heading: string;
  text: string;
  imageUrl: string | null;
  /** Link under the text, e.g. the collection page. */
  href: string | null;
  linkLabel: string;
  products: ProductSummary[];
  /** Photograph on the right (blocks alternate: A left, B right, C left). */
  flip?: boolean;
  showPrice: boolean;
  locale: Locale;
  prevLabel: string;
  nextLabel: string;
}

// "The Magazine" (D-41): one large photograph, a heading and two or three
// sentences, then the three pieces it shows (D-114). Phones: photograph, text, then the
// pieces as a swipeable rail. From md the pieces sit in a four-column grid (card size unchanged, so the block is no taller) under the
// text; from lg the photograph sits beside text and pieces.
export function MagazineBlock({
  heading,
  text,
  imageUrl,
  href,
  linkLabel,
  products,
  flip = false,
  showPrice,
  locale,
  prevLabel,
  nextLabel,
}: Props) {
  return (
    <section className="mx-auto max-w-[1400px] px-4 py-8 md:px-10 md:py-10">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10">
        <div
          className={`relative aspect-[16/9] w-full md:aspect-[3/1] overflow-hidden bg-surface lg:col-span-4 lg:aspect-square xl:col-span-5 ${
            flip ? "lg:order-2" : ""
          }`}
        >
          {imageUrl && (
            <Image
              src={imageUrl}
              alt={heading}
              fill
              sizes="(max-width: 1024px) 100vw, 480px"
              loading="lazy"
              className="object-cover object-center"
            />
          )}
        </div>
        <div className={`min-w-0 lg:col-span-8 xl:col-span-7 ${flip ? "lg:order-1" : ""}`}>
          <h2 className="font-display text-h3 text-ink md:text-h2">{heading}</h2>
          <p className="mt-3 max-w-prose text-body text-ink-soft">{text}</p>
          {href && (
            <Link
              href={localizeHref(href, locale)}
              className="mt-3 inline-flex min-h-11 items-center text-small text-accent underline underline-offset-4"
            >
              {linkLabel}
            </Link>
          )}
          <div className="mt-4 md:mt-6">
            <Rail
              label={heading}
              prevLabel={prevLabel}
              nextLabel={nextLabel}
              itemClassName="w-[42vw] max-w-[190px] md:w-auto md:max-w-none"
              trackClassName="md:grid md:grid-cols-4 md:overflow-visible"
            >
              {products.map((p) => (
                <ProductCard key={p.id} product={p} showPrice={showPrice} sizes="(max-width: 768px) 42vw, 170px" />
              ))}
            </Rail>
          </div>
        </div>
      </div>
    </section>
  );
}
