import { afterEach, describe, expect, it, vi } from "vitest";
import { parseIncidents } from "../../worker/adapters/incidents";
import { parseDEA } from "../../worker/adapters/dea";
import { parseFIRMS } from "../../worker/adapters/firms";
import { parseWeather } from "../../worker/adapters/weather";
import { handle, parseBBox } from "../../worker";
afterEach(() => vi.unstubAllGlobals());
describe("provider validation", () => {
  it("preserves incident terminology, source timestamp and size without inventing warning levels", () => {
    const rows = parseIncidents({
      results: [
        {
          incidentNo: 1,
          name: "TEST FIXTURE",
          incidentType: "GRASS",
          incidentStatus: "Not Yet Under Control",
          incidentLocation: "FIXTURE",
          agency: "CFA",
          incidentSizeFmt: "Small",
          lastUpdatedDt: 1797897600000,
          latitude: -37,
          longitude: 145,
        },
      ],
    });
    expect(rows[0].status).toBe("Not Yet Under Control");
    expect(rows[0].warning).toBeUndefined();
    expect(rows[0].size).toBe("Small");
    expect(rows[0].updatedAt).toMatch(/Z$/);
  });
  it("distinguishes empty incident response from malformed/error response", () => {
    expect(parseIncidents({ results: [] })).toEqual([]);
    expect(() => parseIncidents({ error: "failed" })).toThrow();
    expect(() => parseIncidents({ results: [{}] })).toThrow();
  });
  it("reads actual DEA field names and rejects missing geometries / truncated results", () => {
    const f = {
      type: "Feature",
      id: "1",
      geometry: { type: "Point", coordinates: [145, -37] },
      properties: {
        id: 1,
        datetime: "2026-12-22T00:00:00Z",
        sensor: "VIIRS",
        confidence: 80,
      },
    };
    expect(
      parseDEA({ type: "FeatureCollection", features: [f] })[0].observedAt,
    ).toBe("2026-12-22T00:00:00.000Z");
    expect(() =>
      parseDEA({ type: "FeatureCollection", features: [{}] }),
    ).toThrow();
    expect(() =>
      parseDEA({ type: "FeatureCollection", features: Array(5000).fill(f) }),
    ).toThrow("limit");
  });
  it("parses FIRMS UTC acquisition dates without using the device timezone", () => {
    const csv =
      "latitude,longitude,acq_date,acq_time,confidence,satellite\n-37,145,2026-12-22,0350,n,20";
    expect(parseFIRMS(csv, "VIIRS_NOAA20_NRT")[0].observedAt).toBe(
      "2026-12-22T03:50:00.000Z",
    );
    expect(() => parseFIRMS("Invalid MAP_KEY", "VIIRS_NOAA20_NRT")).toThrow();
  });
  it("rejects invalid forecasts rather than displaying zeroes", () =>
    expect(() =>
      parseWeather({ current: {}, hourly: {}, daily: {} }, "best_match"),
    ).toThrow());
});
describe("Worker API failure and security behaviour", () => {
  it("keeps gated incidents unavailable, never an empty successful result", async () => {
    const r = await handle(new Request("https://app.test/api/incidents"), {});
    expect(r.status).toBe(503);
    expect(await r.text()).not.toContain('"data":[]');
  });
  it("returns an explicit provider failure on rate limits upstream", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("limited", { status: 429 })),
    );
    const r = await handle(new Request("https://app.test/api/incidents"), {
      INCIDENT_FEED_ENABLED: "true",
    });
    expect(r.status).toBe(502);
    expect(await r.text()).not.toContain('"data":[]');
  });
  it("requires FIRMS credentials without exposing their values", async () => {
    const r = await handle(
      new Request(
        "https://app.test/api/hotspots?bbox=144,-38,146,-36&source=firms",
      ),
      {},
    );
    expect(r.status).toBe(503);
    expect(await r.text()).toContain("MAP_KEY");
  });
  it("validates viewport and weather queries, unknown routes and methods", async () => {
    expect(() => parseBBox("1,2,3,4")).toThrow();
    expect(() => parseBBox("140,-40,150,-33")).toThrow();
    expect(parseBBox("144,-38,146,-36")).toEqual([144, -38, 146, -36]);
    for (const route of [
      "weather?lat=x&lon=145",
      "weather?lat=-37&lon=145&model=invalid",
      "hotspots?bbox=144,-38,146,-36&source=evil",
    ])
      expect(
        (await handle(new Request(`https://app.test/api/${route}`), {})).status,
      ).toBe(400);
    expect(
      (
        await handle(
          new Request("https://app.test/api/proxy?url=https://example.com"),
          {},
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await handle(
          new Request("https://app.test/api/weather", { method: "POST" }),
          {},
        )
      ).status,
    ).toBe(405);
  });
  it("enforces native rate limits before requesting providers", async () => {
    const request = new Request("https://app.test/api/health", {
      headers: { "CF-Connecting-IP": "192.0.2.1" },
    });
    const r = await handle(request, {
      RATE_LIMITER: { limit: async () => ({ success: false }) },
    });
    expect(r.status).toBe(429);
    expect(r.headers.get("Retry-After")).toBe("60");
  });
});
