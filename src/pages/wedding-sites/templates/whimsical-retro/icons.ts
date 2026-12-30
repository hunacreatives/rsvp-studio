// What the hosts call each part of the day, to its drawing. The first match wins.
const WORDS: [RegExp, string][] = [
  [/after.?party|danc|disco|party|dj\b|sayaw/i, "party"],
  [/send.?off|farewell|depart|shuttle|transport|arriv|uwi/i, "car"],
  [/cake|dessert|sweet/i, "cake"],
  [/cocktail|drink|toast|bar\b|wine|champagne/i, "drinks"],
  [/dinner|lunch|reception|feast|buffet|meal|kain|salu/i, "dinner"],
  [/photo|picture|portrait/i, "camera"],
  [/bouquet|garter|flower/i, "bouquet"],
  [/music|song|band\b|program|serenade/i, "music"],
  [/coffee|breakfast|brunch|merienda|tea\b/i, "coffee"],
  [/church|mass\b|misa|nuptial/i, "chapel"],
  [/ceremony|vow|wedding|ring|i do/i, "rings"],
];
export const iconFor = (label: string) => WORDS.find(([re]) => re.test(label))?.[1] ?? "heart";
