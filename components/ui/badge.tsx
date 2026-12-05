import { ReactNode } from "react";

export type BadgeTone = "neutral" | "gold" | "success" | "danger" | "muted";

// Tones ride the one status taxonomy (see components/shared/status-pill.tsx):
// gold = waiting · success = settled · danger = attention.
const TONE: Record<BadgeTone, string> = {
  neutral: "border-transparent bg-cream text-ink-soft",
  gold: "border-transparent bg-warn-tint text-warn-text",
  success: "border-transparent bg-accent-tint text-accent-deep",
  danger: "border-transparent bg-rakta-tint text-rakta-deep",
  muted: "border-line bg-transparent text-ink-soft",
};

export function Badge({
  children,
  tone = "neutral",
  icon,
  className = "",
}: {
  children: ReactNode;
  tone?: BadgeTone;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <span
      data-tag
      className={`inline-flex items-center gap-1 border px-2 py-0.5 text-xs font-medium ${TONE[tone]} ${className}`}
    >
      {icon}
      {children}
    </span>
  );
}
