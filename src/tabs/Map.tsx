import { useCallback, useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type {
  GeoJSONSource,
  Map as GLMap,
  StyleSpecification,
} from "maplibre-gl";
import mapWorkerURL from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CloudSun,
  Copy,
  Crosshair,
  ExternalLink,
  Flame,
  Layers,
  LocateFixed,
  MapPin,
  Maximize,
  Minus,
  Plus,
  Ruler,
  Search,
  Satellite,
  X,
} from "lucide-react";
import type { Hotspot, Incident, Location } from "../../shared/types";
import type { IncidentFeed } from "./Incidents";
import { useApp } from "../lib/context";
import { useFeed } from "../lib/feed";
import { coordinate, distance, parseCoordinate } from "../lib/geo";
import { date, age } from "../lib/format";
import { Sheet } from "../components/Sheet";
import { Badge, SourceStatus } from "../components/Status";
import { IncidentDetail } from "../components/IncidentDetail";
maplibregl.setWorkerUrl(mapWorkerURL);
const empty = { type: "FeatureCollection" as const, features: [] };
function style(base: string, network: boolean): StyleSpecification {
  return {
    version: 8,
    sources:
      network && base !== "plain"
        ? {
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              maxzoom: 19,
              attribution:
                '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors',
            },
          }
        : {},
    layers: [
      {
        id: "background",
        type: "background",
        paint: { "background-color": base === "dark" ? "#182725" : "#e4e9e0" },
      },
      ...(network && base !== "plain"
        ? [
            {
              id: "osm",
              type: "raster" as const,
              source: "osm",
              paint:
                base === "dark"
                  ? {
                      "raster-saturation": -1,
                      "raster-brightness-max": 0.42,
                      "raster-brightness-min": 0.08,
                    }
                  : {},
            },
          ]
        : []),
    ],
  };
}
function area(map: GLMap): number[] | undefined {
  const b = map.getBounds();
  const box = [
    Math.max(140, b.getWest()),
    Math.max(-40, b.getSouth()),
    Math.min(150.5, b.getEast()),
    Math.min(-33, b.getNorth()),
  ].map((n) => Math.round(n * 100) / 100);
  if (
    box[0] >= box[2] ||
    box[1] >= box[3] ||
    (box[2] - box[0]) * (box[3] - box[1]) > 35
  )
    return;
  return box;
}
export default function MapView({
  feed,
  active,
  onWeather,
}: {
  feed: IncidentFeed;
  active: boolean;
  onWeather: (l: Location) => void;
}) {
  const { data, update, settings, online, gps, locate, notify, now } = useApp();
  const container = useRef<HTMLDivElement>(null),
    map = useRef<GLMap | undefined>(undefined),
    latest = useRef({ data, feed, gps });
  latest.current = { data, feed, gps };
  const [ready, setReady] = useState(false),
    [mapError, setMapError] = useState(""),
    [layerSheet, setLayerSheet] = useState(false),
    [searchSheet, setSearchSheet] = useState(false),
    [query, setQuery] = useState(""),
    [results, setResults] = useState<Location[]>([]),
    [searching, setSearching] = useState(false),
    [point, setPoint] = useState<{ lat: number; lon: number }>(),
    [selected, setSelected] = useState<Incident>(),
    [hotspot, setHotspot] = useState<Hotspot>(),
    [bbox, setBBox] = useState<number[]>(),
    [measure, setMeasure] = useState(false),
    [measurePoints, setMeasurePoints] = useState<
      { lat: number; lon: number }[]
    >([]),
    [fullscreen, setFullscreen] = useState(false),
    [sensor, setSensor] = useState("VIIRS_NOAA20_NRT");
  const measureRef = useRef(false);
  measureRef.current = measure;
  const path = `hotspots?bbox=${bbox?.join(",") || "144,-38,146,-36"}&source=${data.settings.hotspotSource}&sensor=${sensor}`;
  const hotspots = useFeed<Hotspot[]>(
    path,
    data.settings.hotspotSource,
    !!bbox && data.settings.layers.hotspots && active,
  );
  const visibleHotspots = (hotspots.envelope?.data || []).filter(
    (h) =>
      h.observedAt &&
      Date.now() - Date.parse(h.observedAt) <=
        data.settings.hotspotHours * 3600000,
  );
  const weather = useFeed<import("../../shared/types").Weather>(
    `weather?lat=${data.mapView.lat.toFixed(2)}&lon=${data.mapView.lon.toFixed(2)}&model=best_match`,
    "weather",
    data.settings.layers.wind &&
      active &&
      data.mapView.lat >= -44 &&
      data.mapView.lat <= -10 &&
      data.mapView.lon >= 112 &&
      data.mapView.lon <= 154,
  );
  const install = useCallback(() => {
    const m = map.current;
    if (!m || !m.isStyleLoaded()) return;
    for (const name of [
      "incidents",
      "hotspots",
      "waypoints",
      "gps",
      "measurement",
    ])
      if (!m.getSource(name))
        m.addSource(name, { type: "geojson", data: empty });
    if (!m.getLayer("incidents"))
      m.addLayer({
        id: "incidents",
        type: "circle",
        source: "incidents",
        paint: {
          "circle-color": "#a6442b",
          "circle-radius": 7,
          "circle-stroke-width": 2,
          "circle-stroke-color": "#fff",
        },
      });
    if (!m.getLayer("hotspots"))
      m.addLayer({
        id: "hotspots",
        type: "circle",
        source: "hotspots",
        paint: {
          "circle-color": [
            "case",
            ["<", ["get", "hours"], 6],
            "#cf512c",
            ["<", ["get", "hours"], 24],
            "#cf982e",
            "#717d86",
          ],
          "circle-radius": 4,
          "circle-opacity": 0.8,
        },
      });
    if (!m.getLayer("waypoints"))
      m.addLayer({
        id: "waypoints",
        type: "circle",
        source: "waypoints",
        paint: {
          "circle-color": "#286c76",
          "circle-radius": 6,
          "circle-stroke-width": 2,
          "circle-stroke-color": "#fff",
        },
      });
    if (!m.getLayer("gps"))
      m.addLayer({
        id: "gps",
        type: "circle",
        source: "gps",
        paint: {
          "circle-color": "#2479ae",
          "circle-radius": 7,
          "circle-stroke-width": 3,
          "circle-stroke-color": "#fff",
        },
      });
    if (!m.getLayer("measurement"))
      m.addLayer({
        id: "measurement",
        type: "line",
        source: "measurement",
        paint: {
          "line-color": "#216b61",
          "line-width": 3,
          "line-dasharray": [3, 2],
        },
      });
    setReady(true);
  }, []);
  useEffect(() => {
    if (!container.current || !data.settings.accepted) return;
    let m: GLMap;
    try {
      m = new maplibregl.Map({
        container: container.current,
        style: style(
          data.settings.base,
          data.settings.networkConsent &&
            online &&
            data.settings.mode !== "low-data",
        ),
        center: [data.mapView.lon, data.mapView.lat],
        zoom: data.mapView.zoom,
        bearing: data.mapView.bearing,
        attributionControl: { compact: false },
        maxTileCacheSize: 100,
        fadeDuration: 0,
      });
    } catch {
      setMapError(
        "Interactive map could not start. WebGL may be unavailable. Incident lists, saved locations and deployment tools remain available.",
      );
      return;
    }
    map.current = m;
    m.addControl(
      new maplibregl.ScaleControl({ unit: "metric" }),
      "bottom-left",
    );
    const sync = () => {
      const c = m.getCenter();
      update((d) => ({
        ...d,
        mapView: {
          lat: c.lat,
          lon: c.lng,
          zoom: m.getZoom(),
          bearing: m.getBearing(),
        },
      }));
      setBBox(area(m));
    };
    m.on("load", () => {
      install();
      setBBox(area(m));
    });
    m.on("style.load", install);
    m.on("moveend", sync);
    m.on("error", () =>
      setMapError(
        "Some map content could not be loaded. The basemap and overlays may be incomplete.",
      ),
    );
    m.on("click", (e) => {
      if (measureRef.current) {
        setMeasurePoints((p) => [
          ...p,
          { lat: e.lngLat.lat, lon: e.lngLat.lng },
        ]);
        return;
      }
      const layers = ["incidents", "hotspots", "waypoints"].filter((l) =>
        m.getLayer(l),
      );
      const f = m.queryRenderedFeatures(e.point, { layers })[0];
      if (f?.layer.id === "incidents") {
        const i = latest.current.feed.envelope?.data.find(
          (i) => i.id === f.properties?.id,
        );
        if (i) setSelected(i);
      }
      if (f?.layer.id === "hotspots")
        setHotspot(JSON.parse(String(f.properties?.record)));
      if (f?.layer.id === "waypoints") {
        const w = latest.current.data.waypoints.find(
          (i) => i.id === f.properties?.id,
        );
        if (w) setPoint(w);
      }
    });
    m.on("contextmenu", (e) => {
      e.preventDefault();
      setPoint({ lat: e.lngLat.lat, lon: e.lngLat.lng });
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    m.on("touchstart", (e) => {
      if (e.points.length !== 1) return;
      const ll = e.lngLat;
      timer = setTimeout(() => {
        if (!measureRef.current) setPoint({ lat: ll.lat, lon: ll.lng });
      }, 650);
    });
    const cancel = () => {
      clearTimeout(timer);
    };
    m.on("touchmove", cancel);
    m.on("touchend", cancel);
    m.on("dragstart", cancel);
    return () => {
      clearTimeout(timer);
      m.remove();
      map.current = undefined;
    };
    // Map stays mounted between tabs; mutable data is read via refs.
  }, [data.settings.accepted, install]);
  useEffect(() => {
    if (!map.current) return;
    setReady(false);
    map.current.setStyle(
      style(
        data.settings.base,
        data.settings.networkConsent &&
          online &&
          data.settings.mode !== "low-data",
      ),
    );
  }, [
    data.settings.base,
    data.settings.networkConsent,
    online,
    data.settings.mode,
  ]);
  useEffect(() => {
    if (active) {
      const t = setTimeout(() => map.current?.resize(), 100);
      return () => clearTimeout(t);
    }
  }, [active, fullscreen]);
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    const set = (
      id: string,
      points: { lat: number; lon: number; [key: string]: unknown }[],
    ) =>
      (m.getSource(id) as GeoJSONSource)?.setData({
        type: "FeatureCollection",
        features: points.map((p) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [p.lon, p.lat] },
          properties: p,
        })),
      });
    set(
      "incidents",
      data.settings.layers.incidents
        ? (feed.envelope?.data || [])
            .filter((i) => i.lat !== undefined && i.lon !== undefined)
            .map((i) => ({ id: i.id, lat: i.lat!, lon: i.lon! }))
        : [],
    );
    set(
      "hotspots",
      data.settings.layers.hotspots
        ? visibleHotspots.map((h) => ({
            lat: h.lat,
            lon: h.lon,
            id: h.id,
            hours: (Date.now() - Date.parse(h.observedAt!)) / 3600000,
            record: JSON.stringify(h),
          }))
        : [],
    );
    set(
      "waypoints",
      data.settings.layers.waypoints
        ? data.waypoints.map((w) => ({ ...w }))
        : [],
    );
    set("gps", gps ? [{ ...gps }] : []);
    (m.getSource("measurement") as GeoJSONSource)?.setData({
      type: "FeatureCollection",
      features:
        measurePoints.length > 1
          ? [
              {
                type: "Feature",
                geometry: {
                  type: "LineString",
                  coordinates: measurePoints.map((p) => [p.lon, p.lat]),
                },
                properties: {},
              },
            ]
          : [],
    });
  }, [
    ready,
    feed.envelope,
    hotspots.envelope,
    data.settings.layers,
    data.settings.hotspotHours,
    data.waypoints,
    gps,
    measurePoints,
    now,
  ]);
  const fly = (p: { lat: number; lon: number }) => {
    map.current?.flyTo({
      center: [p.lon, p.lat],
      zoom: 12,
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 600,
    });
  };
  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseCoordinate(query);
    if (p) {
      fly(p);
      setPoint(p);
      setSearchSheet(false);
      return;
    }
    if (!online || !data.settings.networkConsent) {
      notify(
        "Place search requires a connection. Decimal coordinates and MGRS work offline.",
      );
      return;
    }
    setSearching(true);
    try {
      const r = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
        signal: AbortSignal.timeout(18000),
      });
      const b = (await r.json()) as {
        error?: string;
        results?: Record<string, unknown>[];
      };
      if (!r.ok) throw new Error(b.error);
      setResults(
        (b.results || [])
          .filter(
            (x: Record<string, unknown>) =>
              typeof x.latitude === "number" && typeof x.longitude === "number",
          )
          .map((x: Record<string, unknown>) => ({
            id: String(x.id),
            name: `${x.name}, ${x.admin1 || "Australia"}`,
            lat: Number(x.latitude),
            lon: Number(x.longitude),
          })),
      );
      if (!b.results?.length)
        notify(
          "No matching Australian places. Try a nearby town or decimal coordinates.",
        );
    } catch {
      notify(
        "Place search unavailable. You can enter decimal coordinates offline.",
      );
    } finally {
      setSearching(false);
    }
  };
  return (
    <section
      className={`map-page ${fullscreen ? "map-fullscreen" : ""}`}
      aria-label="Interactive incident map"
    >
      <div ref={container} className="map-canvas" />
      <div className="map-top">
        <button className="map-search" onClick={() => setSearchSheet(true)}>
          <Search size={19} />
          <span>Search a place or coordinates</span>
          <kbd>⌕</kbd>
        </button>
        <button
          className="map-layer-button"
          onClick={() => setLayerSheet(true)}
        >
          <Layers size={19} />
          <span>Layers</span>
          <span className="count">
            {Object.values(data.settings.layers).filter(Boolean).length}
          </span>
        </button>
      </div>
      <div className="map-tools">
        <button aria-label="Zoom in" onClick={() => map.current?.zoomIn()}>
          <Plus size={21} />
        </button>
        <button aria-label="Zoom out" onClick={() => map.current?.zoomOut()}>
          <Minus size={21} />
        </button>
        <button
          aria-label="Reset map north"
          onClick={() => map.current?.resetNorth()}
        >
          <span
            className="compass-n"
            style={{ transform: `rotate(${-data.mapView.bearing}deg)` }}
          >
            N<span>▲</span>
          </span>
        </button>
        <div className="tool-divider" />
        <button
          aria-label="Get current location"
          onClick={async () => {
            const fix = gps || (await locate());
            if (fix) fly(fix);
          }}
        >
          <LocateFixed size={21} />
        </button>
        <button
          aria-label="Inspect map centre"
          onClick={() =>
            setPoint({ lat: data.mapView.lat, lon: data.mapView.lon })
          }
        >
          <Crosshair size={21} />
        </button>
        <button
          aria-label="Measure distance"
          aria-pressed={measure}
          className={measure ? "active" : ""}
          onClick={() => {
            setMeasure(!measure);
            setMeasurePoints([]);
          }}
        >
          <Ruler size={21} />
        </button>
        <button
          aria-label={fullscreen ? "Exit full-screen map" : "Full-screen map"}
          onClick={() => setFullscreen(!fullscreen)}
        >
          {fullscreen ? <X size={21} /> : <Maximize size={20} />}
        </button>
      </div>
      <aside className="map-overview">
        <div className="eyebrow">
          <span className="tiny-dot" />
          Field overview
        </div>
        <h1>Victoria</h1>
        <p className="muted">Your personal field companion</p>
        <div className="overview-line">
          <span className="overview-icon">
            <Flame size={18} />
          </span>
          <span className="grow">
            <strong>Published incidents</strong>
            <small>
              {feed.envelope
                ? `${feed.envelope.data.length} reports · ${age(feed.envelope.retrievedAt)}`
                : "No dataset loaded"}
            </small>
          </span>
          <Badge state={feed.state} />
        </div>
        <div className="overview-line">
          <span className="overview-icon">
            <Satellite size={18} />
          </span>
          <span className="grow">
            <strong>Satellite detections</strong>
            <small>
              {data.settings.layers.hotspots
                ? bbox
                  ? `${visibleHotspots.length} shown in viewport`
                  : "Zoom in to load"
                : "Layer switched off"}
            </small>
          </span>
          <button
            className="icon-button"
            aria-label="Configure satellite layer"
            onClick={() => setLayerSheet(true)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="overview-line">
          <span className="overview-icon">
            <MapPin size={18} />
          </span>
          <span className="grow">
            <strong>Personal waypoints</strong>
            <small>{data.waypoints.length} saved on this device</small>
          </span>
        </div>
        <a
          className="official-shortcut"
          href="https://www.emergency.vic.gov.au/"
          target="_blank"
          rel="noreferrer"
        >
          Official warnings & incidents
          <ArrowUpRight size={18} />
        </a>
        <p className="overview-note">
          An unofficial supplementary tool.
          <br />
          Always follow authorised systems and instructions.
        </p>
      </aside>
      {gps && (
        <div className="gps-chip">
          <span className="tiny-dot" />
          GPS ±{Math.round(gps.accuracy)} m{" "}
          <button className="text-button" onClick={() => fly(gps)}>
            Recentre
          </button>
        </div>
      )}
      <div className="map-bottom">
        {measure && (
          <div className="map-message">
            <Ruler size={18} />
            <span>
              Tap map points ·{" "}
              {measurePoints
                .reduce(
                  (sum, p, i) =>
                    sum + (i ? distance(measurePoints[i - 1], p) : 0),
                  0,
                )
                .toFixed(2)}{" "}
              km straight-line segments
            </span>
            <button
              aria-label="Finish measuring"
              className="icon-button"
              onClick={() => {
                setMeasure(false);
                setMeasurePoints([]);
              }}
            >
              <X size={18} />
            </button>
          </div>
        )}
        {mapError && (
          <div className="map-message warning-text">
            {mapError}
            <button
              aria-label="Dismiss map message"
              className="icon-button"
              onClick={() => setMapError("")}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {!online && (
          <div className="map-message">
            Online basemap unavailable. Saved points and permitted data remain
            available. No offline OSM tiles are downloaded.
          </div>
        )}
        {data.settings.layers.wind && (
          <div className="map-message">
            <CloudSun size={18} />
            {weather.envelope
              ? `Model wind at map centre: ${weather.envelope.data.wind ?? "—"} km/h from ${weather.envelope.data.direction ?? "—"}°. Retrieved ${age(weather.envelope.retrievedAt)} · ${weather.state}.`
              : weather.error || "Retrieving model wind…"}
          </div>
        )}
        <div className="map-data-strip">
          <div>
            <span className="tiny-dot neutral" />
            <strong>
              {feed.envelope
                ? `Incidents ${feed.state}${feed.cached ? " · saved" : ""}`
                : "Incident feed unavailable"}
            </strong>
            <span className="desktop-only">
              {" "}
              · No data does not mean no incidents
            </span>
          </div>
          <a
            href="https://www.emergency.vic.gov.au/"
            target="_blank"
            rel="noreferrer"
          >
            Official source <ExternalLink size={13} />
          </a>
        </div>
        <div className="coordinate-bar">
          <span>
            WGS84 ·{" "}
            {coordinate(
              data.mapView.lat,
              data.mapView.lon,
              data.settings.coordFormat,
            )}
          </span>
          <button
            aria-label="Copy map centre coordinates"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  coordinate(
                    data.mapView.lat,
                    data.mapView.lon,
                    data.settings.coordFormat,
                  ),
                );
                notify("Coordinates copied · WGS84");
              } catch {
                notify(
                  "Copy unavailable. Inspect the map centre to select coordinates.",
                );
              }
            }}
          >
            <Copy size={13} />
          </button>
          <span className="coordinate-hint">Long-press to add a waypoint</span>
        </div>
      </div>
      {layerSheet && (
        <Sheet title="Map layers" onClose={() => setLayerSheet(false)}>
          <div className="eyebrow">Basemap</div>
          <div className="segmented">
            {(["street", "dark", "plain"] as const).map((b) => (
              <button
                key={b}
                className={data.settings.base === b ? "selected" : ""}
                onClick={() => settings({ base: b })}
              >
                {b === "plain"
                  ? "Data only"
                  : b === "street"
                    ? "Street"
                    : "Dark"}
              </button>
            ))}
          </div>
          <p className="caption">
            Street tiles: © OpenStreetMap contributors. Online viewing only; no
            bulk or offline downloads. Low-data mode uses the data-only map.
          </p>
          <div className="eyebrow">Overlays</div>
          {(
            [
              [
                "incidents",
                "Published incidents",
                "● Brown · incident point; no boundary implied",
              ],
              [
                "hotspots",
                "Satellite thermal detections",
                "● Orange <6 h · ochre 6–24 h · grey >24 h",
              ],
              [
                "waypoints",
                "Personal waypoints",
                "● Teal · stored only on this device",
              ],
              [
                "wind",
                "Wind at map centre",
                "Open-Meteo model values; from-direction in degrees",
              ],
            ] as const
          ).map(([key, label, legend]) => (
            <label className="layer-row" key={key}>
              <span>
                <strong>{label}</strong>
                <small>{legend}</small>
              </span>
              <input
                type="checkbox"
                checked={data.settings.layers[key]}
                onChange={(e) =>
                  settings({
                    layers: {
                      ...data.settings.layers,
                      [key]: e.target.checked,
                    },
                  })
                }
              />
            </label>
          ))}
          <label>
            Satellite provider
            <select
              value={data.settings.hotspotSource}
              onChange={(e) =>
                settings({ hotspotSource: e.target.value as "dea" | "firms" })
              }
            >
              <option value="dea">DEA Hotspots</option>
              <option value="firms">NASA FIRMS · backend key required</option>
            </select>
          </label>
          {data.settings.hotspotSource === "firms" && (
            <label>
              FIRMS sensor
              <select
                value={sensor}
                onChange={(e) => setSensor(e.target.value)}
              >
                <option>VIIRS_NOAA20_NRT</option>
                <option>VIIRS_NOAA21_NRT</option>
                <option>VIIRS_SNPP_NRT</option>
                <option>MODIS_NRT</option>
              </select>
            </label>
          )}
          <label>
            Detection age filter
            <select
              value={data.settings.hotspotHours}
              onChange={(e) => settings({ hotspotHours: +e.target.value })}
            >
              <option value={6}>Last 6 hours</option>
              <option value={24}>Last 24 hours</option>
              <option value={48}>Last 48 hours</option>
              <option value={72}>Last 72 hours</option>
            </select>
          </label>
          {data.settings.layers.hotspots && (
            <SourceStatus source={data.settings.hotspotSource} {...hotspots} />
          )}
          <SourceStatus source="incidents" {...feed} />
          <div className="notice">
            <strong>Additional layers</strong>
            <p>
              Warning areas, incident boundaries, road disruptions, radar,
              contours, terrain, topographic and satellite basemaps are not
              integrated. These require suitable verified access/licences. Use
              the official resource shortcuts.
            </p>
          </div>
        </Sheet>
      )}
      {searchSheet && (
        <Sheet title="Find a location" onClose={() => setSearchSheet(false)}>
          <form onSubmit={search}>
            <label>
              Australian town, decimal coordinates or MGRS
              <input
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Bright or -36.73, 146.96"
                minLength={2}
                maxLength={100}
                required
              />
            </label>
            <button className="button" disabled={searching}>
              <Search size={17} />
              {searching ? "Searching…" : "Search"}
            </button>
          </form>
          <p className="caption">
            Place names are sent to Open-Meteo / GeoNames. Street address search
            is not available. Decimal coordinates and MGRS resolve locally.
          </p>
          {results.map((l) => (
            <button
              className="result-row"
              key={l.id}
              onClick={() => {
                fly(l);
                setPoint(l);
                setSearchSheet(false);
              }}
            >
              <MapPin size={18} />
              <span>{l.name}</span>
              <ChevronRight size={17} />
            </button>
          ))}
          <small>Location data by GeoNames via Open-Meteo.</small>
        </Sheet>
      )}
      {point && (
        <Sheet title="Inspect location" onClose={() => setPoint(undefined)}>
          <div className="eyebrow">Coordinate datum · WGS84</div>
          <div className="coordinate-display">
            {coordinate(point.lat, point.lon, data.settings.coordFormat)}
          </div>
          <label>
            Display format
            <select
              value={data.settings.coordFormat}
              onChange={(e) =>
                settings({
                  coordFormat: e.target
                    .value as typeof data.settings.coordFormat,
                })
              }
            >
              <option value="dd">Decimal degrees</option>
              <option value="ddm">Degrees / decimal minutes</option>
              <option value="dms">Degrees / minutes / seconds</option>
              <option value="utm">UTM · WGS84 zone & hemisphere</option>
              <option value="mgrs">MGRS · WGS84</option>
            </select>
          </label>
          <div className="button-group">
            <button
              className="button secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    `${coordinate(point.lat, point.lon, data.settings.coordFormat)} (WGS84)`,
                  );
                  notify("Coordinates copied");
                } catch {
                  notify("Select and copy the coordinates above.");
                }
              }}
            >
              <Copy size={16} />
              Copy
            </button>
            <button
              className="button secondary"
              onClick={() => {
                onWeather({ ...point, id: "map", name: "Selected map point" });
                setPoint(undefined);
              }}
            >
              <CloudSun size={17} />
              Weather here
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(
                new FormData(e.currentTarget).get("name"),
              ).trim();
              update((d) => ({
                ...d,
                waypoints: [
                  ...d.waypoints,
                  {
                    ...point,
                    id: crypto.randomUUID(),
                    name,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }));
              notify("Waypoint saved on this device");
              setPoint(undefined);
            }}
          >
            <label>
              Personal waypoint name
              <input
                name="name"
                required
                maxLength={80}
                placeholder="My waypoint"
              />
            </label>
            <button className="button">
              <MapPin size={17} />
              Save waypoint
            </button>
          </form>
          {data.waypoints
            .filter(
              (w) =>
                Math.abs(w.lat - point.lat) < 0.00001 &&
                Math.abs(w.lon - point.lon) < 0.00001,
            )
            .map((w) => (
              <div className="row between" key={w.id}>
                <span>{w.name}</span>
                <button
                  className="text-button"
                  onClick={() => {
                    update((d) => ({
                      ...d,
                      waypoints: d.waypoints.filter((x) => x.id !== w.id),
                    }));
                    setPoint(undefined);
                  }}
                >
                  Delete waypoint
                </button>
              </div>
            ))}
          <p className="notice">
            Personal waypoints remain on this device. Choosing weather here
            sends rounded coordinates to the weather service.
          </p>
        </Sheet>
      )}
      {selected && (
        <IncidentDetail
          incident={selected}
          onClose={() => setSelected(undefined)}
        />
      )}
      {hotspot && (
        <Sheet
          title="Satellite thermal detection"
          onClose={() => setHotspot(undefined)}
        >
          <p className="notice">
            Thermal detection only. This is not a confirmed incident, a fire
            perimeter or a measure of fire size.
          </p>
          <dl className="detail-grid">
            <dt>Observed</dt>
            <dd>
              {date(hotspot.observedAt)} · {age(hotspot.observedAt)}
            </dd>
            <dt>Satellite</dt>
            <dd>{hotspot.satellite || "Not published"}</dd>
            <dt>Sensor</dt>
            <dd>{hotspot.sensor || "Not published"}</dd>
            <dt>Confidence (source value)</dt>
            <dd>{hotspot.confidence || "Not published"}</dd>
            <dt>WGS84 coordinates</dt>
            <dd>
              {coordinate(hotspot.lat, hotspot.lon, data.settings.coordFormat)}
            </dd>
            <dt>Provider</dt>
            <dd>
              {hotspot.source === "dea"
                ? "Geoscience Australia · DEA"
                : "NASA FIRMS"}
            </dd>
          </dl>
          <SourceStatus source={hotspot.source} {...hotspots} />
        </Sheet>
      )}
    </section>
  );
}
