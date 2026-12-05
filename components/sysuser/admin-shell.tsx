"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRightLeft,
  ArrowUpRight,
  BarChart3,
  Boxes,
  Building2,
  ChevronLeft,
  ChevronRight,
  CircleUser,
  ClipboardList,
  ContactRound,
  FileText,
  Footprints,
  Globe,
  HelpCircle,
  History,
  Home,
  IdCard,
  Image as ImageIcon,
  Key,
  LayoutDashboard,
  ListTree,
  LogOut,
  MapPin,
  Megaphone,
  Menu as MenuIcon,
  Newspaper,
  Package,
  Palette,
  Receipt,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  ToggleRight,
  Truck,
  UserPlus,
  UserRound,
  Users,
  UsersRound,
  Warehouse,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { Kbd } from "@/components/ui/kbd";
import { CommandPalette, type CommandItem } from "@/components/ui/command-palette";
import { useOverlay } from "@/components/ui/use-overlay";
import { Menu } from "@/components/ui/menu";
import { activeNav, navForRole, sectionPages, type NavSection } from "./nav";
import { useMe } from "./use-me";
import { ThemeControl } from "./theme";

const ICONS: Record<string, LucideIcon> = {
  ArrowRightLeft,
  BarChart3,
  Boxes,
  Building2,
  CircleUser,
  ClipboardList,
  ContactRound,
  FileText,
  Footprints,
  Globe,
  HelpCircle,
  History,
  Home,
  IdCard,
  Image: ImageIcon,
  Key,
  LayoutDashboard,
  ListTree,
  MapPin,
  Megaphone,
  Newspaper,
  Package,
  Palette,
  Receipt,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  ToggleRight,
  Truck,
  UserPlus,
  UserRound,
  Users,
  UsersRound,
  Warehouse,
  Wrench,
};

function Icon({ name, size = 16 }: { name: string; size?: number }) {
  const C = ICONS[name] ?? LayoutDashboard;
  return <C size={size} aria-hidden />;
}

type Me = { email?: string; name?: string | null; role?: string } | null;

async function signOut(router: ReturnType<typeof useRouter>) {
  await fetch("/api/sysuser/auth/logout", { method: "POST" });
  router.push("/sysuser/login");
}

// Layout: the top bar holds the sections as tabs (from 768px, scrolling
// sideways when they do not all fit), search, the theme control and the account
// menu. From 1024px a sidebar lists only the pages of the current section
// (collapsible to an icon rail; left out for one-page sections). Below 1024px
// those pages are a strip above the page. Phones (below 768px) keep a bottom
// bar (Home, Sell, Stock, Customers, Menu) and the Menu sheet with every section.
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/sysuser";
  const router = useRouter();
  const me = useMe()?.user ?? null;
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (window.localStorage.getItem("sk-admin-collapsed") === "1") setCollapsed(true);
    } catch {}
  }, []);

  const toggleCollapsed = () =>
    setCollapsed((v) => {
      try {
        window.localStorage.setItem("sk-admin-collapsed", v ? "0" : "1");
      } catch {}
      return !v;
    });

  const sections = useMemo(() => navForRole(me?.role), [me?.role]);
  const active = activeNav(pathname, sections);
  const side = sectionPages(pathname, sections);

  const paletteItems: CommandItem[] = useMemo(() => {
    // Mirrors the visible nav, so nobody is offered a page their role can't open.
    const navItems: CommandItem[] = sections.flatMap((s) =>
      s.items.map((i) => ({
        id: `nav:${i.href}`,
        label: `Go to ${i.label}`,
        group: s.label,
        href: i.href,
      })),
    );
    return [
      ...navItems,
      {
        id: "act:view-site",
        label: "View public site",
        group: "Quick actions",
        action: () => window.open("/", "_blank"),
      },
      {
        id: "act:logout",
        label: "Sign out",
        group: "Quick actions",
        action: () => signOut(router),
      },
    ];
  }, [sections, router]);

  const openPalette = () =>
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "k", metaKey: true, ctrlKey: true }),
    );

  const bottom = sections.filter((s) => s.bottomBar);

  return (
    <div className="min-h-screen bg-bone text-ink">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[1100] focus:bg-bone focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>
      <CommandPalette items={paletteItems} />

      <header className="sticky top-0 z-40 border-b border-line bg-bone/95 backdrop-blur">
        <div className="flex h-14 items-center gap-2 px-4 lg:px-5">
          <div className="flex shrink-0 items-center gap-2">
            {side && (
              <button
                type="button"
                onClick={toggleCollapsed}
                className="hidden h-8 w-8 items-center justify-center text-ink-soft transition hover:bg-cream hover:text-ink lg:inline-flex"
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
              </button>
            )}
            <Link
              href="/sysuser"
              className="flex items-center gap-2 text-sm font-semibold text-ink pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:justify-center"
            >
              <span aria-hidden className="flex h-6 w-6 items-center justify-center bg-ink text-[11px] font-bold text-bone">
                S
              </span>
              <span className="md:max-xl:sr-only">Shaman Kathmandu</span>
            </Link>
          </div>

          <TopTabs sections={sections} activeId={active?.section.id} />

          <div className="ml-auto flex shrink-0 items-center gap-2 text-sm md:ml-0">
            <span className="hidden md:inline-flex">
              <ThemeControl iconOnly />
            </span>
            <button
              type="button"
              onClick={openPalette}
              aria-label="Search and go to"
              className="inline-flex h-9 items-center gap-2 border border-line bg-bone px-3 text-ink-soft transition hover:border-ink hover:text-ink pointer-coarse:h-11"
            >
              <Search size={14} aria-hidden />
              <span className="hidden text-xs sm:inline md:max-xl:hidden">Search</span>
              <span className="hidden xl:inline">
                <Kbd>⌘K</Kbd>
              </span>
            </button>
            <Link
              href="/"
              target="_blank"
              className="hidden h-9 items-center gap-1 px-2 text-ink-soft transition hover:text-ink xl:inline-flex"
            >
              View site <ArrowUpRight size={12} aria-hidden />
            </Link>
            <span className="hidden md:inline-flex">
              <Menu
                iconOnly
                align="end"
                label={me?.email ? `Account: ${me.email}` : "Account"}
                icon={
                  <span aria-hidden className="text-xs font-semibold uppercase">
                    {me?.email?.[0] ?? "?"}
                  </span>
                }
                items={[
                  { label: "My account", icon: <CircleUser size={14} aria-hidden />, onSelect: () => router.push("/sysuser/account") },
                  { label: "View site", icon: <ArrowUpRight size={14} aria-hidden />, onSelect: () => window.open("/", "_blank") },
                  { label: "Sign out", icon: <LogOut size={14} aria-hidden />, onSelect: () => signOut(router) },
                ]}
              />
            </span>
          </div>
        </div>
      </header>

      <div className="flex">
        {side && (
          <nav
            aria-label={`${side.section.label} pages`}
            className={`admin-scrollbar sticky top-14 hidden h-[calc(100vh-3.5rem)] shrink-0 overflow-y-auto border-r border-line bg-surface lg:block ${
              collapsed ? "w-14" : "w-56"
            }`}
          >
            <Sidebar section={side.section} activeHref={side.activeHref} collapsed={collapsed} />
          </nav>
        )}

        <main id="admin-main" className="admin-scrollbar min-w-0 flex-1 px-4 pb-24 pt-4 sm:px-6 sm:pt-6 md:pb-8">
          {/* Pages of the current section, where the sidebar isn't showing them. */}
          {side && (
            <SectionStrip section={side.section} activeHref={side.activeHref} hideAtLg={!collapsed} />
          )}
          {me?.role === "viewer" && (
            <div className="mb-4 border border-metal/40 bg-metal-tint px-4 py-3 text-sm text-metal-text">
              Read-only access — you can browse everything here, but saving
              changes needs an editor account.
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Phone and tablet: bottom bar in thumb reach. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 grid border-t border-line bg-bone/95 backdrop-blur md:hidden"
        style={{
          gridTemplateColumns: `repeat(${bottom.length + 1}, minmax(0, 1fr))`,
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        {bottom.map((s) => {
          const on = active?.section.id === s.id;
          return (
            <Link
              key={s.id}
              href={s.items[0].href}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] transition ${
                on ? "font-medium text-ink" : "text-ink-soft"
              }`}
            >
              <span className={`flex h-6 w-10 items-center justify-center ${on ? "bg-cream" : ""}`}>
                <Icon name={s.icon} size={18} />
              </span>
              {s.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${
            active && !active.section.bottomBar ? "font-medium text-ink" : "text-ink-soft"
          }`}
        >
          <span className="flex h-6 w-10 items-center justify-center">
            <MenuIcon size={18} aria-hidden />
          </span>
          Menu
        </button>
      </nav>

      <MenuSheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        sections={sections}
        activeHref={active?.item.href}
        me={me}
        onSignOut={() => signOut(router)}
      />
    </div>
  );
}

// Notion-like: the section's name, then its pages, the current one highlighted.
function Sidebar({
  section,
  activeHref,
  collapsed,
}: {
  section: NavSection;
  activeHref: string;
  collapsed: boolean;
}) {
  return (
    <div className="p-2">
      {!collapsed && (
        <div className="flex min-h-8 items-center gap-2 px-2 text-xs font-medium text-ink-soft">
          <Icon name={section.icon} size={14} />
          {section.label}
        </div>
      )}
      <ul className="space-y-0.5">
        {section.items.map((item) => {
          const on = item.href === activeHref;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                title={collapsed ? item.label : undefined}
                aria-label={collapsed ? item.label : undefined}
                aria-current={on ? "page" : undefined}
                className={`relative flex min-h-8 items-center gap-2.5 px-2 text-sm transition ${
                  on ? "bg-cream font-medium text-ink" : "text-ink-soft hover:bg-cream hover:text-ink"
                }`}
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                  <Icon name={item.icon} />
                </span>
                {!collapsed && <span>{item.label}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// The sections as tabs in the top bar (md and up). They are links, so
// keyboard and screen readers get a nav landmark and aria-current. When they do
// not all fit the row scrolls sideways, with a fade on the side that has more.
function TopTabs({ sections, activeId }: { sections: NavSection[]; activeId?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [fade, setFade] = useState({ left: false, right: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () =>
      setFade({
        left: el.scrollLeft > 1,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
      });
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure); // fires once on observe, so no first call here
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, [sections]);

  // Bring the current section into view when the page changes or the bar is narrow.
  useEffect(() => {
    const el = ref.current;
    const on = el?.querySelector<HTMLElement>("[aria-current]");
    if (!el || !on) return;
    const left = on.offsetLeft - el.offsetLeft;
    if (left < el.scrollLeft) el.scrollLeft = Math.max(0, left - 24);
    else if (left + on.offsetWidth > el.scrollLeft + el.clientWidth) el.scrollLeft = left + on.offsetWidth - el.clientWidth + 24;
  }, [activeId, sections]);

  const edge = (on: boolean) => (on ? "transparent 0, #000 28px" : "#000 0, #000 0");
  const mask = `linear-gradient(to right, ${edge(fade.left)}, ${fade.right ? "#000 calc(100% - 28px), transparent 100%" : "#000 100%, #000 100%"})`;

  return (
    <nav
      ref={ref}
      aria-label="Sections"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
      className="hidden min-w-0 flex-1 items-stretch gap-0.5 self-stretch overflow-x-auto md:flex [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {sections.map((s) => {
        const on = s.id === activeId;
        return (
          <Link
            key={s.id}
            href={s.items[0].href}
            aria-current={on ? "true" : undefined}
            className={`relative inline-flex shrink-0 items-center whitespace-nowrap px-3 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-metal ${
              on ? "font-medium text-ink" : "text-ink-soft hover:text-ink"
            }`}
          >
            {s.label}
            {on && <span aria-hidden className="absolute inset-x-2 bottom-0 h-0.5 bg-ink" />}
          </Link>
        );
      })}
    </nav>
  );
}

function SectionStrip({
  section,
  activeHref,
  hideAtLg,
}: {
  section: NavSection;
  activeHref: string;
  hideAtLg: boolean;
}) {
  return (
    <nav
      aria-label={`${section.label} page links`}
      className={`relative -mx-4 mb-4 flex flex-nowrap gap-1 overflow-x-auto border-b border-line px-4 sm:-mx-6 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
        hideAtLg ? "lg:hidden" : ""
      }`}
    >
      {section.items.map((item) => {
        const on = item.href === activeHref;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={on ? "page" : undefined}
            className={`relative -mb-px inline-flex min-h-11 shrink-0 items-center whitespace-nowrap px-3 text-sm transition ${
              on ? "font-medium text-ink" : "text-ink-soft hover:text-ink"
            }`}
          >
            {item.label}
            {on && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-ink" />}
          </Link>
        );
      })}
    </nav>
  );
}

function MenuSheet({
  open,
  onClose,
  sections,
  activeHref,
  me,
  onSignOut,
}: {
  open: boolean;
  onClose: () => void;
  sections: NavSection[];
  activeHref?: string;
  me: Me;
  onSignOut: () => void;
}) {
  const { panelRef, onKeyDown } = useOverlay(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[700] md:hidden" onKeyDown={onKeyDown}>
      <div className="absolute inset-0 bg-ink/55 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        tabIndex={-1}
        className="sk-drawer-panel absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col border-t border-line bg-bone outline-none sm:inset-x-auto sm:right-0 sm:top-0 sm:h-full sm:max-h-none sm:w-80 sm:border-l sm:border-t-0"
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="text-base font-semibold text-ink">Menu</span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center text-ink-soft hover:bg-cream hover:text-ink"
            aria-label="Close menu"
            title="Close menu"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {sections.map((s) => (
            <div key={s.id} className="mb-3">
              <div className="flex items-center gap-2 px-2 py-1 text-xs font-medium text-ink-soft">
                <Icon name={s.icon} size={12} />
                {s.label}
              </div>
              <ul>
                {s.items.map((item) => {
                  const on = item.href === activeHref;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={on ? "page" : undefined}
                        className={`flex min-h-11 items-center gap-3 px-3 text-sm ${
                          on ? "bg-cream font-medium text-ink" : "text-ink hover:bg-cream"
                        }`}
                      >
                        <Icon name={item.icon} />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <div
          className="flex flex-wrap items-center gap-2 border-t border-line bg-surface p-3"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex w-full items-center justify-between gap-3">
            <span className="text-xs font-medium text-ink-soft">Theme</span>
            <ThemeControl />
          </div>
          {me?.email && <span className="min-w-0 flex-1 truncate text-xs text-ink-soft">{me.email}</span>}
          <Link
            href="/"
            target="_blank"
            className="inline-flex h-11 items-center gap-1 border border-line bg-bone px-3 text-sm text-ink"
          >
            View site <ArrowUpRight size={12} aria-hidden />
          </Link>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex h-11 items-center gap-1.5 border border-line bg-bone px-3 text-sm text-ink"
          >
            <LogOut size={14} aria-hidden />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
