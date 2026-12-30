import { rng } from "./colors";

// Circus's stylesheet. Mobile first: the ticket sized to the phone's screen, the invitation and the
// sections in one centred column (on a wider screen the invitation's tickets side by side and its
// ring wider, with more of the circus in it). Motion: the ticket's entrance, the
// tear and the invitation's words arriving live under .ck-boot (the published page and design preview with motion on);
// balloons, bunting, bulbs and twinkles under .ck-motion. The builder, the gallery card and
// reduced motion get neither: everything rests in place.

const tile = (w: number, h: number, body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`)}`;

/** A light paper tooth, multiplied over the card. */
const GRAIN = tile(
  240,
  240,
  '<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="21" stitchTiles="stitch"/><feDiffuseLighting lighting-color="#fff" surfaceScale="1.1"><feDistantLight azimuth="225" elevation="62"/></feDiffuseLighting><feComponentTransfer><feFuncR type="linear" slope=".16" intercept=".86"/><feFuncG type="linear" slope=".16" intercept=".86"/><feFuncB type="linear" slope=".16" intercept=".86"/></feComponentTransfer></filter><rect width="100%" height="100%" filter="url(#g)"/>',
);

/** The band behind every other section: pale sage paper, sprinkled with sage and blush dots. */
const DOTS = tile(48, 48, '<rect width="48" height="48" fill="#eef2eb"/><circle cx="12" cy="12" r="2.4" fill="#d9e4dd"/><circle cx="36" cy="36" r="2.4" fill="#f3ddd0"/>');

/** Concave quarter-circle corners (a ticket's notches), r deep, centred `at` outside the box. */
const notch = (r: string, at = "0px") => {
  const o = `calc(0px - ${at})`, e = `calc(100% + ${at})`;
  const g = (x: string, y: string) => `radial-gradient(circle at ${x} ${y},#0000 ${r},#000 calc(${r} + .5px))`;
  const img = [g(o, o), g(e, o), g(o, e), g(e, e)].join(",");
  return `-webkit-mask-image:${img};mask-image:${img};-webkit-mask-position:0 0,100% 0,0 100%,100% 100%;mask-position:0 0,100% 0,0 100%,100% 100%;-webkit-mask-size:51% 51%;mask-size:51% 51%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;`;
};

// The tear: the perforation gives along an uneven line, so as the stub comes away the two
// pieces' edges are cut to a jagged profile (TEETH points, each up to TEAR px deep). The clip runs
// from a straight edge (every point at 0) to the profile, so the paper visibly rips.
const TEETH = 28;
const TEAR = 6;
const PROFILE = (() => {
  const r = rng(11);
  return Array.from({ length: TEETH + 1 }, (_, k) => (k % 2 ? 0.55 + r() * 0.45 : r() * 0.25));
})();
const f2 = (n: number) => +n.toFixed(2);

/** The opening curtain: the studio's painted frames, closed to open (1080 × 1920 each, made by
 *  scripts/circus-art.mjs), one file a frame; and the admission ticket (likewise). */
/** The invitation's watercolours, cut out of their paper (scripts/circus-art.mjs elements). */
export const EL = (name: string) => `/event-templates/circus/el-${name}.webp?v=3`;

/** The other sections' sky: soft white clouds, blurred, drifting down a column-wide tile (480 × 800,
 *  each cloud a few overlapping puffs, clear of the tile's top and foot so it repeats seamlessly). */
const cloud = (x: number, y: number, k: number) =>
  [[0, 0, 70, 26], [-42, 7, 46, 20], [46, 5, 50, 22], [8, -16, 40, 22], [-14, -8, 34, 18]]
    .map(([dx, dy, rx, ry]) => `<ellipse cx="${x + dx * k}" cy="${y + dy * k}" rx="${rx * k}" ry="${ry * k}"/>`)
    .join("");
const CLOUDS = tile(
  480,
  800,
  `<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="13"/></filter><g fill="#fff" fill-opacity=".62" filter="url(#b)">${cloud(70, 130, 1.1)}${cloud(400, 330, 1.3)}${cloud(150, 560, 1)}${cloud(430, 705, 0.8)}</g>`,
);
/** The sky's dots: white, soft, in a staggered grid. */
// The red frame's 28 white dots (el-red-frame.webp, evenly round it: scripts/circus-art.mjs frame), lit as
// bulbs: each one's middle (% across, % down), round the ring clockwise from the left (its dots are 1.9% of it across)
const FRAME_DOTS: readonly (readonly [number, number])[] = [[4.97,45.24],[7.24,35.31],[11.66,26.13],[18.01,18.16],[25.98,11.81],[35.15,7.39],[45.08,5.13],[55.27,5.13],[65.2,7.39],[74.38,11.81],[82.35,18.16],[88.7,26.13],[93.12,35.31],[95.38,45.24],[95.38,55.42],[93.12,65.36],[88.7,74.53],[82.35,82.5],[74.38,88.85],[65.2,93.27],[55.27,95.54],[45.08,95.54],[35.15,93.27],[25.98,88.85],[18.01,82.5],[11.66,74.53],[7.24,65.36],[4.97,55.42]];
// an unlit bulb: the dot a soft rosy cream; a lit one: warm white, with a golden glow round it
const bulbs = (group: number | null, paint: (x: number, y: number) => string) =>
  FRAME_DOTS.filter((_, n) => group === null || n % 2 === group)
    .map(([x, y]) => paint(x, y))
    .join(",");
const BULB_OFF = (x: number, y: number) => `radial-gradient(circle 2.1cqw at ${x}% ${y}%,#ecd3c8 0 1.6cqw,#ecd3c800 2.1cqw)`;
const BULB_ON = (x: number, y: number) =>
  `radial-gradient(circle 4.8cqw at ${x}% ${y}%,#fffdf4 0 1.5cqw,#ffeeb4f2 1.95cqw,#ffd77a73 2.7cqw,#ffd06e00 4.8cqw)`;

export const SKY_DOTS = tile(58, 58, '<circle cx="14.5" cy="14.5" r="5.2" fill="#fff" fill-opacity=".55"/><circle cx="43.5" cy="43.5" r="5.2" fill="#fff" fill-opacity=".55"/>');
// the ticket's red ink, as watercolour: a wash mottled lighter and darker (seamless, to tile)
const INK = tile(
  180,
  180,
  '<filter id="l" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .97 0 0 0 0 .42 0 0 0 0 .34 1.1 0 0 0 -.56"/></filter>' +
    '<filter id="d" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .62 0 0 0 0 .1 0 0 0 0 .07 1.6 0 0 0 -.8"/></filter>' +
    '<rect width="180" height="180" fill="#e03e2e"/><rect width="180" height="180" filter="url(#l)"/><rect width="180" height="180" filter="url(#d)"/>',
);
// the backdrop's harlequin, round it on a wider screen: pale blue diamonds point to point on white
const HARLEQUIN = tile(64, 92, '<path d="M32 0L64 46L32 92L0 46Z" fill="#d6e4f2" fill-opacity=".72"/>');

/** The invitation's tickets: red, notched at the corners, a cream panel with dashed ends, painted
 *  (edges wavered by noise, a wash of lighter patches over the colour, the pigment pooled darker at
 *  the edge). Drawn 600 × 300 and stretched to each ticket's box. */

/** The same paint (less the wash, which streaks when stretched) for a frame: red, notched, round a cream panel (CARD, stretched by its edges round
 *  a card of any size), and all red with a dashed cream line inside (STUB, a countdown stub, the
 *  reply ticket's head). */
const PAINT_FILTER =
  '<filter id="p" x="-4%" y="-4%" width="108%" height="108%">' +
  '<feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="7" result="e"/>' +
  '<feDisplacementMap in="SourceGraphic" in2="e" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
  '<feMorphology in="d" operator="erode" radius="2.5" result="core"/>' +
  '<feGaussianBlur in="core" stdDeviation="2.5" result="soft"/>' +
  '<feComposite in="d" in2="soft" operator="out" result="rim"/>' +
  '<feColorMatrix in="rim" type="matrix" values="0 0 0 0 .5 0 0 0 0 .15 0 0 0 0 .12 0 0 0 .3 0" result="rim2"/>' +
  '<feMerge><feMergeNode in="d"/><feMergeNode in="rim2"/></feMerge></filter>';
const notched = (x0: number, y0: number, x1: number, y1: number, r: number) =>
  `M${x0 + r},${y0}H${x1 - r}A${r},${r} 0 0 0 ${x1},${y0 + r}V${y1 - r}A${r},${r} 0 0 0 ${x1 - r},${y1}H${x0 + r}A${r},${r} 0 0 0 ${x0},${y1 - r}V${y0 + r}A${r},${r} 0 0 0 ${x0 + r},${y0}Z`;
const svgUri = (body: string, w: number, h: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${PAINT_FILTER}${body}</svg>`)}`;
const CARD = svgUri(`<path d="${notched(2, 2, 298, 298, 28)}" fill="#d6625a" filter="url(#p)"/><path d="${notched(24, 24, 276, 276, 18)}" fill="#faf2e6" filter="url(#p)"/>`, 300, 300);
const STUB = svgUri(
  `<path d="${notched(2, 2, 198, 218, 16)}" fill="#d6625a" filter="url(#p)"/><rect x="12" y="12" width="176" height="196" rx="4" fill="none" stroke="#fdf3e6" stroke-opacity=".7" stroke-width="2.4" stroke-dasharray="8 6"/>`,
  200,
  220,
);
export const HERO_BG = "/event-templates/circus/hero-bg.webp?v=26";
// the lights lit (the frame's bulbs and the rail's), every other one on each (the backdrop's own are dim under them): they take turns
export const HERO_BULBS = ["/event-templates/circus/hero-bulbs-a.webp?v=4", "/event-templates/circus/hero-bulbs-b.webp?v=4"];
// the backdrop's red swirl, drawn whole on a square of its own (1250px; its middle at 363, 491 on the 736px backdrop)
export const HERO_SWIRL = "/event-templates/circus/hero-swirl.webp?v=2";
export const TICKET = "/event-templates/circus/ticket.webp?v=4";
// the studio's pennant garland, beside itself mirrored (so it repeats without a seam): each copy 1295 × 400
const BUNTING = "/event-templates/circus/el-bunting.webp?v=2";
// the panda peeking (04 Elements/Panda Peeking, 9 frames side by side, each 337 × 240: scripts/circus-panda-peek.mjs)
const PANDA_PEEK = "/event-templates/circus/panda-peek.webp?v=1";
// the panda juggling on its drum (04 Elements/Panda Juggling, 8 frames side by side, each 250 × 400:
// scripts/circus-art.mjs panda)
const PANDA_JUGGLE = "/event-templates/circus/panda.webp?v=1";
// the big top's pennant, blowing: 12 frames of 300×130 (scripts/circus-tent-flag.mjs)
// the bear on his penny-farthing: 10 frames of 358×400 (scripts/circus-bear-bike.mjs)
const BEAR_BIKE = "/event-templates/circus/bear-bike.webp?v=1";
const TENT_FLAG = "/event-templates/circus/tent-flag.webp?v=1";
// the studio's painted valance (04 Elements/banner.png), beside its mirror image so it repeats
// seamlessly (scripts/circus-banner.mjs); one copy is 11.7937 times as wide as it is tall
const BANNER = "/event-templates/circus/el-banner.webp?v=1";
// the studio's turning star: its 10 frames side by side (each 241 × 240), played as a flip-book
export const STAR = "/event-templates/circus/star.webp?v=1";
// the lion on the blue pedestal: ten frames side by side, each 399 × 400 (scripts/circus-art.mjs lion)
export const LION = "/event-templates/circus/lion.webp?v=2";
// the rabbit peeping out of a top hat, a flip-book as the lion is: 10 frames of 302 × 400
export const RABBIT = "/event-templates/circus/rabbit.webp?v=1";
// the fox on his unicycle, a flip-book too: 12 frames of 282 × 400
export const FOX = "/event-templates/circus/fox.webp?v=1";
// the studio's painted balloons floating up the invitation, one in each colour (04 Elements/Balloon:
// Balloon Blue.png … Balloon Yellow.png, cut out by scripts/circus-art.mjs elements as el-balloon-blue …),
// and the colour of each one's string
export type BalloonColour = "blue" | "green" | "pink" | "red" | "yellow";
// a painted balloon's watercolour without its colour (grey at the paint's usual depth), its clear the
// balloon's shape: the "What to wear" balloons, in any colour (.ck-wb)
const BALLOON_TONE = "/event-templates/circus/el-balloon-tone.webp?v=1";
export const BALLOON_ART = (c: BalloonColour) => `/event-templates/circus/el-balloon-${c}.webp?v=1`;
export const BALLOON_TWINE: Record<BalloonColour, string> = { blue: "#6bbcf0", green: "#7fbf93", pink: "#e48c9c", red: "#ef7b78", yellow: "#e6bf5e" };
// their string (all five painted alike), taken off the painting (the page draws one that moves in the wind): the file's width and
// height, and where the string hung, its x and where it starts under the knot and ends, in the file's
// pixels (as circus-art.mjs elements prints them)
export type BalloonString = { w: number; h: number; x: number; top: number; end: number };
export const BALLOON_STRING: BalloonString = { w: 366, h: 1000, x: 182.5, top: 428, end: 999 };
export const CURTAIN = Array.from({ length: 7 }, (_, i) => `/event-templates/circus/curtain-${i + 1}.webp?v=4`);
// played as a flip-book: each frame held for an equal share of the time, then the next
const FLIP = CURTAIN.map((u, i) => `${f2((i * 100) / CURTAIN.length)}%,${i === CURTAIN.length - 1 ? 100 : f2(((i + 1) * 100) / CURTAIN.length - 0.01)}%{background-image:url("${u}")}`).join("");
// The closed curtain's hem, seen as it lifts off the invitation: a gentle, uneven wave (not a fold
// under every pleat: velvet's hem only dips and rises with its big folds), a strip HEM_H tall under the
// painting. Its folds are the painting's own: off the closed curtain's last rows (curtain-1.webp,
// 1080 across), each ridge and crease [x, how light the paint is there]; the deepest creases, no
// closer than FOLD apart, are where the hem rises, and between them it falls lowest under the
// lightest ridge (the further forward a fold hangs, the lower).
const HEM_H = 42, FOLD = 190;
const PLEATS: readonly (readonly ["R" | "C", number, number])[] = [["R",23,137],["C",54,70],["R",75,130],["C",116,57],["R",153,140],["C",197,60],["R",243,132],["C",269,68],["R",326,122],["C",358,71],["R",411,127],["C",473,47],["R",510,113],["C",566,44],["R",590,105],["C",612,48],["R",672,130],["C",711,58],["R",768,133],["C",809,62],["R",845,108],["C",881,60],["R",930,143],["C",961,52],["R",1006,131],["C",1025,67],["R",1062,138]];
const MAJOR = (() => {
  const creases = PLEATS.filter(([k]) => k === "C").sort((a, b) => a[2] - b[2]);
  const picked: (readonly ["R" | "C", number, number])[] = [];
  for (const c of creases) if (picked.every((p) => Math.abs(p[1] - c[1]) >= FOLD) && c[1] > FOLD / 2 && c[1] < 1080 - FOLD / 2) picked.push(c);
  picked.sort((a, b) => a[1] - b[1]);
  // and between each two (and either end), its lightest ridge
  const bounds = [0, ...picked.map((c) => c[1]), 1080];
  const out: (readonly ["R" | "C", number, number])[] = [];
  for (let k = 0; k < bounds.length - 1; k++) {
    const ridge = PLEATS.filter(([t, x]) => t === "R" && x > bounds[k] + 20 && x < bounds[k + 1] - 20).sort((a, b) => b[2] - a[2])[0];
    if (ridge) out.push(ridge);
    if (k < picked.length) out.push(picked[k]);
  }
  return out;
})();
// the hem's line, in a box W across: a soft wave through its points, level at each crest and trough
const hemLine = (pts: readonly (readonly [number, number])[], W: number) => {
  let d = `M0 0V${f2(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], dx = x1 - x0;
    d += `C${f2(x0 + dx * 0.42)} ${f2(y0)} ${f2(x1 - dx * 0.42)} ${f2(y1)} ${f2(x1)} ${f2(y1)}`;
  }
  return `${d}V0H${W}Z`;
};
const ridgeY = (l: number) => HEM_H * Math.min(0.96, 0.85 + (0.11 * (l - 100)) / 43);
const creaseY = (l: number) => HEM_H * Math.min(0.68, 0.55 + (0.13 * (l - 44)) / 26);
const PAINT_HEM = hemLine(
  [[0, HEM_H * 0.8], ...MAJOR.map(([k, x, l]) => [x, k === "R" ? ridgeY(l) : creaseY(l)] as const), [1080, HEM_H * 0.8]],
  1080,
);
// the velvet wings' hem: the same wave, a fold every 140–200px, three of them to a tile so it repeats unseen
const WING_HEM = hemLine(
  [[0, HEM_H * 0.88], [72, HEM_H * 0.6], [158, HEM_H * 0.95], [236, HEM_H * 0.64], [318, HEM_H * 0.9], [402, HEM_H * 0.57], [480, HEM_H * 0.88]],
  480,
);
// the cut a little soft (as paint is), and the rolled edge: a shadow just inside it, the hem turning under
// (drawn to its box's size, whatever that is: the painting's hem stretched to its width)
const stretchy = (W: number, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${HEM_H}" preserveAspectRatio="none">${body}</svg>`)}`;
const hemMask = (d: string, W: number) => stretchy(W, `<filter id="s"><feGaussianBlur stdDeviation=".7"/></filter><path d="${d}" filter="url(#s)"/>`);
const hemShade = (d: string, W: number) =>
  stretchy(W, `<filter id="s" x="-5%" y="-50%" width="110%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter><path d="${d.replace(/^M0 0V/, "M0 ").replace(/V0(H\d+)?Z$/, "")}" fill="none" stroke="#460806" stroke-opacity=".4" stroke-width="6" filter="url(#s)"/>`);
const HEM_PAINT_MASK = hemMask(PAINT_HEM, 1080), HEM_PAINT_SHADE = hemShade(PAINT_HEM, 1080);
const HEM_WING_MASK = hemMask(WING_HEM, 480), HEM_WING_SHADE = hemShade(WING_HEM, 480);
const bodyClip = (k: number) => `polygon(0 0,100% 0,${PROFILE.map((a, i) => `${f2(100 - (i * 100) / TEETH)}% calc(100% - ${f2(a * TEAR * k)}px)`).join(",")})`;
const stubClip = (k: number) => `polygon(${PROFILE.map((a, i) => `${f2((i * 100) / TEETH)}% ${f2(a * TEAR * k)}px`).join(",")},100% 100%,0 100%)`;


export const CK_CSS = `
.ck-root{
  --ck-page:#f7eddc;--ck-paper:#fcf8ef;--ck-cream:#f5e7cd;--ck-red:#d6625a;--ck-red-dp:#b84a42;--ck-teal-ink:#3b807c;--ck-gold:#f0c76c;--ck-gold-dp:#cf9f45;--ck-gold-tx:#856627;
  --ck-blue:#a9c3c5;--ck-blue-lt:#e4edeb;--ck-blue-dp:#4f7073;--ck-teal:#a3b78f;--ck-teal-dp:#5b7649;--ck-line:#7d6455;--ck-blush:#f0a99a;
  --ck-hand:"Titan One","Fredoka",system-ui,sans-serif;
  --ck-script:"Sacramento","Brush Script MT",cursive;
  --ck-text:color-mix(in srgb,var(--ck-ink) 90%,var(--ck-red-dp));
  --ck-soft:color-mix(in srgb,var(--ck-ink) 70%,var(--ck-paper));
  --ck-grain:url("${GRAIN}");
  --ck-dots:url("${DOTS}");
  /* the page is a phone's on every screen: one column, no wider than a large phone, centred; on a
     wider screen the opening's red velvet either side of it. Sizes go by the column (--ck-vw, a
     hundredth of it: on a phone, of the screen), not by the screen. */
  --ck-colw:min(100vw,480px);--ck-melt:110px;--ck-vw:calc(var(--ck-colw) / 100);
  position:relative;overflow-x:clip;color:var(--ck-text);
  background:repeating-linear-gradient(90deg,rgba(70,12,8,0) 0,rgba(70,12,8,.16) 30px,rgba(70,12,8,0) 60px),var(--ck-grain),#b8301f;background-blend-mode:normal,multiply,normal;
  font-family:var(--ck-body);font-weight:400;font-size:16px;line-height:1.6;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;
}
.ck-root *,.ck-root *::before,.ck-root *::after{box-sizing:border-box;}
.ck-col{position:relative;width:100%;max-width:var(--ck-colw);margin:0 auto;background:var(--ck-page);box-shadow:0 0 0 1px rgba(60,10,6,.25),0 0 34px 6px rgba(60,10,6,.55);}
.ck-root::after{content:"";position:absolute;inset:0;background:var(--ck-grain);mix-blend-mode:multiply;opacity:.5;pointer-events:none;z-index:40;}
.ck-root svg{overflow:visible;}
.ck-star{display:block;}
.ck-nw{white-space:nowrap;}

/* ---------- type: Titan One for the headings, the name and the numbers (round, heavy circus capitals),
   Fredoka for the rest */
.ck-kicker{margin:0;font:600 12px/1.5 var(--ck-body);letter-spacing:.24em;text-transform:uppercase;color:var(--ck-red);padding-left:.24em;}
.ck-hand,.ck-h2{font-family:var(--ck-hand);font-weight:400;}
.ck-h2{margin:.22em 0 0;font-size:clamp(34px,calc(10 * var(--ck-vw)),54px);line-height:1.06;color:var(--ck-red);text-wrap:balance;
  text-shadow:0 3px 0 rgba(255,250,240,.85),0 10px 22px rgba(60,90,120,.16);}
.ck-h2--small{font-size:clamp(27px,calc(7.6 * var(--ck-vw)),38px);}
.ck-p{margin:0;font:400 16.5px/1.28 var(--ck-body);color:var(--ck-text);white-space:pre-line;}
.ck-p--lead{font-weight:500;font-size:clamp(17px,calc(4.6 * var(--ck-vw)),19px);line-height:1.25;max-width:34ch;margin:0 auto;text-wrap:balance;}
.ck-small{margin:10px 0 0;font:400 13.5px/1.35 var(--ck-body);color:var(--ck-soft);}
.ck-script{font-family:var(--ck-script);font-weight:400;}

/* ---------- buttons */
.ck-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 30px;border:0;border-radius:999px;background:var(--ck-red);color:#fff9f0;
  font:600 13px/1 var(--ck-body);letter-spacing:.16em;text-transform:uppercase;text-decoration:none;cursor:pointer;
  box-shadow:0 3px 0 #b84a42,0 12px 22px -12px rgba(150,70,60,.5);transition:transform .2s ease,box-shadow .2s ease,background .2s ease;-webkit-tap-highlight-color:transparent;}
.ck-btn::before{content:"";position:absolute;inset:4px;border:1.5px dashed rgba(253,246,234,.6);border-radius:inherit;pointer-events:none;}
.ck-btn--line::before{content:none;}
.ck-btn:hover{background:#cc5a52;transform:translateY(-1px);}
.ck-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #b84a42;}
.ck-btn:focus-visible,.ck-choice:focus-visible,.ck-n:focus-visible,.ck-cover:focus-visible .ck-ticket{outline:2px solid var(--ck-teal-ink) !important;outline-offset:3px;}
.ck-btn:disabled{opacity:.6;cursor:default;transform:none;}
.ck-btn--line{min-height:40px;padding:0 22px;font-size:11.5px;background:rgba(253,246,234,.7);color:var(--ck-red-dp);border:2px solid var(--ck-red);box-shadow:none;}
.ck-btn--line:hover{background:rgba(214,98,90,.1);color:var(--ck-red-dp);}
/* the invitation's button: the same painted admission ticket as the Showtime and Venue tickets
   (el-ticket-btn.webp, a small copy of el-ticket.webp so its paper grain doesn't shimmer into lines
   when drawn this small; cut only into its two notched ends and the middle, never top from bottom, so
   no seam can show as a line across the cream, and its height fixed so the ends keep their shape), the
   words in deep red on its cream panel; under the pointer it only lifts, its colours unchanged (no
   filter change, which redrew the painting with faint lines across the cream) */
.ck-btn--ticket{min-height:0;height:64px;padding:0 22px;border-radius:0;box-shadow:none;background:none;color:var(--ck-red-dp);font-size:13.5px;
  border:solid #0000;border-width:0 16px;border-image:url("/event-templates/circus/el-ticket-btn.webp?v=1") 0 49 fill / 0 16px stretch;
  filter:drop-shadow(0 6px 8px rgba(60,85,115,.2));transition:transform .2s ease;}
.ck-btn--ticket::before{content:none;}
.ck-btn--ticket:hover{background:none;color:var(--ck-red-dp);}
.ck-btn--ticket:active{box-shadow:none;}
.ck-btns{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:22px;}

/* a card: cream paper in a painted red frame with notched corners (stretched round any size by
   its edges, the corners kept), a dashed line inside */
.ck-card{position:relative;isolation:isolate;}
.ck-card::before{content:"";position:absolute;inset:0;z-index:-1;border:30px solid #0000;border-image:url("${CARD}") 60 fill / 30px stretch;
  filter:drop-shadow(0 10px 14px rgba(60,85,115,.2));}
.ck-card::after{content:"";position:absolute;inset:22px;z-index:-1;border:2px dashed rgba(205,90,81,.4);border-radius:8px;pointer-events:none;}

/* ---------- the opening: the painted curtain, the stage in its spotlight, the ticket */
.ck-cover{position:absolute;left:0;right:0;top:0;height:100svh;min-height:560px;z-index:60;overflow:hidden;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent;
  --pw:min(var(--ck-colw),calc(max(100svh,560px) * .5625));
  /* the ticket: 54% of the painting's width, centred 51% of the way down, so it stands in the
     opening between the tied-back curtains (it narrows towards the pelmet and the floor) with
     clear stage either side on every screen */
  --tw:calc(var(--pw) * .54);--ty:51%;}
/* the stage seen between the curtains: warm paper, lit from above, as white as the painting's */
.ck-cover__light{position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(ellipse 46% 40% at 50% 54%,rgba(255,252,242,.95),rgba(255,248,230,.45) 55%,rgba(255,248,230,0) 80%),
    radial-gradient(ellipse 120% 95% at 50% 50%,rgba(150,70,50,0) 42%,rgba(150,70,50,.3) 100%),
    linear-gradient(#f0dfc2,#f8eedb 45%,#efdcbd);}
/* the painting: a strip of ten frames (closed to open), as wide as the screen up to its own shape
   (beside it on wider screens, velvet wings). It hangs in three bands: the pelmet and garlands (the
   top 22%), the plain drapery (to 54%) and the tie-backs and hems; on a screen taller than the
   painting only the drapery band stretches, so the curtains hang longer and the beads, flags and
   tassels keep their shape. */
/* (it reaches HEM_H below the screen, where its hem is: the painting's last rows carried on, mirrored, and
   cut along its pleats' feet, shaded a little; seen only as it sweeps up) */
/* (no drop-shadow filter on it: Safari, painting a filter over the whole curtain, left out its painted
   frames while they were still being decoded, and showed only the string lights on the empty stage) */
.ck-paintbox{position:absolute;inset:0 0 calc(-1 * var(--hem)) 0;z-index:2;pointer-events:none;--hem:${HEM_H}px;}
.ck-paint{position:absolute;top:0;bottom:0;left:calc(50% - var(--pw) / 2);width:var(--pw);display:flex;flex-direction:column;
  -webkit-mask:linear-gradient(#000,#000) 0 0/100% calc(100% - var(--hem) + 1px) no-repeat,url("${HEM_PAINT_MASK}") 0 100%/100% var(--hem) no-repeat;
  mask:linear-gradient(#000,#000) 0 0/100% calc(100% - var(--hem) + 1px) no-repeat,url("${HEM_PAINT_MASK}") 0 100%/100% var(--hem) no-repeat;}
/* the hem: its rolled edge shaded, and the cloth a little deeper towards it */
.ck-paint::after,.ck-wing::after{content:"";position:absolute;left:0;right:0;bottom:0;height:calc(var(--hem) + 14px);pointer-events:none;
  background:url("${HEM_PAINT_SHADE}") 0 100%/100% var(--hem) no-repeat,linear-gradient(rgba(70,8,6,0),rgba(70,8,6,.2));}
.ck-wing::after{background:url("${HEM_WING_SHADE}") 0 100%/480px var(--hem) repeat-x,linear-gradient(rgba(70,8,6,0),rgba(70,8,6,.2));}
.ck-paint > i{display:block;background:url("${CURTAIN[CURTAIN.length - 1]}") 0 0/100% 100% no-repeat;}
.ck-paint > .ck-paint__a{position:relative;flex:none;aspect-ratio:1080/422.4;background-size:100% 454.55%;}
/* the string lights on the garlands: a dark wire, pale glass, and the two sets of bulbs lit in turn */
.ck-lights{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;}
.ck-lights__wire{stroke:#3d2c20;stroke-width:2.6;stroke-linecap:round;fill:none;}
.ck-lights__glass{fill:#e6cf9f;fill-opacity:.85;stroke:#7b5b3a;stroke-opacity:.45;stroke-width:1;}
.ck-lights__halo{fill:#ffc24d;fill-opacity:.2;}
.ck-lights__glow{fill:#ffdb7e;fill-opacity:.5;}
.ck-lights__lit{fill:#fffbea;}
.ck-lights__on{mix-blend-mode:screen;}
.ck-root:not(.ck-gallery) .ck-lights__on{animation:ck-blink 1.6s ease-in-out infinite;}
.ck-root:not(.ck-gallery) .ck-lights__on--b{animation-delay:-.8s;}
.ck-paint > .ck-paint__b{flex:1 0 auto;min-height:calc(var(--pw) * 614.4 / 1080);margin-top:-1px;background-size:100% 312.5%;background-position:0 32.353%;}
.ck-paint > .ck-paint__c{flex:none;aspect-ratio:1080/883.2;margin-top:-1px;background-size:100% 217.39%;background-position:0 100%;}
.ck-paint > .ck-paint__d{flex:none;height:var(--hem);margin-top:-1px;background-size:100% calc(var(--pw) * 1920 / 1080);background-position:0 100%;transform:scaleY(-1);}
/* cut in three for the exit: the pelmet (the top 14%), the left curtain, the right */
.ck-paint--top,.ck-paint--l,.ck-paint--r{display:none;}
.ck-paint--top{z-index:1;}
.ck-paint--top .ck-paint__a{clip-path:inset(0 0 36.36% 0);}
.ck-paint--top :is(.ck-paint__b,.ck-paint__c,.ck-paint__d){visibility:hidden;}
.ck-paint--l .ck-paint__a{clip-path:inset(63.64% 50% 0 0);}
.ck-paint--l :is(.ck-paint__b,.ck-paint__c,.ck-paint__d){clip-path:inset(0 50% 0 0);}
.ck-paint--r .ck-paint__a{clip-path:inset(63.64% 0 0 50%);}
.ck-paint--r :is(.ck-paint__b,.ck-paint__c,.ck-paint__d){clip-path:inset(0 0 0 50%);}
/* the wings over the painting's pale outer edge by 3px (none on a phone, where the painting is the
   whole width) */
.ck-wing{position:absolute;top:0;bottom:0;z-index:2;width:calc((100% - var(--pw)) / 2 + min(3px,(100% - var(--pw)) * 100));
  background:repeating-linear-gradient(90deg,rgba(70,12,8,0) 0,rgba(70,12,8,.16) 30px,rgba(70,12,8,0) 60px),var(--ck-grain),#b8301f;background-blend-mode:normal,multiply,normal;
  -webkit-mask:linear-gradient(#000,#000) 0 0/100% calc(100% - var(--hem) + 1px) no-repeat,url("${HEM_WING_MASK}") 0 100%/480px var(--hem) repeat-x;
  mask:linear-gradient(#000,#000) 0 0/100% calc(100% - var(--hem) + 1px) no-repeat,url("${HEM_WING_MASK}") 0 100%/480px var(--hem) repeat-x;}
.ck-wing--l{left:0;box-shadow:inset -26px 0 30px -14px rgba(60,10,6,.6);}
.ck-wing--r{right:0;box-shadow:inset 26px 0 30px -14px rgba(60,10,6,.6);}
.ck-cover__stage{position:absolute;inset:0;z-index:3;}
/* under the ticket, no wider than it (the opening narrows towards the floor) */
.ck-cover__go{position:absolute;left:0;right:0;top:calc(var(--ty) + var(--tw) * 1.7644 / 2 + 28px);width:var(--tw);margin:0 auto;padding-left:.26em;font:600 10.5px/1.25 var(--ck-body);letter-spacing:.26em;text-wrap:balance;text-transform:uppercase;color:var(--ck-red-dp);text-align:center;}

/* the ticket: the studio's painting, 22 of its own ems wide (the shadows and the confetti scale
   with it) */
.ck-ticketwrap{position:absolute;left:50%;top:var(--ty);translate:-50% -50%;width:var(--tw);font-size:calc(var(--tw) / 22);}
.ck-ticket{position:relative;transition:transform .45s cubic-bezier(.2,.8,.3,1);}
.ck-tk{position:relative;transition:transform .45s cubic-bezier(.2,.8,.3,1);}
/* each piece's shadow, a picture of it (tk-shadow-body.webp, tk-shadow-stub.webp: the piece's shape
   blurred and dropped, on a margin of 200 of the painting's px all round; scripts/circus-shadows.mjs),
   under it: Safari cut a drop-shadow filter off at the piece's box, a hard-edged box round the ticket */
.ck-tk::before{content:"";position:absolute;left:-22.6501%;right:-22.6501%;pointer-events:none;background:0 0/100% 100% no-repeat;}
.ck-tk--body::before{top:-18.9753%;bottom:-18.9753%;background-image:url("/event-templates/circus/tk-shadow-body.webp?v=4");}
.ck-tk--stub::before{top:-39.6825%;bottom:-39.6825%;background-image:url("/event-templates/circus/tk-shadow-stub.webp?v=4");}
/* in two pieces, torn apart along the upper perforated line (y 1054 of the 1558-high painting) */
.ck-tk--body{aspect-ratio:883/1054;}
.ck-tk--stub{aspect-ratio:883/504;}
.ck-tk__art{position:absolute;inset:0;display:block;background:url("${TICKET}") 0 0/100% 147.82% no-repeat;}
.ck-tk--stub .ck-tk__art{background-size:100% 309.13%;background-position:0 100%;}
/* the burst out of the tear (hidden until it tears) */
.ck-confetti{position:absolute;left:0;right:0;bottom:32.35%;height:0;z-index:5;pointer-events:none;}
.ck-cf{position:absolute;top:0;width:.42em;height:.7em;opacity:0;border-radius:1px;}
.ck-cf--dot{width:.5em;height:.5em;border-radius:50%;}
.ck-cf--star{width:.8em;height:.8em;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);}

/* ---------- the invitation: the studio's painted poster (a coral spiral, its blue frame with
   the name in it, the ticket's ribbon across its foot, two pedestals on its floor), then the tickets on the floor:
   the date and the venue on red tickets, and the button */
.ck-hero{position:relative;overflow:hidden;text-align:center;--ck-sky-red:#cf544b;--ck-sky-teal:#3b807c;--ck-sky-ink:#6b4c43;--ck-frame-blue:#3d6896;
  padding-bottom:clamp(64px,calc(16 * var(--ck-vw)),96px);background:var(--ck-grain),linear-gradient(#f0ecdc,#f4eee0);background-blend-mode:multiply;}
.ck-el{display:block;height:auto;max-width:none;user-select:none;-webkit-user-drag:none;pointer-events:none;}
/* the backdrop: the width of the screen on a phone, its floor fading into the cream below */
.ck-hero__poster{position:relative;container-type:inline-size;width:100%;margin:0 auto;}
.ck-hero__bg{position:relative;display:block;width:100%;height:auto;aspect-ratio:736/1288;user-select:none;-webkit-user-drag:none;
  -webkit-mask-image:linear-gradient(#000 86%,#0000);mask-image:linear-gradient(#000 86%,#0000);}
/* its red swirl turning behind it (clear there), round the middle of the frame, down to the blue rail;
   still without motion, as it is in the painting */
.ck-hero__sky{position:absolute;left:0;right:0;top:0;height:135.3cqw;overflow:hidden;pointer-events:none;}
.ck-hero__swirl{position:absolute;left:-35.6cqw;top:-18.21cqw;width:169.84cqw;max-width:none;height:auto;aspect-ratio:1;user-select:none;-webkit-user-drag:none;}
.ck-motion .ck-hero__swirl{animation:ck-spin 90s linear infinite;will-change:rotate;}
/* the studio's painted balloons floating up: far ones in its sky, from behind the floor, behind the
   frame and the animals; near ones (bigger, quicker) in front of it all, from below it, up its sides;
   each at its own pace, blown about as if by the wind: drifting lazily, then a gust pushing it aside,
   leaning into it (its string trailing), and settling back; the gust reaching each a moment apart, as
   it sweeps across (--gd), each on its own beat (--gw); without motion, each resting where it's set (--y) */
.ck-hero__rise{position:absolute;top:100%;translate:0 var(--y);pointer-events:none;}
.ck-hero__b{display:block;position:relative;transform-origin:50% 22%;filter:drop-shadow(0 .8cqw 1cqw rgba(60,85,115,.14));}
.ck-hero__b>img{position:relative;display:block;width:100%;height:auto;max-width:none;user-select:none;-webkit-user-drag:none;}
/* its string, drawn under the bow: a twine line rippling as the air moves it (an SVG animate, only
   with motion), and trailing behind as the gust leans the balloon */
.ck-hero__b>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;}
.ck-hero__b path{fill:none;stroke:var(--tw,#e48c9c);stroke-width:8;stroke-linecap:round;}
/* the near ones come up from the very foot of the invitation (under its button and the countdown, from
   behind the next section's edge), not out of the air at the foot of the poster: their layer reaches
   down that far (--ck-below, the length from the poster's foot to the invitation's, measured), behind
   the words and the tickets there, and they rise that much further, as fast as before (--ck-k: so
   much longer) */
.ck-hero__near{position:absolute;top:0;left:0;right:0;bottom:calc(-1 * var(--ck-below,0px));overflow:hidden;pointer-events:none;
  -webkit-mask-image:linear-gradient(to top,#0000,#000 var(--ck-melt));mask-image:linear-gradient(to top,#0000,#000 var(--ck-melt));}
.ck-hero__rise--near{translate:0 calc(var(--y) - var(--ck-below,0px));}
.ck-hero__rise--near .ck-hero__b{filter:drop-shadow(0 1.4cqw 1.6cqw rgba(60,85,115,.2));}
.ck-motion .ck-hero__rise{animation:ck-rise-up var(--s) linear var(--at) infinite;will-change:translate;}
.ck-motion .ck-hero__b{animation:ck-gust var(--gw) ease-in-out var(--gd) infinite;}
.ck-motion .ck-hero__rise--near{animation-name:ck-rise-near;animation-duration:calc(var(--s) * var(--ck-k,1));animation-delay:calc(var(--at) * var(--ck-k,1));}
/* the frame's bulbs, over its dim ones: lit and glowing warm, the two sets in turn (as the string
   lights on the curtain); all lit, still, without motion */
.ck-hero__bulbs{position:absolute;left:0;top:0;width:100%;height:auto;aspect-ratio:736/1288;pointer-events:none;user-select:none;-webkit-user-drag:none;
  filter:brightness(1.04) drop-shadow(0 0 .9cqw #ffe08acc) drop-shadow(0 0 2.4cqw #ffc84d80);}
.ck-motion .ck-hero__bulbs{animation:ck-blink 1.6s ease-in-out infinite;}
.ck-motion .ck-hero__bulbs--b{animation-delay:-.8s;}
/* the name in the backdrop's frame (where it is on it: 23 to 77% across, 58 to 95% of the width down,
   a little below the middle of its oval, under the big top) */
/* the floor and the foot of the frame, in the ticket's and the curtain's painted style: the ticket's
   red ribbon ("The Greatest Show", el-ribbon.webp) pinned across the frame's foot; and on the floor
   two pedestals, the striped ball balanced on the red one (rolling a little this way and that, as if
   just caught), the lion on the blue one. Still, the ball at rest. */
.ck-hero__ribbon{position:absolute;left:50%;top:98cqw;width:74cqw;translate:-50% 0;filter:drop-shadow(0 .7cqw .9cqw rgba(110,40,30,.28));}
.ck-hero__stand{position:absolute;display:flex;flex-direction:column;align-items:center;pointer-events:none;filter:drop-shadow(0 1.2cqw 1.2cqw rgba(110,80,50,.22));}
.ck-hero__stand img{display:block;width:100%;height:auto;max-width:none;user-select:none;-webkit-user-drag:none;}
/* (the left one: the fox alone, no pedestal, riding on the floor itself: his wheel where the pedestal's
   middle was, 17.5cqw across, its foot low on the floor, 171cqw down, so he can be big and still clear
   the ribbon's words; in front of the ribbon's tail) */
.ck-hero__stand--l{left:calc(17.5cqw - 38cqw * .356);top:calc(171cqw - 38cqw * 400 / 282);width:38cqw;z-index:1;
  /* riding off as the page scrolls (--ck-ride, 0 to 1, from the script): up to 22cqw right along the
     floor, his size kept: so he stops short of the lion's pedestal (67cqw across) and passes under the
     ribbon, never across it */
  translate:calc(var(--ck-ride,0) * 22cqw) 0;}
/* in front of the ribbon, whose tail reaches his mane */
.ck-hero__stand--r{right:2cqw;top:116cqw;width:31cqw;z-index:1;}
/* the fox riding his unicycle on the floor under his umbrella (the studio's watercolour, fox.webp:
   twelve frames, a flip-book as the lion is: he blinks, his wheel turns; his wheel a third of the way
   across his picture); still, his second (the first's rim is speckled white in the painting) */
.ck-hero__stand .ck-hero__fox{display:block;width:100%;aspect-ratio:282/400;position:relative;background:url("${FOX}") 9.0909% 0/1200% 100% no-repeat;}
.ck-motion .ck-hero__fox{animation:ck-strip12 2.4s steps(12) infinite;}
@keyframes ck-strip12{from{background-position:0 0}to{background-position:109.0909% 0}}
/* the lion sitting on the blue pedestal (the studio's watercolour, lion.webp: ten frames, a flip-book
   as the star is: he looks about, winks, swishes his tail); still, his first frame */
.ck-hero__stand .ck-hero__lion{display:block;width:96%;aspect-ratio:399/400;margin-bottom:-2cqw;position:relative;background:url("${LION}") 0 0/1000% 100% no-repeat;}
.ck-motion .ck-hero__lion{animation:ck-strip 2.4s steps(10) infinite;}
/* the big top (the studio's watercolour: el-circus-tent.webp), in the frame's dome over the name */
.ck-hero__tent{position:absolute;left:50%;top:31cqw;width:20cqw;translate:-50% 0;}
.ck-hero__title{position:absolute;left:23cqw;right:23cqw;top:58cqw;height:37cqw;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.2cqw;}
.ck-hero__over{margin:0;font:600 2.8cqw/1.3 "Fredoka",var(--ck-body);letter-spacing:.14em;text-transform:uppercase;color:var(--ck-frame-blue);padding-left:.14em;text-wrap:balance;}
/* the name in round, heavy circus capitals (Titan One), in a watercolour red (the ink mottled lighter
   and darker), a cream edge under it and a dark red block shadow behind, as a poster's is; the lines
   over and under it in Fredoka's capitals */
.ck-name{margin:0;max-width:100%;font:400 calc(14.5cqw * var(--ck-name-k,1))/1.08 "Titan One",var(--ck-display);text-transform:uppercase;letter-spacing:.01em;
  overflow-wrap:anywhere;text-wrap:balance;color:#df3d2d;caret-color:#df3d2d;
  background:url("${INK}") 0 0/180px 180px,#df3d2d;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;
  filter:drop-shadow(0 .04em 0 #fff4e0) drop-shadow(.035em .07em 0 #8c2419) drop-shadow(0 .1em .14em rgba(120,40,30,.16));}
/* the turning star under it (a flip-book of the studio's watercolour, star.webp); still, its first frame */
.ck-hero__star{flex:none;width:12.5cqw;aspect-ratio:241/240;margin:1.4cqw 0 -2.5cqw;translate:0 1.25cqw;background:url("${STAR}") 0 0/1000% 100% no-repeat;}
.ck-motion .ck-hero__star{animation:ck-strip 1.8s steps(10) infinite;}
.ck-hero__under{margin:0;translate:0 1.6cqw;font:600 4.8cqw/1.15 "Fredoka",var(--ck-body);letter-spacing:.08em;text-transform:uppercase;color:var(--ck-frame-blue);padding-left:.08em;}
.ck-hero__in{position:relative;z-index:2;width:min(100% - 56px,520px);margin:clamp(-12px,calc(-2 * var(--ck-vw)),0px) auto 0;}
.ck-invite{margin:0 auto;max-width:30ch;font:500 clamp(15px,calc(4.2 * var(--ck-vw)),18px)/1.25 "Fredoka",var(--ck-body);color:var(--ck-sky-ink);white-space:pre-line;text-wrap:balance;}
/* the tickets: the studio's painted admission ticket (04 Elements/Ticket.png, straightened and cut out
   of its white by scripts/circus-art.mjs elements: el-ticket-stars.webp, 1000 × 505), red round a
   cream panel: the date's with the painting's three gold stars at the top of its panel and its words
   under them; the venue's with the stars painted out (el-ticket.webp) and its words in the middle. A
   ticket taller than the painting (the venue's, its address and the map link) grows through its plain
   middle only (a nine-slice: the stars and the notched ends keep their shape); the popcorn at the
   venue's */
.ck-tixes{display:grid;justify-items:center;gap:clamp(30px,calc(9 * var(--ck-vw)),40px);margin:clamp(26px,calc(7 * var(--ck-vw)),34px) auto 0;}
.ck-tix{position:relative;width:min(100%,420px);container-type:inline-size;}
.ck-tix--date{rotate:-2deg;}.ck-tix--place{rotate:1.6deg;}
.ck-tix::before{content:"";position:absolute;inset:0;border:solid #0000;border-width:15.6cqw 12.3cqw 15cqw;
  border-image:url("/event-templates/circus/el-ticket.webp?v=4") 156 123 150 fill / 15.6cqw 12.3cqw 15cqw stretch;filter:drop-shadow(0 8px 10px rgba(60,85,115,.2));}
.ck-tix--date::before{border-image-source:url("/event-templates/circus/el-ticket-stars.webp?v=4");}
.ck-tix__in{position:relative;z-index:1;min-height:50.5cqw;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.4cqw;padding:10cqw 15cqw 9cqw;}
.ck-tix--date .ck-tix__in{padding-top:16.5cqw;padding-bottom:8cqw;}
.ck-tix__in p{margin:0;}
.ck-tix__label{font:600 4.2cqw/1 "Fredoka",var(--ck-body);letter-spacing:.22em;text-transform:uppercase;color:var(--ck-sky-red);padding-left:.22em;}
.ck-tix__big{font:600 calc(10.5cqw * var(--ck-date-k,1))/1.04 "Fredoka",var(--ck-body);white-space:nowrap;color:var(--ck-sky-teal);}
.ck-tix__big--place{font-size:7.6cqw;line-height:1.12;white-space:normal;text-wrap:balance;}
.ck-tix__line{font:600 5.4cqw/1.25 "Fredoka",var(--ck-body);color:var(--ck-sky-red);}
.ck-tix__line--small{font-weight:500;font-size:4.3cqw;line-height:1.35;color:var(--ck-sky-ink);text-wrap:balance;}
/* the venue on Google Maps: a plain link under the address, in the ticket's red, underlined (a tap
   target of at least 44px tall round it) */
.ck-tix__map{display:inline-flex;align-items:center;min-height:44px;margin-top:.4cqw;padding:0 .3em;font:600 clamp(14px,4.4cqw,17px)/1.2 "Fredoka",var(--ck-body);
  color:var(--ck-sky-red);text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:.3em;text-decoration-skip-ink:none;-webkit-text-decoration-skip:none;white-space:nowrap;-webkit-tap-highlight-color:transparent;transition:color .2s ease;}
.ck-tix__map:hover{color:var(--ck-red-dp);text-decoration-thickness:2px;}
.ck-tix__map:focus-visible{outline:2px solid var(--ck-teal-ink);outline-offset:2px;border-radius:3px;}
.ck-tix__pal{position:absolute;z-index:2;}
/* the studio's striped tub of popcorn (04 Elements/Popcorn.png: el-popcorn-tub.webp), at the venue's
   corner: its colours softened to the page's watercolours, and swaying a little on its base */
.ck-tix__pal--popcorn{right:-8%;bottom:-9%;width:23%;rotate:-1.6deg;transform-origin:50% 100%;filter:contrast(.62) brightness(1.24) saturate(.95);}
.ck-motion .ck-tix__pal--popcorn{animation:ck-sway-sm 3.4s ease-in-out infinite;}
@keyframes ck-sway-sm{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
.ck-hero__foot{position:relative;z-index:2;display:flex;justify-content:center;margin-top:clamp(30px,calc(8 * var(--ck-vw)),40px);filter:drop-shadow(0 10px 12px rgba(150,80,60,.22));}
/* the ring: a striped floor in perspective, the big top on it, the animals in front */
.ck-ring{position:relative;z-index:1;container-type:inline-size;width:min(100%,1200px);height:clamp(270px,calc(84 * var(--ck-vw)),440px);margin:clamp(10px,calc(3 * var(--ck-vw)),24px) auto 0;}
.ck-ring__floor{position:absolute;left:-12%;right:-12%;bottom:0;height:30%;border-radius:50% 50% 0 0/36% 36% 0 0;
  /* the sand and cream of the invitation's own floor (its first section's), so
     the red-and-white big top stands out on it */
  background:linear-gradient(rgba(255,255,255,.2),rgba(120,90,50,.12)),
    repeating-conic-gradient(from 0deg at 50% -90%,#ddcb9c 0 var(--ck-stripe,2.6deg),#f6efdf var(--ck-stripe,2.6deg) calc(var(--ck-stripe,2.6deg) * 2));
  box-shadow:inset 0 3px 0 rgba(255,255,255,.5),0 -6px 18px -8px rgba(110,90,60,.28);}
.ck-ring .ck-el{position:absolute;}
.ck-ring__tent{left:50%;bottom:18%;width:min(56cqw,320px);translate:-50% 0;}
.ck-ring__seal{left:3%;bottom:2%;width:min(28cqw,190px);}
.ck-ring__lion{right:1%;bottom:3%;width:min(38cqw,260px);}
.ck-ring__wagon,.ck-ring__bear{display:none;}
.ck-photo-hint{position:absolute;left:50%;top:50%;translate:-50% -50%;z-index:3;display:inline-flex;align-items:center;gap:8px;padding:10px 16px 10px 14px;border-radius:999px;
  background:rgba(252,248,239,.92);border:1.5px dashed var(--ck-red);color:var(--ck-red-dp);font:600 10.5px/1 var(--ck-body);letter-spacing:.18em;text-transform:uppercase;white-space:nowrap;pointer-events:none;
  box-shadow:0 6px 16px -8px rgba(150,80,60,.45);}
.ck-photo-hint svg{flex:none;display:block;}
.ck-photo-hint[data-add-photo]{pointer-events:auto;cursor:pointer;}
.ck-photo-hint--sm{gap:5px;padding:7px 11px 7px 9px;font-size:9.5px;letter-spacing:.16em;}
/* the camera alone, in a round badge (the milestone samples) */
.ck-photo-hint--icon{gap:0;padding:8px;opacity:.8;}

/* ---------- sections: cream paper and the sky in turn, the studio's pennant garland hung across
   where the paper starts (--ck-gh tall, one copy in the middle, the mirrored ones running off either
   side, its watercolour lightened to sit softly on the paper); a watercolour either side of each heading */
.ck-main{position:relative;}
.ck-sec{position:relative;overflow:hidden;padding:clamp(76px,calc(12 * var(--ck-vw)),112px) 22px;background:linear-gradient(#d0e3ed,#dcebf1);}
/* the sky's dots, on a layer of their own a tile wider than the section, so that on the page they can
   drift slowly to the right (one tile, 58px, every 6s: seamless), over the sky, under everything on it */
.ck-sec:not(.ck-sec--band)::after,.ck-end::before{content:"";position:absolute;top:0;bottom:0;left:-58px;right:0;z-index:0;pointer-events:none;background:url("${SKY_DOTS}") 0 0/58px 58px;}
/* the dots fade out into the cloudy sky round them, no hard line where one becomes the other */
.ck-sec:not(.ck-sec--band)::after{-webkit-mask-image:linear-gradient(#000 calc(100% - 150px),#0000);mask-image:linear-gradient(#000 calc(100% - 150px),#0000);}
.ck-end::before{-webkit-mask-image:linear-gradient(#0000,#000 150px);mask-image:linear-gradient(#0000,#000 150px);}
.ck-motion .ck-sec:not(.ck-sec--band)::after,.ck-motion .ck-end::before{animation:ck-dots 6s linear infinite;}
/* (the garland lifted a little over the section above's foot, --ck-lift: the section clipped across, not up) */
.ck-sec--band{--ck-gh:clamp(112px,calc(32 * var(--ck-vw)),180px);--ck-lift:calc(var(--ck-gh) * .2);overflow-x:clip;overflow-y:visible;padding-top:calc(var(--ck-gh) - var(--ck-lift) + clamp(26px,calc(5 * var(--ck-vw)),48px));background:linear-gradient(#dcebf1,#e3eff4 45%,#d0e3ed);}
/* its clouds, on a layer of their own that fades out at its top and foot, so no cloud is cut off where
   the section meets the next */
.ck-sec--band::after{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background:url("${CLOUDS}") 50% 0/100% auto repeat-y;
  -webkit-mask-image:linear-gradient(#0000,#000 120px,#000 calc(100% - 120px),#0000);mask-image:linear-gradient(#0000,#000 120px,#000 calc(100% - 120px),#0000);}
.ck-main>:first-child>.ck-sec--band::after,.ck-main>.ck-sec--band:first-child::after{content:none;}
/* the first, under the invitation (the note): the invitation's own beige paper carried on, fading into
   the sky only at its foot, no line where one meets the other */
.ck-main>:first-child>.ck-sec--band,.ck-main>.ck-sec--band:first-child{background:linear-gradient(rgba(208,227,237,0) calc(100% - 260px),#d0e3ed),var(--ck-grain),var(--ck-page);background-blend-mode:normal,multiply;}
.ck-sec--band::before{content:"";position:absolute;top:calc(-1 * var(--ck-lift));height:var(--ck-gh);z-index:2;pointer-events:none;
  left:calc(50% - var(--ck-gh) * 3.2375 * 4.5);width:calc(var(--ck-gh) * 3.2375 * 10);
  background:url("${BUNTING}") 0 0/auto 100% repeat-x;
  filter:contrast(.66) brightness(1.2) saturate(.92) drop-shadow(0 3px 3px rgba(120,60,50,.1));
  /* mirrored, about the page's middle (where the middle copy's middle is) */
  scale:-1 1;transform-origin:calc(var(--ck-gh) * 3.2375 * 4.5) 0;}
/* every other garland unmirrored: its neighbours' mirror image */
.ck-sec--band.ck-sec--flip::before{scale:none;}
/* the sky sections: the painted valance hung across their top (--ck-bh tall, one unmirrored copy
   in the middle), the heading's watercolours just under it */
.ck-sec:not(.ck-sec--band){--ck-bh:clamp(40px,calc(11 * var(--ck-vw)),62px);padding-top:calc(var(--ck-bh) + clamp(40px,calc(9 * var(--ck-vw)),72px));
  /* a shorter foot, so the next section's garland hangs closer under its last words */
  padding-bottom:clamp(30px,calc(7 * var(--ck-vw)),50px);}
.ck-sec__in>.ck-steps:last-child{margin-bottom:0;}
.ck-sec:not(.ck-sec--band)::before{content:"";position:absolute;top:0;left:0;right:0;height:var(--ck-bh);z-index:2;pointer-events:none;
  background:url("${BANNER}") calc(50% - var(--ck-bh) * 11.7937 / 2) 0/auto 100% repeat-x;
  filter:drop-shadow(0 3px 4px rgba(120,40,40,.18));}
/* the panda peeking over the next section's valance: in the middle of this section's foot, lowered over
   the valance (its section lets it hang over its foot: clipped across, not down) and in front of it, its
   paws on the valance's red band; on the page it giggles and bobs a little. The section's foot is the
   panda's height above the valance and 15px over it (--peek-w its width, --val-h the valance's height) */
.ck-sec--dress{--peek-w:clamp(104px,calc(29 * var(--ck-vw)),136px);--val-h:clamp(40px,calc(11 * var(--ck-vw)),62px);padding-bottom:calc(var(--peek-w) * 240 / 337 - var(--val-h) * .3 + 15px);}
.ck-peek{position:absolute;left:50%;translate:-50% 0;bottom:calc(var(--val-h) * -.3);z-index:3;width:var(--peek-w);aspect-ratio:337/240;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(90,40,30,.18));}
.ck-peek__panda{position:absolute;inset:0;background:url("${PANDA_PEEK}") 0 0/900% 100% no-repeat;}
.ck-motion .ck-peek__panda{animation:ck-strip9 2.7s steps(9) infinite,ck-peek 3.2s ease-in-out infinite;}
.ck-sec__in{position:relative;z-index:2;max-width:600px;margin:0 auto;text-align:center;}
.ck-head{margin:0 0 clamp(22px,calc(5 * var(--ck-vw)),36px);}
.ck-deco{position:absolute;z-index:1;top:30px;width:clamp(46px,calc(13 * var(--ck-vw)),64px);}
.ck-sec--band .ck-deco{top:calc(var(--ck-gh) - var(--ck-lift) + 6px);}
.ck-sec:not(.ck-sec--band) .ck-deco{top:calc(var(--ck-bh) + 14px);}
.ck-deco--l{left:max(10px,calc(50% - 480px));rotate:-6deg;}
.ck-deco--r{right:max(10px,calc(50% - 480px));rotate:7deg;}
/* the tall ones (the balloons, the juggler) a little narrower */
.ck-deco--popcorn{width:clamp(38px,calc(10 * var(--ck-vw)),52px);}
.ck-deco--tickets{width:clamp(68px,calc(19 * var(--ck-vw)),92px);}

/* the main event: the star of the show, in a striped ring on the red drum */
.ck-portrait{container-type:inline-size;margin:0 auto clamp(44px,calc(9 * var(--ck-vw)),64px);width:min(calc(70 * var(--ck-vw)),300px);}
.ck-portrait__art{position:relative;}
/* the studio's red watercolour ring with its white dots (el-red-frame.webp), laid over the photo, whose
   edge it hides: the ring's inside edge is 41–42% of the way out, the photo's 43% */
/* (square by its height as well as its ratio: Safari lets what is inside stretch a box that only has the
   ratio, an oval) */
.ck-portrait__ring{position:relative;z-index:1;width:100%;height:100cqw;aspect-ratio:1;padding:7%;border-radius:50%;}
.ck-portrait__ring::after{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:url("/event-templates/circus/el-red-frame.webp?v=2") 0 0/100% 100% no-repeat;
  filter:saturate(.84) brightness(1.1);}
/* its shadow, a picture of it (el-red-frame-shadow.webp: the ring's shape blurred and dropped, on a
   margin 13.3333% of the ring's size all round; scripts/circus-shadows.mjs), under the photo: Safari cut
   a drop-shadow filter off at the ring's box, a hard edge round it */
.ck-portrait__ring::before{content:"";position:absolute;inset:-13.3333%;pointer-events:none;background:url("/event-templates/circus/el-red-frame-shadow.webp?v=2") 0 0/100% 100% no-repeat;}
/* its dots lit as bulbs, every other one in a set: on the page the two sets twinkle in turn, as the
   lights over the invitation do (ck-blink, its pace); still (builder, gallery card, reduced
   motion), all lit */
.ck-portrait__lights{position:absolute;inset:0;z-index:3;pointer-events:none;background:${bulbs(null, BULB_OFF)};}
.ck-portrait__lights i{position:absolute;inset:0;}
.ck-portrait__lights i:nth-child(1){background:${bulbs(0, BULB_ON)};}
.ck-portrait__lights i:nth-child(2){background:${bulbs(1, BULB_ON)};}
.ck-motion .ck-portrait__lights i{animation:ck-blink 1.6s ease-in-out infinite;}
.ck-motion .ck-portrait__lights i:nth-child(2){animation-delay:-.8s;}
.ck-portrait__photo{position:relative;width:100%;height:100%;border-radius:50%;overflow:hidden;isolation:isolate;background:#d3e5ee;
  box-shadow:inset 0 3px 10px rgba(40,60,90,.2);}
.ck-portrait__stand{position:absolute;inset:0;background:url("${SKY_DOTS}") 0 0/30px 30px,linear-gradient(#c3d9e8,#e0edf1);}
.ck-portrait__tent{position:absolute;left:50%;bottom:-3%;width:74%;translate:-50% 0;}
.ck-portrait figcaption{display:flex;flex-direction:column;align-items:center;gap:4px;margin-top:clamp(14px,calc(3 * var(--ck-vw)),20px);}
/* the milestones under the portrait: small rings (the portrait's stripes, finer), two by two, or
   three across when there are more than four (a short last row sits in the middle), each over its
   caption ("1 month", "2 months"…), the painted animals in them on the samples */
.ck-steps{margin:calc(-1 * clamp(14px,calc(3 * var(--ck-vw)),26px)) auto clamp(30px,calc(7 * var(--ck-vw)),46px);max-width:340px;}
.ck-steps__line{margin:0 0 clamp(16px,calc(4 * var(--ck-vw)),22px);}
.ck-steps__grid{display:grid;grid-template-columns:1fr 1fr;gap:clamp(18px,calc(5 * var(--ck-vw)),26px) clamp(20px,calc(7 * var(--ck-vw)),34px);padding:0 clamp(6px,calc(3 * var(--ck-vw)),14px);}
.ck-steps__grid--three{--ck-sg:clamp(12px,calc(4 * var(--ck-vw)),20px);display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(18px,calc(5 * var(--ck-vw)),26px) var(--ck-sg);padding:0;}
.ck-steps__grid--three .ck-step{flex:none;width:calc((100% - 2 * var(--ck-sg)) / 3 - .1px);}
.ck-steps__grid--three .ck-step figcaption{letter-spacing:.1em;}
.ck-steps__grid--three .ck-photo-hint--icon{padding:6px;}
.ck-step{container-type:inline-size;margin:0;display:flex;flex-direction:column;align-items:center;gap:clamp(8px,calc(2.2 * var(--ck-vw)),11px);}
.ck-step__ring{position:relative;width:100%;height:100cqw;aspect-ratio:1;padding:7%;border-radius:50%;
  background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.35),#fff0 55%),repeating-conic-gradient(from 6deg,#d6625a 0 15deg,#f7ecdc 15deg 30deg);
  box-shadow:inset 0 0 0 1.5px rgba(150,60,50,.25),0 12px 20px -12px rgba(60,85,115,.5);}
/* blue on the diagonal (a checkerboard, two to a row): the 2nd and 3rd of every four */
.ck-step:is(:nth-child(4n+2),:nth-child(4n+3)) .ck-step__ring{background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.35),#fff0 55%),repeating-conic-gradient(from 6deg,#5f8fb3 0 15deg,#f7ecdc 15deg 30deg);box-shadow:inset 0 0 0 1.5px rgba(50,80,120,.25),0 12px 20px -12px rgba(60,85,115,.5);}
/* three across: every other ring blue */
.ck-steps__grid--three .ck-step:nth-child(odd) .ck-step__ring{background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.35),#fff0 55%),repeating-conic-gradient(from 6deg,#d6625a 0 15deg,#f7ecdc 15deg 30deg);box-shadow:inset 0 0 0 1.5px rgba(150,60,50,.25),0 12px 20px -12px rgba(60,85,115,.5);}
.ck-steps__grid--three .ck-step:nth-child(even) .ck-step__ring{background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.35),#fff0 55%),repeating-conic-gradient(from 6deg,#5f8fb3 0 15deg,#f7ecdc 15deg 30deg);box-shadow:inset 0 0 0 1.5px rgba(50,80,120,.25),0 12px 20px -12px rgba(60,85,115,.5);}
.ck-step__photo{position:relative;display:block;width:100%;height:100%;border-radius:50%;overflow:hidden;isolation:isolate;background:url("${SKY_DOTS}") 0 0/22px 22px,linear-gradient(#c3d9e8,#e0edf1);
  box-shadow:0 0 0 3px #faf2e6,inset 0 2px 7px rgba(40,60,90,.2);}
.ck-step__photo>img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;}
.ck-step__photo>.ck-step__art{inset:auto;left:50%;top:52%;height:auto;object-fit:contain;translate:-50% -50%;}
.ck-step figcaption{font:600 clamp(10px,calc(2.9 * var(--ck-vw)),12px)/1.3 var(--ck-body);letter-spacing:.16em;text-transform:uppercase;color:var(--ck-red-dp);text-align:center;text-wrap:balance;}
button.ck-step__ring{display:block;margin:0;border:0;font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .25s ease;}
button.ck-step__ring:focus-visible{outline:2px solid var(--ck-teal-ink);outline-offset:3px;}
/* which birthday it is: two buttons under the rings, and the age (the builder and the sample only) */
.ck-pick{margin:clamp(24px,calc(7 * var(--ck-vw)),34px) auto 0;text-align:center;}
.ck-pick__q{margin:0 0 7px;font:500 12.5px/1.3 var(--ck-body);color:var(--ck-text);}
.ck-pick__row{display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:var(--ck-paper);box-shadow:inset 0 0 0 1px rgba(150,60,50,.18);}
.ck-pick button{position:relative;min-height:28px;padding:0 12px;border:0;border-radius:999px;background:none;color:var(--ck-red-dp);font:500 12.5px/1 var(--ck-body);white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color .2s ease,color .2s ease;}
/* small to look at, still a full finger to tap */
.ck-pick button::after{content:"";position:absolute;inset:-8px 0;}
.ck-pick button[aria-pressed="true"]{background:var(--ck-red-dp);color:#fff;}
.ck-pick button:focus-visible{outline:2px solid var(--ck-teal-ink);outline-offset:2px;}
.ck-pick__age{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:9px;font:600 13.5px/1 var(--ck-body);}
.ck-pick__age span{min-width:6em;}
.ck-pick__age button{width:28px;padding:0;background:var(--ck-paper);font-size:16px;box-shadow:inset 0 0 0 1px rgba(150,60,50,.18);}
.ck-pick__age button::after{inset:-3px -8px -13px;}
.ck-pick__age button:disabled{opacity:.4;cursor:default;}
/* a ring that opens its photo (PhotoViewer.tsx), its caption with it */
.ck-step--opens,.ck-portrait__photo--opens{cursor:pointer;}
@media (hover:hover) and (prefers-reduced-motion:no-preference){.ck-step--opens:hover button.ck-step__ring{transform:scale(1.04);}}
.ck-step--empty[data-add-photo]{cursor:pointer;}
.ck-step--empty[data-add-photo] .ck-photo-hint{pointer-events:none;}
.ck-portrait__name{font-family:var(--ck-hand);font-size:clamp(32px,calc(9.2 * var(--ck-vw)),44px);line-height:1.15;color:var(--ck-red);}
.ck-cal{margin:0 auto;}
.ck-cal__month{margin:0;font:600 13px/1 var(--ck-body);letter-spacing:.38em;text-transform:uppercase;color:var(--ck-red);padding-left:.38em;}
.ck-cal__row{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:clamp(12px,calc(4 * var(--ck-vw)),24px);max-width:420px;margin:14px auto 0;}
.ck-cal__row span{padding:11px 0;border-top:2.5px dashed rgba(214,98,90,.5);border-bottom:2.5px dashed rgba(214,98,90,.5);font:600 12px/1 var(--ck-body);letter-spacing:.2em;text-transform:uppercase;color:var(--ck-teal-ink);padding-left:.2em;}
.ck-cal__row b{font-family:var(--ck-hand);font-weight:400;font-size:clamp(64px,calc(17 * var(--ck-vw)),90px);line-height:1;color:var(--ck-red);text-shadow:0 3px 0 rgba(255,250,240,.85);}
.ck-cal__time{margin:14px 0 0;font:600 clamp(18px,calc(4.8 * var(--ck-vw)),21px)/1.3 var(--ck-body);color:var(--ck-teal-ink);}
.ck-venue{margin:clamp(38px,calc(8 * var(--ck-vw)),54px) auto 0;max-width:440px;padding:clamp(44px,calc(11 * var(--ck-vw)),52px) clamp(36px,calc(10 * var(--ck-vw)),52px);}
.ck-venue__name{margin:10px 0 6px;font:600 clamp(22px,calc(6 * var(--ck-vw)),27px)/1.2 var(--ck-body);color:var(--ck-teal-ink);}
.ck-links{margin-top:16px;}
.ck-countwrap{margin:clamp(40px,calc(8 * var(--ck-vw)),56px) auto 0;}
.ck-hero .ck-countwrap{position:relative;z-index:2;margin-top:clamp(34px,calc(8 * var(--ck-vw)),44px);}
/* the row goes by the column alone (no smallest size): on a short computer window the column is narrower than any phone,
   and chips that stopped shrinking were cut off at its sides */
.ck-count{display:flex;justify-content:center;gap:min(calc(2.4 * var(--ck-vw)),12px);margin-top:16px;}
/* each cell a chip, as the line-up's acts are (a cream face, its rim striped in the red and cream,
   the number in the red, its word under it), every other one in the teal; on the day, one bigger chip */
.ck-count__cell{position:relative;container-type:inline-size;flex:none;width:min(calc(20.5 * var(--ck-vw)),94px);height:min(calc(20.5 * var(--ck-vw)),94px);aspect-ratio:1;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;
  color:var(--ck-red);background:radial-gradient(circle,#faf2e6 0 55%,#0000 56%),radial-gradient(circle at 32% 26%,rgba(255,255,255,.35),#fff0 60%),repeating-conic-gradient(from 8deg,#d6625a 0 22.5deg,#f6e8d4 22.5deg 45deg);
  box-shadow:inset 0 0 0 1.5px rgba(150,60,50,.22),0 8px 14px -8px rgba(60,85,115,.45);}
.ck-count__cell:nth-of-type(even){color:var(--ck-teal-ink);background:radial-gradient(circle,#faf2e6 0 55%,#0000 56%),radial-gradient(circle at 32% 26%,rgba(255,255,255,.35),#fff0 60%),repeating-conic-gradient(from 8deg,#5f9c97 0 22.5deg,#eef2ea 22.5deg 45deg);}
.ck-count__n{font-family:var(--ck-hand);font-size:28cqw;line-height:1;font-variant-numeric:lining-nums tabular-nums;}
.ck-count__l{margin-top:4cqw;font:600 8cqw/1 var(--ck-body);letter-spacing:.1em;text-transform:uppercase;margin-right:-.1em;color:var(--ck-soft);}
.ck-count__sep{display:none;}
.ck-count[aria-label^="It"] .ck-count__cell{width:clamp(140px,calc(40 * var(--ck-vw)),170px);}
.ck-count[aria-label^="It"] .ck-count__n{font-size:18cqw;}
.ck-count[aria-label^="It"] .ck-count__l{margin-top:4cqw;font-size:6.5cqw;}

/* the note: a sheet of cream watercolour paper (el-paper.webp, made by scripts/circus-paper.mjs:
   softly torn edges a little toned, fibres and faint washes), laid a touch askew with a soft shadow
   under it, in place of the card's red frame; the rabbit in its top hat at its corner, peeping about */
.ck-letter.ck-card::before{inset:-4px -2px;border:0;border-image:none;background:url("/event-templates/circus/el-paper.webp?v=1") 0 0/100% 100% no-repeat;rotate:-.7deg;filter:none;}
/* the paper's shadow, a picture of it (el-paper-shadow.webp: the paper's shape blurred and dropped, on a
   margin 11.4286% of the paper's width and 6.3492% of its height all round; scripts/circus-shadows.mjs),
   under the paper, turned with it: Safari cut a drop-shadow filter off short, a hard line under it */
.ck-letter.ck-card::after{content:"";position:absolute;z-index:-2;pointer-events:none;border:0;border-radius:0;
  top:calc(-4px - (100% + 8px) * .063492);bottom:calc(-4px - (100% + 8px) * .063492);left:calc(-2px - (100% + 4px) * .114286);right:calc(-2px - (100% + 4px) * .114286);
  background:url("/event-templates/circus/el-paper-shadow.webp?v=2") 0 0/100% 100% no-repeat;rotate:-.7deg;}
.ck-letter{max-width:540px;margin:0 auto;padding:clamp(52px,calc(12 * var(--ck-vw)),66px) clamp(30px,calc(9 * var(--ck-vw)),58px) clamp(48px,calc(11 * var(--ck-vw)),58px);container-type:inline-size;}
/* its heading sized to the paper's width (a container), so "A Note from / Mommy & Daddy" stays on two
   lines on the narrowest phone */
.ck-letter .ck-h2--small{font-size:clamp(20px,10.4cqw,38px);}
.ck-letter__ball{position:relative;top:-10px;width:32px;margin:0 auto 6px;}
.ck-letter__rabbit{position:absolute;z-index:2;left:min(-4.5%,calc(40cqw - 110px));bottom:calc(1.35% - 3px);width:clamp(86px,29%,146px);aspect-ratio:302/400;rotate:-4deg;
  background:url("${RABBIT}") 0 0/1000% 100% no-repeat;filter:drop-shadow(0 6px 6px rgba(60,40,30,.18));}
.ck-motion .ck-letter__rabbit{animation:ck-strip 2.6s steps(10) infinite;}
.ck-letter__body{margin-top:24px;}
/* less paper showing between the note and the section after it */
.ck-sec--letter{padding-bottom:clamp(46px,calc(9 * var(--ck-vw)),68px);}
.ck-letter__p{margin:0 0 14px;font:400 16.5px/1.28 var(--ck-body);color:var(--ck-text);white-space:pre-line;}
.ck-sign{margin:12px 0 0;font-size:clamp(30px,calc(8 * var(--ck-vw)),38px);line-height:1.2;color:var(--ck-red);}
/* on the note, the sign-off on two lines: "With love," then the names, kept on one line (and no wider
   than the paper: at most 15cqw, "Mommy & Daddy" being about 6 times its size across) */
.ck-sign__line{display:block;}
.ck-sign__names{white-space:nowrap;}
.ck-letter .ck-sign{font-size:min(clamp(30px,calc(8 * var(--ck-vw)),38px),15cqw);
  /* room under it for the rabbit's hat (it stands on the paper's foot, about 0.7 of its width up to its
     brim): the names end above the brim, the rabbit peeping up beside them */
  margin-bottom:max(0px,calc(.7 * clamp(86px,39.5cqw,146px) - 33px + max(0px,250px - 100cqw) * .3));}

/* what to wear */
.ck-palette{margin:clamp(28px,calc(6 * var(--ck-vw)),40px) auto 0;}
.ck-palette__balloons{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;margin-bottom:8px;}
/* each a watercolour balloon in its colour: the shape filled with it, the painted balloon's tone laid
   on it hard-light (its blooms, its darker rim and its shine, the colour itself kept where the paint is
   its usual depth), on a wavy string a little deeper than it */
.ck-wb{display:flex;flex-direction:column;align-items:center;width:clamp(46px,calc(12.5 * var(--ck-vw)),62px);}
.ck-wb__body{position:relative;width:100%;aspect-ratio:366/432;isolation:isolate;filter:drop-shadow(0 3px 4px rgba(90,60,40,.16));}
.ck-wb__paint,.ck-wb__tone{position:absolute;inset:0;}
/* the painted balloon itself (its picture's top 432 of 1000px: the balloon and its knot) */
.ck-wb__body--art{background:0 0/100% auto no-repeat;}
.ck-wb__paint{background:var(--c);background:color-mix(in srgb,var(--c) 84%,#fff);-webkit-mask:url("${BALLOON_TONE}") 0 0/100% 100% no-repeat;mask:url("${BALLOON_TONE}") 0 0/100% 100% no-repeat;}
.ck-wb__tone{background:url("${BALLOON_TONE}") 0 0/100% 100% no-repeat;mix-blend-mode:hard-light;}
.ck-wb__string{display:block;width:30%;height:auto;margin-top:-1px;overflow:visible;}
.ck-wb__string path{fill:none;stroke:var(--c);stroke:color-mix(in srgb,var(--c) 78%,#5a2c22);stroke-width:1.4;stroke-linecap:round;opacity:.85;}
.ck-palette__balloons--edit,.ck-palette .ck-small[data-site-open]{cursor:pointer;}

/* the line-up: each act in a striped circus ball */
.ck-prog{list-style:none;margin:0 auto;padding:0;max-width:460px;text-align:left;}
.ck-prog li{display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:center;padding:18px 0;border-bottom:2.5px dashed rgba(214,98,90,.4);}
.ck-prog li:first-child{border-top:2.5px dashed rgba(214,98,90,.4);}
.ck-prog__act{display:grid;place-items:center;align-content:center;width:62px;height:62px;border-radius:50%;color:var(--ck-red);font:400 19px/1 var(--ck-hand);
  background:radial-gradient(circle,#faf2e6 0 55%,#0000 56%),radial-gradient(circle at 32% 26%,rgba(255,255,255,.35),#fff0 60%),repeating-conic-gradient(from 8deg,#d6625a 0 22.5deg,#f6e8d4 22.5deg 45deg);
  box-shadow:inset 0 0 0 1.5px rgba(150,60,50,.22),0 7px 12px -7px rgba(60,85,115,.45);}
.ck-prog li:nth-child(even) .ck-prog__act{color:var(--ck-teal-ink);background:radial-gradient(circle,#faf2e6 0 55%,#0000 56%),radial-gradient(circle at 32% 26%,rgba(255,255,255,.35),#fff0 60%),repeating-conic-gradient(from 8deg,#5f9c97 0 22.5deg,#eef2ea 22.5deg 45deg);}
.ck-prog__act small{display:block;margin-bottom:3px;font:600 7.5px/1 var(--ck-body);letter-spacing:.2em;text-transform:uppercase;padding-left:.2em;color:var(--ck-soft);}
.ck-prog__text{display:grid;gap:2px;padding-top:3px;}
.ck-prog__time{font:600 11.5px/1.6 var(--ck-body);letter-spacing:.18em;text-transform:uppercase;color:var(--ck-red);}
.ck-prog__what{font:600 clamp(18px,calc(4.8 * var(--ck-vw)),21px)/1.25 var(--ck-body);color:var(--ck-teal-ink);}
.ck-prog__note{margin:0;font:400 15px/1.25 var(--ck-body);color:var(--ck-soft);}

/* gifts, questions */
.ck-cash{margin:24px auto 0;max-width:460px;text-align:left;outline:none;}
.ck-faqs{display:grid;max-width:520px;margin:0 auto;text-align:left;}
.ck-faq{padding:20px 0;border-bottom:2.5px dashed rgba(214,98,90,.4);}
.ck-faq:first-child{border-top:2.5px dashed rgba(214,98,90,.4);}
.ck-faq b{display:block;margin-bottom:4px;font:600 clamp(18px,calc(4.8 * var(--ck-vw)),20px)/1.3 var(--ck-body);color:var(--ck-teal-ink);}

/* the reply: the studio's painted admission ticket (el-ticket.webp, 04 Elements/Ticket.png with its stars painted out: red round
   a cream panel) pinned at a slight tilt over the top of a cream card, "Admit
   one" written in its panel; the reply in the card, a dashed red line just inside its edge */
.ck-replywrap{max-width:440px;margin:0 auto;}
.ck-replyticket{position:relative;container-type:inline-size;}
.ck-replyticket__head{position:relative;z-index:2;width:min(76%,320px);aspect-ratio:1000/505;margin:0 auto -9cqw;rotate:-3deg;
  display:flex;align-items:center;justify-content:center;gap:8px;color:var(--ck-red-dp);
}
/* the painted ticket and its shadow on a layer under its words (a filter on the words' own box can drop
   them at 1x) */
.ck-replyticket__head::before{content:"";position:absolute;inset:0;z-index:-1;background:url("/event-templates/circus/el-ticket.webp?v=4") 0 0/100% 100% no-repeat;filter:drop-shadow(0 6px 8px rgba(110,50,40,.22));}
.ck-replyticket__head span{width:min-content;text-align:center;font-family:var(--ck-hand);font-size:clamp(27px,9cqw,38px);line-height:.92;letter-spacing:.06em;text-transform:uppercase;}
.ck-replyticket__star{width:clamp(22px,6.6cqw,29px);flex:none;}
.ck-replyticket__body{position:relative;z-index:1;padding:calc(9cqw + 26px) clamp(20px,7cqw,34px) clamp(24px,7cqw,32px);border-radius:22px;
  background:var(--ck-grain),#fbf4e8;background-blend-mode:multiply;box-shadow:0 2px 3px rgba(60,85,115,.12),0 18px 28px -14px rgba(60,85,115,.3);}
.ck-replyticket__body::before{content:"";position:absolute;inset:7px;border:1.5px dashed rgba(214,98,90,.38);border-radius:16px;pointer-events:none;}
.ck-reply{position:relative;text-align:center;}
.ck-reply__by{margin-bottom:18px;font-size:14.5px;line-height:1.25;text-wrap:balance;}
.ck-nowrap{white-space:nowrap;}
.ck-choices{display:grid;gap:9px;max-width:290px;margin:0 auto;}
/* side by side only where the ticket's panel (about .7 of its width) has room for both */
@container (min-width:600px){.ck-choices{grid-template-columns:1fr 1fr;}}
.ck-choice{display:flex;align-items:center;justify-content:center;gap:9px;min-height:44px;padding:0 14px;border:2px solid rgba(214,98,90,.35);border-radius:999px;background:rgba(255,255,255,.55);
  font:600 15px/1.2 var(--ck-body);color:var(--ck-ink);cursor:pointer;transition:background .25s,border-color .25s,color .25s;-webkit-tap-highlight-color:transparent;}
.ck-choice i{flex:none;width:14px;height:14px;border-radius:50%;border:2px solid var(--ck-red);transition:background .25s,box-shadow .25s;}
.ck-choice:hover{border-color:var(--ck-red);}
.ck-choice.is-on{background:var(--ck-red);border-color:var(--ck-red);color:#fdf6ea;}
.ck-choice.is-on i{background:#fdf6ea;border-color:#fdf6ea;box-shadow:inset 0 0 0 2.5px var(--ck-red);}
.ck-fields{display:grid;gap:20px;margin-top:24px;text-align:left;}
.ck-line{display:grid;gap:2px;}
.ck-line>span,.ck-line__label{font:600 11px/1.5 var(--ck-body);letter-spacing:.18em;text-transform:uppercase;color:var(--ck-soft);}
.ck-field{width:100%;min-height:44px;padding:8px 2px;border:0;border-bottom:2px solid rgba(214,98,90,.35);border-radius:0;background:transparent;
  font:500 18px/1.35 var(--ck-body);color:var(--ck-ink);outline:none;-webkit-appearance:none;appearance:none;transition:border-color .25s,box-shadow .25s;}
.ck-field:focus{border-bottom-color:var(--ck-red);box-shadow:0 1.5px 0 var(--ck-red);}
textarea.ck-field{resize:vertical;min-height:72px;}
.ck-field--box{border:2px solid rgba(214,98,90,.3);border-radius:10px;padding:10px 14px;font:400 16px/1.5 var(--ck-body);background:rgba(255,255,255,.55);}
.ck-qlabel{display:block;margin-bottom:6px;}
.ck-count-pick .ck-line__label{display:block;}
.ck-counts{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;}
.ck-n{min-width:46px;height:46px;padding:0 10px;border-radius:50%;border:2px solid rgba(214,98,90,.35);background:rgba(255,255,255,.55);font:600 17px/1 var(--ck-body);color:var(--ck-ink);cursor:pointer;transition:background .2s,color .2s,border-color .2s;}
.ck-n--more{border-radius:999px;font:600 11px/1 var(--ck-body);letter-spacing:.16em;text-transform:uppercase;padding:0 16px;}
.ck-n.is-on{background:var(--ck-red);border-color:var(--ck-red);color:#fdf6ea;}
.ck-count-type{margin-top:12px;}
.ck-error{margin:0;font:400 14px/1.5 var(--ck-body);color:#a3344a;}
.ck-fields .ck-btn{width:100%;margin-top:4px;}
.ck-reply--done{padding:6px 0;}
.ck-reply__star{width:48px;margin:0 auto 10px;}
.ck-reply__thanks{margin:8px 0 10px;font-family:var(--ck-hand);font-weight:400;font-size:clamp(26px,7.6cqw,34px);line-height:1.15;color:var(--ck-red);text-wrap:balance;}
.ck-reply--done .ck-btn{margin-top:20px;}

/* ---------- the end: the crossed garland across the sky (a little wider than the page, so its strings
   run off either edge), and the ring (the big top, the balloons tied
   beside it, the bear riding by) */
.ck-end{position:relative;overflow:hidden;padding:calc(calc(106 * var(--ck-vw)) / var(--n,1) * .31 + 14px) 22px 0;text-align:center;
  background:linear-gradient(#d0e3ed,#d6e7ef);}
.ck-end__top{position:absolute;top:-4px;left:-3%;right:-3%;display:flex;pointer-events:none;}
.ck-end__garland{flex:none;width:calc(100% / var(--n,1));height:auto;filter:drop-shadow(0 4px 5px rgba(60,80,110,.14));}
.ck-end__garland--b{display:none;transform:scaleX(-1);}
.ck-end__garland--c{display:none;}
.ck-end__words{position:relative;z-index:3;max-width:520px;margin:0 auto;}
.ck-end__line{margin:0 0 16px;font-family:var(--ck-hand);font-size:clamp(30px,calc(8.6 * var(--ck-vw)),46px);line-height:1.12;color:var(--ck-red);text-wrap:balance;text-shadow:0 3px 0 rgba(255,250,240,.85);}
.ck-end__sign{margin:18px 0 0;font:600 clamp(18px,calc(5 * var(--ck-vw)),22px)/1.3 var(--ck-body);color:var(--ck-teal-ink);}
.ck-ring.ck-ring--end{height:clamp(215px,calc(64 * var(--ck-vw)),380px);margin-top:clamp(18px,calc(5 * var(--ck-vw)),36px);}
.ck-end__tent{left:50%;bottom:16%;width:min(52cqw,330px);translate:-50% 0;}
/* the big top with its pennant taken off (el-tent-bare.webp, el-tent.webp's size), the pennant laid back
   where it was (on the 785×879 picture, its frame at 386,-16, 300×130) and blowing: a flip-book; still,
   its first frame */
.ck-flagtent{aspect-ratio:785/879;}
.ck-flagtent>img{display:block;width:100%;height:auto;}
.ck-flagtent__flag{position:absolute;left:49.172%;top:-1.8203%;width:38.217%;aspect-ratio:300/130;background:url("${TENT_FLAG}") 0 0/1200% 100% no-repeat;}
.ck-motion .ck-flagtent__flag{animation:ck-strip12 1.2s steps(12) infinite;}
/* the panda juggling on its drum, in front of the big top's left side: a flip-book (its balls in the
   air, its arms going); still, its first frame */
.ck-end__panda{position:absolute;left:calc(2% - 5px);bottom:3%;width:min(34cqw,225px);aspect-ratio:250/400;background:url("${PANDA_JUGGLE}") 0 0/800% 100% no-repeat;filter:drop-shadow(0 6px 6px rgba(90,60,40,.18));}
.ck-motion .ck-end__panda{animation:ck-strip8 1.6s steps(8) infinite;}
/* the bear on his bicycle, his scarf blowing, in front of the big top's right side: a flip-book; still,
   its first frame. On the page with motion he rides in from past the page's right edge (the ending
   clips him) to his place beside the big top as the page scrolls down to him (--ck-ride, 0 to 1, set
   as the page scrolls: CircusTemplate.tsx) */
.ck-end__bear{position:absolute;right:2%;bottom:5%;width:36cqw;aspect-ratio:358/400;background:url("${BEAR_BIKE}") 0 0/1000% 100% no-repeat;filter:drop-shadow(0 6px 6px rgba(90,60,40,.18));}
.ck-motion .ck-end__bear{animation:ck-strip 1.4s steps(10) infinite;translate:calc((1 - var(--ck-ride,0)) * (40cqw + 30px)) 0;}
.ck-end__maker{position:relative;z-index:3;margin:0 -22px;padding:14px 16px 22px;background:var(--ck-red-dp);}
.ck-maker{margin:0;font:400 12.5px/1.6 var(--ck-body);color:#fdf6ea;}

/* ---------- motion */
@keyframes ck-drop{0%{transform:translateY(-75vh) rotate(-16deg);opacity:0}12%{opacity:1}62%{transform:translateY(2%) rotate(2.4deg)}80%{transform:translateY(-1%) rotate(-1deg)}100%{transform:none}}
@keyframes ck-float{0%,100%{translate:0 0;rotate:-.7deg}50%{translate:0 -.4em;rotate:.7deg}}
@keyframes ck-pulse{0%,100%{opacity:.6}50%{opacity:1}}
@keyframes ck-chase{0%,100%{opacity:1}50%{opacity:.25}}
@keyframes ck-stubtear{
  0%{transform:none}
  10%{transform:translateY(.12em) rotate(-1.2deg)}
  30%{transform:translate(.15em,.55em) rotate(6deg)}
  42%{transform:translate(.6em,1.25em) rotate(10deg);animation-timing-function:cubic-bezier(.55,0,.9,.5)}
  100%{transform:translate(4.5em,95vh) rotate(36deg)}}
@keyframes ck-bodytear{0%{transform:none;opacity:1}8%{transform:rotate(-1.1deg) translateY(-.1em)}18%{transform:rotate(.4deg)}48%{transform:none;opacity:1;animation-timing-function:cubic-bezier(.5,0,.75,0)}100%{transform:translateY(-62vh) rotate(-7deg) scale(1.04);opacity:0}}
@keyframes ck-bodyclip{0%{clip-path:${bodyClip(0)}}100%{clip-path:${bodyClip(1)}}}
@keyframes ck-stubclip{0%{clip-path:${stubClip(0)}}100%{clip-path:${stubClip(1)}}}
@keyframes ck-cf{0%{opacity:1;transform:translate(0,0) rotate(0) scale(.3)}28%{opacity:1;transform:translate(var(--x),var(--y)) rotate(calc(var(--r) * .4)) scale(1)}100%{opacity:0;transform:translate(calc(var(--x) * 1.3),calc(var(--y) + var(--fall))) rotate(var(--r)) scale(1)}}
@keyframes ck-up{0%{transform:none;opacity:1}100%{transform:translateY(-110%);opacity:0}}
@keyframes ck-flip{${FLIP}}
@keyframes ck-out-l{0%{translate:0 0;opacity:1}100%{translate:-110% 0;opacity:0}}
@keyframes ck-out-r{0%{translate:0 0;opacity:1}100%{translate:110% 0;opacity:0}}
@keyframes ck-blink{0%,40%{opacity:1}50%,90%{opacity:.04}100%{opacity:1}}
@keyframes ck-fadeout{0%{opacity:1}100%{opacity:0}}
@keyframes ck-gone{to{visibility:hidden}}
@keyframes ck-sweep{to{translate:0 -102%}}
@keyframes ck-rise{0%{opacity:0;transform:translateY(22px)}100%{opacity:1;transform:none}}
@keyframes ck-twinkle{0%,100%{opacity:.35;transform:scale(.75) rotate(0)}50%{opacity:1;transform:scale(1) rotate(18deg)}}
@keyframes ck-bob{0%,100%{translate:0 0;rotate:-3deg}50%{translate:0 -9px;rotate:3deg}}
@keyframes ck-sway{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
@keyframes ck-spin{to{rotate:360deg}}
@keyframes ck-dots{to{translate:58px 0}}
@keyframes ck-strip{to{background-position:111.111% 0}}
@keyframes ck-strip9{to{background-position:112.5% 0}}
@keyframes ck-strip8{to{background-position:114.2857% 0}}
@keyframes ck-peek{0%,100%{translate:0 0}50%{translate:0 -4%}}
@keyframes ck-gust{
  0%,100%{translate:0 0;rotate:0deg}
  14%{translate:-1.2cqw 0;rotate:-3deg}
  28%{translate:.8cqw 0;rotate:2deg}
  40%{translate:-.4cqw 0;rotate:-1deg}
  52%{translate:5.5cqw -.6cqw;rotate:10deg}
  60%{translate:7cqw -.8cqw;rotate:7deg}
  70%{translate:4cqw -.3cqw;rotate:-3deg}
  82%{translate:1cqw 0;rotate:-5deg}
  92%{translate:-.6cqw 0;rotate:1.5deg}}
@keyframes ck-rise-up{from{translate:0 0}to{translate:0 -175cqw}}
@keyframes ck-rise-near{from{translate:0 0}to{translate:0 calc(-225cqw - var(--ck-below,0px))}}
@keyframes ck-pop{0%{transform:scale(.4) rotate(-30deg);opacity:0}70%{transform:scale(1.12) rotate(6deg);opacity:1}100%{transform:none}}

/* the ticket waits: it drops in, then floats */
/* (not until the curtain's frames are in: till then it stays closed, the ticket out of sight) */
.ck-loading .ck-paint > i{background-image:url("${CURTAIN[0]}");}
.ck-loading .ck-ticketwrap{opacity:0;}
/* (nor its string lights, till its painting is in: never lights on an empty stage) */
.ck-loading .ck-lights{visibility:hidden;}
.ck-boot:not(.ck-loading) .ck-ticketwrap{animation:ck-drop 1.25s cubic-bezier(.2,.85,.3,1.05) 1.7s both;}
/* first the curtain: closed on its line, then drawn open and tied back (its ten frames in turn) */
.ck-intro .ck-paint > i{animation:ck-flip 1.3s linear 1.05s both;}
:is(.ck-loading,.ck-intro) .ck-cover{cursor:default;}
.ck-boot.ck-sealed .ck-ticket{animation:ck-float 6s ease-in-out 1.5s infinite;}
.ck-boot .ck-cover__go{animation:ck-pulse 2.6s ease-in-out infinite;}
:is(.ck-loading,.ck-intro) .ck-cover__go{animation:none;opacity:0;}
@media (hover:hover){
  .ck-sealed .ck-cover:hover .ck-ticket{transform:translateY(-.45em) rotate(-1.2deg);}
  .ck-sealed .ck-cover:hover .ck-tk--stub{transform:translateY(.22em) rotate(1.4deg);transform-origin:100% 0;}
}
/* the tap, a curtain call: the stub tears away and confetti bursts out of the tear, the ticket lifts
   off and is gone (by 1.15s); the curtains swing shut on the empty stage (their frames backwards,
   .95-1.6s); then the closed curtain, all of it (the velvet beside it too), sweeps up off the screen
   (1.75-2.85s) on the invitation, already there behind it. Nothing fades over it. */
.ck-opening .ck-cover{pointer-events:none;}
.ck-opening .ck-cover__go{animation:ck-fadeout .3s ease both;}
.ck-opening .ck-tk--stub{transform-origin:100% 0;animation:ck-stubtear 1.6s cubic-bezier(.4,0,.5,1) .06s both;}
.ck-opening .ck-tk--stub .ck-tk__art{animation:ck-stubclip .3s ease-out .12s both;}
.ck-opening .ck-tk--body{animation:ck-bodytear 1.15s cubic-bezier(.4,0,.5,1) both;}
.ck-opening .ck-tk--body .ck-tk__art{animation:ck-bodyclip .3s ease-out .12s both;}
.ck-opening .ck-cf{animation:ck-cf var(--t) cubic-bezier(.15,.7,.35,1) var(--d) both;}
.ck-opening .ck-paint--whole > i{animation:ck-flip .65s linear .95s reverse both;}
/* the stage behind them dark once they're shut (the invitation is what they open on) */
.ck-opening .ck-cover__light{animation:ck-gone 0s 1.6s both;}
.ck-opening .ck-paintbox{animation:ck-sweep 1.1s cubic-bezier(.65,0,.35,1) 1.75s both;}
/* the invitation's words arrive under the curtains */
.ck-boot .ck-hero [data-h]{opacity:0;}
.ck-boot:is(.ck-opening,.ck-open) .ck-hero [data-h]{animation:ck-rise 1.05s cubic-bezier(.2,.7,.2,1) calc(2.15s + var(--i,0) * .1s) both;}
/* and keeps moving, gently */
.ck-motion .ck-deco{animation:ck-bob 6s ease-in-out infinite;transform-origin:50% 100%;}
.ck-motion .ck-deco--r{animation-delay:-2.4s;}
.ck-motion .ck-bob{animation:ck-bob 5.2s ease-in-out infinite;transform-origin:50% 100%;}
.ck-motion .ck-palette__balloons .ck-wb{animation-delay:calc(var(--n,0) * -1.1s);}
.ck-motion .ck-reply--done .ck-reply__star{animation:ck-pop .8s cubic-bezier(.3,1.4,.5,1) both;}
/* balloons let go: once past the invitation they rise up the margins as the page scrolls (moved
   from the script), each swaying on its own. On a phone, small and half off the edge, clear of the words */
/* (the invitation's painted balloons, as in its first section, on their wavy strings, blown about by
   the same gusts: sized and moved by the column, as there by the poster, so it's a container; each
   about as wide as the first section's far ones, a little over the column's edge). They drift behind
   everything on the page (over its paper and sky, under the words, pictures and bunting: z-index 1,
   which the sections' contents, at 2, sit above), so they never need to fade out of the way. Where the
   invitation ends (--cut, from the script) they melt away over --ck-melt, as its own balloons melt in
   above that line (.ck-hero__near): no hard edge where one becomes the other */
.ck-float{position:fixed;top:0;bottom:0;left:calc(50% - var(--ck-colw) / 2);width:var(--ck-colw);z-index:1;pointer-events:none;overflow:hidden;container-type:inline-size;--g:8px;--cut:100vh;
  -webkit-mask-image:linear-gradient(#0000 var(--cut),#000 calc(var(--cut) + var(--ck-melt)));mask-image:linear-gradient(#0000 var(--cut),#000 calc(var(--cut) + var(--ck-melt)));}
.ck-float__b{position:absolute;top:0;width:calc(var(--w) * .2cqw);will-change:transform;}
.ck-float__b--l{left:calc(var(--g) * var(--f) - var(--w) * .07cqw);}
.ck-float__b--r{right:calc(var(--g) * var(--f) - var(--w) * .07cqw);}
.ck-float__b--wide{display:none;}
@media (prefers-reduced-motion:reduce){.ck-root *,.ck-root *::before,.ck-root *::after{animation:none!important;transition:none!important;}}

/* the gallery card: the ticket on its stage, in a 4:3 frame */
.ck-gallery .ck-cover{position:relative;height:auto;min-height:0;aspect-ratio:4/3;cursor:default;--pw:42.19%;--tw:22.78vw;}
.ck-gallery .ck-ticketwrap{rotate:-3deg;}

/* the builder: no screen-height first page */
.ck-editor .ck-hero{min-height:0;}
`;
