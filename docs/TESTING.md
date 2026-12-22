# Validation and manual acceptance

Validated on 22 December 2026 with Node 24, the locked dependencies, TypeScript and the production build.

## Automated results

- `npm run build`: passed, including type checking and offline shell generation.
- `npm test`: **18 unit/API tests passed**.
- `npm run test:e2e`: **32 browser cases passed** across WebKit iPhone 13, WebKit iPhone 13 Pro Max, Android-sized Chromium and desktop Chromium.
- `npm audit --audit-level=moderate`: **0 vulnerabilities reported** at validation time. This does not certify future dependency security.
- `git diff --check`: passed.

Coverage includes all six freshness states, provider-specific thresholds, future/invalid timestamps, failed requests versus successful empty lists, malformed records, NASA UTC parsing and missing-key responses, DEA geometry/result limits, strict viewport/weather inputs, unknown proxy routes, native rate limiting, CSV formula protection, MGRS/UTM conversion and Melbourne DST gaps/repeated hours.

Browser coverage includes failed, empty, stale and malformed incident responses; incident details/watchlist; durable deployment/checklist/journal writes across an immediate reload; real service-worker offline app and incident reload; denied location; settings/theme focus; mobile overflow; reference-file import and favourite ordering; weather charts, direction conventions, seven-day output and offline forecast reload.

Fixtures are served only by `tests/server.mjs` on a local test port and explicitly labelled TEST ONLY. The production application has no fixture/demo fallback. An HTTP test server is used because service workers can bypass Playwright's page-level interception; it exercises the actual offline path. Chromium uses its full browser channel because the downloaded headless-shell package failed before test execution on this host.

## Actual provider and runtime checks

- CFA-published incident JSON: HTTP 200; root and source field names inspected. Adapter remains disabled for hosted use pending developer permission/terms.
- DEA WFS GetCapabilities, DescribeFeatureType and bounded GeoJSON: HTTP 200; actual layer/field names inspected.
- Open-Meteo forecast: HTTP 200; hourly/daily and original Unix time fields inspected.
- Running local Cloudflare Worker: `/api/health` correctly reports configuration and rate-limiting binding; weather returns 168 hourly values and seven days; bounded DEA request returns its actual records. NASA was not queried without a MAP_KEY.
- Visual browser inspection: actual OSM map and Open-Meteo forecast rendered against the local Worker. No operational fixture records were used in that check.
- Production deployment at https://strikeops.pages.dev/: HTML, manifest, service worker and health endpoint returned HTTP 200; Open-Meteo returned 168 hourly values/seven days and a bounded DEA request returned actual detections. Native rate limiting and static security headers were confirmed. The disabled incident adapter returned HTTP 503 with its explicit configuration explanation. The deployed map and forecast were also checked in the browser.

Testing found and fixed MapLibre worker packaging, CSS map sizing, dark-mode inherited text colour, WebKit file-object IndexedDB writes and immediate-reload journal durability. Files are stored as bytes, reconstructed as local blobs for viewing. Personal mutations become visible after their database transaction completes; a failed save remains explicit.

## Run again

```sh
npm ci
npm run check
npx playwright install chromium webkit
npm run test:e2e
```

The browser suite uses port 4173. `npm run dev` serves the integrated app at 5173 and the API at 8787. Run actual upstream checks sparingly and respect provider quotas; ordinary automated tests do not request provider data.

## Required real-device / field checks

Browser emulation is not a substitute for these checks, which have **not** been performed here:

- Safari and actual standalone iOS Home Screen installation, safe areas/Dynamic Island, portrait/landscape and VoiceOver.
- Android hardware, sunlight readability, gloved/one-handed operation, sustained battery and mobile-data consumption.
- Long-term iOS IndexedDB/cache eviction, low-storage conditions and persistent-storage permission behaviour.
- Background suspension, foreground notification delivery, denied notification permissions and OS-level interruption.
- Slow/intermittent cellular links, actual GPS accuracy/permission changes and network changes while an upstream request is in flight.
- Cloudflare production binding/security-header verification, account quotas, authenticated NASA expired-key/rate-limit responses and any subsequently authorised incident-feed terms.
- Reference PDF/image viewing on real Safari, large exports and storage-full save recovery.

Before field reliance, test with non-sensitive personal records, retain independent exports and use authorised systems and official information. StrikeOps is supplementary, not a certified operational or fatigue-management system.
