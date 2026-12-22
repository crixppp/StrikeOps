export function date(value?: string | number, timeOnly = false) {
  if (value === undefined || !Number.isFinite(new Date(value).getTime()))
    return "Not published";
  return new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Melbourne",
    ...(timeOnly ? {} : { day: "2-digit", month: "short" }),
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}
export function age(value?: string) {
  if (!value) return "Unknown";
  const m = Math.max(0, Math.floor((Date.now() - Date.parse(value)) / 60000));
  if (!Number.isFinite(m)) return "Unknown";
  return m < 1
    ? "just now"
    : m < 60
      ? `${m} min ago`
      : m < 1440
        ? `${Math.floor(m / 60)} h ${m % 60} min ago`
        : `${Math.floor(m / 1440)} d ago`;
}
export const duration = (ms: number) => {
  const m = Math.max(0, Math.floor(ms / 60000));
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
};
