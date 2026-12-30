import type { EventContent } from "../../content/types";
import { dateParts, timeOf } from "../castle/content";
import { chosenAge } from "../shared/birthday";

// Circus's wording. The date helpers are Castle's (the same first-birthday dating); this adds the
// invitation's date ticket: "September 18, 2027", and under it "Saturday at 3 PM".

export { dateParts, eventIsOver, princessName as celebrantName, timeOf, timeSpan } from "../castle/content";

/** The date ticket's two lines ("September 18, 2027", in words; "Saturday at 3 PM", or "at 3:30 PM"), or null
 *  without a date. */
export function ticketDate(iso: string): { date: string; when: string } | null {
  const p = dateParts(iso);
  if (!p) return null;
  const time = timeOf(iso).replace(":00", "");
  return { date: `${p.month} ${p.day}, ${p.year}`, when: time ? `${p.weekday} at ${time}` : p.weekday };
}

/** I, II, III … for the line-up's acts. */
export function roman(n: number): string {
  const map: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [v, s] of map) while (n >= v) (out += s), (n -= v);
  return out;
}

/** Which birthday it is: the first until the host says otherwise. */
export const ageOf = (content: EventContent) => chosenAge(content) || 1;

// the samples' descriptions, for the photos opened large (never on a client's page)
export const MONTH_NOTES = [
  "Tiny toes, big yawns and so many cuddles.",
  "The very first smile, and we all melted.",
  "Found my hands. They are delicious.",
  "Giggles! Lolo’s funny faces did it.",
  "Rolled over, then did it again for the crowd.",
  "Sitting up tall and trying my first solids.",
  "Clap, clap, clap: my favorite trick.",
  "On the move! Nothing on the floor is safe.",
  "Said “mama” and won the whole house over.",
  "Standing up, with a little help from Daddy.",
  "First wobbly steps, just in time for the big show.",
];
export const YEAR_NOTES = [
  "Ten tiny fingers, ten tiny toes and one very loud debut.",
  "One candle, two hands full of cake.",
  "Running everywhere, stopping for no one.",
  "Asked “why?” four hundred times a day.",
  "Dressed up as a lion for a whole month.",
  "First day of school, and not a single tear (except ours).",
  "Lost a front tooth and gained a brand-new grin.",
  "Learned to ride a bike without the little wheels.",
  "Read the whole bedtime story to us.",
  "Told the same joke all summer. We still laughed.",
  "Double digits, and suddenly so tall.",
  "Baked us breakfast. We ate every bite.",
  "Joined the team and never missed a practice.",
  "Officially a teenager, still our baby.",
  "Took the stage and stole the show.",
  "Big dreams, bigger playlists.",
  "Sweet sixteen, with all the favorite people.",
  "Almost grown, and still first in line for popcorn.",
];
