"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { usePathname } from "next/navigation";
import { splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import {
  isWishlisted,
  toggleWishlist,
  type WishlistItem,
} from "@/lib/wishlist";

export function WishlistButton({
  product,
  className = "",
  tone = "photo",
}: {
  product: Omit<WishlistItem, "addedAt">;
  className?: string;
  /** "photo" sits on an image; "plain" sits on the page ground (product page). */
  tone?: "photo" | "plain";
}) {
  const t = getDictionary(splitLocale(usePathname()).locale).product;
  const [active, setActive] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setActive(isWishlisted(product.productId));
    setHydrated(true);
  }, [product.productId]);

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActive(toggleWishlist(product));
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={active ? t.wishlistRemove : t.wishlistAdd}
      // Pre-hydration we keep the button visually neutral so SSR markup
      // doesn't lie about the active state.
      className={`flex items-center justify-center border transition-colors duration-300 ease-lux ${
        tone === "plain"
          ? `h-11 w-11 ${hydrated && active ? "border-accent text-accent" : "border-line text-ink-soft hover:border-ink hover:text-ink"}`
          : `h-8 w-8 backdrop-blur-sm ${
              hydrated && active
                ? "border-bone bg-bone text-accent"
                : "border-bone/50 bg-ink/30 text-bone hover:border-bone hover:bg-bone hover:text-accent"
            }`
      } ${className}`}
    >
      <Heart
        size={15}
        fill={hydrated && active ? "currentColor" : "transparent"}
      />
    </button>
  );
}
