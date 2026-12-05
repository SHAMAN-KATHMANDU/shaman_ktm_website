import type { Metadata } from "next";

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
    <div data-admin-theme className="min-h-screen bg-bone text-ink">
      {children}
    </div>
  );
}
