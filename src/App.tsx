import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Activity,
  ChevronRight,
  CloudSun,
  Flame,
  Map as MapIcon,
  NotebookPen,
  Radio,
  Settings as SettingsIcon,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { useApp } from "./lib/context";
import { useFeed } from "./lib/feed";
import type { Incident, Location } from "../shared/types";
import { Settings } from "./components/Settings";
import { Sheet } from "./components/Sheet";
const MapView = lazy(() => import("./tabs/Map"));
const Weather = lazy(() => import("./tabs/Weather"));
const Incidents = lazy(() => import("./tabs/Incidents"));
const Deployment = lazy(() => import("./tabs/Deployment"));
const Resources = lazy(() => import("./tabs/Resources"));
const nav = [
  { id: "map", label: "Map", icon: MapIcon },
  { id: "weather", label: "Weather", icon: CloudSun },
  { id: "incidents", label: "Incidents", icon: Flame },
  { id: "deployment", label: "Deployment", icon: NotebookPen },
  { id: "resources", label: "Resources", icon: Radio },
];
export default function App() {
  const { data, ready, settings, online, visible, now, notify, storageError } =
    useApp();
  const [tab, setTab] = useState("map"),
    [settingsOpen, setSettingsOpen] = useState(false),
    [consent, setConsent] = useState(true),
    [acknowledge, setAcknowledge] = useState(false),
    [updateReady, setUpdateReady] = useState(false);
  const [chosen, setChosen] = useState<Location>();
  const loaded = useRef(false);
  useEffect(() => {
    if (ready && !loaded.current) {
      setTab(data.settings.landing);
      loaded.current = true;
    }
  }, [ready, data.settings.landing]);
  const feed = useFeed<Incident[]>(
    "incidents",
    "incidents",
    ready && data.settings.accepted,
  );
  const prior = useRef(new Map<string, string>()),
    reminderAt = useRef(Date.now());
  useEffect(() => {
    if (!data.settings.accepted || !visible) return;
    if (
      data.settings.reminderEnabled &&
      now - reminderAt.current >= data.settings.reminderMinutes * 60000
    ) {
      reminderAt.current = now;
      notify(data.settings.reminderText || "Personal reminder");
    }
    if (!data.settings.reminderEnabled) reminderAt.current = now;
  }, [
    now,
    data.settings.reminderEnabled,
    data.settings.reminderMinutes,
    data.settings.reminderText,
    data.settings.accepted,
    visible,
  ]);
  useEffect(() => {
    if (!feed.envelope) return;
    const changed: Incident[] = [];
    for (const i of feed.envelope.data) {
      const key = `${i.status}|${i.updatedAt}|${i.warning}`;
      if (
        prior.current.has(i.id) &&
        prior.current.get(i.id) !== key &&
        data.watchlist.includes(i.id)
      )
        changed.push(i);
      prior.current.set(i.id, key);
    }
    if (changed.length && visible && data.settings.notificationOptIn) {
      notify(
        `Published update from CFA / VicEmergency: ${changed.map((i) => i.name).join(", ")}. Open the official source.`,
      );
      if ("Notification" in window && Notification.permission === "granted") {
        try {
          new Notification("CFA / VicEmergency published update", {
            body: `${changed[0].name}: ${changed[0].status}. Supplementary notice; check the official source.`,
          });
        } catch {
          /* In-app notification remains visible. */
        }
      }
    }
  }, [feed.envelope, data.watchlist, visible, data.settings.notificationOptIn]);
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        if (reg.waiting) setUpdateReady(true);
        reg.addEventListener("updatefound", () => {
          reg.installing?.addEventListener("statechange", () => {
            if (
              reg.installing?.state === "installed" &&
              navigator.serviceWorker.controller
            )
              setUpdateReady(true);
          });
        });
      })
      .catch(() =>
        notify(
          "Offline app installation failed. Keep a connection until the app has loaded successfully.",
        ),
      );
  }, []);
  if (!ready)
    return (
      <div className="loading-screen">
        <img src="/icons/icon.svg" alt="" />
        <strong>StrikeOps</strong>
        <p>Opening your field companion…</p>
      </div>
    );
  return (
    <div
      className="app"
      onClickCapture={(e) => {
        (e.target as Element).closest("button")?.focus({ preventScroll: true });
      }}
    >
      <header className="app-header">
        <a
          className="brand"
          href="#map"
          onClick={(e) => {
            e.preventDefault();
            setTab("map");
          }}
        >
          <img src="/icons/icon.svg" alt="" />
          <span>
            Strike<span>Ops</span>
            <small>FIELD COMPANION</small>
          </span>
        </a>
        <div className="header-centre">
          <span className="header-divider" />
          <span>VICTORIA, AUSTRALIA</span>
          <span className="header-time">
            {new Intl.DateTimeFormat("en-AU", {
              timeZone: "Australia/Melbourne",
              hour: "2-digit",
              minute: "2-digit",
              hourCycle: "h23",
              timeZoneName: "short",
            }).format(now)}
          </span>
        </div>
        <div className="header-actions">
          <span className="unofficial-badge">
            <ShieldCheck size={14} />
            Unofficial tool
          </span>
          <button
            className="icon-button"
            aria-label="Open settings"
            onClick={() => setSettingsOpen(true)}
          >
            <SettingsIcon size={22} />
          </button>
        </div>
      </header>
      {!online && (
        <div className="offline-banner" role="status">
          <WifiOff size={17} />
          <span>
            Offline · showing saved information. Check retrieval times.
          </span>
        </div>
      )}
      {storageError && (
        <div className="storage-banner" role="alert">
          {storageError}
        </div>
      )}
      {!data.settings.networkConsent && data.settings.accepted && (
        <div className="offline-banner">
          Online data services are disabled. Change this in Settings to retrieve
          public data.
        </div>
      )}
      {updateReady && (
        <div className="update-banner">
          <span>
            A new version is ready. Close all StrikeOps windows, then reopen to
            update.
          </span>
          <button className="text-button" onClick={() => setUpdateReady(false)}>
            Dismiss
          </button>
        </div>
      )}
      <main className="app-main">
        <Suspense
          fallback={<div className="loading-screen">Loading {tab}…</div>}
        >
          <div className={`map-container ${tab !== "map" ? "tab-hidden" : ""}`}>
            <MapView
              feed={feed}
              active={tab === "map"}
              onWeather={(loc) => {
                setChosen(loc);
                setTab("weather");
              }}
            />
          </div>
          {tab === "weather" && <Weather chosen={chosen} />}
          {tab === "incidents" && <Incidents feed={feed} />}
          {tab === "deployment" && <Deployment />}
          {tab === "resources" && <Resources />}
        </Suspense>
      </main>
      <nav className="bottom-nav" aria-label="Main navigation">
        {nav.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            aria-current={tab === id ? "page" : undefined}
            className={tab === id ? "selected" : ""}
            onClick={() => {
              if (id === "weather") setChosen(undefined);
              setTab(id);
            }}
          >
            <span className="nav-icon">
              <Icon size={21} strokeWidth={tab === id ? 2.3 : 1.7} />
              {id === "incidents" && data.watchlist.length > 0 && <i />}
            </span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
      {settingsOpen && <Settings onClose={() => setSettingsOpen(false)} />}
      {!data.settings.accepted && (
        <Sheet title="Welcome to StrikeOps" onClose={() => {}}>
          <div className="onboarding-brand">
            <img src="/icons/icon.svg" alt="StrikeOps icon" />
            <span className="eyebrow">Your personal field companion</span>
            <h1>
              Better prepared.
              <br />
              Better informed.
            </h1>
          </div>
          <p>
            Maps, weather and personal deployment tools, together in one place.
          </p>
          <div className="notice">
            <ShieldCheck size={22} />
            <div>
              <strong>Unofficial and supplementary</strong>
              <p>
                This is not an official CFA app. Always follow authorised
                systems, official warnings, incident briefings and instructions.
                Missing or old data cannot establish safety.
              </p>
            </div>
          </div>
          <label className="check-row">
            <input
              type="checkbox"
              checked={acknowledge}
              onChange={(e) => setAcknowledge(e.target.checked)}
            />
            <span>
              I understand StrikeOps is a supplementary personal tool.
            </span>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>Use public data services and online maps</span>
          </label>
          <p className="caption">
            Cloudflare handles public API queries. Viewed map areas go to OSM /
            satellite providers. Weather coordinates and place searches go to
            Open-Meteo. Personal records and documents stay on this device. GPS
            needs a separate permission; using GPS for weather needs separate
            consent.
          </p>
          <button
            className="button full"
            disabled={!acknowledge}
            onClick={() =>
              settings({ accepted: true, networkConsent: consent })
            }
          >
            Open StrikeOps <ChevronRight size={18} />
          </button>
          <p className="caption">
            No account needed · No advertising · Local personal storage
          </p>
        </Sheet>
      )}
    </div>
  );
}
