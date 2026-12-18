import { dateParts, timeOf } from "../castle/content";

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
