// Reads a failed admin API response into a banner message plus one message per
// field (the routes answer { message, errors: { fieldErrors } } on 400).
export interface ApiFail {
  message: string;
  fields: Record<string, string>;
}

export async function readApiError(res: Response, fallback = "Save failed"): Promise<ApiFail> {
  const j = (await res.json().catch(() => null)) as {
    message?: string;
    errors?: { fieldErrors?: Record<string, string[] | undefined> };
  } | null;
  const fields: Record<string, string> = {};
  for (const [k, v] of Object.entries(j?.errors?.fieldErrors ?? {})) {
    if (v?.[0]) fields[k] = v[0];
  }
  return { message: j?.message ?? fallback, fields };
}
