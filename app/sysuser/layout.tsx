import type { Metadata } from "next";
import { ThemeSync } from "@/components/sysuser/theme";
import { THEME_SCRIPT } from "@/components/sysuser/theme-script";

export const metadata: Metadata = {
  title: "Shaman CMS",
  robots: { index: false, follow: false },
};

export default function SysuserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // data-admin-mode is set by the script below before first paint, so the
    // server markup differs from the DOM on purpose.
    <div data-admin-theme suppressHydrationWarning className="min-h-screen bg-bone text-ink">
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      <ThemeSync />
      {children}
    </div>
  );
}
