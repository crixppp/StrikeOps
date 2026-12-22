// Isolated local test server. Never imported by the application or deployed.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
const root = resolve("dist");
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};
createServer(async (req, res) => {
  const path = new URL(req.url, "http://127.0.0.1:4173").pathname;
  if (path.startsWith("/api/")) {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    const mode =
      req.headers.cookie?.match(/fixture_mode=([^;]+)/)?.[1] || "failed";
    if (path === "/api/health")
      return res.end(JSON.stringify({ providers: [] }));
    if (path === "/api/weather" && mode === "success") {
      const time = Math.floor(Date.now() / 3600000) * 3600;
      const hourly = Array.from({ length: 168 }, (_, i) => ({
        time: time + i * 3600,
        temperature: 20 + (i % 10),
        humidity: 45,
        wind: 15,
        gusts: 25,
        direction: i > 12 ? 90 : 315,
        rainProbability: 10,
        rainfall: 0,
      }));
      const daily = Array.from({ length: 7 }, (_, i) => ({
        time: time + i * 86400,
        min: 15,
        max: 30,
        sunrise: time + i * 86400,
        sunset: time + i * 86400 + 43200,
        rain: 10,
      }));
      return res.end(
        JSON.stringify({
          source: "weather",
          retrievedAt: new Date().toISOString(),
          cached: false,
          data: {
            lat: -37.81,
            lon: 144.96,
            model: "best_match",
            time,
            temperature: 25,
            humidity: 45,
            wind: 15,
            gusts: 25,
            direction: 315,
            rainfall: 0,
            pressure: 1013,
            dewpoint: 12,
            visibility: null,
            hourly,
            daily,
          },
        }),
      );
    }
    if (path === "/api/incidents" && mode === "malformed")
      return res.end(
        JSON.stringify({
          source: "incidents",
          retrievedAt: new Date().toISOString(),
          cached: false,
          data: { error: "TEST ONLY BAD SCHEMA" },
        }),
      );
    if (path === "/api/incidents" && mode !== "failed")
      return res.end(
        JSON.stringify({
          source: "incidents",
          retrievedAt: new Date(
            Date.now() - (mode === "stale" ? 3600000 : 0),
          ).toISOString(),
          cached: false,
          data:
            mode === "empty"
              ? []
              : [
                  {
                    id: "fixture:1",
                    name: "TEST FIXTURE INCIDENT",
                    location: "TEST ONLY",
                    type: "GRASS",
                    agency: "CFA",
                    status: "Not Yet Under Control",
                    lat: -37,
                    lon: 145,
                    updatedAt: new Date().toISOString(),
                    url: "https://www.emergency.vic.gov.au/",
                  },
                ],
        }),
      );
    res.statusCode = 503;
    return res.end(JSON.stringify({ error: "TEST FIXTURE: feed unavailable" }));
  }
  try {
    const file = resolve(root, "." + (path === "/" ? "/index.html" : path));
    if (!file.startsWith(root + "/")) {
      res.statusCode = 403;
      return res.end();
    }
    res.setHeader(
      "Content-Type",
      types[extname(file)] || "application/octet-stream",
    );
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; worker-src 'self' blob:",
    );
    res.end(await readFile(file));
  } catch {
    res.statusCode = 404;
    res.end("Not found");
  }
}).listen(4173, "127.0.0.1");
