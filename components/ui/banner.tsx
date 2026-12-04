import { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";

// Persistent message inside a page or form. Rulebook: an error the user must
// act on is a Banner (or a field error), never only a toast.
const TONE = {
  error: { box: "border-rakta/40 bg-rakta-tint", fg: "text-rakta-deep", Icon: AlertTriangle },
  warning: { box: "border-metal/50 bg-metal-tint", fg: "text-metal-ink", Icon: AlertTriangle },
  info: { box: "border-info/40 bg-info-tint", fg: "text-info-deep", Icon: Info },
  success: { box: "border-accent/40 bg-accent-tint", fg: "text-accent-deep", Icon: CheckCircle2 },
} as const;

export function Banner({
  tone = "info",
  title,
  children,
  action,
}: {
  tone?: keyof typeof TONE;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const t = TONE[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      data-panel
      className={`flex flex-wrap items-start gap-3 border p-3 ${t.box}`}
    >
      <t.Icon size={18} className={`mt-0.5 shrink-0 ${t.fg}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className={`text-sm font-medium ${t.fg}`}>{title}</div>
        {children && <div className="mt-0.5 text-xs text-ink-soft">{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
