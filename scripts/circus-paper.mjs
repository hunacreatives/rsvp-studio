// Run: node scripts/circus-paper.mjs public/event-templates/circus/el-paper.webp
// Generates the Circus note's paper: a cream watercolour sheet, deckled (softly torn) edges,
// fibres and blooms, its edges a little toned. Output: el-paper.webp (transparent outside the sheet).
import sharp from "sharp";
const [W, H] = [900, 2000], M = 34; // sheet size, margin for the torn edge
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const grid = (gw, gh) => { const g = new Float32Array((gw + 2) * (gh + 2)); for (let i = 0; i < g.length; i++) g[i] = rnd(); return { g, gw: gw + 2 }; };
const sm = (t) => t * t * (3 - 2 * t);
const vnoise = (G, x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi), w = G.gw;
  const a = G.g[yi * w + xi], b = G.g[yi * w + xi + 1], c = G.g[(yi + 1) * w + xi], d = G.g[(yi + 1) * w + xi + 1];
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; };
const fbm = (Gs, x, y, s0) => { let v = 0, amp = 0.5, s = s0, tot = 0; for (const G of Gs) { v += vnoise(G, x / s, y / s) * amp; tot += amp; amp *= 0.5; s /= 2; } return v / tot; };
const mk = (s0, oct) => Array.from({ length: oct }, (_, k) => grid(Math.ceil(W / (s0 / 2 ** k)) + 2, Math.ceil(H / (s0 / 2 ** k)) + 2));
const BLOOM = mk(260, 4), FIB = mk(5, 2), MOT = mk(60, 3);
// the torn edge: a 1D wobble per side (two scales)
const edge = (n, s) => { const G = grid(Math.ceil(n / 40) + 2, 2), F = grid(Math.ceil(n / 7) + 2, 2);
  return Float32Array.from({ length: n }, (_, i) => vnoise(G, i / 40, 0.5) * 12 + vnoise(F, i / 7, 0.5) * 4.5 + s); };
const eT = edge(W, 0), eB = edge(W, 0), eL = edge(H, 0), eR = edge(H, 0);
const px = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  // signed distance inside the sheet, from the nearest torn edge
  const d = Math.min(y - (M - 14 + eT[x]), H - 1 - y - (M - 14 + eB[x]), x - (M - 14 + eL[y]), W - 1 - x - (M - 14 + eR[y]));
  const a = Math.max(0, Math.min(1, (d + 0.8) / 1.6));
  if (a <= 0) continue;
  const bloom = fbm(BLOOM, x, y, 260) - 0.5; // broad watercolour wash
  const mot = fbm(MOT, x, y, 60) - 0.5; // smaller mottling
  const fib = fbm(FIB, x * 0.35, y, 5) - 0.5; // fibres, a little stretched along the sheet
  const tone = Math.max(0, 1 - d / 26) ** 1.6; // the edge toned, as paper is
  let r = 250 + bloom * 10 + mot * 5 + fib * 6, g = 243 + bloom * 12 + mot * 5 + fib * 6, b = 230 + bloom * 16 + mot * 6 + fib * 6;
  r -= tone * 14; g -= tone * 24; b -= tone * 38; // warm, a little darker at the torn edge
  const i = (y * W + x) * 4;
  px[i] = Math.max(0, Math.min(255, r)); px[i + 1] = Math.max(0, Math.min(255, g)); px[i + 2] = Math.max(0, Math.min(255, b)); px[i + 3] = Math.round(a * 255);
}
await sharp(px, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 88, alphaQuality: 90 }).toFile(process.argv[2]);
console.log("ok", W, H);
