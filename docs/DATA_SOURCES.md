# Data-source registry

Research and public endpoint checks: **22 December 2026**. Sources can change. A response from a public URL does not establish redistribution rights. Status below distinguishes an adapter from an authorised production integration. No restricted login was automated and no private API was reverse-engineered.

## Integration matrix

| Provider                | Status                                                                                                     | Authentication / limits                                                                                                                                                | Licensing and caching                                                                                                                                                                                            | Cadence / freshness policy                                                                                                                                                            |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CFA / VicEmergency      | Published incident JSON verified HTTP 200; validated adapter implemented; **disabled by default**          | No credential requested by the published endpoint. No documented numeric rate limit found; use at most 1 request/min per edge cache. Confirm EMV developer conditions. | CFA's RSS personal/non-commercial terms do not automatically establish permission for JSON redistribution. Developer access is managed by EMV. No production retrieval/caching until enabled after verification. | CFA states feeds update each minute. App retrieval delayed >3 min, stale >10 min. Per-record source timestamps remain visible.                                                        |
| DEA Hotspots            | WFS capabilities, schema and bounded JSON feature response verified HTTP 200; active adapter               | Public WFS; no key. No published numeric rate limit found. Bounded queries, 10-min Worker cache; fail closed at 5,000 features.                                        | Geoscience Australia, CC BY 4.0. Attributed local caching of returned records. No secure-service access attempted.                                                                                               | Product update every 10 min; observation coverage varies by satellite. Retrieval delayed >30 min, stale >2 h. Display detection observation age separately.                           |
| NASA FIRMS              | Official area API documented; CSV adapter implemented; needs key; authenticated live call **not verified** | Free MAP_KEY. Official area API documents 5,000 transactions per 10-min interval; transactions vary with query size. App bounded 3-day query, 15-min cache.            | Attribute NASA FIRMS/EOSDIS and underlying sources; consult NASA data policy. Cache detection records with timestamps; no API key returned to browser.                                                           | Near-real-time can lag hours. Retrieval thresholds >1 h delayed, >4 h stale are app policy, not an observation latency promise.                                                       |
| Open-Meteo              | Official forecast endpoint and actual JSON verified HTTP 200; active adapter                               | Free non-commercial API: <10,000/day, 5,000/hour, 600/min. Multi-variable calls can count as more than one request unit. No key for free endpoint.                     | Data CC BY 4.0; attribution shown with forecasts. Saved forecasts are permitted; free hosted API is non-commercial only. 15-min Worker cache.                                                                    | Current modelled values nominally 15 min; models update at different intervals. App retrieval delayed >1 h, stale >3 h. Forecast run generation time not supplied by chosen endpoint. |
| GeoNames via Open-Meteo | Public Australian place-name geocoding adapter                                                             | Same provider conditions. User-triggered search only; no request on each keystroke.                                                                                    | GeoNames / Open-Meteo attribution. Query text sent only after submit and network consent. Results used for explicit location selection.                                                                          | No automated refresh; not an emergency feed. No street-address geocoding claim.                                                                                                       |
| VicTraffic              | **External shortcut**; current v3 documentation identified                                                 | KeyID header required; 20 calls/60 seconds. Source updated each 60 seconds. Authenticated v3 schema/endpoint not verified without account access.                      | Confirm portal licence and cache conditions before integrating. No road data retrieved or cached in this release.                                                                                                | Registry interval 60 s; future integration thresholds 3/10 min. Shortcut status unavailable/unknown, never current.                                                                   |
| BOM                     | **External shortcut** for official weather, radar, warnings and fire ratings                               | No suitable authorised machine feed configured. Do not scrape website content or restricted radar assets.                                                              | BOM's current copyright page limits reuse and states specialised radar/high-resolution materials may require an agreement. No content is republished here.                                                       | Unknown without product-specific feed. Registry values are placeholders for retrieval health only and must be replaced by actual feed cadence before integrating.                     |
| Vicmap                  | **External Viewer shortcut**                                                                               | Basemap subscription/licence required; no key or licence configured. Vicmap as a Service is separate and excludes imagery.                                             | No Vicmap tiles, contours or elevation copied. Provider licences must be checked separately.                                                                                                                     | Basemaps generally weekly; imagery differs. No integrated retrieval health claim.                                                                                                     |
| Windy                   | **External shortcut**                                                                                      | Testing API is development-only; production Map Forecast API is paid. No paid service introduced.                                                                      | No Windy data embedded/copied. Independent wind view uses Open-Meteo.                                                                                                                                            | Not integrated.                                                                                                                                                                       |
| Jobyyy                  | **External shortcut**                                                                                      | Public landing page and NextGen login identified. No authorised public API/embeddable feed documentation found.                                                        | No pager messages copied, authenticated endpoints probed or logins automated.                                                                                                                                    | Not integrated.                                                                                                                                                                       |
| OpenStreetMap tiles     | Online raster street map, dark rendering variant                                                           | Standard browser requests with Referer. Best-effort service; no SLA or bulk downloads.                                                                                 | ODbL attribution visible. Browser HTTP cache obeys tile headers. Service worker never caches/proxies third-party tiles. **No offline/prefetch download.**                                                        | Tile age is provider-controlled, not emergency data.                                                                                                                                  |

The source-health screen’s default numeric values for shortcut-only providers are not evidence of an active connection. Each shortcut remains labelled unconfigured; product-specific policies must be established before adapter activation.

## Verified endpoints and field mappings

### Incidents

Official documentation: <https://www.cfa.vic.gov.au/rss-feeds>. Published JSON: <https://data.emergency.vic.gov.au/Show?pageId=getIncidentJSON>. CFA directs developer conditions to Emergency Management Victoria. Older VicEmergency support material says developer feed access must be requested, reinforcing the need to confirm terms rather than infer permission.

Verified root: `{ results: [...] }`. Fields used: `incidentNo`, `name`, `incidentType`, `incidentStatus`, `incidentLocation`, `agency`/`territory`, `latitude`, `longitude`, `incidentSizeFmt`/`incidentSize`, `lastUpdatedDt` (epoch milliseconds). The adapter does **not** reinterpret status, infer warning level, estimate size, merge nearby records or create boundaries. Official links go to the incident map because no verified per-record deep-link field is provided by this feed.

The selected feed does not supply emergency warning areas, official warning levels or incident perimeters. These are explicitly unavailable in the UI. Malformed records invalidate the request rather than silently reducing the apparent incident count. Successful empty arrays are distinguishable from failures.

### DEA

Product documentation: <https://knowledge.dea.ga.gov.au/data/product/dea-hotspots/>. WFS: <https://hotspots.dea.ga.gov.au/geoserver/ows>. GetCapabilities returned `public:hotspots_three_days`; DescribeFeatureType and GeoJSON were inspected.

```text
service=WFS
version=1.0.0
request=GetFeature
typeName=public:hotspots_three_days
outputFormat=application/json
srsName=EPSG:4326
bbox=west,south,east,north,EPSG:4326
maxFeatures=5000
sortBy=datetime D
```

Point geometry supplies longitude/latitude. Properties used: `id`, `datetime`, `sensor`, `satellite`, `confidence`. Retrieval time never substitutes for observation time. WFS 1.0 longitude-first bbox avoids WFS 1.1 EPSG:4326 axis ambiguity. Filtered map records preserve original values; no boundary inference. Maximum query area is 35 square degrees within 140–150.5°E / 40–33°S; zoom in when too broad. Result-limit responses are rejected to prevent an apparently complete but truncated dataset.

DEA says detections may be caused by sources other than fires, not all fires are detected, best spatial accuracy is about ±375 m, and data is not for safety-of-life decisions. Cloud, smoke and orbital coverage create gaps. The map uses age colours, not inferred incident severity.

### FIRMS

Documentation: <https://firms.modaps.eosdis.nasa.gov/api/area/>. Pattern: `https://firms.modaps.eosdis.nasa.gov/api/area/csv/[MAP_KEY]/[SOURCE]/[AREA_COORDINATES]/[DAY_RANGE]`.

Allowlisted sources: `VIIRS_NOAA20_NRT`, `VIIRS_NOAA21_NRT`, `VIIRS_SNPP_NRT`, `MODIS_NRT`. Day range: 3. CSV acquisition date/time is UTC; invalid headers, coordinates and dates are errors. Only one satellite provider is visualised at a time because overlapping sources are not independent confirmation. Credential failures are generic backend errors; key values never appear in client responses.

### Weather and place search

Forecast: <https://api.open-meteo.com/v1/forecast>. Docs: <https://open-meteo.com/en/docs>. Terms: <https://open-meteo.com/en/terms>. Query: explicit current/hourly/daily variable lists, 7 days, km/h, Unix timestamps and Australia/Melbourne. Models: `best_match`, `ecmwf_ifs025`, `gfs_seamless`.

All values are modelled, including “current” conditions. No station observation claim or derived official FBI/FDR is made. Missing values are em dashes, not zeroes. Current visibility is not requested because it is not provided by this selected current-variable endpoint; UI says not provided. The service's `generationtime_ms` is processing duration, **not** model generation time. Use Unix timestamps for DST-safe rendering and retain retrieval, validity and model labels.

Geocoding: <https://geocoding-api.open-meteo.com/v1/search>, `name`, `count=8`, `language=en`, `format=json`, `countryCode=AU`. Town/place search only. Coordinates are rounded to 0.01° before weather requests. Map-centre weather has the same consent rules; exact GPS coordinates remain local unless the user saves them or explicitly selects weather use.

## Revalidation references

- [CFA feed documentation](https://www.cfa.vic.gov.au/rss-feeds)
- [VicEmergency feed support](https://support.emergency.vic.gov.au/hc/en-gb/articles/235717508-How-do-I-access-the-VicEmergency-data-feed)
- [DEA product and licensing](https://knowledge.dea.ga.gov.au/data/product/dea-hotspots/)
- [NASA FIRMS API](https://firms.modaps.eosdis.nasa.gov/api/)
- [Open-Meteo documentation](https://open-meteo.com/en/docs), [terms](https://open-meteo.com/en/terms)
- [Current VicTraffic dataset](https://opendata.transport.vic.gov.au/dataset/unplanned-disruptions-road)
- [BOM copyright and automated access conditions](https://www.bom.gov.au/copyright)
- [Vicmap licensing](https://www.land.vic.gov.au/maps-and-spatial/data-services/vicmap-basemaps/licensing-and-copyright)
- [Windy production pricing](https://api.windy.com/map-forecast/pricing)
- [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
