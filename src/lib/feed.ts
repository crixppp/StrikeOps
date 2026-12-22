import { useCallback, useEffect, useRef, useState } from "react";
import type { Envelope, SourceId } from "../../shared/types";
import { provider } from "../../shared/providers";
import { freshness } from "../../shared/freshness";
import { validEnvelope } from "../../shared/validation";
import { storage } from "./storage";
import { useApp } from "./context";
export const health = new Map<
  SourceId,
  { envelope?: Envelope<unknown>; error?: string }
>();
const requests = new Map<string, Promise<Envelope<unknown>>>();
export async function fetchEnvelope<T>(
  path: string,
  source: SourceId,
): Promise<Envelope<T>> {
  if (!requests.has(path))
    requests.set(
      path,
      (async () => {
        const response = await fetch(`/api/${path}`, {
          signal: AbortSignal.timeout(25000),
          cache: "no-store",
        });
        const body = await response.json();
        if (!response.ok)
          throw new Error(
            body &&
              typeof body === "object" &&
              "error" in body &&
              typeof body.error === "string"
              ? body.error
              : `Source unavailable (${response.status})`,
          );
        if (!validEnvelope(body, source))
          throw new Error("Source returned an invalid response.");
        try {
          await storage.saveFeed(path, body);
        } catch {
          throw new Error(
            "Data was retrieved but could not be saved. Device storage may be full.",
          );
        }
        return body;
      })().finally(() => requests.delete(path)),
    );
  return requests.get(path)! as Promise<Envelope<T>>;
}
export function useFeed<T>(path: string, source: SourceId, enabled = true) {
  const { online, visible, data, now } = useApp();
  const [envelope, setEnvelope] = useState<Envelope<T>>(),
    [error, setError] = useState<string>(),
    [loading, setLoading] = useState(false),
    [cached, setCached] = useState(false);
  const generation = useRef(0),
    failures = useRef(0),
    next = useRef(0),
    lastPath = useRef(path);
  const p = provider(source);
  const interval =
    Math.max(p.interval, data.settings.refreshMinutes * 60) *
    (data.settings.mode === "low-data"
      ? 4
      : data.settings.mode === "battery"
        ? 12
        : 1) *
    1000;
  const refresh = useCallback(async () => {
    if (!enabled || !online || !data.settings.networkConsent) return;
    const g = generation.current;
    setLoading(true);
    try {
      const body = await fetchEnvelope<T>(path, source);
      if (g !== generation.current) return;
      setEnvelope(body);
      setCached(body.cached);
      setError(undefined);
      health.set(source, { envelope: body });
      failures.current = 0;
      next.current = Date.now() + interval;
    } catch (e) {
      if (g !== generation.current) return;
      const message = e instanceof Error ? e.message : "Source unavailable";
      setError(message);
      health.set(source, {
        envelope: health.get(source)?.envelope,
        error: message,
      });
      failures.current++;
      next.current =
        Date.now() +
        Math.min(30 * 60000, interval * 2 ** Math.min(5, failures.current));
    } finally {
      if (g === generation.current) setLoading(false);
    }
  }, [path, source, enabled, online, interval, data.settings.networkConsent]);
  useEffect(() => {
    const g = ++generation.current;
    next.current = 0;
    failures.current = 0;
    setEnvelope(undefined);
    setError(undefined);
    lastPath.current = path;
    storage
      .feed<T>(path)
      .then((saved) => {
        if (g !== generation.current) return;
        if (saved) {
          if (!validEnvelope(saved, source)) {
            setError(
              "Saved data is corrupted. Reconnect to retrieve it again.",
            );
            return;
          }
          setEnvelope(saved);
          setCached(true);
          health.set(source, { envelope: saved });
        }
      })
      .catch(() => setError("Saved data could not be read."))
      .finally(() => {
        if (g === generation.current) void refresh();
      });
    return () => {
      generation.current++;
    };
  }, [path, source, refresh]);
  useEffect(() => {
    if (
      enabled &&
      visible &&
      online &&
      !loading &&
      Date.now() >= next.current &&
      lastPath.current === path
    )
      void refresh();
  }, [now, enabled, visible, online, loading, refresh, path]);
  return {
    envelope,
    error,
    loading,
    refresh,
    cached: cached || !online || !!error,
    state: freshness(p, envelope?.retrievedAt, online, error),
  };
}
