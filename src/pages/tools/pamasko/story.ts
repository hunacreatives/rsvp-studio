// The Instagram / Facebook story (1080×1920), drawn in the browser from the live 3D scene, so it's
// the person's own tree with their own gifts under it. The layout keeps clear of what the apps lay
// over a story (the top ~230px: progress bar and name; the bottom ~300px: the reply bar) and leaves
// an empty band under the name for the link sticker people paste the link into.
//
// The same tree's still also makes the "I opened it" card on New Year's (letterStory).

import { possessive, shortUrl, untilText } from "./api";

export const STORY_W = 1080;
export const STORY_H = 1920;

export interface Palette {
  top: string;
  bottom: string;
  glow: string;
}
const INK = "#fbf4e6"; // cream
const SOFT = "rgba(251, 244, 230, 0.72)";
const GOLD = "#e8c27a";

async function fontsReady() {
  await Promise.all([
    document.fonts.load('italic 500 150px "Lora"'),
    document.fonts.load('500 72px "Lora"'),
    document.fonts.load('italic 500 72px "Lora"'),
    document.fonts.load('500 36px "Inter"'),
    document.fonts.load('600 40px "Inter"'),
  ]).catch(() => undefined);
}

function night(ctx: CanvasRenderingContext2D, p: Palette, glowY: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, STORY_H);
  bg.addColorStop(0, p.top);
  bg.addColorStop(1, p.bottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STORY_W, STORY_H);
  const glow = ctx.createRadialGradient(STORY_W / 2, glowY, 40, STORY_W / 2, glowY, 760);
  glow.addColorStop(0, p.glow);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, STORY_W, STORY_H);
  // a sky of small stars, the same every time for the same tree
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * STORY_W;
    const y = rnd() * STORY_H * 0.75;
    const r = 0.8 + rnd() * 2.2;
    ctx.globalAlpha = 0.15 + rnd() * 0.5;
    ctx.fillStyle = rnd() > 0.7 ? GOLD : INK;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The biggest font size (down to min) at which text fits in width. */
function fit(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, max: number, min: number, width: number) {
  let px = max;
  for (; px > min; px -= 4) {
    ctx.font = font(px);
    if (ctx.measureText(text).width <= width) break;
  }
  ctx.font = font(px);
  return px;
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, text: string) {
  ctx.font = '600 40px "Inter", system-ui, sans-serif';
  const w = ctx.measureText(text).width + 72;
  const h = 88;
  ctx.fillStyle = "rgba(251, 244, 230, 0.1)";
  ctx.strokeStyle = "rgba(232, 194, 122, 0.85)";
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = INK;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 36, y + h / 2 + 2);
  ctx.textBaseline = "alphabetic";
}

function wordmark(ctx: CanvasRenderingContext2D, right?: string) {
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 500 56px "Lora", Georgia, serif';
  ctx.fillText("Pamasko", 80, 292);
  if (right) {
    ctx.font = '500 34px "Inter", system-ui, sans-serif';
    ctx.fillStyle = SOFT;
    ctx.textAlign = "right";
    ctx.fillText(right, STORY_W - 80, 290);
    ctx.textAlign = "left";
  }
}

export interface StoryTree {
  code: string;
  name: string;
  count: number;
  opensAt: number;
  skew: number;
}

/** The tree's story: name, the tree, how many gifts, and the link. still = renderStill(…, "story"). */
export async function treeStory(still: HTMLCanvasElement, t: StoryTree, palette: Palette): Promise<Blob> {
  await fontsReady();
  const cv = document.createElement("canvas");
  cv.width = STORY_W;
  cv.height = STORY_H;
  const ctx = cv.getContext("2d")!;
  night(ctx, palette, 980);
  const left = t.opensAt - (Date.now() + t.skew);
  wordmark(ctx, left > 0 ? `${untilText(left)} to go` : "Opened");

  // the name, as big as fits
  const title = `${possessive(t.name)} tree`;
  ctx.fillStyle = INK;
  fit(ctx, title, (px) => `italic 500 ${px}px "Lora", Georgia, serif`, 150, 84, STORY_W - 160);
  ctx.fillText(title, 76, 450);

  // (520–640: left empty for the link sticker)

  // the tree itself, filling the width
  const h = 800;
  const w = (still.width / still.height) * h;
  ctx.drawImage(still, (STORY_W - w) / 2, 560, w, h);

  // how it stands
  const [a, b] =
    t.count === 0
      ? ["No gifts yet.", "Be the first to leave one!"]
      : [`${t.count === 1 ? "1 gift" : `${t.count} gifts`} under my tree.`, "They open on New Year's."];
  ctx.fillStyle = INK;
  fit(ctx, a, (px) => `500 ${px}px "Lora", Georgia, serif`, 76, 52, STORY_W - 160);
  ctx.fillText(a, 80, 1420);
  fit(ctx, b, (px) => `italic 500 ${px}px "Lora", Georgia, serif`, 76, 52, STORY_W - 160);
  ctx.fillText(b, 80, 1506);

  ctx.font = '500 36px "Inter", system-ui, sans-serif';
  ctx.fillStyle = SOFT;
  ctx.fillText("Leave me one here:", 82, 1572);
  pill(ctx, 80, 1594, shortUrl(t.code));

  return new Promise((ok, bad) => cv.toBlob((b) => (b ? ok(b) : bad(new Error("no image"))), "image/png"));
}

/** New Year's: one opened letter as a story ("From Lola"), for the owner to post. */
export async function letterStory(still: HTMLCanvasElement | null, l: { from: string | null; message: string; name: string; code: string }, palette: Palette): Promise<Blob> {
  await fontsReady();
  const cv = document.createElement("canvas");
  cv.width = STORY_W;
  cv.height = STORY_H;
  const ctx = cv.getContext("2d")!;
  night(ctx, palette, 700);
  wordmark(ctx, "Opened on New Year's");
  if (still) {
    const h = 520;
    const w = (still.width / still.height) * h;
    ctx.globalAlpha = 0.9;
    ctx.drawImage(still, (STORY_W - w) / 2, 340, w, h);
    ctx.globalAlpha = 1;
  }
  // the letter: a cream card with the message
  const x = 90;
  const y = 860;
  const w = STORY_W - 180;
  ctx.font = '500 46px "Lora", Georgia, serif';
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
  const shown = lines.slice(0, 9);
  if (lines.length > 9) shown[8] = `${shown[8].replace(/\s+\S*$/, "")} …`;
  const h = 150 + shown.length * 64 + (l.from ? 90 : 0);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = "#fbf6ea";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 28);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#1d2440";
  ctx.font = '500 46px "Lora", Georgia, serif';
  shown.forEach((t, i) => ctx.fillText(t, x + 60, y + 110 + i * 64));
  if (l.from) {
    ctx.font = 'italic 500 44px "Lora", Georgia, serif';
    ctx.fillStyle = "#8a6a2f";
    ctx.fillText(`— ${l.from}`, x + 60, y + h - 60);
  }
  ctx.font = '500 34px "Inter", system-ui, sans-serif';
  ctx.fillStyle = SOFT;
  ctx.fillText("Make your own Pamasko tree:", 82, 1600);
  pill(ctx, 80, 1622, `${shortUrl("").replace(/\/$/, "")}`);
  return new Promise((ok, bad) => cv.toBlob((b) => (b ? ok(b) : bad(new Error("no image"))), "image/png"));
}
