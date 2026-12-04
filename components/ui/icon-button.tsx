import { ButtonHTMLAttributes, ReactNode, forwardRef } from "react";

// Icon-only button for universal icons (close, remove, more, back, search).
// The label is required: it becomes the aria-label and the tooltip. Anything
// less obvious uses <Button icon={…}>Label</Button> instead.
export const IconButton = forwardRef<
  HTMLButtonElement,
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
    icon: ReactNode;
    label: string;
    tone?: "default" | "danger";
  }
>(function IconButton({ icon, label, tone = "default", className = "", ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center transition disabled:opacity-40 pointer-coarse:h-11 pointer-coarse:w-11 ${
        tone === "danger"
          ? "text-ink-soft hover:bg-rakta-tint hover:text-rakta"
          : "text-ink-soft hover:bg-cream hover:text-ink"
      } ${className}`}
    >
      {icon}
    </button>
  );
});
