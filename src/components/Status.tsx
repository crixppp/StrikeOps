import type { Envelope, Freshness, SourceId } from "../../shared/types";
import { provider } from "../../shared/providers";
import { age, date } from "../lib/format";
export function Badge({
  state,
  cached,
}: {
  state: Freshness;
  cached?: boolean;
}) {
  return (
    <span className={`status-badge ${state}`}>
      <i />
      {state}
      {cached ? " · saved" : ""}
    </span>
  );
}
export function SourceStatus({
  source,
  envelope,
  state,
  cached,
  error,
  compact = false,
}: {
  source: SourceId;
  envelope?: Envelope<unknown>;
  state: Freshness;
  cached?: boolean;
  error?: string;
  compact?: boolean;
}) {
  const p = provider(source);
  return (
    <div className={`source-status ${compact ? "compact" : ""}`}>
      <div className="row between">
        <a href={p.url} target="_blank" rel="noreferrer">
          {p.name}
        </a>
        <Badge state={state} cached={cached} />
      </div>
      {!compact && (
        <>
          <p>
            Retrieved {envelope ? age(envelope.retrievedAt) : "never"}
            {envelope ? ` · ${date(envelope.retrievedAt)}` : ""}.{" "}
            {envelope?.publishedAt && (
              <>Latest source timestamp {date(envelope.publishedAt)}.</>
            )}
          </p>
          {error && <p className="warning-text">{error}</p>}
          <p className="muted">{p.limitations}</p>
          <small>
            Refresh target: {p.interval / 60} min · {p.attribution}
          </small>
        </>
      )}
    </div>
  );
}
