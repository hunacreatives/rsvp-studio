// The panda peeking over the valance (04 Elements/Panda Peeking: panda_frame_01.png … 09, already clear
// round it), every frame cropped alike round all of them, side by side on one strip, each H tall:
//   node scripts/circus-panda-peek.mjs "<Panda Peeking folder>"  ->  public/event-templates/circus/panda-peek.webp
// played as a flip-book (styles.ts: .ck-peek).
import { readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const dir = process.argv[2];
if (!dir) throw new Error("usage: node scripts/circus-panda-peek.mjs <folder>");
const files = readdirSync(dir).filter((f) => /^panda_frame_\d+\.png$/i.test(f)).sort();
const H = 240;
let l = Infinity, t = Infinity, r = 0, b = 0;
for (const f of files) {
  const { data, info } = await sharp(join(dir, f)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[(y * info.width + x) * 4 + 3] > 20) { l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x); b = Math.max(b, y); }
}
const pad = 4;
const box = { left: Math.max(0, l - pad), top: Math.max(0, t - pad), width: r - l + 1 + pad * 2, height: b - t + 1 + pad * 2 };
const W = Math.round((box.width * H) / box.height);
const frames = await Promise.all(files.map((f) => sharp(join(dir, f)).extract(box).resize(W, H).png().toBuffer()));
await sharp({ create: { width: W * frames.length, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(frames.map((input, i) => ({ input, left: i * W, top: 0 })))
  .webp({ quality: 88, alphaQuality: 100 })
  .toFile("public/event-templates/circus/panda-peek.webp");
console.log({ frames: files.length, box, frame: [W, H], ratio: (W / H).toFixed(4) });
