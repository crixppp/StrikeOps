import proj4 from "proj4";
import * as mgrs from "mgrs";
import type { Settings } from "../../shared/types";
export function distance(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
) {
  const rad = Math.PI / 180,
    dlat = (b.lat - a.lat) * rad,
    dlon = (b.lon - a.lon) * rad;
  const h =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dlon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
export function coordinate(
  lat: number,
  lon: number,
  format: Settings["coordFormat"] = "dd",
) {
  const axis = (v: number, isLat: boolean) => {
    const a = Math.abs(v),
      deg = Math.floor(a);
    const sign = isLat ? (v < 0 ? "S" : "N") : v < 0 ? "W" : "E";
    return format === "ddm"
      ? `${deg}° ${((a - deg) * 60).toFixed(3)}′ ${sign}`
      : `${deg}° ${Math.floor((a - deg) * 60)}′ ${(((a - deg) * 3600) % 60).toFixed(1)}″ ${sign}`;
  };
  if (format === "dd") return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  if (format === "ddm" || format === "dms")
    return `${axis(lat, true)}  ${axis(lon, false)}`;
  if (format === "mgrs") return mgrs.forward([lon, lat], 5);
  const zone = Math.min(60, Math.floor((lon + 180) / 6) + 1);
  const [e, n] = proj4(
    "EPSG:4326",
    `+proj=utm +zone=${zone} ${lat < 0 ? "+south" : ""} +datum=WGS84 +units=m +no_defs`,
    [lon, lat],
  );
  return `${zone}${lat < 0 ? "S" : "N"} ${Math.round(e)} E ${Math.round(n)} N`;
}
export function parseCoordinate(
  input: string,
): { lat: number; lon: number } | undefined {
  const pair = input
    .trim()
    .match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/);
  if (pair) {
    const lat = +pair[1],
      lon = +pair[2];
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon };
  }
  if (/^\d{1,2}[C-HJ-NP-X]\s*[A-HJ-NP-Z]{2}/i.test(input.trim())) {
    try {
      const [lon, lat] = mgrs.toPoint(input.replace(/\s/g, "").toUpperCase());
      if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
    } catch {
      /* Invalid input. */
    }
  }
}
export const cardinal = (degrees: number) =>
  [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ][Math.round(degrees / 22.5) % 16];
