import {
  Fragment,
  ReactElement,
  ReactNode,
  cloneElement,
  forwardRef,
  isValidElement,
  useId,
} from "react";

// Labelled field. The label is wired to the control: Field gives its single
// child an id (unless it has one) and points the label at it, so clicking the
// label focuses the control and screen readers announce the name. Error text
// replaces the hint and is linked with aria-describedby.
export function Field({
  label,
  hint,
  error,
  required,
  eyebrow,
  children,
  className = "",
}: {
  label?: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  /** Storefront label: small caps with tracking (the `label-eyebrow` style) instead of the admin's 13 px label. */
  eyebrow?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const autoId = useId();
  const noteId = `${autoId}-note`;
  const child = isValidElement(children) && children.type !== Fragment
    ? (children as ReactElement<{ id?: string; "aria-describedby"?: string; "aria-labelledby"?: string; "aria-invalid"?: boolean }>)
    : null;
  const controlId = child?.props.id ?? autoId;
  const labelId = `${autoId}-label`;
  const note = error || hint;
  const control = child
    ? cloneElement(child, {
        id: controlId,
        // Names controls a <label for> cannot reach (radio groups, custom widgets).
        ...(label ? { "aria-labelledby": labelId } : {}),
        ...(note ? { "aria-describedby": noteId } : {}),
        ...(error ? { "aria-invalid": true } : {}),
      })
    : children;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <div className="flex items-baseline justify-between gap-2">
          <label
            id={labelId}
            htmlFor={child ? controlId : undefined}
            className={eyebrow ? "label-eyebrow" : "text-[13px] font-medium text-ink-soft"}
          >
            {label}
            {required && <span className="ml-1 text-rakta">*</span>}
          </label>
        </div>
      )}
      {control}
      {error ? (
        <div id={noteId} className="text-xs text-rakta" role="alert">
          {error}
        </div>
      ) : hint ? (
        <div id={noteId} className="text-xs text-ink-soft">
          {hint}
        </div>
      ) : null}
    </div>
  );
}

// `variant="storefront"` is the public site's size and look: 48 px tall, 16 px
// text (no zoom on iOS), surface ground, pine focus. The admin keeps its dense 36 px.
const INPUT_ADMIN =
  "h-9 w-full border border-line-strong bg-bone px-3 text-sm text-ink outline-none transition focus:border-metal focus:ring-[3px] focus:ring-metal/20 disabled:opacity-50 aria-invalid:border-rakta pointer-coarse:h-11 pointer-coarse:text-base";
const INPUT_STOREFRONT =
  "h-12 w-full border border-line bg-surface px-4 text-base text-ink outline-none transition placeholder:text-mute focus:border-accent focus:ring-[3px] focus:ring-accent/20 disabled:opacity-50 aria-invalid:border-rakta";

export function TextInput({
  className = "",
  variant = "admin",
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { variant?: "admin" | "storefront" }) {
  return (
    <input
      {...rest}
      className={`${variant === "storefront" ? INPUT_STOREFRONT : INPUT_ADMIN} ${className}`}
    />
  );
}

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { variant?: "admin" | "storefront" }
>(function Textarea({ className = "", variant = "admin", ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      {...rest}
      className={`${
        variant === "storefront"
          ? "w-full border border-line bg-surface px-4 py-3 text-base text-ink outline-none transition placeholder:text-mute focus:border-accent focus:ring-[3px] focus:ring-accent/20 disabled:opacity-50 aria-invalid:border-rakta"
          : "w-full border border-line-strong bg-bone px-3 py-2 text-sm text-ink outline-none transition focus:border-metal focus:ring-[3px] focus:ring-metal/20 disabled:opacity-50 aria-invalid:border-rakta pointer-coarse:text-base"
      } ${className}`}
    />
  );
});
