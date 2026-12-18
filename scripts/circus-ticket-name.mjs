/* global process, console, document */
// The circus invitation's ticket, lettered with another child's name: the painted name taken off the
// studio's ticket (its paper filled back in), and the new name set in Rye (Google Fonts, SIL OFL: a
// Tuscan circus face, the painted letters' own shapes), thickened to their weight and painted as they
// are: a cream halo round each letter, a dark red rim, a lighter band inside it, a darker inline, and a
// blotchy watercolour middle.
//
//   npm i --no-save playwright@1.49.1      (once; it renders the letters in a browser)
//   node scripts/circus-ticket-name.mjs <ticket.png> <Rye-Regular.ttf> <NAME> <out.png>
//
// The ticket is the studio's (941 × 1672; the painted name between y 667 and 882, x 100 and 846,
// the red star under it at 432–506 × 852–925). The name is as big as fits over the star (y 667–849,
// and within the painted name's own margins, x 98–848), condensed as the painted letters are. Then, as for any ticket:
//   node scripts/circus-art.mjs ticket <out.png>
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import sharp from "sharp";

const [ticketFile, fontFile, NAME, outFile] = process.argv.slice(2);
if (!outFile) throw new Error("usage: node scripts/circus-ticket-name.mjs <ticket.png> <Rye-Regular.ttf> <NAME> <out.png>");

// the band the new name fills: the painted name's, down to the top of the star under it (the painted
// name's A straddles the star; another name's letters needn't part there), and the star (kept)
const BAND = { left: 98, right: 848, top: 667, bottom: 849 };
const OLD = { left: 92, right: 856, top: 655, bottom: 890 };
const STAR = { left: 430, right: 508, top: 850, bottom: 928 };
// the painted letters: as condensed as this against Rye, and this much heavier (stroke, of the size)
const SX = Number(process.env.SX ?? 0.76), STROKE = Number(process.env.STROKE ?? 0.036), TRACK = Number(process.env.TRACK ?? 0.05), MAX_CAP = 202;

const { data: src, info } = await sharp(ticketFile).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, N = W * H;
const at = (x, y) => (y * W + x) * 4;

// ---- the old name off: its red (and the pink of its edges) within its box, less the star and the blue rule
const old = new Uint8Array(N);
for (let y = OLD.top; y <= OLD.bottom; y++)
  for (let x = OLD.left; x <= OLD.right; x++) {
    const i = at(x, y), r = src[i], g = src[i + 1], b = src[i + 2];
    if (x >= STAR.left && x <= STAR.right && y >= STAR.top) continue;
    if (b > r - 10) continue; // the blue rule
    if (r > 150 && r - g > 26) old[y * W + x] = 1;
  }
// grown 5px (the cream halo round each painted letter goes too)
let grown = old;
for (let k = 0; k < 5; k++) {
  const nx = grown.slice();
  for (let y = OLD.top - 6; y <= OLD.bottom + 6; y++)
    for (let x = OLD.left - 6; x <= OLD.right + 6; x++) {
      const j = y * W + x;
      if (grown[j]) continue;
      if (grown[j - 1] || grown[j + 1] || grown[j - W] || grown[j + W]) {
        const i = j * 4;
        if (x >= STAR.left && x <= STAR.right && y >= STAR.top) continue;
        if (src[i + 2] > src[i] - 10) continue;
        nx[j] = 1;
      }
    }
  grown = nx;
}
// the paper filled back in: the paper round each hole, blurred into it (normalised), and a little grain
const keep = Buffer.alloc(N * 3), wts = Buffer.alloc(N);
for (let j = 0; j < N; j++) {
  const w = grown[j] ? 0 : 255;
  wts[j] = w;
  for (let k = 0; k < 3; k++) keep[j * 3 + k] = grown[j] ? 0 : src[j * 4 + k];
}
// (one channel stays one: sharp would hand back three)
const blurred = async (buf, ch, sigma) => {
  const img = sharp(buf, { raw: { width: W, height: H, channels: ch } }).blur(sigma);
  return (ch === 1 ? img.extractChannel(0) : img).raw().toBuffer();
};
const fills = [];
for (const sigma of [6, 14, 30]) fills.push({ c: await blurred(keep, 3, sigma), w: await blurred(wts, 1, sigma) });
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const out = Buffer.from(src);
for (let j = 0; j < N; j++) {
  if (!grown[j]) continue;
  // the finest blur that has paper to give here (a narrow stroke: close; a wide one: from further)
  const f = fills.find((f) => f.w[j] > 60) ?? fills[fills.length - 1];
  const grain = (rand() - 0.5) * 5;
  for (let k = 0; k < 3; k++) out[j * 4 + k] = Math.max(0, Math.min(255, Math.round((f.c[j * 3 + k] * 255) / Math.max(1, f.w[j]) + grain)));
}

// ---- the new name's shape, from the browser, white on clear
const font = readFileSync(fontFile).toString("base64");
const browser = await chromium.launch({ channel: process.env.BROWSER ?? "msedge" });
const page = await browser.newPage();
await page.setContent(`<style>@font-face{font-family:F;src:url(data:font/ttf;base64,${font})}</style><span style="font-family:F">x</span>`);
const shape = await page.evaluate(
  async ({ word, SX, STROKE, TRACK, MAX_CAP, maxW, maxH }) => {
    await document.fonts.load("100px F");
    const draw = (cap) => {
      const m = document.createElement("canvas").getContext("2d");
      m.font = "1000px F";
      const size = cap / (m.measureText("H").actualBoundingBoxAscent / 1000);
      m.font = `${size}px F`;
      // a little space between the letters (thickened, they'd touch)
      m.letterSpacing = `${TRACK * size}px`;
      const mt = m.measureText(word), pad = Math.ceil(size * 0.2);
      const c = document.createElement("canvas");
      c.width = Math.ceil((mt.actualBoundingBoxLeft + mt.actualBoundingBoxRight) * SX) + pad * 2;
      c.height = Math.ceil(mt.actualBoundingBoxAscent + mt.actualBoundingBoxDescent) + pad * 2;
      const g = c.getContext("2d");
      g.font = `${size}px F`;
      g.letterSpacing = `${TRACK * size}px`;
      g.fillStyle = g.strokeStyle = "#fff";
      g.lineJoin = "round";
      g.lineWidth = STROKE * size;
      g.setTransform(SX, 0, 0, 1, pad + mt.actualBoundingBoxLeft * SX, pad + mt.actualBoundingBoxAscent);
      g.fillText(word, 0, 0);
      g.strokeText(word, 0, 0);
      // its ink's box
      const px = g.getImageData(0, 0, c.width, c.height).data;
      let l = c.width, t = c.height, r = 0, b = 0;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (px[(y * c.width + x) * 4 + 3] > 20) (l = Math.min(l, x)), (t = Math.min(t, y)), (r = Math.max(r, x)), (b = Math.max(b, y));
      return { c, l, t, r, b };
    };
    // as big as fits the band: the painted name's height, smaller if it's too wide
    let cap = MAX_CAP, d = draw(cap);
    const k = Math.min(maxW / (d.r - d.l + 1), maxH / (d.b - d.t + 1), 1);
    if (k < 1) (cap *= k), (d = draw(cap));
    return { url: d.c.toDataURL("image/png"), l: d.l, t: d.t, w: d.r - d.l + 1, h: d.b - d.t + 1, cap };
  },
  { word: NAME.toUpperCase(), SX, STROKE, TRACK, MAX_CAP, maxW: BAND.right - BAND.left + 1, maxH: BAND.bottom - BAND.top + 1 },
);
await browser.close();
const { data: glyph, info: gi } = await sharp(Buffer.from(shape.url.split(",")[1], "base64")).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
// placed in the middle of the band (across the ticket\'s middle, as the painted name is)
const ox = Math.round((BAND.left + BAND.right) / 2 - shape.w / 2) - shape.l;
const oy = Math.round((BAND.top + BAND.bottom) / 2 - shape.h / 2) - shape.t;
console.log(`${NAME.toUpperCase()}: ${shape.w} × ${shape.h}px (cap ${shape.cap.toFixed(0)}), at x ${ox + shape.l}–${ox + shape.l + shape.w - 1}, y ${oy + shape.t}–${oy + shape.t + shape.h - 1}`);

// ---- distances: inside each letter, from its edge; outside, to it (chamfer, 1 and √2)
const A = new Float32Array(N); // coverage 0..1
for (let y = 0; y < gi.height; y++)
  for (let x = 0; x < gi.width; x++) {
    const X = x + ox, Y = y + oy;
    if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    A[Y * W + X] = glyph[(y * gi.width + x) * 4 + 3] / 255;
  }
// the little holes Rye's inline cuts leave (not the letters' own counters, far bigger) filled
const fillHoles = () => {
  const seen = new Uint8Array(N);
  for (let y = oy; y < oy + gi.height; y++)
    for (let x = ox; x < ox + gi.width; x++) {
      const j0 = y * W + x;
      if (seen[j0] || A[j0] >= 0.5) continue;
      const st = [j0], got = [];
      seen[j0] = 1;
      let edge = false;
      while (st.length) {
        const j = st.pop();
        got.push(j);
        const X = j % W, Y = (j / W) | 0;
        if (X <= ox || Y <= oy || X >= ox + gi.width - 1 || Y >= oy + gi.height - 1) edge = true;
        for (const k of [j - 1, j + 1, j - W, j + W]) if (!seen[k] && A[k] < 0.5 && k % W >= ox && k % W < ox + gi.width && ((k / W) | 0) >= oy && ((k / W) | 0) < oy + gi.height) (seen[k] = 1), st.push(k);
      }
      // a slit (hardly a pixel of it with hole all round it), not a counter
      const inHole = new Set(got);
      let inner = 0;
      for (const j of got) if ([j - 1, j + 1, j - W, j + W, j - W - 1, j - W + 1, j + W - 1, j + W + 1].every((k) => inHole.has(k))) inner++;
      if (!edge && (got.length < 260 || inner < got.length * 0.2)) for (const j of got) A[j] = 1;
    }
};
fillHoles();
const chamfer = (inside) => {
  const D = new Float32Array(N).fill(1e6);
  for (let j = 0; j < N; j++) if ((A[j] >= 0.5) !== inside) D[j] = 0;
  const y0 = Math.max(1, oy - 10), y1 = Math.min(H - 2, oy + gi.height + 10), x0 = Math.max(1, ox - 10), x1 = Math.min(W - 2, ox + gi.width + 10);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const j = y * W + x;
      D[j] = Math.min(D[j], D[j - 1] + 1, D[j - W] + 1, D[j - W - 1] + 1.414, D[j - W + 1] + 1.414);
    }
  for (let y = y1; y >= y0; y--)
    for (let x = x1; x >= x0; x--) {
      const j = y * W + x;
      D[j] = Math.min(D[j], D[j + 1] + 1, D[j + W] + 1, D[j + W + 1] + 1.414, D[j + W - 1] + 1.414);
    }
  return D;
};
// and any slit still left closed (the letters grown 3px and shrunk back: a gap under 6px across fills)
{
  const d1 = chamfer(false);
  const grownA = new Float32Array(N);
  for (let j = 0; j < N; j++) grownA[j] = A[j] >= 0.5 || d1[j] <= 3 ? 1 : 0;
  const keepA = A.slice();
  for (let j = 0; j < N; j++) A[j] = grownA[j];
  const d2 = chamfer(true); // inside the grown shape, how far from its outside
  // solid all through (its own edge, ~3px in from the grown one's, keeps its smoothing)
  for (let j = 0; j < N; j++) A[j] = grownA[j] && d2[j] > 3.6 ? 1 : keepA[j];
}
// (and once more: a hole the closing has just sealed off)
fillHoles();
const din = chamfer(true), dout = chamfer(false);

// ---- the paint: a blotchy field (two sizes of soft noise) for the watercolour's pools
const noise = async (sigma, s) => {
  seed = s;
  const n = Buffer.alloc(N);
  for (let j = 0; j < N; j++) n[j] = Math.round(rand() * 255);
  // (as a z-score round the name: blurred noise is mostly near its middle, so stretching it to its
  // extremes would leave it all but flat)
  const b = await sharp(n, { raw: { width: W, height: H, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer();
  let m = 0, v = 0, c = 0;
  for (let y = BAND.top; y < BAND.bottom; y += 2) for (let x = BAND.left; x < BAND.right; x += 2) (m += b[y * W + x]), c++;
  m /= c;
  for (let y = BAND.top; y < BAND.bottom; y += 2) for (let x = BAND.left; x < BAND.right; x += 2) v += (b[y * W + x] - m) ** 2;
  const sd = Math.sqrt(v / c) || 1;
  return (j) => Math.max(-2.5, Math.min(2.5, (b[j] - m) / sd)) / 2.5;
};
const big = await noise(16, 11), mid = await noise(5, 23), fine = await noise(1.2, 37);
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const sm = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const RIM = [214, 26, 16], BAND_C = [246, 74, 56], INLINE = [220, 32, 22], CORE = [238, 48, 35], POOL = [249, 86, 66], DEEP = [214, 26, 17];
for (let y = oy - 6; y < oy + gi.height + 6; y++)
  for (let x = ox - 6; x < ox + gi.width + 6; x++) {
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    if (x >= STAR.left && x <= STAR.right && y >= STAR.top) continue; // never over the star
    const j = y * W + x, i = j * 4;
    const a = A[j];
    if (a <= 0) {
      // the cream halo just outside each letter
      const h = (1 - sm(0.5, 2.6, dout[j])) * 0.42;
      if (h > 0) for (let k = 0; k < 3; k++) out[i + k] = Math.round(out[i + k] + (255 - out[i + k]) * h * (k === 2 ? 0.7 : 1));
      continue;
    }
    const d = din[j];
    // the middle: pools of lighter and deeper red
    const p = big(j) * 1.25 + mid(j) * 0.55;
    let c = p >= 0 ? mix(CORE, POOL, Math.min(1, p)) : mix(CORE, DEEP, Math.min(1, -p));
    // the darker inline, a few px in; the lighter band outside it; the rim at the edge
    c = mix(c, INLINE, (sm(4.2, 5.6, d) - sm(6.6, 8.2, d)) * 0.75);
    c = mix(c, BAND_C, (sm(0.8, 1.8, d) - sm(4.2, 5.4, d)) * 0.8);
    c = mix(c, RIM, 1 - sm(0.4, 1.6, d));
    const g = fine(j) * 6;
    for (let k = 0; k < 3; k++) out[i + k] = Math.round(out[i + k] * (1 - a) + Math.max(0, Math.min(255, c[k] + g)) * a);
  }

await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toFile(outFile);
console.log(outFile);
