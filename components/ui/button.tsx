import { ReactNode, ButtonHTMLAttributes, AnchorHTMLAttributes, forwardRef } from "react";
import Link from "next/link";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "outline";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
  loading?: boolean;
}

const VARIANT: Record<ButtonVariant, string> = {
  // Admin Save/primary presses one step darker than the storefront CTA:
  // metal-ink (AA 6.6), not metal-deep.
  primary:
    "bg-metal-ink text-bone hover:brightness-95 active:scale-[0.98]",
  secondary:
    "border border-line-strong/60 bg-bone text-ink hover:bg-cream",
  ghost:
    "text-ink hover:bg-cream",
  danger:
    "border border-rakta text-rakta hover:bg-rakta hover:text-bone",
  outline:
    "border border-metal-deep text-metal-text hover:bg-metal-deep hover:text-bone",
};

// Touch screens get 44px targets (rulebook: touch).
const SIZE: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs pointer-coarse:h-11",
  md: "h-9 px-4 text-sm pointer-coarse:h-11",
  lg: "h-11 px-5 text-base",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      icon,
      iconRight,
      loading,
      children,
      className = "",
      disabled,
      ...rest
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        type={rest.type ?? "button"}
        className={`inline-flex items-center justify-center gap-2 font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT[variant]} ${SIZE[size]} ${className}`}
        {...rest}
      >
        {loading && (
          <span className="h-2 w-2 bg-current animate-pulse" aria-hidden />
        )}
        {!loading && icon}
        {children}
        {!loading && iconRight}
      </button>
    );
  },
);

// A link that looks like a Button: navigation actions ("Record sale", "Open
// sale") stay real links, so they open in a new tab and work without script.
export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  children,
  className = "",
  ...rest
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
}) {
  return (
    <Link
      href={href}
      data-button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 font-medium transition ${VARIANT[variant]} ${SIZE[size]} ${className}`}
    >
      {icon}
      {children}
      {iconRight}
    </Link>
  );
}
