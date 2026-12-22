import type { Incident } from "../../shared/types";
import { get, iso, num, record, str } from "./common";
export const INCIDENT_ENDPOINT =
  "https://data.emergency.vic.gov.au/Show?pageId=getIncidentJSON";
export function parseIncidents(raw: unknown): Incident[] {
  const root = record(raw);
  if (!Array.isArray(root.results))
    throw new Error("Incident feed schema changed; results array missing");
  return root.results.map((value) => {
    const r = record(value);
    if (!str(r.incidentNo) || !str(r.incidentStatus) || !str(r.incidentType))
      throw new Error("Invalid incident record");
    const lat = num(r.latitude),
      lon = num(r.longitude);
    if (
      (lat !== undefined && Math.abs(lat) > 90) ||
      (lon !== undefined && Math.abs(lon) > 180)
    )
      throw new Error("Invalid incident coordinates");
    return {
      id: `cfa:${str(r.incidentNo)}`,
      name: str(r.name) || str(r.incidentLocation),
      type: str(r.incidentType),
      status: str(r.incidentStatus),
      agency: str(r.agency) || str(r.territory) || "Not published",
      location: str(r.incidentLocation),
      lat,
      lon,
      size: str(r.incidentSizeFmt) || str(r.incidentSize) || undefined,
      updatedAt: iso(r.lastUpdatedDt),
      url: "https://www.emergency.vic.gov.au/",
    };
  });
}
export async function incidents() {
  return parseIncidents(await (await get(INCIDENT_ENDPOINT)).json());
}
