import { ExternalLink, MapPin, Star } from "lucide-react";
import type { Incident } from "../../shared/types";
import { Sheet } from "./Sheet";
import { useApp } from "../lib/context";
import { coordinate, distance } from "../lib/geo";
import { date } from "../lib/format";
export function IncidentDetail({
  incident: i,
  onClose,
}: {
  incident: Incident;
  onClose: () => void;
}) {
  const { data, update, gps } = useApp();
  const saved = data.watchlist.includes(i.id);
  return (
    <Sheet title={i.name || i.location} onClose={onClose}>
      <div className="eyebrow">Published incident · {i.agency}</div>
      <p className="incident-status">{i.status}</p>
      <dl className="detail-grid">
        <dt>Type</dt>
        <dd>{i.type}</dd>
        <dt>Warning level</dt>
        <dd>{i.warning || "Not supplied by this feed"}</dd>
        <dt>Location</dt>
        <dd>{i.location}</dd>
        <dt>Published size</dt>
        <dd>{i.size || "Not published"}</dd>
        <dt>Agency</dt>
        <dd>{i.agency}</dd>
        <dt>Source updated</dt>
        <dd>{date(i.updatedAt)}</dd>
        {i.lat !== undefined && i.lon !== undefined && (
          <>
            <dt>WGS84 coordinates</dt>
            <dd>{coordinate(i.lat, i.lon, data.settings.coordFormat)}</dd>
            {gps && (
              <>
                <dt>Straight-line distance</dt>
                <dd>
                  {distance(gps, { lat: i.lat, lon: i.lon }).toFixed(1)} km
                </dd>
              </>
            )}
          </>
        )}
      </dl>
      <div className="button-group">
        <button
          className="button secondary"
          onClick={() =>
            update((d) => ({
              ...d,
              watchlist: saved
                ? d.watchlist.filter((x) => x !== i.id)
                : [...d.watchlist, i.id],
            }))
          }
        >
          <Star size={18} fill={saved ? "currentColor" : "none"} />
          {saved ? "Remove from watchlist" : "Watch incident"}
        </button>
        <a className="button" href={i.url} target="_blank" rel="noreferrer">
          <ExternalLink size={17} />
          Official incident information
        </a>
      </div>
      <p className="notice">
        <MapPin size={17} />
        Distance is a straight line. No access, route or safety assessment is
        provided.
      </p>
    </Sheet>
  );
}
