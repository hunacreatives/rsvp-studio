// The studio's painted valance (04 Elements/banner.png: a red band of white dots over gold scallops),
// cut out and laid side by side with its mirror image, so it repeats seamlessly across any width:
//   node scripts/circus-banner.mjs "<banner.png>"  ->  public/event-templates/circus/el-banner.webp
import sharp from "sharp";

const src = process.argv[2];
if (!src) throw new Error("usage: node scripts/circus-banner.mjs <banner.png>");
const H = 160;

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
let top = Infinity, bot = 0, l = Infinity, r = 0;
for (let y = 0; y < info.height; y++)
  for (let x = 0; x < info.width; x++)
    if (data[(y * info.width + x) * 4 + 3] > 40) {
      top = Math.min(top, y); bot = Math.max(bot, y); l = Math.min(l, x); r = Math.max(r, x);
    }
// straight cut at the ends (inside the faint edge), so the mirrored copies meet cleanly
l += 2; r -= 2;
const cut = await sharp(src).extract({ left: l, top, width: r - l + 1, height: bot - top + 1 }).resize({ height: H }).png().toBuffer();
const { width: W } = await sharp(cut).metadata();
const flip = await sharp(cut).flop().png().toBuffer();
await sharp({ create: { width: W * 2, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: cut, left: 0, top: 0 }, { input: flip, left: W, top: 0 }])
  .webp({ quality: 88, alphaQuality: 100 })
  .toFile("public/event-templates/circus/el-banner.webp");
console.log({ crop: [l, top, r, bot], tile: [W * 2, H], ratio: (W / H).toFixed(4) });
