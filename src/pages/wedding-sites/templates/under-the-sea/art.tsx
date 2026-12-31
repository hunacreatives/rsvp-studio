import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { bottleFoot, bottleNeck, bottleTop, letterFold, SHELLS, ART, CRAB, DRAWINGS, HERMIT, type Drawing } from "./drawings";
import { BACKDROP, LEDGES } from "./reef";
import SwayScene from "./SwayScene";
import { CLIMB, CLIMB_EASE, RISE } from "./swim";

// The scenery: an animal or plant, bubbles, light, the sky, the surface, the sea bed, the shells in the host's colours.

/** An animal or plant. move: how it keeps itself in the water (styles.ts: .us-a--<move>). drift: it also swims right
 *  across the page and round again ("r" to the right, "l" to the left), whether or not the guest is scrolling. */
export function Creature({ is, move = "bob", drift, flip, className = "", style }: { is: keyof typeof ART; move?: "glide" | "hover" | "bob" | "swim" | "sway" | "pulse" | "still"; drift?: "l" | "r"; flip?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <span className={`us-a us-a--${move}${drift ? ` us-drift us-drift--${drift}` : ""} ${className}`} style={style} aria-hidden>
      <Art of={DRAWINGS[is]} flip={flip} />
    </span>
  );
}
/** A drawing in the page itself, so its parts can move (drawings.ts: part). */
const Art = ({ of: { w, h, body }, flip }: { of: Drawing; flip?: boolean }) => <svg viewBox={`0 0 ${w} ${h}`} style={{ scale: flip ? "-1 1" : undefined, ["--blink" as string]: `${-((w * 7 + h * 3) % 53) / 10}s` } as CSSProperties} dangerouslySetInnerHTML={{ __html: body }} />;

/** When in the swim up (seconds) the middle of the screen is at y on the tall picture (hundredths of a screen). */
function passes(y: number) {
  const up = Math.min(1, Math.max(0, (RISE + 50 - y) / RISE));
  const curve = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const t = (lo + hi) / 2;
    if (curve(CLIMB_EASE[1], CLIMB_EASE[3], t) < up) lo = t;
    else hi = t;
  }
  return curve(CLIMB_EASE[0], CLIMB_EASE[2], lo) * CLIMB;
}

/** An animal on its way somewhere as the guest swims up past it: at x, y when it passes the middle of the screen, going
 *  across (and up) that many hundredths of the page's width a second. */
export function Swimmer({ x, y, w, across = 0, up = 0, tilt = 0, hazy, ...animal }: { is: keyof typeof ART; x: number; y: number; w: number; across?: number; up?: number; tilt?: number; hazy?: boolean; move?: "glide" | "hover" | "bob" | "swim" | "sway" | "pulse" | "still"; flip?: boolean }) {
  const t = passes(y);
  const go = (s: number) => `calc(${(across * s).toFixed(1)} * var(--us-vw)) calc(${(-up * s).toFixed(1)} * var(--us-vw))`;
  return (
    <span className={`us-a us-swimmer${hazy ? " us-hazy" : ""}`} style={{ left: `${x}%`, top: `calc(${y} * var(--us-sh))`, width: `${w}%`, rotate: `${tilt}deg`, ["--from" as string]: go(-t), ["--to" as string]: go(CLIMB - t) } as CSSProperties} aria-hidden>
      <Creature {...animal} />
    </span>
  );
}

/** A reef ledge at the side of the swim up, y down the tall picture; what's inside sits on it. */
export const Ledge = ({ is, y, w, right, children }: { is: keyof typeof LEDGES; y: number; w: number; right?: boolean; children?: ReactNode }) => (
  <div className="us-a us-ledge" style={{ [right ? "right" : "left"]: 0, top: `calc(${y} * var(--us-sh))`, width: `${w}%` }} aria-hidden>
    {children}
    <Art of={LEDGES[is]} flip={right} />
  </div>
);
/** One layer of the background: at y on the tall picture when it passes the middle of the screen, sliding at `speed`
 *  of the guest's own (under 1: further away, over 1: nearer). */
export const Depth = ({ is, y, speed, w = 100 }: { is: keyof typeof BACKDROP; y: number; speed: number; w?: number }) => (
  <img
    className={`us-depth us-depth--${is}`}
    src={BACKDROP[is]}
    alt=""
    decoding="async"
    style={{ top: `calc(${y} * var(--us-sh))`, width: `${w}%`, left: `${(100 - w) / 2}%`, ["--slide" as string]: `calc(${((1 - speed) * RISE).toFixed(1)} * var(--us-sh))` } as CSSProperties}
  />
);

// who, how wide and how high it goes (hundredths of the page's width), seconds after the first
const POD = [["dolphin", 44, 47, 0], ["dolphinTeal", 38, 32, 0.5], ["dolphinBaby", 25, 24, 0.95]] as const;
/** Three dolphins leap out of the water one after another, as the guest comes up beside them. */
const Leap = () => (
  <div className="us-leap" aria-hidden>
    {POD.map(([is, w, up, lag]) => (
      <div key={is} style={{ ["--size" as string]: w, ["--up" as string]: up, ["--lag" as string]: `${lag}s` } as CSSProperties}>
        <div className="us-leap__x">
          <div className="us-leap__y">
            <Creature is={is} move="still" className="us-leap__fish" />
          </div>
        </div>
        {[[9, 0], [84, 1]].map(([x, out]) => (
          <span key={x} className={`us-splash us-splash--${out ? "in" : "out"}`} style={{ left: `${x}%` }}>
            {[-46, -24, 0, 24, 46].map((r, i) => <i key={r} style={{ ["--a" as string]: `${r}deg`, ["--d" as string]: ([11, 15, 18, 14, 10][i] * w) / 44 } as CSSProperties} />)}
          </span>
        ))}
      </div>
    ))}
  </div>
);

/** True from the first time the element is on the screen. */
function useSeen() {
  const ref = useRef<HTMLSpanElement>(null);
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === "undefined") return setGo(true);
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      setGo(true);
      io.disconnect();
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return [ref, go] as const;
}

/** The stingray: up from under the screen, then round and round (and straight up, when the guest swims up). It always
 *  faces the guest and leans the way it's going, upright in the middle of each turn (styles.ts: us-ray-x, us-ray-y). */
export function RayRise({ className = "", style }: { className?: string; style?: CSSProperties }) {
  const [ref, go] = useSeen();
  return (
    <span ref={ref} className={`us-a us-rise${go ? " us-rise--go" : ""} ${className}`} style={style} aria-hidden>
      <span className="us-rise__in">
        <span className="us-rise__x">
          <span className="us-rise__y">
            <Creature is="ray" move="still" />
          </span>
        </span>
      </span>
    </span>
  );
}

/** A jellyfish swimming up from the foot of the screen, a push at a time, and out at the top; over and over.
 *  s: seconds from the foot to the top; at: how far up it is at the start (0 to 1). Still, it hangs near the top. */
export const Jelly = ({ s, at, style }: { s: number; at: number; style: CSSProperties }) => (
  <span className="us-a us-jelly" style={{ ...style, animationDuration: `${s}s`, animationDelay: `${-at * s}s` }} aria-hidden>
    <Creature is="jellyfish" move="pulse" />
  </span>
);

/** Legs that step, each a little after the one before it (styles.ts: us-step). */
function Legs({ of }: { of: readonly { x: number; y: number; d: string }[] }) {
  return of.map(({ x, y, d }, i) => <g key={i} className="us-leg" style={{ transformOrigin: `${x}px ${y}px` }} dangerouslySetInnerHTML={{ __html: d }} />);
}

/** The red crab: comes out from behind the left rock, small and far off, scuttles this way and that to the front,
 *  and goes off to the left; over and over. */
function RedCrab() {
  return (
    <div className="us-behind">
      <div className="us-crab">
        <svg viewBox="0 0 170 116">
          <ellipse cx="85" cy="108" rx="62" ry="6" fill="#16324f" opacity=".16" />
          <Legs of={CRAB.legs} />
          <g className="us-step-body">
            {CRAB.claws.map(({ x, y, d }, i) => <g key={i} className={`us-claw us-claw--${i ? "r" : "l"}`} style={{ transformOrigin: `${x}px ${y}px` }} dangerouslySetInnerHTML={{ __html: d }} />)}
            <g dangerouslySetInnerHTML={{ __html: CRAB.body }} />
          </g>
        </svg>
      </div>
    </div>
  );
}

/**
 * The two crabs. The hermit crab walks in from off the left, over the sand and up onto the front rock, rests,
 * and goes on off to the right; over and over.
 * .us-bed is laid exactly over the painted sea bed, so its feet are on the rock on every screen. They set off
 * when the rock comes into view; with no motion they are simply in their places.
 */
export function Crabs() {
  const [ref, go] = useSeen();
  return (
    <div className={`us-bed${go ? " us-bed--go" : ""}`} aria-hidden>
      <span ref={ref} className="us-bed__spot" />
      <RedCrab />
      <div className="us-hermit">
        <svg viewBox="0 0 190 150">
          <ellipse cx="104" cy="141" rx="62" ry="6" fill="#16324f" opacity=".2" />
          <Legs of={HERMIT.legs} />
          <g className="us-step-body">
            <g dangerouslySetInnerHTML={{ __html: HERMIT.body }} />
            <g className="us-hermit__claw" dangerouslySetInnerHTML={{ __html: HERMIT.claw }} />
          </g>
        </svg>
      </div>
    </div>
  );
}

// left %, size px, seconds to the top, how far into it at the start
const BUBBLES = [[6, 14, 13, 0.1], [17, 7, 10, 0.6], [31, 10, 15, 0.35], [48, 6, 11, 0.8], [63, 12, 14, 0.5], [78, 8, 10, 0.2], [90, 16, 16, 0.7], [96, 7, 12, 0.45],
  [11, 22, 15, 0.42], [24, 8, 11, 0.9], [38, 18, 14, 0.15], [44, 7, 10, 0.55], [55, 24, 16, 0.28], [70, 9, 12, 0.72], [84, 13, 13, 0.93], [93, 20, 15, 0.33], [3, 8, 11, 0.78], [60, 7, 10, 0.06]] as const;

// more of them, and bigger, for the opening
const MANY = [[5, 20, 11, 0.15], [13, 9, 8, 0.7], [21, 30, 14, 0.45], [29, 12, 9, 0.05], [36, 18, 12, 0.85], [43, 8, 8, 0.4], [50, 26, 13, 0.62], [57, 11, 9, 0.22], [64, 34, 15, 0.92], [71, 14, 10, 0.52], [78, 9, 8, 0.8], [84, 24, 12, 0.32], [90, 12, 9, 0.6], [95, 18, 13, 0.08],
  [8, 7, 9, 0.35], [17, 15, 12, 0.95], [25, 8, 10, 0.25], [33, 24, 14, 0.58], [40, 11, 10, 0.12], [47, 7, 9, 0.88], [54, 17, 12, 0.4], [61, 8, 10, 0.7], [68, 22, 14, 0.18], [75, 7, 9, 0.38], [81, 16, 12, 0.65], [87, 8, 10, 0.02], [93, 10, 11, 0.45], [2, 12, 10, 0.55]] as const;

/** Bubbles rising through the water. */
export function Bubbles({ many = false }: { many?: boolean }) {
  return (
    <div className="us-bubbles" aria-hidden>
      {(many ? MANY : BUBBLES).map(([x, s, t, at], i) => (
        <i key={i} style={{ left: `${x}%`, bottom: `${at * 80}%`, width: s, height: s, animationDuration: `${t}s`, animationDelay: `${-at * t}s` }} />
      ))}
    </div>
  );
}

/** Currents running across the water. rows: how far down each is (%), seconds to cross, opacity; every other one runs back. */
export const Currents = ({ rows }: { rows: readonly (readonly [number, number, number])[] }) => (
  <div className="us-currents" aria-hidden>
    {rows.map(([y, s, o], i) => (
      <i key={y} style={{ top: `${y}%`, opacity: o, animationDuration: `${s}s`, animationDirection: i % 2 ? "reverse" : undefined, animationDelay: `${-i * 3.7}s` }} />
    ))}
  </div>
);

/** Light coming down from the surface. */
export const Rays = () => (
  <div className="us-rays" aria-hidden>
    <i />
    <i />
    <i />
    <i />
  </div>
);

// painted by scripts/under-the-sea-chest.mjs: the boat, the clouds, the islands, the treasure chest
const PAINTED = "/event-templates/under-the-sea/";
const CLOUD = `${PAINTED}cloud.webp?v=10`;
const SHALLOWS = [[2, 13, 0.95], [44, 17, 0.75]] as const;
/** The sky, a boat, and the surface with the water under it (the first screen of the page, and where the opening comes up). */
export const Sky = ({ children, leap = false, boat, wide }: { children?: ReactNode; leap?: boolean; boat?: ReactNode; wide?: boolean }) => (
  <div className="us-sky" aria-hidden={boat ? undefined : true}>
    <span className="us-cloud us-cloud--a"><img src={CLOUD} alt="" /></span>
    <span className="us-cloud us-cloud--b"><img src={CLOUD} alt="" /></span>
    <span className="us-cloud us-cloud--c"><img src={CLOUD} alt="" /></span>
    <div className="us-surface">
      {wide ? (
        <span className="us-isles">
          <img src={`${PAINTED}isle-left.webp?v=1`} alt="" />
          <img src={`${PAINTED}isle-right.webp?v=1`} alt="" />
          <i />
        </span>
      ) : (
        <img className="us-far" src={`${PAINTED}far.webp?v=10`} alt="" />
      )}
      <span className="us-wave us-wave--back" />
      {boat === undefined ? <Creature is="boat" className="us-boat" /> : boat}
      {leap ? <Leap /> : null}
      <span className="us-wave us-wave--front" />
      <span className="us-water">
        <Currents rows={SHALLOWS} />
        {children}
      </span>
    </div>
  </div>
);

// The sea bed (736 x 1472), our own, painted by scripts/under-the-sea-chest.mjs (its name there: scene).
const SCENE = "/event-templates/under-the-sea/scene.webp?v=103";
// where in it the plants, the water and the sand are (painted with it)
const SWAY = "/event-templates/under-the-sea/sway.png?v=103";
/** The painted scene behind the page, and where the opening starts from. */
export const Scene = ({ className, sway }: { className: string; sway: boolean }) => (
  <div className={`us-paint ${className}`} aria-hidden>
    <img src={SCENE} alt="" decoding="async" />
    {sway ? <SwayScene picture={SCENE} map={SWAY} /> : null}
    {/* the same size and crop as the picture, so the seaweed stays rooted in it */}
    <svg viewBox="0 0 736 1472" preserveAspectRatio="xMidYMax slice">
      {/* the eel looks out of the cave, and goes back in */}
      <clipPath id="us-cave">
        <path d="M564 1023C558 938 570 852 616 844 664 840 676 932 670 1026Q616 1026 564 1023Z" />
      </clipPath>
      <g clipPath="url(#us-cave)">
        <g className="us-eel">
          <g transform="translate(578 876) scale(.92)" dangerouslySetInnerHTML={{ __html: DRAWINGS.eel.body }} />
        </g>
      </g>
      {WEEDS.map(([x, y, turn, bend, joints, k, tone], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
          <Joint n={0} of={joints} bend={bend} tone={tone} lag={i * 0.9} />
        </g>
      ))}
    </svg>
  </div>
);

// The red seaweed on the left (drawn here): root x and y on the picture, lean, curve per joint, joints, size, tone; the back ones first
const WEEDS: readonly (readonly [number, number, number, number, number, number, 0 | 1])[] = [
  [14, 830, 1, 0.1, 7, 0.95, 0],
  [8, 930, 13, 0.6, 8, 0.95, 0],
  [16, 1050, 1, 0.3, 14, 1.04, 1],
  [18, 1062, 14, 0.5, 6, 0.95, 0],
  [30, 1072, 28, 0.6, 3, 0.95, 1],
];
const WEED = [["#8a3a53", "#9d465e"], ["#a04059", "#b5526a"]];
/** One length of the stem with its two leaves, and the rest of the plant on its end: each turns a little after the
 *  one under it, so a bend travels up to the tip. */
function Joint({ n, of, bend, tone, lag }: { n: number; of: number; bend: number; tone: 0 | 1; lag: number }) {
  const [dark, light] = WEED[tone];
  const s = 1 - (n / of) * 0.42;
  const tip = n === of - 1;
  return (
    <g className="us-weed" style={{ animationDelay: `${(n * 0.32 - lag - 12).toFixed(2)}s` }}>
      <path d="M0 2V-44" stroke="#e58596" strokeWidth={5.5 * s} strokeLinecap="round" />
      {([-1, 1] as const).map((side) => (
        <g key={side} transform={`translate(0 ${side < 0 ? -8 : -26}) scale(${side * s} ${s}) rotate(36)`}>
          <path d="M0 0C-15-12-17-38 0-56 17-38 15-12 0 0z" fill={side < 0 ? dark : light} />
          <path d="M0-3V-40" stroke="#e58596" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ))}
      {tip ? (
        <g transform={`translate(0 -38) scale(${s})`}>
          <path d="M0 0C-14-12-15-36 0-54 15-36 14-12 0 0z" fill={light} />
          <path d="M0-2V-38" stroke="#e58596" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ) : (
        <g transform={`translate(0 -42) rotate(${bend})`}>
          <Joint n={n + 1} of={of} bend={bend} tone={tone} lag={lag} />
        </g>
      )}
    </g>
  );
}

const SMALL = /^(the|a|an|of|and|&|to|in|into|is|on|at|for|my|our|with)$/i;
const Sprig = () => (
  <svg viewBox="0 0 64 24">
    <path d="M2 14C16 9 36 9 60 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M14 11C15 4 21 1 27 1c0 6-5 10-13 10zM30 10c2-6 8-8 14-7-1 6-6 8-14 7zM20 11c1 6 6 9 12 9 0-6-4-9-12-9zM37 11c2 5 7 7 13 6-1-5-5-7-13-6z" fill="currentColor" />
  </svg>
);
/** The opening's title, set like a picture book's: a line for each big word, the little words small between two sprigs,
 *  the letters a touch uneven, as if painted by hand. A longer title just wraps. */
export function Lettering({ text }: { text: string }) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const big = words.filter((w) => !SMALL.test(w)).length;
  if (!big || big > 2 || words.length > 4) return <span className="us-lettering us-lettering--wrap">{text}</span>;
  return (
    <span className="us-lettering">
      {words.map((w, k) => {
        const small = SMALL.test(w);
        return (
          <span key={k} className={small ? "us-lettering__small" : undefined} style={small ? undefined : ({ ["--s" as string]: Math.min(28, 111 / w.length).toFixed(1) } as CSSProperties)}>
            {small ? <Sprig /> : null}
            {small ? w : [...w].map((c, n) => <i key={n} style={{ rotate: `${[-2, 1.2, -0.8, 1.6, -1.2][n % 5]}deg`, translate: `0 ${[0, 0.018, -0.014, 0.012, -0.02][n % 5]}em` }}>{c}</i>)}
            {small ? <Sprig /> : null}
          </span>
        );
      })}
    </span>
  );
}

// left %, width (hundredths of the page's width), seconds to go down, how far down it is at the start, which shell, and where it lands (hundredths of a screen)
const SINKING: Record<"reef" | "page" | "shallow" | "sand", readonly (readonly number[])[]> = {
  reef: [[16, 12, 15, 0.3, 3], [64, 13, 14, 0.62, 2], [82, 9, 16, 0.08, 1]],
  page: [[7, 12, 16, 0.2, 0], [83, 12, 18, 0.7, 4]],
  shallow: [[74, 10, 11, 0.4, 0]],
  sand: [[28, 13, 14, 0.1, 4, 80], [57, 12, 17, 0.6, 0, 77]],
};
/** Shells sinking through the water, rocking as they go; on the sea bed ("sand") they come to rest for a while. */
export const Shells = ({ is }: { is: keyof typeof SINKING }) => (
  <div className={`us-shells us-shells--${is}`} aria-hidden>
    {SINKING[is].map(([x, w, s, from, kind, to], i) => {
      const time = { animationDuration: `${s}s`, animationDelay: `${-from * s}s` };
      const { body } = SHELLS[kind];
      return (
        <span key={i} style={{ left: `${x}%`, width: `calc(${w} * var(--us-vw))`, ...(to ? { ["--to" as string]: `calc(${to} * var(--us-sh))` } : {}), ...time }}>
          <svg viewBox="0 0 80 80" style={to ? time : { animationDelay: `${-i * 0.7}s` }} dangerouslySetInnerHTML={{ __html: body }} />
        </span>
      );
    })}
  </div>
);

const WOOD_DARK = "#a8713f";
/** The little sailing boat of the first screen: the words (children) are on its sail, the buttons over its side. */
export const Dinghy = ({ children, buttons, flag }: { children: ReactNode; buttons?: ReactNode; flag?: number }) => (
  <div className="us-dinghy">
    <div className="us-dinghy__in">
      <img className="us-dinghy__hull us-dinghy__hull--in" src={`${PAINTED}hull-back.webp?v=10`} alt="" />
      <span className="us-dinghy__mast" aria-hidden />
      <svg className="us-dinghy__flag" viewBox="0 0 96 66" aria-hidden>
        <path d="M0 1C30 5 62 18 95 32 64 42 32 56 0 65z" fill="var(--us-coral)" />
        <path d="M0 1 11 2.700V61.700L0 65z" fill="#f7bf45" />
        <path d="M0 65C32 56 64 42 95 32 62 38 30 46 0 52z" fill="#12384c" opacity=".16" />
        <path d="M22 12q16 3 30 9" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity=".35" />
        {flag ? <text x="32" y={flag > 9 ? 44 : 47} textAnchor="middle" fontSize={flag > 9 ? 30 : 40} fill="#fff6e6">{flag}</text> : null}
      </svg>
      <div className="us-sail">
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden>
          <clipPath id="us-clip-sail"><path d="M3 62C94 58 190 40 272 6 283 0 288 4 289 14 299 128 301 262 294 376 293 386 288 389 280 390 200 401 94 401 12 393 5 392 2 388 2 380z" /></clipPath>
          <image href={`${PAINTED}sail.webp?v=10`} width="300" height="400" preserveAspectRatio="none" />
          <g clipPath="url(#us-clip-sail)">
            <path d="M0 357q150 14 300-6v60H0z" fill="var(--us-coral)" />
            <path d="M14 372q60 6 120 5" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".28" vectorEffect="non-scaling-stroke" />
          </g>
          <path d="M-8 394C94 404 200 404 304 388" fill="none" stroke={WOOD_DARK} strokeWidth="9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d="M-7 392.500C94 402.500 200 402.500 303 386.500" fill="none" stroke="#dba974" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d="M-9 74H7M-9 126H7M-9 178H7M-9 230H7M-9 282H7M-9 334H7M-9 378H7" stroke="#1b4a60" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="us-sail__words">{children}</div>
      </div>
      <div className="us-dinghy__deck">{buttons}</div>
      <img className="us-dinghy__hull" src={`${PAINTED}hull.webp?v=10`} alt="" />
    </div>
  </div>
);

/** A painted scallop in one colour (what to wear): a shell in greys, over the colour. */
export const TintShell = ({ color }: { color: string }) => <i className="us-tshell" style={{ ["--tint" as string]: color }} aria-hidden />;

/** The corked bottle the note stands in: the glass behind the letter; the cork, the sand and the light in front of it, and an octopus holding on. */
export function LetterBottle() {
  return (
    <span className="us-bottle" aria-hidden>
      <span className="us-bottle__glass">
        <span className="us-bottle__side" />
        <span className="us-bottle__top"><Art of={bottleTop} /></span>
        <span className="us-bottle__foot"><Art of={bottleFoot} /></span>
      </span>
      <span className="us-bottle__front">
        <span className="us-bottle__top"><Art of={bottleNeck} /></span>
        <img className="us-bottle__foot" src={`${PAINTED}bottle-sand.webp?v=13`} alt="" loading="lazy" />
        <span className="us-bottle__fold"><Art of={letterFold} /></span>
        <i className="us-bottle__shine" />
        <Creature is="octopus" move="still" className="us-bottle__pal" />
      </span>
    </span>
  );
}

// where the gold and pearls catch the light, on the chest's 390 x 440: x, y, how big
const GLINTS = [[42, 422, 17], [74, 429, 11], [97, 428, 9], [258, 427, 14], [286, 430, 8], [342, 424, 18], [118, 276, 13], [172, 268, 16], [236, 262, 15], [303, 287, 14], [146, 318, 8], [214, 308, 8]] as const;
/** Little stars of light over a picture (of: its size). */
const Glints = ({ at, of }: { at: readonly (readonly [number, number, number])[]; of: [number, number] }) => at.map(([x, y, w], n) => (
  <svg key={n} viewBox="-12 -12 24 24" style={{ left: `${((x / of[0]) * 100).toFixed(1)}%`, top: `${((y / of[1]) * 100).toFixed(1)}%`, width: `${((w * 200) / of[0]).toFixed(1)}%`, animationDelay: `${((n * 7) % 12) * -0.3}s` }}>
    <circle r="7" fill="#fff3b8" opacity=".45" />
    <path d="M0-12Q1.400-1.400 12 0 1.400 1.400 0 12-1.400 1.400-12 0-1.400-1.400 0-12z" fill="#fff" />
  </svg>
));
/** The treasure chest, open on the sand: what's inside stands up out of the gold (painted by scripts/under-the-sea-chest.mjs). */
export const Chest = ({ children }: { children: ReactNode }) => (
  <>
    <img className="us-hoard__plant us-hoard__plant--coral" src={`${PAINTED}coral.webp?v=10`} alt="" loading="lazy" />
    <img className="us-hoard__plant us-hoard__plant--weed" src={`${PAINTED}weed.webp?v=11`} alt="" loading="lazy" />
    <img className="us-hoard__part" src={`${PAINTED}chest-back.webp?v=10`} alt="" loading="lazy" />
    {children}
    <img className="us-hoard__part us-hoard__front" src={`${PAINTED}chest-front.webp?v=10`} alt="" loading="lazy" />
    <span className="us-glints" aria-hidden>
      <Glints at={GLINTS} of={[390, 440]} />
    </span>
  </>
);

// on the gifts' picture, 1014 x 325: the two diamonds, the coins (x, y, across, down, turn), and where they twinkle
const GEMS = ["M323 173 341 153 370 152 386 173 353 212z", "M670 182 684 161 711 160 725 182 697 213z"];
const COINS = [[124, 266, 27, 15, 8], [453, 261, 28, 16, -12], [737, 269, 26, 15, 10], [334, 204, 18, 17, 0], [382, 204, 36, 12, 0], [440, 193, 22, 12, -8], [622, 200, 24, 14, 10], [600, 214, 22, 10, 0], [645, 208, 22, 17, 0], [672, 210, 26, 18, 0], [714, 209, 24, 19, 0]];
const LOOT = [[337, 163, 34], [711, 170, 32], [112, 260, 26], [466, 254, 27], [748, 262, 24], [328, 197, 20], [434, 188, 21], [728, 203, 23], [652, 203, 18], [372, 182, 20], [686, 192, 18], [614, 194, 19], [518, 100, 18], [604, 105, 17]] as const;
/** The gifts on the sand (painted by scripts/under-the-sea-chest.mjs): a light passes over the gold and the diamonds, and they twinkle. */
export const Loot = () => (
  <span className="us-gold" aria-hidden>
    <svg className="us-gold__light" viewBox="0 0 1014 325">
      <linearGradient id="us-gold-band">
        <stop stopColor="#fffbe0" stopOpacity="0" />
        <stop offset=".5" stopColor="#fffbe0" stopOpacity=".72" />
        <stop offset="1" stopColor="#fffbe0" stopOpacity="0" />
      </linearGradient>
      <clipPath id="us-gold-clip">
        {GEMS.map((d) => <path key={d} d={d} />)}
        {COINS.map(([x, y, a, b, t]) => <ellipse key={x} rx={a} ry={b} transform={`translate(${x} ${y}) rotate(${t})`} />)}
      </clipPath>
      <g clipPath="url(#us-gold-clip)">
        <path className="us-gold__band" d="M-150 0H-50L-130 325H-230z" fill="url(#us-gold-band)" />
      </g>
    </svg>
    <span className="us-glints">
      <Glints at={LOOT} of={[1014, 325]} />
    </span>
  </span>
);

/** The anchor that shows the way down, hung from the countdown's rope (rope: there is one to hang from). */
export const Anchor = ({ rope }: { rope: boolean }) => (
  <span className="us-anchor" aria-hidden>
    {rope ? <i /> : null}
    <svg viewBox="-34 -34 68 72">
      <g fill="none" stroke="#1b4a60" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
        <circle cy="-24" r="6.6" strokeWidth="5" />
        <path d="M0-16V30M-13-5H13" />
        <path d="M-24 12C-22 30-10 34 0 35 10 34 22 30 24 12" />
      </g>
      <path d="M-32 17l7-16 12 12zM32 17l-7-16-12 12z" fill="#1b4a60" />
    </svg>
  </span>
);

// The lower sections are the reef itself (painted, styles.ts: the lower sections)
export const Outfits = () => (
  <span className="us-outfits" aria-hidden>
    {[1, 2, 3].map((n) => (
      <img key={n} src={`${PAINTED}wear-${n}.webp?v=1`} alt="" loading="lazy" />
    ))}
  </span>
);
/** the oyster on the sand over the gifts */
export const Oyster = () => (
  <span className="us-oyster" aria-hidden>
    <img src={`${PAINTED}oyster.webp?v=12`} alt="" loading="lazy" />
  </span>
);
