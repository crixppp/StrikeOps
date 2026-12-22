import { useEffect, useState } from "react";
import { Download, HardDrive, Trash2 } from "lucide-react";
import { useApp } from "../lib/context";
import { storage } from "../lib/storage";
import { fetchEnvelope } from "../lib/feed";
import { date } from "../lib/format";
import type { Envelope } from "../../shared/types";
export function OfflineManager() {
  const { data, update, notify, online } = useApp();
  const [usage, setUsage] = useState<StorageEstimate>(),
    [bbox, setBBox] = useState("144,-38,146,-36"),
    [busy, setBusy] = useState(false),
    [incidents, setIncidents] = useState(true),
    [weather, setWeather] = useState(true),
    [hotspots, setHotspots] = useState(false),
    [estimate, setEstimate] = useState<number>(),
    [message, setMessage] = useState(""),
    [keep, setKeep] = useState(false);
  const stats = () =>
    navigator.storage
      ?.estimate?.()
      .then(setUsage)
      .catch(() => {});
  useEffect(() => {
    void stats();
    navigator.storage
      ?.persisted?.()
      .then(setKeep)
      .catch(() => {});
  }, [data.regions]);
  const regionBox = () => {
    const b = bbox.split(",").map(Number);
    if (
      b.length !== 4 ||
      b.some((n) => !Number.isFinite(n)) ||
      b[0] < 140 ||
      b[2] > 150.5 ||
      b[1] < -40 ||
      b[3] > -33 ||
      b[0] >= b[2] ||
      b[1] >= b[3] ||
      (b[2] - b[0]) * (b[3] - b[1]) > 35
    )
      throw new Error(
        "Enter a smaller valid Victorian bbox: west,south,east,north.",
      );
    return b;
  };
  const selected = () => {
    const b = regionBox();
    const paths: { path: string; source: "incidents" | "weather" | "dea" }[] =
      [];
    if (incidents) paths.push({ path: "incidents", source: "incidents" });
    if (weather)
      paths.push({
        path: `weather?lat=${((b[1] + b[3]) / 2).toFixed(2)}&lon=${((b[0] + b[2]) / 2).toFixed(2)}&model=best_match`,
        source: "weather",
      });
    if (hotspots)
      paths.push({
        path: `hotspots?bbox=${b.join(",")}&source=dea&sensor=VIIRS_NOAA20_NRT`,
        source: "dea",
      });
    return paths;
  };
  const download = async () => {
    setBusy(true);
    setMessage("");
    const keys: string[] = [];
    try {
      if (!online || !data.settings.networkConsent)
        throw new Error(
          "A connection and data-service consent are required to download.",
        );
      const id = crypto.randomUUID(),
        paths = selected();
      if (!paths.length) throw new Error("Choose at least one data layer.");
      let bytes = 0;
      const failures: string[] = [];
      for (const p of paths) {
        try {
          const value = await fetchEnvelope(p.path, p.source);
          const key = `region:${id}:${p.path}`;
          await storage.saveFeed(key, value);
          keys.push(key);
          bytes += new Blob([JSON.stringify(value)]).size;
        } catch (e) {
          failures.push(`${p.source}: ${(e as Error).message}`);
        }
      }
      if (!keys.length) throw new Error(failures.join(" "));
      update((d) => ({
        ...d,
        regions: [
          ...d.regions,
          {
            id,
            name: `Region ${d.regions.length + 1}`,
            at: new Date().toISOString(),
            bbox: regionBox(),
            keys,
            bytes,
          },
        ],
      }));
      setMessage(
        failures.length
          ? `Saved ${keys.length} datasets. Not saved: ${failures.join(" ")}`
          : "Data snapshots saved. Use “Open saved datasets” below to inspect them offline.",
      );
      void stats();
    } catch (e) {
      await Promise.all(keys.map((key) => storage.deleteFeed(key)));
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const [view, setView] =
    useState<{ key: string; value: Envelope<unknown> }[]>();
  return (
    <div className="offline-manager">
      <div className="notice">
        <HardDrive size={18} />
        <div>
          <strong>Offline data snapshots</strong>
          <p>
            The app shell, personal records and previously retrieved data are
            saved locally. Street tiles cannot be downloaded under the OSM tile
            policy. Topographic / satellite offline map packages are not
            supported. Use a separately licensed mapping app.
          </p>
        </div>
      </div>
      <p>
        Device usage:{" "}
        {usage
          ? `${((usage.usage || 0) / 1048576).toFixed(1)} MB / ${((usage.quota || 0) / 1048576).toFixed(0)} MB available quota`
          : "Storage estimate unavailable"}
      </p>
      <p className="caption">
        iOS may evict stored data. Persistent storage:{" "}
        {keep ? "granted (still keep backups)" : "not guaranteed"}.
      </p>
      <button
        className="button secondary"
        onClick={async () => {
          const persisted = await navigator.storage?.persist?.();
          setKeep(!!persisted);
          notify(
            persisted
              ? "Persistent storage granted; keep independent backups."
              : "The browser did not grant persistent storage. Export important records.",
          );
        }}
      >
        Request persistent storage
      </button>
      <label>
        Geographic area · west,south,east,north
        <input
          value={bbox}
          onChange={(e) => {
            setBBox(e.target.value);
            setEstimate(undefined);
          }}
        />
      </label>
      <button
        className="text-button"
        onClick={() => {
          const { lon, lat } = data.mapView;
          setBBox(
            `${Math.max(140, lon - 0.5).toFixed(2)},${Math.max(-40, lat - 0.5).toFixed(2)},${Math.min(150.5, lon + 0.5).toFixed(2)},${Math.min(-33, lat + 0.5).toFixed(2)}`,
          );
        }}
      >
        Use 1° area around map centre
      </button>
      <label className="check-row">
        <input
          type="checkbox"
          checked={incidents}
          onChange={(e) => {
            setIncidents(e.target.checked);
            setEstimate(undefined);
          }}
        />
        Incidents · statewide feed if enabled
      </label>
      <label className="check-row">
        <input
          type="checkbox"
          checked={weather}
          onChange={(e) => {
            setWeather(e.target.checked);
            setEstimate(undefined);
          }}
        />
        Forecast · region centre
      </label>
      <label className="check-row">
        <input
          type="checkbox"
          checked={hotspots}
          onChange={(e) => {
            setHotspots(e.target.checked);
            setEstimate(undefined);
          }}
        />
        DEA detections · region
      </label>
      <div className="button-group">
        <button
          className="button secondary"
          onClick={async () => {
            try {
              const p = selected();
              let size = 0;
              for (const x of p) {
                const value = await storage.feed(x.path);
                size += value
                  ? new Blob([JSON.stringify(value)]).size
                  : x.source === "dea"
                    ? 1500000
                    : x.source === "weather"
                      ? 20000
                      : 100000;
              }
              setEstimate(size);
            } catch (e) {
              notify((e as Error).message);
            }
          }}
        >
          Estimate size
        </button>
        <button className="button" disabled={busy} onClick={download}>
          <Download size={17} />
          {busy ? "Downloading…" : "Save data snapshot"}
        </button>
      </div>
      {estimate !== undefined && (
        <p>
          Estimated {(estimate / 1024).toFixed(0)} KB. Approximate; satellite
          counts vary.
        </p>
      )}
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      {data.regions.map((r) => (
        <div className="saved-region" key={r.id}>
          <strong>{r.name}</strong>
          <small>
            {date(r.at)} · {(r.bytes / 1024).toFixed(0)} KB
            <br />
            {r.bbox.join(", ")}
          </small>
          <div className="row">
            <button
              className="text-button"
              onClick={async () => {
                try {
                  const records = await Promise.all(
                    r.keys.map(async (key) => ({
                      key,
                      value: (await storage.feed(key))!,
                    })),
                  );
                  setView(records.filter((r) => !!r.value));
                } catch {
                  notify("Snapshot could not be read.");
                }
              }}
            >
              Open saved datasets
            </button>
            <button
              className="icon-button"
              aria-label={`Delete ${r.name}`}
              onClick={async () => {
                await Promise.all(r.keys.map((k) => storage.deleteFeed(k)));
                update((d) => ({
                  ...d,
                  regions: d.regions.filter((x) => x.id !== r.id),
                }));
              }}
            >
              <Trash2 size={17} />
            </button>
          </div>
        </div>
      ))}
      {view && (
        <div className="card">
          <h3>Saved data · raw provider records</h3>
          <p>
            These are historical snapshots, not current conditions. Source and
            retrieval timestamps are retained.
          </p>
          {view.map((v) => (
            <details key={v.key}>
              <summary>
                {v.value.source} · retrieved {date(v.value.retrievedAt)}
              </summary>
              <pre className="json-view">
                {JSON.stringify(v.value, null, 2)}
              </pre>
            </details>
          ))}
          <button className="text-button" onClick={() => setView(undefined)}>
            Close saved datasets
          </button>
        </div>
      )}
    </div>
  );
}
