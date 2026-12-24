// The Instagram / Facebook story (1080×1920), drawn in the browser from the live 3D scene, so it's
// the person's own tree with their own gifts under it. The layout keeps clear of what the apps lay
// over a story (the top ~230px: progress bar and name; the bottom ~300px: the reply bar) and leaves
// an empty band under the name for the link sticker people paste the link into.
//
// The same tree's still also makes the "I opened it" card on Christmas Day (letterStory).

import { possessive, shortUrl, untilText } from "./api";
import { logo, logoWithHat } from "./brand";

export const STORY_W = 1080;
export const STORY_H = 1920;
/** The tree's band in the story: full width, 800 tall. Render the still at exactly this size. */
export const STORY_TREE_W = 1080;
export const STORY_TREE_H = 800;
/** Space rendered above and below the band, faded out, so the parol's glow and the floor shadow
 *  never stop at a hard line. Render the still with renderStill(W, H, "story", PAD, PAD_BOTTOM). */
export const STORY_TREE_PAD = 180;
export const STORY_TREE_PAD_BOTTOM = 90;

/** Draws a still into a band (top, height); its extra space above and below fades to nothing. */
function drawTree(ctx: CanvasRenderingContext2D, still: HTMLCanvasElement, top: number, bandH: number) {
  const padT = Number(still.dataset.padTop || 0);
  const padB = Number(still.dataset.padBottom || 0);
  const s = bandH / (still.height - padT - padB);
  const w = still.width * s;
  const h = still.height * s;
  const x = (STORY_W - w) / 2;
  const y = top - padT * s;
  if (!padT && !padB) {
    ctx.drawImage(still, x, y, w, h);
    return;
  }
  const tmp = document.createElement("canvas");
  tmp.width = still.width;
  tmp.height = still.height;
  const g = tmp.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(still, 0, 0);
  // destination-in clears whatever the fill doesn't cover, so the fill covers the whole still
  g.globalCompositeOperation = "destination-in";
  const fade = g.createLinearGradient(0, 0, 0, tmp.height);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(Math.min(0.5, padT / tmp.height), "rgba(0,0,0,1)");
  fade.addColorStop(Math.max(0.5, 1 - padB / tmp.height), "rgba(0,0,0,1)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, tmp.width, tmp.height);
  ctx.drawImage(tmp, x, y, w, h);
}

/** The tree's reflection on the floor: mirrored at the banig's front edge (about 15 rows above the
 *  band's foot in the still), faint, and fading out within a short way. */
function reflect(ctx: CanvasRenderingContext2D, still: HTMLCanvasElement, top: number, bandH: number) {
  const padT = Number(still.dataset.padTop || 0);
  const padB = Number(still.dataset.padBottom || 0);
  const body = still.height - padT - padB;
  const s = bandH / body;
  const w = still.width * s;
  const edge = padT + body - 15;
  const tmp = document.createElement("canvas");
  tmp.width = still.width;
  tmp.height = Math.round(body * 0.08);
  const g = tmp.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.translate(0, edge);
  g.scale(1, -1);
  g.drawImage(still, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "destination-in";
  const fade = g.createLinearGradient(0, 0, 0, tmp.height);
  fade.addColorStop(0, "rgba(0,0,0,0.2)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, tmp.width, tmp.height);
  ctx.drawImage(tmp, (STORY_W - w) / 2, top + (edge - padT) * s, w, tmp.height * s);
}

export interface Palette {
  top: string;
  bottom: string;
  glow: string;
}
const INK = "#000727";

async function fontsReady() {
  await Promise.all([
    document.fonts.load('600 132px "Lora"'),
    document.fonts.load('italic 500 46px "Lora"'),
    document.fonts.load('500 46px "Lora"'),
    document.fonts.load('500 34px "Inter"'),
    document.fonts.load('600 34px "Inter"'),
    document.fonts.load('700 60px "Inter"'),
  ]).catch(() => undefined);
}

// RSVP Studio's colours, set the way Apple sets a poster: warm white, navy ink, one idea per line,
// everything centred.
const PAPER_TOP = "#fffff9";
const PAPER_BOTTOM = "#f5f5f2";
const INDIGO = "#25265e";
const SLATE = "#6b6b7c";
const CX = STORY_W / 2;
const SANS = '"Inter", -apple-system, system-ui, sans-serif';
const SERIF = '"Lora", Georgia, serif';

function paper(ctx: CanvasRenderingContext2D, p: Palette, glowY: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, STORY_H);
  bg.addColorStop(0, PAPER_TOP);
  bg.addColorStop(1, PAPER_BOTTOM);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STORY_W, STORY_H);
  const glow = ctx.createRadialGradient(CX, glowY, 40, CX, glowY, 700);
  glow.addColorStop(0, p.glow);
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, STORY_W, STORY_H);
}

/** Sets a font at the biggest size (down to min) at which text fits in width. */
function fit(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, max: number, min: number, width: number) {
  let px = max;
  for (; px > min; px -= 4) {
    ctx.font = font(px);
    if (ctx.measureText(text).width <= width) break;
  }
  ctx.font = font(px);
  return px;
}

/** Centred text with Apple-style tight tracking (ignored where the browser can't track canvas text). */
function centred(ctx: CanvasRenderingContext2D, text: string, y: number, color: string, tracking = 0) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${tracking}px`;
  ctx.fillText(text, CX, y);
  ctx.restore();
}

/** A centred capsule. solid: navy with white text (the link, where the link sticker goes). */
function capsule(ctx: CanvasRenderingContext2D, y: number, text: string, solid: boolean) {
  ctx.save();
  ctx.font = `600 ${solid ? 36 : 32}px ${SANS}`;
  const h = solid ? 96 : 68;
  const w = ctx.measureText(text).width + (solid ? 88 : 64);
  const x = CX - w / 2;
  if (solid) {
    ctx.shadowColor = "rgba(0, 7, 39, 0.28)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 16;
  }
  if (!solid) {
    // frosted glass: milky white, a white edge, a soft shadow
    ctx.shadowColor = "rgba(30, 30, 60, 0.12)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 8;
  }
  ctx.fillStyle = solid ? INK : "rgba(255, 255, 255, 0.72)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  if (!solid) {
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = "rgba(0, 7, 39, 0.07)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - 1, y - 1, w + 2, h + 2, h / 2 + 1);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.font = `600 ${solid ? 36 : 32}px ${SANS}`;
  ctx.fillStyle = solid ? "#ffffff" : SLATE;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, CX, y + h / 2 + 2);
  ctx.restore();
}

function mark(ctx: CanvasRenderingContext2D, y: number) {
  ctx.font = `italic 500 46px ${SERIF}`;
  centred(ctx, "Pamasko", y, INDIGO);
}

export interface StoryTree {
  code: string;
  name: string;
  count: number;
  opensAt: number;
  skew: number;
}

/** The tree's story: the name, the tree, how many gifts, and the link (the link sticker goes on it).
 *  The apps lay their own bar over the top ~230px and the reply bar over the bottom ~300px. */
export async function treeStory(still: HTMLCanvasElement, t: StoryTree, palette: Palette): Promise<Blob> {
  await fontsReady();
  const cv = document.createElement("canvas");
  cv.width = STORY_W;
  cv.height = STORY_H;
  const ctx = cv.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  paper(ctx, palette, 1000);
  // the parol's warm light on the paper, behind the tree's top
  const warm = ctx.createRadialGradient(CX, 760, 20, CX, 760, 520);
  warm.addColorStop(0, "rgba(255, 204, 120, 0.34)");
  warm.addColorStop(1, "rgba(255, 220, 160, 0)");
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, STORY_W, STORY_H);

  // The RSVP Studio, in its Santa hat
  const brand = await logo(INK);
  if (brand) logoWithHat(ctx, brand, CX, 246, 160);
  else mark(ctx, 300);
  let title = `${possessive(t.name)} tree`;
  fit(ctx, title, (px) => `600 ${px}px ${SERIF}`, 132, 56, STORY_W - 120);
  if (ctx.measureText(title).width > STORY_W - 120) {
    const chars = [...title];
    while (chars.length > 1 && ctx.measureText(`${chars.join("")}…`).width > STORY_W - 120) chars.pop();
    title = `${chars.join("").trimEnd()}…`;
  }
  centred(ctx, title, 494, INK, -2);
  // no countdown: the story stays up for 24 hours, and "in 1 day 5 h" would be wrong by evening
  const left = t.opensAt - (Date.now() + t.skew);
  capsule(ctx, 536, left > 0 ? "Opens at midnight on Christmas" : "Opened on Christmas", false);

  // the tree, full width (still = renderStill(STORY_TREE_W, STORY_TREE_H, "story", STORY_TREE_PAD, STORY_TREE_PAD_BOTTOM)),
  // and a faint reflection of it on the floor, as a product stands on glass
  reflect(ctx, still, 640, 770);
  drawTree(ctx, still, 640, 770);

  // one line: what to do (when it opens is already in the chip)
  const gifts = t.count === 1 ? "1 gift" : `${t.count} gifts`;
  const a = left <= 0 ? (t.count ? `${gifts} under my tree` : "Merry Christmas") : t.count === 0 ? "Be the first to leave a gift" : `${gifts} so far. Leave yours.`;
  fit(ctx, a, (px) => `700 ${px}px ${SANS}`, 62, 44, STORY_W - 140);
  centred(ctx, a, 1478, INK, -1.5);
  capsule(ctx, 1530, shortUrl(t.code), true);

  return new Promise((ok, bad) => cv.toBlob((b) => (b ? ok(b) : bad(new Error("no image"))), "image/png"));
}

/** Christmas: one opened letter as a story ("From Lola"), for the owner to post. */
export async function letterStory(still: HTMLCanvasElement | null, l: { from: string | null; message: string; name: string; code: string }, palette: Palette): Promise<Blob> {
  await fontsReady();
  const cv = document.createElement("canvas");
  cv.width = STORY_W;
  cv.height = STORY_H;
  const ctx = cv.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  paper(ctx, palette, 640);
  const brand = await logo(INK);
  if (brand) logoWithHat(ctx, brand, CX, 236, 160);
  else mark(ctx, 300);
  capsule(ctx, 336, "Opened on Christmas", false);
  if (still) drawTree(ctx, still, 450, 400);
  // the letter: a cream card with the message
  const x = 90;
  const y = 900;
  const w = STORY_W - 180;
  ctx.font = `500 46px ${SERIF}`;
  const lines: string[] = [];
  for (const para of l.message.split(/\n+/)) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > w - 120 && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
  }
  const shown = lines.slice(0, 8);
  if (lines.length > 8) shown[7] = `${shown[7].replace(/\s+\S*$/, "")} …`;
  const h = 150 + shown.length * 64 + (l.from ? 90 : 0);
  ctx.save();
  ctx.shadowColor = "rgba(0, 7, 39, 0.18)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 44);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = `500 46px ${SERIF}`;
  shown.forEach((t, i) => ctx.fillText(t, x + 60, y + 110 + i * 64));
  if (l.from) {
    ctx.font = `italic 500 44px ${SERIF}`;
    ctx.fillStyle = INDIGO;
    ctx.fillText(`— ${l.from}`, x + 60, y + h - 60);
  }
  ctx.font = `500 34px ${SANS}`;
  centred(ctx, "Make your own Pamasko tree", 1560, SLATE);
  capsule(ctx, 1586, shortUrl("").replace(/\/$/, ""), true);
  return new Promise((ok, bad) => cv.toBlob((b) => (b ? ok(b) : bad(new Error("no image"))), "image/png"));
}
