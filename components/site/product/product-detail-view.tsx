"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import type { ProductDetail, ProductImageRef } from "@/lib/api/types";
import { ProductGallery } from "./product-gallery";
import type { ConciergeData } from "./product-actions";
import { ProductInfo } from "./product-info";

interface Props {
  product: ProductDetail;
  images: string[];
  showPrices?: boolean;
  cartEnabled?: boolean;
  concierge: ConciergeData;
  /** Description and details list, rendered on the server. Sits under the gallery. */
  children?: ReactNode;
}

/**
 * D-60 layout. One grid with three children so the phone order (gallery, buy
 * box, description) and the desktop order (gallery and text on the left, a
 * sticky buy box on the right) come from the same markup.
 *
 * Client wrapper that lifts the photo list so selecting a variant in
 * ProductInfo swaps the photos in ProductGallery: a variation with photos of
 * its own takes over the gallery list; one with none leaves it as it was.
 */
export function ProductDetailView({
  product,
  images,
  showPrices,
  cartEnabled,
  concierge,
  children,
}: Props) {
  // The product-level gallery carries no alt text of its own — `ProductDetail`
  // has always exposed its images as bare URLs — so each falls back to the
  // product name in ProductGallery.
  const productImages = useMemo<ProductImageRef[]>(
    () => images.map((url) => ({ url, alt: null })),
    [images],
  );
  const [variantImages, setVariantImages] = useState<ProductImageRef[]>([]);

  const handleVariantImages = useCallback((next: ProductImageRef[]) => {
    setVariantImages(next);
  }, []);

  const galleryImages = variantImages.length > 0 ? variantImages : productImages;

  return (
    <div className="grid grid-cols-1 gap-x-10 gap-y-8 py-8 md:grid-cols-2 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-16">
      <ProductGallery
        images={galleryImages}
        alt={product.name}
        className="md:col-start-1 md:row-start-1"
      />
      {/* self-start: a stretched grid item never sticks. Name, price, options
          and actions only; the long text lives in the left column. */}
      <div className="md:sticky md:top-24 md:col-start-2 md:row-span-2 md:row-start-1 md:self-start">
        <ProductInfo
          product={product}
          showPrices={showPrices}
          cartEnabled={cartEnabled}
          concierge={concierge}
          onVariantImagesChange={handleVariantImages}
        />
      </div>
      {children && <div className="md:col-start-1 md:row-start-2">{children}</div>}
    </div>
  );
}
