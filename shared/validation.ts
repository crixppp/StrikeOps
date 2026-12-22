import type { Envelope, SourceId } from "./types";
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const finite = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const optionalNumber = (v: unknown) => v === null || finite(v);
export function validEnvelope(
  v: unknown,
  source: SourceId,
): v is Envelope<unknown> {
  if (
    !object(v) ||
    v.source !== source ||
    typeof v.retrievedAt !== "string" ||
    !Number.isFinite(Date.parse(v.retrievedAt)) ||
    typeof v.cached !== "boolean"
  )
    return false;
  if (source === "weather") {
    if (!object(v.data)) return false;
    const w = v.data;
    return (
      finite(w.time) &&
      finite(w.lat) &&
      finite(w.lon) &&
      typeof w.model === "string" &&
      [
        "temperature",
        "humidity",
        "wind",
        "gusts",
        "direction",
        "pressure",
        "rainfall",
        "dewpoint",
        "visibility",
      ].every((k) => optionalNumber(w[k])) &&
      Array.isArray(w.hourly) &&
      w.hourly.length > 0 &&
      w.hourly.every(
        (h) =>
          object(h) &&
          finite(h.time) &&
          [
            "temperature",
            "humidity",
            "wind",
            "gusts",
            "direction",
            "rainProbability",
            "rainfall",
          ].every((k) => optionalNumber(h[k])),
      ) &&
      Array.isArray(w.daily) &&
      w.daily.length > 0 &&
      w.daily.every(
        (d) =>
          object(d) &&
          finite(d.time) &&
          finite(d.sunrise) &&
          finite(d.sunset) &&
          ["min", "max", "rain"].every((k) => optionalNumber(d[k])),
      )
    );
  }
  if (!Array.isArray(v.data)) return false;
  if (source === "incidents")
    return v.data.every(
      (i) =>
        object(i) &&
        ["id", "name", "type", "status", "agency", "location", "url"].every(
          (k) => typeof i[k] === "string",
        ) &&
        (i.lat === undefined || finite(i.lat)) &&
        (i.lon === undefined || finite(i.lon)),
    );
  if (source === "dea" || source === "firms")
    return v.data.every(
      (h) =>
        object(h) &&
        typeof h.id === "string" &&
        finite(h.lat) &&
        finite(h.lon) &&
        h.source === source &&
        (h.observedAt === undefined ||
          (typeof h.observedAt === "string" &&
            Number.isFinite(Date.parse(h.observedAt)))),
    );
  return true;
}
