import { palettes } from "../../presentation/palettes";

// Whimsical Retro's colours. Its own palettes carry six swatches: paper, ink, muted (the shared three), then
// two band colours and an accent. Any other palette has only the three, so the rest are mixed from them.
// Every band picks its own text colour by contrast, so any palette stays readable.

export interface WhimsicalRetroColors {
  /** The light one and the dark one, whichever way round the palette has them. */
  paper: string;
  ink: string;
  a: string;
  b: string;
  c: string;
}

type RGB = [number, number, number];
const rgb = (hex: string): RGB => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [128, 128, 128];
  const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
};

/** `t` of `x` in `y`. */
const mix = (x: string, y: string, t: number) => {
  const p = rgb(x), q = rgb(y);
  return `#${p.map((v, i) => Math.round(v * t + q[i] * (1 - t)).toString(16).padStart(2, "0")).join("")}`;
};

const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map((n) => {
    const v = n / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrast = (x: string, y: string) => {
  const [hi, lo] = [luminance(x), luminance(y)].sort((m, n) => n - m);
  return (hi + 0.05) / (lo + 0.05);
};

export function whimsicalRetroColors(paletteId: string): WhimsicalRetroColors {
  const sw = (palettes.find((p) => p.id === paletteId) ?? palettes[0]).swatches;
  const flip = luminance(sw[0]) < luminance(sw[1]);
  const paper = flip ? sw[1] : sw[0], ink = flip ? sw[0] : sw[1], muted = sw[2] ?? ink;
  return { paper, ink, a: sw[3] ?? mix(muted, paper, 0.42), b: sw[4] ?? mix(ink, paper, 0.16), c: sw[5] ?? mix(muted, paper, 0.7) };
}

/** The text colour that reads best on a band. */
export const textOn = (bg: string, c: WhimsicalRetroColors) => (contrast(bg, c.ink) >= contrast(bg, c.paper) ? c.ink : c.paper);

/** The accents for a band's flowers and ribbons: the palette's other colours, the clearest first. */
export function accentsOn(bg: string, c: WhimsicalRetroColors): string[] {
  return [c.a, c.b, c.c, c.paper].filter((x) => x !== bg).sort((x, y) => contrast(y, bg) - contrast(x, bg));
}
