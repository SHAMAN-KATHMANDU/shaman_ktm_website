import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { LocaleLink } from "@/components/site/locale-link";
import { ProductGrid } from "@/components/site/shared/product-grid";
import type { Category, ElementMeta } from "@/lib/api/types";
import type { CatalogueResult } from "@/lib/api/server/catalogue";
import {
  MATERIAL_FAMILIES,
  MATERIAL_KEY,
  PRICE_BANDS,
  catalogueHref,
  type CatalogueQuery,
  type PriceBandKey,
} from "@/lib/catalogue/filters";
import { localizeHref, pickLocalized, type Locale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { formatNpr } from "@/lib/format";

type T = ReturnType<typeof getDictionary>;

const BAND_LABEL: Record<PriceBandKey, keyof T["filters"]["priceBands"]> = {
  "under-1000": "under1000",
  "1000-3000": "from1000",
  "3000-10000": "from3000",
  "10000-30000": "from10000",
  "30000-plus": "from30000",
  enquiry: "enquiry",
};
interface Props {
  /** Unlocalised path of the page, e.g. "/products". */
  basePath: string;
  query: CatalogueQuery;
  result: CatalogueResult;
  categories: Category[];
  elements: ElementMeta[];
  locale: Locale;
  showPrice: boolean;
  /** Category pages are already one category. */
  hideCategory?: boolean;
  /** Shown when nothing is listed and no filter is on. */
  emptyMessage: string;
}

/** Toolbar, filters, grid, empty states and pagination shared by the three listing pages. */
export function CatalogueView({
  basePath,
  query: q,
  result,
  categories,
  elements,
  locale,
  showPrice,
  hideCategory = false,
  emptyMessage,
}: Props) {
  const t = getDictionary(locale);
  const f = t.filters;
  const href = (patch: Partial<CatalogueQuery>) => catalogueHref(basePath, q, patch);
  const { facets } = result;
  // A page past the end goes to the last one instead of repeating it under a new URL.
  if (q.page > result.pageCount) redirect(localizeHref(href({ page: result.page }), locale));
  const catName = new Map(categories.map((c) => [c.slug, c.name]));
  // SEO audit 2026-12: with no other filter on, a category opens its indexable
  // /categories/ page instead of /products?category= (canonicalised away).
  const otherFilter = q.search || q.element || q.price || q.maxPrice || q.material || q.ready;
  const categoryHref = (slug: string) =>
    q.category === slug
      ? href({ category: undefined })
      : basePath === "/products" && !otherFilter
        ? `/categories/${slug}`
        : href({ category: slug });

  const chips: { label: string; href: string }[] = [];
  if (q.search) chips.push({ label: `${f.searchFor}: ${q.search}`, href: href({ search: undefined }) });
  if (q.category && !hideCategory)
    chips.push({ label: catName.get(q.category) ?? q.category, href: href({ category: undefined }) });
  if (q.element) {
    const el = elements.find((e) => e.slug === q.element);
    chips.push({
      label: el ? pickLocalized(el, "name", locale) : q.element,
      href: href({ element: undefined }),
    });
  }
  if (q.price)
    chips.push({ label: f.priceBands[BAND_LABEL[q.price]], href: href({ price: undefined }) });
  if (q.maxPrice)
    chips.push({ label: `≤ ${formatNpr(q.maxPrice)}`, href: href({ maxPrice: undefined }) });
  if (q.material)
    chips.push({ label: f.materials[MATERIAL_KEY[q.material]], href: href({ material: undefined }) });
  if (q.ready) chips.push({ label: f.readyToShip, href: href({ ready: false }) });
  const clearAll = href({
    search: undefined,
    category: hideCategory ? q.category : undefined,
    element: undefined,
    price: undefined,
    maxPrice: undefined,
    material: undefined,
    ready: false,
  });

  // The search form keeps every other filter and the sort; a new search starts on page 1.
  const searchKept = [
    ...new URL(href({ search: undefined }), "http://x").searchParams.entries(),
  ];

  const groups = (
    <div className="space-y-8">
      {!hideCategory && (
        <Group title={f.category}>
          <Option href={href({ category: undefined })} active={!q.category} count={null}>
            {f.allCategories}
          </Option>
          {categories
            .filter((c) => (facets.category[c.slug] ?? 0) > 0 || q.category === c.slug)
            .map((c) => (
            <Option
              key={c.slug}
              href={categoryHref(c.slug)}
              active={q.category === c.slug}
              count={facets.category[c.slug] ?? 0}
            >
              {c.name}
            </Option>
          ))}
        </Group>
      )}
      <Group title={f.element}>
        {elements.map((el) => (
          <Option
            key={el.slug}
            href={href({ element: q.element === el.slug ? undefined : el.slug })}
            active={q.element === el.slug}
            count={facets.element[el.slug] ?? 0}
          >
            {pickLocalized(el, "name", locale)}
          </Option>
        ))}
        <li className="pt-1">
          <LocaleLink
            href="/nature"
            className="inline-flex min-h-11 items-center text-small text-mute underline underline-offset-4 hover:text-ink"
          >
            {f.aboutElements}
          </LocaleLink>
        </li>
      </Group>
      <Group title={f.price}>
        {PRICE_BANDS.map((b) => (
          <Option
            key={b.key}
            href={href({ price: q.price === b.key ? undefined : b.key })}
            active={q.price === b.key}
            count={facets.price[b.key] ?? 0}
          >
            {f.priceBands[BAND_LABEL[b.key]]}
          </Option>
        ))}
      </Group>
      {result.hasMaterials && (
        <Group title={f.material}>
          {MATERIAL_FAMILIES.map((m) => (
            <Option
              key={m}
              href={href({ material: q.material === m ? undefined : m })}
              active={q.material === m}
              count={facets.material[m] ?? 0}
            >
              {f.materials[MATERIAL_KEY[m]]}
            </Option>
          ))}
        </Group>
      )}
      <Group title={f.availability}>
        <Option href={href({ ready: !q.ready })} active={q.ready} count={facets.ready}>
          {f.readyToShip}
        </Option>
      </Group>
    </div>
  );

  const sorts = [
    { value: "default", label: f.sortDefault },
    { value: "newest", label: f.sortNewest },
    { value: "price_asc", label: f.sortPriceAsc },
    { value: "price_desc", label: f.sortPriceDesc },
  ] as const;

  return (
    <section className="px-6 md:px-10 mx-auto max-w-[1400px] py-10 lg:grid lg:grid-cols-[220px_1fr] lg:gap-12 lg:items-start">
      <aside aria-label={f.filters} className="hidden lg:block lg:sticky lg:top-24">
        {groups}
      </aside>

      <div>
        <details className="group lg:hidden mb-6 border-y border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between py-3 label-nav text-[11px] text-ink">
            <span>
              {f.filters}
              {chips.length > 0 && ` (${chips.length})`}
            </span>
            <span aria-hidden className="group-open:hidden">+</span>
            <span aria-hidden className="hidden group-open:inline">−</span>
          </summary>
          <div className="pb-6 pt-2">{groups}</div>
        </details>

        <form
          action={localizeHref(basePath, locale)}
          role="search"
          className="mb-6 flex border-b border-line"
        >
          {searchKept.map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <input
            type="search"
            name="search"
            defaultValue={q.search ?? ""}
            placeholder={t.search.productsPlaceholder}
            aria-label={t.search.productsPlaceholder}
            className="min-w-0 flex-1 bg-transparent py-3 text-body text-ink placeholder:text-mute focus:outline-none"
          />
          <button type="submit" className="label-nav px-2 text-[11px] text-ink hover:text-accent">
            {f.searchFor}
          </button>
        </form>

        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-baseline md:justify-between">
          <p className="label-nav text-[10px] text-mute" aria-live="polite">
            {result.total} {result.total === 1 ? t.common.object : t.common.objects}
          </p>
          <nav aria-label={f.sortBy} className="flex flex-wrap gap-x-5 gap-y-1">
            {sorts.map((s) => {
              const active = q.sort === s.value;
              return (
                <LocaleLink
                  key={s.value}
                  href={href({ sort: s.value })}
                  rel="nofollow"
                  aria-current={active ? "true" : undefined}
                  className={`text-small ${
                    active ? "text-ink underline underline-offset-4" : "text-mute hover:text-ink"
                  }`}
                >
                  {s.label}
                </LocaleLink>
              );
            })}
          </nav>
        </div>

        {chips.length > 0 && (
          <ul className="mb-8 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <li key={c.label}>
                <LocaleLink
                  href={c.href}
                  rel="nofollow"
                  aria-label={`${f.removeFilter}: ${c.label}`}
                  className="inline-flex items-center gap-2 border border-line bg-surface px-3 py-1 text-small text-ink hover:border-mute"
                >
                  {c.label}
                  <span aria-hidden>×</span>
                </LocaleLink>
              </li>
            ))}
            <li>
              <LocaleLink
                href={clearAll}
                rel="nofollow"
                className="px-2 text-small text-mute underline underline-offset-4 hover:text-ink"
              >
                {f.clearAll}
              </LocaleLink>
            </li>
          </ul>
        )}

        {result.products.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-mute">
              {chips.length > 0 ? t.emptyStates.noProductsMatchFilters : emptyMessage}
            </p>
            {chips.length > 0 && (
              <LocaleLink
                href={clearAll}
                rel="nofollow"
                className="mt-4 inline-block text-small text-accent underline underline-offset-4"
              >
                {f.clearAll}
              </LocaleLink>
            )}
          </div>
        ) : (
          <ProductGrid products={result.products} showPrice={showPrice} eagerFirst={4} />
        )}

        {result.pageCount > 1 && (
          <Pagination
            current={result.page}
            count={result.pageCount}
            href={(page) => href({ page })}
            t={t}
          />
        )}
      </div>
    </section>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="label-eyebrow text-accent mb-3">{title}</h2>
      <ul className="space-y-1">{children}</ul>
    </div>
  );
}

function Option({
  href,
  active,
  count,
  children,
}: {
  href: string;
  active: boolean;
  /** null: no count shown ("All"). */
  count: number | null;
  children: ReactNode;
}) {
  const body = (
    <>
      <span aria-hidden className={`size-2.5 shrink-0 border ${active ? "border-ink bg-ink" : "border-mute"}`} />
      <span className="flex-1 truncate">{children}</span>
      {count !== null && <span className="text-label text-mute tabular-nums">{count}</span>}
    </>
  );
  const base = "flex items-center gap-3 py-1 text-small";
  // A filter with nothing behind it would be a dead end, so it is not a link.
  if (!active && count === 0) {
    return (
      <li>
        <span className={`${base} text-mute`} aria-disabled="true">
          {body}
        </span>
      </li>
    );
  }
  return (
    <li>
      <LocaleLink
        href={href}
        rel="nofollow"
        aria-current={active ? "true" : undefined}
        className={`${base} ${active ? "text-ink" : "text-ink hover:text-accent"}`}
      >
        {body}
      </LocaleLink>
    </li>
  );
}

function Pagination({
  current,
  count,
  href,
  t,
}: {
  current: number;
  count: number;
  href: (page: number) => string;
  t: T;
}) {
  const pages = Array.from({ length: count }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === count || Math.abs(p - current) <= 1,
  );
  const item = "label-nav text-[11px] px-3 md:px-4 py-2 border";
  return (
    <nav
      aria-label={t.pagination.label}
      className="mt-14 flex flex-wrap items-center justify-center gap-2"
    >
      {current > 1 ? (
        <LocaleLink href={href(current - 1)} rel="prev" className={`${item} border-line text-ink hover:border-mute`}>
          {t.pagination.previous}
        </LocaleLink>
      ) : (
        <span className={`${item} border-line text-mute`} aria-disabled="true">
          {t.pagination.previous}
        </span>
      )}
      {pages.map((p, i) => (
        <span key={p} className="contents">
          {i > 0 && p - pages[i - 1] > 1 && (
            <span aria-hidden className="px-1 text-mute">
              …
            </span>
          )}
          {p === current ? (
            <span aria-current="page" className={`${item} border-ink bg-ink text-ground tabular-nums`}>
              {p}
            </span>
          ) : (
            <LocaleLink href={href(p)} className={`${item} border-line text-ink hover:border-mute tabular-nums`}>
              {p}
            </LocaleLink>
          )}
        </span>
      ))}
      {current < count ? (
        <LocaleLink href={href(current + 1)} rel="next" className={`${item} border-line text-ink hover:border-mute`}>
          {t.pagination.next}
        </LocaleLink>
      ) : (
        <span className={`${item} border-line text-mute`} aria-disabled="true">
          {t.pagination.next}
        </span>
      )}
    </nav>
  );
}
