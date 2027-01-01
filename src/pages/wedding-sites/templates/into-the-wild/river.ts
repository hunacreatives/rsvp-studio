// The river on the plains: the same course as river() in scripts/into-the-wild-art.mjs, in the picture's own 860 x 1864, so that
// its ripples run down it and whoever walks into it stands in it.
const TOP = 1128, FOOT = 1560;

/** The middle of the river and half its width, `t` of the way down it (0 far, 1 near). */
export const riverAt = (t: number) => {
  const p = t ** 1.5;
  return { x: 560 - 250 * Math.sin(t * 4.5) * (0.35 + 0.65 * p) - 130 * p, y: TOP + (FOOT - TOP) * p, w: 4 + 22 * Math.min(1, t * 6) + 100 * p };
};

/** The outline of the water from one height to another. */
export const reach = (from: number, to: number): [number, number][] => {
  const t = (y: number) => Math.max(0, (y - TOP) / (FOOT - TOP)) ** (1 / 1.5), a = t(from), b = t(to);
  const mid = Array.from({ length: 13 }, (_, i) => riverAt(a + ((b - a) * i) / 12));
  return [...mid.map((m): [number, number] => [m.x - m.w, m.y]), ...mid.reverse().map((m): [number, number] => [m.x + m.w, m.y])];
};

const pct = (pts: [number, number][]) => pts.map(([x, y]) => `${(x / 8.6).toFixed(2)}% ${(y / 18.64).toFixed(2)}%`).join(",");
/** Only what is in the water between two heights. */
export const inWater = (from: number, to: number) => `polygon(${pct(reach(from, to))})`;
/** All above a height: for who never leaves the water. */
export const above = (y: number) => `inset(0 0 ${(100 - y / 18.64).toFixed(2)}% 0)`;
/** All but that: what is under the surface can't be seen. */
export const aboveWater = (from: number, to: number) => {
  const hole = reach(from, to);
  return `polygon(evenodd,-40% 0%,140% 0%,140% 100%,-40% 100%,-40% 0%,${pct([...hole, hole[0]])},-40% 0%)`;
};
