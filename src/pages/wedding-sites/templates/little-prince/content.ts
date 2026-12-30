import type { EventContent } from "../../content/types";
import { customValue } from "../../content/custom";
import { dateParts, timeOf } from "../castle/content";
import { chosenAge, readAge } from "../shared/birthday";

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

/**
 * Which birthday it is. The big word on his photo page says it ("ONE", "TWO", "6"), as it always has;
 * else the host's choice (custom.age); else the first. 0 = not a birthday: a big word of another kind
 * ("blessed day is HERE", for a baptism) or "Other" (custom.age "0"), so his photos carry no ages.
 */
export function ageOf(content: EventContent): number {
  const word = customValue(content, "ageWord");
  return readAge(word) || chosenAge(content) || (word || customValue(content, "age") === "0" ? 0 : 1);
}

// the samples' descriptions, for the photos opened large (never on a client's page)
export const MONTH_NOTES = [
  "Tiny toes, big yawns and so many cuddles.",
  "His very first smile, and we all melted.",
  "He found his hands, and could not stop looking at them.",
  "Giggles! Lolo’s funny faces did it.",
  "Rolled over to see the stars from the other side.",
  "Sitting up tall, like a prince on his own little planet.",
  "Clap, clap, clap: his favorite trick.",
  "Off exploring. Nothing on the floor is safe.",
  "Said “mama” and won the whole house over.",
  "Standing up, with a little help from Daddy.",
  "First wobbly steps, all the way to our arms.",
];
export const YEAR_NOTES = [
  "The day he landed on our little planet.",
  "One candle, two hands full of cake.",
  "Running everywhere, stopping for no one.",
  "Asked “why?” four hundred times a day.",
  "Wore his cape to breakfast for a whole month.",
  "First day of school, and not a single tear (except ours).",
  "Lost a front tooth and gained a brand-new grin.",
  "Learned to ride a bike without the little wheels.",
  "Read the whole bedtime story to us.",
  "Told the same joke all summer. We still laughed.",
  "Double digits, and suddenly so tall.",
  "Baked us breakfast. We ate every bite.",
  "Joined the team and never missed a practice.",
  "Officially a teenager, still our little prince.",
  "Taught us the names of the stars.",
  "Big dreams, bigger playlists.",
  "Sweet sixteen, with all his favorite people.",
  "Almost grown, and still looking up at the sky.",
];
