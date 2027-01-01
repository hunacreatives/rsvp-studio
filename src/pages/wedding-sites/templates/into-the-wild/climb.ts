/** The two monkeys under the bough. The left one hangs on all fours, climbs along hand over foot to its friend, goes back
 *  backwards to where it was, and rests: worked out here so that every hand and foot stays where it took hold while the body
 *  moves and swings below it. The right one stays where it is, dangling by one arm. That one is reckoned from the left, and shown
 *  in a mirror (.iw-mirror). Lengths are hundredths of the column; the joints are the ones in climber() and swinger()
 *  (scripts/into-the-wild-animals.mjs). */
const W = 460, H = 380, GRIP = [200, 60];
const JOINTS = { "foot-n": [152, 216], "hand-n": [236, 214], "foot-f": [106, 226], "hand-f": [296, 218] } as const;
/** each half of these arms and legs, and of the other monkey's arms: the one it holds on with, and the loose one */
const BONE = 88, ARM = 136, LOOSE = 92;
type Limb = keyof typeof JOINTS;
/** the order they let go in on the way over; the other way round going home */
const ORDER: Limb[] = ["foot-n", "hand-n", "foot-f", "hand-f"];

const LOOP = 18, OVER = 1.8, BACK = 9.9, TRIP = 6.4, STEPS = 7, REACH = 0.34;

// the top of the bough (BOUGH in scripts/into-the-wild-art.mjs), as .iw-gap__bough lays it out: 104 wide from -2, down from -8
const TOP = [[-30, 226], [20, 192], [70, 163], [130, 145], [210, 132], [330, 126], [470, 129], [600, 118], [720, 92], [890, 40]];
const bough = (x: number) => {
  const px = ((x + 2) * 860) / 104, i = Math.min(TOP.length - 1, Math.max(1, TOP.findIndex(([q]) => q >= px))), [a, b] = [TOP[i - 1], TOP[i]];
  return -8 + ((a[1] + ((b[1] - a[1]) * (px - a[0])) / (b[0] - a[0])) * 104) / 860;
};
const n = (v: number, d = 2) => +v.toFixed(d);
const smooth = (u: number) => { const c = Math.min(1, Math.max(0, u)); return c * c * (3 - 2 * c); };

/** An arm bent at the elbow, both halves as long: how the page turns each. `to`: where the hand is from the joint (radians from
 *  straight up), `bend`: how far each half leans off that line, the upper one that way and the lower one back. */
const bent = (to: number, bend: number, bone: number, w: number, h: number) => {
  const a = to + bend, b = to - bend, deg = 180 / Math.PI;
  return [`transform:rotate(${n(a * deg, 1)}deg)`, `transform:translate(${n((bone * Math.sin(a) * 100) / w)}%,${n((bone * (1 - Math.cos(a)) * 100) / h)}%) rotate(${n(b * deg, 1)}deg)`];
};
/** the same, from the place the hand holds (x, y from the joint) */
const reach = (x: number, y: number, bone: number, side: number): [number, number] => [Math.atan2(x, -y), side * Math.acos(Math.min(1, Math.hypot(x, y) / (2 * bone)))];

/** The climber's keyframes: `pose` gives each part's styles at a time; parts[0] is the whole of it. */
function film(parts: string[], first: string, pose: (t: number) => string[]) {
  const times: number[] = [];
  for (let t = 0; t < LOOP - 0.05; t += (t > OVER - 0.2 && t < OVER + TRIP + 0.4) || (t > BACK - 0.2 && t < BACK + TRIP + 0.4) ? 0.1 : 0.2) times.push(n(t));
  const frames = [...times.map((t) => [t, pose(t)] as const), [LOOP, pose(0)] as const], still = pose(0);
  return parts
    .map((part, i) => {
      const on = `.iw-climb--1${part ? ` .iw-part--${part}` : ""}`, name = `iw-climb${part ? `-${part}` : ""}`;
      return `${on}{${i ? "" : first}${still[i]};}
.iw-motion ${on}{animation:${name} ${LOOP}s linear infinite;}
@keyframes ${name}{${frames.map(([t, p]) => `${n((t / LOOP) * 100)}%{${p[i]}}`).join("")}}`;
    })
    .join("\n");
}

/** The one on all fours: `k` its size (page hundredths to a unit of its picture), where the middle of its grip starts and ends. */
function climb(k: number, from: number, to: number) {
  const D = to - from, T = TRIP / STEPS;
  const middle = (t: number) => from + D * (Math.min(1, Math.max(0, (t - OVER) / TRIP)) - Math.min(1, Math.max(0, (t - BACK) / TRIP)));
  // how far along a hand or foot has got, and how high it is off the bough
  const hold = (limb: Limb, t: number) => {
    const home = t >= BACK, order = ORDER.indexOf(limb), late = home ? 3 - order : order, s = (t - (home ? BACK : OVER)) / T - late * 0.22;
    const step = Math.floor(s), u = Math.min(1, (s - step) / REACH);
    const done = s < 0 ? 0 : step >= STEPS ? STEPS : step + smooth(u);
    const x = from + (JOINTS[limb][0] - GRIP[0]) * k + (home ? D - (D * done) / STEPS : (D * done) / STEPS);
    return [x, bough(x) - (s >= 0 && step < STEPS ? Math.sin(Math.PI * u) * 1.5 : 0)];
  };
  const swing = (t: number) => {
    const busy = Math.max(smooth((t - OVER + 0.5) / 1) * smooth((OVER + TRIP + 0.5 - t) / 1), smooth((t - BACK + 0.5) / 1) * smooth((BACK + TRIP + 0.5 - t) / 1));
    return Math.sin((2 * Math.PI * 7 * t) / LOOP + 0.5) * (5 - 2.6 * busy);
  };
  const pose = (t: number) => {
    const x = middle(t), y = bough(x), slope = Math.atan2(bough(x + 7) - bough(x - 7), 14), turn = slope + (swing(t) * Math.PI) / 180, c = Math.cos(turn), s = Math.sin(turn);
    const limbs = ORDER.flatMap((limb) => {
      const [jx, jy] = JOINTS[limb], [hx, hy] = hold(limb, t), dx = (hx - x) / k, dy = (hy - y) / k;
      // the hold, seen from the body
      const lx = GRIP[0] + dx * c + dy * s - jx, ly = GRIP[1] - dx * s + dy * c - jy;
      // elbows bend towards the head, knees towards the tail
      return bent(...reach(lx, ly, BONE, limb.startsWith("hand") ? 1 : -1), BONE, W, H);
    });
    return [`translate:calc(${n(x - GRIP[0] * k)} * var(--iw-vw)) calc(${n(y - GRIP[1] * k)} * var(--iw-vw));rotate:${n((turn * 180) / Math.PI)}deg`, ...limbs];
  };
  return film(["", ...ORDER.flatMap((l) => [`${l}-u`, `${l}-l`])], `width:calc(${n(W * k)} * var(--iw-vw));`, pose);
}

/** The one that dangles: it holds on at `x` with its near arm, the other hanging loose at its side. All of it sways a little from its hand. */
const SW = 300, SH = 540, NECK = [152, 308], HANG = 230, SHOULDER = [107, 190];
function dangle(k: number, x: number) {
  const hold = reach(NECK[0] - SHOULDER[0], -HANG - 2, ARM, -1), y = bough(100 - x), on = ".iw-climb--2";
  const arm = (l: string, bone: number, [to, bend]: [number, number]) => bent(to, bend, bone, SW, SH).map((d, i) => `${on} .iw-part--${l}-${i ? "l" : "u"}{${d};}`).join("");
  return `${on}{left:calc(${n(x - NECK[0] * k)} * var(--iw-vw));top:calc(${n(y - (NECK[1] - HANG) * k)} * var(--iw-vw));width:calc(${n(SW * k)} * var(--iw-vw));aspect-ratio:${SW}/${SH};transform-origin:${n((NECK[0] / SW) * 100)}% ${n(((NECK[1] - HANG) / SH) * 100)}%;}
${arm("arm-n", ARM, hold)}${arm("arm-f", LOOSE, [2.8, -0.3])}
.iw-motion ${on}{animation:iw-dangle 2.7s ease-in-out infinite alternate;}
@keyframes iw-dangle{from{transform:rotate(-2deg)}to{transform:rotate(2deg)}}`;
}
// what each half turns on: the joint, and the elbow one bone above it
const hinges = (l: string, [x, y]: readonly number[], bone: number, w: number, h: number) =>
  [y, y - bone].map((v, i) => `.iw-climb .iw-part--${l}-${i ? "l" : "u"}{transform-origin:${n((x / w) * 100)}% ${n((v / h) * 100)}%;}`).join("");

export const CLIMB_CSS = `.iw-climb{position:absolute;left:0;top:0;aspect-ratio:${W}/${H};pointer-events:none;transform-origin:${n((GRIP[0] / W) * 100)}% ${n((GRIP[1] / H) * 100)}%;}
${ORDER.map((l) => hinges(l, JOINTS[l], BONE, W, H)).join("")}${hinges("arm-n", [SHOULDER[0], NECK[1] + 2], ARM, SW, SH)}${hinges("arm-f", [SHOULDER[1], NECK[1]], LOOSE, SW, SH)}
.iw-climb .iw-part--tail{transform-origin:24% 71%;}.iw-climb .iw-part--head{transform-origin:66% 62%;}
.iw-climb .iw-part--legs{transform-origin:50% 78%;}.iw-climb--2 .iw-part--tail{transform-origin:43% 74%;}.iw-climb--2 .iw-part--head{transform-origin:49% 56%;}
${climb(0.085, 15.4, 41)}
${dangle(0.083, 14)}`;
