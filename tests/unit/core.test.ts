import { describe, expect, it } from "vitest";
import { freshness } from "../../shared/freshness";
import { provider } from "../../shared/providers";
import { validEnvelope } from "../../shared/validation";
import { coordinate, distance, parseCoordinate } from "../../src/lib/geo";
import { melbourneInput, melbourneTime } from "../../src/lib/time";
import { csvCell } from "../../src/lib/storage";
const now = Date.parse("2026-12-22T00:00:00Z");
describe("source freshness", () => {
  const p = provider("incidents"),
    at = (seconds: number) => new Date(now - seconds * 1000).toISOString();
  it("keeps all six states distinct", () => {
    expect(freshness(p, at(30), true, undefined, now)).toBe("current");
    expect(freshness(p, at(200), true, undefined, now)).toBe("delayed");
    expect(freshness(p, at(700), true, undefined, now)).toBe("stale");
    expect(freshness(p, at(30), false, undefined, now)).toBe("offline");
    expect(freshness(p, undefined, true, "failed", now)).toBe("unavailable");
    expect(freshness(p, undefined, true, undefined, now)).toBe("unknown");
  });
  it("does not present failed or future-dated requests as current", () => {
    expect(freshness(p, at(30), true, "failed", now)).toBe("delayed");
    expect(freshness(p, at(-120), true, undefined, now)).toBe("unknown");
    expect(freshness(p, "corrupt", true, undefined, now)).toBe("unknown");
  });
  it("applies separate provider thresholds", () =>
    expect(freshness(provider("weather"), at(700), true, undefined, now)).toBe(
      "current",
    ));
});
describe("coordinates and Melbourne daylight saving", () => {
  it("round trips MGRS within 2 metres and identifies UTM zone", () => {
    const p = { lat: -37.8136, lon: 144.9631 };
    const m = coordinate(p.lat, p.lon, "mgrs");
    expect(distance(p, parseCoordinate(m)!)).toBeLessThan(0.002);
    expect(coordinate(p.lat, p.lon, "utm")).toMatch(/^55S/);
  });
  it("handles southern and western coordinate formats", () => {
    expect(coordinate(-37.5, -144.5, "ddm")).toContain("S");
    expect(coordinate(-37.5, -144.5, "dms")).toContain("W");
    expect(parseCoordinate("-37.5, 144.5")).toEqual({ lat: -37.5, lon: 144.5 });
    expect(parseCoordinate("99, 144")).toBeUndefined();
  });
  it("handles summer, winter, missing spring hour and repeated autumn hour", () => {
    expect(melbourneTime("2026-12-22T12:00")).toBe("2026-12-22T01:00:00.000Z");
    expect(melbourneTime("2026-07-01T12:00")).toBe("2026-07-01T02:00:00.000Z");
    expect(() => melbourneTime("2026-10-04T02:30")).toThrow("does not exist");
    expect(melbourneTime("2026-04-05T02:30")).toBe("2026-04-04T15:30:00.000Z");
    expect(melbourneInput("2026-12-22T01:00:00Z")).toBe("2026-12-22T12:00");
  });
});
it("rejects corrupted cache envelopes and accepts a successful empty dataset", () => {
  const base = {
    source: "incidents",
    retrievedAt: new Date(now).toISOString(),
    cached: true,
  };
  expect(validEnvelope({ ...base, data: [] }, "incidents")).toBe(true);
  expect(validEnvelope({ ...base, data: null }, "incidents")).toBe(false);
  expect(
    validEnvelope({ ...base, data: [{ name: "broken" }] }, "incidents"),
  ).toBe(false);
  expect(validEnvelope({ ...base, data: [] }, "dea")).toBe(false);
});
it("escapes CSV quotes and neutralises spreadsheet formulas", () => {
  expect(csvCell("=1+2")).toBe('"\'=1+2"');
  expect(csvCell('a"b')).toBe('"a""b"');
});
