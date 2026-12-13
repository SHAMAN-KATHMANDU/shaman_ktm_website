/**
 * The listed fields that the payload actually carries ("" becomes null). Fields
 * added after a client was written are left as they are when it omits them.
 */
export function definedOnly<T extends object, K extends keyof T>(d: T, keys: readonly K[]) {
  const out: { [P in K]?: Exclude<T[P], undefined> | null } = {};
  for (const k of keys) if (d[k] !== undefined) out[k] = d[k] === "" ? null : (d[k] as Exclude<T[K], undefined>);
  return out;
}
