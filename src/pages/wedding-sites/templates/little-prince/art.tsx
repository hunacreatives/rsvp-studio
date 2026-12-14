import { useId, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { useSize } from "../shared/stationery";
import { ART } from "./assets";

// Little Prince's art. The painted pieces are the design's own watercolours, cut out of the artwork
// it was drawn from (assets.ts).
// The scalloped card (blue watercolour scallops, a white mat, a ring of peach dots and a sky
// panel) is drawn here in SVG to the card's size, so it stays crisp at any length.

/** A soft watercolour mottle, laid over the scallops' blue. */
const MOTTLE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="m" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="3" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .67  0 0 0 0 .74  1.5 0 0 0 -.5"/></filter><rect width="100%" height="100%" filter="url(#m)"/></svg>',
)}`;

/** The scallops' outline: a bump on every edge, a rounded bump in each corner. */
function scallopPath(w: number, h: number, r: number) {
  const x0 = r, y0 = r, x1 = w - r, y1 = h - r;
  const nx = Math.max(3, Math.round((x1 - x0) / (2.15 * r)));
  const ny = Math.max(3, Math.round((y1 - y0) / (2.15 * r)));
  const bx = (x1 - x0) / nx / 2, by = (y1 - y0) / ny / 2;
  const f = (n: number) => n.toFixed(2);
  let d = `M${f(x0)} ${f(y0)}`;
  for (let i = 0; i < nx; i++) d += `a${f(bx)} ${f(r)} 0 0 1 ${f(2 * bx)} 0`;
  for (let i = 0; i < ny; i++) d += `a${f(r)} ${f(by)} 0 0 1 0 ${f(2 * by)}`;
  for (let i = 0; i < nx; i++) d += `a${f(bx)} ${f(r)} 0 0 1 ${f(-2 * bx)} 0`;
  for (let i = 0; i < ny; i++) d += `a${f(r)} ${f(by)} 0 0 1 0 ${f(-2 * by)}`;
  d += "Z";
  const c = r * 0.92;
  for (const [cx, cy] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) d += `M${f(cx - c)} ${f(cy)}a${f(c)} ${f(c)} 0 1 0 ${f(2 * c)} 0a${f(c)} ${f(c)} 0 1 0 ${f(-2 * c)} 0Z`;
  return d;
}

/** A tiny seeded random, so a card's clouds of wash stay put between renders. */
function rand(seed: number) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function Frame({ w, h, r, sky, seed }: { w: number; h: number; r: number; sky: boolean; seed: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const path = useMemo(() => scallopPath(w, h, r), [w, h, r]);
  const mat = r * 1.55, dots = r * 2.75, inset = r * 3.7;
  const sw = w - 2 * inset, sh = h - 2 * inset;
  // the sky panel's watercolour: soft white clouds of wash and a few deeper blue blooms
  const blots = useMemo(() => {
    if (!sky || sw <= 0 || sh <= 0) return [];
    const rnd = rand(seed);
    const n = Math.max(4, Math.round((sw * sh) / 52000));
    return Array.from({ length: n }, (_, i) => ({
      x: inset + rnd() * sw,
      y: inset + rnd() * sh,
      rx: sw * (0.22 + rnd() * 0.3),
      ry: Math.min(sh, sw) * (0.12 + rnd() * 0.16),
      deep: i % 3 === 2,
    }));
  }, [sky, seed, sw, sh, inset]);
  return (
    <svg className="lp-frame" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <defs>
        <pattern id={`${uid}m`} patternUnits="userSpaceOnUse" width="240" height="240">
          <image href={MOTTLE} width="240" height="240" />
        </pattern>
        <clipPath id={`${uid}k`}>
          <rect x={inset} y={inset} width={Math.max(0, sw)} height={Math.max(0, sh)} />
        </clipPath>
        <radialGradient id={`${uid}w`}>
          <stop offset="0" stopColor="#fbfdfe" stopOpacity=".95" />
          <stop offset=".55" stopColor="#f6fafc" stopOpacity=".55" />
          <stop offset="1" stopColor="#f6fafc" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}b`}>
          <stop offset="0" stopColor="#cfe3ec" stopOpacity=".55" />
          <stop offset=".6" stopColor="#d6e8f0" stopOpacity=".25" />
          <stop offset="1" stopColor="#d6e8f0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={path} fill="#c4dce2" />
      <path d={path} fill={`url(#${uid}m)`} />
      <path d={path} fill="none" stroke="#9fbfc9" strokeWidth="1.3" strokeOpacity=".75" />
      <rect x={mat} y={mat} width={Math.max(0, w - 2 * mat)} height={Math.max(0, h - 2 * mat)} fill="#fffdf9" />
      <rect x={dots} y={dots} width={Math.max(0, w - 2 * dots)} height={Math.max(0, h - 2 * dots)} fill="none" stroke="#efc0aa" strokeWidth={r > 11 ? 3 : 2.6} strokeLinecap="round" strokeDasharray={`0 ${r > 11 ? 8.6 : 7.4}`} />
      {sky && sw > 0 && sh > 0 ? (
        <g clipPath={`url(#${uid}k)`}>
          <rect x={inset} y={inset} width={sw} height={sh} fill="#e6f1f7" />
          {blots.map((b, i) => (
            <ellipse key={i} cx={b.x} cy={b.y} rx={b.rx} ry={b.ry} fill={`url(#${uid}${b.deep ? "b" : "w"})`} />
          ))}
          <rect x={inset} y={inset} width={sw} height={sh} fill="none" stroke="#d7e7ee" strokeWidth="1" />
        </g>
      ) : null}
    </svg>
  );
}

/**
 * A scalloped card: the frame drawn to the card's measured size, the content inside. `sky` fills
 * the middle with the watercolour sky (otherwise it stays white paper). The scallops are a touch
 * larger on wider cards; --r carries their size to the CSS so the padding clears the frame.
 */
export function ScallopCard({
  children,
  className = "",
  sky = false,
  seed = 1,
  style,
  ...rest
}: {
  children: ReactNode;
  className?: string;
  sky?: boolean;
  seed?: number;
  style?: CSSProperties;
  [attr: string]: unknown;
}) {
  // measured on a layer that fills the card (the card's own box has padding)
  const ref = useRef<HTMLDivElement>(null);
  const { w, h } = useSize(ref);
  const r = w >= 480 ? 13 : 10;
  return (
    <div className={`lp-card${sky ? " lp-card--sky" : ""} ${className}`} style={{ ...style, ["--r" as string]: `${r}px` }} {...rest}>
      <div ref={ref} className="lp-card__frame" aria-hidden>
        {w > 0 && h > 0 ? <Frame w={w} h={h} r={r} sky={sky} seed={seed} /> : null}
      </div>
      {children}
    </div>
  );
}

/** One of the five painted stars (v: 1–5; each is drawn a little differently). */
export function Star({ className = "", style, v = 1 }: { className?: string; style?: CSSProperties; v?: number }) {
  return <img className={`lp-star ${className}`} style={style} src={ART.stars[(v - 1) % 5]} alt="" aria-hidden decoding="async" loading="lazy" />;
}

/** A star hung on a thread from the top of the sky; it sways a little (with motion on). */
export function HangingStar({ x, len, size, delay = 0, v = 1 }: { x: string; len: number; size: number; delay?: number; v?: number }) {
  return (
    <span className="lp-hang" style={{ left: x, ["--l" as string]: `${len}px`, ["--s" as string]: `${size}px`, animationDelay: `${delay}s` }} aria-hidden>
      <i />
      <img src={ART.stars[(v - 1) % 5]} alt="" decoding="async" />
    </span>
  );
}

/** A star in one of the host's colours (the painted star's shading kept over the tint). */
export function TintStar({ color }: { color: string }) {
  return (
    <span className="lp-tstar" style={{ ["--c" as string]: color }} aria-hidden>
      <i />
    </span>
  );
}

/** The cloud, as painted. */
export function Cloud({ className = "" }: { className?: string }) {
  return <img className={`lp-cloud ${className}`} src={ART.cloud} alt="" aria-hidden decoding="async" loading="lazy" />;
}

/** One of the two grey planets from the painting. */
export function Planet({ which = "a", className = "" }: { which?: "a" | "b"; className?: string }) {
  return <img className={`lp-planet ${className}`} src={which === "a" ? ART.planetA : ART.planetB} alt="" aria-hidden decoding="async" loading="lazy" />;
}

/**
 * Each painted star's pen lines (in its 240 × 240 box), drawn from the star's own shape as a hand
 * would: a main line that wobbles a little off the paint, starts at the top point and runs past its
 * start so the ends cross, and a lighter, quicker second pass that begins somewhere else.
 */
const STAR_LINES: Record<number, { start: [number, number]; main: string; retrace: string }> = {
  1: {
    start: [111.2, 35.1],
    main: "M111.2 35.1Q115.5 26.0 120.4 35.6Q134.0 53.0 141.9 74.5Q149.6 83.5 160.2 89.0Q179.7 90.1 200.1 97.8Q209.1 100.7 202.8 108.5Q195.3 121.5 183.0 130.5Q174.2 140.2 178.5 153.9Q182.4 172.6 183.9 194.1Q184.5 203.0 176.2 200.9Q151.9 196.0 130.1 183.2Q117.9 179.5 106.8 183.2Q90.6 196.5 73.2 201.8Q63.6 207.8 65.2 196.1Q61.6 176.3 66.0 156.2Q65.5 143.6 56.1 133.7Q45.0 121.1 34.2 105.5Q27.8 97.9 38.0 95.7Q54.6 85.9 76.7 84.8Q88.4 80.3 94.5 69.1Q99.4 51.8 111.2 35.1Q115.5 26.0 120.4 35.6Q134.0 53.0 141.9 74.5Q149.6 83.5 160.2 89.0",
    retrace: "M198.0 98.5Q205.4 101.8 203.0 108.4Q192.9 121.6 184.7 130.6Q177.6 141.1 179.1 154.2Q181.0 171.5 181.5 191.4Q184.2 202.6 176.5 201.3Q151.4 195.1 130.6 185.9Q117.8 179.7 106.9 182.4Q92.0 193.3 73.2 201.9Q62.5 209.4 65.0 196.4Q62.6 175.4 66.5 155.9Q67.7 142.8 58.0 133.4Q41.4 120.8 32.1 105.0Q28.5 98.1 37.0 95.3Q57.0 87.4 77.2 85.3Q89.2 81.5 95.4 71.0Q99.7 52.9 110.9 32.5Q115.6 28.3 120.4 36.2Q134.0 52.9 143.3 71.0Q149.1 84.1 159.3 89.9Q182.0 88.8 198.0 98.5Q205.4 101.8 203.0 108.4Q192.9 121.6 184.7 130.6",
  },
  2: {
    start: [118.8, 34.9],
    main: "M118.8 34.9Q122.5 27.4 126.5 36.6Q141.7 53.2 148.6 75.1Q153.5 86.9 164.0 91.6Q185.3 93.1 199.9 104.4Q208.6 107.4 200.6 113.8Q194.1 127.8 179.9 136.2Q171.8 144.9 172.5 157.6Q175.4 173.4 171.6 191.1Q169.8 197.4 162.5 195.0Q144.3 192.5 129.4 181.5Q118.3 178.5 107.0 183.7Q92.0 194.0 75.2 195.5Q67.5 198.7 68.5 190.2Q65.7 170.0 70.7 152.0Q73.8 139.2 66.2 130.4Q49.6 118.7 38.6 101.7Q31.6 95.0 40.3 94.0Q60.4 87.8 81.5 88.5Q94.6 88.4 99.2 76.6Q104.9 53.8 118.8 34.9Q122.5 27.4 126.5 36.6Q141.7 53.2 148.6 75.1Q153.5 86.9 164.0 91.6",
    retrace: "M200.5 104.3Q210.5 107.0 201.4 113.7Q196.4 127.9 181.2 136.4Q170.5 144.5 172.9 157.8Q173.3 171.5 169.6 188.5Q170.5 198.3 163.1 196.1Q145.0 194.5 129.0 179.6Q118.4 176.0 107.7 180.5Q93.0 191.4 74.4 196.8Q65.6 201.4 69.3 189.2Q65.9 169.7 71.0 151.8Q72.3 139.6 65.3 130.5Q47.5 118.4 40.7 102.3Q33.8 95.8 41.8 94.6Q62.7 89.3 81.1 88.0Q95.7 90.0 99.9 78.3Q105.4 56.5 118.8 36.5Q122.5 28.7 126.4 37.1Q140.8 56.1 148.0 76.1Q154.7 85.4 162.8 92.5Q184.0 93.8 200.5 104.3Q210.5 107.0 201.4 113.7Q196.4 127.9 181.2 136.4",
  },
  3: {
    start: [102.6, 42.4],
    main: "M102.6 42.4Q107.6 31.5 114.6 42.3Q127.0 54.2 136.1 68.9Q145.2 79.0 157.8 81.1Q177.6 77.4 197.4 79.8Q207.4 80.4 202.9 89.7Q194.4 109.0 184.5 125.2Q177.4 137.5 177.5 150.9Q183.5 167.0 182.0 183.3Q183.3 194.6 172.9 192.2Q153.5 187.9 137.8 183.2Q124.1 180.1 111.5 186.6Q94.1 199.2 73.1 206.0Q63.8 210.7 64.1 199.4Q60.6 182.9 64.5 163.7Q63.4 150.4 56.2 138.9Q45.2 129.5 39.5 116.7Q32.2 107.7 42.5 103.0Q55.0 94.1 69.2 89.1Q80.7 81.7 88.2 70.3Q92.9 55.9 102.6 42.4Q107.6 31.5 114.6 42.3Q127.0 54.2 136.1 68.9Q145.2 79.0 157.8 81.1",
    retrace: "M198.9 78.9Q209.5 79.3 201.8 90.2Q196.3 108.6 182.5 125.2Q177.4 137.5 179.3 151.7Q182.5 166.4 182.3 183.6Q181.5 192.6 172.9 192.2Q153.6 188.1 137.2 181.1Q123.8 176.2 111.3 187.7Q94.3 198.6 73.6 205.2Q61.9 213.6 62.8 201.0Q60.8 182.7 63.9 164.1Q61.7 151.2 53.2 139.5Q45.9 129.5 37.2 116.4Q31.8 107.7 40.0 102.3Q53.7 93.5 68.2 88.4Q81.9 83.0 89.2 72.1Q92.1 53.9 102.7 42.9Q107.5 31.1 114.6 42.6Q127.2 51.3 136.1 68.7Q144.3 80.8 158.1 80.7Q179.2 76.1 198.9 78.9Q209.5 79.3 201.8 90.2Q196.3 108.6 182.5 125.2",
  },
  4: {
    start: [115.1, 49.2],
    main: "M115.1 49.2Q119.3 40.1 124.3 49.0Q139.4 60.7 145.7 78.8Q151.5 89.9 162.6 92.6Q186.1 90.8 207.9 100.2Q215.0 102.5 209.0 107.7Q196.9 124.7 175.1 132.2Q167.5 139.7 168.3 151.9Q173.0 170.1 169.1 186.9Q169.6 195.9 161.5 194.7Q144.4 193.7 130.4 186.0Q118.8 183.7 107.2 184.6Q91.1 191.6 73.5 191.3Q65.4 191.9 65.0 184.0Q63.5 167.9 67.5 153.7Q66.9 142.3 61.1 131.4Q50.5 115.9 46.6 98.1Q42.4 90.0 49.8 88.8Q66.4 84.2 83.4 88.4Q95.6 88.5 100.1 75.7Q104.8 62.3 115.1 49.2Q119.3 40.1 124.3 49.0Q139.4 60.7 145.7 78.8Q151.5 89.9 162.6 92.6",
    retrace: "M209.4 99.8Q215.3 102.4 208.8 107.7Q194.3 124.8 179.1 132.6Q167.9 139.8 169.9 152.8Q174.1 171.1 171.3 189.7Q168.9 195.0 162.6 196.6Q145.1 195.8 130.6 187.4Q118.7 185.9 107.3 184.0Q91.6 190.4 74.9 189.3Q62.8 195.0 63.3 185.8Q60.2 170.3 68.6 153.2Q68.8 141.7 62.3 131.3Q50.8 116.0 47.6 98.5Q39.8 88.8 49.3 88.5Q66.0 83.9 81.5 86.4Q95.5 88.3 101.2 78.5Q104.2 59.7 115.0 48.1Q119.3 38.4 124.3 49.2Q139.3 60.8 145.9 78.3Q151.5 89.9 166.1 89.9Q187.7 89.9 209.4 99.8Q215.3 102.4 208.8 107.7Q194.3 124.8 179.1 132.6",
  },
  5: {
    start: [105.5, 39.9],
    main: "M105.5 39.9Q111.2 33.0 117.9 40.8Q132.0 50.4 142.2 63.8Q150.7 74.3 162.1 79.8Q182.5 81.4 196.1 93.3Q206.8 96.2 199.7 104.8Q196.6 120.6 183.3 132.4Q176.5 143.5 175.7 156.4Q177.5 170.1 175.1 184.7Q174.5 193.8 166.3 192.2Q148.2 188.6 134.6 181.3Q122.2 177.3 111.5 184.8Q95.5 201.1 75.1 210.2Q68.4 213.6 67.7 206.6Q65.2 181.7 72.2 157.2Q74.8 143.5 64.1 134.9Q45.3 122.8 29.7 102.2Q23.8 95.8 32.4 92.9Q48.9 86.3 64.4 83.6Q76.6 79.5 85.7 70.9Q92.4 53.4 105.5 39.9Q111.2 33.0 117.9 40.8Q132.0 50.4 142.2 63.8Q150.7 74.3 162.1 79.8",
    retrace: "M195.9 93.4Q208.1 95.7 201.8 104.2Q195.2 120.7 180.7 132.2Q178.6 144.1 173.1 155.0Q179.9 171.9 175.9 185.5Q176.2 195.9 164.7 189.8Q149.1 190.6 134.3 180.0Q122.3 178.2 111.7 183.6Q96.4 198.2 75.3 209.8Q69.1 212.4 67.7 206.7Q65.6 181.3 71.6 157.5Q71.2 144.9 64.2 134.9Q44.9 122.8 32.8 103.0Q24.8 96.1 35.4 94.0Q50.8 87.3 63.0 82.5Q77.2 80.1 86.3 71.9Q92.8 54.4 105.3 39.2Q111.3 34.2 117.9 40.8Q132.5 47.7 142.9 61.7Q149.7 76.1 165.0 76.5Q184.0 80.3 195.9 93.4Q208.1 95.7 201.8 104.2Q195.2 120.7 180.7 132.2",
  },
};

/**
 * A painted star (v: 1–5) drawing itself in a golden watercolour line, the colour of its painted
 * rim. In the opening the line draws (each path is measured as 1, so the dash offset runs 1 → 0),
 * easing off at the points like a hand, then goes round again lightly, and the yellow soaks in
 * behind it. The CSS times each one (--at: when the pen starts, --ink: how long the first pass takes).
 */
export function SketchStar({ className = "", style, v = 1 }: { className?: string; style?: CSSProperties; v?: number }) {
  const k = ((v - 1) % 5) + 1, line = STAR_LINES[k];
  return (
    <span className={`lp-sketch ${className}`} style={style} aria-hidden>
      <img className="lp-sketch__fill" src={ART.stars[k - 1]} alt="" decoding="async" />
      <svg className="lp-sketch__line" viewBox="0 0 240 240">
        {/* the pen's first touch, where the line will start */}
        <circle className="lp-sketch__dot" cx={line.start[0]} cy={line.start[1]} r="3.2" />
        <path className="lp-sketch__pass" d={line.retrace} pathLength={1} />
        <path className="lp-sketch__main" d={line.main} pathLength={1} />
      </svg>
    </span>
  );
}

/**
 * 9.svg, layer by layer: the moon, the child in his crown and cape reaching up for a star, the
 * rose under its glass dome, and the star in his hand with its little sparkle lines. Each layer is
 * placed as in the painting (in % of the scene's 621 × 873.4 box) so the CSS can move them apart:
 * the moon turns slowly under him, the star glows and the sparkles twinkle.
 */
export function ChildOnMoon({ className = "" }: { className?: string }) {
  return (
    <div className={`lp-child ${className}`} aria-hidden>
      <div className="lp-child__aura" />
      <img className="lp-child__moon" src={ART.sceneMoon} alt="" decoding="async" />
      <img className="lp-child__dome" src={ART.sceneDome} alt="" decoding="async" />
      <img className="lp-child__kid" src={ART.sceneChild} alt="" decoding="async" />
      <img className="lp-child__spark lp-child__spark--l" src={ART.sceneSparkL} alt="" decoding="async" />
      <img className="lp-child__spark lp-child__spark--r" src={ART.sceneSparkR} alt="" decoding="async" />
      <img className="lp-child__star" src={ART.handStar} alt="" decoding="async" />
    </div>
  );
}
