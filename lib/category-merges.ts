// R5-9 (D-119): four small categories are merged into bigger ones. The old
// address stays alive as a permanent redirect, English and Nepali. Redirects
// run in next.config.ts (the CMS Redirect table has no consumer on the
// storefront, WP-12). Moving the products and renaming Furniture to "Furniture
// and Storage" are CMS changes made after deploy (docs/rebuild/DEPLOY-RUNBOOK.md).
// Pure data: no React, no database.

export const CATEGORY_MERGES: Readonly<Record<string, string>> = {
  mirrors: "wall-decor",
  "hanging-decoration": "wall-decor",
  "seashell-items": "home-and-altar",
  "boxes-and-storage": "furniture",
};

/** next.config redirects: /categories/<old> and /ne/categories/<old> to the new category, permanent (308). */
export function categoryMergeRedirects() {
  return Object.entries(CATEGORY_MERGES).flatMap(([from, to]) =>
    ["", "/ne"].map((prefix) => ({
      source: `${prefix}/categories/${from}`,
      destination: `${prefix}/categories/${to}`,
      permanent: true as const,
    })),
  );
}
