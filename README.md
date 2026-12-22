# StrikeOps

**Live app:** [strikeops.pages.dev](https://strikeops.pages.dev/). See [deployment status](docs/DEPLOYMENT_STATUS.md) for verified services and remaining setup.

A mobile-first, local-first field companion for personal Victorian bushfire deployments. React, TypeScript, Vite, Tailwind, MapLibre, IndexedDB, Cloudflare Workers and Pages. No mandatory account, analytics or advertising.

**Unofficial and supplementary.** StrikeOps is not an official CFA application. It does not replace authorised systems, warnings, incident briefings or instructions. Missing reports do not establish safety. Thermal detections are not confirmed fires or boundaries.

## Run locally

Use Node.js 22.12+ (tested with Node 24).

```sh
npm ci
npm run dev
```

Open <http://127.0.0.1:5173>. Vite proxies `/api` to the Worker on port 8787. Complete the notice and choose whether to allow online services. Personal tools work without enabling online services. The service worker registers in **production builds only**.

Optional backend configuration: copy `.dev.vars.example` to `.dev.vars`. Credentials never belong in frontend variables. The incident adapter is disabled until EMV developer permission/terms are confirmed for the intended use. Public availability is not itself permission to redistribute.

```sh
npm run check
npx playwright install chromium webkit
npm run test:e2e
```

For a production frontend preview: `npm run build && npm run preview`. This serves the offline shell but does not proxy the Worker; use `npm run dev` for full API development.

## Features

- Persistent five-tab navigation, iPhone safe areas, system/light/dark themes, outdoor contrast, reduced motion, low-data and battery modes.
- Interactive street/dark/data-only map, independently toggled incidents/hotspots/waypoints, bounded viewport queries, attribution, GPS fixes, compass, scale, zoom, full-screen mode, long-press inspection, distance measurement and personal waypoints.
- Offline decimal/DDM/DMS/MGRS/WGS84 UTM coordinate display (zone and hemisphere). Decimal/MGRS search resolves locally; Australian town search uses Open-Meteo/GeoNames.
- DEA satellite adapter and optional backend-key NASA MODIS/VIIRS adapter. One provider at a time, age filters, observation timestamps, sensor/confidence details; no simulated detections.
- Modelled weather, seven-day forecast, interactive next-48-hour charts/table, wind-from compass, model selection/comparison, saved locations and separate consent for rounded GPS weather queries.
- Incident adapter, filters and watchlist. Published status/size/agency terms are preserved. Failed requests retain labelled saved data and never become empty successful lists.
- Local deployment records, start/pause/finish, shift/rest timeline, editable details, packing templates, journal/photos, foreground reminders and JSON/CSV/printable exports.
- Verified resource shortcuts, personal HTTPS links, reorderable favourites and offline reference PDF/text/image import.
- Offline app shell and successful permitted data, bounded regional data snapshots, size estimates, quota reporting and deletion controls.
- Six freshness states, source-health screen, cache labels, request deduplication, Worker caching, backoff, fixed validated provider routes and native Cloudflare rate limiting.

## Integration status

**Open-Meteo and DEA** work without keys. NASA FIRMS requires a free MAP_KEY stored as a Worker secret. The published CFA incident endpoint was verified and its adapter tested, but **it stays disabled by default** until EMV developer conditions are confirmed.

VicTraffic v3 requires a KeyID and current authorised schema/terms. BOM observations/radar/fire ratings and Vicmap basemaps require suitable access/licensing. Windy production maps are paid. Jobyyy/member systems have no authorised public integration configured. Honest external shortcuts are provided.

This release does not integrate warning polygons, incident boundaries, official FBI/FDR, official observation stations, road/radar overlays, terrain/contours, aerial/topographic basemaps, street-address geocoding, push/background monitoring or offline tile packages. See [known limitations](docs/KNOWN_LIMITATIONS.md), [requirement coverage](docs/COVERAGE.md) and the [source registry](docs/DATA_SOURCES.md).

## Architecture

```text
src/                   React app, lazy tab modules, local storage and feed hooks
shared/                Types, registry, freshness and cache validation
worker/                Cloudflare Worker and separate provider adapters
functions/api/         Same-origin Pages Function → Worker service binding
public/                Manifest, security headers and custom icons
scripts/sw.mjs         Production offline shell generation
tests/                 Unit/API tests and WebKit/Chromium browser tests
docs/                  Deployment, research, privacy, limitations, testing
```

The Worker stores no personal data and has no arbitrary URL proxy. Its `workers.dev` address is disabled; Pages accesses it through a service binding. Browser records never synchronise to a server. Weather coordinates are rounded to 0.01°; GPS fixes stay in memory unless explicitly saved as waypoints. Third-party requests require first-run consent.

## Deploy and install

See [Cloudflare deployment](docs/DEPLOYMENT.md) and [iPhone installation](docs/IPHONE.md). No paid service is introduced by this configuration; provider quotas still apply. The included GitHub workflow validates code without deployment secrets.

Code: [MIT](LICENSE). Provider data, dependencies and personal documents retain their own licences; see [attribution](docs/ATTRIBUTION.md). Export important personal records before clearing browser storage.
