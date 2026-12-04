// Which cover photo URLs next/image can serve (WP-08). It optimises only our
// own bucket (next.config images.remotePatterns) and local files; any other
// host would throw at render, so such a cover is left out instead.

// The shop's own domains: a cover saved as https://www.shamankathmandu.com/x.png
// is the file public/x.png, served as a local path.
const OWN_HOSTS = new Set(["shamankathmandu.com", "www.shamankathmandu.com"]);

/** The `src` to give next/image, or null when the cover cannot be shown. */
export function coverSrc(url: string | null | undefined, bucketBase: string): string | null {
  if (!url) return null;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  try {
    const u = new URL(url);
    if (u.hostname === new URL(bucketBase).hostname) return url;
    if (OWN_HOSTS.has(u.hostname)) return u.pathname;
  } catch {
    /* not a URL */
  }
  return null;
}
