// Turns a failed admin API response into one sentence for a toast or Banner:
// the first field error ("slug: Slug must be lower-kebab-case"), else the
// form error, else the server message, else the fallback.
export async function apiErrorMessage(res: Response, fallback: string): Promise<string> {
  const j = (await res.json().catch(() => null)) as {
    message?: string;
    errors?: { fieldErrors?: Record<string, string[]>; formErrors?: string[] };
  } | null;
  const field = j?.errors?.fieldErrors
    ? Object.entries(j.errors.fieldErrors).flatMap(([name, msgs]) => (msgs ?? []).map((m) => `${name}: ${m}`))[0]
    : undefined;
  return field ?? j?.errors?.formErrors?.[0] ?? j?.message ?? fallback;
}
