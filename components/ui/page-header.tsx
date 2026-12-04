import { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";

// One per page: the h1, where you are (breadcrumb or back link) and the
// page's actions. Rulebook: exactly one primary action among `actions`.
export function PageHeader({
  title,
  description,
  actions,
  crumbs,
  back,
  meta,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  crumbs?: Crumb[];
  /** Record pages: the list they came from, e.g. { href: "/sysuser/orders", label: "Orders" }. */
  back?: { href: string; label: string };
  /** Small line under the title, e.g. a status badge and the date. */
  meta?: ReactNode;
}) {
  return (
    <header className="mb-6 space-y-3">
      {back ? (
        <Link
          href={back.href}
          className="inline-flex items-center gap-1.5 text-xs text-ink-soft transition hover:text-metal-text pointer-coarse:min-h-11"
        >
          <ArrowLeft size={14} aria-hidden />
          {back.label}
        </Link>
      ) : (
        crumbs && <Breadcrumbs crumbs={crumbs} />
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">{title}</h1>
          {meta && <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-soft">{meta}</div>}
          {description && <p className="mt-1 text-sm text-ink-soft">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
