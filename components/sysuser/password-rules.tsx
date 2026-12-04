// The server's password rules, shown up front with a live tick per rule (same
// list and wording as the reset page). The server stays the real check.
export const PASSWORD_RULES: { label: string; ok: (v: string) => boolean }[] = [
  { label: "At least 12 characters", ok: (v) => v.length >= 12 },
  { label: "A lowercase letter", ok: (v) => /[a-z]/.test(v) },
  { label: "An uppercase letter", ok: (v) => /[A-Z]/.test(v) },
  { label: "A digit", ok: (v) => /\d/.test(v) },
  { label: "A symbol", ok: (v) => /[^A-Za-z0-9]/.test(v) },
];

export const passwordValid = (v: string) => PASSWORD_RULES.every((r) => r.ok(v));

export function PasswordRules({ value }: { value: string }) {
  return (
    <ul className="space-y-1 text-xs text-ink-soft" aria-label="Password rules">
      {PASSWORD_RULES.map((r) => {
        const ok = r.ok(value);
        return (
          <li key={r.label} className={ok ? "text-metal-text" : undefined}>
            <span aria-hidden="true">{ok ? "✓" : "•"}</span> {r.label}
            <span className="sr-only">{ok ? " (done)" : " (needed)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
