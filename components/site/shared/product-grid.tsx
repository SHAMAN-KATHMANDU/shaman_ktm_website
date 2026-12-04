import type { ProductSummary } from "@/lib/api/types";
import { ProductCard } from "@/components/site/cards/product-card";

interface Props {
  products: ProductSummary[];
  showPrice?: boolean;
  /** Replaces the default 2 / 3 / 4 column layout. */
  className?: string;
  /** The first N cards load at once (the ones above the fold); the rest are lazy. */
  eagerFirst?: number;
}

/** The one grid every product list uses. */
export function ProductGrid({
  products,
  showPrice = false,
  className = "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
  eagerFirst = 0,
}: Props) {
  return (
    <div className={`grid gap-x-5 gap-y-10 ${className}`}>
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} showPrice={showPrice} eager={i < eagerFirst} />
      ))}
    </div>
  );
}
