import { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

// A page or list that failed to load: what went wrong and what to do.
export function ErrorState({
  title = "Could not load this",
  description = "Check your connection and try again.",
  onRetry,
  retryLabel = "Try again",
  action,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  action?: ReactNode;
}) {
  return (
    <div role="alert" data-panel className="border border-rakta/40 bg-rakta-tint p-8 text-center">
      <AlertTriangle size={20} className="mx-auto mb-2 text-rakta-deep" aria-hidden />
      <h3 className="font-display text-lg text-ink">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">{description}</p>
      {(onRetry || action) && (
        <div className="mt-4 flex justify-center gap-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="h-9 border border-line bg-bone px-4 text-sm text-ink hover:border-ink pointer-coarse:h-11"
            >
              {retryLabel}
            </button>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
