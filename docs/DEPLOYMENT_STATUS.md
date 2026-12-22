# Production deployment

Verified 22 December 2026.

- **Live app:** https://strikeops.pages.dev/
- **Hosting:** Cloudflare Pages project `strikeops`, Production environment (`main`).
- **Deployment:** `f413add0-bde4-4aa6-83c3-d55d966478aa`.
- **API:** Cloudflare Worker `strikeops-api`, reached through the Pages `API` service binding; no public Worker route was configured.
- **Worker version:** `f3908eb8-9709-4776-8114-fb1675d7c5df`.
- **Source review:** https://github.com/crixppp/StrikeOps/pull/1. Deployment does not merge this draft PR or establish Git-based automatic deployments.

## Verified in production

The root page, `/sw.js`, `/manifest.webmanifest` and `/api/health` returned HTTP 200. Static responses include CSP, a referrer policy, `nosniff` and frame restrictions. The health endpoint confirms the native rate-limiting binding is present.

An actual Open-Meteo request returned 168 hourly forecast entries and seven daily entries. A bounded DEA hotspot request succeeded with actual provider records. The deployed OSM map and model forecast rendered correctly in the browser. No simulated operational data was used.

The service worker and its assets are deployed. Offline reload behaviour passed the automated WebKit/Chromium suite; actual iPhone installation, storage eviction and OS background behaviour still require device acceptance checks.

## Remaining provider setup

- **CFA / VicEmergency:** implemented adapter remains disabled until EMV developer terms/permission are confirmed for the intended hosted use. Its API returns HTTP 503 with that explanation, not an empty incident list. Use the official shortcut for warnings and incidents.
- **NASA FIRMS:** requires a free MAP_KEY added as a Worker secret. DEA works without this key.
- **VicTraffic, official BOM products, Vicmap and member platforms:** documented shortcuts/limitations remain as described in `DATA_SOURCES.md` and `KNOWN_LIMITATIONS.md`.

## Account and maintenance

Wrangler is authenticated with the approved account/user read and Workers Scripts/Pages write permissions. Its local credential file is encrypted with a key stored in macOS Keychain; credentials are not in this repository or frontend bundle. No additional OAuth scopes, paid plan or custom domain was enabled.

The Pages configuration uses the required root `wrangler.jsonc` filename. Deploy from the repository root with `npm run deploy:web -- --branch main`; the separate Worker uses `npm run deploy:api`. See `DEPLOYMENT.md` for setup and maintenance.

On iPhone, open the live address in Safari, then Share → Add to Home Screen. Allow the first full load to finish while online, and export important personal records regularly.
