import { incidents } from "./adapters/incidents";
import { dea } from "./adapters/dea";
import { firms } from "./adapters/firms";
import { weather } from "./adapters/weather";
import { providers, provider } from "../shared/providers";
import type { Envelope, SourceId } from "../shared/types";
export interface Env {
  INCIDENT_FEED_ENABLED?: string;
  FIRMS_MAP_KEY?: string;
  RATE_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}
const pending = new Map<string, Promise<Envelope<unknown>>>();
const circuit = new Map<string, { failures: number; retryAt: number }>();
export function parseBBox(value: string | null): number[] {
  if (!value || !/^-?[\d.]+,-?[\d.]+,-?[\d.]+,-?[\d.]+$/.test(value))
    throw new Error("A valid west,south,east,north bbox is required");
  const b = value.split(",").map(Number);
  if (
    b.some((n) => !Number.isFinite(n)) ||
    b[0] < 140 ||
    b[2] > 150.5 ||
    b[1] < -40 ||
    b[3] > -33 ||
    b[0] >= b[2] ||
    b[1] >= b[3] ||
    (b[2] - b[0]) * (b[3] - b[1]) > 35
  )
    throw new Error(
      "Select a smaller area within Victoria and its border region (maximum 35 square degrees).",
    );
  return b.map((n) => Math.round(n * 100) / 100);
}
const reply = (
  data: unknown,
  status = 200,
  extra: Record<string, string> = {},
) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
  });
export async function handle(
  request: Request,
  env: Env,
  ctx?: Pick<ExecutionContext, "waitUntil">,
): Promise<Response> {
  if (request.method !== "GET")
    return reply({ error: "Method not allowed" }, 405, { Allow: "GET" });
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return reply({ error: "Cross-site API requests are not supported" }, 403);
  if (env.RATE_LIMITER) {
    const { success } = await env.RATE_LIMITER.limit({
      key: request.headers.get("CF-Connecting-IP") || "local",
    });
    if (!success)
      return reply(
        { error: "Request limit reached. Please try again in one minute." },
        429,
        { "Retry-After": "60" },
      );
  }
  const url = new URL(request.url),
    route = url.pathname.replace(/^\/api\//, "");
  if (route === "health")
    return reply({
      providers: providers.map((p) => ({
        id: p.id,
        configured:
          ["dea", "weather"].includes(p.id) ||
          (p.id === "incidents" && env.INCIDENT_FEED_ENABLED === "true") ||
          (p.id === "firms" && !!env.FIRMS_MAP_KEY),
      })),
      rateLimiting: !!env.RATE_LIMITER,
    });
  let id: SourceId, loader: () => Promise<unknown>;
  try {
    if (route === "incidents") {
      id = "incidents";
      if (env.INCIDENT_FEED_ENABLED !== "true")
        return reply(
          {
            error:
              "Incident feed disabled until EMV developer permission / terms are confirmed. Open VicEmergency for official incidents and warnings.",
          },
          503,
        );
      loader = incidents;
    } else if (route === "hotspots") {
      const bbox = parseBBox(url.searchParams.get("bbox"));
      const source = url.searchParams.get("source") || "dea";
      if (source !== "dea" && source !== "firms")
        throw new Error("Unknown satellite provider");
      id = source;
      const sensor = url.searchParams.get("sensor") || "VIIRS_NOAA20_NRT";
      if (
        ![
          "VIIRS_NOAA20_NRT",
          "VIIRS_NOAA21_NRT",
          "VIIRS_SNPP_NRT",
          "MODIS_NRT",
        ].includes(sensor)
      )
        throw new Error("Unsupported sensor");
      if (id === "firms" && !env.FIRMS_MAP_KEY)
        return reply(
          {
            error:
              "NASA FIRMS needs a MAP_KEY stored as a Worker secret. DEA is available without a key.",
          },
          503,
        );
      url.searchParams.set("bbox", bbox.join(","));
      loader =
        id === "dea"
          ? () => dea(bbox)
          : () => firms(env.FIRMS_MAP_KEY!, bbox, sensor);
    } else if (route === "weather") {
      id = "weather";
      const rawLat = url.searchParams.get("lat"),
        rawLon = url.searchParams.get("lon");
      const lat = Number(rawLat),
        lon = Number(rawLon),
        model = url.searchParams.get("model") || "best_match";
      if (
        !rawLat ||
        !rawLon ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        lat < -44 ||
        lat > -10 ||
        lon < 112 ||
        lon > 154 ||
        !["best_match", "ecmwf_ifs025", "gfs_seamless"].includes(model)
      )
        throw new Error(
          "Select valid Australian coordinates and a supported weather model",
        );
      // Coarse coordinates reduce query cardinality and avoid passing precise GPS positions upstream.
      const la = Math.round(lat * 100) / 100,
        lo = Math.round(lon * 100) / 100;
      url.searchParams.set("lat", String(la));
      url.searchParams.set("lon", String(lo));
      loader = () => weather(la, lo, model);
    } else if (route === "search") {
      const q = url.searchParams.get("q")?.trim();
      if (!q || q.length < 2 || q.length > 100)
        throw new Error("Search needs 2–100 characters");
      const target = new URL("https://geocoding-api.open-meteo.com/v1/search");
      target.search = new URLSearchParams({
        name: q,
        count: "8",
        language: "en",
        format: "json",
        countryCode: "AU",
      }).toString();
      const { get, record } = await import("./adapters/common");
      const raw = record(await (await get(target)).json());
      if (raw.results !== undefined && !Array.isArray(raw.results))
        throw new Error("Invalid geocoding response");
      return reply({ results: (raw.results || []) as unknown[] });
    } else return reply({ error: "Unknown API route" }, 404);
  } catch (e) {
    return reply(
      { error: e instanceof Error ? e.message : "Invalid request" },
      400,
    );
  }
  // Ignore arbitrary query parameters; the worker is never an open proxy.
  const allowed =
    route === "weather"
      ? ["lat", "lon", "model"]
      : route === "hotspots"
        ? ["bbox", "source", "sensor"]
        : [];
  for (const key of [...url.searchParams.keys()])
    if (!allowed.includes(key)) url.searchParams.delete(key);
  url.searchParams.sort();
  const cacheKey = new Request(url.toString());
  const cache =
    typeof caches !== "undefined" && "default" in caches
      ? (caches as unknown as { default: Cache }).default
      : undefined;
  const hit = await cache?.match(cacheKey);
  if (hit)
    return reply({
      ...((await hit.json()) as Envelope<unknown>),
      cached: true,
    });
  const key = url.toString(),
    blocked = circuit.get(key);
  if (blocked && blocked.retryAt > Date.now())
    return reply(
      { error: "Provider temporarily unavailable; backing off before retry." },
      503,
      {
        "Retry-After": String(Math.ceil((blocked.retryAt - Date.now()) / 1000)),
      },
    );
  try {
    let task = pending.get(key);
    if (!task) {
      task = loader().then((data) => {
        const records = Array.isArray(data) ? data : [];
        const dates = records
          .map((r) => r.updatedAt || r.observedAt)
          .filter(Boolean)
          .sort();
        return {
          source: id,
          data,
          retrievedAt: new Date().toISOString(),
          publishedAt:
            id === "weather"
              ? new Date((data as { time: number }).time * 1000).toISOString()
              : dates.at(-1),
          cached: false,
          limitations: provider(id).limitations,
        };
      });
      pending.set(key, task);
    }
    const body = await task;
    circuit.delete(key);
    if (cache) {
      const operation = cache.put(
        cacheKey,
        Response.json(body, {
          headers: {
            "Cache-Control": `public, max-age=${provider(id).interval}`,
          },
        }),
      );
      if (ctx) ctx.waitUntil(operation);
      else await operation;
    }
    return reply(body);
  } catch {
    const failures = Math.min(6, (blocked?.failures || 0) + 1);
    if (circuit.size > 300) circuit.clear();
    circuit.set(key, { failures, retryAt: Date.now() + 15000 * 2 ** failures });
    return reply(
      {
        error:
          "The provider could not be retrieved or returned an invalid response. Last saved information may be available on this device. Try a smaller map area if requesting hotspots.",
      },
      502,
    );
  } finally {
    pending.delete(key);
  }
}
export default { fetch: handle };
