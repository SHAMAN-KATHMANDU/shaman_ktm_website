"use client";

import { TabLinks } from "@/components/ui/tabs";
import { useMe } from "@/components/sysuser/use-me";
import { roleAtLeast, type AdminRole } from "@/lib/auth/roles";

// Products is one area with two views (the list, and the shop order), so it is
// one sidebar item with these tabs. Arranging writes, so it is editor and above.
export function ProductTabs() {
  const role = useMe()?.user?.role as AdminRole | undefined;
  const canArrange = !!role && roleAtLeast(role, "editor");
  if (!canArrange) return null; // a single view needs no tab bar
  return (
    <TabLinks
      label="Products views"
      tabs={[
        { href: "/sysuser/products", label: "All products", exact: true },
        { href: "/sysuser/products/arrange", label: "Arrange order" },
      ]}
    />
  );
}
