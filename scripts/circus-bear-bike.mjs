/* global process, console -- Node */
// The bear on his penny-farthing, his scarf blowing (04 Elements/Bear Bicycle: bear_frame_01.png … 10,
// already clear round him), every frame cropped alike round all of them, side by side on one strip,
// each H tall:
//   node scripts/circus-bear-bike.mjs "<Bear Bicycle folder>"  ->  public/event-templates/circus/bear-bike.webp
// played as a flip-book (styles.ts: .ck-end__bear).
import { readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const dir = process.argv[2];
if (!dir) throw new Error("usage: node scripts/circus-bear-bike.mjs <folder>");
const files = readdirSync(dir).filter((f) => /^bear_frame_\d+\.png$/i.test(f)).sort();
if (!files.length) throw new Error(`no bear_frame_NN.png in ${dir}`);
const H = 400;
let l = Infinity, t = Infinity, r = 0, b = 0, iw = 0, ih = 0;
for (const f of files) {
  const { data, info } = await sharp(join(dir, f)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  (iw = info.width), (ih = info.height);
  for (let y = 0; y < ih; y++)
    for (let x = 0; x < iw; x++)
      if (data[(y * iw + x) * 4 + 3] > 20) { l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x); b = Math.max(b, y); }
}
const pad = 4;
const left = Math.max(0, l - pad), top = Math.max(0, t - pad);
const box = { left, top, width: Math.min(iw, r + 1 + pad) - left, height: Math.min(ih, b + 1 + pad) - top };
const W = Math.round((box.width * H) / box.height);
const frames = await Promise.all(files.map((f) => sharp(join(dir, f)).extract(box).resize(W, H).png().toBuffer()));
await sharp({ create: { width: W * frames.length, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(frames.map((input, i) => ({ input, left: i * W, top: 0 })))
  .webp({ quality: 88, alphaQuality: 100 })
  .toFile("public/event-templates/circus/bear-bike.webp");
console.log({ frames: files.length, box, frame: [W, H], ratio: (W / H).toFixed(4) });
