import { CLIMB_CSS } from "./climb";
import { FORM_CSS } from "./form";
import { pic } from "./pic";
import { riverAt } from "./river";

/** The opening, from the tap until the page can scroll (seconds). */
export const WALK = 3.9;
/** when the leaves have closed over the opening, and when they start to peel away */
// a paw print, painted either side of the sign's first line
const PAW = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" fill="#a04a20"><path d="M20 18c6 0 12 7 12 13 0 5-5 6-12 6S8 36 8 31c0-6 6-13 12-13Z"/><ellipse cx="6" cy="18" rx="4" ry="5.6"/><ellipse cx="15" cy="9" rx="4.3" ry="6.4"/><ellipse cx="26" cy="9" rx="4.3" ry="6.4"/><ellipse cx="35" cy="18" rx="4" ry="5.6"/></svg>')}")`;
const CLOSED = 1.25, PEEL = 1.5;
const P = "/event-templates/into-the-wild/";
/** a vine over each row of photos, with a leaf here and there */
const VINE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 360 44' preserveAspectRatio='none'%3E%3Cpath d='M-4 8Q60 40 122 14T242 16T366 8' fill='none' stroke='%232f6d47' stroke-width='5'/%3E%3Cpath d='M-4 7Q60 39 122 13T242 15T366 7' fill='none' stroke='%2386b548' stroke-width='1.6'/%3E%3Cg fill='%233f8552'%3E%3Cpath d='M22 20q-14 6-13 20q14-4 13-20ZM128 14q14 6 14 22q-15-5-14-22ZM236 18q-14 6-13 20q14-4 13-20ZM338 14q12 6 12 20q-13-4-12-20Z'/%3E%3C/g%3E%3Cg fill='%2386b548'%3E%3Cpath d='M106 18q-13 4-13 16q13-2 13-16ZM256 18q12 5 12 18q-13-3-12-18Z'/%3E%3C/g%3E%3C/svg%3E")`;

/** a giraffe's patches, for the opening's title */
const SPOTS = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 60'%3E%3Cg fill='%23c8742a' fill-opacity='.62'%3E%3Cpath d='M6 7l11-3 8 7-3 11-12 3-7-8ZM35 3l13 1 6 9-7 9-12-2-5-9ZM22 31l12-4 9 6-1 12-12 4-9-7ZM50 30l8 2 2 11-8 5-6-7ZM3 38l9-2 6 8-4 9-10 1-4-8ZM36 53l9-2 7 4-3 5h-14Z'/%3E%3C/g%3E%3C/svg%3E")`;

/** The wind. A breeze with gusts in it, the same for every leaf (each feels it a little later than its neighbour upwind), worked
 *  out as a springy stalk would take it: blown over, trembling while it lasts, swinging back past upright and settling. */
const WIND_S = 13;
const WIND = (() => {
  const T = WIND_S, dt = 1 / 240, w = 2 * Math.PI * 0.62, damp = 0.16, xs: number[] = [];
  const gusts = [[1.2, 1], [4.6, 0.5], [7.3, 0.85], [8.9, 0.45]];
  const blow = (t: number) => {
    const g = gusts.reduce((sum, [at, k]) => { const u = (((t - at) % T) + T) % T; return sum + k * (1 - Math.exp(-u / 0.35)) * Math.exp(-Math.pow(u / 1.5, 2)); }, 0.16);
    const eddy = [[17, 0.5, 1], [29, 0.32, 2.6], [43, 0.2, 4.1]].reduce((sum, [n, a, p]) => sum + a * Math.sin((2 * Math.PI * n * t) / T + p), 0);
    return g * (1 + 0.55 * eddy);
  };
  let x = 0, v = 0;
  // three times round, so that it ends as it began
  for (let i = 0; i < (3 * T) / dt; i++) { v += (w * w * (blow(i * dt) - x) - 2 * damp * w * v) * dt; x += v * dt; if (i * dt >= 2 * T) xs.push(x); }
  const N = 104, of = (i: number) => xs[Math.round((((i + N) % N) / N) * (xs.length - 1))];
  // the tip follows the stalk a moment later: a lean and a turn together read as a bend
  return Array.from({ length: N + 1 }, (_, i) => `${+((i / N) * 100).toFixed(2)}%{transform:rotate(calc(var(--k) * ${(of(i) * 6.2 - 1.4).toFixed(2)}deg)) skewX(calc(var(--k) * ${(-of(i - 1) * 4.4 + 0.9).toFixed(2)}deg))}`).join("");
})();

// The stroll on the opening, in hundredths of its STROLL_S seconds: stand, walk over, stand and turn, walk back, turn and stand.
const STROLL_S = 17, OVER = [9, 40], BACK = [58, 89];
const at = (n: number) => `${+n.toFixed(2)}%`;
/** One leg's keyframes: it stands straight, takes `steps` steps on each walk, and stands again. `lag` is its place in the step. */
const legFrames = (steps: number, lag: number) =>
  [OVER, BACK]
    .map(([from, to]) => {
      const one = (to - from) / steps, frames = [[from, "none"], [to, "none"]] as [number, string][];
      for (let i = -1; i <= steps; i++)
        // forward on the ground, back along the ground, then up and through
        for (const [k, pose] of [[0, "rotate(calc(var(--d) * 15deg))"], [0.58, "rotate(calc(var(--d) * -15deg))"], [0.79, "translateY(-3.5%)"]] as [number, string][]) {
          const t = from + (i + k + lag) * one;
          if (t > from + one * 0.14 && t < to - one * 0.14) frames.push([t, pose]);
        }
      return frames.sort((x, y) => x[0] - y[0]).map(([t, pose]) => `${at(t)}{transform:${pose}}`).join("");
    })
    .join("");
const bobFrames = (steps: number) =>
  [OVER, BACK].map(([from, to]) => Array.from({ length: steps * 4 + 1 }, (_, i) => `${at(from + ((to - from) * i) / (steps * 4))}{transform:${i % 2 ? "translateY(-1%)" : "none"}}`).join("")).join("");
/** Turning round: a crouch and a small hop, facing the other way from its top (at once, never squeezed thin). `s`: 1 there, -1 back again. */
const hop = (from: number, s: 1 | -1) =>
  ([[0, s, 1, 0], [0.7, s * 1.04, 0.94, 0], [1.5, s * 0.97, 1.03, -6], [1.51, -s * 0.97, 1.03, -6], [2.3, -s * 1.04, 0.94, 0], [3, -s, 1, 0]] as const).map(([t, x, y, up]) => `${at(from + t)}{scale:${x} ${y};translate:0 ${up}%}`).join("");
/** who, which way (1: to the right), how far (--iw-u), steps on each walk, start (s), and when: the invitation's pair wait for it to open */
const STROLL = ([["zebra", 1, 43, 4, 0, ""], ["hippo", -1, 43, 5, 0.6, ""], ["giraffe", 1, 50, 3, 0, ".iw-open"], ["elephant", -1, 48, 5, 0.5, ".iw-open"]] as [string, number, number, number, number, string][])
  .map(([who, way, dist, steps, wait, when]) => {
    const on = `.iw-motion${when} .iw-stroll.iw-animal--${who}`, run = `${STROLL_S}s linear ${wait}s infinite both`;
    const far = `translate:calc(${way * dist} * var(--iw-u)) 0`, ease = "animation-timing-function:cubic-bezier(.25,.15,.75,.85)";
    return `.iw-stroll.iw-animal--${who}{--d:${-way};}
${on}{animation:iw-go-${who} ${run};}
@keyframes iw-go-${who}{0%,${at(OVER[0])}{translate:0 0;${ease}}${at(OVER[1])}{${far}}${at(BACK[0])}{${far};${ease}}${at(BACK[1])},100%{translate:0 0}}
${on} .iw-animal__in{transform-origin:50% 97%;animation:iw-bob-${who} ${run},iw-turn ${run};}
@keyframes iw-bob-${who}{${bobFrames(steps)}}
${[["nb", 0], ["nf", 0.25], ["fb", 0.5], ["ff", 0.75]].map(([leg, lag]) => `${on} .iw-part--leg-${leg}{animation:iw-${who}-${leg} ${run};}@keyframes iw-${who}-${leg}{${legFrames(steps, Number(lag))}}`).join("\n")}`;
  })
  .join("\n") + `\n@keyframes iw-turn{0%{scale:1 1;translate:0 0}${hop(BACK[0] - 4, 1)}${hop(BACK[1] + 2, -1)}100%{scale:1 1;translate:0 0}}`;

/** The goodbye's dance, a loop of PACK_S seconds that ends as it began: all step to one beat, each has its turn (the lion hops, the
 *  zebra prances, the giraffe sways its neck, the elephant tosses its trunk, the hippo bounces), then they all jump together. */
const PACK_S = 12;
const PACK = (() => {
  const on = (who: string) => `.iw-motion .iw-pack .iw-animal--${who}`, p = (s: number) => at((s / PACK_S) * 100);
  type Frame = [s: number, css: string];
  const frames = (name: string, list: Frame[]) => `@keyframes ${name}{0%,100%{transform:none}${list.map(([s, css]) => `${p(s)}{transform:${css}}`).join("")}}`;
  /** down, up, down and settled: `up` in % of its height, `lean` in degrees at the top */
  const jump = (s: number, up: number, lean = 0): Frame[] => [
    [s, "none"], [s + 0.16, "scale(1.04,.94)"], [s + 0.42, `translateY(${-up}%) rotate(${lean}deg) scale(.98,1.03)`], [s + 0.68, "none"], [s + 0.78, "scale(1.04,.95)"], [s + 1, "none"],
  ];
  const turns: Record<string, Frame[]> = {
    giraffe: [...jump(9.3, 5)],
    lion: [...jump(0.5, 12, -3), ...jump(1.55, 8, 4), ...jump(9.4, 11)],
    zebra: [...jump(2.7, 7, -5), ...jump(3.75, 7, -5), ...jump(9.5, 9)],
    elephant: [[6.1, "none"], [6.5, "rotate(2deg)"], [7.1, "rotate(2deg)"], [7.5, "none"], ...jump(9.6, 5)],
    hippo: [...jump(7.6, 5, -3), ...jump(8.6, 5, 3).slice(1, 5), [9.65, "none"], ...jump(9.7, 7)],
  };
  const beat = PACK_S / 5;
  return `.iw-pack .iw-animal::before{content:"";position:absolute;left:8%;right:6%;bottom:-2.5%;height:7%;border-radius:50%;background:rgba(40,70,25,.3);}
.iw-motion .iw-pack .iw-animal{transform-origin:50% 97%;animation:iw-sway ${beat}s ease-in-out infinite;}
.iw-motion .iw-pack .iw-animal:nth-child(even){animation-name:iw-sway-b;}
@keyframes iw-sway{0%,50%,100%{transform:none}25%{transform:rotate(-1.3deg)}75%{transform:rotate(1.3deg)}}
@keyframes iw-sway-b{0%,50%,100%{transform:none}25%{transform:rotate(1.3deg)}75%{transform:rotate(-1.3deg)}}
.iw-motion .iw-pack :is(.iw-part--leg-nb,.iw-part--leg-ff){animation:iw-step ${beat}s ease-in-out infinite;}
.iw-motion .iw-pack :is(.iw-part--leg-nf,.iw-part--leg-fb){animation:iw-step ${beat}s ease-in-out ${-beat / 2}s infinite;}
@keyframes iw-step{0%,8%,42%,100%{transform:none}25%{transform:translateY(-3.2%) rotate(4deg)}}
.iw-motion .iw-pack .iw-part--head{animation:iw-nod ${PACK_S / 4}s ease-in-out infinite alternate;}
.iw-motion .iw-pack .iw-part--tail{animation:iw-tail ${PACK_S / 10}s ease-in-out infinite alternate;}
${Object.entries(turns).map(([who, list]) => `${on(who)} .iw-animal__in{transform-origin:50% 98%;animation:iw-pack-${who} ${PACK_S}s ease-in-out infinite;}${frames(`iw-pack-${who}`, list)}`).join("\n")}
${on("giraffe")} .iw-part--head{animation:iw-pack-neck ${PACK_S}s ease-in-out infinite;}
${frames("iw-pack-neck", [[1.5, "rotate(1.5deg)"], [3, "rotate(-1deg)"], [4.4, "none"], [4.9, "rotate(-5deg)"], [5.5, "rotate(5deg)"], [6.1, "rotate(-5deg)"], [6.7, "rotate(4deg)"], [7.3, "none"], [9.3, "none"], [9.75, "rotate(-3deg)"], [10.4, "none"]])}
${on("elephant")} .iw-part--head{animation:iw-pack-toss ${PACK_S}s ease-in-out infinite;}
${frames("iw-pack-toss", [[1.5, "rotate(-1.5deg)"], [3, "rotate(1deg)"], [6, "none"], [6.2, "rotate(-3deg)"], [6.6, "rotate(7deg)"], [6.85, "rotate(5deg)"], [7.1, "rotate(7deg)"], [7.6, "none"], [9.6, "none"], [10.05, "rotate(5deg)"], [10.6, "none"]])}
${on("elephant")} .iw-part--ear{animation:iw-pack-ear ${PACK_S}s ease-in-out infinite;}
${frames("iw-pack-ear", [[1.5, "rotate(3deg) scaleX(.93)"], [3, "none"], [4.5, "rotate(3deg) scaleX(.93)"], [6, "none"], [6.3, "rotate(6deg) scaleX(.84)"], [6.6, "rotate(3deg)"], [6.9, "rotate(7deg) scaleX(.84)"], [7.2, "rotate(3deg)"], [7.6, "none"], [9.7, "none"], [10.05, "rotate(6deg) scaleX(.86)"], [10.6, "none"]])}`;
})();

/** The far birds' wings: five easy beats, then a glide. The arm swings from the shoulder, the tip follows it a little late, and the
 *  body rises as the wings press down. */
const BIRDS = (() => {
  const N = 60, BEATS = 5, FLAP = 0.64;
  // how hard it is beating: eases in from the glide and back into it
  const power = (t: number) => (t >= FLAP ? 0 : Math.min(1, t / 0.07, (FLAP - t) / 0.1));
  const beat = (t: number, late = 0) => power(t) * Math.sin((t / FLAP) * BEATS * 2 * Math.PI - late);
  const frames = (name: string, css: (t: number) => string) => `@keyframes ${name}{${Array.from({ length: N + 1 }, (_, i) => `${((i / N) * 100).toFixed(1)}%{transform:${css(i / N)}}`).join("")}}`;
  return [
    frames("iw-arm", (t) => `rotate(${(-9 - 27 * beat(t)).toFixed(1)}deg)`),
    frames("iw-tip", (t) => `rotate(${(7 - 24 * beat(t, 1.1)).toFixed(1)}deg)`),
    frames("iw-bob", (t) => `translateY(${(1.7 * beat(t, 0.5)).toFixed(2)}px)`),
  ].join("\n");
})();

/** The toucan's round, in its own widths: it sits, springs up, flies over to the far side, comes about, flies back past its place,
 *  comes about again and settles where it was. High enough to pass over the other one, which sits meanwhile (--wait). Worked out as one smooth line through these [second, across, up]. */
const FLIGHT_S = 13, UP = 2.2, DOWN = 8.5, ABOUT = [4.75, 7.45];
const FLIGHT = (() => {
  const P = [[UP, 0, 0], [2.7, -0.18, 0.5], [3.4, -0.75, 1.0], [4.1, -1.5, 1.12], [4.75, -1.98, 1.04], [5.4, -1.55, 1.14], [6.2, -0.75, 1.12], [6.95, 0, 0.92], [7.45, 0.2, 0.7], [7.95, 0.12, 0.36], [8.3, 0.03, 0.1], [DOWN, 0, 0]];
  const slope = (i: number, k: number) => (i <= 0 || i >= P.length - 1 ? 0 : (P[i + 1][k] - P[i - 1][k]) / (P[i + 1][0] - P[i - 1][0]));
  const spot = (t: number, k: number) => {
    if (t <= UP || t >= DOWN) return 0;
    const i = P.findIndex((p) => p[0] > t) - 1, h = P[i + 1][0] - P[i][0], u = (t - P[i][0]) / h;
    return (2 * u ** 3 - 3 * u * u + 1) * P[i][k] + (u ** 3 - 2 * u * u + u) * h * slope(i, k) + (3 * u * u - 2 * u ** 3) * P[i + 1][k] + (u ** 3 - u * u) * h * slope(i + 1, k);
  };
  const ease = (a: number, b: number, t: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
  // how far it leans into the air: upright on its perch and as it comes about
  const lean = (t: number) => ease(UP, UP + 0.4, t) * (1 - ease(DOWN - 0.6, DOWN, t)) * ABOUT.reduce((k, a) => k * (1 - 0.94 * (1 - ease(0, 0.4, Math.abs(t - a)))), 1);
  const go: string[] = [], tilt: string[] = [], head: string[] = [];
  const N = Math.round((DOWN - UP) / 0.09);
  for (let i = 0; i <= N; i++) {
    const t = UP + ((DOWN - UP) * i) / N, p = at((t / FLIGHT_S) * 100);
    go.push(`${p}{translate:${(spot(t, 1) * 100).toFixed(1)}% ${(-spot(t, 2) * 100).toFixed(1)}%}`);
    tilt.push(`${p}{rotate:${(-46 * lean(t) * (t > ABOUT[0] && t < ABOUT[1] ? -1 : 1)).toFixed(1)}deg}`);
    head.push(`${p}{rotate:${(34 * lean(t)).toFixed(1)}deg}`);
  }
  const s = (t: number) => at((t / FLIGHT_S) * 100), run = `${FLIGHT_S}s linear var(--wait, 0s) infinite both`, on = ".iw-motion .iw-animal--toucan";
  // it faces the other way at once, half way through coming about; a crouch before it springs, a dip as it lands
  return `.iw-part--wing-n,.iw-part--wing-f{opacity:0;}
${on}{animation:iw-fly-go ${run};}
${on} .iw-animal__in{transform-origin:50% 55%;animation:iw-fly-tilt ${run},iw-fly-turn ${run},iw-fly-dip ${run};}
${on} .iw-part--head{animation:iw-nod 4.6s ease-in-out var(--beat) infinite alternate,iw-fly-head ${run};}
${on} .iw-part--feet{animation:iw-fly-feet ${run};}
${on} :is(.iw-part--wing-n,.iw-part--wing-f){animation:iw-wings ${run},iw-beat .2s ease-in-out infinite alternate;}
${on} .iw-part--wing-f{animation-delay:var(--wait, 0s),-.04s;}
@keyframes iw-fly-go{0%{translate:0 0}${go.join("")}100%{translate:0 0}}
@keyframes iw-fly-tilt{0%{rotate:0deg}${tilt.join("")}100%{rotate:0deg}}
@keyframes iw-fly-head{0%{rotate:0deg}${head.join("")}100%{rotate:0deg}}
@keyframes iw-fly-turn{0%,${s(ABOUT[0])}{scale:1 1}${s(ABOUT[0] + 0.01)},${s(ABOUT[1])}{scale:-1 1}${s(ABOUT[1] + 0.01)},100%{scale:1 1}}
@keyframes iw-fly-dip{0%,${s(UP - 0.4)}{transform:none}${s(UP - 0.12)}{transform:translateY(4%) scale(1.04,.92)}${s(UP + 0.1)}{transform:scale(.97,1.04)}${s(UP + 0.3)},${s(DOWN - 0.04)}{transform:none}${s(DOWN + 0.12)}{transform:translateY(4%) scale(1.04,.92)}${s(DOWN + 0.4)},100%{transform:none}}
@keyframes iw-fly-feet{0%,${s(UP + 0.1)}{transform:none}${s(UP + 0.4)},${s(DOWN - 0.45)}{transform:translateY(-6%) scaleY(.5)}${s(DOWN - 0.1)},100%{transform:none}}
@keyframes iw-wings{0%,${s(UP - 0.06)}{opacity:0;scale:.25}${s(UP)}{opacity:1;scale:.35}${s(UP + 0.22)},${s(DOWN - 0.12)}{opacity:1;scale:1.25}${s(DOWN + 0.08)}{opacity:1;scale:.35}${s(DOWN + 0.14)},100%{opacity:0;scale:.25}}
@keyframes iw-beat{from{transform:rotate(46deg) scaleY(1)}to{transform:rotate(46deg) scaleY(-.62)}}`;
})();

// A ripple's way down the deep wood's stream: the middle and width of trail() in scripts/into-the-wild-art.mjs, from the pool to our feet.
const STREAM = Array.from({ length: 15 }, (_, i) => {
  const t = 0.12 + (0.86 * i) / 14, p = t ** 1.5, x = 452 + Math.sin(t * 5.6) * 150 * p ** 0.8 + (404 - 452) * p, w = 9 + 215 * p;
  return `${at((i / 14) * 100)}{transform:translate(calc(${x.toFixed(1)}px + var(--q) * ${w.toFixed(1)}px),${(1128 + 776 * p).toFixed(1)}px) scale(${(0.16 + p * 1.25).toFixed(2)},${(0.3 + p * 1.1).toFixed(2)});opacity:${i === 0 || i === 14 ? 0 : 0.75}}`;
}).join("");

// A ripple's way down the river on the plains, gone before the near grass.
const RIVER = Array.from({ length: 15 }, (_, i) => {
  const t = 0.06 + (0.74 * i) / 14, { x, y, w } = riverAt(t);
  return `${at((i / 14) * 100)}{transform:translate(calc(${x.toFixed(1)}px + var(--q) * ${w.toFixed(1)}px),${y.toFixed(1)}px) scale(${(w / 190).toFixed(2)},${(0.35 + t * 0.6).toFixed(2)});opacity:${i === 0 || i === 14 ? 0 : 0.8}}`;
}).join("");

export const IW_CSS = `
.iw-root{
  --iw-ink:#23402c;--iw-soft:#56694f;--iw-leaf:#3f7a4c;--iw-lava:#c04a24;--iw-lava-dp:#a63d1b;--iw-line:#cbd6a8;--iw-cream:#fffaec;
  --iw-display:"Ranchers",Impact,sans-serif;--iw-body:"Baloo 2",system-ui,sans-serif;--iw-sc:var(--iw-body);
  --iw-w:min(100vw,430px);--iw-vw:calc(var(--iw-w) / 100);--iw-sh:1svh;
  /* for what stands on the ground: the column's hundredths, less on a short screen */
  --iw-u:min(var(--iw-vw),calc(.45 * var(--iw-sh)));
  position:relative;overflow-x:clip;color:var(--iw-ink);background:#5fc3cf;
  font-family:var(--iw-body);font-weight:500;font-size:17px;line-height:1.18;-webkit-font-smoothing:antialiased;font-synthesis:none;
}
.iw-root *,.iw-root *::before,.iw-root *::after{box-sizing:border-box;}
.iw-root img{display:block;max-width:none;}
.iw-col{position:relative;width:var(--iw-w);margin:0 auto;overflow-x:clip;background:#8bbc50;box-shadow:0 0 48px rgba(20,50,30,.28);}
.iw-gallery .iw-col{box-shadow:none;}

/* ---------- type */
.iw-kicker{margin:0;font:700 15px/1.3 var(--iw-body);color:var(--iw-lava);}
.iw-h2{margin:.06em 0 0;font:400 clamp(28px,calc(9 * var(--iw-vw)),39px)/1.02 var(--iw-display);letter-spacing:.01em;color:var(--iw-ink);text-wrap:balance;}
.iw-p{margin:0;white-space:pre-line;text-wrap:pretty;}
.iw-p--lead{font-size:16px;line-height:1.16;text-wrap:balance;}
.iw-small{margin:10px 0 0;font-size:14px;line-height:1.18;color:var(--iw-soft);}
.iw-head{margin:0 0 20px;text-align:center;}

/* ---------- buttons */
.iw-btn{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:2px 30px 0;border:0;border-radius:16px 13px 17px 12px/13px 17px 12px 16px;background:var(--iw-lava);color:#fff;
  font:400 20px/1.1 var(--iw-display);letter-spacing:.02em;text-decoration:none;cursor:pointer;transition:transform .2s ease,background .2s ease;-webkit-tap-highlight-color:transparent;}
.iw-btn:hover{background:var(--iw-lava-dp);transform:translateY(-1px);}
.iw-btn:active{transform:translateY(1px);}
.iw-root :is(.iw-btn,.iw-choice,.iw-n,.iw-board,.iw-star button,.iw-prints button):focus-visible{outline:3px solid var(--iw-ink) !important;outline-offset:3px;}
.iw-btn:disabled{opacity:.6;cursor:default;transform:none;}
.iw-btn--line{background:#fffdf4;color:var(--iw-ink);box-shadow:inset 0 0 0 2px var(--iw-leaf);}
.iw-btn--line:hover{background:#eef5d8;}
.iw-btn--sm{min-height:44px;padding:2px 22px 0;font-size:18px;}
.iw-btns{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:18px;}

/* ---------- the animals: parts on one canvas */
.iw-animal{position:absolute;pointer-events:none;}
.iw-animal__in{position:absolute;inset:0;}
.iw-part{position:absolute;inset:0;width:100%;height:100%;}
.iw-motion .iw-part--head{animation:iw-nod 4.6s ease-in-out var(--beat) infinite alternate;}
.iw-motion .iw-part--ear{animation:iw-ear 4.6s ease-in-out var(--beat) infinite alternate;}
.iw-motion .iw-part--tail{animation:iw-tail 1.7s ease-in-out var(--beat) infinite alternate;}
.iw-motion .iw-animal--giraffe .iw-part--head{animation-name:iw-nod-less;}
@keyframes iw-nod{0%,18%{transform:rotate(-2.4deg)}60%,100%{transform:rotate(3deg)}}
@keyframes iw-nod-less{0%,18%{transform:rotate(-1.2deg)}60%,100%{transform:rotate(1.8deg)}}
@keyframes iw-ear{0%{transform:rotate(-2deg)}34%{transform:rotate(3deg) scaleX(.93)}50%{transform:rotate(0) scaleX(1)}70%{transform:rotate(4deg) scaleX(.9)}100%{transform:rotate(1deg)}}
@keyframes iw-tail{from{transform:rotate(-7deg)}to{transform:rotate(9deg)}}
/* the monkey hangs by a hand: all of it swings from there */
.iw-swing{transform-origin:53% 3%;}
.iw-motion .iw-swing{animation:iw-swing 2.3s ease-in-out infinite alternate;}
@keyframes iw-swing{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}

/* the deep wood: falling water, its stream, birds crossing behind the trees */
.iw-glade{position:absolute;left:-2%;top:-1%;width:104%;height:102%;}
.iw-motion .iw-glade__fall{animation:iw-pour .6s linear infinite;}
@keyframes iw-pour{to{stroke-dashoffset:var(--d)}}
.iw-glade__foam{transform-box:fill-box;transform-origin:50% 80%;}
.iw-motion .iw-glade__foam{animation:iw-foam 1.3s ease-in-out infinite alternate;}
@keyframes iw-foam{from{transform:scale(.86,.8)}to{transform:translateY(-3px) scale(1.12,1.2)}}
.iw-glade__ripple,.iw-glade__flock{opacity:0;}
.iw-motion .iw-glade__ripple{animation:iw-stream 9s linear infinite;}
@keyframes iw-stream{${STREAM}}
.iw-motion .iw-glade__flock{animation:iw-cross 15s linear infinite;}.iw-motion .iw-glade__flock--back{animation:iw-cross-back 19s linear infinite;}
@keyframes iw-cross{0%{transform:translate(130px,46px);opacity:0}6%{opacity:.85}30%{transform:translate(330px,0)}62%{opacity:.85}68%,100%{transform:translate(735px,-40px);opacity:0}}
@keyframes iw-cross-back{0%{transform:translate(735px,10px);opacity:0}6%{opacity:.7}58%{opacity:.7}64%,100%{transform:translate(130px,-50px);opacity:0}}
.iw-motion .iw-glade__wing{animation:iw-wingbeat .42s ease-in-out infinite alternate;}
@keyframes iw-wingbeat{from{transform:scaleY(1)}to{transform:scaleY(-.62)}}

/* smoke from a crater, a puff at a time; the element's foot is the crater */
.iw-smoke{position:absolute;width:0;height:0;}
.iw-smoke img{position:absolute;left:calc(-.5 * var(--s));bottom:0;width:var(--s);opacity:0;}
.iw-smoke img:first-child{opacity:.9;transform:translate(20%,-40%) scale(.7);}
.iw-motion .iw-smoke img{animation:iw-smoke 7.6s linear infinite;}
@keyframes iw-smoke{0%{opacity:0;transform:translate(0,30%) scale(.3)}12%{opacity:.95}60%{opacity:.75}100%{opacity:0;transform:translate(75%,-270%) scale(1.5)}}

/* the lava runs down its streams, swells at their ends and pops in the crater; the picture's own box, so it lies on the paint */
.iw-lava{position:absolute;left:-2%;bottom:-1%;width:104%;height:102%;}
.iw-motion .iw-lava__run{animation:iw-run var(--t) linear infinite;}.iw-motion .iw-lava__run--hot{animation-duration:calc(var(--t) * .7);}
@keyframes iw-run{to{stroke-dashoffset:-50}}
.iw-lava__drip,.iw-lava__pop{transform-box:fill-box;transform-origin:50% 30%;}
.iw-motion .iw-lava__drip{animation:iw-drip var(--t) ease-in-out infinite;}
@keyframes iw-drip{0%,100%{transform:none}55%{transform:translateY(34%) scale(1.12,1.3)}}
.iw-motion .iw-lava__pop{animation:iw-bubble 2.8s ease-in-out infinite;}
@keyframes iw-bubble{0%,100%{transform:scale(.3)}40%{transform:translateY(-70%) scale(1.25)}55%{transform:translateY(-90%) scale(0)}}

/* the sky: clouds drift across and come round again, birds pass, stars twinkle */
.iw-sky{position:absolute;inset:0;overflow:hidden;}
.iw-sky--day{background:linear-gradient(#5fc3cf,#96dbd8 28%,#d6f0da 50%,#f2f5d6 62%);}
.iw-cloud{position:absolute;left:0;width:calc(var(--w) * 1%);height:auto;translate:calc(var(--x) * var(--iw-vw)) 0;}
.iw-sky--dusk .iw-cloud{opacity:.55;}
.iw-motion .iw-cloud{animation:iw-drift linear infinite;}
@keyframes iw-drift{from{translate:calc(var(--w) * -1 * var(--iw-vw)) 0}to{translate:calc(100 * var(--iw-vw)) 0}}
.iw-birds{position:absolute;left:0;top:45%;width:0;height:0;visibility:hidden;}
.iw-sky--gold .iw-birds{top:31%;--bird:#70433f;}
.iw-birds svg{position:absolute;overflow:visible;fill:var(--bird,#2f5560);}
.iw-motion .iw-birds{visibility:visible;animation:iw-fly 26s linear -5s infinite;}
.iw-motion .iw-birds svg{animation:iw-bob 4.4s linear var(--d) infinite;}
.iw-motion .iw-bird__arm{animation:iw-arm 4.4s linear var(--d) infinite;}.iw-motion .iw-bird__tip{animation:iw-tip 4.4s linear var(--d) infinite;}
@keyframes iw-fly{0%{transform:translate(calc(-14 * var(--iw-vw)),0)}80%,100%{transform:translate(calc(132 * var(--iw-vw)),-58px)}}
${BIRDS}
.iw-spark{position:absolute;width:4px;height:4px;border-radius:50%;background:#fff6d8;opacity:.6;}
.iw-motion .iw-spark{animation:iw-twinkle 1.5s ease-in-out infinite alternate;}
@keyframes iw-twinkle{from{opacity:.15;transform:scale(.7)}to{opacity:1;transform:scale(1.25)}}

/* ---------- the clearing */
.iw-hero{position:relative;height:calc(100 * var(--iw-sh));min-height:calc(148 * var(--iw-vw));overflow:hidden;background:#5fc3cf;}
.iw-clearing{position:absolute;inset:0;--tall:max(100%,calc(216.8 * var(--iw-vw)));}
.iw-clearing__back,.iw-clearing__ground{position:absolute;left:-2%;bottom:-1%;width:104%;height:102%;object-fit:cover;object-position:50% 100%;}
.iw-tree{position:absolute;width:calc(46 * var(--iw-u));aspect-ratio:420/1500;bottom:calc(51.2 * var(--iw-u));}
.iw-tree>img{position:absolute;left:0;top:0;width:100%;height:auto;}.iw-crown{transform-origin:40% 0;}
.iw-root .iw-tree--l{left:calc(-14 * var(--iw-u));}
.iw-root .iw-tree--r{right:calc(-14 * var(--iw-u));bottom:calc(54 * var(--iw-u));}
.iw-smoke--far{--s:calc(13 * var(--iw-u));left:56%;bottom:calc(120 * var(--iw-u));}
.iw-bough{position:absolute;left:-2%;top:0;width:104%;aspect-ratio:860/420;}
.iw-bough>img{position:absolute;left:0;top:0;width:100%;}
.iw-root .iw-bough>.iw-hang{width:13.95%;transform-origin:58% 7%;}.iw-root .iw-bough>.iw-hang--1{left:4.65%;top:35.7%;}.iw-root .iw-bough>.iw-hang--2{left:83.7%;top:19%;transform-origin:42% 6%;}
/* x: from the middle, b: off the ground, w: its width */
.iw-in{left:calc(50% + var(--x) * var(--iw-u));bottom:calc(var(--b) * var(--iw-u));width:calc(var(--w) * var(--iw-u));}
.iw-sign{position:absolute;left:50%;top:calc(2 * var(--iw-sh));width:min(calc(84 * var(--iw-vw)),calc(39 * var(--iw-sh)));translate:-50% 0;aspect-ratio:760/900;transform-origin:50% 0;container-type:inline-size;}
.iw-sign>img{position:absolute;left:0;bottom:0;width:100%;height:111.12%;}
/* a bunch of leaves at two of its corners, stirring a little */
.iw-sign>.iw-spray{bottom:auto;width:44%;height:auto;translate:-50% -50%;}
.iw-sign>.iw-spray--1{left:4%;top:95%;}.iw-sign>.iw-spray--2{left:97%;top:27%;}
.iw-motion .iw-wind{animation:iw-wind ${WIND_S}s linear infinite;}
@keyframes iw-wind{${WIND}}
.iw-motion .iw-sign{animation:iw-hang 4.2s ease-in-out infinite alternate;}
@keyframes iw-hang{from{transform:rotate(-.9deg)}to{transform:rotate(.9deg)}}
.iw-sign__words{position:absolute;inset:25% 8% 8.5%;display:flex;flex-direction:column;align-items:center;text-align:center;color:#3b2a1a;}
/* the first line keeps to the top board; the rest is centred on the others */
.iw-sign__words>:first-child{margin-top:6.6cqw !important;}.iw-sign__words>:nth-child(2){margin-top:auto !important;}.iw-sign__words>:last-child{margin-bottom:auto !important;}
.iw-sign__words p{margin:0;}
.iw-sign__over{display:flex;align-items:center;gap:2.6cqw;font:800 5.8cqw/1.2 var(--iw-body);color:#7a3416;}
.iw-sign__over::before,.iw-sign__over::after{content:"";flex:none;width:5.4cqw;aspect-ratio:1;background:${PAW} 50%/contain no-repeat;rotate:-16deg;}.iw-sign__over::after{rotate:16deg;}
.iw-name{margin:0;font:400 calc(var(--iw-name) * 1cqw)/.92 var(--iw-display);letter-spacing:.01em;color:var(--iw-ink);text-wrap:balance;-webkit-text-stroke:2.5cqw #fff6da;paint-order:stroke fill;filter:drop-shadow(0 1cqw 0 #9a6632);}
/* the age, on a painted plank of its own */
.iw-sign__under{margin-top:1cqw !important;padding:2.5cqw 7cqw 3cqw;background:url(${P}plank.webp?v=4) 50%/100% 100% no-repeat;font:400 8.8cqw/1.05 var(--iw-display);letter-spacing:.015em;color:#fff6da;rotate:-1.2deg;}
.iw-sign__date{margin-top:1.6cqw !important;font:800 5.2cqw/1.25 var(--iw-body);}
.iw-sign__place{font:600 4.7cqw/1.25 var(--iw-body);}
.iw-hero__foot{position:absolute;z-index:2;left:0;right:0;bottom:calc(13 * var(--iw-u));display:flex;flex-direction:column;align-items:center;gap:calc(2.4 * var(--iw-u));}
/* scroll down: on the leaves at the foot of the first screen, over the next scene's edge */
.iw-cue{position:relative;z-index:5;height:0;transition:opacity .35s ease,transform .35s ease,visibility 0s;}
.iw-cue>button{position:absolute;left:50%;bottom:max(5px,calc(1.7 * var(--iw-u)));translate:-50% 0;display:flex;align-items:center;gap:8px;padding:6px 15px;border:0;border-radius:999px;background:rgba(24,62,40,.9);color:#fff6da;font:700 14.5px/20px var(--iw-body);white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;}
.iw-cue>button::before{content:"";position:absolute;inset:-6px -10px;}
.iw-cue svg{width:13px;height:auto;}
.iw-motion .iw-cue svg{animation:iw-down 1.3s ease-in-out infinite;}
@keyframes iw-down{0%,100%{transform:translateY(-2px)}50%{transform:translateY(3px)}}
.iw-cue>button:focus-visible{outline:3px solid #fff6da;outline-offset:2px;}
.iw-cue--off{opacity:0;transform:translateY(10px);visibility:hidden;pointer-events:none;transition:opacity .3s ease,transform .3s ease,visibility 0s .3s;}
/* the lion's hop */
.iw-motion .iw-hop .iw-animal__in{transform-origin:50% 100%;animation:iw-hop 6.4s ease-in-out infinite;}
@keyframes iw-hop{0%,56%,100%{transform:none}60%{transform:scale(1.05,.92)}67%{transform:translateY(-15%) scale(.97,1.04)}74%{transform:scale(1.05,.92)}80%{transform:translateY(-9%) scale(.98,1.03) rotate(3deg)}87%{transform:scale(1.03,.96)}92%{transform:none}}
.iw-boards{display:flex;justify-content:center;gap:calc(2 * var(--iw-vw));}
.iw-board{display:grid;place-items:center;width:calc(41 * var(--iw-vw));height:calc(11.8 * var(--iw-u));padding-bottom:calc(.6 * var(--iw-u));background:url(${P}plank.webp?v=4) 50%/100% 100% no-repeat;color:#fff8e4;font:400 calc(5.1 * var(--iw-u))/1 var(--iw-display);letter-spacing:.02em;text-decoration:none;rotate:-1.4deg;transition:transform .2s ease;-webkit-tap-highlight-color:transparent;}
.iw-board--way{background-image:url(${P}plank-way.webp?v=4);rotate:1.2deg;}
@media (hover:hover){.iw-board:hover{transform:translateY(-2px);}}
.iw-until{padding:calc(1.6 * var(--iw-u)) calc(5 * var(--iw-vw)) calc(1.4 * var(--iw-u));border-radius:22px 18px 24px 17px/18px 23px 17px 22px;background:rgba(255,250,236,.93);text-align:center;}
.iw-until__line{margin:0;font:700 15px/1.25 var(--iw-body);color:var(--iw-lava-dp);}
.iw-count{display:flex;justify-content:center;gap:calc(1.6 * var(--iw-vw));}
.iw-count__cell{width:calc(17 * var(--iw-vw));display:flex;flex-direction:column;align-items:center;}
.iw-count__n{font:400 calc(8 * var(--iw-u))/1 var(--iw-display);font-variant-numeric:lining-nums tabular-nums;}
.iw-count__l{font:600 13px/1.15 var(--iw-body);color:var(--iw-soft);}
.iw-count__sep{display:none;}
.iw-count[aria-label^="It"] .iw-count__cell{width:auto;}

/* ---------- the two places: each scene stays still while its sheets go by */
.iw-zone{position:relative;}
.iw-bg{position:sticky;top:0;height:calc(100 * var(--iw-sh));margin-bottom:calc(-100 * var(--iw-sh));overflow:hidden;pointer-events:none;}

.iw-bg>img{position:absolute;left:-2%;top:-1%;width:104%;height:102%;object-fit:cover;object-position:50% 100%;}
.iw-band{position:absolute;z-index:3;left:-2%;top:0;width:104%;aspect-ratio:860/330;translate:0 -49%;pointer-events:none;}
.iw-band>img{position:absolute;left:0;top:0;width:100%;height:auto;}
.iw-root .iw-band>.iw-band__under{top:70%;transform-origin:50% 0;}
.iw-band>.iw-leaves{inset:0;}
.iw-root .iw-zone--savanna>.iw-band{translate:0 -51%;}
/* the plains' animals, on a layer that lies over the picture however the screen crops it */
.iw-plains{--pw:max(calc(104 * var(--iw-vw)),calc(102 * var(--iw-sh) * 860 / 1864));position:absolute;left:50%;bottom:-1%;width:var(--pw);aspect-ratio:860/1864;translate:-50% 0;--iw-u:calc(var(--pw) / 100);}
.iw-plains .iw-animal:not(.iw-animal--hippo,.iw-animal--meerkat)::before{content:"";position:absolute;left:6%;right:4%;bottom:-2.5%;height:7%;border-radius:50%;background:rgba(84,62,22,.34);}
.iw-plains__near{position:absolute;inset:0;width:100%;height:100%;}
/* across the plains and round again: each leg a quarter of a stride after the last, two nods of the body to a stride */
.iw-roam{left:0;translate:calc(var(--at) * var(--iw-u)) 0;}
.iw-motion .iw-roam{animation:iw-roam var(--t) linear var(--gone) infinite;}
@keyframes iw-roam{from{translate:calc(var(--a) * var(--iw-u)) 0}to{translate:calc(var(--b) * var(--iw-u)) 0}}
.iw-motion .iw-roam .iw-animal__in{animation:iw-plod calc(var(--c) / 2) ease-in-out infinite;}
@keyframes iw-plod{0%,100%{transform:none}50%{transform:translateY(-1%)}}
.iw-motion .iw-roam [class*="iw-part--leg"]{animation:iw-leg var(--c) linear infinite;}
.iw-motion .iw-roam .iw-part--leg-nf{animation-delay:calc(var(--c) * -.25);}.iw-motion .iw-roam .iw-part--leg-fb{animation-delay:calc(var(--c) * -.5);}.iw-motion .iw-roam .iw-part--leg-ff{animation-delay:calc(var(--c) * -.75);}
@keyframes iw-leg{0%,100%{transform:rotate(calc(var(--d) * 15deg))}58%{transform:rotate(calc(var(--d) * -15deg))}79%{transform:translateY(-3.5%)}}
/* the river: ripples running down it, and the water breaking round whoever stands in it */
.iw-river,.iw-wading{position:absolute;inset:0;width:100%;height:100%;}
.iw-river__ripple{opacity:0;}
.iw-motion .iw-river__ripple{animation:iw-river 13s linear infinite;}
@keyframes iw-river{${RIVER}}
.iw-wake{position:absolute;overflow:visible;}
.iw-wake--still{left:calc(var(--at) * 1%);}
.iw-wake g{transform-box:fill-box;transform-origin:50% 50%;}
.iw-motion .iw-wake g{animation:iw-wade 1.5s ease-in-out infinite alternate;}
.iw-motion .iw-wading .iw-animal--hippo .iw-animal__in{animation:iw-wallow 5.2s ease-in-out infinite alternate;}
@keyframes iw-wallow{0%,15%{transform:none}85%,100%{transform:translateY(9%)}}
/* the near ground: plants bending one after another as the wind crosses, and butterflies */
.iw-veld{position:absolute;inset:0;}
.iw-veld__plant{position:absolute;height:auto;transform-origin:50% 97%;}
.iw-motion .iw-veld__plant{animation:iw-veld 4.6s ease-in-out infinite;}
@keyframes iw-veld{0%,100%{transform:rotate(calc(var(--f) * -2deg))}38%{transform:rotate(calc(var(--f) * 5deg)) skewX(calc(var(--f) * -2deg))}56%{transform:rotate(calc(var(--f) * 2.4deg))}72%{transform:rotate(calc(var(--f) * 4deg))}}
.iw-fly{position:absolute;width:4.6%;overflow:visible;}
.iw-motion .iw-fly{animation:iw-fly-about 12s ease-in-out infinite;}
@keyframes iw-fly-about{0%,100%{transform:none}14%{transform:translate(170%,-120%) rotate(22deg)}30%{transform:translate(330%,-20%) rotate(50deg)}46%{transform:translate(210%,90%) rotate(-30deg)}62%{transform:translate(-60%,40%) rotate(-50deg)}80%{transform:translate(-210%,-110%) rotate(12deg)}}
.iw-motion .iw-fly__wing{animation:iw-flap .24s ease-in-out infinite alternate;}
@keyframes iw-flap{from{transform:scaleX(1)}to{transform:scaleX(.28)}}
/* the meerkats: down behind the rock, up for a look round, down again */
.iw-plains .iw-animal--meerkat{clip-path:inset(-10% -20% 0 -20%);}
.iw-motion .iw-plains .iw-animal--meerkat .iw-animal__in{animation:iw-peep 9s cubic-bezier(.3,0,.3,1) var(--beat) infinite;}
.iw-motion .iw-plains .iw-animal--meerkat .iw-part--head{animation:iw-look 9s ease-in-out var(--beat) infinite;}
@keyframes iw-peep{0%,8%{transform:translateY(102%)}13%{transform:translateY(34%)}22%{transform:translateY(34%)}27%{transform:translateY(-3%)}30%,84%{transform:none}90%,100%{transform:translateY(102%)}}
@keyframes iw-look{0%,34%{transform:none}38%,48%{transform:translateX(-5%) rotate(-7deg)}54%,66%{transform:translateX(5%) rotate(7deg)}72%,100%{transform:none}}
@keyframes iw-wade{from{transform:scaleX(.95)}to{transform:scaleX(1.04)}}
.iw-stack{position:relative;z-index:1;padding-top:calc(8 * var(--iw-vw));}
/* the toucan flies in front of the garland's leaves */
.iw-zone--jungle>.iw-stack{z-index:4;}
.iw-zone:not(.iw-zone--last)>.iw-stack{padding-bottom:calc(46 * var(--iw-vw));}
.iw-sec{position:relative;padding:0 calc(5 * var(--iw-vw));}
.iw-gap{position:relative;height:calc(34 * var(--iw-vw));margin:0 calc(-5 * var(--iw-vw));}
.iw-sec--letter .iw-gap{height:calc(48 * var(--iw-vw));}
.iw-mirror{position:absolute;inset:0;scale:-1 1;}
.iw-sec--portrait .iw-gap{height:calc(45 * var(--iw-vw));margin-top:calc(13 * var(--iw-vw));}
.iw-gap__bough{position:absolute;left:-2%;top:calc(-26.14 * var(--iw-vw));width:104%;height:auto;}
.iw-sec--dress .iw-gap{height:calc(35 * var(--iw-vw));}
.iw-sec--schedule .iw-gap{height:calc(50 * var(--iw-vw));}
.iw-sec--registry .iw-gap{height:calc(46 * var(--iw-vw));}
.iw-sec--faqs .iw-gap{height:calc(62 * var(--iw-vw));}
/* the sun shows over the reply */
.iw-sec--rsvp .iw-gap{height:calc(66 * var(--iw-vw));}
.iw-sheet{position:relative;padding:calc(8.5 * var(--iw-vw)) calc(6 * var(--iw-vw)) calc(9.5 * var(--iw-vw));text-align:center;background:var(--iw-cream);border-radius:26px 20px 28px 18px/20px 27px 19px 26px;box-shadow:0 7px 0 rgba(30,50,25,.24);}

/* the plain colour behind each frame hides the hairlines where its nine pieces meet. */
/* each section is something from the trip. Frames are pictures cut in nine, so they fit any length of words;
   what lies on them (.iw-deco) sits under the words */
.iw-sheet{isolation:isolate;}
.iw-deco{position:absolute;z-index:-1;background:50%/contain no-repeat;pointer-events:none;}
.iw-sec:is(.iw-sec--letter,.iw-sec--portrait,.iw-sec--dress,.iw-sec--schedule,.iw-sec--faqs) .iw-sheet{box-shadow:none;border-radius:0;border-style:solid;border-width:0;}

/* the birthday star: the explorer's journal, as a photo album */
.iw-sec--portrait .iw-sheet{margin:0 calc(-1.5 * var(--iw-vw));padding:calc(12 * var(--iw-vw)) calc(11 * var(--iw-vw)) calc(13 * var(--iw-vw)) calc(17 * var(--iw-vw));background:linear-gradient(#fbf3de,#fbf3de) 50%/calc(100% - 20 * var(--iw-vw)) calc(100% - 20 * var(--iw-vw)) no-repeat;border-image:url(${pic("card-journal")}) 130 fill/calc(15 * var(--iw-vw)) stretch;}
.iw-deco--rings{left:calc(-1.2 * var(--iw-vw));top:calc(10 * var(--iw-vw));bottom:calc(14 * var(--iw-vw));width:calc(14 * var(--iw-vw));background:url(${pic("card-ring")}) 0 0/100% calc(12.8 * var(--iw-vw)) round;}
.iw-deco--compass{right:calc(5 * var(--iw-vw));bottom:calc(9 * var(--iw-vw));width:calc(21 * var(--iw-vw));height:calc(21 * var(--iw-vw));background-image:url(${pic("card-compass")});}

/* the note: a page pinned to the camp's notice board */
.iw-sec--letter .iw-sheet{margin:0 calc(-2.5 * var(--iw-vw));padding:calc(15 * var(--iw-vw)) calc(12 * var(--iw-vw)) calc(18 * var(--iw-vw));background:linear-gradient(#d9ab6a,#d9ab6a) 50%/calc(100% - 8 * var(--iw-vw)) calc(100% - 8 * var(--iw-vw)) no-repeat;border-image:url(${pic("card-boards")}) 60 fill/calc(7 * var(--iw-vw)) stretch;}
.iw-deco--page{inset:calc(4.5 * var(--iw-vw)) calc(4 * var(--iw-vw)) calc(5.5 * var(--iw-vw));border:0 solid transparent;background:linear-gradient(#f6f0e2,#f6f0e2) 50%/calc(100% - 8 * var(--iw-vw)) calc(100% - 8 * var(--iw-vw)) no-repeat;border-image:url(${pic("card-page")}) 80 fill/calc(9 * var(--iw-vw)) stretch;}
.iw-deco--pin,.iw-deco--pin2{top:calc(8 * var(--iw-vw));left:calc(8.5 * var(--iw-vw));width:14px;height:14px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#f2795a 0 22%,#c93f24 40%,#8f2812);box-shadow:-1px 4px 3px rgba(60,30,10,.4);}
.iw-deco--pin2{left:auto;right:calc(8.5 * var(--iw-vw));}
.iw-deco--spray,.iw-deco--spray2{left:calc(-7 * var(--iw-vw));bottom:calc(-10 * var(--iw-vw));width:calc(30 * var(--iw-vw));height:calc(30 * var(--iw-vw));background-image:url(${pic("spray-1")});}
.iw-deco--spray2{left:auto;bottom:auto;right:calc(-8 * var(--iw-vw));top:calc(-11 * var(--iw-vw));background-image:url(${pic("spray-2")});}

/* what to wear: packed in the safari bag */
.iw-sec--dress .iw-sheet{margin:0 calc(-2 * var(--iw-vw));padding:calc(23 * var(--iw-vw)) calc(13 * var(--iw-vw)) calc(19 * var(--iw-vw));background:linear-gradient(#fbf3de,#fbf3de) 50%/calc(100% - 22 * var(--iw-vw)) calc(100% - 22 * var(--iw-vw)) no-repeat;border-image:url(${pic("card-bag")}) 130 fill/calc(15 * var(--iw-vw)) stretch;}
.iw-deco--strap,.iw-deco--strap2{top:calc(-1.5 * var(--iw-vw));left:calc(15 * var(--iw-vw));width:calc(10 * var(--iw-vw));height:calc(25.4 * var(--iw-vw));background-image:url(${pic("card-strap")});}
.iw-deco--handle{left:50%;top:calc(-9.6 * var(--iw-vw));width:calc(36 * var(--iw-vw));height:calc(12.3 * var(--iw-vw));margin-left:calc(-18 * var(--iw-vw));background-image:url(${pic("card-handle")});}
.iw-deco--strap2{left:auto;right:calc(15 * var(--iw-vw));}

/* the program: the treasure map */
.iw-sec--schedule .iw-sheet{margin:0 calc(-3 * var(--iw-vw));padding:calc(14 * var(--iw-vw)) calc(11.5 * var(--iw-vw)) calc(36 * var(--iw-vw));background:linear-gradient(#e3c896,#e3c896) 50%/calc(100% - 14 * var(--iw-vw)) calc(100% - 14 * var(--iw-vw)) no-repeat;border-image:url(${pic("card-map")}) 130 fill/calc(15.4 * var(--iw-vw)) stretch;}
.iw-sec--schedule :is(.iw-h2,.iw-prog b){color:#5a2f14;}.iw-sec--schedule .iw-prog__note{color:#5d4220;}
.iw-sec--schedule :is(.iw-kicker,.iw-prog__time){color:#9a2f14;}
.iw-sec--schedule .iw-deco--compass{right:auto;bottom:auto;left:calc(2 * var(--iw-vw));top:calc(-7 * var(--iw-vw));width:calc(23 * var(--iw-vw));height:calc(23 * var(--iw-vw));}
.iw-deco--trail{left:calc(9 * var(--iw-vw));right:calc(9 * var(--iw-vw));bottom:calc(8 * var(--iw-vw));height:calc(26 * var(--iw-vw));background-image:url(${pic("card-trail")});}

/* gifts: a postcard, stamped and posted */
.iw-sec--registry .iw-sheet{padding:calc(8 * var(--iw-vw)) calc(7 * var(--iw-vw)) calc(10 * var(--iw-vw));border:calc(2.8 * var(--iw-vw)) solid transparent;border-radius:12px;background:linear-gradient(#fffaec,#fffaec) padding-box,repeating-linear-gradient(-45deg,#c04a24 0 calc(4 * var(--iw-vw)),#fffaec calc(4 * var(--iw-vw)) calc(6.5 * var(--iw-vw)),#3f7a4c calc(6.5 * var(--iw-vw)) calc(10.5 * var(--iw-vw)),#fffaec calc(10.5 * var(--iw-vw)) calc(13 * var(--iw-vw))) border-box;}
.iw-sec--registry .iw-head{display:flex;flex-direction:column;justify-content:center;min-height:calc(33 * var(--iw-vw));margin-bottom:calc(5 * var(--iw-vw));padding-right:calc(30 * var(--iw-vw));padding-bottom:calc(3 * var(--iw-vw));text-align:left;border-bottom:2px dashed #d9c79c;}
.iw-deco--stamp{right:calc(4 * var(--iw-vw));top:calc(4 * var(--iw-vw));width:calc(24 * var(--iw-vw));height:calc(28 * var(--iw-vw));background:url(${pic("lion-face")}) 50% 56%/58% no-repeat,url(${pic("card-stamp")}) 50%/contain no-repeat;rotate:4deg;}
.iw-deco--mark{right:calc(13 * var(--iw-vw));top:calc(20 * var(--iw-vw));width:calc(33 * var(--iw-vw));height:calc(17 * var(--iw-vw));background-image:url(${pic("card-mark")});rotate:-8deg;}

/* good to know: a cloth in a bamboo frame, under the camp's lights */
.iw-sec--faqs .iw-sheet{margin:0 calc(-2 * var(--iw-vw));padding:calc(26 * var(--iw-vw)) calc(12 * var(--iw-vw)) calc(18 * var(--iw-vw));background:linear-gradient(#f5ecd8,#f5ecd8) 50%/calc(100% - 14 * var(--iw-vw)) calc(100% - 14 * var(--iw-vw)) no-repeat;border-image:url(${pic("card-bamboo")}) 100 fill/calc(12 * var(--iw-vw)) stretch;}
.iw-deco--lights,.iw-deco--glow{left:calc(8 * var(--iw-vw));right:calc(8 * var(--iw-vw));top:calc(7 * var(--iw-vw));height:calc(17.5 * var(--iw-vw));background-image:url(${pic("card-lights")});background-size:100% auto;background-position:50% 0;}
.iw-deco--glow{background-image:url(${pic("card-glow")});}
.iw-motion .iw-deco--glow{animation:iw-glow 2.4s ease-in-out infinite alternate;}
@keyframes iw-glow{from{opacity:.5}to{opacity:1}}
.iw-deco--cane,.iw-deco--cane2{left:calc(-2 * var(--iw-vw));top:calc(-2.5 * var(--iw-vw));width:calc(31 * var(--iw-vw));height:calc(25.8 * var(--iw-vw));background-image:url(${pic("card-bamboo-leaves")});}
.iw-deco--cane2{left:auto;top:auto;right:calc(-2 * var(--iw-vw));bottom:calc(-2.5 * var(--iw-vw));rotate:180deg;}

/* the reply: a canvas safari tent. The question is on a sign hung on its front, the answers are wooden arrows (form.ts) */
.iw-sec--rsvp .iw-sheet{margin:0 calc(-3 * var(--iw-vw));padding:calc(24 * var(--iw-vw)) 0 calc(28 * var(--iw-vw));background:none;box-shadow:none;border-radius:0;}
.iw-pass{position:relative;width:calc(66 * var(--iw-vw));margin:0 auto;padding:calc(4.4 * var(--iw-vw)) calc(4 * var(--iw-vw)) calc(5.6 * var(--iw-vw));background:url(${pic("tent-sign")}) 50%/100% 100% no-repeat;}
.iw-pass::before,.iw-pass::after{content:"";position:absolute;left:24%;bottom:95%;width:3px;height:calc(9 * var(--iw-vw));background:repeating-linear-gradient(#e2c088 0 4px,#8a6535 4px 6px);rotate:24deg;transform-origin:50% 100%;}
.iw-pass::after{left:auto;right:24%;rotate:-24deg;}
.iw-motion .iw-pass{transform-origin:50% calc(-9 * var(--iw-vw));animation:iw-sign 5s ease-in-out infinite alternate;}
@keyframes iw-sign{from{transform:rotate(-.8deg)}to{transform:rotate(.8deg)}}
.iw-pass .iw-head{margin:0;}.iw-pass .iw-kicker{color:#6f2f10;}.iw-pass .iw-h2{color:#3c1d0b;}
.iw-stub{padding:calc(20 * var(--iw-vw)) calc(11.3 * var(--iw-vw)) 0;}
.iw-deco--inside{top:calc(60 * var(--iw-vw));bottom:calc(12 * var(--iw-vw));left:calc(5 * var(--iw-vw));right:calc(5 * var(--iw-vw));background:linear-gradient(rgba(110,76,30,.34),rgba(110,76,30,0) calc(13 * var(--iw-vw))),#fff8e4;}
.iw-deco--flap,.iw-deco--flap2{top:calc(58 * var(--iw-vw));bottom:calc(10.5 * var(--iw-vw));left:calc(2.500 * var(--iw-vw));width:calc(16 * var(--iw-vw));background:url(${pic("tent-flap")}) 0 0/100% calc(52 * var(--iw-vw)) no-repeat,url(${pic("tent-pole")}) 0 calc(51 * var(--iw-vw))/100% calc(30 * var(--iw-vw)) repeat-y;clip-path:inset(0);}
.iw-deco--flap2{left:auto;right:calc(2.500 * var(--iw-vw));scale:-1 1;}
.iw-deco--tent{left:0;right:0;top:0;height:calc(69 * var(--iw-vw));background-image:url(${pic("tent-roof")});background-size:100% 100%;}
.iw-deco--foot{left:0;right:0;bottom:calc(-9 * var(--iw-vw));height:calc(33 * var(--iw-vw));background-image:url(${pic("tent-foot")});background-size:100% 100%;}
.iw-deco--foot::before{content:"";position:absolute;left:70.9%;top:0;width:17%;height:50%;border-radius:50%;background:radial-gradient(rgba(255,205,92,.75),rgba(255,205,92,0) 68%);}
.iw-motion .iw-deco--foot::before{animation:iw-glow 1.7s ease-in-out infinite alternate;}
.iw-letter{display:grid;gap:13px;}
.iw-signed{margin:18px 0 0;font:400 23px/1.12 var(--iw-display);color:var(--iw-lava);}
.iw-signed span{display:block;}
.iw-signed span:only-child,.iw-signed span+span{color:var(--iw-ink);}

/* the star: a round photo in a wreath */
.iw-star{position:relative;width:calc(64 * var(--iw-vw));aspect-ratio:1;margin:calc(-2 * var(--iw-vw)) auto 0;}
.iw-star>button,.iw-star__pic{position:absolute;inset:17.5%;display:block;padding:0;border:0;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 35%,#eef5d3,#a9cc7e);cursor:pointer;}
.iw-star__pic{cursor:default;}
.iw-star :is(button,.iw-star__pic)>img{width:100%;height:100%;object-fit:cover;}
.iw-star .iw-star__art{object-fit:contain;padding:13%;}
.iw-star__wreath{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;}
.iw-star__hint{position:absolute;left:50%;bottom:21%;translate:-50% 0;display:flex;align-items:center;gap:6px;padding:5px 12px;border-radius:99px;background:rgba(255,250,236,.95);font:600 13px/1.3 var(--iw-body);white-space:nowrap;}
.iw-star__hint[data-add-photo]{cursor:pointer;}
.iw-star__name{margin:0;font:400 clamp(30px,calc(9.6 * var(--iw-vw)),41px)/1 var(--iw-display);color:var(--iw-lava);}
.iw-grow{margin-top:calc(8 * var(--iw-vw));}
.iw-grow__line{margin:0 0 calc(3 * var(--iw-vw));font:400 clamp(23px,calc(7 * var(--iw-vw)),30px)/1.1 var(--iw-display);}
/* prints pegged along vines, three to a row */
.iw-prints{display:grid;grid-template-columns:repeat(6,1fr);gap:calc(4.5 * var(--iw-vw)) calc(2.4 * var(--iw-vw));margin:0 calc(-1 * var(--iw-vw)) calc(6 * var(--iw-vw));}
.iw-prints figure{position:relative;grid-column:span 2;margin:0;padding-top:calc(4.6 * var(--iw-vw));}
.iw-prints figure:nth-child(3n+1)::before{content:"";position:absolute;left:calc(-1 * var(--iw-vw));top:0;width:calc(67 * var(--iw-vw));height:calc(11 * var(--iw-vw));background:${VINE} 0 0/100% 100% no-repeat;pointer-events:none;}
/* a last row of one or two hangs in the middle; its vine still runs right across */
.iw-prints figure:nth-child(3n+1):last-child{grid-column:3/span 2;}.iw-prints figure:nth-child(3n+1):nth-last-child(2){grid-column:2/span 2;}
.iw-prints figure:nth-child(3n+1):last-child::before{left:calc(-100% - 3.4 * var(--iw-vw));}.iw-prints figure:nth-child(3n+1):nth-last-child(2)::before{left:calc(-50% - 2.2 * var(--iw-vw));}
.iw-prints button{display:block;width:100%;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;}
.iw-print{position:relative;display:block;padding:calc(1.5 * var(--iw-vw)) calc(1.5 * var(--iw-vw)) calc(4 * var(--iw-vw));background:#fff;box-shadow:0 2px 7px rgba(35,64,44,.3);rotate:-2.4deg;transform-origin:50% 0;}
.iw-prints figure:nth-child(3n+2) .iw-print{rotate:1.8deg;}.iw-prints figure:nth-child(3n) .iw-print{rotate:-1deg;}.iw-prints figure:nth-child(4n) .iw-print{rotate:3deg;}
/* the peg */
.iw-print::before{content:"";position:absolute;z-index:1;left:50%;top:calc(-2.6 * var(--iw-vw));width:calc(2.3 * var(--iw-vw));height:calc(5.6 * var(--iw-vw));margin-left:calc(-1.15 * var(--iw-vw));border-radius:3px;background:linear-gradient(90deg,#e2b577 48%,#b07a42 48% 56%,#d5a263 56%);}
.iw-print>img,.iw-print>span{display:block;width:100%;aspect-ratio:1;object-fit:cover;background:#dcebb9;}
.iw-print>.iw-print__art{object-fit:contain;padding:9%;}
.iw-prints figure:nth-child(3n+2) .iw-print>.iw-print__art{background:#f8e0a4;}.iw-prints figure:nth-child(3n) .iw-print>.iw-print__art{background:#c4e3dc;}
.iw-print>span{display:grid;place-items:center;font:700 14px/1 var(--iw-body);}
.iw-prints__add{cursor:pointer;}
.iw-prints figcaption{margin:7px -5px 0;font:700 14px/1.15 var(--iw-body);min-height:1.15em;}

/* what to wear */
.iw-kit{display:flex;justify-content:center;align-items:center;gap:calc(2 * var(--iw-vw));margin:0 0 calc(4 * var(--iw-vw));}
.iw-kit img{width:calc(17.5 * var(--iw-vw));height:auto;rotate:-6deg;}
.iw-kit img:nth-child(2){width:calc(25 * var(--iw-vw));rotate:0deg;}.iw-kit img:nth-child(3){width:calc(20 * var(--iw-vw));rotate:6deg;}
.iw-tints{display:flex;justify-content:center;margin:calc(4 * var(--iw-vw)) 0 calc(1 * var(--iw-vw));}
.iw-tint{position:relative;display:block;width:calc(15 * var(--iw-vw));aspect-ratio:1;margin:0 calc(-.7 * var(--iw-vw));background:var(--c);-webkit-mask:url(${P}tint.webp?v=4) 50%/contain no-repeat;mask:url(${P}tint.webp?v=4) 50%/contain no-repeat;filter:none;}
.iw-tint::after{content:"";position:absolute;inset:0;background:url(${P}tint.webp?v=4) 50%/contain no-repeat;mix-blend-mode:multiply;}
.iw-tints+.iw-kicker{margin-top:calc(4 * var(--iw-vw));}
.iw-tint:nth-child(odd){rotate:-12deg;}.iw-tint:nth-child(even){rotate:10deg;margin-top:calc(2 * var(--iw-vw));}

/* the program: a trail from one animal to the next */
.iw-prog{list-style:none;margin:0;padding:0;text-align:left;}
.iw-prog li{position:relative;display:grid;grid-template-columns:calc(19 * var(--iw-vw)) 1fr;gap:calc(4 * var(--iw-vw));align-items:center;padding:calc(2.4 * var(--iw-vw)) 0;}
.iw-prog li:not(:last-child)::before{content:"";position:absolute;left:calc(9.5 * var(--iw-vw) - 2px);top:50%;height:100%;border-left:4px dashed #b8442a;}
.iw-prog__who{position:relative;width:calc(19 * var(--iw-vw));height:calc(19 * var(--iw-vw));padding:calc(2 * var(--iw-vw));object-fit:contain;border-radius:50%;background:#dcebb9;}
.iw-prog li:nth-child(3n+2) .iw-prog__who{background:#f8e0a4;}.iw-prog li:nth-child(3n) .iw-prog__who{background:#c4e3dc;}
.iw-prog__time{display:block;font:700 15px/1.25 var(--iw-body);color:var(--iw-lava);}
.iw-prog b{display:block;font:400 21px/1.08 var(--iw-display);letter-spacing:.01em;}
.iw-prog__note{margin:3px 0 0;font-size:15px;line-height:1.14;color:var(--iw-soft);}

/* gifts */
/* PRESENTS: one round is 9s. The small box shakes, its lid flies up on a meerkat's head; the others rock and hop in between */
.iw-gifts{--g:calc(70 * var(--iw-vw) / 100);position:relative;width:calc(100 * var(--g));aspect-ratio:800/540;margin:calc(-3 * var(--iw-vw)) auto calc(4 * var(--iw-vw));}
.iw-gifts>img{position:absolute;inset:0;width:100%;height:100%;}
.iw-gifts__ground{position:absolute;left:9%;right:9%;bottom:4.5%;height:7%;border-radius:50%;background:rgba(84,62,22,.2);}
.iw-gifts__leaves{transform-origin:19% 93%;}.iw-gifts__leaves--r{scale:-1 1;translate:62% 0;}
.iw-gifts__red{transform-origin:29% 92%;}.iw-gifts__green{transform-origin:71% 92%;}.iw-gifts__gold,.iw-gifts__lid{transform-origin:50% 92%;}
.iw-gifts__in{position:absolute;left:0;right:0;top:0;height:68%;overflow:hidden;}
.iw-gifts .iw-gifts__in .iw-animal{position:absolute;left:40.5%;top:100%;bottom:auto;width:19%;}
.iw-gifts__bit{position:absolute;left:50%;top:60%;width:calc(1.9 * var(--g));height:calc(1.1 * var(--g));border-radius:1px;opacity:0;}
.iw-motion .iw-gifts__leaves{animation:iw-gift-sway 3.4s ease-in-out infinite alternate;}
.iw-motion .iw-gifts__red{animation:iw-gift-rock 9s ease-in-out infinite;}
.iw-motion .iw-gifts__green{animation:iw-gift-hop 9s ease-in-out infinite;}
.iw-motion .iw-gifts__gold{animation:iw-gift-shake 9s ease-in-out infinite;}
.iw-motion .iw-gifts__lid{animation:iw-gift-lid 9s ease-in-out infinite;}
.iw-motion .iw-gifts__in .iw-animal{animation:iw-gift-peek 9s ease-in-out infinite;}
.iw-motion .iw-gifts__bit{animation:iw-gift-bit 9s linear infinite;}
@keyframes iw-gift-sway{from{transform:rotate(-2deg)}to{transform:rotate(3deg)}}
@keyframes iw-gift-rock{0%,32%,46%,100%{transform:none}35%{transform:rotate(-4deg)}38%{transform:rotate(3.4deg)}41%{transform:rotate(-2.4deg)}44%{transform:rotate(1.2deg)}}
@keyframes iw-gift-hop{0%,50%,66%,100%{transform:none}52%{transform:scale(1.04,.95)}55%{transform:translateY(-6%) scale(.98,1.03)}58%{transform:scale(1.04,.96)}61%{transform:translateY(-2.5%)}64%{transform:scale(1.01,.99)}}
@keyframes iw-gift-shake{0%,4%,13%,24%,75%,82%,100%{transform:none}5.5%,8.500%,11.500%{transform:rotate(-2.6deg)}7%,10%{transform:rotate(2.6deg)}15%{transform:scale(1.05,.92)}18%{transform:scale(.97,1.05)}77%{transform:scale(1.05,.93)}}
@keyframes iw-gift-lid{0%,4%,13%,75.500%,82%,100%{transform:none}5.5%,8.500%,11.500%{transform:rotate(-2.6deg)}7%,10%{transform:rotate(2.6deg)}15%{transform:translateY(1.500%) scale(1.05,.96)}19%{transform:translateY(-35%) rotate(-5deg)}22%{transform:translateY(-28.500%) rotate(1deg)}25%,34%{transform:translateY(-29.500%) rotate(-1.200deg)}40%,48%{transform:translateY(-29.500%) rotate(1.400deg)}56%,68%{transform:translateY(-29.500%) rotate(-1.200deg)}77%{transform:translateY(1.500%) scale(1.05,.96)}}
@keyframes iw-gift-peek{0%,15%,75.500%,100%{transform:none}19%{transform:translateY(-62%)}22%{transform:translateY(-55%)}25%,68%{transform:translateY(-57%)}}
@keyframes iw-gift-bit{0%,15.500%{opacity:0;transform:none}16.500%{opacity:1}24%{opacity:1;transform:translate(calc(var(--x) * .8 * var(--g)),calc(var(--y) * -1 * var(--g))) rotate(var(--r))}38%{opacity:1}44%,100%{opacity:0;transform:translate(calc(var(--x) * 1.15 * var(--g)),calc(var(--y) * .3 * var(--g))) rotate(calc(var(--r) * 3))}}
.iw-cash{margin-top:22px;text-align:left;}
.iw-cash:focus{outline:none;}

/* good to know: the animals ask */
.iw-faqs{display:grid;gap:calc(5 * var(--iw-vw));text-align:left;}
.iw-faq{display:grid;grid-template-columns:calc(15 * var(--iw-vw)) 1fr;gap:calc(4 * var(--iw-vw));align-items:center;}
.iw-faq:nth-child(even){grid-template-columns:1fr calc(15 * var(--iw-vw));}
.iw-faq:nth-child(even) .iw-faq__who{order:2;}
.iw-faq__who{width:100%;aspect-ratio:1;object-fit:contain;padding:calc(1.6 * var(--iw-vw));border-radius:50%;background:#f8e0a4;}
.iw-faq:nth-child(even) .iw-faq__who{background:#c4e3dc;}
.iw-faq__says{position:relative;padding:13px 16px 14px;border-radius:20px;background:#e6f0cc;}
.iw-faq__says::before{content:"";position:absolute;top:50%;left:-9px;width:20px;height:20px;margin-top:-10px;border-radius:3px;background:inherit;rotate:45deg;}
.iw-faq:nth-child(even) .iw-faq__says::before{left:auto;right:-9px;}
.iw-faq b{display:block;margin-bottom:3px;font:400 19px/1.1 var(--iw-display);letter-spacing:.01em;}
.iw-faq .iw-p{position:relative;font-size:15.5px;line-height:1.16;}
${FORM_CSS}
.iw-reply .iw-reply__by{color:var(--iw-soft);}
.iw-reply__thanks{font-weight:400;}
.iw-n{font-weight:400;}

/* the burst for a yes: over everything, from the savanna's sun */
.iw-erupt{position:sticky;z-index:5;top:0;height:calc(100 * var(--iw-sh));margin-bottom:calc(-100 * var(--iw-sh));overflow:hidden;pointer-events:none;}
.iw-erupt__at{position:absolute;left:69%;bottom:max(65%,calc(141 * var(--iw-vw)));}
.iw-erupt i{position:absolute;width:calc(2.6 * var(--iw-vw));height:calc(3.6 * var(--iw-vw));opacity:0;animation:iw-throw 3.4s linear both;}
@keyframes iw-throw{0%{opacity:0;transform:none;animation-timing-function:cubic-bezier(.1,.7,.4,1)}4%{opacity:1}38%{transform:translate(calc(var(--x) * .7 * var(--iw-vw)),calc(var(--y) * -1 * var(--iw-vw))) rotate(var(--r));animation-timing-function:cubic-bezier(.5,0,.9,.6)}88%{opacity:1}100%{opacity:0;transform:translate(calc(var(--x) * var(--iw-vw)),calc(130 * var(--iw-vw))) rotate(calc(var(--r) * 3))}}

/* ---------- goodbye */
.iw-end{position:relative;height:calc(100 * var(--iw-sh));min-height:calc(170 * var(--iw-vw));margin-top:calc(30 * var(--iw-vw));text-align:center;color:#fffaec;}
.iw-end__scene{position:absolute;inset:0;overflow:hidden;background:#d9eedb;}
/* in the clearing at the middle of the wood, standing just over the giraffe's head */
.iw-end__words{position:absolute;z-index:2;left:0;right:0;bottom:calc(46px + 27 * var(--iw-u) + 57 * var(--iw-vw));padding:0 30px;}
.iw-end :is(.iw-end__line,.iw-end__sign){-webkit-text-stroke:7px #1b3626;paint-order:stroke fill;}
.iw-end__line{font-size:clamp(34px,calc(10.6 * var(--iw-vw)),46px);color:#ffe3a0;}
.iw-end .iw-p{color:var(--iw-ink);font-weight:600;margin:8px auto 0;max-width:300px;font-size:17px;text-wrap:balance;}
.iw-end__sign{margin:10px 0 0;font:400 22px/1.1 var(--iw-display);color:#ffe3a0;}
.iw-pack{position:absolute;left:0;right:0;bottom:46px;height:calc(112 * var(--iw-u));}
.iw-maker{position:absolute;z-index:3;left:50%;translate:-50% 0;bottom:12px;margin:0;padding:5px 14px;border-radius:999px;background:rgba(255,250,236,.95);white-space:nowrap;font-size:14px;font-weight:600;color:var(--iw-ink);}

/* ---------- the opening: a wood behind a curtain of leaves; everything grows from the end of the path (54.6% 61%) */
.iw-cover{position:fixed;inset:0 max(0px,calc(50% - var(--iw-w) / 2));z-index:60;overflow:hidden;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent;}
.iw-outside{position:absolute;inset:0;overflow:hidden;background:#d9eedb;}
/* the closing leaves, each held at its stalk past the edge (--iw-c: a hundredth of the width, or more where the screen is tall) */
.iw-shut{--iw-c:max(var(--iw-vw),.46 * var(--iw-sh));position:absolute;inset:0;z-index:5;overflow:hidden;pointer-events:none;}
.iw-root .iw-shut img{position:absolute;width:auto;max-width:none;--off:calc(-50% + var(--s) * 135 * var(--iw-c)) calc(-100% + 14 * var(--iw-c));translate:var(--off);transform-origin:50% 100%;}
.iw-wood{position:absolute;left:-2%;top:-1%;width:104%;height:102%;object-fit:cover;object-position:50% 100%;transform-origin:54.6% 61%;}
.iw-near{position:absolute;inset:0;transform-origin:54.6% 61%;}

.iw-leaves{position:absolute;height:auto;}
.iw-near--far .iw-animal{left:calc(50% + var(--x) * var(--iw-u));bottom:calc(var(--b) * var(--iw-u));width:calc(var(--w) * var(--iw-u));}
.iw-near--far .iw-animal::before{content:"";position:absolute;left:4%;right:2%;bottom:-3%;height:9%;border-radius:50%;background:rgba(24,58,34,.36);}
/* the zebra and the hippo walk past each other, stop, turn round, and walk back to where they began */
${STROLL}
${PACK}
${FLIGHT}
${CLIMB_CSS}
.iw-root .iw-leaves--l{left:calc(-46 * var(--iw-vw));bottom:-3%;width:calc(82 * var(--iw-vw));transform-origin:0 70%;}
.iw-root .iw-leaves--r{right:calc(-46 * var(--iw-vw));bottom:-3%;width:calc(82 * var(--iw-vw));transform-origin:100% 70%;}
.iw-root .iw-leaves--top{left:-4%;top:calc(-24 * var(--iw-vw));width:108%;transform-origin:50% 0;}
.iw-root .iw-leaves--near{left:-4%;bottom:calc(-22 * var(--iw-vw));width:108%;transform-origin:50% 100%;}
/* sun through the crowns, and specks in it */
.iw-rays{position:absolute;inset:0;pointer-events:none;mix-blend-mode:soft-light;}
.iw-rays i{position:absolute;left:52%;top:-12%;width:26%;height:92%;transform-origin:50% 0;background:linear-gradient(rgba(255,252,214,.95),rgba(255,252,214,0) 92%);clip-path:polygon(38% 0,62% 0,100% 100%,0 100%);rotate:16deg;}
.iw-rays i:nth-child(2){rotate:-7deg;width:18%;}.iw-rays i:nth-child(3){rotate:36deg;width:22%;}
.iw-motion .iw-rays i{animation:iw-ray 5.4s ease-in-out infinite alternate;}.iw-motion .iw-rays i:nth-child(2){animation-delay:-2.4s;}.iw-motion .iw-rays i:nth-child(3){animation-delay:-4s;}
@keyframes iw-ray{from{opacity:.45}to{opacity:1}}
.iw-motes{position:absolute;inset:0;pointer-events:none;}
.iw-motes i{position:absolute;border-radius:50%;background:#fffbd6;box-shadow:0 0 9px 3px rgba(255,244,170,.75);opacity:0;}
.iw-motion .iw-motes i{animation:iw-mote 6.5s ease-in-out infinite;}
@keyframes iw-mote{0%,100%{opacity:0;transform:none}30%{opacity:.95}70%{opacity:.7}90%{opacity:0;transform:translate(14px,-46px)}}
/* the monkey's vine: both swing from the top */
.iw-liana{position:absolute;right:calc(2 * var(--iw-vw));top:calc(-4 * var(--iw-sh));width:calc(23 * var(--iw-u));height:calc(52 * var(--iw-u));transform-origin:53% 0;}
.iw-liana>img{position:absolute;left:39%;top:0;width:calc(7 * var(--iw-u));height:auto;}
.iw-liana>.iw-animal{left:0;top:calc(17 * var(--iw-u));width:100%;}
.iw-motion .iw-liana{animation-duration:2.9s;}
.iw-leaves{position:absolute;pointer-events:none;}
.iw-root .iw-leaves>img,.iw-desk .iw-leaves>img{position:absolute;height:auto;max-width:none;}
.iw-title{position:absolute;z-index:2;left:0;right:0;top:calc(17.5 * var(--iw-sh));text-align:center;}
/* a little shade behind the words, so they lift off the wood */
.iw-title::before{content:"";position:absolute;left:4%;right:4%;top:-12%;bottom:-14%;background:radial-gradient(closest-side,rgba(16,46,34,.5),rgba(16,46,34,0));}
.iw-title p{position:relative;margin:0;}
.iw-title__over{font:400 min(calc(7.4 * var(--iw-vw)),calc(3.6 * var(--iw-sh)))/1.2 var(--iw-display);letter-spacing:.03em;color:#fffaec;-webkit-text-stroke:7px #1b3626;paint-order:stroke fill;rotate:-2deg;}
.iw-title__big{display:flex;flex-direction:column;align-items:center;margin-top:calc(1.5 * var(--iw-sh)) !important;font:400 min(calc(var(--n) * var(--iw-vw)),calc(var(--n) * .455 * var(--iw-sh)))/.9 var(--iw-display);}
.iw-title__big span{position:relative;display:block;padding:0 .08em;rotate:-3deg;}
/* the outline: dark, with a cream ring round it, standing on its own shadow */
.iw-title__big span::before{content:attr(data-line);position:absolute;inset:0;padding:inherit;white-space:nowrap;color:#1b3626;-webkit-text-stroke:calc(3.2 * var(--iw-vw)) #1b3626;text-shadow:calc(1.35 * var(--iw-vw)) calc(0.00 * var(--iw-vw)) 0 #fff3cf,calc(1.25 * var(--iw-vw)) calc(0.52 * var(--iw-vw)) 0 #fff3cf,calc(0.95 * var(--iw-vw)) calc(0.95 * var(--iw-vw)) 0 #fff3cf,calc(0.52 * var(--iw-vw)) calc(1.25 * var(--iw-vw)) 0 #fff3cf,calc(0.00 * var(--iw-vw)) calc(1.35 * var(--iw-vw)) 0 #fff3cf,calc(-0.52 * var(--iw-vw)) calc(1.25 * var(--iw-vw)) 0 #fff3cf,calc(-0.95 * var(--iw-vw)) calc(0.95 * var(--iw-vw)) 0 #fff3cf,calc(-1.25 * var(--iw-vw)) calc(0.52 * var(--iw-vw)) 0 #fff3cf,calc(-1.35 * var(--iw-vw)) calc(0.00 * var(--iw-vw)) 0 #fff3cf,calc(-1.25 * var(--iw-vw)) calc(-0.52 * var(--iw-vw)) 0 #fff3cf,calc(-0.95 * var(--iw-vw)) calc(-0.95 * var(--iw-vw)) 0 #fff3cf,calc(-0.52 * var(--iw-vw)) calc(-1.25 * var(--iw-vw)) 0 #fff3cf,calc(-0.00 * var(--iw-vw)) calc(-1.35 * var(--iw-vw)) 0 #fff3cf,calc(0.52 * var(--iw-vw)) calc(-1.25 * var(--iw-vw)) 0 #fff3cf,calc(0.95 * var(--iw-vw)) calc(-0.95 * var(--iw-vw)) 0 #fff3cf,calc(1.25 * var(--iw-vw)) calc(-0.52 * var(--iw-vw)) 0 #fff3cf;filter:drop-shadow(0 calc(1.3 * var(--iw-vw)) 0 #14281b) drop-shadow(0 calc(1.6 * var(--iw-vw)) calc(1.6 * var(--iw-vw)) rgba(8,30,20,.4));}
/* the first line has a giraffe's coat, the second a sunset's */
.iw-title__big b{position:relative;z-index:1;font-weight:400;color:transparent;background:${SPOTS} 0 0/.62em .62em,linear-gradient(#ffd976 20%,#f5a93b 88%);-webkit-background-clip:text;background-clip:text;}
.iw-title__big span+span{rotate:1.6deg;}
.iw-title__big span+span b{background-image:linear-gradient(#fffdf2 30%,#ffe2a0 88%);background-size:auto;}
/* room for a tail (a g, a comma) in the first line */
.iw-title__big--low span:nth-child(2){margin-top:.2em;}
/* on three lines (Young, / Wild / & Three) the middle one is the big one, in the giraffe's coat */
.iw-title__big--three span:first-child{font-size:.86em;}.iw-title__big--three span:nth-child(2){font-size:1.3em;margin-top:.04em;rotate:-1deg;}
.iw-title__big--three span:first-child b{background:linear-gradient(#fffdf2 30%,#ffe2a0 88%);-webkit-background-clip:text;background-clip:text;}
.iw-title__big--three span:nth-child(2) b{background:${SPOTS} 0 0/.62em .62em,linear-gradient(#ffd976 20%,#f5a93b 88%);-webkit-background-clip:text;background-clip:text;}
.iw-go{position:absolute;z-index:3;left:50%;bottom:calc(11 * var(--iw-sh));translate:-50% 0;margin:0;padding:14px 32px 13px;white-space:nowrap;border-radius:18px 14px 20px 13px/15px 19px 13px 18px;background:var(--iw-lava);color:#fff8e4;font:400 clamp(21px,calc(6 * var(--iw-vw)),26px)/1 var(--iw-display);letter-spacing:.02em;animation:iw-nudge 1.2s ease-in-out infinite alternate;}
@keyframes iw-nudge{to{transform:translateY(-6px)}}
/* the walk */
.iw-walking .iw-cover{cursor:default;pointer-events:none;}
/* a tap: the wood comes a little nearer while leaves close over it from both sides, the outer ones first and the middle
   ones last; behind them the opening goes, and they peel away from the middle outward */
.iw-walking .iw-outside{animation:iw-gone .01s linear ${CLOSED}s both;}
.iw-walking .iw-go,.iw-walking .iw-title{animation:iw-off .45s ease .1s both;}
.iw-walking .iw-wood{animation:iw-walk-1 ${CLOSED}s cubic-bezier(.4,0,.6,1) both;}
.iw-walking .iw-near{animation:iw-walk-2 ${CLOSED}s cubic-bezier(.4,0,.6,1) both;}
.iw-walking .iw-shut img{animation:iw-close .62s cubic-bezier(.25,.7,.35,1) calc((5 - var(--t)) * .11s) both,iw-peel .95s cubic-bezier(.55,.05,.7,.5) calc(${PEEL}s + var(--t) * .28s) forwards;}
.iw-walking .iw-clearing{transform-origin:55% 62%;animation:iw-arrive 2s cubic-bezier(.2,.6,.3,1) ${PEEL}s both;}
@keyframes iw-walk-1{to{transform:scale(1.2)}}
@keyframes iw-walk-2{to{transform:scale(1.32)}}
@keyframes iw-close{from{translate:var(--off);transform:rotate(calc(var(--s) * 24deg))}to{translate:-50% -100%;transform:none}}
@keyframes iw-peel{from{translate:-50% -100%;transform:none}to{translate:var(--off);transform:rotate(calc(var(--s) * 26deg))}}
@keyframes iw-gone{to{opacity:0;visibility:hidden}}
@keyframes iw-off{to{opacity:0;transform:scale(1.25)}}
@keyframes iw-arrive{from{transform:scale(1.14)}to{transform:none}}
/* then the sign swings down, and everyone comes out to say hello */
.iw-boot.iw-sealed :is(.iw-sign,.iw-in,.iw-hero__foot){visibility:hidden;}
.iw-boot.iw-walking .iw-sign{animation:iw-drop 1.5s cubic-bezier(.3,.9,.4,1) ${PEEL}s both;}
.iw-boot.iw-walking .iw-in{animation:iw-from-l .9s cubic-bezier(.2,.8,.3,1.1) ${PEEL + 0.7}s both;}
.iw-boot.iw-walking .iw-in--r{animation-name:iw-from-r;animation-delay:${PEEL + 0.85}s;}
.iw-boot.iw-walking .iw-in--up{animation-name:iw-from-below;animation-delay:${PEEL + 1.1}s;}
.iw-boot.iw-walking .iw-hero__foot{animation:iw-from-below .8s cubic-bezier(.2,.8,.3,1.1) ${PEEL + 1.3}s both;}
@keyframes iw-drop{0%{transform:translateY(-110%) rotate(5deg)}45%{transform:translateY(2%) rotate(-3.4deg)}65%{transform:translateY(0) rotate(2.4deg)}85%{transform:rotate(-1.7deg)}100%{transform:rotate(-.9deg)}}
@keyframes iw-from-l{from{transform:translateX(-140%)}}
@keyframes iw-from-r{from{transform:translateX(140%)}}
@keyframes iw-from-below{from{opacity:0;transform:translateY(45%) scale(.86)}}
.iw-sealed :is(.iw-hero,.iw-deep) *,.iw-walking .iw-deep *,[data-still] *{animation-play-state:paused !important;}
.iw-sealed .iw-deep{content-visibility:hidden;contain-intrinsic-height:100vh;}
.iw-motion [data-reveal]{transition:opacity .7s ease,transform .7s ease;}

/* the gallery card (4:3): the clearing, wide */
.iw-root.iw-gallery{--iw-sh:calc(var(--iw-w) * .0075);}
.iw-gallery .iw-tree{margin-bottom:calc(-13 * var(--iw-sh));}.iw-gallery .iw-spray--1{display:none;}
.iw-gallery .iw-hero{min-height:0;height:auto;aspect-ratio:4/3;--iw-u:calc(var(--iw-w) * .0052);}
.iw-gallery :is(.iw-clearing__back,.iw-clearing__ground){object-position:50% 74%;}
.iw-gallery .iw-smoke--far{display:none;}
.iw-gallery .iw-bough{top:-12%;}
.iw-gallery .iw-sign{width:calc(72 * var(--iw-sh));top:-12%;}
.iw-gallery .iw-in{--b:8 !important;}
.iw-gallery .iw-in--l{left:3%;}.iw-gallery .iw-in--r{left:73%;}.iw-gallery .iw-in--up{left:22%;--b:3 !important;}
@media (prefers-reduced-motion:reduce){.iw-root *,.iw-root *::before,.iw-root *::after{animation:none !important;transition:none !important;}}
`;

// The computer's view: the leaves round the page, the words at the left and the phone at the right. The phone's transform
// makes it the frame the opening (position: fixed) fills, as a phone's screen is on a phone.
export const IW_DESK_CSS = `
.iw-desk{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;gap:clamp(48px,8vw,140px);padding:0 24px;background:linear-gradient(#bfe3d6,#eef5d6 62%,#c5dd97);color:#23402c;font-family:"Baloo 2",system-ui,sans-serif;}
.iw-desk__wild{position:absolute;inset:0;overflow:hidden;pointer-events:none;}
.iw-desk__wild .iw-leaves{position:absolute;bottom:-3%;height:86%;width:auto;max-width:none;--side:calc((100vw - 372px - clamp(48px,8vw,140px) - var(--iw-pw)) / 2);}
/* their stalks always past the edge of the screen; further out where there is less room beside the words and the phone */
.iw-desk__l{left:0;translate:min(-10%,calc(var(--side) + 70px - 100%)) 0;}
.iw-desk__r{right:0;translate:max(10%,calc(100% - var(--side) - 70px)) 0;}
.iw-desk__aside{position:relative;max-width:372px;text-align:left;}
.iw-desk__aside p{margin:0;}
.iw-desk .iw-desk__name{margin:0 0 10px;font:400 62px/.98 "Ranchers",Impact,sans-serif;letter-spacing:.01em;}
.iw-desk .iw-desk__d{margin:0 0 22px;font-size:19px;font-weight:500;line-height:25px;text-wrap:balance;}
.iw-desk__cta{display:inline-block;padding:11px 26px;border-radius:999px;background:#c04a24;color:#fff;font:700 16px/21px "Baloo 2",system-ui,sans-serif;text-decoration:none;transition:background-color .2s ease;}
/* the phone's leaves already have the wind */
.iw-desk__wild .iw-wind{animation:iw-wind ${WIND_S}s linear infinite;}
@media (prefers-reduced-motion:reduce){.iw-desk__wild .iw-wind{animation:none;}}
@media (hover:hover){.iw-desk__cta:hover{background:#a63d1b;}}
.iw-desk__cta:focus-visible{outline:3px solid #23402c;outline-offset:3px;}
.iw-desk__scan{display:flex;align-items:center;gap:18px;margin-top:32px;padding-top:28px;border-top:1px solid rgba(35,64,44,.22);}
.iw-desk__scan img{flex:none;width:112px;height:112px;}
.iw-desk__k{font-size:16.4px;font-weight:700;line-height:20px;}
.iw-desk .iw-desk__t{margin-top:4px;font-size:16px;font-weight:500;line-height:1.25;}
.iw-desk__phone{position:relative;flex:none;width:var(--iw-pw);height:var(--iw-ph);overflow:hidden;transform:translateZ(0);border-radius:44px;background:#d9eedb;box-shadow:0 0 0 1px rgba(35,64,44,.2),0 30px 80px -30px rgba(20,50,30,.55);}
.iw-desk__scroll{position:absolute;inset:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;}
.iw-desk__scroll::-webkit-scrollbar{display:none;}
.iw-desk--off,.iw-desk--off .iw-desk__phone,.iw-desk--off .iw-desk__scroll{display:contents;}
`;
