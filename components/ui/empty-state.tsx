import { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  description,
  action,
  surface,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  /** Storefront panels sit on the plaster ground, so they use the surface colour. */
  surface?: boolean;
}) {
  return (
    <div data-panel className={`border border-line px-6 py-12 text-center ${surface ? "bg-surface" : "bg-bone"}`}>
      {icon && (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center bg-cream text-ink-soft">
          {icon}
        </div>
      )}
      <h3 className="font-display text-base text-ink">
        {title}
      </h3>
      {description && (
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
