import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { PersonalData, Settings } from "../../shared/types";
import { defaults } from "./defaults";
import { storage } from "./storage";
interface AppContext {
  data: PersonalData;
  update: (f: (data: PersonalData) => PersonalData) => Promise<boolean>;
  settings: (s: Partial<Settings>) => void;
  online: boolean;
  visible: boolean;
  now: number;
  notify: (s: string) => void;
  gps?: { lat: number; lon: number; accuracy: number };
  locate: () => Promise<
    { lat: number; lon: number; accuracy: number } | undefined
  >;
  storageError: string;
  ready: boolean;
}
const Context = createContext<AppContext>(null!);
export const useApp = () => useContext(Context);
export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PersonalData>(structuredClone(defaults)),
    [ready, setReady] = useState(false),
    [storageError, setStorageError] = useState("");
  const [online, setOnline] = useState(navigator.onLine),
    [visible, setVisible] = useState(!document.hidden),
    [now, setNow] = useState(Date.now()),
    [toast, setToast] = useState(""),
    [gps, setGPS] = useState<AppContext["gps"]>();
  const writeQueue = useRef(Promise.resolve());
  const latestData = useRef(data);
  useEffect(() => {
    let cancelled = false;
    storage
      .personal()
      .then((saved) => {
        if (!cancelled && saved) {
          if (
            !saved.settings ||
            !Array.isArray(saved.deployments) ||
            !Array.isArray(saved.waypoints)
          )
            throw new Error("Invalid local records");
          const restored = {
            ...structuredClone(defaults),
            ...saved,
            settings: { ...defaults.settings, ...saved.settings },
          };
          latestData.current = restored;
          setData(restored);
        }
      })
      .catch(() =>
        setStorageError(
          "Local storage could not be read. Avoid entering important records until storage is available.",
        ),
      )
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    const on = () => setOnline(navigator.onLine),
      vis = () => setVisible(!document.hidden);
    addEventListener("online", on);
    addEventListener("offline", on);
    document.addEventListener("visibilitychange", vis);
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => {
      removeEventListener("online", on);
      removeEventListener("offline", on);
      document.removeEventListener("visibilitychange", vis);
      clearInterval(timer);
    };
  }, []);
  // Personal mutations become visible after the IndexedDB transaction commits.
  // This prevents an immediate reload after adding a note from losing that note.
  const persist = (
    f: (d: PersonalData) => PersonalData,
    optimistic = false,
  ): Promise<boolean> => {
    const nextData = f(latestData.current);
    latestData.current = nextData;
    if (optimistic) setData(nextData);
    let resolveResult: (saved: boolean) => void;
    const result = new Promise<boolean>((resolve) => {
      resolveResult = resolve;
    });
    writeQueue.current = writeQueue.current
      .catch(() => {})
      .then(async () => {
        try {
          await storage.save(nextData);
          if (!optimistic && latestData.current === nextData) setData(nextData);
          setStorageError("");
          resolveResult(true);
        } catch {
          setData(latestData.current);
          setStorageError(
            "Changes could not be saved. Device storage may be full or unavailable. Export your records now.",
          );
          resolveResult(false);
        }
      });
    return result;
  };

  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme =
        data.settings.theme === "system"
          ? media.matches
            ? "dark"
            : "light"
          : data.settings.theme;
      document.documentElement.dataset.contrast = String(
        data.settings.contrast,
      );
      document.documentElement.dataset.mode = data.settings.mode;
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [data.settings.theme, data.settings.contrast, data.settings.mode]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(t);
  }, [toast]);
  const settings = (s: Partial<Settings>) => {
    void persist((d) => ({ ...d, settings: { ...d.settings, ...s } }), true);
  };
  const locate = async () => {
    if (!navigator.geolocation) {
      setToast("Geolocation is not supported on this device.");
      return;
    }
    return new Promise<
      { lat: number; lon: number; accuracy: number } | undefined
    >((resolve) =>
      navigator.geolocation.getCurrentPosition(
        (p) => {
          const fix = {
            lat: p.coords.latitude,
            lon: p.coords.longitude,
            accuracy: p.coords.accuracy,
          };
          setGPS(fix);
          resolve(fix);
        },
        (e) => {
          setToast(
            e.code === 1
              ? "Location permission denied. You can still search or choose a point on the map."
              : "Location could not be obtained. Please try outdoors.",
          );
          resolve(undefined);
        },
        {
          enableHighAccuracy: data.settings.gpsHighAccuracy,
          maximumAge: 60000,
          timeout: 15000,
        },
      ),
    );
  };
  return (
    <Context.Provider
      value={{
        data,
        update: persist,
        settings,
        online,
        visible,
        now,
        notify: setToast,
        gps,
        locate,
        storageError,
        ready,
      }}
    >
      {children}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </Context.Provider>
  );
}
