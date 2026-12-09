import type { EventContent } from "../../content/types";
import { customValue } from "../../content/custom";
import { coupleNames, nameLines } from "../vellum/content";

export { coupleNames, nameLines, dateLine, timeWords, eventIsOver, timeOf } from "../vellum/content";

/** The initials pressed into the seal: the host's own ("B&P", "MJ"), or the couple's first initials. */
export function monogram(content: EventContent): string {
  const own = customValue(content, "monogram");
  if (own) return own;
  const parts = nameLines(coupleNames(content));
  const first = parts.map((p) => p.trim().charAt(0).toUpperCase()).filter(Boolean);
  return first.length >= 2 ? `${first[0]}&${first[1]}` : first[0] ?? "";
}
