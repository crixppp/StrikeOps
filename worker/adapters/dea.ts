import type { Hotspot } from "../../shared/types";
import { get, iso, num, record, str } from "./common";
export function parseDEA(raw: unknown): Hotspot[] {
  const root = record(raw);
  if (root.type !== "FeatureCollection" || !Array.isArray(root.features))
    throw new Error("Invalid DEA feature collection");
  if (root.features.length >= 5000)
    throw new Error(
      "DEA result limit reached. Zoom in to a smaller area; incomplete results are not displayed.",
    );
  return root.features.map((value) => {
    const f = record(value),
      p = record(f.properties),
      g = record(f.geometry);
    if (g.type !== "Point" || !Array.isArray(g.coordinates))
      throw new Error("Invalid DEA geometry");
    const [lon, lat] = g.coordinates;
    if (
      num(lat) === undefined ||
      num(lon) === undefined ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180
    )
      throw new Error("Invalid DEA coordinates");
    return {
      id: `dea:${str(p.id) || str(f.id)}`,
      lat,
      lon,
      observedAt: iso(p.datetime),
      sensor: str(p.sensor) || undefined,
      satellite: str(p.satellite) || undefined,
      confidence: str(p.confidence) || undefined,
      source: "dea" as const,
    };
  });
}
export async function dea(bbox: number[]) {
  const url = new URL("https://hotspots.dea.ga.gov.au/geoserver/ows");
  url.search = new URLSearchParams({
    service: "WFS",
    version: "1.0.0",
    request: "GetFeature",
    typeName: "public:hotspots_three_days",
    outputFormat: "application/json",
    srsName: "EPSG:4326",
    bbox: `${bbox.join(",")},EPSG:4326`,
    maxFeatures: "5000",
    sortBy: "datetime D",
  }).toString();
  return parseDEA(await (await get(url)).json());
}
