// The API's copy of src/pages/wedding-sites/content/ordinals.ts (api/ doesn't import from src/):
// keep the two the same.

function ordinalSuffix(n: number): "st" | "nd" | "rd" | "th" {
  const t = n % 100;
  if (t >= 11 && t <= 13) return "th";
  return n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th";
}

const ORDINAL = /(?<![\w.])(\d+)(st|nd|rd|th)\b/gi;
const LINKY = /:\/\/|^www\.|[/@]/i;

/** "21th Birthday" → "21st Birthday", "22TH" → "22ND", "11st" → "11th"; links and emails untouched. */
export function fixOrdinals(text: string): string {
  if (!/\d(?:st|nd|rd|th)/i.test(text)) return text;
  return text.replace(/\S+/g, (word) =>
    LINKY.test(word)
      ? word
      : word.replace(ORDINAL, (_m, digits: string, typed: string) => {
          const right = ordinalSuffix(Number(digits));
          const cased = typed === typed.toUpperCase() ? right.toUpperCase() : typed[0] === typed[0].toUpperCase() ? right[0].toUpperCase() + right[1] : right;
          return digits + cased;
        }),
  );
}
