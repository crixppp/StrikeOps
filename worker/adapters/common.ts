export function record(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new Error("Invalid provider object");
  return v as Record<string, unknown>;
}
export const str = (v: unknown): string =>
  typeof v === "string" ? v : typeof v === "number" ? String(v) : "";
export const num = (v: unknown): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;
export function iso(v: unknown): string | undefined {
  if (typeof v !== "number" && typeof v !== "string") return;
  const d = new Date(v);
  return Number.isFinite(d.getTime()) ? d.toISOString() : undefined;
}
export async function get(url: URL | string): Promise<Response> {
  const r = await fetch(url, {
    headers: {
      "User-Agent": "StrikeOps/0.1 (+https://github.com/crixppp/StrikeOps)",
      Accept: "application/json,text/csv",
    },
    signal: AbortSignal.timeout(18000),
    redirect: "manual",
  });
  if (!r.ok) throw new Error(`Provider request failed (${r.status})`);
  return r;
}
