// A schedule item's time is stored as "YYYY-MM-DDTHH:mm" (ScheduleItem.startTime / endTime). Most
// parties are one day, so the builder asks only for the time and takes the day from the item (or
// the event's date): hosts never type a date for "Dinner, 7 PM". These helpers do that split.

/** "2026-12-19" from "2026-12-19T19:00" (or a bare date); "" when there's none. */
export const dayOf = (iso: string | undefined) => (/^\d{4}-\d{2}-\d{2}/.test(iso ?? "") ? (iso as string).slice(0, 10) : "");

/** "19:00" from "2026-12-19T19:00"; "" when there's no time. */
export const clockOf = (iso: string | undefined) => {
  const m = /T(\d{2}:\d{2})/.exec(iso ?? "");
  return m ? m[1] : "";
};

/** The stored value for a time on a day. No time, or no day to put it on → "". */
export const atClock = (day: string, clock: string) => (day && clock ? `${day}T${clock}` : "");

/** The day a schedule item's time goes on: its own, else the event's. */
export const itemDay = (startTime: string | undefined, eventDate: string | undefined) => dayOf(startTime) || dayOf(eventDate);

/** "7:00 PM" from "19:00". */
export function clockWords(clock: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(clock);
  if (!m) return "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

/** "7:00 PM", or "7:00 – 9:00 PM" with an end ("11:00 AM – 1:00 PM" across noon). */
export function timeRange(startTime: string | undefined, endTime?: string): string {
  const a = clockWords(clockOf(startTime));
  if (!a) return "";
  const b = clockWords(clockOf(endTime));
  if (!b || b === a) return a;
  const [at, ap] = a.split(" ");
  const [, bp] = b.split(" ");
  return ap === bp ? `${at} – ${b}` : `${a} – ${b}`;
}

/** The event's date moved from `from` to `to`: schedule times that were on the old day move with it. */
export function moveScheduleDay<T extends { startTime: string; endTime?: string }>(items: T[], from: string, to: string): T[] {
  if (!from || !to || from === to) return items;
  const shift = (iso: string | undefined) => (iso && dayOf(iso) === from ? to + iso.slice(10) : iso);
  return items.map((it) => (dayOf(it.startTime) === from || dayOf(it.endTime) === from ? { ...it, startTime: shift(it.startTime) ?? "", endTime: shift(it.endTime) } : it));
}
