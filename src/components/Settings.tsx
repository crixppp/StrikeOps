import { useEffect, useState } from "react";
import {
  Activity,
  ChevronRight,
  Download,
  HardDrive,
  Info,
  Moon,
  Shield,
  Smartphone,
  Trash2,
} from "lucide-react";
import { Sheet } from "./Sheet";
import { SourceStatus } from "./Status";
import { OfflineManager } from "./OfflineManager";
import { useApp } from "../lib/context";
import { exportAll, storage } from "../lib/storage";
import { health } from "../lib/feed";
import { defaults } from "../lib/defaults";
import { providers } from "../../shared/providers";
import { freshness } from "../../shared/freshness";
import type { Envelope, SourceId } from "../../shared/types";
export function Settings({ onClose }: { onClose: () => void }) {
  const { data, settings, update, online, notify, now } = useApp();
  const [panel, setPanel] = useState("settings"),
    [feeds, setFeeds] = useState<{ key: string; value: Envelope<unknown> }[]>(
      [],
    ),
    [configured, setConfigured] = useState<SourceId[]>([]),
    [deleteText, setDeleteText] = useState("");
  useEffect(() => {
    storage
      .feeds()
      .then(setFeeds)
      .catch(() => {});
    if (online && data.settings.networkConsent)
      fetch("/api/health")
        .then(
          (r) =>
            r.json() as Promise<{
              providers?: { id: SourceId; configured: boolean }[];
            }>,
        )
        .then((b) =>
          setConfigured(
            b.providers
              ?.filter((p: { configured: boolean }) => p.configured)
              .map((p: { id: SourceId }) => p.id) || [],
          ),
        )
        .catch(() => {});
  }, [panel, online, data.settings.networkConsent]);
  const headings: Record<string, string> = {
    settings: "Settings",
    health: "Data-source health",
    offline: "Offline downloads & storage",
    about: "About, privacy & attribution",
    install: "Install on your iPhone",
    delete: "Delete local data",
  };
  return (
    <Sheet title={headings[panel]} onClose={onClose} wide={panel === "health"}>
      {panel !== "settings" && (
        <button
          className="text-button back-button"
          onClick={() => setPanel("settings")}
        >
          ← Settings
        </button>
      )}
      {panel === "settings" && (
        <>
          <div className="eyebrow">Display & field preferences</div>
          <label>
            Appearance
            <select
              value={data.settings.theme}
              onChange={(e) =>
                settings({
                  theme: e.target.value as typeof data.settings.theme,
                })
              }
            >
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={data.settings.contrast}
              onChange={(e) => settings({ contrast: e.target.checked })}
            />
            High-contrast outdoor display
          </label>
          <label>
            Operating mode
            <select
              value={data.settings.mode}
              onChange={(e) =>
                settings({ mode: e.target.value as typeof data.settings.mode })
              }
            >
              <option value="normal">Normal · balanced refresh</option>
              <option value="low-data">
                Low data · no street tiles, 4× refresh interval
              </option>
              <option value="battery">
                Battery saver · 12× refresh interval
              </option>
            </select>
          </label>
          <label>
            Minimum refresh interval
            <select
              value={data.settings.refreshMinutes}
              onChange={(e) => settings({ refreshMinutes: +e.target.value })}
            >
              <option value={1}>1 minute</option>
              <option value={5}>5 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
            </select>
          </label>
          <p className="caption">
            Each source’s own minimum cadence also applies. Automatic requests
            pause while the app is hidden; failures use exponential backoff.
          </p>
          <label>
            Default landing page
            <select
              value={data.settings.landing}
              onChange={(e) => settings({ landing: e.target.value })}
            >
              {["map", "weather", "incidents", "deployment", "resources"].map(
                (t) => (
                  <option key={t} value={t}>
                    {t[0].toUpperCase() + t.slice(1)}
                  </option>
                ),
              )}
            </select>
          </label>
          <label>
            Default map style
            <select
              value={data.settings.base}
              onChange={(e) =>
                settings({ base: e.target.value as typeof data.settings.base })
              }
            >
              <option value="street">Street</option>
              <option value="dark">Dark</option>
              <option value="plain">Data only</option>
            </select>
          </label>
          <label>
            Coordinate format · WGS84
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
              <option value="ddm">Degrees and decimal minutes</option>
              <option value="dms">Degrees, minutes and seconds</option>
              <option value="utm">UTM</option>
              <option value="mgrs">MGRS</option>
            </select>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={data.settings.gpsHighAccuracy}
              onChange={(e) => settings({ gpsHighAccuracy: e.target.checked })}
            />
            High-accuracy location fixes (more battery use)
          </label>
          <p className="caption">
            GPS is requested only when you tap a location control. No continuous
            tracking or location history is recorded.
          </p>
          <label className="check-row">
            <input
              type="checkbox"
              checked={data.settings.locationWeatherConsent}
              onChange={(e) =>
                settings({ locationWeatherConsent: e.target.checked })
              }
            />
            Allow rounded GPS coordinates to be used for weather
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={data.settings.networkConsent}
              onChange={(e) => settings({ networkConsent: e.target.checked })}
            />
            Allow public data services and online maps
          </label>
          <p className="caption">
            Cloudflare receives API requests. Open-Meteo receives rounded
            weather coordinates / place searches. OSM receives viewed tile
            locations and your IP address. DEA / NASA receive the requested map
            area. Personal notes, documents and waypoints are never uploaded.
          </p>
          <div className="settings-links">
            {[
              ["health", Activity, "Data-source health"],
              ["offline", HardDrive, "Offline downloads & storage"],
              ["install", Smartphone, "Install on your iPhone"],
              ["about", Info, "About, privacy & attribution"],
            ].map(([id, Icon, label]) => {
              const I = Icon as typeof Activity;
              return (
                <button
                  key={String(id)}
                  className="settings-link"
                  onClick={() => setPanel(String(id))}
                >
                  <I size={19} />
                  <span>{String(label)}</span>
                  <ChevronRight size={18} />
                </button>
              );
            })}
          </div>
          <h3>Notifications</h3>
          <p>
            Watchlist changes and personal reminders are checked only while
            StrikeOps is open and visible. There is no push server or background
            incident monitoring.
          </p>
          <button
            className="button secondary"
            onClick={async () => {
              if (!("Notification" in window)) {
                notify(
                  "Notifications are not supported here. On iPhone, install to the Home Screen and use iOS 16.4 or later.",
                );
                return;
              }
              try {
                const result = await Notification.requestPermission();
                settings({ notificationOptIn: result === "granted" });
                notify(
                  result === "granted"
                    ? "Foreground notifications enabled. Delivery is supplementary and not guaranteed."
                    : "Notification permission was not granted.",
                );
              } catch {
                notify(
                  "This browser cannot request notifications in this context.",
                );
              }
            }}
          >
            Request notification permission
          </button>
          <label className="check-row">
            <input
              type="checkbox"
              checked={data.settings.notificationOptIn}
              onChange={(e) => {
                if (!e.target.checked) settings({ notificationOptIn: false });
                else if (
                  "Notification" in window &&
                  Notification.permission === "granted"
                )
                  settings({ notificationOptIn: true });
                else notify("Use the permission button above first.");
              }}
            />
            Supplementary foreground notifications
          </label>
          <div className="button-group">
            <button
              className="button secondary"
              onClick={() =>
                void exportAll(data).catch(() =>
                  notify("Export failed. Local storage could not be read."),
                )
              }
            >
              <Download size={17} />
              Export all personal data
            </button>
            <button
              className="button danger"
              onClick={() => setPanel("delete")}
            >
              <Trash2 size={17} />
              Delete local data
            </button>
          </div>
        </>
      )}
      {panel === "health" && (
        <>
          <p>
            “Current” describes retrieval freshness, not the age or completeness
            of every published observation. Satellite observations can be hours
            old. All thresholds are conservative application policies; see the
            data-source registry.
          </p>
          {providers.map((p) => {
            const saved = feeds
              .filter((f) => f.value.source === p.id)
              .sort(
                (a, b) =>
                  Date.parse(b.value.retrievedAt) -
                  Date.parse(a.value.retrievedAt),
              )[0]?.value;
            const live = health.get(p.id),
              envelope = live?.envelope || saved,
              error =
                live?.error ||
                (!configured.includes(p.id) ? p.limitations : undefined);
            return (
              <div className="card" key={p.id}>
                <SourceStatus
                  source={p.id}
                  envelope={envelope}
                  error={error}
                  state={freshness(
                    p,
                    envelope?.retrievedAt,
                    online,
                    error,
                    now,
                  )}
                  cached={!!saved || !!envelope?.cached || !online}
                />
                <p className="caption">
                  Connection:{" "}
                  {online
                    ? configured.includes(p.id)
                      ? live?.error
                        ? "request failed"
                        : envelope
                          ? "last request succeeded"
                          : "configured · not yet retrieved"
                      : "not configured / shortcut"
                    : "offline"}
                  . Delayed after {p.delayedAfter / 60} min; stale after{" "}
                  {p.staleAfter / 60} min.
                </p>
                <a href={p.docs} target="_blank" rel="noreferrer">
                  Provider documentation
                </a>
              </div>
            );
          })}
        </>
      )}
      {panel === "offline" && (
        <>
          <OfflineManager />
          <button
            className="button danger"
            onClick={async () => {
              try {
                await storage.clearFeeds();
                update((d) => ({ ...d, regions: [] }));
                notify(
                  "Saved external datasets removed. Reload the app to clear any data still held in memory.",
                );
              } catch {
                notify("Saved datasets could not be cleared.");
              }
            }}
          >
            Clear saved external data
          </button>
        </>
      )}
      {panel === "install" && (
        <>
          <Smartphone size={36} />
          <h2>Take StrikeOps with you.</h2>
          <ol className="install-steps">
            <li>Open the deployed HTTPS address in Safari on your iPhone.</li>
            <li>Tap the Share button.</li>
            <li>
              Choose <strong>Add to Home Screen</strong>, then Add.
            </li>
            <li>
              Open StrikeOps from its new icon. Allow the first full load to
              finish before going offline.
            </li>
          </ol>
          <p>
            Personal records belong to this browser installation. They do not
            automatically sync between Safari, another browser or another
            device.
          </p>
          <p className="notice">
            iOS may evict website storage or suspend the app. Export important
            personal records and keep a separate, authorised offline mapping
            tool available.
          </p>
        </>
      )}
      {panel === "about" && (
        <>
          <div className="about-brand">
            <img src="/icons/icon.svg" alt="" />
            <div>
              <h2>StrikeOps</h2>
              <p>Personal field companion · v0.1.0</p>
            </div>
          </div>
          <p className="notice">
            <Shield size={20} />
            <strong>Unofficial. Supplementary. Personal.</strong>
          </p>
          <p>
            StrikeOps is not an official CFA application. It does not replace
            authorised operational systems, incident briefings, instructions or
            official emergency warnings. Use official information and follow
            your chain of command.
          </p>
          <p>
            StrikeOps does not provide tactical advice, escape routes, safety
            zones, fire-spread predictions, road-accessibility assessments or
            deployment positioning. A missing report does not establish safety.
            Satellite detections are not confirmed fires or boundaries.
          </p>
          <h3>Privacy</h3>
          <p>
            No account, advertising or behavioural analytics. Deployment
            records, personal photos, imported files, waypoints, saved locations
            and checklists are stored in IndexedDB on this device. Your browser
            and device security protect this storage; it is not an encrypted
            operational records system. Do not store restricted information.
          </p>
          <p>
            Public API queries and map tiles go to their named providers only
            after data-service consent. Weather coordinates are rounded to
            0.01°. GPS fixes stay in memory unless you explicitly save a
            waypoint. Exported files may contain personal information; choose
            where you store them.
          </p>
          <h3>Attribution</h3>
          <p>
            Map rendering: MapLibre GL JS. Street map: © OpenStreetMap
            contributors, ODbL. Weather data: Open-Meteo, CC BY 4.0; geocoding:
            GeoNames via Open-Meteo, CC BY 4.0. Satellite detections: Geoscience
            Australia DEA Hotspots, CC BY 4.0; optional NASA FIRMS / EOSDIS.
            Incident data when enabled: CFA / Emergency Management Victoria,
            subject to their terms.
          </p>
          <p>
            Interface code: MIT licence. Provider data and external documents
            retain their own licences. No official CFA branding or restricted
            documentation is bundled.
          </p>
        </>
      )}
      {panel === "delete" && (
        <>
          <p>
            This removes all local personal records, photographs, documents,
            settings and cached datasets from this browser, including the
            offline app cache. Export anything you need first.
          </p>
          <label>
            Type DELETE to confirm
            <input
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
              autoComplete="off"
            />
          </label>
          <button
            className="button danger"
            disabled={deleteText !== "DELETE"}
            onClick={async () => {
              try {
                await storage.clear();
                const keys = await caches.keys();
                await Promise.all(
                  keys
                    .filter((k) => k.startsWith("strikeops-"))
                    .map((k) => caches.delete(k)),
                );
                const regs = await navigator.serviceWorker?.getRegistrations();
                await Promise.all((regs || []).map((r) => r.unregister()));
                update(() => structuredClone(defaults));
                location.reload();
              } catch {
                notify(
                  "Deletion did not finish. You can also clear website data in your browser settings.",
                );
              }
            }}
          >
            Delete everything on this device
          </button>
        </>
      )}
    </Sheet>
  );
}
