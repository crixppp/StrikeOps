import type { Provider } from "./types";
export const providers: Provider[] = [
  {
    id: "incidents",
    name: "CFA / VicEmergency incidents",
    url: "https://www.emergency.vic.gov.au/",
    docs: "https://www.cfa.vic.gov.au/rss-feeds",
    interval: 60,
    delayedAfter: 180,
    staleAfter: 600,
    attribution: "CFA / Emergency Management Victoria",
    limitations:
      "Developer permission must be confirmed before enabling. Incidents and planned burns only; warning areas and fire boundaries are not supplied. A quiet feed does not mean an area is safe.",
  },
  {
    id: "dea",
    name: "DEA Hotspots",
    url: "https://hotspots.dea.ga.gov.au/",
    docs: "https://knowledge.dea.ga.gov.au/data/product/dea-hotspots/",
    interval: 600,
    delayedAfter: 1800,
    staleAfter: 7200,
    attribution: "Geoscience Australia, DEA Hotspots (CC BY 4.0)",
    limitations:
      "Thermal detections, not confirmed fires or boundaries. Not real time. Cloud, smoke and satellite coverage cause omissions. Not for safety of life decisions. Viewport limited; age indicates observation time.",
  },
  {
    id: "firms",
    name: "NASA FIRMS",
    url: "https://firms.modaps.eosdis.nasa.gov/",
    docs: "https://firms.modaps.eosdis.nasa.gov/api/area/",
    interval: 900,
    delayedAfter: 3600,
    staleAfter: 14400,
    attribution: "NASA FIRMS / EOSDIS",
    limitations:
      "Requires a backend MAP_KEY. Near-real-time observations may be hours old. Thermal detections are not confirmed incidents. One satellite provider is shown at a time to avoid duplicate visualisations.",
  },
  {
    id: "weather",
    name: "Open-Meteo",
    url: "https://open-meteo.com/",
    docs: "https://open-meteo.com/en/docs",
    interval: 900,
    delayedAfter: 3600,
    staleAfter: 10800,
    attribution: "Weather data by Open-Meteo.com (CC BY 4.0)",
    limitations:
      "Modelled conditions and forecasts, not official station observations or fire danger ratings. Model run generation time is not provided by this endpoint. Free API for non-commercial use only.",
  },
  {
    id: "roads",
    name: "VicTraffic",
    url: "https://traffic.transport.vic.gov.au/",
    docs: "https://opendata.transport.vic.gov.au/dataset/unplanned-disruptions-road",
    interval: 60,
    delayedAfter: 180,
    staleAfter: 600,
    attribution: "Department of Transport and Planning Victoria",
    limitations:
      "External shortcut. KeyID and current v3 schema/terms required before integration. Missing closures never imply road accessibility.",
  },
  {
    id: "bom",
    name: "Bureau of Meteorology",
    url: "https://www.bom.gov.au/",
    docs: "https://www.bom.gov.au/copyright",
    interval: 600,
    delayedAfter: 1800,
    staleAfter: 7200,
    attribution: "Bureau of Meteorology",
    limitations:
      "External shortcut for official observations, warnings, radar and fire weather. No authorised machine feed configured; no unofficial fire danger ratings calculated.",
  },
  {
    id: "vicmap",
    name: "Vicmap",
    url: "https://vicmaptopo.land.vic.gov.au/",
    docs: "https://www.land.vic.gov.au/maps-and-spatial/data-services/vicmap-basemaps",
    interval: 604800,
    delayedAfter: 1209600,
    staleAfter: 2419200,
    attribution: "State of Victoria",
    limitations:
      "External shortcut. Basemap subscription/licence required. No Vicmap tiles downloaded.",
  },
  {
    id: "windy",
    name: "Windy",
    url: "https://www.windy.com/",
    docs: "https://api.windy.com/map-forecast/pricing",
    interval: 3600,
    delayedAfter: 7200,
    staleAfter: 21600,
    attribution: "Windy.com",
    limitations:
      "External shortcut; production Map Forecast API is paid. Local wind compass uses Open-Meteo instead.",
  },
  {
    id: "jobyyy",
    name: "Jobyyy",
    url: "https://jobyyy.net/",
    docs: "https://jobyyy.net/",
    interval: 300,
    delayedAfter: 900,
    staleAfter: 3600,
    attribution: "Jobyyy",
    limitations:
      "External shortcut. No authorised public API found. Restricted logins are never automated.",
  },
];
export const provider = (id: string) => providers.find((p) => p.id === id)!;
