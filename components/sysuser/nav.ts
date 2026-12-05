// The one navigation config for the admin: the top bar tabs (the sections),
// the sidebar (the pages of the current section), the phone bottom bar and Menu
// sheet, the section strip and the command palette all read it.
// Pure data and functions, no React, so it can be unit-tested.
//
// Role visibility is presentation only and mirrors the old sidebar exactly:
// "staff" users see the items marked staff: true; "owner"-only items show
// only to owners; everyone else sees the rest. The server checks
// (requireRole, RoleGate) stay the real gate.

export type NavRole = "owner" | "editor" | "staff" | "viewer" | string | undefined;

export interface NavItem {
  href: string;
  label: string;
  icon: string; // lucide icon name, resolved in admin-shell.tsx
  /** Visible to the "staff" role. */
  staff?: boolean;
  /** Visible to owners only. */
  ownerOnly?: boolean;
  /** Extra path prefixes that belong to this item (e.g. blog categories). */
  also?: string[];
}

export interface NavSection {
  id: string;
  label: string;
  icon: string;
  items: NavItem[];
  /** Shown in the phone bottom bar. */
  bottomBar?: boolean;
}

export const NAV: NavSection[] = [
  {
    id: "home",
    label: "Home",
    icon: "LayoutDashboard",
    bottomBar: true,
    items: [{ href: "/sysuser", label: "Dashboard", icon: "LayoutDashboard", staff: true }],
  },
  {
    id: "sell",
    label: "Sell",
    icon: "Receipt",
    bottomBar: true,
    items: [
      { href: "/sysuser/sales", label: "Sales", icon: "Receipt", staff: true },
      { href: "/sysuser/orders", label: "Online orders", icon: "ClipboardList", staff: true },
      { href: "/sysuser/b2b", label: "Wholesale", icon: "Building2", staff: true },
      { href: "/sysuser/delivery", label: "Deliveries", icon: "Truck", staff: true },
    ],
  },
  {
    id: "stock",
    label: "Stock",
    icon: "Warehouse",
    bottomBar: true,
    items: [{ href: "/sysuser/stock", label: "Stock", icon: "Warehouse", staff: true }],
  },
  {
    id: "customers",
    label: "Customers",
    icon: "Users",
    bottomBar: true,
    items: [
      { href: "/sysuser/customers", label: "Customers", icon: "Users", staff: true },
      { href: "/sysuser/crm", label: "Leads", icon: "ContactRound", staff: true },
      { href: "/sysuser/footfall", label: "Walk-ins", icon: "Footprints", staff: true },
      { href: "/sysuser/member-leads", label: "Member sign-ups", icon: "UserPlus", staff: true },
      { href: "/sysuser/reviews", label: "Reviews", icon: "Star" },
    ],
  },
  {
    id: "products",
    label: "Products",
    icon: "Package",
    items: [
      { href: "/sysuser/products", label: "Products", icon: "Package" },
      { href: "/sysuser/bundles", label: "Bundles", icon: "ShoppingBag" },
      { href: "/sysuser/collections", label: "Collections", icon: "Boxes" },
      { href: "/sysuser/categories", label: "Categories", icon: "ListTree" },
      { href: "/sysuser/elements", label: "Elements", icon: "Sparkles" },
      { href: "/sysuser/media", label: "Photos & files", icon: "Image" },
    ],
  },
  {
    id: "website",
    label: "Website",
    icon: "Globe",
    items: [
      { href: "/sysuser/homepage", label: "Homepage", icon: "Home" },
      { href: "/sysuser/pages", label: "Pages", icon: "FileText" },
      {
        href: "/sysuser/blog",
        label: "Blog",
        icon: "Newspaper",
      },
      { href: "/sysuser/faqs", label: "FAQ", icon: "HelpCircle" },
      { href: "/sysuser/services", label: "Services", icon: "Wrench" },
      { href: "/sysuser/practitioners", label: "Practitioners", icon: "UserRound" },
      { href: "/sysuser/showrooms", label: "Showrooms", icon: "MapPin" },
      { href: "/sysuser/announcement", label: "Announcement bar", icon: "Megaphone" },
      { href: "/sysuser/marketing", label: "Ads & social", icon: "BarChart3", staff: true },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    icon: "Settings",
    items: [
      { href: "/sysuser/site", label: "Brand & SEO", icon: "Palette" },
      { href: "/sysuser/brand-voice", label: "Brand voice", icon: "FileText" },
      { href: "/sysuser/modules", label: "Website modules", icon: "ToggleRight" },
      { href: "/sysuser/redirects", label: "Redirects", icon: "ArrowRightLeft" },
      { href: "/sysuser/staff", label: "Staff", icon: "IdCard", staff: true },
      { href: "/sysuser/users", label: "Team logins", icon: "UsersRound", ownerOnly: true },
      { href: "/sysuser/activity", label: "Activity log", icon: "History", ownerOnly: true },
      { href: "/sysuser/mcp-tokens", label: "AI connections", icon: "Key" },
      { href: "/sysuser/account", label: "My account", icon: "CircleUser", staff: true },
    ],
  },
];

function visible(item: NavItem, role: NavRole): boolean {
  if (item.ownerOnly && role !== "owner") return false;
  if (role === "staff") return !!item.staff;
  return true;
}

/** The sections and items this role sees. Sections with nothing visible drop out. */
export function navForRole(role: NavRole): NavSection[] {
  return NAV.map((s) => ({ ...s, items: s.items.filter((i) => visible(i, role)) })).filter(
    (s) => s.items.length > 0,
  );
}

function matches(prefix: string, pathname: string): boolean {
  if (prefix === "/sysuser") return pathname === "/sysuser";
  return pathname === prefix || pathname.startsWith(prefix + "/");
}

/** The single active item: the longest matching href, so /blog/tags never also lights /blog twice. */
export function activeNav(
  pathname: string,
  sections: NavSection[] = NAV,
): { section: NavSection; item: NavItem } | null {
  let best: { section: NavSection; item: NavItem; len: number } | null = null;
  for (const section of sections) {
    for (const item of section.items) {
      for (const prefix of [item.href, ...(item.also ?? [])]) {
        if (matches(prefix, pathname) && (!best || prefix.length > best.len)) {
          best = { section, item, len: prefix.length };
        }
      }
    }
  }
  return best ? { section: best.section, item: best.item } : null;
}

/** What the sidebar and the phone/tablet strip list: the pages of the section the
 *  current page belongs to, with the current one marked. Null when the page has no
 *  nav home (the AI-connection approval screen), or the section is a single page
 *  (Home, Stock; for staff also Website): the top tab already says where you are. */
export function sectionPages(
  pathname: string,
  sections: NavSection[] = NAV,
): { section: NavSection; activeHref: string } | null {
  const a = activeNav(pathname, sections);
  if (!a || a.section.items.length < 2) return null;
  return { section: a.section, activeHref: a.item.href };
}
