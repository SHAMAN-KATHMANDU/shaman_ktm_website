import { ProductCard } from "@/components/site/cards/product-card";
import { wallColumns } from "@/lib/home-v2";
import type { ProductSummary } from "@/lib/api/types";

// The homepage hero (D-40): 8 to 12 pieces edge to edge with hairline gaps, no
// headline. Name and price sit beneath every tile, so touch screens see them
// without a hover. (The page's visually hidden h1 lives in HomePage, so it is
// there even when the wall is switched off or empty.)
export function ProductWall({
  products,
  label,
  showPrice,
}: {
  products: ProductSummary[];
  label: string;
  showPrice: boolean;
}) {
  const cols = wallColumns(products.length);
  // First row only loads eagerly; at six across (lg) that is the first six tiles.
  return (
    <section aria-label={label}>
      <ul className={`grid gap-x-0.5 gap-y-3 ${cols}`}>
        {products.map((p, i) => (
          <li key={p.id}>
            <ProductCard
              product={p}
              showPrice={showPrice}
              compact
              eager={i < 6}
              sizes="(max-width: 640px) 34vw, (max-width: 1024px) 25vw, 17vw"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
