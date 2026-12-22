# Known limitations

This is a functional initial implementation, not a completed authorised operational platform. It intentionally exposes missing integrations rather than substituting demonstrations. No example incident/weather/hotspot records are shipped to users. Synthetic fixtures exist only under `tests/`.

## Data and mapping

- Incident JSON is implemented but gated pending EMV developer conditions. Official warnings, polygons, warning-level filtering/sorting and incident boundaries are not supplied by this selected feed; their absence is explicit. Incidents are not merged with other feeds.
- NASA requires a backend MAP_KEY; its authenticated endpoint has not been called without one. DEA is the key-free satellite option. Queries can be incomplete due to observation gaps; broad/truncated requests fail explicitly.
- VicTraffic v3, official BOM stations/radar/warnings/FBI/FDR, Vicmap imagery/topography/contours/elevation and Windy maps are shortcuts pending suitable access/licences. No paid subscriptions were introduced.
- OSM street tiles are online only. Dark mode is a monochrome/dim rendering of those same tiles, not a separately curated dark basemap. No terrain, satellite, aerial or topographic base is falsely advertised.
- Data-only map mode preserves overlays and personal points without a basemap. Download manager saves attributed data snapshots, not tile regions. Snapshot records are inspectable offline as timestamped JSON. Separate mapping apps may be needed for licensed offline maps.
- Search supports Australian place names and decimal/MGRS coordinates. Street addresses, DDM/DMS/UTM input parsing and routing are not implemented; coordinate display conversion supports all requested formats. WGS84 is explicit; no conversion to GDA2020 is claimed. UTM “S” means southern hemisphere, not an MGRS latitude band.
- Source health describes retrieval freshness, not guaranteed observation currency. Thresholds are conservative app policies, especially for NASA/model weather. Forecast model generation time is unavailable; processing duration is never substituted.

## iOS, offline and notifications

- iOS may evict IndexedDB/cache storage, suspend timers or remove an installed PWA's local state. Persistent storage is best effort. There is no automatic sync, encrypted backup or restore/import workflow for exported JSON yet.
- First production load must finish the offline shell download. Updates wait until all old app windows close; close and reopen to activate a new version.
- GPS is one-shot with optional high accuracy, never continuous tracking. A displayed fix can age; accuracy describes the original fix, not a current navigation guarantee.
- No push server or background monitoring. Watchlist changes and reminders are foreground only. iOS notification API behaviour and Home Screen installation need a real iPhone check. Delivery is supplementary and not guaranteed.
- Reminders currently provide one configurable repeating text; multiple independently scheduled medication/water/break reminders are not implemented. Use a reliable personal reminder system when background scheduling is needed.
- Per-record JSON/CSV exports contain photo references; full personal export includes actual photos/documents as data URLs. Large all-data exports can use significant memory. There is no server-side personal storage.
- Supported reference imports: PDF, plain text, JPEG, PNG, WebP, max 20 MB. Office documents, HTML/SVG/executable files and HEIC import are not supported. PDFs open through the browser viewer. File validation is conservative type/header checking, not antivirus scanning.
- Personal records are browser-local, not encrypted by StrikeOps. Do not store sensitive operational, crew or patient information.

## Performance and verification

- MapLibre is the largest lazy chunk (~1 MB uncompressed). The offline shell pre-caches lazy modules once for offline navigation. Initial transfer includes the app shell; repeated external requests are cached/backed off.
- Automatic requests pause while hidden. A request already in flight can finish. Native Worker rate limits apply per Cloudflare location; they are approximate and not a strict global rate cap. Worker backoff and deduplication are isolate-local, with edge caching reducing upstream load.
- Browser emulation does not certify actual iPhone standalone behaviour, Dynamic Island/safe areas, VoiceOver, background notification delivery, battery consumption, OS storage eviction or poor field reception. Manual acceptance tests are documented separately.
- The production app is deployed at https://strikeops.pages.dev/ with a separate API Worker connected by service binding. No custom domain is configured. See `DEPLOYMENT_STATUS.md` for verification and remaining provider setup.
