import type { EventContent } from "../../content/types";
import { parseEventDate } from "../../content/parseEventDate";
import { customValue } from "../../content/custom";

// Castle's wording: her first name as the focal point, her initial on the seal, and the date
// set out the way a palace invitation would ("Saturday", "14", "August 2027").

const valid = (iso: string) => {
  if (!iso) return null;
  const d = parseEventDate(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Her name as printed: the host's own wording, or the first name(s) of the celebrant(s). */
export function princessName(content: EventContent): string {
  const own = customValue(content, "name");
  if (own) return own;
  const f = content.hosts.map((h) => h.name.trim().split(/\s+/)[0]).filter(Boolean);
  if (f.length <= 1) return f[0] ?? "";
  return `${f.slice(0, -1).join(", ")} & ${f[f.length - 1]}`;
}

/** The seal's letter: the host's own, or her first initial. */
export function sealLetter(content: EventContent, name: string): string {
  const own = customValue(content, "sealText").replace(/\s+/g, "");
  if (own) return own.slice(0, 2);
  return (name.trim()[0] ?? "").toUpperCase();
}

/** { weekday: "Saturday", day: "14", month: "August", year: "2027" }, or null. */
export function dateParts(iso: string) {
  const d = valid(iso);
  if (!d) return null;
  return {
    weekday: d.toLocaleDateString("en-US", { weekday: "long" }),
    day: String(d.getDate()),
    month: d.toLocaleDateString("en-US", { month: "long" }),
    year: String(d.getFullYear()),
  };
}

/** "Saturday, the 14th of August 2027" for the hero. */
export function dateLine(iso: string): string | null {
  const p = dateParts(iso);
  if (!p) return null;
  const n = Number(p.day);
  const th = n % 100 >= 11 && n % 100 <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th";
  return `${p.weekday}, the ${n}${th} of ${p.month} ${p.year}`;
}

/** "3:00 PM", or "" without a time. */
export function timeOf(iso: string): string {
  if (!iso || !iso.includes("T")) return "";
  const d = valid(iso);
  if (!d || (d.getHours() === 0 && d.getMinutes() === 0)) return "";
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

/** "3:00 PM to 7:00 PM": the start, to the programme's last end time when there is one. */
export function timeSpan(content: EventContent): string {
  const start = timeOf(content.eventDate);
  if (!start) return "";
  const ends = content.schedule.map((s) => s.endTime).filter((e): e is string => !!e).sort();
  const last = ends.length ? valid(ends[ends.length - 1]) : null;
  const begin = valid(content.eventDate);
  return last && begin && last > begin ? `${start} to ${last.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : start;
}

/** True from the day after the event (Philippine time). */
export function eventIsOver(iso: string): boolean {
  const day = (iso ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const today = new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);
  return today > day;
}
