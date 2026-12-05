import type { NextConfig } from "next";
import { legacyRedirects } from "./lib/category-merges";

const s3PublicHost = (() => {
  try {
    return process.env.S3_PUBLIC_BASE
      ? new URL(process.env.S3_PUBLIC_BASE).hostname
      : "ims-shaman-photos.s3.ap-south-1.amazonaws.com";
  } catch {
    return "ims-shaman-photos.s3.ap-south-1.amazonaws.com";
  }
})();

// Content-Security-Policy. Tightens default-src + locks images/iframes to
// the hosts we actually use. `'unsafe-inline'` is kept on script-src and
// style-src because Next.js inlines hydration and Tailwind injects styles
// at runtime — a stricter nonce-based CSP would require coordinating with
// next/script and the CSS pipeline.
//
// S3 hosts appear in three directives:
//   - img-src   → product / hero / OG images
//   - media-src → admin-uploaded video previews
//   - connect-src → admin's `fetch(presignedUrl, {method:"PUT"})` during
//                   /sysuser/media uploads. Without S3 here the browser
//                   blocks the upload at the CSP layer and the file
//                   silently never reaches the bucket.
const S3_HOSTS = [
  `https://${s3PublicHost}`,
  "https://*.s3.amazonaws.com",
  "https://*.s3.ap-south-1.amazonaws.com",
].join(" ");

const CSP = [
  "default-src 'self'",
  `img-src 'self' data: blob: ${S3_HOSTS} https://img.youtube.com https://i.vimeocdn.com https://www.google.com https://maps.gstatic.com https://www.facebook.com https://www.google-analytics.com`,
  `media-src 'self' blob: ${S3_HOSTS}`,
  "font-src 'self' data: https://fonts.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://connect.facebook.net https://www.googletagmanager.com",
  // www.google.com belongs here, not only in img-src: with Google Signals on,
  // GA4 sends part of its /g/collect beacons to www.google.com rather than
  // www.google-analytics.com. Without it our own CSP blocked our own analytics
  // and events were being dropped in production — silently, because a blocked
  // beacon only shows up in the browser console.
  `connect-src 'self' ${S3_HOSTS} https://www.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.google.com https://connect.facebook.net https://www.facebook.com`,
  "frame-src https://www.youtube.com https://player.vimeo.com https://www.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://wa.me",
  "frame-ancestors 'none'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "Content-Security-Policy", value: CSP },
];

const nextConfig: NextConfig = {
  output: "standalone",
  // Metadata in the <head> for every client (WP-12). By default Next streams the
  // title, description and canonical of a page whose metadata awaits the database
  // (every product page) into the <body> for ordinary browsers, so Lighthouse,
  // link unfurlers and any crawler that skips JavaScript saw no description.
  // The cost is one cached-by-Prisma lookup before the first byte.
  htmlLimitedBots: /.*/,
  serverExternalPackages: ["@prisma/client", "bcryptjs", "sharp"],
  images: {
    // WebP only: AVIF encoding is several times slower and CPU-bound on the
    // 2 GB box. Only our own bucket + video thumbnails may be optimized, so the
    // optimizer cannot be used as a free resizing proxy for any S3 bucket.
    formats: ["image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: s3PublicHost },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "i.vimeocdn.com" },
    ],
  },
  // R5-9, R4-7: merged categories and the renamed showrooms story keep their old address (see lib/category-merges.ts).
  async redirects() {
    return legacyRedirects();
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: SECURITY_HEADERS,
      },
      // After the catch-all: for the same header key the later rule wins, and
      // the upload token in the URL must never leave in a Referer header.
      {
        source: "/upload/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex" },
        ],
      },
    ];
  },
  turbopack: {
    root: import.meta.dirname,
  },
};

export default nextConfig;
