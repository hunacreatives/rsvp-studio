import type { EventContent } from "../../content/types";
import { customValue } from "../../content/custom";
import { dateParts, timeOf } from "../castle/content";

// Little Prince's wording. The date helpers are Castle's (the same storybook dating); this adds the
// card's one-line "Saturday, 14 August 2027 | 3:00 PM" and the place line under it.

export { dateParts, eventIsOver, princessName as celebrantName, timeSpan } from "../castle/content";

/** "Saturday, 14 August 2027 | 3:00 PM" (no time: just the date), or null without a date. */
export function cardDateLine(iso: string): string | null {
  const p = dateParts(iso);
  if (!p) return null;
  const t = timeOf(iso);
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}${t ? ` | ${t}` : ""}`;
}

/** The place under the date: the host's own line, else the venue's name. */
export function placeLine(content: EventContent): string {
  return customValue(content, "placeLine") || content.primaryLocation.name?.trim() || "";
}

/** The card's date and time apart ({ date: "Saturday, 18 September 2027", time: "3:00 PM" }), or null. */
export function cardDateParts(iso: string): { date: string; time: string } | null {
  const p = dateParts(iso);
  return p ? { date: `${p.weekday}, ${p.day} ${p.month} ${p.year}`, time: timeOf(iso) } : null;
}
