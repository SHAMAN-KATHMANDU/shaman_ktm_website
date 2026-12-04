// Reads a failed admin API response: one banner message plus one message per
// field (the routes answer { message, errors: { fieldErrors } } on 400). The one
// reader every screen uses, so the same failure reads the same everywhere.
export interface ApiFailure {
  message: string;
  fields: Record<string, string>;
}

export async function readApiError(res: Response | null | undefined, fallback = "Save failed"): Promise<ApiFailure> {
  const j = (await res?.json().catch(() => null)) as {
    message?: string;
    errors?: { fieldErrors?: Record<string, string[] | undefined> };
  } | null;
  const fields: Record<string, string> = {};
  for (const [k, v] of Object.entries(j?.errors?.fieldErrors ?? {})) {
    if (v?.[0]) fields[k] = v[0];
  }
  const first = Object.values(fields)[0];
  // The generic wrappers say nothing; the first field error says what to fix.
  const generic = !j?.message || j.message === "Validation failed" || j.message === "Invalid request" || j.message === "ok";
  const message = generic ? (first ?? j?.message ?? fallback) : j.message!;
  return { message, fields };
}

/** Just the message, for toasts and banners that have no per-field errors. */
export async function apiErrorMessage(res: Response | null | undefined, fallback = "Save failed"): Promise<string> {
  return (await readApiError(res, fallback)).message;
}
