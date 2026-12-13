import { prisma } from "@/lib/db";

// Redirects edited in the admin and through the MCP tools (the Redirect table).
// Until the SEO audit of 2026-12 nothing read this table, so no redirect ever fired.
// The whole enabled set is small; it is held for a minute per server process.
type Rule = { to: string; status: 301 | 302 | 307 | 308 };
const TTL_MS = 60_000;
let cached: { until: number; rules: Map<string, Rule> } | null = null;

const key = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path).toLowerCase();

async function rules(): Promise<Map<string, Rule>> {
  if (cached && cached.until > Date.now()) return cached.rules;
  try {
    const rows = await prisma.redirect.findMany({
      where: { enabled: true },
      select: { fromPath: true, toPath: true, statusCode: true },
    });
    const map = new Map<string, Rule>();
    for (const r of rows) {
      const status = [301, 302, 307, 308].includes(r.statusCode) ? (r.statusCode as Rule["status"]) : 308;
      map.set(key(r.fromPath), { to: r.toPath, status });
    }
    cached = { until: Date.now() + TTL_MS, rules: map };
  } catch {
    // Database unreachable: keep serving the last good set (or none) rather than failing the page.
    cached = { until: Date.now() + 5_000, rules: cached?.rules ?? new Map() };
  }
  return cached.rules;
}

/** The redirect for a locale-normalized path, or null. A target to the same path is ignored. */
export async function cmsRedirectFor(path: string): Promise<Rule | null> {
  const rule = (await rules()).get(key(path));
  if (!rule || key(rule.to.split("?")[0]) === key(path)) return null;
  return rule;
}

/** Test hook: forget the cached set. */
export function resetCmsRedirects() {
  cached = null;
}
