// R5-9 (D-119): four small categories are merged into bigger ones. The old
// address stays alive as a permanent redirect, English and Nepali. Redirects
// run in next.config.ts (the CMS Redirect table has no consumer on the
// storefront, WP-12). Moving the products and renaming Furniture to "Furniture
// and Storage" are CMS changes made after deploy (docs/rebuild/DEPLOY-RUNBOOK.md).
// R4-7 (D-124): the story about the four showrooms gets a new slug without
// "four"; the old address redirects the same way. Apply the CMS rename
// immediately after deploy (runbook), or the old address answers 404 until then.
// Pure data: no React, no database.

// The owner-approved maps (PLANNED_*) switch on only once the CMS side is done:
// products moved and Furniture renamed, the story renamed (DEPLOY-RUNBOOK).
// Until then an old address would redirect to a page that does not hold the
// content yet, so the live maps stay empty. To switch on: set them to the
// planned maps in a follow-up deploy.
export const PLANNED_CATEGORY_MERGES: Readonly<Record<string, string>> = {
  mirrors: "wall-decor",
  "hanging-decoration": "wall-decor",
  "seashell-items": "home-and-altar",
  "boxes-and-storage": "furniture",
};
export const CATEGORY_MERGES: Readonly<Record<string, string>> = {};

/** next.config redirects: /categories/<old> and /ne/categories/<old> to the new category, permanent (308). */
export function categoryMergeRedirects(merges: Readonly<Record<string, string>> = CATEGORY_MERGES) {
  return Object.entries(merges).flatMap(([from, to]) =>
    ["", "/ne"].map((prefix) => ({
      source: `${prefix}/categories/${from}`,
      destination: `${prefix}/categories/${to}`,
      permanent: true as const,
    })),
  );
}

/** Story slugs that changed: old slug to new slug. */
export const PLANNED_STORY_SLUG_REDIRECTS: Readonly<Record<string, string>> = {
  "visit-our-four-showrooms-in-the-kathmandu-valley": "visit-our-showrooms-in-the-kathmandu-valley",
};
export const STORY_SLUG_REDIRECTS: Readonly<Record<string, string>> = {};

/** All permanent redirects of renamed or merged pages, English and Nepali. */
export function legacyRedirects(
  merges: Readonly<Record<string, string>> = CATEGORY_MERGES,
  storySlugs: Readonly<Record<string, string>> = STORY_SLUG_REDIRECTS,
) {
  const stories = Object.entries(storySlugs).flatMap(([from, to]) =>
    ["", "/ne"].map((prefix) => ({
      source: `${prefix}/stories/${from}`,
      destination: `${prefix}/stories/${to}`,
      permanent: true as const,
    })),
  );
  return [...categoryMergeRedirects(merges), ...stories];
}
