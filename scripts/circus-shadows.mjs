/* global console -- Node */
// The soft shadows under the letter's paper, the portrait's red ring and the opening's ticket, painted
// ahead of time.
//
//   node scripts/circus-shadows.mjs
//     public/event-templates/circus/el-paper-shadow.webp, el-red-frame-shadow.webp, and tk-shadow-body.webp
//     and tk-shadow-stub.webp (the ticket's two pieces, torn apart at y 1054): each the shape of its
//     picture (el-paper.webp, el-red-frame.webp, ticket.webp), blurred, tinted and dropped as the page's
//     drop-shadow filters had them, on a clear margin round it (PAD, the same on every side, a fraction
//     of the picture's size: styles.ts places each by it). Safari cut those filters off short, a hard
//     line or a box round the paper and the ring on iPhones; a picture of the shadow is drawn whole.
import sharp from "sharp";

const DIR = "public/event-templates/circus";

// shape: the picture's alpha drawn at w × h (or the rows top to top + h of it, as it is: crop);
// shadows: [dy, blur, [r, g, b], alpha] in the page's units, as drop-shadow(0 dy blur rgba) has them, a
// unit unit px on the picture (2: CSS px at twice the size a phone shows it)
async function shadow(src, out, w, h, pad, shadows, { unit = 2, crop = null } = {}) {
  const pic = crop ? sharp(`${DIR}/${src}`).extract({ left: 0, top: crop, width: w, height: h }) : sharp(`${DIR}/${src}`).resize(w, h, { fit: "fill" });
  const alpha = await pic.ensureAlpha().extractChannel(3).raw().toBuffer();
  if (alpha.length !== w * h) throw new Error(`shape is ${alpha.length} bytes, not ${w * h}`);
  const W = w + pad * 2, H = h + pad * 2;
  const layers = [];
  for (const [dy, blur, rgb, a] of shadows) {
    const canvas = Buffer.alloc(W * H);
    const oy = pad + Math.round(dy * unit);
    for (let y = 0; y < h; y++) alpha.copy(canvas, (y + oy) * W + pad, y * w, y * w + w);
    // CSS's blur radius is twice the Gaussian's deviation
    const sigma = Math.max(0.3, (blur * unit) / 2);
    const soft = await sharp(canvas, { raw: { width: W, height: H, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer();
    if (soft.length !== W * H) throw new Error(`blurred shadow is ${soft.length} bytes, not ${W * H}`);
    layers.push({ soft, rgb, a });
  }
  // the shadows laid over one another (premultiplied), the first at the bottom
  const px = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    let r = 0, g = 0, b = 0, A = 0;
    for (const { soft, rgb, a } of layers) {
      const s = (soft[i] / 255) * a;
      r = rgb[0] * s + r * (1 - s); g = rgb[1] * s + g * (1 - s); b = rgb[2] * s + b * (1 - s);
      A = s + A * (1 - s);
    }
    if (A > 0) { px[i * 4] = Math.round(r / A); px[i * 4 + 1] = Math.round(g / A); px[i * 4 + 2] = Math.round(b / A); }
    px[i * 4 + 3] = Math.round(A * 255);
  }
  await sharp(px, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 90, alphaQuality: 100 }).toFile(`${DIR}/${out}`);
  console.log(`${out}: ${W}×${H}, the picture ${w}×${h} at ${pad},${pad} (pad ${(pad / w).toFixed(6)} of its width, ${(pad / h).toFixed(6)} of its height)`);
}

// the letter's paper (about 350 × 630 on a phone): drop-shadow(0 12px 16px rgba(120,82,50,.16)) drop-shadow(0 1px 1.5px rgba(120,82,50,.14))
await shadow("el-paper.webp", "el-paper-shadow.webp", 700, 1260, 80, [
  [12, 16, [120, 82, 50], 0.16],
  [1, 1.5, [120, 82, 50], 0.14],
]);
// the red ring (about 300 across): drop-shadow(0 10px 14px rgba(60,85,115,.28)) drop-shadow(0 1px 1.5px rgba(120,40,40,.2))
await shadow("el-red-frame.webp", "el-red-frame-shadow.webp", 600, 600, 80, [
  [10, 14, [60, 85, 115], 0.28],
  [1, 1.5, [120, 40, 40], 0.2],
]);
// the opening's ticket (883 × 1558, 22 ems wide: 40.136 px an em), each piece its own:
// as drop-shadow(0 .1em .14em rgba(96,52,38,.35)) drop-shadow(0 .9em 1.3em rgba(96,52,38,.45)) had them,
// its blur a little wider (1.6em), as Chromium drew the filter's
const TICKET_SHADOWS = [
  [0.9, 1.6, [96, 52, 38], 0.45],
  [0.1, 0.14, [96, 52, 38], 0.35],
];
await shadow("ticket.webp", "tk-shadow-body.webp", 883, 1054, 200, TICKET_SHADOWS, { unit: 883 / 22, crop: 0 });
await shadow("ticket.webp", "tk-shadow-stub.webp", 883, 504, 200, TICKET_SHADOWS, { unit: 883 / 22, crop: 1054 });
