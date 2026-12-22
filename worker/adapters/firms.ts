import type { Hotspot } from "../../shared/types";
import { get } from "./common";
export function parseFIRMS(csv: string, sensor: string): Hotspot[] {
  const rows = csv
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(","));
  const header = rows.shift()!;
  for (const key of ["latitude", "longitude", "acq_date", "acq_time"])
    if (!header.includes(key)) throw new Error("Invalid NASA FIRMS response");
  return rows
    .filter((r) => r.length > 1)
    .map((row, i) => {
      const p = Object.fromEntries(header.map((h, n) => [h, row[n]]));
      const lat = Number(p.latitude),
        lon = Number(p.longitude),
        time = p.acq_time?.padStart(4, "0");
      const at = new Date(
        `${p.acq_date}T${time?.slice(0, 2)}:${time?.slice(2, 4)}:00Z`,
      );
      if (
        !p.latitude ||
        !p.longitude ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        Math.abs(lat) > 90 ||
        Math.abs(lon) > 180 ||
        !Number.isFinite(at.getTime())
      )
        throw new Error("Invalid FIRMS detection");
      return {
        id: `firms:${sensor}:${p.latitude}:${p.longitude}:${at.toISOString()}:${i}`,
        lat,
        lon,
        observedAt: at.toISOString(),
        confidence: p.confidence,
        satellite: p.satellite,
        sensor,
        source: "firms" as const,
      };
    });
}
export async function firms(key: string, bbox: number[], sensor: string) {
  return parseFIRMS(
    await (
      await get(
        `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(key)}/${sensor}/${bbox.join(",")}/3`,
      )
    ).text(),
    sensor,
  );
}
