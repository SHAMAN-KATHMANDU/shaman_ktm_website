"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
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
import { activeNav, navForRole, type NavSection } from "./nav";
import { useMe } from "./use-me";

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

// Layout: header on top. From 1024px a sidebar of seven sections, the active
// one opened to show its pages (collapsible to an icon rail). Below 1024px a
// bottom bar (Home, Sell, Stock, Customers, Menu) and, above the page, a strip
// with the pages of the current section.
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
        <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleCollapsed}
              className="hidden h-8 w-8 items-center justify-center text-ink-soft transition hover:bg-cream hover:text-ink lg:inline-flex"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
            <Link
              href="/sysuser"
              className="font-display text-lg font-bold uppercase tracking-[0.12em] text-ink"
            >
              Shaman CMS
            </Link>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <button
              type="button"
              onClick={openPalette}
              aria-label="Search and go to"
              className="inline-flex h-9 items-center gap-2 border border-line bg-bone px-3 text-ink-soft transition hover:border-ink hover:text-ink pointer-coarse:h-11"
            >
              <Search size={14} aria-hidden />
              <span className="hidden text-xs sm:inline">Search</span>
              <span className="hidden md:inline">
                <Kbd>⌘K</Kbd>
              </span>
            </button>
            <Link
              href="/"
              target="_blank"
              className="hidden h-9 items-center gap-1 px-2 text-ink-soft transition hover:text-ink lg:inline-flex"
            >
              View site <ArrowUpRight size={12} aria-hidden />
            </Link>
            {me?.email && (
              <Link
                href="/sysuser/account"
                className="hidden h-9 items-center gap-2 px-1 transition hover:text-metal-text lg:inline-flex"
                title="My account"
              >
                <span className="flex h-7 w-7 items-center justify-center bg-metal-deep text-[10px] font-bold uppercase text-bone">
                  {me.email[0]}
                </span>
                <span className="hidden text-xs text-ink-soft xl:inline">{me.email}</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => signOut(router)}
              className="hidden h-9 items-center gap-1.5 border border-line px-3 text-xs text-ink hover:bg-surface lg:inline-flex"
            >
              <LogOut size={12} aria-hidden />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        <nav
          aria-label="Admin sections"
          className={`admin-scrollbar sticky top-14 hidden h-[calc(100vh-3.5rem)] shrink-0 overflow-y-auto bg-ink lg:block ${
            collapsed ? "w-14" : "w-56"
          }`}
        >
          <Sidebar sections={sections} active={active} collapsed={collapsed} />
        </nav>

        <main id="admin-main" className="admin-scrollbar min-w-0 flex-1 px-4 pb-24 pt-4 sm:px-6 sm:pt-6 lg:pb-8">
          {/* Pages of the current section, where the sidebar isn't showing them. */}
          {active && active.section.items.length > 1 && (
            <SectionStrip section={active.section} activeHref={active.item.href} hideAtLg={!collapsed} />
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
        className="fixed inset-x-0 bottom-0 z-40 grid border-t border-line bg-bone lg:hidden"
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
                on ? "font-semibold text-metal-ink" : "text-ink-soft"
              }`}
            >
              <span className={`flex h-6 w-10 items-center justify-center ${on ? "bg-metal-tint" : ""}`}>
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
            active && !active.section.bottomBar ? "font-semibold text-metal-ink" : "text-ink-soft"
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

function Sidebar({
  sections,
  active,
  collapsed,
}: {
  sections: NavSection[];
  active: ReturnType<typeof activeNav>;
  collapsed: boolean;
}) {
  return (
    <div className="space-y-1 p-2">
      {sections.map((s) => {
        const isActive = active?.section.id === s.id;
        const single = s.items.length === 1;
        return (
          <div key={s.id}>
            <Link
              href={s.items[0].href}
              title={collapsed ? s.label : undefined}
              aria-label={collapsed ? s.label : undefined}
              aria-current={single && isActive ? "page" : undefined}
              className={`relative flex min-h-9 items-center gap-2.5 px-2 text-sm transition ${
                isActive
                  ? "font-semibold text-bone"
                  : "text-cream/65 hover:bg-cream/[0.07] hover:text-cream"
              } ${isActive && (single || collapsed) ? "bg-cream/[0.07]" : ""}`}
            >
              {isActive && (single || collapsed) && (
                <span className="absolute left-0 top-1 h-[calc(100%-0.5rem)] w-0.5 bg-cream" />
              )}
              <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                <Icon name={s.icon} />
              </span>
              {!collapsed && <span>{s.label}</span>}
            </Link>
            {isActive && !single && !collapsed && (
              <ul className="mb-2 mt-0.5 space-y-0.5 border-l border-cream/15 pl-2" style={{ marginLeft: "1.1rem" }}>
                {s.items.map((item) => {
                  const on = active?.item.href === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={on ? "page" : undefined}
                        className={`relative flex min-h-8 items-center px-2 text-[13px] transition ${
                          on
                            ? "bg-cream/[0.07] font-semibold text-bone"
                            : "text-cream/60 hover:bg-cream/[0.07] hover:text-cream"
                        }`}
                      >
                        {on && (
                          <span className="absolute left-0 top-1 h-[calc(100%-0.5rem)] w-0.5 bg-cream" />
                        )}
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </div>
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
      aria-label={`${section.label} pages`}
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
              on ? "font-semibold text-ink" : "text-ink-soft hover:text-ink"
            }`}
          >
            {item.label}
            {on && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-metal" />}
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
    <div className="fixed inset-0 z-[700] lg:hidden" onKeyDown={onKeyDown}>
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
          <span className="font-display text-lg text-ink">Menu</span>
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
              <div className="flex items-center gap-2 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-soft">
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
                          on ? "bg-metal-tint font-semibold text-metal-ink" : "text-ink hover:bg-cream"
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
