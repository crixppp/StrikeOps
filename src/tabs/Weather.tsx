import { useMemo, useState } from "react";
import {
  ArrowUp,
  CloudSun,
  Droplets,
  Gauge,
  LocateFixed,
  Plus,
  RefreshCw,
  Sunrise,
  Sunset,
  Thermometer,
  Wind,
} from "lucide-react";
import type { Location, Weather as WeatherData } from "../../shared/types";
import { useApp } from "../lib/context";
import { useFeed } from "../lib/feed";
import { cardinal } from "../lib/geo";
import { date } from "../lib/format";
import { SourceStatus } from "../components/Status";
import { Sheet } from "../components/Sheet";
const value = (n: number | null | undefined, unit = "") =>
  n == null ? "—" : `${Math.round(n * 10) / 10}${unit}`;
const metrics = {
  temperature: ["Temperature", "°C"],
  humidity: ["Relative humidity", "%"],
  wind: ["Wind speed", "km/h"],
  gusts: ["Wind gusts", "km/h"],
  direction: ["Wind from", "°"],
  rainProbability: ["Rain probability", "%"],
} as const;
function Comparison({
  location,
  model,
}: {
  location: Location;
  model: string;
}) {
  const f = useFeed<WeatherData>(
    `weather?lat=${location.lat}&lon=${location.lon}&model=${model}`,
    "weather",
  );
  return (
    <div className="card">
      <h3>
        {model === "ecmwf_ifs025" ? "ECMWF IFS 0.25°" : "GFS seamless"}{" "}
        comparison
      </h3>
      <SourceStatus source="weather" {...f} compact />
      <p>
        {f.envelope
          ? `${value(f.envelope.data.temperature, "°C")} · wind ${value(f.envelope.data.wind, " km/h")} · gusts ${value(f.envelope.data.gusts, " km/h")}`
          : f.error || "Retrieving second model…"}
      </p>
    </div>
  );
}
export default function Weather({ chosen }: { chosen?: Location }) {
  const { data, update, gps, locate, settings, notify } = useApp();
  const [location, setLocation] = useState<Location>(
      chosen || data.locations[0],
    ),
    [model, setModel] = useState("best_match"),
    [metric, setMetric] = useState<keyof typeof metrics>("temperature"),
    [hour, setHour] = useState(0),
    [save, setSave] = useState(false),
    [compare, setCompare] = useState(false);
  const active = chosen || location;
  const feed = useFeed<WeatherData>(
    `weather?lat=${active.lat}&lon=${active.lon}&model=${model}`,
    "weather",
  );
  const w = feed.envelope?.data;
  const hours = useMemo(
    () => w?.hourly.filter((h) => h.time >= w.time - 3600).slice(0, 48) || [],
    [w],
  );
  const numbers = hours
      .map((h) => h[metric])
      .filter((n): n is number => n !== null),
    min = Math.min(...numbers),
    max = Math.max(...numbers);
  const points = hours
    .map((h, i) =>
      h[metric] == null
        ? undefined
        : `${12 + (i / Math.max(1, hours.length - 1)) * 676},${120 - ((h[metric]! - min) / Math.max(1, max - min)) * 100}`,
    )
    .filter(Boolean)
    .join(" ");
  const selected = hours[Math.min(hour, Math.max(0, hours.length - 1))];
  return (
    <section className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Model forecast · Australia/Melbourne</div>
          <h1>Weather</h1>
          <p>Conditions and the changes ahead.</p>
        </div>
        <button
          className="icon-button bordered"
          aria-label="Refresh weather"
          disabled={feed.loading}
          onClick={feed.refresh}
        >
          <RefreshCw size={20} className={feed.loading ? "spin" : ""} />
        </button>
      </div>
      <div className="weather-controls">
        <label>
          Forecast location
          <select
            value={chosen ? "" : location.id}
            onChange={(e) =>
              setLocation(data.locations.find((l) => l.id === e.target.value)!)
            }
          >
            {chosen && <option value="">{chosen.name} · map selection</option>}
            {data.locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <button
          className="icon-button bordered"
          title="Save a weather location"
          aria-label="Save a weather location"
          onClick={() => setSave(true)}
        >
          <Plus size={20} />
        </button>
        <button
          className="icon-button bordered"
          title="Use GPS for weather"
          aria-label="Use GPS for weather"
          onClick={async () => {
            if (!data.settings.locationWeatherConsent) {
              setSave(true);
              notify(
                "Enable GPS weather sharing below before using your position.",
              );
              return;
            }
            const fix = gps || (await locate());
            if (fix)
              setLocation({
                id: "gps",
                name: "Current GPS fix",
                lat: fix.lat,
                lon: fix.lon,
              });
          }}
        >
          <LocateFixed size={20} />
        </button>
      </div>
      {chosen && (
        <p className="notice">
          Forecast pinned to the selected map point. Use another tab and reopen
          Weather to switch saved locations.
        </p>
      )}
      <SourceStatus source="weather" {...feed} />
      {!w ? (
        <div className="empty-state">
          <CloudSun size={32} />
          <h2>
            {feed.loading ? "Retrieving forecast…" : "Forecast unavailable"}
          </h2>
          <p>
            {feed.error ||
              "Previously retrieved forecasts will be available here offline."}
          </p>
          <a
            className="button secondary"
            href="https://www.bom.gov.au/"
            target="_blank"
            rel="noreferrer"
          >
            Official BOM weather
          </a>
        </div>
      ) : (
        <>
          <div className="weather-hero">
            <div>
              <div className="eyebrow">{active.name}</div>
              <div className="temperature">
                {value(w.temperature)}
                <span>°C</span>
              </div>
              <p>Modelled conditions · valid {date(w.time * 1000)}</p>
              <span className="soft-tag">{model.replaceAll("_", " ")}</span>
            </div>
            <div
              className="wind-compass"
              aria-label={
                w.direction == null
                  ? "Wind direction unavailable"
                  : `Wind from ${cardinal(w.direction)}, ${w.direction} degrees`
              }
            >
              <span className="north">N</span>
              <span className="east">E</span>
              <span className="south">S</span>
              <span className="west">W</span>
              {w.direction !== null && (
                <ArrowUp
                  className="compass-arrow"
                  size={50}
                  style={{
                    transform: `translate(-50%, -50%) rotate(${w.direction}deg)`,
                  }}
                />
              )}
              <div className="compass-wind">
                {value(w.wind)}
                <small>km/h</small>
              </div>
            </div>
          </div>
          <p className="caption">
            The arrow points towards the direction wind comes from.{" "}
            {w.direction != null &&
              `From ${cardinal(w.direction)} (${w.direction}°).`}
          </p>
          <div className="stat-grid">
            {[
              [Droplets, "Humidity", value(w.humidity, "%")],
              [Wind, "Gusts", value(w.gusts, " km/h")],
              [Thermometer, "Dew point", value(w.dewpoint, "°C")],
              [Gauge, "Pressure", value(w.pressure, " hPa")],
              [Droplets, "Rainfall", value(w.rainfall, " mm")],
              [
                CloudSun,
                "Visibility",
                w.visibility == null
                  ? "Not provided"
                  : value(w.visibility / 1000, " km"),
              ],
            ].map(([Icon, label, v]) => {
              const I = Icon as typeof Wind;
              return (
                <div className="stat-card" key={String(label)}>
                  <I size={18} />
                  <small>{String(label)}</small>
                  <strong>{String(v)}</strong>
                </div>
              );
            })}
          </div>
          <div className="card forecast-card">
            <div className="row between wrap">
              <div>
                <div className="eyebrow">Next 48 hours</div>
                <h2>Hourly outlook</h2>
              </div>
              <label className="sr-only" htmlFor="chart-metric">
                Chart metric
              </label>
              <select
                id="chart-metric"
                value={metric}
                onChange={(e) =>
                  setMetric(e.target.value as keyof typeof metrics)
                }
              >
                {Object.entries(metrics).map(([key, [label]]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="chart-readout">
              {selected && (
                <>
                  <strong>
                    {value(selected[metric], ` ${metrics[metric][1]}`)}
                  </strong>
                  <span>{date(selected.time * 1000)}</span>
                </>
              )}
            </div>
            <svg
              viewBox="0 0 700 145"
              className="forecast-chart"
              role="img"
              aria-label={`${metrics[metric][0]} over the next 48 hours; use the hour slider below for values`}
            >
              <path
                d="M12 120H688 M12 70H688 M12 20H688"
                className="chart-grid"
              />
              {numbers.length > 0 && (
                <polyline
                  points={points}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                />
              )}
              {selected?.[metric] != null && (
                <circle
                  cx={
                    12 +
                    (Math.min(hour, hours.length - 1) /
                      Math.max(1, hours.length - 1)) *
                      676
                  }
                  cy={
                    120 -
                    ((selected[metric]! - min) / Math.max(1, max - min)) * 100
                  }
                  r="5"
                  fill="currentColor"
                />
              )}
            </svg>
            <label className="slider-label">
              Forecast hour
              <input
                type="range"
                aria-label="Forecast hour"
                min={0}
                max={Math.max(0, hours.length - 1)}
                value={hour}
                onChange={(e) => setHour(+e.target.value)}
              />
            </label>
            <div className="row between muted">
              <small>{hours[0] && date(hours[0].time * 1000)}</small>
              <small>{hours.at(-1) && date(hours.at(-1)!.time * 1000)}</small>
            </div>
            {hours.some(
              (h, i) =>
                i > 0 &&
                h.direction !== null &&
                hours[i - 1].direction !== null &&
                Math.abs(
                  ((h.direction - hours[i - 1].direction! + 540) % 360) - 180,
                ) >= 45,
            ) && (
              <p className="notice">
                A forecast wind direction change of 45° or more occurs in this
                period. This is weather information only.
              </p>
            )}
            <details>
              <summary>View hourly values</summary>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>°C</th>
                      <th>RH %</th>
                      <th>Wind km/h</th>
                      <th>Gust km/h</th>
                      <th>From °</th>
                      <th>Rain %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hours.map((h) => (
                      <tr key={h.time}>
                        <td>{date(h.time * 1000)}</td>
                        <td>{value(h.temperature)}</td>
                        <td>{value(h.humidity)}</td>
                        <td>{value(h.wind)}</td>
                        <td>{value(h.gusts)}</td>
                        <td>{value(h.direction)}</td>
                        <td>{value(h.rainProbability)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>
          <div className="card">
            <h2>Seven-day forecast</h2>
            <div className="daily-list">
              {w.daily.map((d) => (
                <div key={d.time} className="daily-row">
                  <strong>
                    {new Intl.DateTimeFormat("en-AU", {
                      timeZone: "Australia/Melbourne",
                      weekday: "short",
                      day: "2-digit",
                    }).format(d.time * 1000)}
                  </strong>
                  <span>
                    {value(d.min, "°")} / <b>{value(d.max, "°")}</b>
                  </span>
                  <span>
                    <Droplets size={14} /> {value(d.rain, "%")}
                  </span>
                </div>
              ))}
            </div>
            <div className="row wrap">
              <span>
                <Sunrise size={17} /> {date(w.daily[0]?.sunrise * 1000, true)}
              </span>
              <span>
                <Sunset size={17} /> {date(w.daily[0]?.sunset * 1000, true)}
              </span>
            </div>
          </div>
          <div className="card">
            <h2>Forecast models</h2>
            <label>
              Displayed model
              <select value={model} onChange={(e) => setModel(e.target.value)}>
                <option value="best_match">Open-Meteo best match</option>
                <option value="ecmwf_ifs025">ECMWF IFS 0.25°</option>
                <option value="gfs_seamless">GFS seamless</option>
              </select>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={compare}
                onChange={(e) => setCompare(e.target.checked)}
              />
              Compare with {model === "ecmwf_ifs025" ? "GFS" : "ECMWF"}
            </label>
            <p className="muted">
              Validity: {date(w.hourly[0]?.time * 1000)} to{" "}
              {date(w.hourly.at(-1)!.time * 1000)}. Forecast run generation time
              is not supplied. Source retrieval time is shown above.
            </p>
          </div>
          {compare && (
            <Comparison
              location={active}
              model={model === "ecmwf_ifs025" ? "gfs_seamless" : "ecmwf_ifs025"}
            />
          )}
        </>
      )}
      <div className="notice">
        <strong>Official fire weather</strong>
        <p>
          Fire Behaviour Index, Fire Danger Ratings, radar and official station
          observations are not integrated. Check{" "}
          <a href="https://www.bom.gov.au/" target="_blank" rel="noreferrer">
            BOM
          </a>{" "}
          and{" "}
          <a
            href="https://www.cfa.vic.gov.au/"
            target="_blank"
            rel="noreferrer"
          >
            CFA
          </a>
          .
        </p>
      </div>
      {save && (
        <Sheet title="Weather locations" onClose={() => setSave(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                lat = Number(f.get("lat")),
                lon = Number(f.get("lon"));
              if (lat < -44 || lat > -10 || lon < 112 || lon > 154) {
                notify("Choose valid Australian coordinates.");
                return;
              }
              const loc: Location = {
                id: crypto.randomUUID(),
                name: String(f.get("name")).trim(),
                lat,
                lon,
                kind: String(f.get("kind")) as Location["kind"],
              };
              update((d) => ({ ...d, locations: [...d.locations, loc] }));
              setLocation(loc);
              setSave(false);
            }}
          >
            <label>
              Name
              <input
                name="name"
                required
                maxLength={80}
                placeholder="Staging, accommodation or town"
              />
            </label>
            <div className="two-columns">
              <label>
                Latitude
                <input
                  name="lat"
                  type="number"
                  step="any"
                  required
                  defaultValue={active.lat}
                />
              </label>
              <label>
                Longitude
                <input
                  name="lon"
                  type="number"
                  step="any"
                  required
                  defaultValue={active.lon}
                />
              </label>
            </div>
            <label>
              Type
              <select name="kind">
                <option value="location">Saved location</option>
                <option value="staging">Staging</option>
                <option value="accommodation">Accommodation</option>
              </select>
            </label>
            <p className="caption">
              Selecting a forecast sends these rounded coordinates to Cloudflare
              and Open-Meteo.
            </p>
            <button className="button" type="submit">
              Save location
            </button>
          </form>
          <label className="check-row">
            <input
              type="checkbox"
              checked={data.settings.locationWeatherConsent}
              onChange={(e) =>
                settings({ locationWeatherConsent: e.target.checked })
              }
            />
            Allow a GPS fix rounded to 0.01° to be sent to Cloudflare and
            Open-Meteo for weather
          </label>
          {data.locations.map((l) => (
            <div key={l.id} className="row between">
              <span>{l.name}</span>
              {data.locations.length > 1 && (
                <button
                  className="text-button"
                  onClick={() => {
                    update((d) => ({
                      ...d,
                      locations: d.locations.filter((x) => x.id !== l.id),
                    }));
                    if (location.id === l.id)
                      setLocation(data.locations.find((x) => x.id !== l.id)!);
                  }}
                >
                  Delete
                </button>
              )}
            </div>
          ))}
        </Sheet>
      )}
    </section>
  );
}
