import type { Weather } from "../../shared/types";
import { get, num, record } from "./common";
const nullable = (v: unknown) => num(v) ?? null;
export function parseWeather(raw: unknown, model: string): Weather {
  const r = record(raw),
    c = record(r.current),
    h = record(r.hourly),
    d = record(r.daily);
  if (
    !Array.isArray(h.time) ||
    !Array.isArray(d.time) ||
    num(c.time) === undefined ||
    num(r.latitude) === undefined ||
    num(r.longitude) === undefined
  )
    throw new Error("Invalid weather response");
  const hourlyFields = [
    "temperature_2m",
    "relative_humidity_2m",
    "wind_speed_10m",
    "wind_gusts_10m",
    "wind_direction_10m",
    "precipitation_probability",
    "precipitation",
  ];
  const dailyFields = [
    "temperature_2m_max",
    "temperature_2m_min",
    "sunrise",
    "sunset",
    "precipitation_probability_max",
  ];
  for (const f of hourlyFields)
    if (!Array.isArray(h[f]) || (h[f] as unknown[]).length !== h.time.length)
      throw new Error("Incomplete hourly forecast");
  for (const f of dailyFields)
    if (!Array.isArray(d[f]) || (d[f] as unknown[]).length !== d.time.length)
      throw new Error("Incomplete daily forecast");
  const hv = (key: string, n: number) => nullable((h[key] as unknown[])[n]);
  const dv = (key: string, n: number) => nullable((d[key] as unknown[])[n]);
  return {
    lat: r.latitude as number,
    lon: r.longitude as number,
    model,
    time: c.time as number,
    temperature: nullable(c.temperature_2m),
    humidity: nullable(c.relative_humidity_2m),
    wind: nullable(c.wind_speed_10m),
    direction: nullable(c.wind_direction_10m),
    gusts: nullable(c.wind_gusts_10m),
    rainfall: nullable(c.precipitation),
    pressure: nullable(c.surface_pressure),
    dewpoint: nullable(c.dew_point_2m),
    visibility: nullable(c.visibility),
    hourly: h.time.map((t, n) => {
      if (num(t) === undefined) throw new Error("Invalid forecast time");
      return {
        time: t as number,
        temperature: hv("temperature_2m", n),
        humidity: hv("relative_humidity_2m", n),
        wind: hv("wind_speed_10m", n),
        gusts: hv("wind_gusts_10m", n),
        direction: hv("wind_direction_10m", n),
        rainProbability: hv("precipitation_probability", n),
        rainfall: hv("precipitation", n),
      };
    }),
    daily: d.time.map((t, n) => {
      const sunrise = dv("sunrise", n),
        sunset = dv("sunset", n);
      if (num(t) === undefined || sunrise === null || sunset === null)
        throw new Error("Invalid daily times");
      return {
        time: t as number,
        max: dv("temperature_2m_max", n),
        min: dv("temperature_2m_min", n),
        sunrise,
        sunset,
        rain: dv("precipitation_probability_max", n),
      };
    }),
  };
}
export async function weather(lat: number, lon: number, model: string) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current:
      "temperature_2m,relative_humidity_2m,dew_point_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation,surface_pressure",
    hourly:
      "temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation_probability,precipitation",
    daily:
      "temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max",
    wind_speed_unit: "kmh",
    timezone: "Australia/Melbourne",
    timeformat: "unixtime",
    forecast_days: "7",
    models: model,
  }).toString();
  return parseWeather(await (await get(url)).json(), model);
}
