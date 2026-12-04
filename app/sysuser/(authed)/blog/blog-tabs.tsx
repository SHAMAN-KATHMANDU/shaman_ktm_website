import { TabLinks } from "@/components/ui/tabs";

// Blog is one area with three views, so it is one sidebar item with these tabs.
export function BlogTabs() {
  return (
    <TabLinks
      label="Blog views"
      tabs={[
        { href: "/sysuser/blog", label: "Posts" },
        { href: "/sysuser/blog/categories", label: "Categories" },
        { href: "/sysuser/blog/tags", label: "Tags" },
      ]}
    />
  );
}
