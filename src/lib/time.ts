// Parse a Melbourne wall-clock form value without relying on the device timezone.
export function melbourneTime(input: string): string {
  const match = input.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!match) throw new Error("Enter a valid date and time.");
  const target = Date.UTC(
    +match[1],
    +match[2] - 1,
    +match[3],
    +match[4],
    +match[5],
  );
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Australia/Melbourne",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const wall = (time: number) => {
    const p = Object.fromEntries(
      formatter.formatToParts(time).map((v) => [v.type, v.value]),
    );
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
  };
  // Choose the earlier occurrence if a DST fall-back time occurs twice.
  for (const offset of [11, 10]) {
    const utc = target - offset * 3600000;
    if (wall(utc) === input) return new Date(utc).toISOString();
  }
  throw new Error(
    "That Melbourne time does not exist (daylight-saving change). Choose another time.",
  );
}
export function melbourneInput(iso: string): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Australia/Melbourne",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(iso))
      .map((v) => [v.type, v.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
