import type { Freshness, Provider } from "./types";
export function freshness(
  p: Provider,
  retrievedAt: string | undefined,
  online: boolean,
  error?: string,
  now = Date.now(),
): Freshness {
  if (!online) return "offline";
  if (!retrievedAt) return error ? "unavailable" : "unknown";
  const age = (now - Date.parse(retrievedAt)) / 1000;
  if (!Number.isFinite(age) || age < -60) return "unknown";
  if (age > p.staleAfter) return "stale";
  if (error || age > p.delayedAfter) return "delayed";
  return "current";
}
