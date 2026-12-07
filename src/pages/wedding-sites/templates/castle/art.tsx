import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { C } from "./colors";

// Castle's artwork, painted in code: pen and watercolour, like a stationer's illustration.
// Every piece is SVG drawn in two passes: a loose wash (the shared `cs-wash` filter: a
// wobbling edge, pigment pooling at the rim, paper granulation) and a fine sepia-gold pen line
// over it, a hair off register. No image files, so it's sharp on any screen and light to load.
//
// Colours are the design's own (baby pink, ivory, champagne, matte antique gold); the motif
// colours tint the dress-code sketches and bows. The colours themselves are in colors.ts.

/** The shared filters, once per page: the watercolour wash and the pen line. */
export function WatercolorDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }} aria-hidden focusable="false">
      <defs>
        <filter id="cs-wash" x="-8%" y="-8%" width="116%" height="116%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="3" seed="4" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="7" xChannelSelector="R" yChannelSelector="G" result="shape" />
          <feGaussianBlur in="shape" stdDeviation=".7" result="soft" />
          {/* pigment granulation: the wash thins and thickens across the paper */}
          <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="9" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .55 0 0 0 .62" result="grainA" />
          <feComposite in="soft" in2="grainA" operator="in" result="grained" />
          {/* the rim: pigment pools where the wash dried */}
          <feMorphology in="soft" operator="erode" radius="1.4" result="inner" />
          <feComposite in="soft" in2="inner" operator="out" result="edge" />
          <feComponentTransfer in="edge" result="edgeDark">
            <feFuncR type="linear" slope=".84" />
            <feFuncG type="linear" slope=".8" />
            <feFuncB type="linear" slope=".82" />
            <feFuncA type="linear" slope=".5" />
          </feComponentTransfer>
          <feGaussianBlur in="edgeDark" stdDeviation=".5" result="rim" />
          <feMerge>
            <feMergeNode in="grained" />
            <feMergeNode in="rim" />
          </feMerge>
        </filter>
        <filter id="cs-pen" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="cs-bloom" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>
    </svg>
  );
}

const WASH = "url(#cs-wash)";
const PEN = "url(#cs-pen)";

/** A little seeded random, so every drawing comes out the same each time. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------- the castle

type TowerSpec = { cx: number; top: number; bottom: number; w: number; roof: number; windows?: number; flag?: boolean; pale?: boolean };

const cone = (cx: number, top: number, w: number, h: number) => {
  const l = cx - w / 2 - 5, r = cx + w / 2 + 5;
  return `M${l} ${top}Q${cx - w * 0.16} ${top - h * 0.42} ${cx} ${top - h}Q${cx + w * 0.16} ${top - h * 0.42} ${r} ${top}Z`;
};
const archWin = (x: number, y: number, w: number, h: number) => `M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z`;

function Tower({ cx, top, bottom, w, roof, windows = 1, flag = false, pale = false }: TowerSpec) {
  const x = cx - w / 2;
  const wins: ReactNode[] = [];
  for (let i = 0; i < windows; i++) {
    const ww = Math.max(5, w * 0.2), wh = ww * 2;
    const wy = top + 18 + i * (wh + 16);
    if (wy + wh > bottom - 10) break;
    wins.push(<path key={i} d={archWin(cx - ww / 2, wy, ww, wh)} />);
  }
  const op = pale ? 0.55 : 1;
  return (
    <g opacity={op}>
      <g filter={WASH}>
        <rect x={x} y={top} width={w} height={bottom - top} fill={C.wall} />
        <rect x={cx + w * 0.1} y={top} width={w * 0.4} height={bottom - top} fill={C.wallSh} opacity=".75" />
        <path d={cone(cx, top, w, roof)} fill={C.roof} />
        <path d={`M${cx} ${top - roof}Q${cx + w * 0.16} ${top - roof * 0.42} ${cx + w / 2 + 5} ${top}H${cx + 2}Z`} fill={C.roofSh} opacity=".55" />
        <rect x={x - 3} y={top - 1} width={w + 6} height="5" fill={C.champagne} />
        <g fill={C.pinkDp} opacity=".8">{wins}</g>
      </g>
      <g filter={PEN} fill="none" stroke={C.pen} strokeWidth=".9" strokeLinejoin="round" opacity=".62">
        <path d={`M${x} ${bottom}V${top}H${x + w}V${bottom}`} />
        <path d={cone(cx, top, w, roof)} />
        <g strokeWidth=".7">{wins}</g>
        {flag ? (
          <>
            <path d={`M${cx} ${top - roof}V${top - roof - 22}`} />
            <path d={`M${cx} ${top - roof - 22}Q${cx + 10} ${top - roof - 20} ${cx + 18} ${top - roof - 17}Q${cx + 10} ${top - roof - 14} ${cx} ${top - roof - 12}`} fill={C.rose} fillOpacity=".7" />
          </>
        ) : null}
      </g>
    </g>
  );
}

function Wall({ x0, x1, top, bottom }: { x0: number; x1: number; top: number; bottom: number }) {
  // crenellations along the top
  let d = `M${x0} ${bottom}V${top}`;
  const n = Math.max(3, Math.round((x1 - x0) / 13));
  const step = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * step;
    d += i % 2 ? `H${a + step}` : `V${top - 7}H${a + step}V${top}`;
  }
  d += `V${bottom}Z`;
  const wins: ReactNode[] = [];
  const count = Math.floor((x1 - x0) / 26);
  for (let i = 0; i < count; i++) wins.push(<path key={i} d={archWin(x0 + 9 + i * 26, top + 22, 8, 16)} />);
  return (
    <g>
      <g filter={WASH}>
        <path d={d} fill={C.wall} />
        <rect x={x0} y={bottom - (bottom - top) * 0.45} width={x1 - x0} height={(bottom - top) * 0.45} fill={C.wallSh} opacity=".45" />
        <g fill={C.pinkDp} opacity=".75">{wins}</g>
      </g>
      <g filter={PEN} fill="none" stroke={C.pen} strokeWidth=".85" opacity=".55">
        <path d={d} />
        <g strokeWidth=".65">{wins}</g>
      </g>
    </g>
  );
}

/** The palace: a central keep with its tall spire, two wings, flanking towers, floating on mist. */
export function Castle({ className = "", style, mist = C.ivory }: { className?: string; style?: CSSProperties; /** the colour the mist fades into (the page behind), or false for none */ mist?: string | false }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={`cs-castle ${className}`} style={style} viewBox="0 0 600 430" aria-hidden focusable="false">
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="58%" r="55%">
          <stop offset="0" stopColor="#fff" stopOpacity=".9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {/* the hills and the mist fade out towards the sides, so the drawing has no edges */}
        <linearGradient id={`${id}-sides`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".22" stopColor="#fff" />
          <stop offset=".78" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-fade`} maskUnits="userSpaceOnUse" x="-20" y="0" width="640" height="440">
          <rect x="0" y="0" width="600" height="440" fill={`url(#${id}-sides)`} />
        </mask>
        <linearGradient id={`${id}-mist`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mist || C.ivory} stopOpacity="0" />
          <stop offset=".55" stopColor={mist || C.ivory} stopOpacity=".92" />
          <stop offset="1" stopColor={mist || C.ivory} />
        </linearGradient>
      </defs>
      <ellipse cx="300" cy="250" rx="300" ry="170" fill={`url(#${id}-glow)`} />
      {/* far hills */}
      <g mask={`url(#${id}-fade)`}>
        <path d="M0 360C70 330 130 318 200 330C260 340 330 322 400 318C480 314 540 330 600 345V430H0Z" fill={C.pink} opacity=".55" filter={WASH} />
      </g>
      {/* far towers, paler, behind */}
      <Tower cx={208} top={200} bottom={380} w={22} roof={70} pale />
      <Tower cx={392} top={196} bottom={380} w={22} roof={74} pale />
      <Tower cx={346} top={150} bottom={380} w={20} roof={64} pale flag />
      {/* outer towers */}
      <Tower cx={92} top={268} bottom={392} w={32} roof={62} flag />
      <Tower cx={508} top={268} bottom={392} w={32} roof={62} flag />
      {/* wings */}
      <Wall x0={108} x1={240} top={292} bottom={392} />
      <Wall x0={360} x1={492} top={292} bottom={392} />
      {/* flanking towers */}
      <Tower cx={176} top={210} bottom={392} w={46} roof={92} windows={3} flag />
      <Tower cx={424} top={210} bottom={392} w={46} roof={92} windows={3} flag />
      {/* the keep */}
      <Wall x0={232} x1={368} top={238} bottom={392} />
      <Tower cx={262} top={178} bottom={300} w={26} roof={58} />
      <Tower cx={338} top={178} bottom={300} w={26} roof={58} />
      <Tower cx={300} top={128} bottom={300} w={54} roof={112} windows={3} flag />
      {/* the gate, a balcony line and a rose window */}
      <g filter={WASH}>
        <path d={archWin(284, 336, 32, 56)} fill={C.roseDp} opacity=".5" />
        <circle cx="300" cy="268" r="11" fill={C.pinkDp} opacity=".8" />
      </g>
      <g filter={PEN} fill="none" stroke={C.pen} strokeWidth=".9" opacity=".65">
        <path d={archWin(284, 336, 32, 56)} />
        <circle cx="300" cy="268" r="11" />
        <path d="M289 268H311M300 257V279" strokeWidth=".6" />
        <path d="M244 318H356" strokeDasharray="2 3" strokeWidth=".7" />
      </g>
      {mist ? (
        <>
          <g filter="url(#cs-bloom)" opacity=".9">
            <ellipse cx="120" cy="398" rx="150" ry="26" fill="#fff" />
            <ellipse cx="320" cy="404" rx="190" ry="30" fill="#fff" />
            <ellipse cx="510" cy="396" rx="140" ry="24" fill="#fff" />
          </g>
          <rect x="0" y="370" width="600" height="60" fill={`url(#${id}-mist)`} mask={`url(#${id}-fade)`} />
        </>
      ) : null}
    </svg>
  );
}

// ---------------------------------------------------------------- flowers

function Rose({ x, y, r, tint = C.pinkDp, deep = C.rose, seed = 1 }: { x: number; y: number; r: number; tint?: string; deep?: string; seed?: number }) {
  const rand = rng(seed);
  const outer = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * 360 + rand() * 20;
    return <ellipse key={`o${i}`} cx={x} cy={y - r * 0.42} rx={r * 0.52} ry={r * 0.46} transform={`rotate(${a} ${x} ${y})`} fill={tint} opacity=".62" />;
  });
  const inner = Array.from({ length: 4 }, (_, i) => {
    const a = (i / 4) * 360 + 30 + rand() * 25;
    return <ellipse key={`i${i}`} cx={x} cy={y - r * 0.22} rx={r * 0.32} ry={r * 0.28} transform={`rotate(${a} ${x} ${y})`} fill={deep} opacity=".32" />;
  });
  // the heart of the rose: a loose spiral
  let spiral = "";
  for (let t = 0; t <= 14; t++) {
    const a = t * 0.72, rr = r * 0.05 + t * r * 0.022;
    spiral += `${t ? "L" : "M"}${(x + rr * Math.cos(a)).toFixed(1)} ${(y + rr * Math.sin(a)).toFixed(1)}`;
  }
  return (
    <g>
      <g filter={WASH}>
        {outer}
        {inner}
        <circle cx={x} cy={y} r={r * 0.2} fill={deep} opacity=".45" />
      </g>
      <g filter={PEN} fill="none" stroke={C.roseDp} strokeWidth=".8" opacity=".5">
        <path d={spiral} />
        <path d={`M${x - r * 0.62} ${y - r * 0.1}Q${x - r * 0.5} ${y - r * 0.72} ${x} ${y - r * 0.78}Q${x + r * 0.58} ${y - r * 0.66} ${x + r * 0.66} ${y - r * 0.05}`} />
      </g>
    </g>
  );
}

function Leaf({ x, y, len, angle, tint = C.sage }: { x: number; y: number; len: number; angle: number; tint?: string }) {
  const d = `M0 0Q${len * 0.45} ${-len * 0.3} ${len} 0Q${len * 0.45} ${len * 0.3} 0 0Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d={d} fill={tint} opacity=".7" filter={WASH} />
      <path d={`M2 0Q${len * 0.5} ${-len * 0.04} ${len * 0.92} 0`} fill="none" stroke={C.sageDp} strokeWidth=".7" opacity=".55" />
    </g>
  );
}

function Bud({ x, y, angle, size = 9 }: { x: number; y: number; angle: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d={`M0 0Q${size * 1.6} ${-size * 0.4} ${size * 2.2} 0`} fill="none" stroke={C.sageDp} strokeWidth=".8" opacity=".6" />
      <ellipse cx={size * 2.6} cy="0" rx={size * 0.75} ry={size * 0.55} fill={C.pinkDp} opacity=".75" filter={WASH} />
      <path d={`M${size * 2} ${-size * 0.4}Q${size * 2.5} 0 ${size * 2} ${size * 0.4}`} fill="none" stroke={C.sageDp} strokeWidth=".8" opacity=".6" />
    </g>
  );
}

/** Baby's breath: tiny white florets on hair-fine stems. */
function Breath({ x, y, angle, seed }: { x: number; y: number; angle: number; seed: number }) {
  const rand = rng(seed);
  const pts = Array.from({ length: 9 }, () => [10 + rand() * 34, (rand() - 0.5) * 26] as const);
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} opacity=".85">
      <g fill="none" stroke={C.sageDp} strokeWidth=".5" opacity=".55">
        {pts.map(([px, py], i) => (
          <path key={i} d={`M0 0Q${px * 0.5} ${py * 0.2} ${px} ${py}`} />
        ))}
      </g>
      {pts.map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r={1.6 + (i % 3) * 0.5} fill="#fff" stroke={C.pinkDp} strokeWidth=".5" />
      ))}
    </g>
  );
}

/**
 * A floral spray for a corner or the foot of a frame: three roses, leaves, buds and baby's
 * breath, leaning up and to the right (mirror it with CSS for the other side).
 */
export function FloralSpray({ className = "", style, seed = 1 }: { className?: string; style?: CSSProperties; seed?: number }) {
  return (
    <svg className={`cs-spray ${className}`} style={style} viewBox="0 0 300 200" aria-hidden focusable="false">
      <Leaf x={120} y={130} len={70} angle={-150} />
      <Leaf x={130} y={120} len={64} angle={-115} tint="#c6ccb4" />
      <Leaf x={150} y={128} len={80} angle={-28} />
      <Leaf x={140} y={140} len={62} angle={12} tint="#c6ccb4" />
      <Leaf x={110} y={146} len={58} angle={170} />
      <Breath x={150} y={118} angle={-60} seed={seed + 3} />
      <Breath x={112} y={134} angle={-170} seed={seed + 5} />
      <Breath x={168} y={132} angle={-8} seed={seed + 7} />
      <Bud x={160} y={112} angle={-48} />
      <Bud x={102} y={128} angle={-160} size={8} />
      <Rose x={128} y={134} r={34} seed={seed} />
      <Rose x={176} y={122} r={24} tint={C.pink} seed={seed + 1} />
      <Rose x={92} y={150} r={20} tint={C.champagne} deep={C.gold} seed={seed + 2} />
    </svg>
  );
}

// ---------------------------------------------------------------- small motifs

/** A satin bow with two tails. */
export function Bow({ className = "", style, tint = C.pinkDp }: { className?: string; style?: CSSProperties; tint?: string }) {
  const L = "M100 58C78 22 30 18 26 46C22 72 66 80 100 62Z";
  const R = "M100 58C122 22 170 18 174 46C178 72 134 80 100 62Z";
  const TL = "M96 66C88 92 74 112 58 134L70 130L75 142C90 116 98 92 104 68Z";
  const TR = "M104 66C112 92 126 112 142 134L130 130L125 142C110 116 102 92 96 68Z";
  return (
    <svg className={`cs-bow ${className}`} style={style} viewBox="0 0 200 150" aria-hidden focusable="false">
      <g filter={WASH}>
        <path d={TL} fill={tint} opacity=".85" />
        <path d={TR} fill={tint} opacity=".75" />
        <path d={L} fill={tint} opacity=".9" />
        <path d={R} fill={tint} opacity=".8" />
        <path d="M44 44C56 36 78 42 92 56" fill="none" stroke="#fff" strokeWidth="4" opacity=".55" />
        <path d="M156 44C144 36 122 42 108 56" fill="none" stroke="#000" strokeWidth="5" opacity=".06" />
        <ellipse cx="100" cy="61" rx="11" ry="10" fill={tint} />
      </g>
      <g filter={PEN} fill="none" stroke={C.pen} strokeWidth="1" opacity=".55" strokeLinejoin="round">
        <path d={L} />
        <path d={R} />
        <path d={TL} />
        <path d={TR} />
        <ellipse cx="100" cy="61" rx="11" ry="10" />
        <path d="M40 50C55 46 72 52 88 60M160 50C145 46 128 52 112 60" strokeWidth=".6" />
      </g>
    </svg>
  );
}

/** A butterfly, its wings beating gently (CSS: .cs-fly). */
export function Butterfly({ className = "", style, tint = C.pinkDp }: { className?: string; style?: CSSProperties; tint?: string }) {
  return (
    <span className={`cs-fly ${className}`} style={style} aria-hidden>
      <svg viewBox="0 0 60 50" focusable="false">
        <g className="cs-fly__l">
          <path d="M29 24C20 6 6 4 5 14C4 22 16 26 29 25Z" fill={tint} opacity=".8" filter={WASH} />
          <path d="M29 26C18 28 10 36 14 42C18 47 26 38 29 28Z" fill={C.champagne} opacity=".85" filter={WASH} />
          <path d="M29 24C20 6 6 4 5 14C4 22 16 26 29 25ZM29 26C18 28 10 36 14 42C18 47 26 38 29 28Z" fill="none" stroke={C.gold} strokeWidth=".7" opacity=".7" />
        </g>
        <g className="cs-fly__r">
          <path d="M31 24C40 6 54 4 55 14C56 22 44 26 31 25Z" fill={tint} opacity=".8" filter={WASH} />
          <path d="M31 26C42 28 50 36 46 42C42 47 34 38 31 28Z" fill={C.champagne} opacity=".85" filter={WASH} />
          <path d="M31 24C40 6 54 4 55 14C56 22 44 26 31 25ZM31 26C42 28 50 36 46 42C42 47 34 38 31 28Z" fill="none" stroke={C.gold} strokeWidth=".7" opacity=".7" />
        </g>
        <path d="M30 18V36M30 18C28 12 25 9 22 8M30 18C32 12 35 9 38 8" fill="none" stroke={C.pen} strokeWidth=".9" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/** A four-pointed sparkle in matte gold (twinkles: .cs-spark). */
export function Sparkle({ className = "", style, size = 12 }: { className?: string; style?: CSSProperties; size?: number }) {
  return (
    <svg className={`cs-spark ${className}`} style={{ width: size, height: size, ...style }} viewBox="-6 -6 12 12" aria-hidden focusable="false">
      <path d="M0 -6C.7 -1.2 1.2 -.7 6 0C1.2 .7 .7 1.2 0 6C-.7 1.2 -1.2 .7 -6 0C-1.2 -.7 -.7 -1.2 0 -6Z" fill={C.gold} opacity=".75" />
    </svg>
  );
}

/** A fine crown in gold line, for dividers and the reply. */
export function Crown({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg className={`cs-crown ${className}`} style={style} viewBox="0 0 60 40" aria-hidden focusable="false">
      <g fill="none" stroke={C.gold} strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round">
        <path d="M10 32L7 12L19 22L30 6L41 22L53 12L50 32Z" />
        <path d="M10 36H50" />
        <path d="M14 27H46" strokeWidth=".6" opacity=".7" />
      </g>
      <g fill={C.gold}>
        <circle cx="7" cy="11" r="1.8" />
        <circle cx="30" cy="5" r="2" />
        <circle cx="53" cy="11" r="1.8" />
      </g>
      <circle cx="30" cy="22" r="2.4" fill={C.pinkDp} stroke={C.gold} strokeWidth=".6" />
    </svg>
  );
}

/** A rule with a crown in the middle. */
export function CrownRule({ className = "" }: { className?: string }) {
  return (
    <div className={`cs-rule ${className}`} aria-hidden>
      <i />
      <Crown />
      <i />
    </div>
  );
}

/** A painted edge where a pink section meets an ivory one (`flip` for the bottom edge). */
export function WashEdge({ flip = false, tint = C.pinkLt }: { flip?: boolean; tint?: string }) {
  return (
    <svg className={`cs-edge${flip ? " cs-edge--bottom" : ""}`} viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden focusable="false">
      <path d="M-40 90V34C90 18 170 40 260 30C360 18 430 42 540 32C650 20 720 40 820 30C920 20 1010 42 1100 28C1140 22 1175 26 1240 30V90Z" fill={tint} filter={WASH} />
    </svg>
  );
}

// ---------------------------------------------------------------- the photo's stand-in

/**
 * In the frame until her photo is added: a tiara on a satin cushion in soft window light.
 */
export function TiaraVignette({ className = "" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={`cs-vignette ${className}`} viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden focusable="false">
      <defs>
        <radialGradient id={`${id}-light`} cx="38%" cy="22%" r="85%">
          <stop offset="0" stopColor="#fffaf6" />
          <stop offset=".5" stopColor={C.pinkLt} />
          <stop offset="1" stopColor={C.pink} />
        </radialGradient>
      </defs>
      <rect width="300" height="400" fill={`url(#${id}-light)`} />
      {/* a window's light falling across the wall */}
      <g opacity=".5" filter="url(#cs-bloom)">
        <path d="M40 30H120V150H40Z M130 30H210V150H130Z" fill="#fff" />
      </g>
      {/* the cushion */}
      <g filter={WASH}>
        <path d="M58 300C52 270 80 256 150 256C220 256 248 270 242 300C238 326 210 334 150 334C90 334 62 326 58 300Z" fill={C.pinkDp} opacity=".85" />
        <path d="M70 296C80 278 120 272 150 272C188 272 222 280 230 296" fill="none" stroke="#fff" strokeWidth="6" opacity=".45" />
        <path d="M62 310C90 328 210 328 238 310" fill="none" stroke={C.roseDp} strokeWidth="5" opacity=".2" />
      </g>
      <g filter={PEN} fill="none" stroke={C.pen} strokeWidth=".9" opacity=".55">
        <path d="M58 300C52 270 80 256 150 256C220 256 248 270 242 300C238 326 210 334 150 334C90 334 62 326 58 300Z" />
        <path d="M150 262L150 330M100 266Q106 296 100 326M200 266Q194 296 200 326" strokeWidth=".5" opacity=".6" />
      </g>
      {/* tassels */}
      <g stroke={C.gold} strokeWidth="1" fill="none" opacity=".8">
        <path d="M60 300L48 318M240 300L252 318" />
        <path d="M44 318L42 336M48 318L48 338M52 318L54 336M248 318L246 336M252 318L252 338M256 318L258 336" strokeWidth=".7" />
      </g>
      {/* the tiara */}
      <g transform="translate(150 254)">
        <path d="M-62 0C-50 -14 -40 -30 -30 -24C-20 -40 -12 -54 0 -64C12 -54 20 -40 30 -24C40 -30 50 -14 62 0Z" fill={C.champagne} opacity=".55" filter={WASH} />
        <g fill="none" stroke={C.gold} strokeWidth="1.3" strokeLinejoin="round">
          <path d="M-62 0C-50 -14 -40 -30 -30 -24C-20 -40 -12 -54 0 -64C12 -54 20 -40 30 -24C40 -30 50 -14 62 0" />
          <path d="M-62 0Q0 10 62 0" />
          <path d="M-44 -6Q-36 -20 -26 -14M44 -6Q36 -20 26 -14M-16 -12Q0 -40 16 -12" strokeWidth=".8" />
        </g>
        <g fill="#fff" stroke={C.goldLt} strokeWidth=".6">
          {[-54, -42, -30, -18, -6, 6, 18, 30, 42, 54].map((x, i) => (
            <circle key={i} cx={x} cy={Math.abs(x) < 30 ? 2.6 : 1.6} r="2.1" />
          ))}
          <circle cx="-30" cy="-26" r="2.6" />
          <circle cx="30" cy="-26" r="2.6" />
        </g>
        <path d="M0 -42L6 -32L0 -22L-6 -32Z" fill={C.pinkDp} stroke={C.gold} strokeWidth=".8" />
        <circle cx="0" cy="-66" r="3.4" fill="#fff" stroke={C.gold} strokeWidth=".8" />
      </g>
      <g fill={C.gold} opacity=".7">
        <path d="M70 200l1.4 4 4 1.4-4 1.4-1.4 4-1.4-4-4-1.4 4-1.4z" />
        <path d="M232 178l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
        <path d="M210 230l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------- her portrait

/** The portrait's oval, in the frame's own units (styles.ts .cs-portrait__photo clips the photo to it). */
const PORTRAIT = { w: 300, h: 380, cx: 150, cy: 186, rx: 104, ry: 140 };

const ellipsePt = (rx: number, ry: number, a: number) => [PORTRAIT.cx + rx * Math.cos(a), PORTRAIT.cy + ry * Math.sin(a)] as const;

/** A baroque C-scroll for the side of the frame (drawn for the left; mirror it for the right). */
function Scroll({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  const d = "M0 -46C-14 -40 -18 -22 -8 -14C0 -8 10 -14 6 -22C3 -27 -3 -25 -3 -20M0 46C-14 40 -18 22 -8 14C0 8 10 14 6 22C3 27 -3 25 -3 20M-8 -14C-14 -4 -14 4 -8 14";
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <path d="M-8 -14C-14 -4 -14 4 -8 14C-4 6 -4 -6 -8 -14Z" fill={C.champagne} opacity=".7" filter={WASH} />
      <path d={d} fill="none" stroke={C.gold} strokeWidth="1.3" strokeLinecap="round" />
      <path d="M-20 0C-26 -6 -32 -4 -32 0C-32 4 -26 6 -20 0Z" fill={C.pinkDp} stroke={C.gold} strokeWidth=".8" />
      <circle cx="-36" cy="0" r="2" fill={C.goldLt} />
      <circle cx="0" cy="-48" r="2.2" fill="#fff" stroke={C.goldLt} strokeWidth=".6" />
      <circle cx="0" cy="48" r="2.2" fill="#fff" stroke={C.goldLt} strokeWidth=".6" />
    </g>
  );
}

/**
 * The gilded frame around her portrait: a watercolour gold mat, a fine double gold line, a
 * ring of pearls, baroque scrolls on either side and a little leaf garland at the foot. The
 * photo sits under it, clipped to the oval (CSS), and a bow and flowers are set on top.
 */
export function PortraitFrame({ className = "" }: { className?: string }) {
  const { cx, cy, rx, ry, w, h } = PORTRAIT;
  const pearls = Array.from({ length: 56 }, (_, i) => ellipsePt(rx + 7, ry + 7, (i / 56) * Math.PI * 2));
  const ring = (dx: number) => `M${cx - rx - dx} ${cy}A${rx + dx} ${ry + dx} 0 1 0 ${cx + rx + dx} ${cy}A${rx + dx} ${ry + dx} 0 1 0 ${cx - rx - dx} ${cy}Z`;
  return (
    <svg className={`cs-pframe ${className}`} viewBox={`0 0 ${w} ${h}`} aria-hidden focusable="false">
      {/* the mat: a band of champagne wash around the oval */}
      <path d={`${ring(18)}${ring(1)}`} fillRule="evenodd" fill={C.champagne} opacity=".55" filter={WASH} />
      <path d={`${ring(18)}${ring(1)}`} fillRule="evenodd" fill={C.pinkLt} opacity=".35" />
      <g fill="none" stroke={C.gold} strokeLinejoin="round">
        <path d={ring(1)} strokeWidth="1.1" />
        <path d={ring(13)} strokeWidth=".6" opacity=".8" />
        <path d={ring(18)} strokeWidth="1.4" />
        <path d={ring(23)} strokeWidth=".6" opacity=".6" strokeDasharray="1 4" strokeLinecap="round" />
      </g>
      <g fill="#fffdf9" stroke={C.goldLt} strokeWidth=".5">
        {pearls.map(([x, y], i) => (
          <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r="1.7" />
        ))}
      </g>
      <Scroll x={cx - rx - 26} y={cy} />
      <Scroll x={cx + rx + 26} y={cy} flip />
      {/* a leaf garland at the foot */}
      <g transform={`translate(${cx} ${cy + ry + 20})`}>
        <Leaf x={-6} y={0} len={38} angle={186} />
        <Leaf x={6} y={0} len={38} angle={-6} />
        <Leaf x={-4} y={2} len={26} angle={150} tint="#c6ccb4" />
        <Leaf x={4} y={2} len={26} angle={30} tint="#c6ccb4" />
      </g>
    </svg>
  );
}

/** In the portrait until a photo is added: the castle at dusk, painted into the oval. */
export function PortraitStandIn() {
  const id = useId().replace(/:/g, "");
  return (
    <svg className="cs-pstand" viewBox="0 0 208 280" preserveAspectRatio="xMidYMid slice" aria-hidden focusable="false">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6dbe2" />
          <stop offset=".6" stopColor={C.pinkLt} />
          <stop offset="1" stopColor="#fff8f4" />
        </linearGradient>
      </defs>
      <rect width="208" height="280" fill={`url(#${id}-sky)`} />
      <g fill={C.gold} opacity=".7">
        <path d="M44 50l1.2 3.4 3.4 1.2-3.4 1.2-1.2 3.4-1.2-3.4-3.4-1.2 3.4-1.2z" />
        <path d="M160 70l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1z" />
        <path d="M120 36l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
      </g>
      <svg x="-46" y="70" width="300" height="215" viewBox="0 0 600 430">
        <Castle mist="#fff8f4" />
      </svg>
    </svg>
  );
}

// ---------------------------------------------------------------- the dress code

const hanger = (cx: number) => (
  <g fill="none" stroke={C.gold} strokeWidth="1.2" strokeLinecap="round">
    <path d={`M${cx} 22C${cx} 14 ${cx + 8} 12 ${cx + 8} 6C${cx + 8} 0 ${cx - 2} 0 ${cx - 3} 5`} />
    <path d={`M${cx - 40} 40L${cx} 22L${cx + 40} 40`} />
  </g>
);

/** A party dress on a gold hanger: puff sleeves, a sash and a full tulle skirt, in `tint`. */
export function GownSketch({ tint = C.pinkDp, className = "" }: { tint?: string; className?: string }) {
  const bodice = "M70 40C76 46 84 46 90 40L96 44L94 84H66L64 44Z";
  const skirt = "M66 84C50 120 30 168 20 214C60 226 100 226 140 214C130 168 110 120 94 84Z";
  return (
    <svg className={`cs-sketch ${className}`} viewBox="0 0 160 240" aria-hidden focusable="false">
      {hanger(80)}
      <g filter={WASH}>
        <path d={skirt} fill={tint} opacity=".55" />
        <path d="M66 84C56 120 44 170 38 210C70 218 90 218 122 210C116 170 104 120 94 84Z" fill={tint} opacity=".45" />
        <path d={bodice} fill={tint} opacity=".8" />
        <ellipse cx="58" cy="50" rx="11" ry="9" fill={tint} opacity=".6" />
        <ellipse cx="102" cy="50" rx="11" ry="9" fill={tint} opacity=".6" />
        <rect x="64" y="80" width="32" height="8" fill={C.champagne} />
      </g>
      <g filter={PEN} fill="none" stroke={C.pen} strokeWidth=".9" opacity=".6" strokeLinejoin="round">
        <path d={bodice} />
        <path d={skirt} />
        <path d="M30 196C50 206 70 202 80 210C90 202 110 206 130 196M60 120Q56 170 52 216M80 92V220M100 120Q104 170 108 216" strokeWidth=".55" />
        <ellipse cx="58" cy="50" rx="11" ry="9" />
        <ellipse cx="102" cy="50" rx="11" ry="9" />
        <path d="M80 84L72 96M80 84L88 96M76 84C70 78 66 82 70 86C74 88 78 86 80 84C82 86 86 88 90 86C94 82 90 78 84 84" />
      </g>
    </svg>
  );
}

/** A little suit on a gold hanger: jacket, shirt and bow tie, in `tint`. */
export function SuitSketch({ tint = C.champagne, className = "" }: { tint?: string; className?: string }) {
  const jacket = "M54 42L80 52L106 42L118 52L114 140H92L80 100L68 140H46L42 52Z";
  return (
    <svg className={`cs-sketch ${className}`} viewBox="0 0 160 240" aria-hidden focusable="false">
      {hanger(80)}
      <g filter={WASH}>
        <path d="M58 140H78L76 222H60ZM82 140H102L100 222H84Z" fill={tint} opacity=".55" />
        <path d={jacket} fill={tint} opacity=".8" />
        <path d="M70 46L80 100L90 46Z" fill="#fff" opacity=".9" />
        <path d="M42 52L34 122L44 124L50 70ZM118 52L126 122L116 124L110 70Z" fill={tint} opacity=".7" />
      </g>
      <g filter={PEN} fill="none" stroke={C.pen} strokeWidth=".9" opacity=".6" strokeLinejoin="round">
        <path d={jacket} />
        <path d="M58 140H78L76 222H60ZM82 140H102L100 222H84Z" />
        <path d="M42 52L34 122L44 124L50 70M118 52L126 122L116 124L110 70" />
        <path d="M70 46L80 76L74 84M90 46L80 76L86 84" />
        <circle cx="80" cy="108" r="1.4" />
        <circle cx="80" cy="122" r="1.4" />
      </g>
      <path d="M80 54L70 49V59ZM80 54L90 49V59Z" fill={C.rose} opacity=".85" />
    </svg>
  );
}

// ---------------------------------------------------------------- the envelope and its seal

/**
 * The wax seal: rose wax with her initial pressed into the middle. A script capital's swashes
 * make its drawn shape sit off its own centre, so once the font is in, the letter is measured
 * and moved until its shape is centred in the ring.
 */
export function Seal({ letter, className = "" }: { letter: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const textRef = useRef<SVGTextElement>(null);
  const [shift, setShift] = useState<[number, number]>([0, 0]);
  useLayoutEffect(() => {
    let alive = true;
    const centre = () => {
      const t = textRef.current;
      if (!alive || !t) return;
      // the box in the text's own coordinates, before its transform
      const b = t.getBBox();
      if (b.width && b.height) setShift([60 - (b.x + b.width / 2), 60 - (b.y + b.height / 2)]);
    };
    centre();
    document.fonts?.load('48px "Pinyon Script"').then(centre).catch(() => {});
    return () => {
      alive = false;
    };
  }, [letter]);
  const pts: string[] = [];
  for (let i = 0; i <= 120; i++) {
    const t = (i / 120) * Math.PI * 2;
    const r = 46 * (1 + 0.05 * Math.sin(5 * t + 1) + 0.035 * Math.sin(9 * t + 2.3) + 0.02 * Math.sin(14 * t + 0.4));
    pts.push(`${(60 + r * Math.cos(t)).toFixed(2)} ${(60 + r * Math.sin(t)).toFixed(2)}`);
  }
  const fs = letter.length > 1 ? 34 : 48;
  return (
    <svg className={`cs-seal ${className}`} viewBox="0 0 120 120" aria-hidden focusable="false">
      <defs>
        <radialGradient id={`${id}-g`} cx="40%" cy="34%" r="78%">
          <stop offset="0" stopColor="#e9b3bd" />
          <stop offset=".55" stopColor="#c98593" />
          <stop offset="1" stopColor="#99586a" />
        </radialGradient>
        <filter id={`${id}-wax`} x="-25%" y="-25%" width="150%" height="150%">
          <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="5" result="lumps" />
          <feGaussianBlur in="SourceAlpha" stdDeviation="5" result="dome" />
          <feComposite in="dome" in2="lumps" operator="arithmetic" k2="1" k3=".3" result="bump" />
          <feSpecularLighting in="bump" surfaceScale="5" specularConstant=".7" specularExponent="20" lightingColor="#fff4f6" result="spec">
            <fePointLight x="28" y="16" z="70" />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="gloss" />
          <feComposite in="gloss" in2="SourceGraphic" operator="arithmetic" k2=".6" k3="1" result="out" />
          <feComposite in="out" in2="SourceAlpha" operator="in" />
        </filter>
        <filter id={`${id}-press`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur in="SourceAlpha" stdDeviation=".9" result="b" />
          <feOffset in="b" dx="-.9" dy="-1.1" result="hi" />
          <feOffset in="b" dx=".9" dy="1.1" result="lo" />
          <feFlood floodColor="#ffe9ee" floodOpacity=".75" />
          <feComposite in2="lo" operator="in" result="hiC" />
          <feFlood floodColor="#6e3343" floodOpacity=".8" />
          <feComposite in2="hi" operator="in" result="loC" />
          <feMerge>
            <feMergeNode in="loC" />
            <feMergeNode in="hiC" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`${id}-sh`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1" floodColor="#7a3c4c" floodOpacity=".35" />
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#7a3c4c" floodOpacity=".22" />
        </filter>
      </defs>
      <g filter={`url(#${id}-sh)`}>
        <g filter={`url(#${id}-wax)`}>
          <path d={`M${pts.join("L")}Z`} fill={`url(#${id}-g)`} />
          <circle cx="60" cy="60" r="34" fill="#c27f8e" />
          <circle cx="60" cy="60" r="34" fill="none" stroke="#9a5868" strokeWidth="2" />
        </g>
      </g>
      <g filter={`url(#${id}-press)`}>
        <circle cx="60" cy="60" r="29" fill="none" stroke="#b77484" strokeWidth="1" />
        <text ref={textRef} x="60" y={60 + fs * 0.3} transform={`translate(${shift[0].toFixed(2)} ${shift[1].toFixed(2)})`} textAnchor="middle" fontFamily='"Pinyon Script", cursive' fontSize={fs} fill="#b77484">
          {letter}
        </text>
      </g>
    </svg>
  );
}

/** The liner inside the flap: baby pink printed with tiny gold fleurons. */
function LinerPattern({ id }: { id: string }) {
  return (
    <pattern id={id} width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="22" height="22" fill={C.pinkLt} />
      <path d="M11 6L12.2 9.8L16 11L12.2 12.2L11 16L9.8 12.2L6 11L9.8 9.8Z" fill={C.goldLt} opacity=".7" />
    </pattern>
  );
}

const ENV_W = 400, ENV_H = 272, TIP = 0.56;

/** The envelope's back, inside (seen when the flap is up). */
export function EnvelopeBack() {
  const id = useId().replace(/:/g, "");
  return (
    <svg className="cs-env__svg" viewBox={`0 0 ${ENV_W} ${ENV_H}`} preserveAspectRatio="none" aria-hidden focusable="false">
      <defs>
        <LinerPattern id={`${id}-liner`} />
      </defs>
      <rect width={ENV_W} height={ENV_H} rx="4" fill="#efc5ce" />
      <path d={`M8 6H${ENV_W - 8}L${ENV_W / 2} ${ENV_H * TIP - 8}Z`} fill={`url(#${id}-liner)`} opacity=".9" />
    </svg>
  );
}

/** The front pocket: side flaps and the bottom flap, meeting under the seal. */
export function EnvelopePocket() {
  const id = useId().replace(/:/g, "");
  const tx = ENV_W / 2, ty = ENV_H * TIP;
  return (
    <svg className="cs-env__svg" viewBox={`0 0 ${ENV_W} ${ENV_H}`} preserveAspectRatio="none" aria-hidden focusable="false">
      <defs>
        <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbe1e6" />
          <stop offset="1" stopColor="#f2c8d1" />
        </linearGradient>
      </defs>
      <path d={`M0 0L${tx} ${ty}L0 ${ENV_H}Z`} fill="#f7d4db" />
      <path d={`M${ENV_W} 0L${tx} ${ty}L${ENV_W} ${ENV_H}Z`} fill="#f1c6cf" />
      <path d={`M0 ${ENV_H}L${tx} ${ty - 2}L${ENV_W} ${ENV_H}Z`} fill={`url(#${id}-b)`} />
      <path d={`M0 ${ENV_H}L${tx} ${ty - 2}L${ENV_W} ${ENV_H}`} fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1" />
      <path d={`M0 0L${tx} ${ty}L${ENV_W} 0`} fill="none" stroke="#c98f9c" strokeOpacity=".35" strokeWidth="1" />
    </svg>
  );
}

/** The top flap: baby pink outside, the printed liner inside (seen as it lifts past upright). */
export function EnvelopeFlap() {
  const id = useId().replace(/:/g, "");
  const tx = ENV_W / 2, ty = ENV_H * TIP;
  const d = `M0 0L${ENV_W} 0L${tx} ${ty}Z`;
  return (
    <>
      <svg className="cs-env__face" viewBox={`0 0 ${ENV_W} ${ENV_H}`} preserveAspectRatio="none" aria-hidden focusable="false">
        <defs>
          <linearGradient id={`${id}-f`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fbe0e5" />
            <stop offset="1" stopColor="#f5cfd7" />
          </linearGradient>
          <filter id={`${id}-s`} x="-10%" y="-10%" width="120%" height="140%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        <path d={`M0 4L${tx} ${ty + 8}L${ENV_W} 4`} fill="none" stroke="#9b5767" strokeOpacity=".22" strokeWidth="12" filter={`url(#${id}-s)`} />
        <path d={d} fill={`url(#${id}-f)`} />
        <path d={`M0 0L${tx} ${ty}L${ENV_W} 0`} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1" />
        <path d={`M24 10L${tx} ${ty - 16}L${ENV_W - 24} 10`} fill="none" stroke={C.goldLt} strokeOpacity=".7" strokeWidth=".8" />
      </svg>
      <svg className="cs-env__face cs-env__face--in" viewBox={`0 0 ${ENV_W} ${ENV_H}`} preserveAspectRatio="none" aria-hidden focusable="false">
        <defs>
          <LinerPattern id={`${id}-l`} />
        </defs>
        <path d={d} fill={`url(#${id}-l)`} />
        <path d={d} fill="none" stroke="#e8b6c1" strokeWidth="2" />
      </svg>
    </>
  );
}
