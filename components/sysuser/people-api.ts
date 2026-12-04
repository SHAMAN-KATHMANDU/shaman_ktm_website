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
  const message =
    j?.message && j.message !== "Validation failed" ? j.message : first ?? j?.message ?? fallback;
  return { message, fields };
}
