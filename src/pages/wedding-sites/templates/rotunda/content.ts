import type { EventContent } from "../../content/types";
import { parseEventDate } from "../../content/parseEventDate";

/** "Andrea & Miguel" (first names). */
export function coupleNames(content: EventContent): string {
  const f = content.hosts.map((h) => h.name.trim().split(/\s+/)[0]).filter(Boolean);
  if (f.length <= 1) return f[0] ?? "";
  return `${f.slice(0, -1).join(", ")} & ${f[f.length - 1]}`;
}

const valid = (iso: string | undefined) => {
  if (!iso) return null;
  const d = parseEventDate(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** The printed date block: MAY / SATURDAY | 16 | AT 4 PM / 2027. */
export function dateBlock(iso: string | undefined) {
  const d = valid(iso);
  if (!d) return null;
  const hasTime = /T\d{2}:\d{2}/.test(iso ?? "") && !/T00:00/.test(iso ?? "");
  const time = hasTime ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: d.getMinutes() ? "2-digit" : undefined }).toLowerCase() : "";
  return {
    month: d.toLocaleDateString("en-US", { month: "long" }),
    weekday: d.toLocaleDateString("en-US", { weekday: "long" }),
    day: String(d.getDate()).padStart(2, "0"),
    time: time ? `at ${time}` : "",
    year: String(d.getFullYear()),
  };
}

const ORD = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth", "twentieth", "twenty-first", "twenty-second", "twenty-third", "twenty-fourth", "twenty-fifth", "twenty-sixth", "twenty-seventh", "twenty-eighth", "twenty-ninth", "thirtieth", "thirty-first"];

/** "by the sixteenth of April" from the RSVP deadline, or "" without one. */
export function replyByLine(content: EventContent): string {
  const d = /^\d{4}-\d{2}-\d{2}/.test(content.rsvpDeadline ?? "") ? new Date(`${content.rsvpDeadline!.slice(0, 10)}T12:00:00`) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  return `by the ${ORD[d.getDate()]} of ${d.toLocaleDateString("en-US", { month: "long" })}`;
}

/** True from the day after the event (Philippine time). */
export function eventIsOver(iso: string): boolean {
  const day = (iso ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const today = new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);
  return today > day;
}
