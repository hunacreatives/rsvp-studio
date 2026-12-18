/* global console -- Node */
// The big top's yellow pennant, made to blow in the wind.
//
//   node scripts/circus-tent-flag.mjs
//     From public/event-templates/circus/el-tent.webp (the big top, its pennant painted on):
//     el-tent-bare.webp, the same picture, the same size, with the pennant taken off its peak; and
//     tent-flag.webp, the pennant alone, FRAMES frames side by side, a ripple running down it from the
//     peak to its tails, growing as it goes (held still at the peak), each frame FW × FH. The page lays
//     the strip over the bare tent where the pennant was (styles.ts: .ck-flagtent__flag, placed by
//     FX and FY below) and plays it as a flip-book.
import sharp from "sharp";

const DIR = "public/event-templates/circus";
const FRAMES = 12;
// where the pennant's frame sits on the tent picture (its top left may be off the picture: room for
// the ripple), and how big a frame is
const FX = 386, FY = -16, FW = 300, FH = 130;
// the peak, where the pennant is held: the ripple is nothing there
const X0 = 396;
const AMP = 6, WAVE = 150, REACH = 270, SWAY = 1.6, SHADE = 0.09;

// the pennant: what is above the tent's sloping roof, right of its peak
const isFlag = (x, y) => x >= 392 && y < (x < 398 ? 71 : 72 + (x - 398) * 1.08);

const { data, info } = await sharp(`${DIR}/el-tent.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;

const flag = Buffer.alloc(W * H * 4);
const bare = Buffer.from(data);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    if (!isFlag(x, y)) continue;
    const i = (y * W + x) * 4;
    data.copy(flag, i, i, i + 4);
    bare[i + 3] = 0;
  }

// a pixel of the pennant, bilinear, premultiplied (so its cut edge stays clean)
const sample = (sx, sy) => {
  const x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0;
  const out = [0, 0, 0, 0];
  for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
    const x = x0 + dx, y = y0 + dy;
    if (x < 0 || y < 0 || x >= W || y >= H || !w) continue;
    const i = (y * W + x) * 4, a = flag[i + 3] / 255;
    out[0] += flag[i] * a * w; out[1] += flag[i + 1] * a * w; out[2] += flag[i + 2] * a * w; out[3] += a * w;
  }
  return out;
};

const strip = Buffer.alloc(FW * FRAMES * FH * 4);
for (let f = 0; f < FRAMES; f++) {
  const t = (f / FRAMES) * Math.PI * 2;
  for (let oy = 0; oy < FH; oy++)
    for (let ox = 0; ox < FW; ox++) {
      const x = ox + FX, y = oy + FY;
      const u = Math.max(0, x - X0), k = Math.pow(Math.min(1, u / REACH), 1.15);
      const ph = (u / WAVE) * Math.PI * 2 - t;
      const [r, g, b, a] = sample(x + SWAY * k * Math.cos(ph), y - AMP * k * Math.sin(ph));
      if (a <= 0) continue;
      // the folds: lighter where the cloth faces up into the light, darker where it turns away
      const lit = 1 + SHADE * k * Math.cos(ph);
      const o = (oy * FW * FRAMES + f * FW + ox) * 4;
      strip[o] = Math.min(255, (r / a) * lit); strip[o + 1] = Math.min(255, (g / a) * lit); strip[o + 2] = Math.min(255, (b / a) * lit);
      strip[o + 3] = Math.round(a * 255);
    }
}

await sharp(bare, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 88, alphaQuality: 100 }).toFile(`${DIR}/el-tent-bare.webp`);
await sharp(strip, { raw: { width: FW * FRAMES, height: FH, channels: 4 } }).webp({ quality: 88, alphaQuality: 100 }).toFile(`${DIR}/tent-flag.webp`);
console.log(`el-tent-bare.webp ${W}×${H}; tent-flag.webp ${FRAMES} frames of ${FW}×${FH}, at ${FX},${FY} on the tent`);
