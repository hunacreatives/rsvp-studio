import { type Drawing, dot, image, line, part, shape } from "./drawings";

// The reef on the way up (all drawn here): ledges at the sides, tall kelp, and the far rocks behind them.

/** A kelp plant rooted at x, y: a wavy stem with leaves on both sides, h tall. */
const kelp = (x: number, y: number, h: number, stem: string, leaf: string, lag = 0) => {
  const n = Math.max(4, Math.round(h / 17));
  const at = (t: number) => x + Math.sin(t * 5) * h * 0.045;
  const pts = Array.from({ length: n + 1 }, (_, i) => `${at(i / n).toFixed(1)} ${(y - (h * i) / n).toFixed(1)}`);
  const leaves = pts.slice(1).map((p, i) => {
    const s = (1 - (i / n) * 0.45) * Math.min(1, h / 110), side = i % 2 ? 1 : -1;
    return `<path transform="translate(${p}) rotate(${i === n - 1 ? 0 : side * 48}) scale(${s.toFixed(2)})" d="M0 2C-10-8-9-24 0-36 9-24 10-8 0 2z" fill="${leaf}"/>`;
  });
  return part("kelp", x, y, line(`M${x} ${y + 4}L${pts.join("L")}`, 3.6, stem) + leaves.join(""), lag);
};
type Tones = { c: string; dark: string; light: string };
const PINK: Tones = { c: "#ee7f92", dark: "#c9566f", light: "#ffc0ca" }, ORANGE: Tones = { c: "#ff9566", dark: "#db6a3c", light: "#ffd3b4" }, GOLD: Tones = { c: "#f6bd4c", dark: "#cc8526", light: "#ffe3a0" };
const VIOLET: Tones = { c: "#9477dc", dark: "#6c50b4", light: "#cdbbf7" }, TEAL: Tones = { c: "#55bfb7", dark: "#2f8c8f", light: "#a9e6dd" }, ROSE: Tones = { c: "#e58aa6", dark: "#b95a7b", light: "#ffc9d8" };
/** Antler coral: a darker spray behind, thick arms thinning to round tips, light along one side. */
const branches = (x: number, y: number, k: number, { c, dark, light }: Tones, lag = 0) =>
  part("coral", x, y, `<g transform="translate(${x} ${y}) scale(${k})">${line("M-6 4C-16-14-34-20-40-40M8 4C16-14 34-18 42-36M4 0C4-24 8-42 6-60M-26-24C-34-26-46-28-50-36", 8, dark)}${line("M0 6C-1-16-3-28-2-46", 13, c)}${line("M-2-18C-16-24-24-36-25-54M-1-26C14-32 23-44 24-64M-2-44C-4-58-8-66-8-80", 9.5, c)}${line("M-23-40C-33-42-39-50-40-62M22-46C32-48 39-55 41-68M-4-60C4-66 8-74 9-86M-25-52C-22-62-22-66-20-72M24-60C20-70 20-74 18-80", 7, c)}${line("M-5 0C-6-16-7-28-6-42M-21-36C-27-42-28-48-28-54M20-42C22-50 22-56 21-62", 2.6, light)}${[[-8, -80], [9, -86], [-40, -62], [41, -68], [-20, -72], [18, -80]].map(([a, b]) => dot(a, b, 4.6, light)).join("")}</g>`, lag);
/** A sea fan: a round frill with a net of veins, a smaller one behind it. */
const FRILL = "M-4 6C-6-8-22-10-34-22-46-24-54-36-49-47-56-58-48-72-37-72-34-84-20-90-11-84-4-93 10-92 15-84 27-89 40-81 41-70 52-68 58-54 50-44 54-33 44-22 33-21 22-10 6-8 5 6z";
const fan = (x: number, y: number, k: number, { c, dark, light }: Tones, lag = 0) =>
  part("coral", x, y, `<g transform="translate(${x} ${y}) scale(${k})"><path transform="translate(26 0) rotate(20) scale(.74)" d="${FRILL}" fill="${dark}"/>${shape(FRILL, c)}${line("M0 4C0-20 1-50 2-78M0-8C-10-22-24-32-40-38M0-8C12-22 26-32 42-38M0-16C-10-36-20-52-34-62M0-16C12-36 24-52 37-61M0-28C-6-50-10-62-16-75M0-28C8-50 14-62 21-75", 3.2, light)}${line("M-20-31C-15-40-7-45 1-46 10-45 17-40 22-31M-29-52C-22-60-10-65 2-66 14-65 25-60 32-52", 2, light)}${line("M-3 6C-2-4-1-10 0-16", 6, dark)}</g>`, lag);
/** Tube sponges in a clump, open at the top, one side in shade. */
const tubes = (x: number, y: number, k: number, { c, dark, light }: Tones) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${[[-7, 60, 9, -5], [17, 46, 9, 7], [-25, 36, 8.5, -11], [5, 34, 9.5, 2], [30, 24, 7.5, 14]].map(([a, h, r, t]) => `<g transform="translate(${a * 0.72} 6) rotate(${t})"><path d="M${-r * 0.7} 0C${-r * 0.8} ${-h * 0.5} ${-r} ${-h * 0.7} ${-r} ${-h}H${r}C${r} ${-h * 0.7} ${r * 0.8} ${-h * 0.5} ${r * 0.7} 0z" fill="${c}"/><path d="M${r * 0.25} 0L${r * 0.45} ${-h}H${r}C${r} ${-h * 0.7} ${r * 0.8} ${-h * 0.5} ${r * 0.7} 0z" fill="${dark}" opacity=".45"/><ellipse cy="${-h}" rx="${r + 1.6}" ry="${r * 0.5 + 1}" fill="${light}"/><ellipse cy="${-h}" rx="${r * 0.72}" ry="${r * 0.3}" fill="${dark}"/></g>`).join("")}</g>`;
/** Brain coral: a dome with winding grooves. */
const brain = (x: number, y: number, k: number, { c, dark, light }: Tones) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${shape("M-36 6C-40-22-20-40 2-40 26-40 42-22 37 6z", c)}${shape("M-36 6c-1-6-1-10 0-15 14 9 58 10 73 0 1 5 1 9 0 15z", dark, 0.35)}${line("M-27-3c-3-9 6-10 4-18-1-6 6-8 9-5 5 5-3 9-1 15 1 6 9 6 11 1 3-7-5-9-3-16 2-6 10-7 13-2 3 6-4 9-2 15 2 5 9 5 11 0 2-6-3-8 0-13M-14-34c4-3 9-3 12-1M13-34c5 1 9 4 12 8", 3.2, dark)}${line("M-27-20C-24-27-19-31-14-33", 3.4, light)}</g>`;
/** Shelf coral: flat plates, one over the other. */
const shelves = (x: number, y: number, k: number, { c, dark, light }: Tones) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${line("M0 6C1-10-2-22 1-40", 10, dark)}${[[2, -14, 34], [-5, -30, 27], [4, -45, 19]].map(([a, b, r]) => `<path d="M${a - r} ${b}c3 11 ${r * 0.6} 13 ${r} 13s${r - 3}-2 ${r}-13z" fill="${dark}"/><ellipse cx="${a}" cy="${b}" rx="${r}" ry="${r * 0.24}" fill="${c}"/><path d="M${a - r * 0.72} ${b - 1}q${r * 0.5}-${r * 0.16} ${r * 1.1}-${r * 0.1}" fill="none" stroke="${light}" stroke-width="2.6" stroke-linecap="round"/>`).join("")}</g>`;
/** An anemone: soft arms that wave, in two rows. */
const anemone = (x: number, y: number, k: number, { c, dark, light }: Tones, lag = 0) => {
  const row = (arms: number[], h: number, tone: string) => arms.map((a, i) => line(`M${a * 0.5} 2C${a * 0.6}-14 ${a * 1.1}-20 ${a}-${h + (i % 2) * 8}`, 7.5, tone) + dot(a, -(h + (i % 2) * 8), 4.8, light)).join("");
  return `<g transform="translate(${x} ${y}) scale(${k})">${part("arms", 0, 0, row([-27, -15, -3, 9, 21], 42, dark) + row([-34, -21, -8, 5, 18, 32], 27, c), lag)}${shape("M-23 8C-25-7-12-9 0-9S25-7 23 8z", c)}${line("M-14 0C-8-4 4-4 12-1", 2.6, light)}</g>`;
};
/** Sea grass. */
const grass = (x: number, y: number, k: number, c: string, back: string) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${shape("M-9 5C-12-10-18-20-24-26-12-22-5-12-3 5zM3 5C4-12 10-24 20-32 17-18 12-8 10 5z", back)}${shape("M-5 5C-6-16-7-28-2-42 5-28 5-14 4 5zM5 5C9-6 16-13 26-16 20-9 15-2 13 5zM-12 5C-14-3-20-9-28-11-19-13-8-8-5 5z", c)}</g>`;
const starfish = (x: number, y: number, k: number, turn: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"><path d="M0-12 3.500-4 12-3 5.500 3 7.500 11 0 6.500-7.500 11-5.500 3-12-3-3.500-4z" fill="#ffb35c" stroke="#ffb35c" stroke-width="5" stroke-linejoin="round"/>${dot(0, 0, 1.7, "#ffe2b5") + dot(0, -8, 1.4, "#ffe2b5") + dot(7, -2, 1.4, "#ffe2b5") + dot(-7, -2, 1.4, "#ffe2b5") + dot(4.5, 7, 1.4, "#ffe2b5") + dot(-4.5, 7, 1.4, "#ffe2b5")}</g>`;
const scallop = (x: number, y: number, k: number, turn: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${shape("M-4 9h8l2 5H-6zM-3 10C-13 7-18-1-16-8-13-13-9-13-8-12-6-17-2-18 0-16 2-18 6-17 8-12 9-13 13-13 16-8 18-1 13 7 3 10z", "#ffe6d6")}${line("M0 8V-12M-2 8-9-8M2 8 9-8", 1.6, "#eeae9a")}</g>`;
/** Little round polyps on the rock's face. */
const polyps = (list: number[][], { c, dark }: Tones) => list.map(([x, y, r]) => dot(x, y, r, c) + dot(x, y, r * 0.45, dark)).join("");

const ROCK = "#30607f", LIT = "#4f86a3", SHADE = "#274f6c", MARK = "#6ea3bb";
/** A ledge growing out of the left side (turned round for the right): lit on top, dark under. */
const ledge = (top: string, front = ""): Drawing => ({
  w: 240,
  h: 330,
  body:
    top +
    shape("M-8 134C26 118 66 126 100 121c44-6 84 0 98 22 8 18-4 36-26 42-10 28-36 34-58 42-18 30-48 38-72 58-14 14-30 24-50 28z", ROCK) +
    shape("M-8 134C26 118 66 126 100 121c44-6 84 0 98 22-26-8-60-4-94 2-40 8-76-2-112 10z", LIT) +
    shape("M-8 238c40 0 74-8 104-26 26-14 60-14 76-27-10 28-36 34-58 42-18 30-48 38-72 58-14 14-30 24-50 28z", SHADE) +
    dot(40, 170, 5, MARK, 0.5) + dot(54, 180, 3, MARK, 0.5) + dot(120, 168, 4, MARK, 0.5) + dot(134, 176, 6, MARK, 0.4) + dot(84, 200, 3.6, MARK, 0.4) + dot(22, 206, 4, MARK, 0.4) +
    front,
});

export const LEDGES = {
  /** antler coral among tube sponges and shelves, kelp at the back, an anemone and sea grass in front */
  garden: ledge(
    kelp(16, 132, 118, "#3d7a5c", "#5fa27a") + kelp(40, 130, 84, "#2f6a55", "#4a8f70", -1.4) + shelves(143, 130, 0.92, TEAL) + branches(72, 132, 0.98, PINK, -0.7) + tubes(111, 130, 0.92, GOLD) + brain(172, 136, 0.62, VIOLET),
    grass(48, 140, 0.62, "#6cb07f", "#3f8066") + anemone(22, 146, 0.68, { c: "#c58be0", dark: "#9a62bd", light: "#f0d6fb" }, -1) + grass(142, 140, 0.5, "#6cb07f", "#3f8066") + scallop(92, 141, 0.62, -14) + starfish(78, 176, 0.72, 18) + polyps([[150, 172, 4.4], [160, 167, 3.2], [158, 179, 2.8]], PINK),
  ),
  /** a sea fan with coral round its foot, and room for the octopus */
  den: ledge(
    fan(34, 134, 1.02, VIOLET) + shelves(4, 136, 0.72, ORANGE) + branches(176, 137, 0.56, ORANGE, -1.2),
    brain(68, 136, 0.58, ROSE) + grass(44, 140, 0.56, "#5fae9a", "#327d7c") + grass(155, 142, 0.46, "#5fae9a", "#327d7c") + scallop(92, 137, 0.6, 12) + anemone(14, 150, 0.5, { c: "#f6bd4c", dark: "#cc8526", light: "#fff0c4" }, -1) + starfish(108, 172, 0.72, -12) + polyps([[52, 176, 4.4], [62, 171, 3.2], [60, 183, 2.8]], TEAL),
  ),
} satisfies Record<string, Drawing>;

/** The background, in layers (styles.ts: .us-depth), each a still picture that slides at its own speed: the further, the
 *  paler and the slower. 400 across. */
const still = (h: number, body: string) => image({ w: 400, h, body });
export const BACKDROP = {
  /** pale spires and an arch, far away in the blue */
  far: still(760, shape("M-10 760V210c20-30 34-90 52-96 22-4 24 60 40 104 14 40 34 60 30 130 40-60 54-150 88-156 40-6 44 90 60 150 10 44 26 70 24 130 24-40 24-150 50-190 14-22 34-20 76-30v508z", "#a5dcea", 0.5) + shape("M176 470c4-60 20-100 34-100s32 44 34 110c2 60-8 120-8 170h-54c0-60-8-120-6-180z", "#86cbdd", 0.7)),
  /** rock walls and long kelp, nearer */
  middle: still(900, shape("M-10 40c44 24 40 84 66 128 24 40 10 84 34 130 26 48 0 100 26 150 18 46-6 110-30 160-22 52-52 90-96 130z", "#2c7896", 0.75) + shape("M410 170c-36 26-34 74-64 108-32 38-14 88-44 124-30 40-6 92-36 134-20 42 0 92 26 132 26 50 70 84 118 122z", "#2c7896", 0.75) + [[128, 860, 420], [158, 890, 290], [276, 880, 360], [246, 895, 210]].map(([x, y, h]) => kelp(x, y, h, "#2f809c", "#358ba6")).join("")),
  /** dark rock and leaves right by the guest, out of focus, going past fast */
  near: still(700, `<filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2"/></filter><g filter="url(#f)">${shape("M-20 150c50-4 62 40 58 84-4 40-30 60-24 110 4 40-10 70-40 90z", "#173f5c")}${kelp(8, 700, 300, "#174c5e", "#1c5a69")}${kelp(44, 716, 200, "#174c5e", "#216575")}${shape("M420 20c-56 10-70 60-52 100 14 34 6 66 30 92l30 20z", "#173f5c")}${kelp(392, 470, 260, "#174c5e", "#1c5a69")}</g>`),
};
