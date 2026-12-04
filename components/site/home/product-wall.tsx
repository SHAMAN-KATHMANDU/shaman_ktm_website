import { ProductCard } from "@/components/site/cards/product-card";
import { wallColumns } from "@/lib/home-v2";
import type { ProductSummary } from "@/lib/api/types";

// The homepage hero (D-40): 8 to 12 pieces edge to edge with hairline gaps, no
// headline. Name and price sit beneath every tile, so touch screens see them
// without a hover. The one h1 is visually hidden (a page needs one).
export function ProductWall({
  products,
  title,
  label,
  showPrice,
}: {
  products: ProductSummary[];
  title: string;
  label: string;
  showPrice: boolean;
}) {
  const cols = wallColumns(products.length);
  // First row only loads eagerly; at three across that is the first three tiles.
  return (
    <section aria-label={label}>
      <h1 className="sr-only">{title}</h1>
      <ul className={`grid gap-x-0.5 gap-y-3 ${cols}`}>
        {products.map((p, i) => (
          <li key={p.id}>
            <ProductCard
              product={p}
              showPrice={showPrice}
              compact
              eager={i < 3}
              sizes="(max-width: 640px) 34vw, (max-width: 1024px) 25vw, 17vw"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
