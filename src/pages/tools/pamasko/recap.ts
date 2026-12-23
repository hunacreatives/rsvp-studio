// The Christmas recap: a 25-second story video (and a story photo) of the gifts someone got, made on
// their own phone after they open them. Lit like a product launch at night: near-black, a warm
// spotlight from above, their own tree and each friend's gift standing alone with a reflection,
// white type with one warm gradient, and an end card "Merry Christmas. from The RSVP Studio" (the
// logotype wearing a Santa hat).
//
// The video is drawn frame by frame on a canvas and encoded with WebCodecs (H.264) into an MP4 with
// the music (public/pamasko/recap.aac, ours: made with ElevenLabs). Phones without WebCodecs record
// the canvas as it plays instead (MediaRecorder), which takes the full 25 seconds.

import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import { possessive, type Letter } from "./api";
import { WRAP_SWATCH } from "./GiveSheet";

export const RECAP_W = 1080;
export const RECAP_H = 1920;
const FPS = 30;
export const RECAP_SECONDS = 25;
const FRAMES = RECAP_SECONDS * FPS;
const CX = RECAP_W / 2;

const WHITE = "#f5f5f7";
const MUTE = "#8e8e93";
const HAT = "#d0262f";
/** The one warm gradient: gold → rose → red. */
const GRAD = ["#f7d48b", "#f39a7b", "#e0607e"];
/** The music (recap.aac) is 112 bpm: a beat every 0.534 s, the first at 0.03 s. Scenes change on them. */
const BEAT = 0.5341;
const BEAT0 = 0.03;
const SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", system-ui, sans-serif';

// ── What goes in ────────────────────────────────────────────────────────

/** A 3D still cut to its own outline, and its reflection (made once). */
interface Hero {
  img: HTMLCanvasElement;
  refl: HTMLCanvasElement;
  /** its bright parts, white, for a sweep of light to catch */
  spec: HTMLCanvasElement;
  /** where the parol is (fractions of its width and height) */
  star: { x: number; y: number };
}

interface Featured {
  from: string;
  quote: string | null;
  gift: Hero;
  tint: string;
}

export interface Recap {
  name: string;
  first: string;
  count: number;
  friends: string[];
  featured: Featured[];
  tree: Hero | null;
  /** the logotype in white */
  logo: HTMLCanvasElement | null;
  /** the night behind everything, drawn once */
  bg: HTMLCanvasElement;
  /** scene start times (seconds): intro, count, gifts, everyone, message, outro, end */
  at: number[];
}

/** A message cut to one or two sentences that read well on a card. */
export function snippet(m: string, max = 110): string {
  const s = m.replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  if (end > 40) return cut.slice(0, end + 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:\-–—\s]+$/, "") + "…";
}

/** Up to 3 letters for the video: from different people, the ones that read best on a card. */
function pick(letters: Letter[]): Letter[] {
  const seen = new Set<string>();
  const score = (l: Letter) => {
    const n = l.message.trim().length;
    return n < 8 ? 0 : n <= 140 ? 3 : n <= 260 ? 2 : 1;
  };
  const ranked = [...letters].sort((a, b) => score(b) - score(a) || a.seq - b.seq);
  const out: Letter[] = [];
  for (const l of ranked) {
    const k = l.from.trim().toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(l);
    if (out.length === 3) break;
  }
  return out.sort((a, b) => a.seq - b.seq);
}

async function fonts() {
  await Promise.all(
    ['500 40px "Inter"', '600 150px "Inter"', '700 300px "Inter"'].map((f) => document.fonts.load(f)),
  ).catch(() => undefined);
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

/** The RSVP Studio logotype in one colour. */
async function logo(color: string): Promise<HTMLCanvasElement | null> {
  const img = await loadImage("/brand/logotype-dark.png");
  if (!img) return null;
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

/** The still cut to its visible outline, its reflection (flipped, faint, fading out), a mask of its
 *  bright parts for the light to catch, and for the tree, where the parol is. */
function hero(src: HTMLCanvasElement): Hero {
  const g0 = src.getContext("2d", { willReadFrequently: true });
  let x0 = 0, y0 = 0, x1 = src.width, y1 = src.height;
  if (g0) {
    const d = g0.getImageData(0, 0, src.width, src.height).data;
    x0 = src.width;
    y0 = src.height;
    x1 = y1 = 0;
    for (let y = 0; y < src.height; y += 2)
      for (let x = 0; x < src.width; x += 2) {
        const a = d[(y * src.width + x) * 4 + 3];
        if (a > 10) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
        }
        // the base is where it's solid (not a faint shadow), so the reflection touches it
        if (a > 90 && y > y1) y1 = y;
      }
    if (x1 <= x0 || y1 <= y0) [x0, y0, x1, y1] = [0, 0, src.width, src.height];
  }
  const w = x1 - x0 + 2, h = y1 - y0 + 2;
  const img = document.createElement("canvas");
  img.width = w;
  img.height = h;
  const ig = img.getContext("2d", { willReadFrequently: true })!;
  ig.drawImage(src, x0, y0, w, h, 0, 0, w, h);
  const refl = document.createElement("canvas");
  refl.width = w;
  refl.height = Math.round(h * 0.4);
  const g = refl.getContext("2d")!;
  g.translate(0, h);
  g.scale(1, -1);
  g.drawImage(img, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "destination-in";
  const fade = g.createLinearGradient(0, 0, 0, refl.height);
  fade.addColorStop(0, "rgba(0,0,0,0.24)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, w, refl.height);
  // the bright parts (ribbon, satin, gold) as white with their brightness for alpha
  const spec = document.createElement("canvas");
  spec.width = w;
  spec.height = h;
  const px = ig.getImageData(0, 0, w, h);
  const d = px.data;
  let sx = 0, sy = 0, sn = 0;
  for (let i = 0; i < d.length; i += 4) {
    const lum = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255;
    const k = (i / 4) | 0;
    const y = (k / w) | 0;
    if (lum > 0.82 && d[i + 3] > 200 && y < h * 0.16) (sx += k % w, sy += y, sn++);
    const a = d[i + 3] * clamp((lum - 0.38) / 0.4);
    d[i] = d[i + 1] = d[i + 2] = 255;
    d[i + 3] = a;
  }
  spec.getContext("2d")!.putImageData(px, 0, 0);
  return { img, refl, spec, star: sn > 20 ? { x: sx / sn / w, y: sy / sn / h } : { x: 0.5, y: 0.04 } };
}

/** The night: near-black, a warm spotlight from above, a faint warm floor, and a little grain so the
 *  video's dark gradients don't band. */
function night(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = RECAP_W;
  c.height = RECAP_H;
  const g = c.getContext("2d")!;
  const base = g.createLinearGradient(0, 0, 0, RECAP_H);
  base.addColorStop(0, "#0b0a0e");
  base.addColorStop(0.62, "#0e1120");
  base.addColorStop(1, "#09090d");
  g.fillStyle = base;
  g.fillRect(0, 0, RECAP_W, RECAP_H);
  const glow = (x: number, y: number, rx: number, ry: number, color: string) => {
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    rg.addColorStop(0, color);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg;
    g.fillRect(-rx, -rx, rx * 2, rx * 2);
    g.restore();
  };
  glow(CX, 0, 720, 700, "rgba(255, 216, 163, 0.17)");
  glow(CX, 1230, 900, 420, "rgba(255, 200, 140, 0.07)");
  const grain = g.getImageData(0, 0, RECAP_W, RECAP_H);
  const d = grain.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd(i) - 0.5) * 5;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(grain, 0, 0);
  return c;
}

/** A flat box, for phones that can't draw the 3D gifts. */
function flatGift(color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 720;
  const g = c.getContext("2d")!;
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(150, 300, 420, 300, 24);
  g.fill();
  g.filter = "brightness(1.08)";
  g.beginPath();
  g.roundRect(130, 240, 460, 90, 20);
  g.fill();
  g.filter = "none";
  g.fillStyle = "#e8c27a";
  g.fillRect(338, 240, 44, 360);
  g.strokeStyle = "#e8c27a";
  g.lineWidth = 26;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(360, 240);
  g.bezierCurveTo(280, 120, 200, 200, 350, 240);
  g.moveTo(360, 240);
  g.bezierCurveTo(440, 120, 520, 200, 370, 240);
  g.stroke();
  return c;
}

/** The gift paper's main colour (the swatches are CSS backgrounds: gradients, patterns). */
const tintOf = (w: string) => (WRAP_SWATCH[w as keyof typeof WRAP_SWATCH] ?? "").match(/#[0-9a-f]{6}/i)?.[0] ?? "#c8343f";

export async function prepareRecap(o: { name: string; letters: Letter[]; quotes: boolean; still: HTMLCanvasElement | null }): Promise<Recap> {
  const chosen = pick(o.letters);
  let boxes: HTMLCanvasElement[] = [];
  try {
    const { giftStills } = await import("./scene");
    boxes = giftStills(chosen.map((l) => ({ wrap: l.wrap, shape: l.shape, ribbon: l.ribbon })));
  } catch {
    boxes = [];
  }
  const [lg] = await Promise.all([logo(WHITE), fonts()]);
  const names: string[] = [];
  const seen = new Set<string>();
  for (const l of o.letters) {
    const k = l.from.trim().toLowerCase();
    if (!seen.has(k)) (seen.add(k), names.push(l.from.trim()));
  }
  const featured: Featured[] = chosen.map((l, i) => ({
    from: l.from.trim(),
    quote: o.quotes ? snippet(l.message) : null,
    gift: hero(boxes[i] ?? flatGift(tintOf(l.wrap))),
    tint: tintOf(l.wrap),
  }));
  // scene lengths (seconds), squeezed or stretched to fill 25, each change landing on a beat
  const base = [3.6, 2.8, 3.4 * featured.length, 3.9, 2.9, 2.9];
  const k = RECAP_SECONDS / base.reduce((a, b) => a + b, 0);
  const at = [0];
  let t = 0;
  for (const b of base.slice(0, -1)) at.push(BEAT0 + Math.round(((t += b * k) - BEAT0) / BEAT) * BEAT);
  at.push(RECAP_SECONDS);
  return {
    name: o.name.trim(),
    first: o.name.trim().split(/\s+/)[0] || o.name.trim(),
    count: o.letters.length,
    friends: names,
    featured,
    tree: o.still ? hero(o.still) : null,
    logo: lg,
    bg: night(),
    at,
  };
}

// ── Little helpers ──────────────────────────────────────────────────────

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
/** The quick-then-gentle settle of an iOS spring, without the overshoot. */
const settle = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -9 * clamp(x)));
/** Deterministic noise, so every render of the same recap looks the same. */
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

type Ctx = CanvasRenderingContext2D;

function setTracking(ctx: Ctx, px: number) {
  if ("letterSpacing" in ctx) (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${px}px`;
}

function text(ctx: Ctx, s: string, x: number, y: number, font: string, color: string, o: { align?: "left" | "right" | "center"; tracking?: number } = {}) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = o.align ?? "center";
  ctx.textBaseline = "alphabetic";
  setTracking(ctx, o.tracking ?? 0);
  ctx.fillText(s, x, y);
  setTracking(ctx, 0);
}

/** Biggest size from max down to min at which the text fits the width. */
function fitSize(ctx: Ctx, s: string, font: (px: number) => string, max: number, min: number, width: number) {
  let px = max;
  ctx.font = font(px);
  while (px > min && ctx.measureText(s).width > width) {
    px -= 4;
    ctx.font = font(px);
  }
  return px;
}

/** fitSize, and if the smallest size is still too wide, cut the text with an ellipsis. */
function fitClip(ctx: Ctx, s: string, font: (px: number) => string, max: number, min: number, width: number) {
  const px = fitSize(ctx, s, font, max, min, width);
  return { px, s: clip(ctx, s, width) };
}
/** The text cut to the width (with "…"), in the context's current font. */
function clip(ctx: Ctx, s: string, width: number) {
  if (ctx.measureText(s).width <= width) return s;
  const chars = [...s];
  while (chars.length > 1 && ctx.measureText(chars.join("") + "…").width > width) chars.pop();
  return chars.join("").trimEnd() + "…";
}
/** A word wider than the line ("HAHAHAHA…", a pasted link) in pieces that fit. */
function splitLong(ctx: Ctx, w: string, width: number): string[] {
  if (ctx.measureText(w).width <= width) return [w];
  const out: string[] = [];
  let cur = "";
  for (const ch of w) {
    if (cur && ctx.measureText(cur + ch).width > width) {
      out.push(cur);
      cur = ch;
    } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

/** Every line the text takes at this width, in the context's current font. */
function wrapAll(ctx: Ctx, s: string, width: number): string[] {
  const words = s.split(" ").flatMap((w) => splitLong(ctx, w, width));
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const tryLine = line ? `${line} ${w}` : w;
    if (ctx.measureText(tryLine).width <= width || !line) line = tryLine;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** The text in at most maxLines lines of even length (no word or emoji left alone on the last
 *  line): the narrowest width that still takes the same number of lines. Too long: cut with "…". */
function wrapLines(ctx: Ctx, s: string, width: number, maxLines: number): string[] {
  const all = wrapAll(ctx, s, width);
  if (all.length > maxLines) {
    const kept = all.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/[,.;:!?…\s]*$/, "") + "…";
    return kept;
  }
  if (all.length < 2) return all;
  let lo = width * 0.4, hi = width;
  for (let k = 0; k < 14; k++) {
    const mid = (lo + hi) / 2;
    if (wrapAll(ctx, s, mid).length === all.length) hi = mid;
    else lo = mid;
  }
  return wrapAll(ctx, s, hi);
}

// ── Keynote night: the hero, lit, with its reflection ───────────────────

function faded(ctx: Ctx, a: number, fn: () => void) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= a;
  fn();
  ctx.restore();
}

/** Comes up softly from a little below, decelerating like a keynote title: `d` seconds in. */
function rise(s: number, d: number, dur = 0.8) {
  const p = (s - d) / dur;
  return { a: clamp(p * 1.7), dy: 26 * (1 - settle(p)) };
}

// ── Light: the beat, soft lights, sweeps, the parol ─────────────────────

/** 1 on each beat, dying away before the next; `bar` does the same once every 4 beats. */
const beatPhase = (t: number, len = BEAT) => ((((t - BEAT0) / len) % 1) + 1) % 1;
const kick = (t: number) => Math.exp(-beatPhase(t) * 4);
const barKick = (t: number) => Math.exp(-beatPhase(t, BEAT * 4) * 6);

const sprites = new Map<string, HTMLCanvasElement>();
/** A soft warm disc (out-of-focus light), made once per colour; `rim` gives it a lens's brighter edge. */
function glow(rgb: string, rim = false) {
  const key = rgb + rim;
  let c = sprites.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  if (rim) {
    rg.addColorStop(0, `rgba(${rgb},0.32)`);
    rg.addColorStop(0.78, `rgba(${rgb},0.5)`);
    rg.addColorStop(0.9, `rgba(${rgb},0.22)`);
    rg.addColorStop(1, `rgba(${rgb},0)`);
  } else {
    rg.addColorStop(0, `rgba(${rgb},1)`);
    rg.addColorStop(0.35, `rgba(${rgb},0.45)`);
    rg.addColorStop(1, `rgba(${rgb},0)`);
  }
  g.fillStyle = rg;
  g.fillRect(0, 0, 256, 256);
  sprites.set(key, c);
  return c;
}

/** A four-point star of light (a glint), made once. */
function glint() {
  let c = sprites.get("glint");
  if (c) return c;
  c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  for (const a of [0, Math.PI / 2]) {
    g.save();
    g.translate(128, 128);
    g.rotate(a);
    g.scale(1, 0.05);
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, 128);
    rg.addColorStop(0, "rgba(255,248,232,1)");
    rg.addColorStop(1, "rgba(255,248,232,0)");
    g.fillStyle = rg;
    g.fillRect(-128, -128, 256, 256);
    g.restore();
  }
  const core = g.createRadialGradient(128, 128, 0, 128, 128, 30);
  core.addColorStop(0, "rgba(255,250,240,1)");
  core.addColorStop(1, "rgba(255,230,190,0)");
  g.fillStyle = core;
  g.fillRect(0, 0, 256, 256);
  sprites.set("glint", c);
  return c;
}

const WARM = ["255,214,150", "243,160,128", "247,222,170"];
/** Tree lights far out of focus behind everything, on three depths, rising slowly; the middle
 *  ones brighten a little on each bar's first beat. */
function bokeh(ctx: Ctx, t: number) {
  const layers = [
    { n: 4, size: 110, a: 0.1, v: 6 },
    { n: 4, size: 190, a: 0.12, v: 12 },
    { n: 3, size: 340, a: 0.06, v: 20 },
  ];
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  let i = 0;
  for (const [li, L] of layers.entries()) {
    for (let k = 0; k < L.n; k++, i++) {
      const size = L.size * (0.75 + rnd(i + 40) * 0.5);
      const x = rnd(i + 7) * RECAP_W + Math.sin(t * 0.3 + i) * 18;
      const y = 2200 - ((rnd(i + 31) * 2400 + t * L.v) % 2400) - 140;
      ctx.globalAlpha = L.a * (0.7 + 0.3 * rnd(i + 5)) * (li === 1 ? 1 + 0.25 * barKick(t) : 1);
      ctx.drawImage(glow(WARM[i % 3]), x - size / 2, y - size / 2, size, size);
    }
  }
  ctx.restore();
}

let scratch: HTMLCanvasElement | null = null;
/** A band of light crossing the hero once (p: 0 → 1), caught only by its bright parts. */
function sweepHero(ctx: Ctx, h: Hero, x: number, y: number, w: number, hh: number, p: number) {
  if (p <= 0 || p >= 1) return;
  const W = h.img.width, H = h.img.height;
  if (!scratch) scratch = document.createElement("canvas");
  if (scratch.width !== W || scratch.height !== H) [scratch.width, scratch.height] = [W, H];
  const g = scratch.getContext("2d")!;
  g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, W, H);
  const bx = -W * 0.6 + p * W * 2.2;
  const band = g.createLinearGradient(bx - W * 0.25, 0, bx + W * 0.25, H * 0.5);
  band.addColorStop(0, "rgba(255,250,235,0)");
  band.addColorStop(0.5, "rgba(255,250,235,1)");
  band.addColorStop(1, "rgba(255,250,235,0)");
  g.fillStyle = band;
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "destination-in";
  g.drawImage(h.spec, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha *= 0.55 * Math.sin(p * Math.PI);
  ctx.drawImage(scratch, x, y, w, hh);
  ctx.restore();
}

/** The parol's light: a warm halo that breathes on the beat and a slowly turning glint. */
function parol(ctx: Ctx, x: number, y: number, size: number, t: number, power = 1) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const halo = size * (2.2 + 0.25 * kick(t)) * power;
  const base = ctx.globalAlpha;
  ctx.globalAlpha = base * clamp(0.38 + 0.14 * kick(t)) * Math.min(1, power);
  ctx.drawImage(glow("255,206,130"), x - halo / 2, y - halo / 2, halo, halo);
  const gl = size * (0.9 + 0.35 * kick(t)) * Math.sqrt(power);
  ctx.globalAlpha = base * 0.75 * Math.min(1, power);
  ctx.translate(x, y);
  ctx.rotate(t * 0.15);
  ctx.drawImage(glint(), -gl / 2, -gl / 2, gl, gl);
  ctx.restore();
}

// ── Type and the hero ───────────────────────────────────────────────────

/** A line of type, optionally in the warm gradient (gold → rose → red) across its own width, and
 *  optionally with a band of light crossing it once (sweep: 0 → 1). */
function line(ctx: Ctx, s: string, x: number, y: number, px: number, o: { weight?: number; color?: string; grad?: boolean; align?: "left" | "center" | "right"; sweep?: number } = {}) {
  ctx.font = `${o.weight ?? 600} ${px}px ${SANS}`;
  setTracking(ctx, -px * 0.025);
  const w = ctx.measureText(s).width;
  const align = o.align ?? "center";
  const x0 = align === "center" ? x - w / 2 : align === "left" ? x : x - w;
  if (o.grad) {
    const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
    g.addColorStop(0, GRAD[0]);
    g.addColorStop(0.5, GRAD[1]);
    g.addColorStop(1, GRAD[2]);
    ctx.fillStyle = g;
  } else ctx.fillStyle = o.color ?? WHITE;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(s, x, y);
  const p = o.sweep ?? 0;
  if (p > 0 && p < 1) {
    const bx = x0 - 260 + p * (w + 520);
    const band = ctx.createLinearGradient(bx - 130, y - px, bx + 130, y);
    band.addColorStop(0, "rgba(255,250,235,0)");
    band.addColorStop(0.5, "rgba(255,250,235,0.85)");
    band.addColorStop(1, "rgba(255,250,235,0)");
    ctx.fillStyle = band;
    ctx.fillText(s, x, y);
  }
  setTracking(ctx, 0);
  return w;
}

/** One pass of light, starting `d` seconds in and taking `dur`. */
const pass = (s: number, d: number, dur = 0.9) => easeInOut(clamp((s - d) / dur));

/** The hero standing on the floor at `floor`, `w` wide, its reflection under it; returns its box. */
function drawHero(ctx: Ctx, h: Hero, floor: number, size: number, sweep = 0, square = false) {
  // a box fits a square (tall ones get narrower); the tree is sized by its width
  const w = square ? Math.min(size, (size * h.img.width) / h.img.height) : size;
  const hh = (w * h.img.height) / h.img.width;
  const x = CX - w / 2, y = floor - hh;
  ctx.drawImage(h.refl, x, floor - 1, w, (w * h.refl.height) / h.refl.width);
  ctx.drawImage(h.img, x, y, w, hh);
  sweepHero(ctx, h, x, y, w, hh, sweep);
  return { x, y, w, h: hh, starX: x + h.star.x * w, starY: y + h.star.y * hh };
}

/** The logotype, with a little Santa hat on the R (dropping in from `drop` px above). */
function logoWithHat(ctx: Ctx, logo: HTMLCanvasElement, cx: number, y: number, width: number, hat = true, drop = 0, hatAlpha = 1) {
  const h = (width * logo.height) / logo.width;
  const x = cx - width / 2;
  ctx.drawImage(logo, x, y, width, h);
  if (!hat || hatAlpha <= 0) return h;
  const k = width / 2066;
  // over the top of the R (its top sits at ~195 in the 2066-wide logo)
  const hx = x + 170 * k, hy = y + 205 * k - drop;
  ctx.save();
  ctx.globalAlpha *= hatAlpha;
  ctx.translate(hx, hy);
  ctx.rotate(-0.28);
  ctx.scale(k, k);
  ctx.fillStyle = HAT;
  ctx.beginPath();
  ctx.moveTo(-150, 0);
  ctx.bezierCurveTo(-120, -170, 40, -250, 190, -170);
  ctx.bezierCurveTo(120, -150, 90, -90, 150, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(-175, -28, 350, 70, 35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(200, -165, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return h;
}

/** A name or title cut to fit the width at this size. */
function clipTo(ctx: Ctx, s: string, px: number, width: number) {
  ctx.font = `600 ${px}px ${SANS}`;
  setTracking(ctx, -px * 0.025);
  const out = clip(ctx, s, width);
  setTracking(ctx, 0);
  return out;
}

// ── The scenes (content only, over the shared night; `s` = seconds into it, `t` = the video's) ─

// The first frame is the video's cover in Instagram, TikTok and the Photos app: everything is
// there and lit at 0 s, settling a few pixels into place; the parol flares on the third beat.
function intro(ctx: Ctx, r: Recap, s: number, dur: number, t: number) {
  const nudge = (d: number, px: number) => px * (1 - settle((s - d) / 1.2));
  line(ctx, "Pamasko 2026", CX, 340 - nudge(0, 6), 38, { weight: 500, color: MUTE });
  const name = possessive(r.name);
  const px = Math.min(150, fitSize(ctx, name, (p) => `600 ${p}px ${SANS}`, 150, 70, 960));
  line(ctx, name, CX, 505 - nudge(0.05, 12), px);
  line(ctx, "Christmas.", CX, 660 - nudge(0.1, 12), 150, { grad: true, sweep: pass(s, BEAT * 3 - BEAT0, 1.0) });
  if (r.tree) {
    const k = 1 + 0.045 * easeInOut(clamp(s / dur));
    const b = drawHero(ctx, r.tree, 1480, 760 * k);
    const flare = 1 + 0.6 * Math.exp(-Math.max(0, s - (BEAT * 3 - BEAT0)) * 3) * (s > BEAT * 3 - BEAT0 ? 1 : 0);
    parol(ctx, b.starX, b.starY, 90, t, flare);
  }
}

function count(ctx: Ctx, r: Recap, s: number) {
  // up one at a time on the eighth notes (faster when there are many), landing on a beat
  const steps = Math.min(r.count, 8);
  const step = BEAT / 2;
  const tick = Math.min(steps, Math.floor(s / step) + 1);
  const n = tick >= steps ? r.count : Math.max(1, Math.round((tick / steps) * r.count));
  const landed = steps * step;
  const a = rise(s, 0, 0.6);
  const px = Math.min(560, fitSize(ctx, String(r.count), (p) => `700 ${p}px ${SANS}`, 560, 220, 900));
  // a warm light rising behind the number once it lands
  const warm = easeOut(clamp((s - landed) / (BEAT * 2)));
  if (warm > 0)
    faded(ctx, warm * 0.5, () => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(glow("255,190,130"), CX - 520, 820 - 520, 1040, 1040);
      ctx.restore();
    });
  faded(ctx, a.a, () => line(ctx, String(n), CX, 1010 + a.dy, px, { weight: 700, grad: true, sweep: pass(s, landed + BEAT * 0.5, 1.0) }));
  const b = rise(s, 0.4);
  faded(ctx, b.a, () => line(ctx, r.count === 1 ? "gift under your tree." : "gifts under your tree.", CX, 1190 + b.dy, 80));
}

function giftScene(ctx: Ctx, f: Featured, s: number, dur: number) {
  const a = rise(s, 0.05);
  faded(ctx, a.a, () => {
    line(ctx, "A letter from", CX, 330 + a.dy, 40, { weight: 500, color: MUTE });
    const px = Math.min(130, fitSize(ctx, `${f.from}.`, (p) => `600 ${p}px ${SANS}`, 130, 60, 960));
    line(ctx, clipTo(ctx, `${f.from}.`, px, 960), CX, 470 + a.dy, px);
  });
  const g = rise(s, 0.2, 1.1);
  const k = 1 + 0.05 * easeInOut(clamp(s / dur));
  const floor = f.quote ? 1170 : 1320;
  faded(ctx, g.a, () => drawHero(ctx, f.gift, floor + g.dy * 1.5, (f.quote ? 560 : 680) * k, pass(s, 0.75, 0.9), true));
  if (f.quote) {
    ctx.font = `600 62px ${SANS}`;
    setTracking(ctx, -62 * 0.025);
    const lines = wrapLines(ctx, `“${f.quote}”`, 880, 4);
    setTracking(ctx, 0);
    lines.forEach((ln, i) => {
      const q = rise(s, 0.6 + i * (BEAT / 4));
      faded(ctx, q.a, () => line(ctx, ln, CX, 1350 + i * 78 + q.dy, 62));
    });
  }
}

// The names light their tree: it starts in the dark, comes up a little with each friend, and the
// parol blooms on the last one.
function everyone(ctx: Ctx, r: Recap, s: number, t: number) {
  const MAX = 8;
  const many = r.friends.length > MAX;
  const shown = many ? r.friends.slice(0, MAX - 1) : r.friends;
  const rows = shown.length + (many ? 1 : 0);
  const LH = rows > 6 ? 88 : 100;
  const px = rows > 6 ? 68 : 76;
  const step = Math.min(0.3, 1.9 / rows);
  const lit = clamp((s - 0.35) / (step * rows));
  const lastAt = 0.35 + step * (rows - 1);
  const bloom = s > lastAt ? Math.exp(-(s - lastAt) * 2.2) : 0;
  if (r.tree) {
    faded(ctx, 0.25 + 0.75 * lit, () => {
      const b = drawHero(ctx, r.tree!, 660, 330);
      parol(ctx, b.starX, b.starY, 60, t, 0.35 + 0.65 * lit + 1.4 * bloom);
    });
  }
  const top = 900;
  const h = rise(s, 0.05);
  faded(ctx, h.a, () => line(ctx, "With love from", CX, top - 20 + h.dy, 42, { weight: 500, color: MUTE }));
  shown.forEach((nm, i) => {
    const p = rise(s, 0.35 + i * step, 0.7);
    faded(ctx, p.a, () => line(ctx, clipTo(ctx, nm, px, 940), CX, top + 90 + i * LH + p.dy, px));
  });
  if (many) {
    const p = rise(s, 0.35 + shown.length * step, 0.7);
    faded(ctx, p.a, () => line(ctx, `and ${r.friends.length - shown.length} more`, CX, top + 90 + shown.length * LH + p.dy, px, { color: MUTE }));
  }
}

function message(ctx: Ctx, r: Recap, s: number) {
  const n = r.friends.length;
  const who = n === 1 ? r.friends[0] : `${n} people`;
  const text = `${who[0].toUpperCase()}${who.slice(1)} thought of you this Christmas.`;
  ctx.font = `600 100px ${SANS}`;
  setTracking(ctx, -2.5);
  const lines = wrapLines(ctx, text, 920, 4);
  setTracking(ctx, 0);
  const LH = 116;
  const top = 1000 - (lines.length * LH) / 2;
  // one phrase on each beat
  const a = rise(s, 0.05);
  faded(ctx, a.a, () => line(ctx, clipTo(ctx, `${r.first},`, 64, 900), CX, top - 20 + a.dy, 64, { weight: 500, color: MUTE }));
  lines.forEach((ln, i) => {
    const p = rise(s, (i + 1) * BEAT);
    faded(ctx, p.a, () => line(ctx, ln, CX, top + 100 + i * LH + p.dy, 100));
  });
}

function outro(ctx: Ctx, r: Recap, s: number) {
  const m = rise(s, 0.05, 1.0);
  const sw = pass(s, BEAT * 3, 1.0);
  faded(ctx, m.a, () => {
    line(ctx, "Merry", CX, 700 + m.dy, 150, { grad: true, sweep: sw });
    line(ctx, "Christmas.", CX, 855 + m.dy, 150, { grad: true, sweep: pass(s, BEAT * 3 + 0.12, 1.0) });
  });
  const l = rise(s, BEAT, 0.9);
  faded(ctx, l.a, () => {
    line(ctx, "from", CX, 1000 + l.dy, 44, { weight: 500, color: MUTE });
    // the hat drops onto the R on the next beat, one small bounce
    const hp = clamp((s - BEAT * 2) / 0.6);
    const c1 = 1.3, c3 = c1 + 1;
    const fall = hp <= 0 ? 0 : 1 + c3 * Math.pow(hp - 1, 3) + c1 * Math.pow(hp - 1, 2);
    const h = r.logo ? logoWithHat(ctx, r.logo, CX, 1050 + l.dy, 520, true, 60 * (1 - fall), clamp(hp * 4)) : 0;
    line(ctx, "thersvpstudio.com", CX, 1050 + h + 110 + l.dy, 42, { weight: 500, color: MUTE });
  });
}

// ── Putting it together: every scene dissolves softly into the next ─────

/** One frame of the video, `t` seconds in. */
export function drawRecap(ctx: Ctx, r: Recap, t: number) {
  ctx.drawImage(r.bg, 0, 0);
  bokeh(ctx, t);
  const at = r.at;
  type Draw = (s: number) => void;
  let start = 0, end = 0, draw: Draw = () => undefined;
  if (t < at[1]) [start, end, draw] = [at[0], at[1], (s) => intro(ctx, r, s, at[1] - at[0], t)];
  else if (t < at[2]) [start, end, draw] = [at[1], at[2], (s) => count(ctx, r, s)];
  else if (t < at[3]) {
    const per = (at[3] - at[2]) / r.featured.length;
    const i = Math.min(r.featured.length - 1, Math.floor((t - at[2]) / per));
    [start, end, draw] = [at[2] + i * per, at[2] + (i + 1) * per, (s) => giftScene(ctx, r.featured[i], s, per)];
  } else if (t < at[4]) [start, end, draw] = [at[3], at[4], (s) => everyone(ctx, r, s, t)];
  else if (t < at[5]) [start, end, draw] = [at[4], at[5], (s) => message(ctx, r, s)];
  else [start, end, draw] = [at[5], at[6], (s) => outro(ctx, r, s)];
  // out to the night over the last 0.3 s of a scene (never the end card)
  const out = t >= at[5] ? 1 : clamp((end - t) / 0.3);
  faded(ctx, out, () => draw(t - start));
}

// ── The photo ───────────────────────────────────────────────────────────

/** The recap as one story picture: the title, the tree, the count, everyone's names, the sign-off. */
export async function recapPhoto(r: Recap): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = RECAP_W;
  c.height = RECAP_H;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(r.bg, 0, 0);
  bokeh(ctx, 6);
  line(ctx, "Pamasko 2026", CX, 300, 38, { weight: 500, color: MUTE });
  const name = possessive(r.name);
  const px = Math.min(120, fitSize(ctx, `${name} Christmas.`, (p) => `600 ${p}px ${SANS}`, 120, 60, 980));
  ctx.font = `600 ${px}px ${SANS}`;
  setTracking(ctx, -px * 0.025);
  const wName = ctx.measureText(`${name} `).width, wAll = ctx.measureText(`${name} Christmas.`).width;
  setTracking(ctx, 0);
  line(ctx, `${name} `, CX - wAll / 2, 430, px, { align: "left" });
  line(ctx, "Christmas.", CX - wAll / 2 + wName, 430, px, { align: "left", grad: true });
  if (r.tree) {
    const b = drawHero(ctx, r.tree, 1150, 620);
    parol(ctx, b.starX, b.starY, 74, BEAT0 + BEAT * 0.3);
  }
  line(ctx, `${r.count} ${r.count === 1 ? "gift" : "gifts"} under my tree.`, CX, 1340, 64);
  ctx.font = `500 40px ${SANS}`;
  const names = wrapLines(ctx, `From ${r.friends.length > 1 ? `${r.friends.slice(0, -1).join(", ")} and ${r.friends[r.friends.length - 1]}` : r.friends[0] ?? ""}`, 900, 3);
  names.forEach((ln, i) => line(ctx, ln, CX, 1420 + i * 56, 40, { weight: 500, color: MUTE }));
  if (r.logo) logoWithHat(ctx, r.logo, CX, 1420 + names.length * 56 + 50, 240);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("no picture"))), "image/png"));
}

// ── The video ───────────────────────────────────────────────────────────

/** AAC frames out of an ADTS file (each frame is 1024 samples). */
function adtsFrames(buf: ArrayBuffer): Uint8Array[] {
  const b = new Uint8Array(buf);
  const out: Uint8Array[] = [];
  let i = 0;
  while (i + 7 <= b.length) {
    if (b[i] !== 0xff || (b[i + 1] & 0xf0) !== 0xf0) {
      i++;
      continue;
    }
    const noCrc = b[i + 1] & 1;
    const len = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5);
    const hl = noCrc ? 7 : 9;
    if (len < hl || i + len > b.length) break;
    out.push(b.slice(i + hl, i + len));
    i += len;
  }
  return out;
}

const MUSIC = "/pamasko/recap.aac";

async function pickCodec(): Promise<{ codec: string; bitrate: number } | null> {
  if (typeof VideoEncoder === "undefined") return null;
  for (const codec of ["avc1.640028", "avc1.4d0028", "avc1.42e028"]) {
    try {
      // 8 Mbps where the phone can: dark gradients band and block at less
      for (const bitrate of [8_000_000, 6_000_000]) {
        const s = await VideoEncoder.isConfigSupported({ codec, width: RECAP_W, height: RECAP_H, bitrate, framerate: FPS });
        if (s.supported) return { codec, bitrate };
      }
    } catch {
      // try the next
    }
  }
  return null;
}

export class Cancelled extends Error {}

/** The 25-second MP4. `onProgress` gets 0..1; `cancel()` returning true stops it. */
export async function recapVideo(r: Recap, onProgress: (p: number) => void, cancel: () => boolean = () => false): Promise<File> {
  const picked = await pickCodec();
  if (!picked) return recordRealtime(r, onProgress, cancel);
  const { codec, bitrate } = picked;
  const canvas = document.createElement("canvas");
  canvas.width = RECAP_W;
  canvas.height = RECAP_H;
  const ctx = canvas.getContext("2d")!;
  const music = await fetch(MUSIC).then((x) => (x.ok ? x.arrayBuffer() : null)).catch(() => null);
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: "avc", width: RECAP_W, height: RECAP_H, frameRate: FPS },
    ...(music ? { audio: { codec: "aac" as const, numberOfChannels: 2, sampleRate: 44100 } } : {}),
    fastStart: "in-memory",
    firstTimestampBehavior: "offset",
  });
  let failed: unknown = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => (failed = e),
  });
  encoder.configure({ codec, width: RECAP_W, height: RECAP_H, bitrate, framerate: FPS, avc: { format: "avc" } });
  for (let i = 0; i < FRAMES; i++) {
    if (cancel()) {
      encoder.close();
      throw new Cancelled();
    }
    if (failed) throw failed;
    drawRecap(ctx, r, i / FPS);
    const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    encoder.encode(frame, { keyFrame: i % 90 === 0 });
    frame.close();
    while (encoder.encodeQueueSize > 4) await new Promise((res) => setTimeout(res, 2));
    if (i % 6 === 0) {
      onProgress(i / FRAMES);
      await new Promise((res) => setTimeout(res, 0));
    }
  }
  await encoder.flush();
  encoder.close();
  if (failed) throw failed;
  if (music) {
    const frames = adtsFrames(music);
    const dur = (1024 / 44100) * 1e6;
    frames.forEach((f, i) => {
      const ts = Math.round(i * dur);
      if (ts >= RECAP_SECONDS * 1e6) return;
      muxer.addAudioChunkRaw(f, "key", ts, Math.round(dur), i === 0 ? { decoderConfig: { codec: "mp4a.40.2", numberOfChannels: 2, sampleRate: 44100, description: new Uint8Array([0x12, 0x10]) } } : undefined);
    });
  }
  muxer.finalize();
  onProgress(1);
  return new File([target.buffer], "my-christmas-recap.mp4", { type: "video/mp4" });
}

/** No WebCodecs: play the recap on a canvas and record it as it goes (25 seconds). */
async function recordRealtime(r: Recap, onProgress: (p: number) => void, cancel: () => boolean): Promise<File> {
  if (typeof MediaRecorder === "undefined") throw new Error("This phone can't make videos.");
  const canvas = document.createElement("canvas");
  canvas.width = RECAP_W;
  canvas.height = RECAP_H;
  const ctx = canvas.getContext("2d")!;
  drawRecap(ctx, r, 0);
  const stream = canvas.captureStream(FPS);
  let ac: AudioContext | null = null;
  let src: AudioBufferSourceNode | null = null;
  try {
    const buf = await fetch(MUSIC).then((x) => x.arrayBuffer());
    ac = new AudioContext();
    // made after awaits, outside the tap: browsers start it suspended, and a silent suspended
    // track stalls the recorder (a 0.8 s video). Not running: a video without music instead.
    await ac.resume().catch(() => undefined);
    if (ac.state !== "running") throw new Error("audio suspended");
    const audio = await ac.decodeAudioData(buf);
    const dest = ac.createMediaStreamDestination();
    src = ac.createBufferSource();
    src.buffer = audio;
    src.connect(dest);
    dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
  } catch {
    // no music, still a video
    void ac?.close();
    ac = null;
    src = null;
  }
  // H.264 first, named exactly: a plain "video/mp4" in Chrome is VP9 in an .mp4, which iPhones and Instagram refuse
  const type = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1,opus", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
  const rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 8_000_000 });
  const parts: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const done = new Promise<void>((res) => (rec.onstop = () => res()));
  rec.start(500);
  src?.start();
  const t0 = performance.now();
  await new Promise<void>((res, rej) => {
    const tick = () => {
      if (cancel()) return rej(new Cancelled());
      const t = (performance.now() - t0) / 1000;
      if (t >= RECAP_SECONDS) return res();
      drawRecap(ctx, r, t);
      onProgress(t / RECAP_SECONDS);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }).finally(() => {
    rec.stop();
    src?.stop();
    void ac?.close();
  });
  await done;
  const mime = (rec.mimeType || type || "video/webm").split(";")[0];
  onProgress(1);
  return new File(parts, `my-christmas-recap.${mime.includes("mp4") ? "mp4" : "webm"}`, { type: mime });
}
