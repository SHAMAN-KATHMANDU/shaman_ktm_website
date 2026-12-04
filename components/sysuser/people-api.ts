import { confirm } from "@/components/ui/confirm";

// Reads the error body the sysuser API returns ({ message, errors.fieldErrors })
// so forms can show the real reason, per field and as one line.
export interface ApiFailure {
  message: string;
  fields: Record<string, string>;
}

export async function readApiError(res: Response, fallback: string): Promise<ApiFailure> {
  const j = (await res.json().catch(() => null)) as {
    message?: string;
    errors?: { fieldErrors?: Record<string, string[] | undefined> };
  } | null;
  const fields: Record<string, string> = {};
  for (const [k, v] of Object.entries(j?.errors?.fieldErrors ?? {})) {
    if (v?.[0]) fields[k] = v[0];
  }
  const first = Object.values(fields)[0];
  // The generic wrappers say nothing; the first field error says what to fix.
  const generic = !j?.message || j.message === "Validation failed" || j.message === "Invalid request";
  const message = generic ? first ?? j?.message ?? fallback : j.message!;
  return { message, fields };
}

// Closing a drawer with typed input asks first: a backdrop tap must not eat a pasted CSV or half a form.
export async function confirmDiscard(dirty: boolean): Promise<boolean> {
  if (!dirty) return true;
  return confirm({
    title: "Discard your changes?",
    description: "What you typed has not been saved.",
    confirmLabel: "Discard",
    cancelLabel: "Keep editing",
    variant: "danger",
  });
}
