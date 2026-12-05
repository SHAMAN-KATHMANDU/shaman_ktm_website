"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/site/shared/button";
import { AccountNav } from "@/components/site/layout/account-nav";
import { LocaleLink } from "@/components/site/locale-link";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { localizeHref, splitLocale } from "@/lib/i18n/locale";
import {
  listWishlist,
  removeFromWishlist,
  type WishlistItem,
} from "@/lib/wishlist";

function WishlistInner() {
  const { locale } = splitLocale(usePathname());
  const t = getDictionary(locale);
  // The list lives in this browser: null until it has been read.
  const [items, setItems] = useState<WishlistItem[] | null>(null);

  const reload = () => setItems(listWishlist());
  useEffect(() => {
    reload();
  }, []);

  const remove = (productId: string) => {
    removeFromWishlist(productId);
    reload();
  };

  return (
    <section className="px-6 md:px-10 mx-auto max-w-[1100px] py-12">
      <header className="mb-8">
        <p className="label-eyebrow mb-2">{t.account.dashboard.title}</p>
        <h1 className="font-display text-h1 text-ink">{t.account.wishlist.title}</h1>
        <p className="text-sm text-ink-soft mt-1">{t.account.wishlist.intro}</p>
      </header>

      <AccountNav />

      {items === null ? (
        <div
          role="status"
          aria-busy="true"
          aria-label={t.common.loading}
          className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="aspect-[3/4] w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          surface
          title={t.account.wishlist.empty}
          description={t.account.wishlist.emptyHint}
          action={
            <Button href={localizeHref("/products", locale)} variant="primary">
              {t.account.wishlist.browse}
            </Button>
          }
        />
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <li key={item.productId} className="border border-line bg-surface overflow-hidden">
              <LocaleLink
                href={`/products/${item.slug}`}
                aria-hidden
                tabIndex={-1}
                className="block relative aspect-[3/4] bg-cream"
              >
                {item.thumbnailUrl && (
                  <Image
                    src={item.thumbnailUrl}
                    alt=""
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover photo-grade"
                  />
                )}
              </LocaleLink>
              <div className="p-4 flex items-center justify-between gap-3">
                <LocaleLink
                  href={`/products/${item.slug}`}
                  className="font-display text-base text-ink hover:text-accent line-clamp-2"
                >
                  {item.name}
                </LocaleLink>
                <button
                  type="button"
                  onClick={() => remove(item.productId)}
                  aria-label={t.account.wishlist.remove.replace("{name}", item.name)}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-ink-soft hover:text-rakta"
                >
                  <Trash2 size={16} aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function WishlistPage() {
  return <WishlistInner />;
}
