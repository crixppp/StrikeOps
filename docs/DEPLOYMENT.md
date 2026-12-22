# Cloudflare deployment

The frontend uses Pages. A Pages Function forwards same-origin `/api/*` requests to a separate Worker service binding. This gives the backend native Worker rate limiting without a database, KV or frontend credentials. A local build is not a live deployment.

## Connect the account

```sh
npx wrangler login --use-keyring --scopes account:read user:read workers_scripts:write pages:write
npx wrangler whoami
```

Complete Cloudflare OAuth in the browser and select the intended account. Never paste tokens into chat or commit them. Wrangler encrypts its local OAuth credential file and stores the encryption key in macOS Keychain when `--use-keyring` is selected. CI deployments should use a narrowly scoped token from a secret store.

## Deploy the API

```sh
npm ci
npm run check
npm run deploy:api
```

The Worker is named `strikeops-api`. `workers_dev` is false because Pages is its intended entry point. The native `RATE_LIMITER` binding allows approximately 60 requests per minute per client IP per Cloudflare location. This is not a strict global quota. Review abuse controls and quotas before broader distribution.

Optional NASA key: obtain a free MAP_KEY from the [official page](https://firms.modaps.eosdis.nasa.gov/api/map_key/), then enter it interactively:

```sh
npx wrangler secret put FIRMS_MAP_KEY --config wrangler.worker.jsonc
```

Do not put the value in a command argument or frontend variable. DEA needs no key.

The incident adapter defaults to disabled. Confirm EMV developer terms, redistribution, attribution and caching permission first. CFA lists the JSON endpoint for developers but directs access conditions to EMV. Once your use is permitted, set `INCIDENT_FEED_ENABLED=true` in the Worker configuration or Cloudflare environment and redeploy. Do not enable public redistribution solely because a URL responds successfully.

## Deploy Pages

```sh
npm run build
npx wrangler pages project create strikeops --production-branch main
npm run deploy:web -- --branch main
```

If the name is taken, choose a unique Pages name and update `wrangler.jsonc` and the package deploy script. Keep the `API` service binding’s Worker name consistent. Deploy from the repository root so Wrangler compiles `functions/`; dashboard drag-and-drop of only `dist/` does not establish this API configuration. Production and preview both need `API → strikeops-api`. Redeploy after binding changes. Pages requires the standard root `wrangler.jsonc` filename; its deploy command does not accept a custom configuration path. Use `--branch main` for production; another branch creates a preview deployment.

## Git integration alternative

In Workers & Pages, connect this GitHub repository as a Pages project. Build command: `npm run build:web`; output: `dist`; repository root: `/`; Node: 24. Deploy the separate API Worker first. Add Pages Settings → Bindings → Service binding, variable `API`, service `strikeops-api`, for production and preview, then redeploy Pages. Git integration builds the frontend; it does not deploy the separate API Worker automatically.

The included GitHub workflow validates code only; it requires no Cloudflare secret. `build:web` prepares the app without test type checking; CI runs the full `check` command.

## Validate deployment

- Complete the first-run notice at the returned HTTPS URL.
- `/api/health` should report DEA/weather configured and `rateLimiting=true`. It reports configuration, not upstream availability. Incident configuration stays off until permitted.
- Check Melbourne weather and a chosen location. Zoom into a small Victorian map area and enable DEA.
- Confirm failures are unavailable/delayed, never a false empty list.
- Verify `/sw.js` installed. Close/reopen the app, disable networking, reload, and inspect personal records and cached-data age labels.
- Check actual static responses for CSP, referrer policy, nosniff and frame restrictions. API responses have their own security/cache headers.
- Perform real-iPhone tests: Home Screen install, safe areas, both orientations, storage quota/eviction, PDF/photo viewing and denied permissions.

## Local development

Use `npm run dev` for the Vite frontend and local API Worker. Browser fixture tests use an isolated local production build and do not require external credentials.

## Quotas and backups

Review [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) and [Workers limits](https://developers.cloudflare.com/workers/platform/limits/). Free-tier-compatible does not mean unlimited or guaranteed availability. Open-Meteo’s free API is non-commercial and rate limited. No paid subscription is activated by these instructions.

Personal data belongs to each browser installation. There is no server database or personal upload. Keep independent exports; iOS eviction, browser resets and installation changes can remove stored data.
