// The link preview for an invite with no photo (the Christmas designs, or any design before the host
// adds one): the design's own art with the party's name and date on it, 1200×630, made on request
// at /og/<slug>.jpg (api/invite-page.ts). Before this, those links showed the generic site picture.
// Text is drawn as shapes from the design's own fonts (public/og-fonts, loaded from our domain), so
// it looks the same on the server as on the invite, whatever fonts the server has.
import opentype from "opentype.js";

const SITE = process.env.OG_SITE ?? "https://thersvpstudio.com";   // OG_SITE: a local test against the dev server
const W = 1200;
const H = 630;
type Font = opentype.Font;
const fonts: Record<string, Promise<Font | null>> = {};
function font(name: string): Promise<Font | null> {
  fonts[name] ??= fetch(`${SITE}/og-fonts/${name}.woff`)
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((b) => (b ? opentype.parse(b) : null))
    .catch(() => null);
  return fonts[name];
}

// The Christmas designs: the scene on the right, its night colour as the panel the words sit on
// (text never goes over the art: the scenes are busy everywhere).
const SCENES: Record<string, { panel: string }> = {
  "xmas-desk": { panel: "#141b38" },
  "xmas-table": { panel: "#17302a" },
  "xmas-raffle": { panel: "#171838" },
  "xmas-videoke": { panel: "#120c08" },
  "xmas-office": { panel: "#2a170c" },
  "xmas-nochebuena": { panel: "#1a0f0a" },
  "xmas-stage": { panel: "#0b0708" },
  "xmas-medianoche": { panel: "#070a1c" },
};

/** The name in at most `n` balanced lines within `max` px (no lone last word); null if it doesn't fit. */
function balance(f: Font, text: string, size: number, max: number, n: number): string[][] | null {
  const words = text.split(/\s+/).filter(Boolean);
  const width = (ws: string[]) => f.getAdvanceWidth(ws.join(" "), size);
  if (width(words) <= max) return [words];
  let best: string[][] | null = null;
  let bestW = Infinity;
  const tryLines = (lines: string[][]) => {
    const w = Math.max(...lines.map(width));
    if (w <= max && w < bestW) { best = lines; bestW = w; }
  };
  for (let i = 1; i < words.length; i++) {
    tryLines([words.slice(0, i), words.slice(i)]);
    if (n >= 3) for (let j = i + 1; j < words.length; j++) tryLines([words.slice(0, i), words.slice(i, j), words.slice(j)]);
  }
  return best;
}

/** Lines of the name that fit `max` px at `size`: the last word in italics, as on the cover. */
function wrap(f: Font, text: string, size: number, max: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[][] = [];
  let cur: string[] = [];
  for (const w of words) {
    const test = [...cur, w].join(" ");
    if (cur.length && f.getAdvanceWidth(test, size) > max) {
      lines.push(cur);
      cur = [w];
    } else cur.push(w);
  }
  if (cur.length) lines.push(cur);
  return lines;
}

function pathOf(f: Font, text: string, x: number, y: number, size: number) {
  return f.getPath(text, x, y, size).toPathData(2);
}

export interface ArtCard {
  templateId: string;
  title: string;
  when: string;   // "Saturday, December 19 · 6:00 PM"
  where: string;  // "The office, 12th floor"
}

export async function artPreview(card: ArtCard): Promise<Buffer | null> {
  const scene = SCENES[card.templateId];
  const art = scene ? `${SITE}/event-templates/${card.templateId}/hero-wide.webp` : `${SITE}/event-templates/cards/${card.templateId}.webp`;
  const r = await fetch(art).catch(() => null);
  if (!r?.ok) return null;
  const img = Buffer.from(await r.arrayBuffer());
  const [serif, italic, sans, sansMed] = await Promise.all([font("fraunces-600"), font("fraunces-600-italic"), font("jost-400"), font("jost-500")]);
  if (!serif || !italic || !sans || !sansMed) return null;
  const sharp = (await import("sharp")).default;

  // the picture: a Christmas scene as it is (cropped from the top, where its sky is); any other
  // design's card shown whole on the right, on a darkened, blurred copy of itself
  let base: Buffer;
  let box: { cx: number; top: number; width: number; align: "middle" | "start"; x0: number };
  if (scene) {
    const PANEL = 540;
    const art = await sharp(img).resize({ height: H }).toBuffer();
    const am = await sharp(art).metadata();
    const cw = W - PANEL + 60;                                   // under the panel's soft edge
    const left = Math.max(0, Math.round(((am.width ?? cw) - cw) / 2));
    const crop = await sharp(art).extract({ left, top: 0, width: cw, height: H }).toBuffer();
    const fade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${scene.panel}" stop-opacity="1"/><stop offset="1" stop-color="${scene.panel}" stop-opacity="0"/></linearGradient></defs><rect x="${PANEL - 60}" y="0" width="190" height="${H}" fill="url(#g)"/></svg>`);
    base = await sharp({ create: { width: W, height: H, channels: 3, background: scene.panel } })
      .composite([{ input: crop, left: PANEL - 60, top: 0 }, { input: fade, left: 0, top: 0 }])
      .png()
      .toBuffer();
    box = { cx: 0, top: 0, width: PANEL - 120, align: "start", x0: 64 };
  } else {
    const back = await sharp(img).resize(W, H, { fit: "cover" }).blur(30).modulate({ brightness: 0.55 }).toBuffer();
    const front = await sharp(img).resize(Math.round((H - 60) * 0.8), H - 60, { fit: "inside" }).toBuffer();
    const fm = await sharp(front).metadata();
    base = await sharp(back).composite([{ input: front, left: W - (fm.width ?? 400) - 50, top: 30 }]).toBuffer();
    box = { cx: 0, top: 170, width: W - (fm.width ?? 400) - 160, align: "start", x0: 70 };
  }

  // the name: as big as fits in up to three balanced lines
  // two lines while the name stays big (down to 54 px), else three
  let size = 72;
  let lines: string[][] | null = null;
  for (let sz = 72; sz >= 54 && !lines; sz -= 2) if ((lines = balance(serif, card.title, sz, box.width, 2))) size = sz;
  for (let sz = 72; sz >= 36 && !lines; sz -= 2) if ((lines = balance(serif, card.title, sz, box.width, 3))) size = sz;
  lines ??= wrap(serif, card.title, size, box.width).slice(0, 3);
  // the block (name, gap, date, place) centred top to bottom
  const blockH = lines.length * size * 1.04 + 22 + (card.when ? 30 * 1.4 : 0) + (card.where ? 24 * 1.4 : 0);
  if (box.align === "start") box.top = Math.round((H - blockH) / 2);
  const paths: string[] = [];
  let y = box.top + size * 0.82;
  const gold: string[] = [];
  lines.forEach((ln, i) => {
    const last = i === lines.length - 1 && (lines.length > 1 || ln.length > 1);
    const head = last ? ln.slice(0, -1).join(" ") : ln.join(" ");
    const tail = last ? ln[ln.length - 1] : "";
    const wHead = head ? serif.getAdvanceWidth(head + (tail ? " " : ""), size) : 0;
    const wTail = tail ? italic.getAdvanceWidth(tail, size) : 0;
    let x = box.align === "middle" ? box.cx - (wHead + wTail) / 2 : box.x0;
    if (head) paths.push(pathOf(serif, head + (tail ? " " : ""), x, y, size));
    x += wHead;
    if (tail) gold.push(pathOf(italic, tail, x, y, size));
    y += size * 1.04;
  });
  // the date and time, then the place
  const facts: { text: string; f: Font; s: number; muted: boolean }[] = [];
  if (card.when) facts.push({ text: card.when, f: sansMed, s: 30, muted: false });
  if (card.where) facts.push({ text: card.where, f: sans, s: 24, muted: true });
  y += 14;
  const factPaths: { d: string; muted: boolean }[] = [];
  for (const ft of facts) {
    let s = ft.s;
    while (ft.f.getAdvanceWidth(ft.text, s) > box.width && s > 16) s -= 1;
    const w = ft.f.getAdvanceWidth(ft.text, s);
    const x = box.align === "middle" ? box.cx - w / 2 : box.x0;
    y += s * 1.05;
    factPaths.push({ d: pathOf(ft.f, ft.text, x, y, s), muted: ft.muted });
    y += s * 0.35;
  }

  const shadow = `<filter id="s" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>`;
  const all = [...paths, ...gold, ...factPaths.map((p) => p.d)];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${shadow}</defs>
    <g fill="#0a0e20" opacity="0.6" filter="url(#s)">${all.map((d) => `<path d="${d}"/>`).join("")}</g>
    <g fill="#fbf3e2">${paths.map((d) => `<path d="${d}"/>`).join("")}</g>
    <g fill="#ffe3a3">${gold.map((d) => `<path d="${d}"/>`).join("")}</g>
    ${factPaths.map((p) => `<path d="${p.d}" fill="${p.muted ? "#e9dfcb" : "#fbf3e2"}" opacity="${p.muted ? 0.85 : 1}"/>`).join("")}
  </svg>`;
  return sharp(base).composite([{ input: Buffer.from(svg) }]).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}
