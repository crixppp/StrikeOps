export type SourceId =
  | "incidents"
  | "dea"
  | "firms"
  | "weather"
  | "roads"
  | "bom"
  | "vicmap"
  | "windy"
  | "jobyyy";
export type Freshness =
  "current" | "delayed" | "stale" | "offline" | "unavailable" | "unknown";
export interface Provider {
  id: SourceId;
  name: string;
  url: string;
  docs: string;
  interval: number;
  delayedAfter: number;
  staleAfter: number;
  limitations: string;
  attribution: string;
}
export interface Envelope<T> {
  source: SourceId;
  data: T;
  retrievedAt: string;
  publishedAt?: string;
  cached: boolean;
  limitations?: string;
}
export interface Incident {
  id: string;
  name: string;
  type: string;
  status: string;
  agency: string;
  location: string;
  lat?: number;
  lon?: number;
  size?: string;
  updatedAt?: string;
  warning?: string;
  url: string;
}
export interface Hotspot {
  id: string;
  lat: number;
  lon: number;
  observedAt?: string;
  sensor?: string;
  satellite?: string;
  confidence?: string;
  source: "dea" | "firms";
}
export interface Weather {
  lat: number;
  lon: number;
  model: string;
  time: number;
  temperature: number | null;
  humidity: number | null;
  wind: number | null;
  direction: number | null;
  gusts: number | null;
  rainfall: number | null;
  pressure: number | null;
  dewpoint: number | null;
  visibility: number | null;
  hourly: {
    time: number;
    temperature: number | null;
    humidity: number | null;
    wind: number | null;
    gusts: number | null;
    direction: number | null;
    rainProbability: number | null;
    rainfall: number | null;
  }[];
  daily: {
    time: number;
    max: number | null;
    min: number | null;
    sunrise: number;
    sunset: number;
    rain: number | null;
  }[];
}
export interface Location {
  id: string;
  name: string;
  lat: number;
  lon: number;
  kind?: "location" | "staging" | "accommodation";
}
export interface Waypoint extends Location {
  createdAt: string;
}
export interface ChecklistItem {
  id: string;
  category: string;
  text: string;
  checked: boolean;
}
export interface JournalEntry {
  id: string;
  at: string;
  text: string;
  photoId?: string;
  waypointId?: string;
  type: "note" | "shift" | "rest" | "event";
}
export interface Deployment {
  id: string;
  name: string;
  incident: string;
  team: string;
  brigade: string;
  startedAt: string;
  expectedReturn: string;
  state: "active" | "paused" | "finished";
  finishedAt?: string;
  shiftStartedAt?: string;
  staging: string;
  accommodation: string;
  notes: string;
  journal: JournalEntry[];
}
export interface Resource {
  id: string;
  name: string;
  url?: string;
  category: string;
  description: string;
  favourite?: boolean;
}
export interface Settings {
  theme: "system" | "light" | "dark";
  contrast: boolean;
  mode: "normal" | "low-data" | "battery";
  coordFormat: "dd" | "ddm" | "dms" | "utm" | "mgrs";
  refreshMinutes: number;
  landing: string;
  base: "street" | "dark" | "plain";
  layers: {
    incidents: boolean;
    hotspots: boolean;
    waypoints: boolean;
    wind: boolean;
  };
  hotspotSource: "dea" | "firms";
  hotspotHours: number;
  gpsHighAccuracy: boolean;
  notificationOptIn: boolean;
  reminderMinutes: number;
  reminderText: string;
  reminderEnabled: boolean;
  accepted: boolean;
  networkConsent: boolean;
  locationWeatherConsent: boolean;
}
export interface PersonalData {
  settings: Settings;
  locations: Location[];
  waypoints: Waypoint[];
  deployments: Deployment[];
  checklist: ChecklistItem[];
  templates: { name: string; items: ChecklistItem[] }[];
  watchlist: string[];
  customResources: Resource[];
  favouriteResources: string[];
  regions: {
    id: string;
    name: string;
    at: string;
    bbox: number[];
    keys: string[];
    bytes: number;
  }[];
  mapView: { lat: number; lon: number; zoom: number; bearing: number };
}
