/* global process, console, Buffer -- Node */
// Circus's painted art (the studio's watercolours), made into what the page shows.
//
//   node scripts/circus-art.mjs curtain "<folder with frame_01.png, frame_02.png …>"
//     The opening curtain, closed to open: public/event-templates/circus/curtain-1.webp,
//     curtain-2.webp … (one a frame, not one long strip: a strip of big frames is more than a phone
//     will decode whole), with the white stage between the curtains cut out so the ticket and the
//     page show through, and the pearl garlands painted along the top taken out: the page hangs
//     string lights there instead, where they were (written to templates/circus/lights.ts).
//   node scripts/circus-art.mjs elements "<folder>" [only-these.jpg …]
//     The invitation's pieces (the animals, the balloons, the wagon, the popcorn, and the sheet of
//     small things: the big top, the bunting, balls, drums, treats): public/event-templates/circus/
//     el-<name>.webp, each cut out of its white paper and trimmed, at most 1000px on a side; the sheet
//     (named in hex digits, as it came) cut into its pieces by where each is on it (SHEET below).
//   node scripts/circus-art.mjs hero "<background.jpg>" "<backdrop.png>" ["<frame.svg|png>" | -] ["<garland.png>"]
//     The invitation's backdrop: the fox and the lion (and their balloons) lifted off the harlequin they
//     were painted on (the strips along its top and bottom edges, another picture's edge and a grey band,
//     trimmed off; its own bunting and marquee frame left behind) and laid on the studio's backdrop (now
//     the coral label, its frame painted on it), the lion moved down to stand on its floor:
//     public/event-templates/circus/hero-bg.webp, clear where its red swirl shows; the swirl drawn whole on
//     a square of its own, to turn behind it: hero-swirl.webp (SWIRL below; the page places it by where
//     its middle is, styles.ts: .ck-hero__swirl); the frame's bulbs lit, every other one on each of
//     hero-bulbs-a.webp and hero-bulbs-b.webp, to take turns over the backdrop's own, dimmed. With a frame (for a backdrop without one; "-" for none):
//     the studio's watercolour frame, its white cleared, at the top. With the garland (the crossed one,
//     both its strings reaching the edges): el-garland.webp, cut out of its white, for the page to hang
//     across its last section. The page sets the name in the frame by where it is on the picture
//     (styles.ts: .ck-hero__title), so art of another layout needs it moved there.
//   node scripts/circus-art.mjs ticket "<ticket.png>"
//     The admission ticket: public/event-templates/circus/ticket.webp, the white round it cut out
//     so its notched edge and its shadow show.
//     (Another child's name on it: scripts/circus-ticket-name.mjs letters it on the studio's ticket
//     first, in Rye, painted as the original name is; then this, on what that makes.)
//   node scripts/circus-art.mjs star "<folder with star_frame_01.svg, star_frame_02.svg …>"
//     The turning star (the studio's watercolour, drawn as shapes, a frame a file): its white ground
//     left out, every frame cropped alike round all of them, side by side on one strip, each STAR_H tall:
//     public/event-templates/circus/star.webp, played as a flip-book (styles.ts: .ck-hero__star).
//   node scripts/circus-art.mjs lion "<folder with lion_frame_01.png, lion_frame_02.png …>"
//     The lion on his star ball, his tail swishing (the studio's watercolour, a frame a file, any number
//     of them), cut out of its white, made a flip-book strip as the star is: lion.webp
//     (styles.ts: .ck-hero__lion), standing on the backdrop's floor where its lion on a drum was.
//   node scripts/circus-art.mjs rabbit "<folder with rabbit_frame_01.png, rabbit_frame_02.png …>"
//     The rabbit peeping out of a magician's top hat (the studio's watercolour, a frame a file), cut
//     out of its white, made a flip-book strip as the lion is: rabbit.webp (styles.ts:
//     .ck-letter__rabbit), at the note's corner where the cotton candy was.
//   node scripts/circus-art.mjs fox "<folder with fox_frame_01.png, fox_frame_02.png …>"
//     The fox on his unicycle under a red umbrella (the studio's watercolour, a frame a file), cut out
//     of its white (the paper inside the wheel cleared too), made a flip-book strip as the lion is:
//     fox.webp (styles.ts: .ck-hero__fox), riding on the red pedestal where the striped ball was.
//   node scripts/circus-art.mjs panda "<folder with panda_frame_01.png, panda_frame_02.png …>"
//     The panda juggling on its drum (the studio's watercolour, a frame a file), cut out of its white
//     (its own white face held back, as the rabbit's is), made a flip-book strip as the lion is:
//     panda.webp (styles.ts: .ck-hero__panda), on the floor at the left where the fox was.
//   node scripts/circus-art.mjs frame "<Red Frame.png>"
//     The red watercolour ring with its white dots (the studio's, already clear round it and in its
//     middle), squared on the ring's own middle and made smaller: el-red-frame.webp (styles.ts:
//     .ck-portrait__ring), the star of the show's photo inside it.
//   node scripts/circus-art.mjs seal "<seal_balancing_ball.png>"
//     The seal spinning a ball on its nose (the studio's watercolour, an animated PNG, its frames in the
//     one file), cut out of its white, made a flip-book strip as the lion is: seal.webp
//     (styles.ts: .ck-hero__seal), on the floor where the backdrop's fox on its unicycle was.
//   node scripts/circus-art.mjs bunting "<Circus Garland.png>"
//     The pennant garland (two strings of pennants, sagging, their ends at its edges) cut out of its
//     white, cropped to its strings' ends, and set beside itself mirrored: el-bunting.webp, a strip that
//     repeats without a seam (each copy meets the next at its strings' ends), BUNTING_H tall, hung along
//     the top of the cream sections (styles.ts: .ck-sec--band).
//   node scripts/circus-art.mjs ribbon "<public/event-templates/circus/ticket.webp>"
//     The ticket's red ribbon ("The Greatest Show"), lifted off its cream paper: el-ribbon.webp, for the
//     invitation's poster to wear across the foot of its frame, as the ticket wears it.
//   node scripts/circus-art.mjs tone "<public/event-templates/circus/el-balloon-red.webp>"
//     A painted balloon's watercolour (its blooms, its darker rim, its shine) without its colour, for
//     the page to lay over a balloon of any colour: el-balloon-tone.webp, grey where the paint is its
//     usual depth, darker and lighter where it is, clear round it (its clear is the balloon's shape).
//     The page fills the shape with the host's colour and lays this on it, hard-light
//     (styles.ts: .ck-wb), for the "What to wear" balloons.
// The page (templates/circus/styles.ts: CURTAIN, TICKET) assumes the art's count and shape: the
// curtain 7 frames at 1080 × 1920, the ticket 883 × 1558 once trimmed, torn along y = 1054 (its upper
// perforated line). Art of another count or shape needs them changed there to match.
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
sharp.cache(false);

const [what, src, ...only] = process.argv.slice(2);
if (!src || !["curtain", "ticket", "elements", "hero", "star", "lion", "rabbit", "fox", "panda", "seal", "bunting", "ribbon", "tone", "frame"].includes(what))
  throw new Error("usage: node scripts/circus-art.mjs curtain <frames folder> | ticket <ticket.png> | elements <folder> [files…] | hero <background.jpg> <backdrop.png> <frame.svg> [garland.png] | star <svg frames folder> | lion <png frames folder> | rabbit <png frames folder> | fox <png frames folder>");
const out = "public/event-templates/circus";
mkdirSync(out, { recursive: true });

// Small art is scaled up 3× (Lanczos) so the browser stretches it less; big art kept as it is.
const UPSCALE_BELOW = 1000;

/** Make the white clear: every near-white pixel joined to the seeds (and, with `patches`, any other
 *  white patch big enough not to be a highlight; or, `patches` a test, each white patch it passes:
 *  given the patch's pixels), with its edge feathered (white taken out of the
 *  edge pixels, as "colour to alpha" does) so no white fringe is left. */
function cutWhite(data, w, h, seeds, patches, strict = false) {
  const px = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
  const white = (i) => {
    const [r, g, b] = px(i);
    // strict: only the paper's own pure white (art painted with whites of its own, ~240, keeps them)
    return strict ? Math.min(r, g, b) >= 247 && Math.max(r, g, b) - Math.min(r, g, b) <= 10 : Math.min(r, g, b) >= 232 && Math.max(r, g, b) - Math.min(r, g, b) <= 18;
  };
  const clear = new Uint8Array(w * h);
  const stack = [...seeds];
  const fill = (mark) => {
    const got = [];
    while (stack.length) {
      const i = stack.pop();
      if (mark[i] || !white(i)) continue;
      mark[i] = 1;
      got.push(i);
      const x = i % w,
        y = (i / w) | 0;
      if (x > 0) stack.push(i - 1);
      if (x < w - 1) stack.push(i + 1);
      if (y > 0) stack.push(i - w);
      if (y < h - 1) stack.push(i + w);
    }
    return got;
  };
  fill(clear);
  if (patches) {
    const seen = new Uint8Array(w * h);
    const minPatch = Math.round((w * h) / 1070);
    for (let i = 0; i < w * h; i++) {
      if (clear[i] || seen[i] || !white(i)) continue;
      stack.push(i);
      const got = fill(seen);
      if (typeof patches === "function" ? got.length >= 4 && patches(got) : got.length >= minPatch) for (const j of got) clear[j] = 1;
    }
  }
  // the edge: within 2px of the cleared white
  const near = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (clear[i]) continue;
      for (let dy = -2; dy <= 2 && !near[i]; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx,
            yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h && clear[yy * w + xx]) {
            near[i] = 1;
            break;
          }
        }
    }
  for (let i = 0; i < w * h; i++) {
    if (clear[i]) {
      data[i * 4 + 3] = 0;
      continue;
    }
    if (!near[i]) continue;
    const c = px(i);
    const a = Math.max(...c.map((v) => (255 - v) / 255));
    if (a <= 0) {
      data[i * 4 + 3] = 0;
      continue;
    }
    for (let k = 0; k < 3; k++) data[i * 4 + k] = Math.round(Math.min(255, Math.max(0, (c[k] - 255 * (1 - a)) / a)));
    data[i * 4 + 3] = Math.round(a * 255);
  }
}

async function save(file, seeds, patches, to, trim = false, prep = null) {
  const { data, info } = await sharp(readFileSync(file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let { width: w, height: h } = info;
  if (prep) prep(data, w, h);
  cutWhite(data, w, h, seeds(w, h), patches);
  let img = sharp(data, { raw: { width: w, height: h, channels: 4 } });
  if (trim) {
    // down to the painted part: the box round every pixel that isn't clear
    let l = w,
      t = h,
      r = -1,
      b = -1;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (data[(y * w + x) * 4 + 3] > 8) {
          l = Math.min(l, x);
          r = Math.max(r, x);
          t = Math.min(t, y);
          b = Math.max(b, y);
        }
    console.log(`trimmed to x ${l}-${r}, y ${t}-${b} of ${w}×${h}`);
    img = sharp(
      await img
        .extract({ left: l, top: t, width: r - l + 1, height: b - t + 1 })
        .png()
        .toBuffer(),
    );
    w = r - l + 1;
    h = b - t + 1;
  }
  const k = h < UPSCALE_BELOW ? 3 : 1;
  await img
    .resize(w * k, h * k, { kernel: "lanczos3", fit: "fill" })
    .webp({ quality: 80, alphaQuality: 90, effort: 6 })
    .toFile(join(out, to));
  console.log(`${file} → ${to} (${w * k}×${h * k})`);
}

/* ---------- the curtain's garlands: the painted pearls taken out, and where they were, so the page
   can hang string lights there instead */

// the garlands hang in the curtain's top quarter, on the valance and the tops of the drapes
const GARLAND_BAND = 0.25;

/** The pearls: golden, saturated pixels (not the cream pennants, the red or the teal), with enough
 *  gold round each to be a bead and not a fleck in the cloth. */
function pearls(data, w, h, C = 4) {
  const band = Math.round(h * GARLAND_BAND),
    n = w * band;
  const gold = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = data[i * C],
      g = data[i * C + 1],
      b = data[i * C + 2];
    const mx = Math.max(r, g, b),
      mn = Math.min(r, g, b);
    if (mx === mn || mx < 150) continue;
    let hue = mx === r ? (60 * (g - b)) / (mx - mn) : mx === g ? 120 + (60 * (b - r)) / (mx - mn) : 240 + (60 * (r - g)) / (mx - mn);
    if (hue < 0) hue += 360;
    if (hue >= 24 && hue <= 58 && (mx - mn) / mx >= 0.33) gold[i] = 1;
  }
  const bead = new Uint8Array(n);
  for (let y = 0; y < band; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!gold[i]) continue;
      let c = 0;
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const xx = x + dx,
            yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < band && gold[yy * w + xx]) c++;
        }
      if (c >= 14) bead[i] = 1;
    }
  return { bead, band };
}

/** Take the pearls out: each bead, its highlight, outline and shadow and the thread between, filled
 *  with the colour from round it (smoothed, at the smallest scale that reaches) and the cloth's grain
 *  copied in from nearby; over the stage, made clear. */
function unpearl(data, w, h, C = 4) {
  const { bead, band } = pearls(data, w, h, C);
  const n = w * band;
  const R = Math.max(6, Math.round(w / 115));
  const mask = dilate(bead, w, band, R);
  const ch = [0, 1, 2].map((k) => Float32Array.from({ length: n }, (_, i) => data[i * C + k]));
  const wgt = Float32Array.from({ length: n }, (_, i) => (mask[i] ? 0 : 1));
  const smooth = [0, 1, 2].map(() => new Float32Array(n));
  const done = new Uint8Array(n);
  for (const rad of [4, 8, 16, 32, 64]) {
    const bw = blur(wgt, w, band, rad);
    const bc = ch.map((a) =>
      blur(
        a.map((v, i) => v * wgt[i]),
        w,
        band,
        rad,
      ),
    );
    for (let i = 0; i < n; i++) {
      if (done[i] || (bw[i] <= 0.25 && rad < 64)) continue;
      for (let k = 0; k < 3; k++) smooth[k][i] = bw[i] > 1e-4 ? bc[k][i] / bw[i] : ch[k][i];
      done[i] = 1;
    }
  }
  const offs = [];
  for (let d = R * 3; d <= R * 14; d += R) offs.push([0, -d], [0, d], [-d, 0], [d, 0], [-d, -d], [d, d], [d, -d], [-d, d]);
  for (let y = 0; y < band; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!mask[i]) continue;
      if (Math.min(smooth[0][i], smooth[1][i], smooth[2][i]) >= 196) {
        // clear here and now: a patch of it the pearls closed off from the stage would be missed
        data[i * C] = data[i * C + 1] = data[i * C + 2] = 255;
        data[i * C + 3] = 0;
        continue;
      }
      let grain = [0, 0, 0];
      for (const [dx, dy] of offs) {
        const xx = x + dx,
          yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= band) continue;
        const j = yy * w + xx;
        if (mask[j]) continue;
        if (Math.abs(smooth[0][j] - smooth[0][i]) + Math.abs(smooth[1][j] - smooth[1][i]) + Math.abs(smooth[2][j] - smooth[2][i]) > 45) continue;
        grain = [0, 1, 2].map((k) => Math.max(-28, Math.min(28, ch[k][j] - smooth[k][j])));
        break;
      }
      for (let k = 0; k < 3; k++) data[i * C + k] = Math.round(Math.max(0, Math.min(255, smooth[k][i] + grain[k])));
    }
  // the pearls' pale haze over the stage (too pink for the cut): every pale pixel joined to what
  // was cleared above, cleared too (the cream pennants, ringed by red, aren't reached)
  const stack = [];
  for (let i = 0; i < n; i++) if (mask[i] && data[i * C + 3] === 0) stack.push(i);
  while (stack.length) {
    const i = stack.pop(),
      x = i % w;
    for (const j of [i - 1, i + 1, i - w, i + w]) {
      if (j < 0 || j >= n || Math.abs((j % w) - x) > 1 || data[j * C + 3] === 0) continue;
      if (Math.min(data[j * C], data[j * C + 1], data[j * C + 2]) < 200) continue;
      data[j * C] = data[j * C + 1] = data[j * C + 2] = 255;
      data[j * C + 3] = 0;
      stack.push(j);
    }
  }
}

/** Where the pearls were: a point a bead (touching beads, painted as one blob, split by k-means), and
 *  the strands joining them, as a tree over the near pairs (no loops where garlands cross). */
async function pearlLights(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w } = info;
  const { bead, band } = pearls(data, w, info.height);
  const lab = new Int32Array(w * band).fill(-1),
    blobs = [];
  for (let i = 0; i < w * band; i++) {
    if (!bead[i] || lab[i] >= 0) continue;
    const st = [i],
      px = [];
    lab[i] = blobs.length;
    while (st.length) {
      const j = st.pop(),
        x = j % w;
      px.push(j);
      for (const k of [j - 1, j + 1, j - w, j + w])
        if (k >= 0 && k < w * band && bead[k] && lab[k] < 0 && Math.abs((k % w) - x) <= 1) {
          lab[k] = blobs.length;
          st.push(k);
        }
    }
    blobs.push(px);
  }
  const real = blobs.filter((p) => p.length >= 60);
  const med = real.map((p) => p.length).sort((a, b) => a - b)[real.length >> 1];
  const pts = [];
  for (const px of real) {
    const k = Math.max(1, Math.round(px.length / med));
    const P = px.map((j) => [j % w, (j / w) | 0]);
    let cs = Array.from({ length: k }, (_, i) => P[Math.floor(((i + 0.5) * P.length) / k)].slice());
    for (let it = 0; it < 15; it++) {
      const acc = cs.map(() => [0, 0, 0]);
      for (const [x, y] of P) {
        let b = 0,
          bd = Infinity;
        cs.forEach(([cx, cy], i) => {
          const d = (x - cx) ** 2 + (y - cy) ** 2;
          if (d < bd) {
            bd = d;
            b = i;
          }
        });
        acc[b][0] += x;
        acc[b][1] += y;
        acc[b][2]++;
      }
      cs = cs.map((c, i) => (acc[i][2] ? [acc[i][0] / acc[i][2], acc[i][1] / acc[i][2]] : c));
    }
    pts.push(...cs);
  }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const reach = Math.sqrt(med / Math.PI) * 2 * 2.1;
  const pairs = [];
  pts.forEach(([x, y], i) =>
    pts.forEach(([u, v], j) => {
      if (j <= i) return;
      const d = Math.hypot(x - u, y - v);
      if (d < reach) pairs.push([d, i, j]);
    }),
  );
  pairs.sort((p, q) => p[0] - q[0]);
  const par = pts.map((_, i) => i);
  const find = (i) => (par[i] === i ? i : (par[i] = find(par[i])));
  const wires = [];
  for (const [, i, j] of pairs) {
    const a = find(i),
      b = find(j);
    if (a === b) continue;
    par[a] = b;
    wires.push([i, j]);
  }
  return {
    bulbs: pts.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]),
    wires,
    w,
    h: info.height,
  };
}

function dilate(m, w, h, r) {
  const tmp = new Uint8Array(w * h),
    out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0, last = -1e9; x < w; x++) {
      if (m[y * w + x]) last = x;
      if (x - last <= r) tmp[y * w + x] = 1;
    }
    for (let x = w - 1, last = 1e9; x >= 0; x--) {
      if (m[y * w + x]) last = x;
      if (last - x <= r) tmp[y * w + x] = 1;
    }
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0, last = -1e9; y < h; y++) {
      if (tmp[y * w + x]) last = y;
      if (y - last <= r) out[y * w + x] = 1;
    }
    for (let y = h - 1, last = 1e9; y >= 0; y--) {
      if (tmp[y * w + x]) last = y;
      if (last - y <= r) out[y * w + x] = 1;
    }
  }
  return out;
}

/** A box blur three times over (near enough a gaussian), its edges held. */
function blur(src, w, h, r) {
  const a = Float32Array.from(src),
    b = new Float32Array(w * h);
  const at = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  for (let p = 0; p < 3; p++) {
    for (let y = 0; y < h; y++) {
      let s = 0;
      for (let x = -r; x <= r; x++) s += a[y * w + at(x, 0, w - 1)];
      for (let x = 0; x < w; x++) {
        b[y * w + x] = s / (2 * r + 1);
        s += a[y * w + at(x + r + 1, 0, w - 1)] - a[y * w + at(x - r, 0, w - 1)];
      }
    }
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += b[at(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = s / (2 * r + 1);
        s += b[at(y + r + 1, 0, h - 1) * w + x] - b[at(y - r, 0, h - 1) * w + x];
      }
    }
  }
  return a;
}

/** The invitation's pieces (the marquee frame, the fox, the lion, their balloons) lifted off the
 *  backdrop they were painted on, as an alpha mask (and their edge pixels with the backdrop unmixed
 *  from them), so they can stand on another. The backdrop: the harlequin (it repeats every 74px
 *  across and 230px down, so what it is behind a piece is the middle of its copies), the strip of
 *  little flags along the stage's edge (one every ~23px, read where nothing stands on it) and the
 *  pale floor. Rows are of the picture with its edges trimmed (TOP). */
const HARLEQUIN_X = 74,
  HARLEQUIN_Y = 230,
  STRIP = [945, 976],
  STRIP_CLEAN = [
    [385, 455],
    [688, 736],
  ];
const NEAR = 3,
  BUNTING_ROWS = 170,
  FRAME = [55, 225, 685, 690],
  PANEL = [368, 450];
// the balloon in front of the frame (kept when the frame isn't), and where the studio's frame goes
// instead (its height and its top, on the picture as trimmed; across, in the middle)
const BALLOON = { x: 213, y: 651, rx: 57, ry: 69 },
  PLATE = { height: 720, y: 40 };
const LION_DOWN = 72;
// the three balloons, lifted (each where it is once the lion has moved, its knot's box, and how far up
// (the one at the frame over to its edge too, clear of the name):
// the lion's no further than it still covers the drum's foot it hid; the wheel's rim behind the blue
// one, under WHEEL, drawn round again)
const LIFT = [
  { x: 213, y: 651, rx: 57, ry: 69, knot: [208, 711, 238, 743], tint: "pink", up: 70, left: 70, moved: 0, inner: -6 },
  { x: 591, y: 1124, rx: 59, ry: 68, knot: [528, 1150, 568, 1205], tint: "pink", up: 50, left: 0, moved: LION_DOWN, inner: -2 },
  { x: 196, y: 1219, rx: 56, ry: 69, knot: [205, 1268, 248, 1288], tint: "blue", up: 100, left: 0, moved: 0, inner: -6 },
];
const WHEEL = [66, 1096, 200, 1230];
// the art's whites that run into the backdrop's own: the fox's belly (as it is) and its tail's tip
// (where it's warm, as the harlequin's white isn't)
const KEEP = [
  {
    warm: false,
    at: [
      [118, 922],
      [196, 922],
      [194, 950],
      [188, 965],
      [179, 980],
      [166, 995],
      [156, 1006],
      [133, 1008],
      [130, 985],
      [127, 955],
    ],
  },
  {
    warm: true,
    at: [
      [10, 796],
      [45, 794],
      [70, 800],
      [92, 815],
      [104, 842],
      [80, 866],
      [26, 868],
      [24, 835],
      [12, 812],
    ],
  },
];
function lift(data, w, h) {
  const N = w * h,
    at = (x, y, c) => data[(y * w + x) * 3 + c];
  const med = (a) => a.sort((p, q) => p - q)[a.length >> 1];
  const [S0, S1] = STRIP;
  // the backdrop behind each pixel, above the floor
  const B = new Float32Array(N * 3);
  for (let y = 0; y < S0; y++)
    for (let x = 0; x < w; x++) {
      const ch = [[], [], []];
      for (let yy = y % HARLEQUIN_Y; yy < S0; yy += HARLEQUIN_Y) for (let xx = x % HARLEQUIN_X; xx < w; xx += HARLEQUIN_X) for (let c = 0; c < 3; c++) ch[c].push(at(xx, yy, c));
      for (let c = 0; c < 3; c++) B[(y * w + x) * 3 + c] = med(ch[c]);
    }
  let period = 23.4,
    least = Infinity;
  for (let p = 22.8; p <= 24; p += 0.01) {
    let s = 0,
      n = 0;
    for (let y = S0; y < S1; y++)
      for (let x = STRIP_CLEAN[0][0]; x < STRIP_CLEAN[0][1]; x++)
        for (let k = Math.ceil((STRIP_CLEAN[1][0] - x) / p); x + k * p < STRIP_CLEAN[1][1]; k++) {
          const xx = Math.round(x + k * p);
          if (xx >= w) break;
          for (let c = 0; c < 3; c++) s += Math.abs(at(x, y, c) - at(xx, y, c));
          n += 3;
        }
    if (n && s / n < least) [least, period] = [s / n, p];
  }
  for (let y = S0; y < S1; y++)
    for (let x = 0; x < w; x++) {
      const ch = [[], [], []];
      for (const [a, b] of STRIP_CLEAN)
        for (let xx = a; xx < Math.min(b, w); xx++) {
          const d = (xx - x) / period;
          if (Math.abs(d - Math.round(d)) * period < 0.5) for (let c = 0; c < 3; c++) ch[c].push(at(xx, y, c));
        }
      for (let c = 0; c < 3; c++) B[(y * w + x) * 3 + c] = ch[c].length ? med(ch[c]) : -1;
    }
  // what isn't the backdrop (the floor: pale, and not blue or pink); none of the old bunting
  const fg = new Uint8Array(N);
  for (let y = BUNTING_ROWS; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        r = at(x, y, 0),
        g = at(x, y, 1),
        b = at(x, y, 2);
      if (y < S1) {
        // against the backdrop there, or on the harlequin a few pixels off (it drifts a little across the
        // picture; the strip's flags are too many colours for that)
        const near = y < S0 ? NEAR : 0;
        let least = Infinity;
        for (let dy = -near; dy <= near; dy++)
          for (let dx = -near; dx <= near; dx++) {
            const xx = x + dx,
              yy = y + dy;
            if (xx < 0 || xx >= w || yy < 0 || yy >= S1 || (y < S0 && yy >= S0)) continue;
            const j = (yy * w + xx) * 3;
            least = Math.min(least, Math.max(Math.abs(r - B[j]), Math.abs(g - B[j + 1]), Math.abs(b - B[j + 2])));
          }
        fg[i] = least > 34 ? 1 : 0;
      } else {
        const lo = Math.min(r, g, b),
          hi = Math.max(r, g, b);
        fg[i] = lo >= 200 && b <= r + 6 && hi - lo <= 48 && r - g <= 14 && g - r <= 10 ? 0 : 1;
      }
    }
  const groups = (pred, each) => {
    const seen = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (seen[i] || !pred(i)) continue;
      const st = [i],
        px = [];
      seen[i] = 1;
      while (st.length) {
        const j = st.pop(),
          x = j % w,
          y = (j / w) | 0;
        px.push(j);
        for (const k of [x > 0 && j - 1, x < w - 1 && j + 1, y > 0 && j - w, y < h - 1 && j + w])
          if (k !== false && !seen[k] && pred(k)) {
            seen[k] = 1;
            st.push(k);
          }
      }
      each(px);
    }
  };
  groups(
    (i) => fg[i],
    (px) => {
      if (px.length < 80) for (const j of px) fg[j] = 0;
    },
  );
  // the backdrop held inside a piece: a hole is the art's own (white or pale) unless the harlequin's blue
  // shows in it, or it's the floor (between the wheel's spokes); the frame's middle and its lamps kept
  groups(
    (i) => !fg[i],
    (px) => {
      let edge = false,
        blue = 0,
        floor = 0,
        inFrame = true;
      for (const j of px) {
        const x = j % w,
          y = (j / w) | 0;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
        if (y < S0 && B[j * 3 + 2] - B[j * 3] > 14 && data[j * 3 + 2] - data[j * 3] > 12) blue++;
        if (y >= S1) floor++;
        if (x < FRAME[0] || y < FRAME[1] || x > FRAME[2] || y > FRAME[3]) inFrame = false;
      }
      if (edge) return;
      const own = px.includes(PANEL[1] * w + PANEL[0]) || (inFrame && px.length < 400) || !(blue >= 20 || (floor > px.length / 2 && px.length > 150));
      if (own) for (const j of px) fg[j] = 1;
    },
  );
  const inside = (P, x, y) => {
    let c = false;
    for (let a = 0, b = P.length - 1; a < P.length; b = a++) {
      const [xa, ya] = P[a],
        [xb, yb] = P[b];
      if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) c = !c;
    }
    return c;
  };
  for (const { warm, at: P } of KEEP) {
    const xs = P.map((p) => p[0]),
      ys = P.map((p) => p[1]);
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++)
      for (let x = Math.min(...xs); x <= Math.max(...xs); x++) if (inside(P, x + 0.5, y + 0.5) && (!warm || at(x, y, 0) - at(x, y, 2) >= 12)) fg[y * w + x] = 1;
  }
  // the edge: each pixel within 2px of the backdrop taken as a mix of the piece (its pixels further in)
  // and the backdrop (its model, or on the floor the floor beside it), and the backdrop's part taken out
  const dist = new Uint8Array(N).fill(255);
  let ring = [];
  for (let i = 0; i < N; i++)
    if (!fg[i]) {
      dist[i] = 0;
      ring.push(i);
    }
  for (let d = 1; d <= 4; d++) {
    const next = [];
    for (const i of ring) {
      const x = i % w,
        y = (i / w) | 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx,
            yy = y + dy,
            j = yy * w + xx;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h && dist[j] > d) {
            dist[j] = d;
            next.push(j);
          }
        }
    }
    ring = next;
  }
  const out = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    for (let c = 0; c < 3; c++) out[i * 4 + c] = data[i * 3 + c];
    out[i * 4 + 3] = fg[i] ? 255 : 0;
    if (!fg[i] || dist[i] > 2) continue;
    const x = i % w,
      y = (i / w) | 0,
      F = [0, 0, 0],
      K = [0, 0, 0];
    let nf = 0,
      nk = 0;
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const xx = x + dx,
          yy = y + dy,
          j = yy * w + xx;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        if (fg[j] && dist[j] >= 3) {
          nf++;
          for (let c = 0; c < 3; c++) F[c] += data[j * 3 + c];
        }
        if (!fg[j] && dx * dx + dy * dy <= 9) {
          nk++;
          for (let c = 0; c < 3; c++) K[c] += yy < S1 && B[j * 3] >= 0 ? B[j * 3 + c] : data[j * 3 + c];
        }
      }
    if (!nf || !nk) continue;
    let ff = 0,
      cf = 0;
    for (let c = 0; c < 3; c++) {
      F[c] /= nf;
      K[c] /= nk;
      ff += (F[c] - K[c]) ** 2;
      cf += (data[i * 3 + c] - K[c]) * (F[c] - K[c]);
    }
    if (ff < 400) continue; // the piece about the backdrop's colour there: left whole
    const a = Math.max(0, Math.min(1, cf / ff));
    out[i * 4 + 3] = Math.round(a * 255);
    if (a > 0.05) for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.max(0, Math.min(255, Math.round(K[c] + (data[i * 3 + c] - K[c]) / a)));
  }
  return out;
}

/** A painting's own whites, inside its outline (where the paper's white can't reach once every gap in
 *  the outline up to 2·gap px is closed): each nudged just off pure white, so cutWhite leaves it, and
 *  returned [index, r, g, b] to be put back after. */
function keepInside(data, w, h, gap) {
  const N = w * h;
  const paper = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) >= 247;
  // the painting grown by gap px: the paper only where it's at least that far from any paint
  const ink = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (!paper(i)) ink[i] = 1;
  let wall = ink;
  for (let k = 0; k < gap; k++) {
    const nx = wall.slice();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (wall[i]) continue;
        if ((x > 0 && wall[i - 1]) || (x < w - 1 && wall[i + 1]) || (y > 0 && wall[i - w]) || (y < h - 1 && wall[i + w])) nx[i] = 1;
      }
    wall = nx;
  }
  // the paper reached from the picture's edge past that wall, then grown back gap px over paper only
  const out = new Uint8Array(N);
  const st = [];
  for (let x = 0; x < w; x++) st.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) st.push(y * w, y * w + w - 1);
  while (st.length) {
    const i = st.pop();
    if (out[i] || wall[i]) continue;
    out[i] = 1;
    const x = i % w, y = (i / w) | 0;
    if (x > 0) st.push(i - 1);
    if (x < w - 1) st.push(i + 1);
    if (y > 0) st.push(i - w);
    if (y < h - 1) st.push(i + w);
  }
  for (let k = 0; k < gap + 1; k++) {
    const nx = out.slice();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (out[i] || !paper(i)) continue;
        if ((x > 0 && out[i - 1]) || (x < w - 1 && out[i + 1]) || (y > 0 && out[i - w]) || (y < h - 1 && out[i + w])) nx[i] = 1;
      }
    out.set(nx);
  }
  const held = [];
  for (let i = 0; i < N; i++)
    if (paper(i) && !out[i]) {
      held.push([i, data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]);
      data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = 240;
    }
  return held;
}

/** The paper keepInside held at an outline (a ring a few px wide where the painting's edge is soft)
 *  peeled off: near-white touching the clear, up to `depth` px in, then the new edge's white taken
 *  out (as "colour to alpha" does). */
function peel(data, w, h, depth) {
  const N = w * h;
  const pale = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) >= 236 && Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) - Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) <= 14;
  const touches = (i) => {
    const x = i % w, y = (i / w) | 0;
    return (x > 0 && !data[(i - 1) * 4 + 3]) || (x < w - 1 && !data[(i + 1) * 4 + 3]) || (y > 0 && !data[(i - w) * 4 + 3]) || (y < h - 1 && !data[(i + w) * 4 + 3]);
  };
  for (let k = 0; k < depth; k++) {
    const go = [];
    for (let i = 0; i < N; i++) if (data[i * 4 + 3] && pale(i) && touches(i)) go.push(i);
    if (!go.length) break;
    for (const i of go) data[i * 4 + 3] = 0;
  }
  for (let i = 0; i < N; i++) {
    if (!data[i * 4 + 3] || !touches(i)) continue;
    const c = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
    const a = Math.max(...c.map((v) => (255 - v) / 255));
    if (a <= 0.02) { data[i * 4 + 3] = 0; continue; }
    for (let k = 0; k < 3; k++) data[i * 4 + k] = Math.round(Math.min(255, Math.max(0, (c[k] - 255 * (1 - a)) / a)));
    data[i * 4 + 3] = Math.min(data[i * 4 + 3], Math.round(Math.min(1, a * 1.6) * 255));
  }
}

/** The pixels round a picture's edge, and every clear pixel of a cut-out: where its white starts. */
function rim(data, w, h) {
  const s = [];
  for (let x = 0; x < w; x++) s.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) s.push(y * w, y * w + w - 1);
  for (let i = 0; i < w * h; i++) if (data[i * 4 + 3] === 255 && data[i * 4] === 255 && data[i * 4 + 1] === 255 && data[i * 4 + 2] === 255) s.push(i);
  return s;
}

/** One piece: its paper's white cleared (pure white only: the art's own whites stay), trimmed to
 *  what's left, at most MAX px on a side (less for the pieces the page only ever shows small). */
const MAX = 1000;
const SMALL = {
  popcorn: 560,
  bunny: 620,
  ballons: 640,
  joker: 640,
  garland: 1400,
};
/** A balloon's painted string taken off (the page draws its own, that moves in the wind): below the
 *  balloon and its bow, where the piece narrows to the string, everything cleared. Prints where the
 *  string hung (its x, where it starts under the knot and where it ends, in the file's own pixels),
 *  for BALLOON_STRING in the template's styles. */
async function unstring(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const span = (y) => {
    let n = 0, sx = 0;
    for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 60) n++, (sx += x);
    return { n, x: n ? sx / n : 0 };
  };
  let body = 0, end = 0;
  for (let y = 0; y < h; y++) {
    const { n } = span(y);
    if (n > 60) body = y;
    if (n) end = y;
  }
  // the string's top: the first row under the balloon from which the next 20 are all string-thin
  let top = body;
  for (; top < end; top++) {
    let thin = true;
    for (let y = top; y < Math.min(end, top + 20) && thin; y++) thin = span(y).n <= 12;
    if (thin) break;
  }
  const x = span(Math.min(end, top + 12)).x;
  for (let y = top + 2; y < h; y++) for (let xx = 0; xx < w; xx++) data[(y * w + xx) * 4 + 3] = 0;
  await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .webp({ quality: 82, alphaQuality: 90, effort: 6 })
    .toBuffer()
    .then((buf) => writeFileSync(file, buf));
  console.log(`  string: ${JSON.stringify({ w, h, x: Math.round(x * 10) / 10, top, end })}`);
}

async function piece(data, w, h, to, patches, loose = false, edgeOnly = false) {
  // (edgeOnly: the white cleared from round the picture's edge only, not from every pure white in it,
  // for art with pure white highlights of its own)
  const seeds = edgeOnly ? [...Array.from({ length: w }, (_, x) => [x, (h - 1) * w + x]).flat(), ...Array.from({ length: h }, (_, y) => [y * w, y * w + w - 1]).flat()] : rim(data, w, h);
  cutWhite(data, w, h, seeds, patches, !loose);
  let l = w,
    t = h,
    r = -1,
    b = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3] > 8) {
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
  const cw = r - l + 1,
    ch = b - t + 1,
    k = Math.min(1, (SMALL[to.slice(3, -5)] ?? MAX) / Math.max(cw, ch));
  const cut = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: l, top: t, width: cw, height: ch })
    .png()
    .toBuffer();
  await sharp(cut)
    .resize(Math.round(cw * k), Math.round(ch * k), { kernel: "lanczos3" })
    .webp({ quality: 82, alphaQuality: 90, effort: 6 })
    .toFile(join(out, to));
  console.log(`${to} (${Math.round(cw * k)}×${Math.round(ch * k)})`);
}

/** A sheet of many things: each apart, found as the groups of painted pixels (within 14px of each
 *  other), in reading order. Each gets only its own pixels (a neighbour reaching into its box left out). */
async function sheet(data, w, h) {
  const ink = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4],
      g = data[i * 4 + 1],
      b = data[i * 4 + 2];
    ink[i] = Math.min(r, g, b) < 247 || Math.max(r, g, b) - Math.min(r, g, b) > 10 ? 1 : 0;
  }
  const R = 4,
    grown = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!ink[y * w + x]) continue;
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const xx = x + dx,
            yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h) grown[yy * w + xx] = 1;
        }
    }
  const lab = new Int32Array(w * h),
    boxes = [];
  for (let i = 0; i < w * h; i++) {
    if (!grown[i] || lab[i]) continue;
    const box = { id: boxes.length + 1, l: w, t: h, r: 0, b: 0, n: 0 },
      st = [i];
    while (st.length) {
      const j = st.pop();
      if (lab[j] || !grown[j]) continue;
      lab[j] = box.id;
      const x = j % w,
        y = (j / w) | 0;
      if (ink[j]) {
        box.n++;
        box.l = Math.min(box.l, x);
        box.r = Math.max(box.r, x);
        box.t = Math.min(box.t, y);
        box.b = Math.max(box.b, y);
      }
      if (x > 0) st.push(j - 1);
      if (x < w - 1) st.push(j + 1);
      if (y > 0) st.push(j - w);
      if (y < h - 1) st.push(j + w);
    }
    boxes.push(box);
  }
  // each group joined to the thing whose place on the sheet holds its middle (so the tent's flag goes
  // with the tent, and a speck with whatever it's beside)
  const groups = new Map();
  for (const bx of boxes) {
    if (bx.n < 40) continue;
    const cx = (bx.l + bx.r) / 2,
      cy = (bx.t + bx.b) / 2;
    const name = Object.keys(SHEET).find((k) => {
      const [l, t, r, b] = SHEET[k];
      return cx >= l * w && cx <= r * w && cy >= t * h && cy <= b * h;
    });
    if (!name) continue;
    groups.set(name, [...(groups.get(name) ?? []), bx]);
  }
  for (const [name, bxs] of groups) {
    const ids = new Set(bxs.map((b) => b.id)),
      M = 6;
    const l = Math.max(0, Math.min(...bxs.map((b) => b.l)) - M),
      t = Math.max(0, Math.min(...bxs.map((b) => b.t)) - M);
    const cw = Math.min(w, Math.max(...bxs.map((b) => b.r)) + M + 1) - l,
      ch = Math.min(h, Math.max(...bxs.map((b) => b.b)) + M + 1) - t;
    const part = Buffer.alloc(cw * ch * 4, 255);
    for (let y = 0; y < ch; y++)
      for (let x = 0; x < cw; x++) {
        const j = (t + y) * w + l + x;
        if (ids.has(lab[j])) data.copy(part, (y * cw + x) * 4, j * 4, j * 4 + 4);
      }
    await piece(part, cw, ch, `el-${name}.webp`, false);
  }
}
// where each thing is on the sheet (fractions of its width and height: left, top, right, bottom)
const SHEET = {
  "ball-small": [0.02, 0.02, 0.21, 0.17],
  tent: [0.02, 0.03, 0.63, 0.61],
  horn: [0.5, 0.04, 0.81, 0.22],
  icecream: [0.84, 0.02, 0.96, 0.19],
  "pedestal-red": [0.66, 0.2, 0.98, 0.33],
  "pedestal-blue": [0.67, 0.34, 0.98, 0.47],
  tickets: [0.74, 0.47, 0.93, 0.61],
  weight: [0.04, 0.63, 0.2, 0.8],
  "ball-mid": [0.24, 0.62, 0.45, 0.77],
  "ball-big": [0.48, 0.6, 0.73, 0.78],
  drum: [0.74, 0.61, 0.97, 0.74],
  "party-horn": [0.2, 0.77, 0.41, 0.84],
  "ball-blue": [0.42, 0.77, 0.59, 0.87],
  "icecream-2": [0.61, 0.74, 0.85, 0.86],
  bunting: [0.03, 0.78, 0.97, 0.98],
};

/** The backdrop's red swirl, to turn behind the rest: where it shows (down to the blue rail, round the
 *  frame), and the whole of it drawn again (its hidden part too: behind the frame and the floor) in a
 *  square round its middle. As many rays as leave the picture (round its edges, and along the rail),
 *  drawn even: all as wide, evenly round, each bent as they all are (fitted to the painted ones),
 *  in its red on the paper of the frame's blank middle, a little mottled, a darker edge, the pink dots
 *  in rows along them. */
const SWIRL = { x: 363, y: 491, twist: (0.00175 * 2 * Math.PI) / 18, radius: 625, paper: [250, 330, 230, 330] };
const RAY_RED = [250, 103, 105],
  RAY_DOT = [251, 153, 157],
  RAY_PAPER = [249.5, 246.9, 241.8];
function swirl(data, w, h) {
  const at = (i) => data[i * 3 + 2] - data[i * 3] > 25; // the frame's and the rail's blue
  // the rail: the first row mostly blue, below the frame
  let rail = 0;
  for (let y = 900; y < h && !rail; y++) {
    let n = 0;
    for (let x = 0; x < w; x++) if (at(y * w + x)) n++;
    if (n > w * 0.6) rail = y;
  }
  // what of it shows: all that's not blue reached from the top, above the rail
  const shows = new Uint8Array(w * h),
    st = [];
  for (let x = 0; x < w; x++) st.push(x);
  while (st.length) {
    const i = st.pop(),
      x = i % w,
      y = (i / w) | 0;
    if (shows[i] || y >= rail - 1 || at(i)) continue;
    shows[i] = 1;
    if (x > 0) st.push(i - 1);
    if (x < w - 1) st.push(i + 1);
    if (y > 0) st.push(i - w);
    st.push(i + w);
  }
  const TAU = 2 * Math.PI,
    wrap = (a) => ((a % TAU) + TAU) % TAU,
    off = (a) => (wrap(a) > Math.PI ? wrap(a) - TAU : wrap(a));
  const { x: CX, y: CY, twist: T, radius: R } = SWIRL;
  // a point's angle with the bend taken out (a ray's the same all along it)
  const ref = (x, y) => wrap(Math.atan2(y - CY, x - CX) + T * Math.hypot(x - CX, y - CY));
  // the rays, round the picture 2px in: up its left, across the top, down its right, back along the rail
  const loop = [];
  for (let y = rail - 8; y >= 2; y--) loop.push([2, y]);
  for (let x = 2; x < w - 2; x++) loop.push([x, 2]);
  for (let y = 2; y <= rail - 8; y++) loop.push([w - 3, y]);
  for (let x = w - 4; x > 2; x--) loop.push([x, rail - 8]);
  const runs = [];
  let cur = null;
  for (const [x, y] of loop) {
    const i = (y * w + x) * 3,
      a = ref(x, y);
    if (data[i] - data[i + 2] > 60) {
      if (!cur) cur = { a0: a, n: 0, first: x === loop[0][0] && y === loop[0][1] };
      cur.a1 = a;
      cur.n++;
    } else if (cur) {
      runs.push(cur);
      cur = null;
    }
  }
  // (one where the loop starts and ends is one ray)
  if (cur) {
    if (runs[0]?.first) {
      runs[0].a0 = cur.a0;
      runs[0].n += cur.n;
    } else runs.push(cur);
  }
  const found = runs.filter((r) => r.n > 4).map((r) => ({ c: wrap(r.a0 + wrap(r.a1 - r.a0) / 2), w: wrap(r.a1 - r.a0) }));
  // drawn even: as many as the painting has, all as wide (their mean), evenly round, set where they
  // best agree with it (the painted ones vary, and turning shows it)
  const N = found.length,
    step = TAU / N,
    width = found.reduce((s, r) => s + r.w, 0) / N,
    phase = Math.atan2(...[Math.sin, Math.cos].map((f) => found.reduce((s, r) => s + f(r.c * N), 0))) / N,
    rays = Array.from({ length: N }, (_, j) => ({ c: wrap(phase + j * step), w: width }));
  console.log(`swirl: ${N} rays round ${CX}, ${CY}, each ${((width / step) * 100).toFixed(1)}% of its turn (painted ${found.map((r) => ((r.w / step) * 100).toFixed(0)).join(" ")}); the rail at ${rail}`);
  // the paper (mirrored to cover), a slow mottle, and a hash for the dots' places
  const [px0, py0, pw, ph] = SWIRL.paper;
  const paper = (X, Y) => {
    let x = X % (2 * pw),
      y = Y % (2 * ph);
    if (x >= pw) x = 2 * pw - 1 - x;
    if (y >= ph) y = 2 * ph - 1 - y;
    const i = ((py0 + y) * w + px0 + x) * 3;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const S = 2 * R,
    G = Math.ceil(S / 16) + 2;
  let seed = 7;
  const noise = Float32Array.from({ length: G * G }, () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return (seed / 0x7fffffff) * 2 - 1;
  });
  const ease = (t) => t * t * (3 - 2 * t);
  const mottle = (X, Y) => {
    const gx = (X / 16) % (G - 2),
      gy = (Y / 16) % (G - 2),
      x0 = Math.floor(gx),
      y0 = Math.floor(gy),
      fx = ease(gx - x0),
      fy = ease(gy - y0),
      n = (x, y) => noise[y * G + x];
    return (n(x0, y0) * (1 - fx) + n(x0 + 1, y0) * fx) * (1 - fy) + (n(x0, y0 + 1) * (1 - fx) + n(x0 + 1, y0 + 1) * fx) * fy;
  };
  const hash = (a, b) => {
    let k = (a * 374761393 + b * 668265263) | 0;
    k = Math.imul(k ^ (k >>> 13), 1274126177);
    return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
  };
  const out = Buffer.alloc(S * S * 3);
  for (let Y = 0; Y < S; Y++)
    for (let X = 0; X < S; X++) {
      const dx = X - R + 0.5,
        dy = Y - R + 0.5,
        r = Math.hypot(dx, dy),
        o = (Y * S + X) * 3,
        pp = paper(X, Y);
      let col = pp;
      // (its middle never shows: the frame is over it however it turns)
      if (r >= 240) {
        const a = wrap(Math.atan2(dy, dx) + T * r);
        let cov = 0,
          t = 0,
          ray = -1;
        rays.forEach((q, j) => {
          const d = off(a - q.c),
            c = Math.max(0, Math.min(1, (q.w / 2 - Math.abs(d)) * r + 0.5));
          if (c > cov) [cov, t, ray] = [c, d * r, j];
        });
        if (cov > 0) {
          const inside = (rays[ray].w / 2) * r - Math.abs(t),
            mo = 1 + 0.045 * mottle(X, Y) + 0.02 * mottle(X * 2.7 + 311, Y * 2.7 + 97),
            rim = inside < 2.2 ? 0.93 + (0.07 * inside) / 2.2 : 1;
          let red = [0, 1, 2].map((c) => ((pp[c] * RAY_RED[c]) / RAY_PAPER[c]) * (c ? mo * rim : 0.97 + 0.03 * rim));
          // the dots: in rows across the ray, every other row half a step along, a little out of line
          const SP = 12,
            row = Math.round((r / SP) * 1.15),
            step = (row & 1) * (SP / 2),
            n = Math.round((t - step) / SP),
            jx = (hash(row, n + ray * 997) - 0.5) * 2.4,
            jy = (hash(n + ray * 997, row) - 0.5) * 2.4,
            d = Math.hypot(r - (row * SP) / 1.15 - jy, t - n * SP - step - jx),
            dot = inside > 1.5 ? Math.max(0, Math.min(1, 1.9 + hash(row * 7, n) * 0.5 - d + 0.5)) * 0.92 : 0;
          if (dot) red = red.map((v, c) => v * (1 - dot) + ((pp[c] * RAY_DOT[c]) / RAY_PAPER[c]) * dot);
          col = pp.map((v, c) => v * (1 - cov) + red[c] * cov);
        }
      }
      for (let c = 0; c < 3; c++) out[o + c] = Math.round(Math.min(255, col[c]));
    }
  return { shows, texture: out, size: S };
}

/** The lights on the finished backdrop (RGBA): the marquee frame's bulbs (white dots ringed by its
 *  blue) and the blue rail's (yellow dots along it). Returns the two sets that light in turn: every other
 *  bulb round the frame (from its foot, so with an odd count the two side by side are at the bottom, by
 *  the lion), every other one along the rail (by its place, the ones behind the drum counted too); each
 *  set the lights as painted on a clear layer, their edges soft. The backdrop's own are dimmed (in place)
 *  to how they look off. */
const LIGHTS = [
  {
    name: "frame",
    // the glass: white; light and neutral (not the frame's blue, nor the lion's mane or face)
    is: (r, g, b) => Math.min(r, g, b) > 200 && Math.max(r, g, b) - Math.min(r, g, b) < 40,
    glass: (r, g, b) => Math.max(0, Math.min(1, (0.3 * r + 0.59 * g + 0.11 * b - 130) / 85)) * (r - b < 45 ? 1 : 0),
    off: [0.9, 0.88, 0.84],
    ring: 0.6,
  },
  {
    name: "rail",
    // yellow (not the rail's blue, the fox's feet or the drum's pale yellow)
    is: (r, g, b) => r > 200 && g > 190 && b < 110,
    glass: (r, g, b) => Math.max(0, Math.min(1, ((r + g) / 2 - b - 60) / 60)) * (g > 160 ? 1 : 0),
    off: [0.93, 0.88, 0.8],
    // (one half behind the fox's foot)
    ring: 0.3,
    min: 100,
    spacing: 71.5,
  },
];
function bulbs(px, w, h) {
  const C = 4,
    N = w * h;
  const blue = (i) => px[i * C + 3] > 200 && px[i * C + 2] - px[i * C] > 40;
  const sets = { a: Buffer.alloc(N * C), b: Buffer.alloc(N * C) };
  for (const kind of LIGHTS) {
    const lit = (i) => px[i * C + 3] > 200 && kind.is(px[i * C], px[i * C + 1], px[i * C + 2]);
    const seen = new Uint8Array(N),
      found = [];
    for (let i = 0; i < N; i++) {
      if (seen[i] || !lit(i)) continue;
      const st = [i],
        got = [];
      seen[i] = 1;
      while (st.length) {
        const j = st.pop(),
          x = j % w,
          y = (j / w) | 0;
        got.push(j);
        for (const k of [x > 0 && j - 1, x < w - 1 && j + 1, y > 0 && j - w, y < h - 1 && j + w])
          if (k !== false && !seen[k] && lit(k)) {
            seen[k] = 1;
            st.push(k);
          }
      }
      if (got.length < (kind.min ?? 150) || got.length > 700) continue;
      let sx = 0,
        sy = 0,
        [l, t, r, b] = [w, h, 0, 0];
      for (const j of got) {
        const x = j % w,
          y = (j / w) | 0;
        [sx, sy, l, t, r, b] = [sx + x, sy + y, Math.min(l, x), Math.min(t, y), Math.max(r, x), Math.max(b, y)];
      }
      const cx = sx / got.length,
        cy = sy / got.length,
        ring = Math.max(r - l, b - t) / 2 + 5;
      let n = 0,
        nb = 0;
      for (let a = 0; a < 32; a++) {
        const x = Math.round(cx + ring * Math.cos((a / 32) * 2 * Math.PI)),
          y = Math.round(cy + ring * Math.sin((a / 32) * 2 * Math.PI));
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        n++;
        if (blue(y * w + x)) nb++;
      }
      if (nb / n >= kind.ring) found.push({ cx, cy, size: Math.max(r - l, b - t) + 1 });
    }
    // one size for them all (one half hidden is still its size)
    const rad = [...found].sort((p, q) => p.size - q.size)[found.length >> 1].size / 2;
    let order;
    if (kind.spacing) {
      // along the rail, by its place (from the first)
      const x0 = Math.min(...found.map((q) => q.cx));
      order = found.map((q) => Math.round((q.cx - x0) / kind.spacing));
    } else {
      // round the frame, from its foot
      const mx = found.reduce((s, q) => s + q.cx, 0) / found.length,
        my = found.reduce((s, q) => s + q.cy, 0) / found.length;
      const turn = (q) => (((Math.atan2(q.cy - my, q.cx - mx) - Math.PI / 2) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      found.sort((p, q) => turn(p) - turn(q));
      order = found.map((_, n) => n);
    }
    found.forEach((q, n) => {
      const set = sets[order[n] % 2 ? "b" : "a"];
      for (let y = Math.floor(q.cy - rad - 3); y <= q.cy + rad + 3; y++)
        for (let x = Math.floor(q.cx - rad - 3); x <= q.cx + rad + 3; x++) {
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          const i = y * w + x,
            [r, g, b] = [px[i * C], px[i * C + 1], px[i * C + 2]],
            a = kind.glass(r, g, b) * Math.max(0, Math.min(1, rad + 2.5 - Math.hypot(x + 0.5 - q.cx, y + 0.5 - q.cy)));
          if (!a) continue;
          set[i * C] = r;
          set[i * C + 1] = g;
          set[i * C + 2] = b;
          set[i * C + 3] = Math.round(a * 255);
          for (let c = 0; c < 3; c++) px[i * C + c] = Math.round(px[i * C + c] * (1 - a * (1 - kind.off[c])));
        }
    });
    console.log(`lights, ${kind.name}: ${found.length}, radius ${rad}, at ${found.map((q, n) => `${q.cx.toFixed(0)},${q.cy.toFixed(0)}${order[n] % 2 ? "b" : "a"}`).join(" ")}`);
  }
  return sets;
}

if (what === "hero") {
  const [backdrop, frameFile, garland] = only;
  if (!backdrop) throw new Error("usage: node scripts/circus-art.mjs hero <background.jpg> <backdrop.png> [frame.svg | -] [garland.png]");
  const { width, height } = await sharp(src).metadata();
  const TOP = 10,
    BOTTOM = 10;
  const to = join(out, "hero-bg.webp");
  const { data, info } = await sharp(src)
    .extract({ left: 0, top: TOP, width, height: height - TOP - BOTTOM })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const art = lift(data, w, h);
  // the lion (on its drum) and its balloon moved down, so the drum stands on the new backdrop's floor,
  // below the blue rail it has across (the old one's stage edge was higher); and the old marquee frame
  // left behind (the studio's frame goes there), all but the balloon in front of it
  const moved = Buffer.alloc(art.length);
  const keep = (j) => {
    const x = j % w,
      y = (j / w) | 0,
      pink = art[j * 4] - art[j * 4 + 1] > 40;
    const e = (k) => ((x - BALLOON.x) / (BALLOON.rx + k)) ** 2 + ((y - BALLOON.y) / (BALLOON.ry + k)) ** 2 <= 1;
    return e(-8) || (e(3) && pink) || (pink && x >= BALLOON.x - 5 && x <= BALLOON.x + 25 && y >= BALLOON.y + 60 && y <= BALLOON.y + 92);
  };
  const LION = { x: 430, y: 670, down: LION_DOWN };
  const seen = new Uint8Array(w * h),
    cut = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || !art[i * 4 + 3]) continue;
    const st = [i],
      px = [];
    seen[i] = 1;
    let l = w,
      t = h,
      r = 0,
      b = 0;
    while (st.length) {
      const j = st.pop(),
        x = j % w,
        y = (j / w) | 0;
      px.push(j);
      [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x), Math.max(b, y)];
      for (const k of [x > 0 && j - 1, x < w - 1 && j + 1, y > 0 && j - w, y < h - 1 && j + w])
        if (k !== false && !seen[k] && art[k * 4 + 3]) {
          seen[k] = 1;
          st.push(k);
        }
    }
    const dy = (l + r) / 2 > LION.x && (t + b) / 2 > LION.y ? LION.down : 0,
      frame = px.includes(PANEL[1] * w + PANEL[0]);
    // (the lion on its drum left out: the page sets the studio's lion on its ball there, lion.webp; and
    // the fox on its unicycle, the piece down on the left: the page sets the studio's seal there, seal.webp)
    if (dy || (!frame && (l + r) / 2 < LION.x && t > LION.y)) continue;
    for (const j of px) {
      if (frame && !keep(j)) cut[j] = 1;
      else if (j + dy * w < w * h) art.copy(moved, (j + dy * w) * 4, j * 4, j * 4 + 4);
    }
  }
  // the balloon's edge where the frame was cut from it, softened
  for (let i = w; i < w * h - w; i++) if (moved[i * 4 + 3] && (cut[i - 1] || cut[i + 1] || cut[i - w] || cut[i + w])) moved[i * 4 + 3] >>= 1;
  // the balloons lifted onto a layer of their own, in front: each its inside, and round its edge what's
  // its colour (not the drum's red or the wheel's grey behind it), and its knot
  const lifted = Buffer.alloc(moved.length), took = new Uint8Array(w * h);
  for (const b of LIFT) {
    const [kl, kt, kr, kb] = b.knot;
    for (let y = Math.max(0, b.y - b.ry - 6); y < Math.min(h, b.y + b.ry + 30); y++)
      for (let x = Math.max(0, b.x - b.rx - 6); x < Math.min(w, b.x + b.rx + 6); x++) {
        const i = y * w + x, r = moved[i * 4], g = moved[i * 4 + 1], bl = moved[i * 4 + 2];
        const e = (k) => ((x - b.x) / (b.rx + k)) ** 2 + ((y - b.y) / (b.ry + k)) ** 2 <= 1;
        // its inside whole, from the painting (its pale shine was taken for the floor when it was lifted)
        if (e(b.inner)) {
          const j = i - b.moved * w;
          took[i] = 1;
          if (y - b.up >= 0 && x - b.left >= 0) {
            art.copy(lifted, (i - b.up * w - b.left) * 4, j * 4, j * 4 + 3);
            lifted[(i - b.up * w - b.left) * 4 + 3] = 255;
          }
          continue;
        }
        if (!moved[i * 4 + 3]) continue;
        const hi = Math.max(r, g, bl), lo = Math.min(r, g, bl);
        // what round its edge is the thing behind it: the drum's red, yellow and rim, the wheel's grey, the pole
        const [wl, wt, wr, wb] = WHEEL, onWheel = x >= wl && x < wr && y >= wt && y < wb;
        const behind = b.tint === "pink" ? (r - g > 40 && bl < 100) || (r - bl > 60 && g > 150 && bl < 150) || hi < 160 : (onWheel && hi - lo < 22 && hi < 215) || r - bl > 40;
        // (round its foot only its knot: the fox's pompom is just below the pink one's)
        if (behind || !((e(5) && y < b.y + b.ry * 0.85) || (x >= kl && x <= kr && y >= kt && y <= kb))) continue;
        took[i] = 1;
        if (y - b.up >= 0 && x - b.left >= 0) moved.copy(lifted, (i - b.up * w - b.left) * 4, i * 4, i * 4 + 4);
      }
  }
  for (let i = 0; i < w * h; i++) if (took[i]) moved[i * 4 + 3] = 0;
  // what's left of them where they were (specks of their edges, their strings): small bits there, cleared
  // (not the fox's yellow pompom, a small bit beside the pink one)
  const near = (x, y) => LIFT.some((b) => Math.abs(x - b.x) <= b.rx + 50 && y >= b.y - b.ry - 50 && y <= b.y + b.ry + 50);
  {
    const seen = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (seen[i] || !moved[i * 4 + 3] || !near(i % w, (i / w) | 0)) continue;
      const st = [i], px = [];
      let inside = true;
      seen[i] = 1;
      while (st.length && px.length <= 120) {
        const j = st.pop(), x = j % w, y = (j / w) | 0;
        px.push(j);
        if (!near(x, y)) inside = false;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const k = (y + dy) * w + x + dx;
            if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h && !seen[k] && moved[k * 4 + 3]) {
              seen[k] = 1;
              st.push(k);
            }
          }
      }
      const tone = [0, 1, 2].map((c) => px.reduce((a, j) => a + moved[j * 4 + c], 0) / px.length);
      if (inside && px.length <= 120 && !st.length && tone[2] > tone[1] - 25) for (const j of px) moved[j * 4 + 3] = 0;
    }
  }
  // and the balloons' own edges softened a little where they were cut free
  for (let i = w; i < w * h - w; i++) if (lifted[i * 4 + 3] === 255 && (!lifted[(i - 1) * 4 + 3] || !lifted[(i + 1) * 4 + 3] || !lifted[(i - w) * 4 + 3] || !lifted[(i + w) * 4 + 3])) lifted[i * 4 + 3] = 150;
  // the unicycle's wheel: a ring (fitted to its grey), drawn in where the balloon hid it
  {
    const [l, t, r, b] = WHEEL, pts = [];
    for (let y = t; y < b; y++)
      for (let x = l; x < r; x++) {
        const i = y * w + x, p = moved.subarray(i * 4, i * 4 + 4);
        if (p[3] > 200 && Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2]) < 22 && Math.max(p[0], p[1], p[2]) < 200) pts.push([x, y, p]);
      }
    // the circle through them (least squares: x² + y² + Dx + Ey + F = 0)
    let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sz = 0, sxz = 0, syz = 0;
    for (const [x, y] of pts) {
      const z = x * x + y * y;
      [sx, sy, sxx, syy, sxy, sz, sxz, syz] = [sx + x, sy + y, sxx + x * x, syy + y * y, sxy + x * y, sz + z, sxz + x * z, syz + y * z];
    }
    const n = pts.length, M = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]], v = [-sxz, -syz, -sz];
    // (none when the fox is left out, its unicycle with it)
    if (n < 200) console.log("no wheel to draw round");
    else {
    const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const col = (k) => M.map((row, j) => row.map((c, q) => (q === k ? v[j] : c)));
    const d0 = det(M), [D, E, F] = [0, 1, 2].map((k) => det(col(k)) / d0);
    const cx = -D / 2, cy = -E / 2, rad = Math.sqrt(cx * cx + cy * cy - F);
    // its rim's width from the grey near that circle (not the crank and the pole inside it)
    const ds = pts.map(([x, y]) => Math.hypot(x - cx, y - cy)).filter((d) => Math.abs(d - rad) < 10).sort((p, q) => p - q);
    const rIn = ds[Math.floor(ds.length * 0.05)], rOut = ds[Math.floor(ds.length * 0.95)], tone = [0, 1, 2].map((c) => pts.reduce((a, p) => a + p[2][c], 0) / n);
    console.log(`wheel at ${cx.toFixed(1)}, ${cy.toFixed(1)}, radius ${rad.toFixed(1)} (${rIn.toFixed(1)}–${rOut.toFixed(1)}), from ${n} px`);
    for (let y = Math.floor(cy - rOut - 2); y <= cy + rOut + 2; y++)
      for (let x = Math.floor(cx - rOut - 2); x <= cx + rOut + 2; x++) {
        const i = y * w + x, d = Math.hypot(x - cx, y - cy), a = Math.max(0, Math.min(1, Math.min(d - rIn, rOut - d) + 0.5));
        if (!a || moved[i * 4 + 3] || !took[i]) continue;
        for (let c = 0; c < 3; c++) moved[i * 4 + c] = Math.round(tone[c]);
        moved[i * 4 + 3] = Math.round(a * 255);
      }
    }
  }
  // the studio's frame (an SVG round a painting, or the painting), its white cleared and trimmed off; none
  // ("-", or left out) when the backdrop has its own
  const layers = [];
  if (frameFile && frameFile !== "-") {
    const sg = await sharp(frameFile).flatten({ background: "#ffffff" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const sw = sg.info.width,
      sh = sg.info.height,
      s4 = Buffer.alloc(sw * sh * 4);
    for (let i = 0; i < sw * sh; i++) {
      sg.data.copy(s4, i * 4, i * 3, i * 3 + 3);
      s4[i * 4 + 3] = 255;
    }
    // (from round its edge only: its middle is paper as pale as the white round it, its lamps white)
    const edge = [];
    for (let x = 0; x < sw; x++) edge.push(x, (sh - 1) * sw + x);
    for (let y = 0; y < sh; y++) edge.push(y * sw, y * sw + sw - 1);
    cutWhite(s4, sw, sh, edge, false, true);
    const plate = await sharp(
      await sharp(s4, { raw: { width: sw, height: sh, channels: 4 } })
        .trim({ threshold: 0 })
        .png()
        .toBuffer(),
    )
      .resize({ height: PLATE.height, kernel: "lanczos3" })
      .png()
      .toBuffer({ resolveWithObject: true });
    console.log(`frame ${plate.info.width}×${plate.info.height} at x ${Math.round((w - plate.info.width) / 2)}, y ${PLATE.y}`);
    layers.push({
      input: plate.data,
      left: Math.round((w - plate.info.width) / 2),
      top: PLATE.y,
    });
  }
  // on the new backdrop, as tall as the picture and its middle
  const bd = await sharp(backdrop).flatten({ background: "#ffffff" }).resize({ height: h }).toBuffer({ resolveWithObject: true });
  const { data: ground } = await sharp(bd.data)
    .extract({ left: Math.round((bd.info.width - w) / 2), top: 0, width: w, height: h })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  // its red swirl taken out (clear there, the edge a little soft) and drawn whole on a square of its own,
  // to turn behind it: public/event-templates/circus/hero-swirl.webp
  const sw = swirl(ground, w, h);
  const { data: clear } = await sharp(Buffer.from(sw.shows.map((s) => (s ? 0 : 255))), { raw: { width: w, height: h, channels: 1 } })
    .blur(0.7)
    .extractChannel(0)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const base = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    ground.copy(base, i * 4, i * 3, i * 3 + 3);
    base[i * 4 + 3] = sw.shows[i] ? Math.min(clear[i], 120) : clear[i];
  }
  await sharp(sw.texture, { raw: { width: sw.size, height: sw.size, channels: 3 } })
    .webp({ quality: 82, effort: 6 })
    .toFile(join(out, "hero-swirl.webp"));
  console.log(join(out, "hero-swirl.webp"), sw.size, "x", sw.size, `(its middle at ${SWIRL.x}, ${SWIRL.y} on the backdrop)`);
  const { data: poster } = await sharp(base, { raw: { width: w, height: h, channels: 4 } })
    .composite([...layers, { input: moved, raw: { width: w, height: h, channels: 4 } }])
    .raw()
    .toBuffer({ resolveWithObject: true });
  // the frame's bulbs, to light in turn: each lit (as painted) on a layer of its own, the two sets
  // round the frame taking turns (hero-bulbs-a.webp, hero-bulbs-b.webp), and left dim on the backdrop
  // under them (what shows while its set is off)
  const sets = bulbs(poster, w, h);
  for (const [k, set] of Object.entries(sets)) {
    await sharp(set, { raw: { width: w, height: h, channels: 4 } })
      .webp({ quality: 90, alphaQuality: 100, effort: 6 })
      .toFile(join(out, `hero-bulbs-${k}.webp`));
  }
  await sharp(poster, { raw: { width: w, height: h, channels: 4 } })
    .webp({ quality: 90, alphaQuality: 90 })
    .toFile(to);
  console.log(to, w, "x", h);
  // the studio's garland, cut out of its white, to hang across the last section
  if (garland) {
    const g = await sharp(garland).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    await piece(g.data, g.info.width, g.info.height, "el-garland.webp", true);
  }
} else if (what === "elements") {
  // white held inside a piece cleared too: between the bicycle's spokes, the wagon's, the balloons'
  // strings, round the seal's flippers, the juggler's balls
  const HOLES = /bear|wagon|ballon|balloon|seal|joker/i;
  for (const f of readdirSync(src).filter((f) => /\.(png|jpe?g|webp)$/i.test(f) && (!only.length || only.includes(f)))) {
    // a cut-out already (a PNG clear round it): laid on white, so the white sticker edge round it and
    // its rim's half-clear pixels go with the white, by the looser test (nothing it paints that pale
    // touches its edge)
    const cutout = ((await sharp(join(src, f)).stats()).channels[3]?.min ?? 255) < 255;
    const { data, info } = await sharp(join(src, f)).flatten({ background: "#ffffff" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    if (cutout) {
      // and the sticker's fine grey outline (within 3px of its clear) made white with it
      const { data: a } = await sharp(join(src, f)).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
      const { width: w, height: h } = info;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let edge = false;
          for (let dy = -3; dy <= 3 && !edge; dy++)
            for (let dx = -3; dx <= 3; dx++) {
              const xx = x + dx,
                yy = y + dy;
              if (xx >= 0 && yy >= 0 && xx < w && yy < h && a[yy * w + xx] < 200) {
                edge = true;
                break;
              }
            }
          if (edge) data.fill(255, (y * w + x) * 4, (y * w + x) * 4 + 4);
        }
    }
    const name = f
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    if (/^[0-9a-f]{16,}$/.test(name)) await sheet(data, info.width, info.height);
    // a single balloon on its string: the white held in its bow's loops cleared (below the balloon,
    // under 45% of the way down), its painted highlights kept
    else if (/^balloon-[a-z0-9]+$/.test(name)) {
      const W = info.width, below = info.height * 0.45;
      await piece(data, W, info.height, `el-${name}.webp`, (got) => got.reduce((a, j) => a + ((j / W) | 0), 0) / got.length > below, cutout, true);
      await unstring(join(out, `el-${name}.webp`));
    } else await piece(data, info.width, info.height, `el-${name}.webp`, HOLES.test(name), cutout);
  }
} else if (what === "curtain") {
  const files = readdirSync(src)
    .filter((f) => /^frame_\d+\.png$/i.test(f))
    .sort();
  if (!files.length) throw new Error(`no frame_NN.png in ${src}`);
  // the stage: seeds down its middle and along the bottom; and the stage seen through a loop of the
  // garland, a patch of its own
  const stage = (w, h) => {
    const s = [];
    for (let y = Math.round(h * 0.3); y < h; y += 4) s.push(y * w + (w >> 1));
    for (let x = 0; x < w; x += 2) s.push((h - 1) * w + x);
    return s;
  };
  let n = 0;
  for (const f of files) await save(join(src, f), stage, true, `curtain-${++n}.webp`, false, unpearl);
  // the lights where the last frame's pearls were (the curtain open, as it waits for the tap; the
  // other frames' garlands are within a few pixels of it)
  const { bulbs, wires, w, h } = await pearlLights(join(src, files.at(-1)));
  const LIGHTS = "src/pages/wedding-sites/templates/circus/lights.ts";
  writeFileSync(
    LIGHTS,
    `// Made by scripts/circus-art.mjs curtain: don't edit. The string lights on the curtain, where its
// painted pearl garlands were (taken out of the art): each bulb's centre on the ${w} × ${h} curtain,
// and the wires between bulbs (by index).
export const BULBS: readonly (readonly [number, number])[] = ${JSON.stringify(bulbs)};
export const WIRES: readonly (readonly [number, number])[] = ${JSON.stringify(wires)};
`,
  );
  console.log(`${LIGHTS}: ${bulbs.length} bulbs, ${wires.length} wires`);
} else if (what === "ticket") {
  // the white round the ticket: seeds all round the picture's edge
  const border = (w, h) => {
    const s = [];
    for (let x = 0; x < w; x++) s.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) s.push(y * w, y * w + w - 1);
    return s;
  };
  await save(src, border, false, "ticket.webp", true);
} else if (what === "star") {
  // each frame drawn without its white ground (the star alone, clear round it), at twice the size
  const files = readdirSync(src)
    .filter((f) => /^star_frame_\d+\.svg$/i.test(f))
    .sort();
  if (!files.length) throw new Error(`no star_frame_NN.svg in ${src}`);
  const frames = [];
  for (const f of files) {
    const svg = readFileSync(join(src, f), "utf8").replace(/<rect id="background"[^>]*\/>/, "");
    frames.push(await sharp(Buffer.from(svg), { density: 144 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }));
  }
  await flipbook(frames, 240, "star.webp");
} else if (what === "lion" || what === "rabbit" || what === "fox" || what === "panda") {
  // each frame (a painting on white) cut out of its paper's white
  const re = new RegExp("^" + what + "_frame_\\d+\\.png$", "i");
  const files = readdirSync(src)
    .filter((f) => re.test(f))
    .sort();
  if (!files.length) throw new Error(`no ${what}_frame_NN.png in ${src}`);
  const frames = [];
  for (const f of files) {
    const fr = await sharp(join(src, f)).flatten({ background: "#ffffff" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    // the rabbit's own white face and ears kept: its outline has gaps the paper's white runs in
    // through, so its whites are held back (keepInside) before the paper round it is cleared
    const soft = what === "rabbit" || what === "panda";
    const held = soft ? keepInside(fr.data, fr.info.width, fr.info.height, 5) : null;
    cutWhite(fr.data, fr.info.width, fr.info.height, rim(fr.data, fr.info.width, fr.info.height), !soft, true);
    // (a held white the cut reached, feathered at the outline, is paper: cleared, not put back)
    if (held) for (const [i, r, g, b] of held) fr.data[i * 4 + 3] === 255 ? ([fr.data[i * 4], fr.data[i * 4 + 1], fr.data[i * 4 + 2]] = [r, g, b]) : (fr.data[i * 4 + 3] = 0);
    if (what === "panda") peel(fr.data, fr.info.width, fr.info.height, 6);
    frames.push(fr);
  }
  await flipbook(frames, 400, `${what}.webp`);
} else if (what === "bunting") {
  const BUNTING_H = 400;
  const g = await sharp(src).flatten({ background: "#ffffff" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = g.info;
  // (the white between its strings and pennants, held in, cleared too)
  cutWhite(g.data, w, h, rim(g.data, w, h), true, true);
  const cut = await sharp(g.data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 0 }).png().toBuffer();
  const one = await sharp(cut).resize({ height: BUNTING_H, kernel: "lanczos3" }).png().toBuffer({ resolveWithObject: true });
  const cw = one.info.width;
  await sharp({ create: { width: cw * 2, height: BUNTING_H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([
      { input: one.data, left: 0, top: 0 },
      { input: await sharp(one.data).flop().toBuffer(), left: cw, top: 0 },
    ])
    .webp({ quality: 86, alphaQuality: 90, effort: 6 })
    .toFile(join(out, "el-bunting.webp"));
  console.log(`el-bunting.webp: two copies of ${cw} × ${BUNTING_H} (one as painted, one mirrored)`);
} else if (what === "ribbon") {
  // its box on the ticket (883 wide, as built), and below its middle the tent's flag and peak, left out
  const BOX = { left: 44, top: 96, width: 796, height: 250 },
    FLAG = { l: 256, r: 536, t: 136 };
  const { data, info } = await sharp(src).extract(BOX).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const red = (i) => data[i * 4] > 150 && data[i * 4] - data[i * 4 + 1] > 70;
  for (let y = FLAG.t; y < h; y++) for (let x = FLAG.l; x < FLAG.r; x++) data[(y * w + x) * 4 + 3] = 0;
  // the paper round it: from its edges, all that isn't the ribbon's red (its cream letters, held
  // inside the red, stay)
  const bg = new Uint8Array(w * h), st = [];
  for (let x = 0; x < w; x++) st.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) st.push(y * w, y * w + w - 1);
  while (st.length) {
    const i = st.pop();
    if (bg[i] || (red(i) && data[i * 4 + 3])) continue;
    bg[i] = 1;
    const x = i % w;
    if (x > 0) st.push(i - 1);
    if (x < w - 1) st.push(i + 1);
    if (i >= w) st.push(i - w);
    if (i < w * (h - 1)) st.push(i + w);
  }
  // and only the ribbon itself (the largest piece left), not the specks of the ticket's red near it
  const lab = new Int32Array(w * h).fill(-1), size = [];
  for (let i = 0; i < w * h; i++) {
    if (bg[i] || lab[i] >= 0) continue;
    const id = size.length, q = [i];
    lab[i] = id;
    let n = 0;
    while (q.length) {
      const j = q.pop(), x = j % w;
      n++;
      for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w])
        if (k >= 0 && k < w * h && !bg[k] && lab[k] < 0) (lab[k] = id), q.push(k);
    }
    size.push(n);
  }
  const big = size.indexOf(Math.max(...size));
  const mask = Buffer.alloc(w * h);
  for (let i = 0; i < w * h; i++) mask[i] = lab[i] === big ? 255 : 0;
  const { data: soft } = await sharp(mask, { raw: { width: w, height: h, channels: 1 } }).blur(0.6).extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < w * h; i++) data[i * 4 + 3] = soft[i];
  await sharp(await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 0 }).png().toBuffer())
    .webp({ quality: 88, alphaQuality: 90, effort: 6 })
    .toFile(join(out, "el-ribbon.webp"));
  console.log("el-ribbon.webp");
} else if (what === "tone") {
  // the balloon and its knot (the file's top, down to where its string was taken off)
  const meta = await sharp(src).metadata();
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w } = info;
  let bottom = 0;
  for (let y = 0; y < meta.height; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 8) bottom = y;
  const h = bottom + 3;
  // its lightness, and the paint's usual depth (the middle of it, inside the balloon)
  const L = new Float32Array(w * h), inside = [];
  for (let i = 0; i < w * h; i++) {
    const [r, g, b, a] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
    L[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    if (a > 250) inside.push(L[i]);
  }
  inside.sort((p, q) => p - q);
  const mid = inside[Math.floor(inside.length * 0.5)], top = inside[Math.floor(inside.length * 0.995)], low = inside[Math.floor(inside.length * 0.01)];
  // as grey: the usual depth at 128 (hard-light leaves the colour as it is there), darker and
  // lighter round it, the shine up to near white
  const tone = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const v = L[i] <= mid ? 128 - 70 * Math.min(1, (mid - L[i]) / (mid - low)) : 128 + 122 * Math.min(1, (L[i] - mid) / (top - mid));
    tone[i * 4] = tone[i * 4 + 1] = tone[i * 4 + 2] = Math.round(v);
    tone[i * 4 + 3] = data[i * 4 + 3];
  }
  await sharp(tone, { raw: { width: w, height: h, channels: 4 } })
    .webp({ quality: 90, alphaQuality: 95, effort: 6 })
    .toFile(join(out, "el-balloon-tone.webp"));
  console.log(`el-balloon-tone.webp ${w} × ${h} (its usual depth ${mid.toFixed(0)}, from ${low.toFixed(0)} to ${top.toFixed(0)})`);
} else if (what === "frame") {
  // the ring's middle is (514.5, 510.5) in the 1024² file, its outer edge 487–499px out: a square of
  // 1001 round that middle holds all of it. Its 27 painted dots are moved to 28, evenly round (so the
  // page's bulbs, every other one lit in turn, alternate all the way round): each dot painted out with
  // the ring's own red from half a dot-step round (always between two dots), then one of its dots (the
  // top one, its shadow under it as all of theirs are) stamped back at each of the 28. Prints their
  // middles (% across, % down) for FRAME_DOTS in the template's styles.
  const DOTS = 28, W = 1001;
  const { data: src0 } = await sharp(src).extract({ left: 14, top: 10, width: W, height: W }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const N = W * W;
  const isDot = (i) => src0[i * 4 + 3] > 200 && Math.min(src0[i * 4], src0[i * 4 + 1], src0[i * 4 + 2]) > 215;
  const seen = new Uint8Array(N), dots = [];
  for (let i = 0; i < N; i++) {
    if (seen[i] || !isDot(i)) continue;
    const st = [i];
    seen[i] = 1;
    let n = 0, sx = 0, sy = 0;
    while (st.length) {
      const j = st.pop();
      n++;
      sx += j % W;
      sy += (j / W) | 0;
      for (const k of [j - 1, j + 1, j - W, j + W]) if (k >= 0 && k < N && !seen[k] && isDot(k)) (seen[k] = 1), st.push(k);
    }
    if (n > 80) dots.push({ x: sx / n, y: sy / n, r: Math.sqrt(n / Math.PI) });
  }
  const cx = dots.reduce((s, d) => s + d.x, 0) / dots.length, cy = dots.reduce((s, d) => s + d.y, 0) / dots.length;
  const R = dots.reduce((s, d) => s + Math.hypot(d.x - cx, d.y - cy), 0) / dots.length;
  const r = dots.reduce((s, d) => s + d.r, 0) / dots.length;
  console.log(`${dots.length} dots, r ${r.toFixed(1)}, round (${cx.toFixed(1)}, ${cy.toFixed(1)}) at ${R.toFixed(1)}`);
  // a dot with its shadow: within PATCH of a point a little under its middle
  const PATCH = r * 1.75, DROP = r * 0.3;
  const mask = (d) => (d <= PATCH - 4 ? 1 : d >= PATCH ? 0 : (PATCH - d) / 4);
  const sample = (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, o = [0, 0, 0, 0];
    for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
      const xx = Math.min(W - 1, Math.max(0, x0 + dx)), yy = Math.min(W - 1, Math.max(0, y0 + dy)), i = (yy * W + xx) * 4;
      for (let k = 0; k < 4; k++) o[k] += src0[i + k] * w;
    }
    return o;
  };
  const img = Buffer.from(src0);
  const put = (i, c, m) => {
    for (let k = 0; k < 4; k++) img[i * 4 + k] = Math.round(img[i * 4 + k] * (1 - m) + c[k] * m);
  };
  // painted out: each pixel by the one half a step round the ring from it
  const th = Math.PI / dots.length, cos = Math.cos(th), sin = Math.sin(th);
  for (const d of dots)
    for (let y = Math.floor(d.y + DROP - PATCH); y <= Math.ceil(d.y + DROP + PATCH); y++)
      for (let x = Math.floor(d.x - PATCH); x <= Math.ceil(d.x + PATCH); x++) {
        const m = mask(Math.hypot(x - d.x, y - d.y - DROP));
        if (!m) continue;
        const ux = x - cx, uy = y - cy;
        put(y * W + x, sample(cx + ux * cos - uy * sin, cy + ux * sin + uy * cos), m);
      }
  // the top dot, stamped at the 28 (half a step either side of the top, so they sit alike left and right)
  const top = dots.reduce((a, b) => (Math.abs(b.x - cx) + b.y < Math.abs(a.x - cx) + a.y ? b : a));
  const at = [];
  for (let k = 0; k < DOTS; k++) {
    const a = -Math.PI / 2 + Math.PI / DOTS + (k * 2 * Math.PI) / DOTS;
    const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
    at.push([x, y]);
    for (let yy = Math.floor(y + DROP - PATCH); yy <= Math.ceil(y + DROP + PATCH); yy++)
      for (let xx = Math.floor(x - PATCH); xx <= Math.ceil(x + PATCH); xx++) {
        const m = mask(Math.hypot(xx - x, yy - y - DROP));
        if (m) put(yy * W + xx, sample(top.x + (xx - x), top.y + (yy - y)), m);
      }
  }
  await sharp(img, { raw: { width: W, height: W, channels: 4 } }).resize(720, 720, { kernel: "lanczos3" }).webp({ quality: 90, alphaQuality: 95, effort: 6 }).toFile(join(out, "el-red-frame.webp"));
  console.log(join(out, "el-red-frame.webp"));
  // clockwise from the left, as the page lists them
  at.sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
  console.log(JSON.stringify(at.map(([x, y]) => [+((x / W) * 100).toFixed(2), +((y / W) * 100).toFixed(2)])));
} else if (what === "seal") {
  // its frames, one under the other in the animated PNG, each cut out of its paper's white as the lion's
  const meta = await sharp(src, { pages: -1 }).metadata();
  const ph = meta.pageHeight ?? meta.height;
  const all = await sharp(src, { pages: -1 }).flatten({ background: "#ffffff" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = all.info.width, frames = [];
  for (let n = 0; n < all.info.height / ph; n++) {
    const data = Buffer.from(all.data.subarray(n * ph * W * 4, (n + 1) * ph * W * 4));
    cutWhite(data, W, ph, rim(data, W, ph), true, true);
    frames.push({ data, info: { width: W, height: ph } });
  }
  console.log(`${frames.length} frames of ${W} × ${ph}`);
  await flipbook(frames, 400, "seal.webp");
}

/** A flip-book: its frames (RGBA, all one size) cropped alike, to the box round all of them (so what's
 *  in them stays in place), each `height` tall, side by side on one strip. */
async function flipbook(frames, height, name) {
  const { width: w, height: h } = frames[0].info;
  let [l, t, r, b] = [w, h, 0, 0];
  for (const { data } of frames)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (data[(y * w + x) * 4 + 3] > 8) [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x), Math.max(b, y)];
  [l, t, r, b] = [Math.max(0, l - 4), Math.max(0, t - 4), Math.min(w - 1, r + 4), Math.min(h - 1, b + 4)];
  const fw = Math.round(((r - l + 1) * height) / (b - t + 1));
  const tiles = [];
  for (const [n, { data }] of frames.entries())
    tiles.push({
      input: await sharp(data, { raw: { width: w, height: h, channels: 4 } })
        .extract({ left: l, top: t, width: r - l + 1, height: b - t + 1 })
        .resize({ width: fw, height, fit: "fill", kernel: "lanczos3" })
        .png()
        .toBuffer(),
      left: n * fw,
      top: 0,
    });
  await sharp({ create: { width: fw * frames.length, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(tiles)
    .webp({ quality: 88, alphaQuality: 90, effort: 6 })
    .toFile(join(out, name));
  console.log(join(out, name), `${frames.length} frames of ${fw} × ${height}`);
}
