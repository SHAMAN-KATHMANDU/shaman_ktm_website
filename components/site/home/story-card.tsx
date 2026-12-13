import Image from "next/image";
import Link from "next/link";
import { localizeHref, type Locale } from "@/lib/i18n/locale";
import type { BlogPostSummary } from "@/lib/api/types";

// A small story: thumbnail beside the title and date.
export function StoryCard({ post, locale }: { post: BlogPostSummary; locale: Locale }) {
  const date = new Date(post.publishedAt).toLocaleDateString(locale === "ne" ? "ne-NP" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return (
    <Link href={localizeHref(`/stories/${post.slug}`, locale)} className="group flex items-center gap-4">
      <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden bg-surface md:w-36">
        {post.heroImageUrl && (
          <Image src={post.heroImageUrl} alt={post.title} fill sizes="144px" loading="lazy" className="object-cover" />
        )}
      </div>
      <div>
        <p className="text-small text-mute">{date}</p>
        <h3 className="font-display text-body leading-snug text-ink group-hover:underline underline-offset-4">
          {post.title}
        </h3>
      </div>
    </Link>
  );
}
