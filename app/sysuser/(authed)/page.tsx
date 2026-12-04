import Link from "next/link";
import {
  Boxes,
  ImageIcon,
  ListTree,
  MapPin,
  Newspaper,
  Package,
  ShoppingBag,
  Wrench,
  ToggleRight,
  Sparkles,
  Star,
  Plus,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { PHYSICAL_SHOWROOM_WHERE } from "@/lib/stock/constants";
import { getPageRole } from "@/lib/auth/page-guard";
import { roleAtLeast } from "@/lib/auth/roles";
import { listSales } from "@/lib/sales";
import { listFootfall } from "@/lib/marketing";
import { TERMINAL_STATUSES } from "@/lib/crm/constants";
import { kathmanduDayBounds } from "@/lib/dates";
import { formatNpr } from "@/lib/format";

export const dynamic = "force-dynamic";

// ─── Today (every role): read-only figures for the Nepal-local day ───────────

async function getToday() {
  const { start, end } = kathmanduDayBounds();
  const range = { from: start, to: end, limit: 1 };

  const showrooms = await prisma.showroom.findMany({
    where: { ...PHYSICAL_SHOWROOM_WHERE, active: true },
    orderBy: { position: "asc" },
    select: { key: true, name: true },
  });

  // netRevenue is lib/sales' own figure (every non-draft row, reversals
  // included). The count skips reversal rows: a void appends a confirmed
  // negative row that is not a sale. One scope at a time so the page does not
  // open a burst of database connections.
  const salesFor = async (showroomKey?: string) => {
    const r = await listSales({ ...range, showroomKey, status: "confirmed" });
    const count = await prisma.sale.count({
      where: {
        status: "confirmed",
        reversesSaleId: null,
        dateAd: { gte: start, lte: end },
        ...(showroomKey ? { showroomKey } : {}),
      },
    });
    return { net: r.netRevenue, count };
  };
  const sales = async () => {
    const overall = await salesFor();
    const perOutlet = [];
    for (const s of showrooms) perOutlet.push({ ...s, ...(await salesFor(s.key)) });
    return { overall, perOutlet };
  };

  const [{ overall, perOutlet }, orderGroups, leadsDue, footfall] = await Promise.all([
    sales(),
    prisma.order.groupBy({
      by: ["status"],
      where: { status: { in: ["pending", "confirmed"] } },
      _count: { _all: true },
    }),
    prisma.crmLead.count({
      where: {
        followUpDate: { lte: end },
        status: { notIn: [...TERMINAL_STATUSES] },
      },
    }),
    listFootfall({ ...range }),
  ]);

  const orders = { pending: 0, confirmed: 0 };
  for (const g of orderGroups) {
    if (g.status === "pending" || g.status === "confirmed") orders[g.status] = g._count._all;
  }

  return {
    overall,
    perOutlet,
    orders,
    leadsDue,
    walkIns: footfall.visitorsTotal,
  };
}

function todayLabel() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kathmandu",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
}

// ─── Content health (owner, editor, viewer; lower on the page) ──────────────

async function getCounts() {
  const [
    products,
    publishedProducts,
    featuredProducts,
    posts,
    publishedPosts,
    bundles,
    collections,
    pages,
    services,
    showrooms,
    media,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { status: "published" } }),
    prisma.product.count({ where: { isFeatured: true } }),
    prisma.blogPost.count(),
    prisma.blogPost.count({ where: { status: "published" } }),
    prisma.bundle.count(),
    prisma.collection.count(),
    prisma.page.count(),
    prisma.service.count(),
    prisma.showroom.count({ where: PHYSICAL_SHOWROOM_WHERE }),
    prisma.media.count(),
  ]);
  return {
    products,
    publishedProducts,
    featuredProducts,
    posts,
    publishedPosts,
    bundles,
    collections,
    pages,
    services,
    showrooms,
    media,
  };
}

const TILES = [
  { href: "/sysuser/products", label: "Products", icon: Package, key: "products" as const },
  { href: "/sysuser/blog", label: "Blog posts", icon: Newspaper, key: "posts" as const },
  { href: "/sysuser/bundles", label: "Bundles", icon: ShoppingBag, key: "bundles" as const },
  { href: "/sysuser/collections", label: "Collections", icon: Boxes, key: "collections" as const },
  { href: "/sysuser/pages", label: "Pages", icon: ListTree, key: "pages" as const },
  { href: "/sysuser/services", label: "Services", icon: Wrench, key: "services" as const },
  { href: "/sysuser/showrooms", label: "Showrooms", icon: MapPin, key: "showrooms" as const },
  { href: "/sysuser/media", label: "Media", icon: ImageIcon, key: "media" as const },
];

// Same look as Button; these are links, so they cannot be <button>s.
const ACTION_BASE =
  "inline-flex h-11 items-center justify-center gap-2 px-5 text-sm font-medium transition";
const ACTION_PRIMARY = `${ACTION_BASE} bg-metal-ink text-bone hover:brightness-95 active:scale-[0.98]`;
const ACTION_SECONDARY = `${ACTION_BASE} border border-line bg-bone text-ink hover:border-ink hover:bg-surface`;

export default async function DashboardPage() {
  const role = await getPageRole();
  const canOperate = !!role && roleAtLeast(role, "staff");
  // The "staff" role sees only the operations part.
  const showContent = role !== "staff";

  // One failing query must not take the whole landing page down.
  const [todayResult, countsResult] = await Promise.allSettled([
    getToday(),
    showContent ? getCounts() : Promise.resolve(null),
  ]);
  const today = todayResult.status === "fulfilled" ? todayResult.value : null;
  const counts = countsResult.status === "fulfilled" ? countsResult.value : null;
  const failed =
    todayResult.status === "rejected" || (showContent && countsResult.status === "rejected");
  for (const r of [todayResult, countsResult]) {
    if (r.status === "rejected") console.error("Dashboard query failed", r.reason);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description={`Today, ${todayLabel()}`} />

      {failed && (
        <Banner
          tone="error"
          title={today ? "Could not load the website content figures" : "Could not load today's figures"}
          action={
            <Link href="/sysuser" className="inline-flex h-9 items-center border border-line bg-bone px-3 text-sm text-ink hover:border-ink pointer-coarse:h-11">
              Try again
            </Link>
          }
        >
          Check your connection and try again.
        </Banner>
      )}

      {canOperate && (
        <div className="flex flex-wrap gap-2">
          <Link href="/sysuser/sales/new" className={ACTION_PRIMARY}>
            <Plus size={14} aria-hidden /> Record sale
          </Link>
          <Link href="/sysuser/footfall?new=1" className={ACTION_SECONDARY}>
            Record walk-ins
          </Link>
          <Link href="/sysuser/crm?new=1" className={ACTION_SECONDARY}>
            New lead
          </Link>
          <Link href="/sysuser/stock?move=1" className={ACTION_SECONDARY}>
            Move stock
          </Link>
        </div>
      )}

      {today && (
        <>
        <section aria-labelledby="today-sales" className="space-y-3">
          <h2 id="today-sales" className="font-display text-lg text-ink">
            Sales today
          </h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              href="/sysuser/sales?period=today&status=confirmed"
              label="All sales"
              value={formatNpr(today.overall.net)}
              note={`${today.overall.count} ${today.overall.count === 1 ? "sale" : "sales"}`}
              emphasis
            />
            {today.perOutlet.map((o) => (
              <Stat
                key={o.key}
                href={`/sysuser/sales?period=today&status=confirmed&showroomKey=${encodeURIComponent(o.key)}`}
                label={o.name}
                value={formatNpr(o.net)}
                note={`${o.count} ${o.count === 1 ? "sale" : "sales"}`}
              />
            ))}
          </div>
        </section>

        <section aria-labelledby="today-attention" className="space-y-3">
          <h2 id="today-attention" className="font-display text-lg text-ink">
            Needs attention
          </h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              href="/sysuser/orders?status=pending"
              label="Orders to confirm"
              value={String(today.orders.pending)}
              note="Online, pending"
            />
            <Stat
              href="/sysuser/orders?status=confirmed"
              label="Orders to ship"
              value={String(today.orders.confirmed)}
              note="Online, confirmed"
            />
            <Stat
              href="/sysuser/crm?due=1"
              label="Leads to follow up"
              value={String(today.leadsDue)}
              note="Due today or earlier"
            />
            <Stat
              href="/sysuser/footfall?period=today"
              label="Walk-ins today"
              value={String(today.walkIns)}
              note="All outlets"
            />
          </div>
        </section>
        </>
      )}

      {counts && (
        <section aria-labelledby="content-health" className="space-y-4">
          <h2 id="content-health" className="font-display text-lg text-ink">
            Website content
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {TILES.map((t) => {
              const Icon = t.icon;
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  className="group border border-line bg-bone p-4 transition hover:border-metal"
                >
                  <div className="flex items-start justify-between">
                    <div className="text-[10px] uppercase tracking-wider text-ink-soft">
                      {t.label}
                    </div>
                    <Icon size={14} className="opacity-30 group-hover:opacity-100 group-hover:text-metal-text" />
                  </div>
                  <div className="mt-3 font-display text-2xl sm:text-3xl text-ink">
                    {counts[t.key]}
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Catalog health">
              <div className="space-y-2">
                <Row
                  label="Products published"
                  value={`${counts.publishedProducts} / ${counts.products}`}
                  tone="success"
                />
                <Row
                  label="Featured on homepage"
                  value={`${counts.featuredProducts} marked`}
                  icon={<Star size={12} />}
                  tone="gold"
                />
                <Row
                  label="Stories published"
                  value={`${counts.publishedPosts} / ${counts.posts}`}
                  tone="success"
                />
              </div>
            </Card>

            <Card title="Quick start">
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <ToggleRight size={14} className="text-metal-text" />
                  <Link className="text-metal-text hover:underline" href="/sysuser/modules">
                    Open Modules
                  </Link>
                  <span className="text-ink-soft">— turn site sections on/off.</span>
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles size={14} className="text-metal-text" />
                  <Link className="text-metal-text hover:underline" href="/sysuser/homepage">
                    Curate homepage
                  </Link>
                  <span className="text-ink-soft">— hero, featured story, releases.</span>
                </li>
                <li className="flex items-center gap-2">
                  <Star size={14} className="text-metal-text" />
                  <Link className="text-metal-text hover:underline" href="/sysuser/products">
                    Tick featured products
                  </Link>
                  <span className="text-ink-soft">— bulk-toggle from the list.</span>
                </li>
              </ul>
            </Card>
          </div>
        </section>
      )}
    </div>
  );
}

// One figure that links into its filtered list. The whole card is the link.
function Stat({
  href,
  label,
  value,
  note,
  emphasis,
}: {
  href: string;
  label: string;
  value: string;
  note: string;
  emphasis?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`block border bg-bone p-4 transition hover:border-metal pointer-coarse:min-h-11 ${
        emphasis ? "border-metal" : "border-line"
      }`}
    >
      <div className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">{label}</div>
      <div className="mt-2 font-display text-xl text-ink sm:text-2xl">{value}</div>
      <div className="mt-0.5 text-xs text-ink-soft">{note}</div>
    </Link>
  );
}

function Row({
  label,
  value,
  tone = "neutral",
  icon,
}: {
  label: string;
  value: string;
  tone?: "neutral" | "success" | "gold" | "danger";
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border border-line bg-bone px-3 py-2 text-sm">
      <span className="text-ink-soft">{label}</span>
      <Badge tone={tone} icon={icon}>
        {value}
      </Badge>
    </div>
  );
}
