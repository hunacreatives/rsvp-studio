import type { CSSProperties, ReactNode } from "react";
import { pic } from "./pic";
import { above, aboveWater, inWater } from "./river";
import { wind } from "./wind";


// each animal's parts, back to front, with the point each one turns on, and its canvas (scripts/into-the-wild-animals.mjs)
const ANIMALS = {
  lion: { w: 400, h: 440, tail: "73% 90%", head: "50% 56%", parts: ["tail", "body", "head"] },
  giraffe: { w: 380, h: 640, tail: "16% 59%", head: "54% 58%", "leg-fb": "29.5% 68%", "leg-ff": "53.7% 68%", "leg-nb": "21% 67.5%", "leg-nf": "61.6% 67.5%", parts: ["tail", "body", "head"] },
  elephant: { w: 540, h: 440, tail: "88% 48%", head: "48% 46%", ear: "42% 40%", "leg-fb": "72.6% 71.8%", "leg-ff": "56.7% 71.8%", "leg-nb": "83% 70%", "leg-nf": "44% 70%", parts: ["tail", "body", "head", "ear"] },
  zebra: { w: 430, h: 470, tail: "16% 58%", head: "66% 30%", "leg-fb": "33% 68.5%", "leg-ff": "55.3% 68.5%", "leg-nb": "22.6% 69%", "leg-nf": "65.8% 69%", parts: ["tail", "body", "head"] },
  hippo: { w: 480, h: 370, tail: "91% 48%", head: "38% 56%", "leg-fb": "72% 73%", "leg-ff": "55.4% 73%", "leg-nb": "85% 72.4%", "leg-nf": "44.2% 72.4%", parts: ["tail", "body", "head"] },
  monkey: { w: 300, h: 460, tail: "59% 72%", head: "49% 50%", parts: ["tail", "body", "head"] },
  toucan: { w: 300, h: 300, head: "52% 34%", "wing-f": "57.3% 50%", "wing-n": "57.3% 50%", feet: "54% 80%", parts: ["wing-f", "feet", "body", "head", "wing-n"] },
  rhino: { w: 520, h: 380, tail: "90% 42%", head: "42% 50%", "leg-fb": "70.8% 70.5%", "leg-ff": "54.6% 70.5%", "leg-nb": "83.1% 70.5%", "leg-nf": "42.7% 70.5%", parts: ["tail", "body", "head"] },
  meerkat: { w: 200, h: 380, tail: "62% 92%", head: "50% 38%", parts: ["tail", "body", "head"] },
  impala: { w: 360, h: 400, tail: "17% 48%", head: "67% 52%", "leg-fb": "33.9% 55.5%", "leg-ff": "60% 55.5%", "leg-nb": "24.4% 54%", "leg-nf": "68.3% 54%", parts: ["tail", "body", "head"] },
  cheetah: { w: 460, h: 330, tail: "18% 40%", head: "70% 46%", "leg-nb": "21.3% 52%", "leg-nf": "67.8% 52%", "leg-fb": "28.7% 52%", "leg-ff": "60% 52%", parts: ["tail", "body", "head"] },
  warthog: { w: 460, h: 320, tail: "88% 44%", head: "44% 52%", "leg-nf": "43.5% 67%", "leg-nb": "81.3% 67%", "leg-ff": "53% 67%", "leg-fb": "71.7% 67%", parts: ["tail", "body", "head"] },
  ostrich: { w: 300, h: 480, head: "33% 47%", "leg-fb": "62% 55%", "leg-nb": "48.7% 55%", parts: ["body", "head"] },
} as const;
export type AnimalName = keyof typeof ANIMALS;
/** On the move (all but the lion, monkey and toucan): far legs, the body on its own, near legs. */
const WALKING = ["tail", "leg-fb", "leg-ff", "trunk", "leg-nb", "leg-nf", "head"];
const BIRD = ["leg-fb", "leg-nb", "trunk", "head"];

/** An animal that nods, flicks its tail and (the elephant) flaps an ear. `beat` puts each on its own time.
 *  `legs` gives it legs of its own to step with where it stands (the goodbye's dance, PACK in styles.ts).
 *  walks="roam" keeps walking, across and round again (WALKERS below).
 *  `walks` strolls over, stops, turns and strolls back (STROLL in styles.ts); the toucan always flies out and back (FLIGHT there). */
export function Animal({ is, className = "", style, flip = false, beat = 0, walks = false, legs = false }: { is: AnimalName; className?: string; style?: CSSProperties; flip?: boolean; beat?: number; walks?: boolean | "roam"; legs?: boolean }) {
  const a = ANIMALS[is];
  return (
    <div className={`iw-animal iw-animal--${is} ${walks === "roam" ? "iw-roam" : walks ? "iw-stroll" : ""} ${className}`} style={{ aspectRatio: `${a.w}/${a.h}`, ["--beat" as string]: `${-beat}s`, ...style }} aria-hidden>
      <div className="iw-animal__in" style={flip ? { scale: "-1 1" } : undefined}>
        {(walks || legs ? [...(is === "ostrich" ? BIRD : WALKING).filter((p) => p !== "tail" || (a.parts as readonly string[]).includes("tail")), ...a.parts.filter((p) => (p as string) === "ear")] : a.parts).map((p) => (
          <img key={p} className={`iw-part iw-part--${p}`} src={pic(`${is}-${p}`)} alt="" style={{ transformOrigin: (a as Record<string, unknown>)[p] as string | undefined }} />
        ))}
      </div>
    </div>
  );
}

/** One of the two monkeys on the bough (climb.ts): 1 on all fours, 2 dangling by an arm. The first's far arm and leg are a layer of their own, behind the bough. */
export const Climber = ({ id, far = false }: { id: 1 | 2; far?: boolean }) => (
  <div className={`iw-climb iw-climb--${id}`} style={{ ["--beat" as string]: `${-id * 1.3}s` }} aria-hidden>
    {(id === 2 ? ["tail", "arm-f-u", "arm-f-l", "legs", "body", "head", "arm-n-u", "arm-n-l"] : far ? ["foot-f-u", "foot-f-l", "hand-f-u", "hand-f-l"] : ["tail", "body", "foot-n-u", "foot-n-l", "hand-n-u", "hand-n-l", "head"]).map((p) => (
      <img key={p} className={`iw-part iw-part--${p}`} src={pic(`${id === 1 ? "climber" : "swinger"}-${p}`)} alt="" />
    ))}
  </div>
);

/** The presents: they rock and hop in turn, and out of the small one pops a meerkat with the lid on its head (PRESENTS in styles.ts). */
export const Presents = () => (
  <div className="iw-gifts" aria-hidden>
    <i className="iw-gifts__ground" />
    <img className="iw-gifts__leaves" src={pic("gift-leaves")} alt="" loading="lazy" />
    <img className="iw-gifts__leaves iw-gifts__leaves--r" src={pic("gift-leaves")} alt="" loading="lazy" />
    <img className="iw-gifts__red" src={pic("gift-red")} alt="" loading="lazy" />
    <img className="iw-gifts__green" src={pic("gift-green")} alt="" loading="lazy" />
    <div className="iw-gifts__in">
      <Animal is="meerkat" beat={0.4} />
    </div>
    {Array.from({ length: 14 }, (_, i) => (
      <i key={i} className="iw-gifts__bit" style={{ background: ["#d9532f", "#f2c14e", "#3f8a4f", "#5aa9ae"][i % 4], ["--x" as string]: ((i - 6.5) * 4.4).toFixed(1), ["--y" as string]: 20 + ((i * 7) % 5) * 4.5, ["--r" as string]: `${i * 97}deg` }} />
    ))}
    <img className="iw-gifts__gold" src={pic("gift-gold")} alt="" loading="lazy" />
    <img className="iw-gifts__lid" src={pic("gift-lid")} alt="" loading="lazy" />
  </div>
);

/** Smoke from a crater: puffs one after another. Its foot is the crater. */
export const Smoke = ({ className = "", style }: { className?: string; style?: CSSProperties }) => (
  <div className={`iw-smoke ${className}`} style={style} aria-hidden>
    {[0, 1, 2, 3].map((i) => (
      <img key={i} src={pic("puff")} alt="" style={{ animationDelay: `${-i * 1.9}s` }} />
    ))}
  </div>
);

/** The volcano's lava on the move, laid over the painted streams (volcano() in scripts/into-the-wild-art.mjs has the same
 *  curves). x, y: the middle of the volcano's foot in the picture; s: half its width. */
export function Lava({ x, y, s }: { x: number; y: number; s: number }) {
  const h = s * 1.06;
  const run = (a: number, l: number, bend: number) =>
    `M${a * s} ${-h * 0.95}C${(a - 0.035) * s} ${-h * (0.97 - l * 0.35)} ${(a + bend + 0.045) * s} ${-h * (0.97 - l * 0.6)} ${(a + bend) * s} ${-h * (0.97 - l)}`;
  const streams: [number, number, number, number, number][] = [[-0.13, 0.5, -0.13, 0.08, 3.4], [0.02, 0.3, 0, 0.1, 2.6], [0.14, 0.62, 0.18, 0.07, 3.9]];
  return (
    <svg className="iw-lava" viewBox="0 0 860 1864" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <g transform={`translate(${x} ${y})`} fill="none" strokeLinecap="round">
        {streams.map(([a, l, bend, w, t], i) => (
          <g key={i} style={{ ["--t" as string]: `${t}s` }}>
            <circle className="iw-lava__drip" cx={(a + bend) * s} cy={-h * (0.97 - l)} r={w * s * 0.62} fill="#d9481f" />
            <path d={run(a, l, bend)} stroke="#e8602a" strokeWidth={w * s} />
            <path className="iw-lava__run" pathLength={100} d={run(a, l, bend)} stroke="#f7922f" strokeWidth={w * s * 0.72} strokeDasharray="13 12" />
            <path className="iw-lava__run iw-lava__run--hot" pathLength={100} d={run(a, l * 0.94, bend * 0.92)} stroke="#ffd257" strokeWidth={w * s * 0.3} strokeDasharray="7 18" />
          </g>
        ))}
        {[-0.13, -0.04, 0.06, 0.14].map((a, i) => (
          <circle key={a} className="iw-lava__pop" cx={a * s} cy={-h * 0.985} r={s * 0.032} fill={i % 2 ? "#ffd257" : "#f58a2c"} style={{ animationDelay: `${-i * 0.7}s` }} />
        ))}
      </g>
    </svg>
  );
}

/** The deep wood's own movement, laid over its picture (scene-glade in scripts/into-the-wild-art.mjs has the same waterfall and
 *  stream): the water falls and flows, foam stirs in the pool, and birds cross the clearing. */
export const Glade = () => (
  <svg className="iw-glade" viewBox="0 0 860 1864" preserveAspectRatio="xMidYMax slice" aria-hidden>
    {[[0, 1], [1, 0.8], [2, 0.62], [3, 0.9], [4, 0.7]].map(([i, k]) => (
      <g key={i} className={`iw-glade__flock${i > 2 ? " iw-glade__flock--back" : ""}`} style={{ animationDelay: `${i > 2 ? -9 - i * 0.7 : -4 + i * 0.9}s` }}>
        <g transform={`translate(0 ${[610, 576, 650, 850, 806][i]}) scale(${i > 2 ? -k : k} ${k})`} fill="#3f7467">
          <path className="iw-glade__wing" d="M-2 -2Q4 -24 24 -38Q24 -16 13 -1Z" style={{ animationDelay: `${-i * 0.17}s` }} opacity=".8" />
          <path d="M-32 8L-24 1Q-8 -7 10 -6Q20 -9 27 -4L35 -1L27 2Q12 10 -10 6Z" />
          <path className="iw-glade__wing" d="M-10 0Q-18 -24 -36 -36Q-4 -32 11 -1Z" style={{ animationDelay: `${-i * 0.17}s` }} />
        </g>
      </g>
    ))}
    <g fill="none" strokeLinecap="round">
      {[-0.4, -0.31, -0.2, -0.1, 0.01, 0.1, 0.21, 0.32, 0.4].map((u, i) => (
        <path key={u} className="iw-glade__fall" d={`M${452 + u * 118} 728Q${452 + u * 124} 930 ${452 + u * 154} 1126`} stroke={i % 3 === 1 ? "#8fcfd0" : "#ffffff"} strokeWidth={[7, 4, 9, 5, 8, 4, 10, 5, 6][i]} strokeDasharray={[[70, 60], [40, 50], [96, 74], [56, 44]][i % 4].join(" ")} opacity={i % 3 === 1 ? 0.7 : 0.88} style={{ ["--d" as string]: `${[-130, -90, -170, -100][i % 4]}px`, animationDuration: `${[0.62, 0.5, 0.74, 0.55][i % 4]}s` }} />
      ))}
    </g>
    <g fill="#ffffff">
      {[[384, 1130, 30], [418, 1118, 26], [452, 1126, 34], [490, 1118, 27], [522, 1130, 31], [436, 1104, 18], [474, 1102, 17]].map(([x, y, q], i) => (
        <ellipse key={i} className="iw-glade__foam" cx={x} cy={y} rx={q} ry={q * 0.52} opacity={i > 4 ? 0.6 : 0.92} style={{ animationDelay: `${-i * 0.37}s` }} />
      ))}
    </g>
    {Array.from({ length: 16 }, (_, i) => (
      <path key={i} className="iw-glade__ripple" d="M-46 3Q-22 -7 2 0T48 -3Q24 9 0 6T-46 3Z" fill={i % 4 === 3 ? "#5fb0b4" : "#eafaf4"} style={{ ["--q" as string]: (((i * 0.618) % 1) * 1.3 - 0.65).toFixed(2), animationDelay: `${(-i * 9) / 16}s` }} />
    ))}
  </svg>
);

// each cloud: where it rests (% across), how high (%), its width (% of the page), seconds to cross
const CLOUDS: [x: number, top: number, w: number, t: number][] = [[4, 37, 34, 46], [62, 9, 26, 58], [74, 26, 38, 38], [30, 47, 22, 64], [-14, 17, 30, 52]];
/** The sky's own movement: clouds drifting across and round again; by day birds too, at dusk stars that twinkle. */
export const Sky = ({ is }: { is: "day" | "gold" | "dusk" }) => (
  <div className={`iw-sky iw-sky--${is}`} aria-hidden>
    {is === "dusk"
      ? Array.from({ length: 16 }, (_, i) => <i key={i} className="iw-spark" style={{ left: `${(i * 61.8 + 5) % 97}%`, top: `${(i * 37 + 3) % 29}%`, animationDelay: `${-((i * 0.83) % 3)}s` }} />)
      : null}
    {CLOUDS.slice(0, is === "day" ? 5 : 3).map(([x, top, w, t]) => (
      <img key={x} className="iw-cloud" src={pic(`cloud-${is}`)} alt="" style={{ ["--x" as string]: x, ["--w" as string]: w, top: `${is === "day" ? top : top * 0.72}%`, animationDuration: `${t}s`, animationDelay: `${(-t * (x + w)) / (100 + w)}s` }} />
    ))}
    {is === "dusk" ? null : (
      <div className="iw-birds">
        {/* a loose V of five; each wing bends at the wrist, its tip a little behind (BIRDS in styles.ts) */}
        {[[0, 0, 1], [-34, -13, 0.86], [-30, 17, 0.9], [-68, -23, 0.74], [-62, 33, 0.78]].map(([x, y, k], i) => (
          <svg key={i} viewBox="-36 -30 72 60" style={{ left: x, top: y, width: 46 * k, ["--d" as string]: `${-(i * 1.37) % 4.4}s` }}>
            {[0.84, -1].map((side) => (
              <g key={side} transform={`translate(${side < 0 ? -1 : 3} -1) scale(${side} 1)`} opacity={side < 0 ? 1 : 0.8}>
                <g className="iw-bird__arm">
                  <path d="M-2 -2.4Q7 -5.4 15 -2.4Q16.6 0 15 2Q7 3 -2 4Z" />
                  <g transform="translate(14.5 -.3)">
                    <path className="iw-bird__tip" d="M-.6 -2.2Q9 -3.4 19 3.6Q9 3.6 -.6 2.3Z" />
                  </g>
                </g>
              </g>
            ))}
            <path d="M-16 4.2L-8 .2Q0 -4.4 9 -2.6Q12 -4.8 14.6 -2.6L19 -.9L14.2 .5Q6 5.6 -7 3.4Z" />
          </svg>
        ))}
      </div>
    )}
  </div>
);

// the leaves of the curtain round the opening, each its own picture (the ones that close over it, shut-…, and two more):
// its picture's width (all are 1100 tall), where its stalk is in it, how long it is there, and how easily it bends
const LEAVES = {
  "leaf-palm": [900, 360, 1070, 930, 1.2], "shut-3": [900, 400, 1070, 930, 1.2], "shut-5": [900, 360, 1070, 930, 1.2], "shut-6": [820, 380, 1070, 930, 1.2],
  "shut-7": [620, 290, 1070, 1020, 1], "shut-8": [600, 280, 1070, 1020, 1], "shut-9": [620, 280, 1070, 1020, 1],
  "leaf-split": [1120, 560, 900, 800, 0.8], "shut-1": [1120, 560, 900, 800, 0.8], "shut-2": [1120, 560, 900, 800, 0.8], "shut-4": [1120, 560, 900, 800, 0.8], "shut-10": [1120, 560, 900, 800, 0.8],
} as const;
type Leaf = [is: keyof typeof LEAVES, x: number, y: number, turn: number, length: number, over?: 1];
// a side's canvas and its leaves, back to front: which, where its stalk is, its turn, its length, 1 to turn it over
const CURTAINS: Record<"l" | "r" | "top" | "near" | "hedge", { w: number; h: number; from: number; leaves: Leaf[] }> = {
  l: { w: 900, h: 1500, from: 0, leaves: [["shut-5", -40, 420, 58, 600], ["shut-9", -40, 640, 74, 560], ["leaf-palm", -30, 900, 52, 640], ["shut-4", 10, 1010, 58, 330], ["shut-8", -30, 1270, 52, 600], ["shut-2", 40, 1290, 40, 370], ["shut-3", 60, 1540, 34, 560], ["leaf-split", 40, 1560, 14, 400]] },
  r: { w: 900, h: 1500, from: 0.8, leaves: [["shut-7", 940, 400, -66, 580, 1], ["leaf-palm", 940, 640, -62, 620, 1], ["shut-10", 900, 800, -62, 320, 1], ["shut-5", 930, 1040, -54, 640, 1], ["shut-1", 880, 1130, -50, 360, 1], ["shut-9", 930, 1380, -56, 560, 1], ["shut-2", 850, 1420, -34, 390, 1], ["shut-3", 810, 1550, -26, 520, 1], ["leaf-split", 870, 1590, -10, 380, 1]] },
  top: { w: 860, h: 620, from: 0, leaves: [["shut-5", 60, -70, 158, 520], ["shut-9", 250, -90, 172, 470], ["leaf-palm", 640, -90, 196, 500, 1], ["shut-7", 800, -80, 204, 500, 1], ["shut-2", -10, -30, 142, 330], ["shut-4", 880, -40, 222, 330], ["leaf-split", 440, -190, 178, 330]] },
  // hanging under the hedge between the first screen and the wood
  hedge: { w: 860, h: 330, from: 0, leaves: [["shut-6", 60, 250, 172, 190], ["shut-2", 180, 250, 190, 114], ["shut-9", 290, 254, 174, 163], ["leaf-split", 560, 250, 170, 114], ["shut-6", 676, 250, 188, 112, 1], ["shut-1", 800, 254, 176, 114], ["leaf-palm", 16, 246, 196, 175], ["shut-3", 236, 264, 184, 152], ["shut-5", 400, 254, 178, 179], ["shut-8", 500, 260, 190, 144], ["leaf-palm", 744, 258, 172, 104, 1], ["shut-7", 856, 254, 184, 175, 1]] },
  near: { w: 860, h: 520, from: 0, leaves: [["shut-6", -30, 560, 26, 560], ["leaf-split", 90, 600, -4, 330], ["shut-6", 890, 560, -28, 560, 1], ["leaf-split", 770, 610, 6, 330]] },
};
/** One side of the leaves round the opening. */
export function Curtain({ at, className = "" }: { at: keyof typeof CURTAINS; className?: string }) {
  const { w, h, from, leaves } = CURTAINS[at];
  return (
    <div className={`iw-leaves iw-leaves--${at} ${className}`} style={{ aspectRatio: `${w}/${h}` }} aria-hidden>
      {leaves.map(([is, x, y, turn, length, over], i) => {
        const [pw, px, py, long, flex] = LEAVES[is], k = length / long, sx = over ? pw - px : px;
        return (
          <img key={i} className="iw-wind" src={pic(is)} alt="" style={{ left: `${((x - sx * k) / w) * 100}%`, top: `${((y - py * k) / h) * 100}%`, width: `${((pw * k) / w) * 100}%`, rotate: `${turn}deg`, scale: over ? "-1 1" : undefined, transformOrigin: `${(px / pw) * 100}% ${(py / 1100) * 100}%`, ...wind(turn, from + (at === "l" || at === "r" ? 0.2 : 1) * (x / w) + ((i * 0.37) % 0.24), flex, !!over) }} />
        );
      })}
    </div>
  );
}

/** One of the suggested colours: a split leaf dyed with it. */
export const TintLeaf = ({ color }: { color: string }) => <i className="iw-tint" style={{ ["--c" as string]: color }} title={color} />;

/** Who crosses the plains, round and round (off one side, on again at the other, always out of sight when they start over), far ones
 *  first. foot: how far down the picture (scene-savanna) they walk, in %; width in % of it; way: 1 to the right, -1 to the left;
 *  from: where they are to begin with; deep: how far up their legs the
 *  river comes, in the picture's 1864ths of its height; cycle: seconds to one stride of all their legs. */
const WALKERS: { is: AnimalName; foot: number; width: number; way: 1 | -1; from: number; cycle: number; deep?: number; near?: true }[] = [
  { is: "impala", foot: 57.5, width: 7.5, way: 1, from: 60, cycle: 1 },
  { is: "impala", foot: 57.8, width: 7.5, way: 1, from: 70, cycle: 1 },
  { is: "impala", foot: 58.3, width: 7.5, way: 1, from: 80, cycle: 1 },
  { is: "zebra", foot: 62, deep: 15, width: 12, way: 1, from: 27, cycle: 1.15 },
  { is: "zebra", foot: 62.7, deep: 15, width: 12, way: 1, from: 42, cycle: 1.15 },
  { is: "ostrich", foot: 64, deep: 17, width: 10, way: -1, from: 84, cycle: 1.5 },
  { is: "giraffe", foot: 65.4, deep: 30, width: 24, way: 1, from: 9, cycle: 2.6 },
  { is: "giraffe", foot: 65, deep: 27, width: 21, way: 1, from: 76, cycle: 2.27 },
  { is: "elephant", foot: 68, deep: 25, width: 28, way: -1, from: 48, cycle: 1.9 },
  // her calf, keeping up with short quick steps
  { is: "elephant", foot: 68.2, deep: 15, width: 14, way: -1, from: 77, cycle: 0.95 },
  { is: "rhino", foot: 78.6, deep: 22, width: 22, way: -1, from: 30, cycle: 1.5, near: true },
];
// how long each one's legs are, in its own widths: with the swing (15deg each way, 58% of the time on the ground) it gives the stride
const LEG: Partial<Record<AnimalName, number>> = { impala: 0.46, zebra: 0.31, ostrich: 0.63, giraffe: 0.5, elephant: 0.23, rhino: 0.196, cheetah: 0.32, warthog: 0.2 };
/** Whoever goes into the river: under its surface they can't be seen, and the water breaks round them. Their legs are in it just
 *  where the river is, so they wade in at one bank and out at the other. */
const Wading = ({ foot, deep, width, style, still, children }: { foot: number; deep: number; width: number; style: CSSProperties; still?: boolean; children: ReactNode }) => {
  const y = foot * 18.64, top = y - deep;
  return (
    <>
      <div className="iw-wading" style={{ clipPath: still ? above(top) : aboveWater(top, y + 26) }}>{children}</div>
      <div className="iw-wading" style={{ clipPath: inWater(top - 9, y + 26) }}>
        <svg className={`iw-wake ${still ? "iw-wake--still" : "iw-roam"}`} viewBox="0 0 200 30" preserveAspectRatio="none" style={{ top: `${(top - 7) / 18.64}%`, width: `${width}%`, height: `${Math.max(1, width * 0.07)}%`, ...style }}>
          <g fill="none" stroke="#f1fbf0" strokeLinecap="round">
            <path d="M12 13Q56 3 100 10T188 12" strokeWidth="4" />
            <path d="M4 20Q52 28 98 20T196 19" strokeWidth="3" opacity=".75" />
            <path d="M44 27Q96 31 150 26" strokeWidth="2.4" opacity=".5" />
          </g>
        </svg>
      </div>
    </>
  );
};
const walker = ({ is, foot, width, way, from, cycle, deep }: (typeof WALKERS)[number], i: number) => {
  const start = -width - 5, road = 110 + width, speed = ((LEG[is] ?? 0.3) * width * 0.892) / cycle, whole = Math.round(road / speed / cycle) * cycle;
  const gone = way > 0 ? (from - start) / road : 1 - (from - start) / road;
  const trip = { ["--d" as string]: -way, ["--at" as string]: from, ["--a" as string]: way > 0 ? start : start + road, ["--b" as string]: way > 0 ? start + road : start, ["--t" as string]: `${whole.toFixed(2)}s`, ["--gone" as string]: `${(-gone * whole).toFixed(2)}s`, ["--c" as string]: `${cycle}s` };
  const animal = <Animal key={i} is={is} walks="roam" beat={i * 0.7} style={{ bottom: `${100 - foot}%`, width: `${width}%`, ...trip }} />;
  return deep ? <Wading key={i} foot={foot} deep={deep} width={width} style={trip}>{animal}</Wading> : animal;
};
// what grows on the near ground: which, its middle and foot in the picture (860 x 1864), its width there
const VELD: [is: string, x: number, foot: number, w: number, flip?: 1][] = [
  ["reed", 92, 1572, 92], ["poker", 776, 1566, 104], ["gold", 560, 1560, 74], ["protea", 352, 1584, 78],
  ["aloe", 104, 1724, 168], ["gold", 236, 1738, 126], ["crane", 760, 1730, 176, 1], ["protea", 474, 1738, 124, 1], ["reed", 624, 1740, 120],
  ["crane", 26, 1874, 232], ["gold", 300, 1884, 186], ["poker", 176, 1882, 186, 1], ["protea", 590, 1884, 176], ["gold", 838, 1880, 216, 1], ["aloe", 716, 1884, 190], ["reed", 432, 1888, 160, 1],
];
// who goes by in that grass: a warthog and her young, trotting, and nearer a cheetah
const HOGS: typeof WALKERS = [[19, 58, 1.1], [10.5, 79, 0.6], [10, 91, 0.57]].map(([width, from, cycle], i) => ({ is: "warthog", foot: 84.6 + (i ? 0.4 : 0), width, way: -1, from, cycle }));
const CHEETAH: typeof WALKERS = [{ is: "cheetah", foot: 90.6, width: 29, way: 1, from: 4, cycle: 2 }];
/** The near ground's plants, bending as the wind crosses them, the animals on their way through and butterflies. */
const Veld = () => {
  const plant = ([is, x, foot, w, flip]: (typeof VELD)[number], i: number) => (
    <img key={i} className="iw-veld__plant" src={pic(`sav-${is}`)} alt="" style={{ left: `${(x - w / 2) / 8.6}%`, top: `${(foot - w * 1.307) / 18.64}%`, width: `${w / 8.6}%`, scale: flip ? "-1 1" : undefined, ["--f" as string]: flip ? -1 : 1, animationDelay: `${(-5 + x / 300).toFixed(2)}s` }} />
  );
  return (
    <div className="iw-veld">
      {HOGS.map((w, i) => walker(w, i + 30))}
      {VELD.slice(0, 4).map(plant)}
      {CHEETAH.map((w, i) => walker(w, i + 40))}
      {VELD.slice(4).map((v, i) => plant(v, i + 4))}
      {[["#f2a03a", "#8a3d1c", 30, 78], ["#fff3cf", "#c98a3c", 62, 83], ["#e5743a", "#6b2c16", 80, 75]].map(([c, d, x, y], i) => (
        <svg key={i} className="iw-fly" viewBox="-24 -20 48 40" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-i * 3.7}s`, animationDuration: `${11 + i * 2}s` }}>
          {[1, -1].map((side) => (
            <g key={side} transform={`scale(${side} 1)`}>
              <g className="iw-fly__wing">
                <path d="M1 0C4 -16 20 -20 21 -10C21 -2 10 2 1 1ZM1 1C10 2 17 6 14 13C9 18 2 10 1 3Z" fill={c as string} stroke={d as string} strokeWidth="2" />
                <circle cx="15" cy="-9" r="2" fill={d as string} />
              </g>
            </g>
          ))}
          <path d="M0 -8V9" stroke="#3d2a1a" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      ))}
    </div>
  );
};
/** The animals out on the plains, in the scene behind the sheets, on a layer exactly over the picture: some walk by, behind the near
 *  tree; the lion sits on its rock, the hippo wallows and meerkats pop up behind the small rock. */
export const Herd = () => (
  <div className="iw-plains" aria-hidden>
    <svg className="iw-river" viewBox="0 0 860 1864">
      {Array.from({ length: 26 }, (_, i) => (
        <path key={i} className="iw-river__ripple" d="M-46 2Q-20 -7 4 -1T48 -2Q22 7 0 4T-46 2Z" fill={i % 3 === 2 ? "#3f8f9c" : "#f3fbe9"} style={{ ["--q" as string]: (((i * 0.618) % 1) * 1.3 - 0.65).toFixed(2), animationDelay: `${(-i * 13) / 26}s` }} />
      ))}
    </svg>
    {WALKERS.filter((w) => !w.near).map(walker)}
    <img className="iw-plains__near" src={pic("scene-savanna-front")} alt="" />
    <Animal is="lion" style={{ left: "1.5%", bottom: "33.1%", width: "17.5%" }} beat={0.3} />
    <Wading still foot={74.4} deep={42} width={16.5} style={{ ["--at" as string]: 43.6 }}>
      <Animal is="hippo" style={{ left: "43.6%", bottom: "25.6%", width: "16.5%" }} beat={2} />
    </Wading>
    <Animal is="meerkat" style={{ left: "19.2%", bottom: "28.9%", width: "5.6%" }} beat={0} />
    <Animal is="meerkat" style={{ left: "23.8%", bottom: "28.7%", width: "5%" }} beat={1.9} />
    {WALKERS.filter((w) => w.near).map((w, i) => walker(w, i + 20))}
    <Veld />
  </div>
);

/** A painted scene that stays still while its part of the page scrolls over it. */
export const Backdrop = ({ is, children }: { is: string; children?: ReactNode }) => (
  <div className="iw-bg" aria-hidden>
    <img src={pic(`scene-${is}`)} alt="" />
    {children}
  </div>
);

const SPARKS = ["#f7a83a", "#e2562a", "#f6d684", "#7eb869", "#fff3d2", "#5fc3cf"];
/** The answer to a yes: bright scraps and leaves thrown out of the savanna's sun. */
export function Eruption() {
  return (
    <div className="iw-erupt" aria-hidden>
      <div className="iw-erupt__at">
        {Array.from({ length: 64 }, (_, i) => {
          const a = ((i * 137.5) % 104) - 52, far = 24 + ((i * 29) % 34);
          return (
            <i
              key={i}
              style={
                {
                  "--x": (Math.sin((a * Math.PI) / 180) * far * 1.5).toFixed(1),
                  "--y": (Math.cos((a * Math.PI) / 180) * far * 1.35).toFixed(1),
                  "--r": `${(i * 97) % 720}deg`,
                  background: SPARKS[i % SPARKS.length],
                  borderRadius: i % 3 ? "2px" : "50% 0",
                  animationDelay: `${((i % 16) * 0.09).toFixed(2)}s`,
                } as CSSProperties
              }
            />
          );
        })}
      </div>
    </div>
  );
}
