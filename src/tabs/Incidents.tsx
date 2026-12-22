import { useMemo, useState } from "react";
import { ExternalLink, Flame, RefreshCw, Search, Star } from "lucide-react";
import type { Incident } from "../../shared/types";
import { useApp } from "../lib/context";
import { distance } from "../lib/geo";
import { age } from "../lib/format";
import { useFeed } from "../lib/feed";
import { SourceStatus } from "../components/Status";
import { IncidentDetail } from "../components/IncidentDetail";
export type IncidentFeed = ReturnType<typeof useFeed<Incident[]>>;
export default function Incidents({ feed }: { feed: IncidentFeed }) {
  const { data, gps, locate } = useApp();
  const [query, setQuery] = useState(""),
    [type, setType] = useState(""),
    [agency, setAgency] = useState(""),
    [status, setStatus] = useState(""),
    [sort, setSort] = useState("updated"),
    [watched, setWatched] = useState(false),
    [within, setWithin] = useState(0),
    [hours, setHours] = useState(0),
    [selected, setSelected] = useState<Incident>();
  const all = feed.envelope?.data || [];
  const items = useMemo(
    () =>
      all
        .filter(
          (i) =>
            `${i.name} ${i.location} ${i.type}`
              .toLowerCase()
              .includes(query.toLowerCase()) &&
            (!type || i.type === type) &&
            (!agency || i.agency === agency) &&
            (!status || i.status === status) &&
            (!watched || data.watchlist.includes(i.id)) &&
            (!hours ||
              (!!i.updatedAt &&
                Date.now() - Date.parse(i.updatedAt) < hours * 3600000)) &&
            (!within ||
              (!!gps &&
                i.lat !== undefined &&
                i.lon !== undefined &&
                distance(gps, { lat: i.lat, lon: i.lon }) <= within)),
        )
        .sort((a, b) =>
          sort === "distance" && gps
            ? (a.lat !== undefined && a.lon !== undefined
                ? distance(gps, { lat: a.lat, lon: a.lon })
                : Infinity) -
              (b.lat !== undefined && b.lon !== undefined
                ? distance(gps, { lat: b.lat, lon: b.lon })
                : Infinity)
            : Date.parse(b.updatedAt || "1970-01-01") -
              Date.parse(a.updatedAt || "1970-01-01"),
        ),
    [
      all,
      query,
      type,
      agency,
      status,
      sort,
      watched,
      within,
      hours,
      data.watchlist,
      gps,
    ],
  );
  return (
    <section className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Victoria · Published reports</div>
          <h1>Incidents</h1>
          <p>Official classifications. Clearly attributed.</p>
        </div>
        <button
          className="icon-button bordered"
          aria-label="Refresh incidents"
          disabled={feed.loading}
          onClick={feed.refresh}
        >
          <RefreshCw size={20} className={feed.loading ? "spin" : ""} />
        </button>
      </div>
      <SourceStatus source="incidents" {...feed} />
      <div className="filter-panel">
        <label className="search-field">
          <Search size={18} />
          <input
            aria-label="Search incidents"
            placeholder="Search location, name or type"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="filter-grid">
          <label>
            Type
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">All types</option>
              {[...new Set(all.map((i) => i.type))].sort().map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Agency
            <select value={agency} onChange={(e) => setAgency(e.target.value)}>
              <option value="">All agencies</option>
              {[...new Set(all.map((i) => i.agency))].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Reported status
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {[...new Set(all.map((i) => i.status))].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Updated within
            <select value={hours} onChange={(e) => setHours(+e.target.value)}>
              <option value={0}>Any time</option>
              <option value={1}>1 hour</option>
              <option value={6}>6 hours</option>
              <option value={24}>24 hours</option>
            </select>
          </label>
          <label>
            Distance
            <select
              disabled={!gps}
              value={within}
              onChange={(e) => setWithin(+e.target.value)}
            >
              <option value={0}>Any distance</option>
              <option value={25}>25 km</option>
              <option value={100}>100 km</option>
              <option value={250}>250 km</option>
            </select>
          </label>
          <label>
            Sort by
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="updated">Last updated</option>
              <option value="distance" disabled={!gps}>
                Distance
              </option>
            </select>
          </label>
        </div>
        <div className="row wrap between">
          <button
            className={`button small ${watched ? "" : "secondary"}`}
            onClick={() => setWatched(!watched)}
          >
            <Star size={16} />
            Watchlist ({data.watchlist.length})
          </button>
          {!gps && (
            <button className="text-button" onClick={locate}>
              Enable location for distances
            </button>
          )}
          <small>Warning levels are not supplied by this feed.</small>
        </div>
      </div>
      <div className="section-label">
        {feed.envelope
          ? `${items.length} published reports${feed.cached ? " · saved information" : ""}`
          : "Incident information unavailable"}
      </div>
      {!feed.envelope ? (
        <div className="empty-state">
          <Flame size={30} />
          <h2>
            {feed.loading
              ? "Retrieving published incidents…"
              : "Check the official source"}
          </h2>
          <p>
            No incident dataset is available here. This does not indicate an
            absence of incidents.
          </p>
          <a
            className="button"
            href="https://www.emergency.vic.gov.au/"
            target="_blank"
            rel="noreferrer"
          >
            Open VicEmergency <ExternalLink size={16} />
          </a>
        </div>
      ) : !items.length ? (
        <div className="empty-state">
          <h2>No matching published reports</h2>
          <p>
            {all.length
              ? "Try changing your filters."
              : "The provider returned an empty dataset successfully. This does not mean the area is safe or clear of fire."}
          </p>
        </div>
      ) : (
        <div className="incident-list">
          {items.map((i) => (
            <button
              key={i.id}
              className="incident-card"
              onClick={() => setSelected(i)}
            >
              <span className="incident-icon">
                <Flame size={20} />
              </span>
              <span className="grow">
                <span className="row between">
                  <strong>{i.name || i.location}</strong>
                  {data.watchlist.includes(i.id) && <Star size={15} />}
                </span>
                <span className="muted">
                  {i.location} · {i.type}
                </span>
                <span className="reported-status">{i.status}</span>
                <small>
                  {i.agency} · updated {age(i.updatedAt)}
                </small>
              </span>
            </button>
          ))}
        </div>
      )}
      {selected && (
        <IncidentDetail
          incident={selected}
          onClose={() => setSelected(undefined)}
        />
      )}
    </section>
  );
}
