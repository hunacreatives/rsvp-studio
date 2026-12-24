/** "1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st", "111th". */
export function ordinalSuffix(n: number): "st" | "nd" | "rd" | "th" {
  const t = n % 100;
  if (t >= 11 && t <= 13) return "th";
  return n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th";
}

export const ordinal = (n: number) => `${n}${ordinalSuffix(n)}`;

// A number with an ordinal ending, as a word of its own: "21th", "22TH", "3Rd" (not "B21th" or "1.5th").
// (What comes before is matched and put back, not looked behind at: Safari before 16.4 can't parse
// a lookbehind, and the whole page would fail to load.)
const ORDINAL = /(^|[^\w.])(\d+)(st|nd|rd|th)\b/gi;
// Words left alone: links and email addresses ("…/21th-party", "ana21th@…").
const LINKY = /:\/\/|^www\.|[/@]/i;

/**
 * Corrects the ending of every ordinal in what a host typed: "21th Birthday" → "21st Birthday",
 * "22th" → "22nd", "23TH" → "23RD", "11st" → "11th". The ending keeps the case it was typed in.
 * Links and email addresses are not touched.
 */
export function fixOrdinals(text: string): string {
  if (!/\d(?:st|nd|rd|th)/i.test(text)) return text;
  return text.replace(/\S+/g, (word) =>
    LINKY.test(word)
      ? word
      : word.replace(ORDINAL, (_m, before: string, digits: string, typed: string) => {
          const right = ordinalSuffix(Number(digits));
          const cased = typed === typed.toUpperCase() ? right.toUpperCase() : typed[0] === typed[0].toUpperCase() ? right[0].toUpperCase() + right[1] : right;
          return before + digits + cased;
        }),
  );
}
