import type { EventContent } from "../../content/types";
import { parseEventDate } from "../../content/parseEventDate";
import { customValue } from "../../content/custom";

export { eventIsOver, timeOf } from "../love-letter/content";

/** "Lia & Marco" (first names), or "Lia, Bea & Marco"; the host's own wording wins. */
export function coupleNames(content: EventContent): string {
  const own = customValue(content, "names");
  if (own) return own;
  const f = content.hosts.map((h) => h.name.trim().split(/\s+/)[0]).filter(Boolean);
  if (f.length <= 1) return f[0] ?? "";
  return `${f.slice(0, -1).join(", ")} & ${f[f.length - 1]}`;
}

/** The names split for the card: ["Lia", "Marco"] (the ampersand goes between, on its own line). */
export function nameLines(names: string): string[] {
  const parts = names.split(/\s+(?:&|and)\s+/i).map((s) => s.trim()).filter(Boolean);
  return parts.length === 2 ? parts : [names];
}

const valid = (iso: string) => {
  if (!iso) return null;
  const d = parseEventDate(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** "Saturday, 22 June 2030" */
export function dateLine(iso: string): string | null {
  const d = valid(iso);
  if (!d) return null;
  return `${d.toLocaleDateString("en-GB", { weekday: "long" })}, ${d.getDate()} ${d.toLocaleDateString("en-GB", { month: "long" })} ${d.getFullYear()}`;
}

const HOURS = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];
const MINS: Record<number, string> = { 5: "five", 10: "ten", 20: "twenty", 25: "twenty-five", 35: "thirty-five", 40: "forty", 50: "fifty", 55: "fifty-five" };

/** "at half past three in the afternoon", "at four o’clock in the afternoon" (the time written out, as on an engraved card). */
export function timeWords(iso: string): string | null {
  if (!iso || !iso.includes("T")) return null;
  const d = valid(iso);
  if (!d || (d.getHours() === 0 && d.getMinutes() === 0)) return null;
  const h = d.getHours(), m = d.getMinutes();
  const part = h < 12 ? "in the morning" : h < 17 ? "in the afternoon" : "in the evening";
  const hour = HOURS[h % 12];
  if (h === 12 && m === 0) return "at twelve noon";
  if (m === 0) return `at ${hour} o’clock ${part}`;
  if (m === 30) return `at half past ${hour} ${part}`;
  if (m === 15) return `at quarter past ${hour} ${part}`;
  if (m === 45) return `at quarter to ${HOURS[(h + 1) % 12]} ${part}`;
  return `at ${hour} ${MINS[m] ?? String(m).padStart(2, "0")} ${part}`;
}
