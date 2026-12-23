// The Christmas recap: a 25-second story video (and a story photo) of the gifts someone got, made on
// their own phone after they open them. Paper white and navy like The RSVP Studio, with Christmas
// on top: string lights, snow, confetti, each friend's own gift box popping open, and an end card
// "Merry Christmas from The RSVP Studio".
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

const INK = "#000727";
const INDIGO = "#25265e";
const SLATE = "#6b6b7c";
const RUBY = "#c8343f";
const SANS = '"Inter", -apple-system, system-ui, sans-serif';
const SERIF = '"Lora", Georgia, serif';
const FESTIVE = ["#d64545", "#e8b04a", "#2f8a5b", "#25265e", "#f2a6b8", "#7fb7d9"];
const CHIP_TINTS = ["#fde2e4", "#fff1c9", "#dcefe2", "#e3e4f7", "#fbe3d3", "#dcecf6"];
const BULBS = ["#e5484d", "#f5b83d", "#3fae6a", "#5b8def", "#f28cb1"];

// ── What goes in ────────────────────────────────────────────────────────

interface Featured {
  from: string;
  quote: string | null;
  gift: HTMLCanvasElement;
  tint: string;
}

export interface Recap {
  name: string;
  first: string;
  count: number;
  friends: string[];
  featured: Featured[];
  tree: HTMLCanvasElement | null;
  logo: HTMLCanvasElement | null;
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
    ['600 150px "Lora"', 'italic 500 150px "Lora"', 'italic 600 150px "Lora"', '500 40px "Inter"', '600 40px "Inter"', '700 60px "Inter"', '800 200px "Inter"'].map((f) =>
      document.fonts.load(f),
    ),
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

/** The RSVP Studio logotype in navy. */
async function logo(): Promise<HTMLCanvasElement | null> {
  const img = await loadImage("/brand/logotype-dark.png");
  if (!img) return null;
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = INK;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

/** The tree still with its padding faded out, once (drawing it faded every frame would be slow). */
function fadedTree(still: HTMLCanvasElement): HTMLCanvasElement {
  const padT = Number(still.dataset.padTop || 0);
  const padB = Number(still.dataset.padBottom || 0);
  const c = document.createElement("canvas");
  c.width = still.width;
  c.height = still.height;
  const g = c.getContext("2d")!;
  g.drawImage(still, 0, 0);
  g.globalCompositeOperation = "destination-in";
  const fade = g.createLinearGradient(0, 0, 0, c.height);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(Math.min(0.5, padT / c.height || 0.12), "rgba(0,0,0,1)");
  fade.addColorStop(Math.max(0.5, 1 - (padB / c.height || 0.08)), "rgba(0,0,0,1)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, c.width, c.height);
  c.dataset.padTop = String(padT);
  c.dataset.padBottom = String(padB);
  return c;
}

/** A flat box, for phones that can't draw the 3D gifts. */
function flatGift(color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 720;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(60,40,20,0.12)";
  g.beginPath();
  g.ellipse(360, 610, 230, 40, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(150, 300, 420, 300, 24);
  g.fill();
  g.fillStyle = color;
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
  const [lg] = await Promise.all([logo(), fonts()]);
  const names: string[] = [];
  const seen = new Set<string>();
  for (const l of o.letters) {
    const k = l.from.trim().toLowerCase();
    if (!seen.has(k)) (seen.add(k), names.push(l.from.trim()));
  }
  const featured: Featured[] = chosen.map((l, i) => ({
    from: l.from.trim(),
    quote: o.quotes ? snippet(l.message) : null,
    gift: boxes[i] ?? flatGift(tintOf(l.wrap)),
    tint: tintOf(l.wrap),
  }));
  // scene lengths, then stretched to fill exactly 25 seconds
  const per = featured.length ? 3.6 : 0;
  const base = [2.6, 2.8, per * featured.length, 3.0, 2.6, 2.8];
  const k = RECAP_SECONDS / base.reduce((a, b) => a + b, 0);
  const at = [0];
  for (const b of base) at.push(at[at.length - 1] + b * k);
  return {
    name: o.name.trim(),
    first: o.name.trim().split(/\s+/)[0] || o.name.trim(),
    count: o.letters.length,
    friends: names,
    featured,
    tree: o.still ? fadedTree(o.still) : null,
    logo: lg,
    at,
  };
}

// ── Little helpers ──────────────────────────────────────────────────────

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const back = (x: number) => {
  const c1 = 1.70158 * 1.15, c3 = c1 + 1;
  const t = clamp(x);
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
/** Deterministic noise, so every render of the same recap looks the same. */
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** In and out of a scene: 0 → 1 over `fade` seconds at the start, 1 → 0 at the end. */
const presence = (s: number, dur: number, fadeIn = 0.35, fadeOut = 0.3) => clamp(s / fadeIn) * clamp((dur - s) / fadeOut);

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

function wrapLines(ctx: Ctx, s: string, width: number, maxLines: number): string[] {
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
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/[,.;:!?…\s]*$/, "") + "…";
    return kept;
  }
  return lines;
}

function capsule(ctx: Ctx, cx: number, y: number, s: string, o: { solid?: boolean; size?: number; tint?: string; color?: string } = {}) {
  const size = o.size ?? 34;
  ctx.font = `600 ${size}px ${SANS}`;
  const h = size * 2.3;
  const w = ctx.measureText(s).width + size * 2.1;
  ctx.save();
  if (o.solid) {
    ctx.shadowColor = "rgba(0, 7, 39, 0.25)";
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 14;
  }
  ctx.fillStyle = o.tint ?? (o.solid ? INK : "rgba(0, 7, 39, 0.06)");
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, y, w, h, h / 2);
  ctx.fill();
  ctx.restore();
  ctx.font = `600 ${size}px ${SANS}`;
  ctx.fillStyle = o.color ?? (o.solid ? "#ffffff" : SLATE);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s, cx, y + h / 2 + 2);
  ctx.textBaseline = "alphabetic";
  return h;
}

function heart(ctx: Ctx, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 32, size / 32);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-16, -2, -16, -18, -6, -18);
  ctx.bezierCurveTo(-2, -18, 0, -14, 0, -12);
  ctx.bezierCurveTo(0, -14, 2, -18, 6, -18);
  ctx.bezierCurveTo(16, -18, 16, -2, 0, 10);
  ctx.fill();
  ctx.restore();
}

function sparkle(ctx: Ctx, x: number, y: number, r: number, color: string, a: number) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

// ── The backdrop: paper, string lights, snow ────────────────────────────

function paper(ctx: Ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, RECAP_H);
  g.addColorStop(0, "#fffdf8");
  g.addColorStop(1, "#f6f3ec");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, RECAP_W, RECAP_H);
  const glow = ctx.createRadialGradient(CX, 760, 40, CX, 760, 820);
  glow.addColorStop(0, "rgba(255, 214, 140, 0.22)");
  glow.addColorStop(1, "rgba(255, 214, 140, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, RECAP_W, RECAP_H);
}

/** Two swags of fairy lights across the top, twinkling. */
function lights(ctx: Ctx, t: number) {
  const swags = [
    [-40, 150, 560, 150, 250],
    [520, 150, 1120, 150, 250],
  ];
  let n = 0;
  for (const [x0, y0, x1, y1, sag] of swags) {
    const cx = (x0 + x1) / 2, cy = y0 + (sag - y0) * 1.6;
    ctx.strokeStyle = "rgba(37, 38, 94, 0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
    for (let i = 1; i < 9; i++, n++) {
      const u = i / 9;
      const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1;
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1;
      const c = BULBS[n % BULBS.length];
      const tw = 0.55 + 0.45 * Math.sin(t * 2.6 + n * 1.7);
      const glow = ctx.createRadialGradient(x, y + 18, 0, x, y + 18, 46);
      glow.addColorStop(0, c + "88");
      glow.addColorStop(1, c + "00");
      ctx.globalAlpha = tw;
      ctx.fillStyle = glow;
      ctx.fillRect(x - 46, y - 28, 92, 92);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#3b3d6b";
      ctx.fillRect(x - 6, y - 2, 12, 10);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(x, y + 20, 10, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.4 * tw})`;
      ctx.beginPath();
      ctx.ellipse(x - 3, y + 14, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function snow(ctx: Ctx, t: number, amount = 40) {
  ctx.lineCap = "round";
  for (let i = 0; i < amount; i++) {
    const r = 7 + rnd(i) * 13;
    const speed = 45 + rnd(i + 99) * 60;
    const x = rnd(i + 7) * RECAP_W + Math.sin(t * 0.9 + i) * 24;
    const y = ((rnd(i + 31) * 2100 + t * speed) % 2100) - 90;
    const spin = t * (0.4 + rnd(i + 3)) + i;
    ctx.strokeStyle = `rgba(143, 168, 226, ${0.3 + rnd(i + 5) * 0.35})`;
    ctx.lineWidth = r > 14 ? 3.5 : 2.5;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = spin + (k * Math.PI) / 3;
      const ca = Math.cos(a), sa = Math.sin(a);
      ctx.moveTo(x, y);
      ctx.lineTo(x + ca * r, y + sa * r);
      if (r > 10) {
        // the little branches that make it a snowflake
        const bx = x + ca * r * 0.58, by = y + sa * r * 0.58, b = r * 0.32;
        for (const d of [-0.75, 0.75]) {
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a + d) * b, by + Math.sin(a + d) * b);
        }
      }
    }
    ctx.stroke();
  }
}

/** A burst of confetti from (x, y), `s` seconds after it went off. */
function confetti(ctx: Ctx, x: number, y: number, s: number, seed: number, count = 46) {
  if (s < 0 || s > 2.2) return;
  for (let i = 0; i < count; i++) {
    const a = rnd(seed + i) * Math.PI * 2;
    const v = 520 + rnd(seed + i + 50) * 760;
    const px = x + Math.cos(a) * v * s * 0.9;
    const py = y + Math.sin(a) * v * s * 0.7 - 260 * s + 900 * s * s;
    const rot = rnd(seed + i + 9) * 6 + s * (4 + rnd(seed + i) * 6);
    ctx.save();
    ctx.globalAlpha *= clamp(1.4 - s * 0.7);
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.fillStyle = FESTIVE[(seed + i) % FESTIVE.length];
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    } else ctx.fillRect(-11, -6, 22, 12);
    ctx.restore();
  }
}

function drawTree(ctx: Ctx, tree: HTMLCanvasElement, top: number, bandH: number, scale = 1) {
  const padT = Number(tree.dataset.padTop || 0);
  const padB = Number(tree.dataset.padBottom || 0);
  const s = (bandH / (tree.height - padT - padB)) * scale;
  const w = tree.width * s, h = tree.height * s;
  const bottom = top + bandH;
  ctx.drawImage(tree, CX - w / 2, bottom + padB * s - h, w, h);
}

/** The logotype with a little Santa hat on the R. */
function logoWithHat(ctx: Ctx, logo: HTMLCanvasElement, cx: number, y: number, width: number, hat = true) {
  const h = (width * logo.height) / logo.width;
  const x = cx - width / 2;
  ctx.drawImage(logo, x, y, width, h);
  if (!hat) return h;
  const k = width / 2066;
  // over the top of the R (its top sits at ~195 in the 2066-wide logo)
  const hx = x + 170 * k, hy = y + 205 * k;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.28);
  ctx.scale(k, k);
  ctx.fillStyle = RUBY;
  ctx.beginPath();
  ctx.moveTo(-150, 0);
  ctx.bezierCurveTo(-120, -170, 40, -250, 190, -170);
  ctx.bezierCurveTo(120, -150, 90, -90, 150, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "rgba(0,7,39,0.08)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-175, -28, 350, 70, 35);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(200, -165, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  return h;
}

function brandFooter(ctx: Ctx, logo: HTMLCanvasElement | null, a: number) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a * 0.8;
  if (logo) logoWithHat(ctx, logo, CX, 1716, 150, false);
  else text(ctx, "The RSVP Studio", CX, 1760, `600 30px ${SANS}`, SLATE);
  ctx.restore();
}

// ── The scenes ──────────────────────────────────────────────────────────

// The first frame is the video's cover in Instagram, TikTok and the Photos app: the title and the
// tree are already there at 0 s (no fade in), and each line just settles a few pixels into place.
function intro(ctx: Ctx, r: Recap, s: number, dur: number) {
  const a = clamp((dur - s) / 0.35);
  ctx.save();
  ctx.globalAlpha = a;
  const settle = (d: number, px: number) => px * (1 - easeOut(clamp((s - d) / 0.9)));
  text(ctx, "Pamasko", CX, 330 - settle(0, 8), `italic 500 54px ${SERIF}`, INDIGO);
  const title = `${possessive(r.name)}`;
  const { px, s: shown } = fitClip(ctx, title, (p) => `600 ${p}px ${SERIF}`, 150, 72, 940);
  text(ctx, shown, CX, 480 - settle(0.08, 12), `600 ${px}px ${SERIF}`, INK, { tracking: -2 });
  text(ctx, "Christmas", CX, 620 - settle(0.16, 12), `italic 500 140px ${SERIF}`, RUBY, { tracking: -2 });
  capsule(ctx, CX, 670 - settle(0.24, 8), "2026 recap");
  ctx.restore();
}

function treeLayer(ctx: Ctx, r: Recap, t: number) {
  if (!r.tree) return;
  const start = r.at[0], end = r.at[2];
  if (t < start || t > end) return;
  const s = t - start;
  const rise = easeOut(clamp(s / 1.1)); // there from the first frame (the cover), settling up a little
  const out = clamp((end - t) / 0.4);
  // the tree sits lower in the intro (under the title), then rises a little for the count
  const lift = easeInOut(clamp((t - r.at[1] + 0.2) / 0.7));
  ctx.save();
  ctx.globalAlpha = out;
  const top = 820 - 60 * lift + 36 * (1 - rise);
  drawTree(ctx, r.tree, top, 760, 0.9 + 0.1 * rise + 0.04 * lift);
  ctx.restore();
}

function count(ctx: Ctx, r: Recap, s: number, dur: number) {
  const a = presence(s, dur, 0.35, 0.35);
  ctx.save();
  ctx.globalAlpha = a;
  const n = Math.round(easeOut(clamp(s / 1.2)) * r.count);
  const bounce = 1 + 0.12 * Math.max(0, Math.sin(clamp((s - 1.2) / 0.35) * Math.PI));
  ctx.save();
  ctx.translate(CX, 470);
  ctx.scale(bounce, bounce);
  text(ctx, String(n), 0, 0, `800 260px ${SANS}`, INK, { tracking: -8 });
  ctx.restore();
  text(ctx, r.count === 1 ? "gift under your tree" : "gifts under your tree", CX, 580, `italic 500 64px ${SERIF}`, INDIGO);
  const f = r.friends.length;
  ctx.globalAlpha = a * clamp((s - 1.1) / 0.4);
  capsule(ctx, CX, 1560, `from ${f} ${f === 1 ? "friend" : "friends"} ♥`, { size: 38, tint: "#fde2e4", color: RUBY });
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = a;
  confetti(ctx, CX, 430, s - 1.2, 11, 60);
  ctx.restore();
}

function giftScene(ctx: Ctx, r: Recap, f: Featured, i: number, s: number, dur: number) {
  const a = presence(s, dur, 0.25, 0.3);
  ctx.save();
  ctx.globalAlpha = a;
  // a soft halo in the paper's colour
  const halo = ctx.createRadialGradient(CX, 860, 20, CX, 860, 520);
  halo.addColorStop(0, f.tint + "33");
  halo.addColorStop(1, f.tint + "00");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 300, RECAP_W, 1200);

  capsule(ctx, CX, 290, r.featured.length > 1 ? `Gift ${i + 1}` : "A gift for you", { size: 32 });

  // drop in, wiggle, pop, then move up to make room for the letter
  const drop = back(clamp(s / 0.5));
  const wig = s > 0.45 && s < 0.8 ? Math.sin((s - 0.45) * 50) * 0.06 * (1 - (s - 0.45) / 0.35) : 0;
  const up = easeOut(clamp((s - 0.8) / 0.45));
  const size = 600 - 210 * up;
  const cy = -300 + (900 + 300) * drop - 290 * up;
  ctx.save();
  ctx.translate(CX, cy);
  ctx.rotate(wig);
  ctx.drawImage(f.gift, -size / 2, -size / 2, size, size);
  ctx.restore();
  confetti(ctx, CX, cy - size * 0.2, s - 0.8, 100 + i * 13, 52);
  for (let k = 0; k < 6; k++) {
    const p = clamp((s - 0.85 - k * 0.05) / 0.7);
    if (p <= 0 || p >= 1) continue;
    const ang = (k / 6) * Math.PI * 2 + i;
    sparkle(ctx, CX + Math.cos(ang) * (200 + 160 * p), cy + Math.sin(ang) * (160 + 120 * p), 26 * (1 - p) + 6, "#f5b83d", 1 - p);
  }

  // the letter
  const cardIn = easeOut(clamp((s - 0.85) / 0.45));
  if (cardIn > 0) {
    const w = 900, x = CX - w / 2;
    ctx.font = `italic 500 54px ${SERIF}`;
    const lines = f.quote ? wrapLines(ctx, `“${f.quote}”`, w - 140, 5) : [];
    const h = f.quote ? 190 + lines.length * 74 : 250;
    const y = 880 + 220 * (1 - cardIn);
    ctx.save();
    ctx.globalAlpha = a * cardIn;
    ctx.translate(CX, y + h / 2);
    ctx.rotate((1 - cardIn) * -0.06 - 0.012);
    ctx.translate(-CX, -(y + h / 2));
    ctx.shadowColor = "rgba(0, 7, 39, 0.16)";
    ctx.shadowBlur = 60;
    ctx.shadowOffsetY = 24;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 56);
    ctx.fill();
    ctx.shadowColor = "transparent";
    // a ribbon tab on the card in the gift's colour
    ctx.fillStyle = f.tint;
    ctx.beginPath();
    ctx.roundRect(CX - 60, y - 14, 120, 28, 14);
    ctx.fill();
    const from = fitClip(ctx, `From ${f.from}`, (p) => `700 ${p}px ${SANS}`, 44, 30, w - 100);
    text(ctx, from.s, CX, y + 100, `700 ${from.px}px ${SANS}`, INDIGO);
    if (f.quote) {
      lines.forEach((ln, k) => text(ctx, ln, CX, y + 186 + k * 74, `italic 500 54px ${SERIF}`, INK));
    } else {
      text(ctx, "wrote you a letter 💌", CX, y + 180, `italic 500 54px ${SERIF}`, INK);
    }
    ctx.restore();
  }
  ctx.restore();
}

function everyone(ctx: Ctx, r: Recap, s: number, dur: number) {
  const a = presence(s, dur, 0.3, 0.3);
  ctx.save();
  ctx.globalAlpha = a;
  text(ctx, "Under your tree,", CX, 430, `italic 500 70px ${SERIF}`, INDIGO);
  text(ctx, "love from", CX, 530, `600 92px ${SERIF}`, INK, { tracking: -1 });
  // name chips, wrapped and centred, popping in one after another
  const MAX_ROWS = 7, W = 940, H = 104, GAP = 18;
  ctx.font = `600 44px ${SANS}`;
  const widths = r.friends.map((n) => ctx.measureText(n).width + 84);
  const rows: number[][] = [];
  let row: number[] = [], rw = 0, i = 0;
  for (; i < r.friends.length; i++) {
    const w = Math.min(widths[i], W);
    if (row.length && rw + GAP + w > W) {
      rows.push(row);
      if (rows.length === MAX_ROWS) break;
      row = [];
      rw = 0;
    }
    row.push(i);
    rw += (row.length > 1 ? GAP : 0) + w;
  }
  if (rows.length < MAX_ROWS && row.length) rows.push(row);
  const shown = rows.flat();
  const more = r.friends.length - shown.length + 1; // the last chip becomes "+N more", so its name counts too
  if (shown.length < r.friends.length) {
    // the last chip says how many more
    const last = rows[rows.length - 1];
    last[last.length - 1] = -more;
  }
  const step = Math.min(0.1, 1.5 / Math.max(1, shown.length));
  const top = 640;
  let k = 0;
  rows.forEach((rw2, ri) => {
    const ws = rw2.map((ix) => (ix < 0 ? (ctx.measureText(`+${-ix} more`).width + 84) : Math.min(widths[ix], W)));
    const total = ws.reduce((p, q) => p + q, 0) + GAP * (ws.length - 1);
    let x = CX - total / 2;
    rw2.forEach((ix, ci) => {
      const label = ix < 0 ? `+${-ix} more` : r.friends[ix];
      const p = back(clamp((s - 0.35 - k * step) / 0.4));
      const w = ws[ci];
      const y = top + ri * (H + GAP);
      if (p > 0) {
        ctx.save();
        ctx.translate(x + w / 2, y + H / 2);
        ctx.scale(p, p);
        ctx.fillStyle = ix < 0 ? "rgba(0,7,39,0.06)" : CHIP_TINTS[(ix + 2) % CHIP_TINTS.length];
        ctx.beginPath();
        ctx.roundRect(-w / 2, -H / 2, w, H, H / 2);
        ctx.fill();
        ctx.font = `600 44px ${SANS}`;
        ctx.fillStyle = ix < 0 ? SLATE : INK;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        let lbl = label;
        while (ctx.measureText(lbl).width > w - 60 && lbl.length > 2) lbl = lbl.slice(0, -2) + "…";
        ctx.fillText(lbl, 0, 3);
        ctx.textBaseline = "alphabetic";
        ctx.restore();
      }
      x += w + GAP;
      k++;
    });
  });
  ctx.restore();
}

function message(ctx: Ctx, r: Recap, s: number, dur: number) {
  const a = presence(s, dur, 0.35, 0.35);
  ctx.save();
  ctx.globalAlpha = a;
  // hearts floating up
  for (let i = 0; i < 14; i++) {
    const p = (s * (0.22 + rnd(i) * 0.18) + rnd(i + 3)) % 1;
    const x = 120 + rnd(i + 8) * 840 + Math.sin(s * 2 + i) * 20;
    const y = 1500 - p * 1200;
    ctx.save();
    ctx.globalAlpha = a * Math.sin(p * Math.PI) * 0.55;
    heart(ctx, x, y, 26 + rnd(i + 2) * 26, i % 2 ? "#f28cb1" : "#e5484d");
    ctx.restore();
  }
  const pop = (d: number) => easeOut(clamp((s - d) / 0.5));
  ctx.globalAlpha = a * pop(0.1);
  text(ctx, `${r.first},`, CX, 700 + 24 * (1 - pop(0.1)), `italic 500 84px ${SERIF}`, INDIGO);
  const n = r.friends.length;
  const who = n === 1 ? r.friends[0] : `${n} people`;
  const line = `${who[0].toUpperCase()}${who.slice(1)} thought of you this Christmas.`;
  ctx.font = `600 96px ${SERIF}`;
  const lines = wrapLines(ctx, line, 900, 4);
  ctx.globalAlpha = a * pop(0.35);
  lines.forEach((ln, i) => text(ctx, ln, CX, 840 + i * 116 + 24 * (1 - pop(0.35)), `600 96px ${SERIF}`, INK, { tracking: -1 }));
  ctx.globalAlpha = a * pop(0.9);
  text(ctx, "Every letter is yours to keep.", CX, 860 + lines.length * 116 + 30, `500 42px ${SANS}`, SLATE);
  ctx.restore();
}

function outro(ctx: Ctx, r: Recap, s: number, dur: number) {
  const a = clamp(s / 0.4);
  ctx.save();
  ctx.globalAlpha = a;
  const pop = (d: number) => back(clamp((s - d) / 0.55));
  ctx.save();
  ctx.translate(CX, 620);
  const p1 = pop(0.05);
  ctx.scale(0.8 + 0.2 * p1, 0.8 + 0.2 * p1);
  ctx.globalAlpha = a * clamp(p1);
  text(ctx, "Merry", 0, 0, `italic 500 170px ${SERIF}`, RUBY, { tracking: -3 });
  text(ctx, "Christmas", 0, 170, `italic 500 170px ${SERIF}`, RUBY, { tracking: -3 });
  ctx.restore();
  ctx.globalAlpha = a * clamp(pop(0.45));
  text(ctx, "from", CX, 930, `500 44px ${SANS}`, SLATE);
  if (r.logo) {
    ctx.save();
    const p = pop(0.6);
    ctx.globalAlpha = a * clamp(p);
    ctx.translate(CX, 1100);
    ctx.scale(0.85 + 0.15 * p, 0.85 + 0.15 * p);
    ctx.translate(-CX, -1100);
    logoWithHat(ctx, r.logo, CX, 980, 560);
    ctx.restore();
  } else {
    text(ctx, "The RSVP Studio", CX, 1080, `600 96px ${SERIF}`, INK);
  }
  ctx.globalAlpha = a * clamp((s - 1.0) / 0.4);
  capsule(ctx, CX, 1370, "thersvpstudio.com", { solid: true, size: 38 });
  ctx.restore();
  ctx.save();
  confetti(ctx, CX, 560, s - 0.15, 400, 70);
  confetti(ctx, 200, 1100, s - 0.5, 470, 30);
  confetti(ctx, 880, 1100, s - 0.55, 530, 30);
  ctx.restore();
}

/** One frame of the video, `t` seconds in. */
export function drawRecap(ctx: Ctx, r: Recap, t: number) {
  const at = r.at;
  paper(ctx);
  snow(ctx, t, t > at[5] ? 56 : 40);
  treeLayer(ctx, r, t);
  if (t < at[1]) intro(ctx, r, t - at[0], at[1] - at[0]);
  else if (t < at[2]) count(ctx, r, t - at[1], at[2] - at[1]);
  else if (t < at[3]) {
    const per = (at[3] - at[2]) / r.featured.length;
    const i = Math.min(r.featured.length - 1, Math.floor((t - at[2]) / per));
    giftScene(ctx, r, r.featured[i], i, t - at[2] - i * per, per);
  } else if (t < at[4]) everyone(ctx, r, t - at[3], at[4] - at[3]);
  else if (t < at[5]) message(ctx, r, t - at[4], at[5] - at[4]);
  else outro(ctx, r, t - at[5], at[6] - at[5]);
  lights(ctx, t);
  brandFooter(ctx, r.logo, t < at[5] ? clamp((t - 0.6) / 0.5) * clamp((at[5] - t) / 0.3) : 0);
}

// ── The photo ───────────────────────────────────────────────────────────

/** The recap as one story picture: the tree, the count, everyone's names, and the RSVP Studio sign-off. */
export async function recapPhoto(r: Recap): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = RECAP_W;
  c.height = RECAP_H;
  const ctx = c.getContext("2d")!;
  paper(ctx);
  snow(ctx, 3.3);
  lights(ctx, 1.2);
  text(ctx, "Pamasko", CX, 320, `italic 500 50px ${SERIF}`, INDIGO);
  const title = `${possessive(r.name)} Christmas`;
  const { px, s: shownTitle } = fitClip(ctx, title, (p) => `600 ${p}px ${SERIF}`, 112, 56, 960);
  text(ctx, shownTitle, CX, 440, `600 ${px}px ${SERIF}`, INK, { tracking: -1.5 });
  if (r.tree) drawTree(ctx, r.tree, 520, 600);
  const f = r.friends.length;
  text(ctx, `${r.count} ${r.count === 1 ? "gift" : "gifts"} from ${f} ${f === 1 ? "friend" : "friends"}`, CX, 1230, `700 60px ${SANS}`, INK, { tracking: -1 });
  // names, two rows at most
  ctx.font = `600 38px ${SANS}`;
  const H = 84, GAP = 14, W = 960;
  const rows: string[][] = [[]];
  let rw = 0;
  let used = 0;
  for (const name of r.friends) {
    const n = clip(ctx, name, W - 64);
    const w = ctx.measureText(n).width + 64;
    if (rows[rows.length - 1].length && rw + GAP + w > W) {
      if (rows.length === 2) break;
      rows.push([]);
      rw = 0;
    }
    rows[rows.length - 1].push(n);
    rw += (rows[rows.length - 1].length > 1 ? GAP : 0) + w;
    used++;
  }
  if (used < r.friends.length) {
    const last = rows[rows.length - 1];
    last[last.length - 1] = `+${r.friends.length - used + 1} more`;
  }
  rows.forEach((row, ri) => {
    const ws = row.map((n) => ctx.measureText(n).width + 64);
    let x = CX - (ws.reduce((p, q) => p + q, 0) + GAP * (ws.length - 1)) / 2;
    row.forEach((n, ci) => {
      const y = 1280 + ri * (H + GAP);
      ctx.fillStyle = n.startsWith("+") ? "rgba(0,7,39,0.06)" : CHIP_TINTS[(ri * 5 + ci + 2) % CHIP_TINTS.length];
      ctx.beginPath();
      ctx.roundRect(x, y, ws[ci], H, H / 2);
      ctx.fill();
      ctx.font = `600 38px ${SANS}`;
      ctx.fillStyle = n.startsWith("+") ? SLATE : INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(n, x + ws[ci] / 2, y + H / 2 + 2);
      ctx.textBaseline = "alphabetic";
      x += ws[ci] + GAP;
    });
  });
  text(ctx, "Merry Christmas from", CX, 1530, `italic 500 50px ${SERIF}`, RUBY);
  if (r.logo) logoWithHat(ctx, r.logo, CX, 1560, 300);
  else text(ctx, "The RSVP Studio", CX, 1620, `600 60px ${SERIF}`, INK);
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

async function pickCodec(): Promise<string | null> {
  if (typeof VideoEncoder === "undefined") return null;
  for (const codec of ["avc1.640028", "avc1.4d0028", "avc1.42e028"]) {
    try {
      const s = await VideoEncoder.isConfigSupported({ codec, width: RECAP_W, height: RECAP_H, bitrate: 4_500_000, framerate: FPS });
      if (s.supported) return codec;
    } catch {
      // try the next
    }
  }
  return null;
}

export class Cancelled extends Error {}

/** The 25-second MP4. `onProgress` gets 0..1; `cancel()` returning true stops it. */
export async function recapVideo(r: Recap, onProgress: (p: number) => void, cancel: () => boolean = () => false): Promise<File> {
  const codec = await pickCodec();
  if (!codec) return recordRealtime(r, onProgress, cancel);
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
  encoder.configure({ codec, width: RECAP_W, height: RECAP_H, bitrate: 4_500_000, framerate: FPS, avc: { format: "avc" } });
  for (let i = 0; i < FRAMES; i++) {
    if (cancel()) {
      encoder.close();
      throw new Cancelled();
    }
    if (failed) throw failed;
    drawRecap(ctx, r, i / FPS);
    const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    encoder.encode(frame, { keyFrame: i % 60 === 0 });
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
  const rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 4_500_000 });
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
