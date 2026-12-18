import { useId, type CSSProperties } from "react";
import { C, rng, shade } from "./colors";

// Circus's artwork, drawn in code like a storybook's coloured-pencil sketches: soft coral, cream,
// mustard, sage blue and olive, outlined in a soft sepia, the bigger pieces given a hand-drawn
// wobble (SketchDefs). No image files, so it's sharp on any screen and light to load. The page's
// paper grain (styles.ts) sits over all of it.

const f = (n: number) => +n.toFixed(2);

/** A five-pointed star's points, centred on (cx, cy). */
function starPoints(cx: number, cy: number, r: number, inner = 0.42) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * inner : r;
    pts.push(`${f(cx + Math.cos(a) * rr)},${f(cy + Math.sin(a) * rr)}`);
  }
  return pts.join(" ");
}

/** A star, mustard by default: plump, its points rounded off, its edge a shade deeper. */
export function Star({ className, color = C.gold, line = true, style }: { className?: string; color?: string; line?: boolean; style?: CSSProperties }) {
  const pts = starPoints(12, 12.8, 9.4, 0.5);
  return (
    <svg className={`ck-star${className ? ` ${className}` : ""}`} viewBox="0 0 24 24" aria-hidden focusable="false" style={style}>
      {line ? <polygon points={pts} fill={shade(color, 0.85)} stroke={shade(color, 0.85)} strokeWidth={3.8} strokeLinejoin="round" /> : null}
      <polygon points={pts} fill={color} stroke={color} strokeWidth={2.2} strokeLinejoin="round" />
      <path d="M9 10 L11.2 9.6" stroke="#fff" strokeOpacity=".5" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

/** The hand-drawn wobble the bigger drawings are given (filter: url(#ck-sketch)), once per page. */
export function SketchDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden focusable="false">
      <filter id="ck-sketch" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

/** A plush elephant in a party hat, leaning in from the left, his trunk curled up in a hello. */
export function Elephant({ className, style }: { className?: string; style?: CSSProperties }) {
  const id = useId().replace(/:/g, "");
  const g = C.elephant, dk = shade(C.elephant, 0.84), eye = "#4e4038";
  const trunk = "M104 74 C116 82 128 78 132 64 C135 53 130 44 122 46";
  return (
    <svg className={`ck-elephant${className ? ` ${className}` : ""}`} viewBox="0 0 150 140" aria-hidden focusable="false" style={style}>
      <defs>
        <clipPath id={`${id}h`}>
          <path d="M60 35 L86 30 L69 3Z" />
        </clipPath>
      </defs>
      {/* the body, mostly behind the card */}
      <path d="M40 92 C30 110 34 140 34 140 L114 140 C114 122 108 104 98 92Z" fill={g} stroke={C.ink} strokeWidth="1.6" strokeLinejoin="round" />
      {/* the ear behind his head */}
      <path d="M60 30 C34 16 8 34 10 62 C12 88 34 102 56 90 C62 72 64 50 60 30Z" fill={g} stroke={C.ink} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M54 38 C36 30 20 44 21 62 C22 78 36 88 50 82 C55 68 56 52 54 38Z" fill={C.blush} opacity=".5" />
      {/* the trunk's outline goes under the head, its fill over the join */}
      <path d={trunk} fill="none" stroke={C.ink} strokeWidth="18.2" strokeLinecap="round" />
      <ellipse cx="80" cy="64" rx="35" ry="32" fill={g} stroke={C.ink} strokeWidth="1.6" />
      <path d={trunk} fill="none" stroke={g} strokeWidth="15" strokeLinecap="round" />
      {[0, 1, 2, 3].map((k) => (
        <path key={k} d={`M${112 + k * 5} ${f(79 - k * 2.4)} l${f(1.2 + k * 0.5)} ${f(-5.6 + k * 0.4)}`} stroke={dk} strokeWidth="1.2" strokeLinecap="round" />
      ))}
      <ellipse cx="122" cy="46" rx="4.4" ry="3.2" transform="rotate(-20 122 46)" fill={dk} />
      {/* a little tusk, his eye, a rosy cheek */}
      <path d="M96 85 C100 91 106 92 110 89 C105 88 101 86 99 83Z" fill={C.paper} stroke={C.ink} strokeWidth="1.1" strokeLinejoin="round" />
      <ellipse cx="90" cy="56" rx="3" ry="3.8" fill={eye} />
      <circle cx="91" cy="54.6" r="1" fill="#fff" />
      <path d="M85 48 Q89 45.5 94 47.5" fill="none" stroke={C.ink} strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="98" cy="70" r="6.5" fill={C.blush} opacity=".55" />
      <path d="M58 62 C60 72 66 80 74 84" fill="none" stroke={dk} strokeWidth="1.4" strokeLinecap="round" />
      {/* the party hat: coral and cream stripes, a mustard pompom */}
      <path d="M60 35 L86 30 L69 3Z" fill={C.red} />
      <g clipPath={`url(#${id}h)`}>
        {[0, 1, 2, 3].map((k) => (
          <path key={k} d={`M50 ${12 + k * 8} L100 ${2 + k * 8} L100 ${6 + k * 8} L50 ${16 + k * 8}Z`} fill={C.cream} />
        ))}
      </g>
      <path d="M60 35 L86 30 L69 3Z" fill="none" stroke={C.ink} strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="69" cy="4.5" r="5.4" fill={C.gold} stroke={C.ink} strokeWidth="1.3" />
    </svg>
  );
}

/** A plush seal sitting up on a circus drum, a striped ball balanced on his nose. */
export function Seal({ className, style }: { className?: string; style?: CSSProperties }) {
  const id = useId().replace(/:/g, "");
  const s = C.seal, lt = shade(C.seal, 1.32), dk = shade(C.seal, 0.84), eye = "#4e4038";
  const body = "M58 120 C52 102 56 80 70 62";
  const drum = "M10 128 L10 160 A52 10 0 0 0 114 160 L114 128 A52 10 0 0 1 10 128Z";
  return (
    <svg className={`ck-seal${className ? ` ${className}` : ""}`} viewBox="0 0 124 176" aria-hidden focusable="false" style={style}>
      <defs>
        <clipPath id={`${id}b`}>
          <circle cx="97" cy="16" r="13" />
        </clipPath>
        <clipPath id={`${id}d`}>
          <path d={drum} />
        </clipPath>
      </defs>
      {/* the drum: coral, a band of mustard and sage pennants, a cream foot */}
      <path d={drum} fill={C.red} />
      <g clipPath={`url(#${id}d)`}>
        {Array.from({ length: 7 }, (_, k) => (
          <path key={k} d={`M${f(10 + k * 14.86)} 134 L${f(10 + (k + 1) * 14.86)} 134 L${f(10 + (k + 0.5) * 14.86)} 154Z`} fill={k % 2 ? C.teal : C.gold} stroke={C.ink} strokeWidth=".9" strokeLinejoin="round" />
        ))}
        <rect x="0" y="160" width="124" height="20" fill={C.cream} />
        <path d="M10 160 A52 10 0 0 0 114 160" fill="none" stroke={C.ink} strokeWidth="1.2" />
      </g>
      <path d={drum} fill="none" stroke={C.ink} strokeWidth="1.5" strokeLinejoin="round" />
      <ellipse cx="62" cy="128" rx="52" ry="10" fill={C.cream} stroke={C.ink} strokeWidth="1.5" />
      <ellipse cx="62" cy="128" rx="42" ry="6.6" fill="none" stroke={C.red} strokeWidth="1.2" strokeDasharray="3 3" />
      {/* the tail flippers, resting on the drum */}
      <path d="M42 126 C30 120 20 122 18 128 C26 132 38 131 46 129Z" fill={dk} stroke={C.ink} strokeWidth="1.3" strokeLinejoin="round" />
      {/* body and head: their outlines first, then one fill over both, so they read as one */}
      <path d={body} fill="none" stroke={C.ink} strokeWidth="45" strokeLinecap="round" />
      <circle cx="72" cy="50" r="19.6" fill={C.ink} />
      <ellipse cx="86" cy="37" rx="12.4" ry="8.6" transform="rotate(-38 86 37)" fill={C.ink} />
      <path d={body} fill="none" stroke={s} strokeWidth="42" strokeLinecap="round" />
      <circle cx="72" cy="50" r="18" fill={s} />
      <ellipse cx="86" cy="37" rx="10.8" ry="7" transform="rotate(-38 86 37)" fill={lt} />
      {/* a pale belly, a front flipper */}
      <path d="M64 136 C58 116 62 94 74 80 C78 96 76 118 72 136Z" fill={lt} opacity=".8" />
      <path d="M48 94 C38 100 32 110 34 116 C42 114 50 106 54 100Z" fill={dk} stroke={C.ink} strokeWidth="1.3" strokeLinejoin="round" />
      {/* face: nose, whiskers, eye, cheek */}
      <ellipse cx="93.6" cy="30" rx="3.4" ry="2.6" transform="rotate(-38 93.6 30)" fill={eye} />
      <path d="M88 42 l8 1 M87 44.5 l7 4.5 M82 45 l-7 3" stroke={C.ink} strokeWidth=".9" strokeLinecap="round" />
      <ellipse cx="73" cy="42" rx="2.6" ry="3.2" fill={eye} />
      <circle cx="73.8" cy="40.8" r=".9" fill="#fff" />
      <circle cx="78" cy="54" r="5" fill={C.blush} opacity=".55" />
      {/* the ball on his nose */}
      <g clipPath={`url(#${id}b)`}>
        <rect x="80" y="0" width="34" height="34" fill={C.cream} />
        {[C.red, C.teal, C.red].map((c, k) => (
          <path key={k} d={`M${87 + k * 9} 0 C${83 + k * 9} 10 ${83 + k * 9} 22 ${87 + k * 9} 32 L${91 + k * 9} 32 C${87 + k * 9} 22 ${87 + k * 9} 10 ${91 + k * 9} 0Z`} fill={c} />
        ))}
      </g>
      <circle cx="97" cy="16" r="13" fill="none" stroke={C.ink} strokeWidth="1.4" />
      <path d="M89 9 Q92 5.5 96 5" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** The big top: a striped cone of a roof under its pennant, a scalloped valance, striped walls and
 *  the dark doorway with its flaps tied back. */
export function Tent({ className, style }: { className?: string; style?: CSSProperties }) {
  const id = useId().replace(/:/g, "");
  const apex = { x: 100, y: 30 };
  const eave = 96;
  const roofL = 12, roofR = 188;
  const N = 10;
  const wedges = Array.from({ length: N }, (_, i) => {
    const x0 = roofL + (i * (roofR - roofL)) / N, x1 = roofL + ((i + 1) * (roofR - roofL)) / N;
    return { d: `M${apex.x} ${apex.y} L${f(x0)} ${eave + 4} L${f(x1)} ${eave + 4}Z`, fill: i % 2 ? C.cream : C.red };
  });
  const S = 11;
  const sw = (roofR - roofL) / S;
  const scallops = Array.from({ length: S }, (_, i) => ({ d: `M${f(roofL + i * sw)} ${eave} a${f(sw / 2)} ${f(sw / 2.2)} 0 0 0 ${f(sw)} 0Z`, fill: i % 2 ? C.cream : C.red }));
  const wallTop = { l: 28, r: 172, y: eave + 2 }, wallBot = { l: 22, r: 178, y: 160 };
  const M = 9;
  const walls = Array.from({ length: M }, (_, j) => {
    const t0 = j / M, t1 = (j + 1) / M;
    const xt0 = wallTop.l + (wallTop.r - wallTop.l) * t0, xt1 = wallTop.l + (wallTop.r - wallTop.l) * t1;
    const xb0 = wallBot.l + (wallBot.r - wallBot.l) * t0, xb1 = wallBot.l + (wallBot.r - wallBot.l) * t1;
    return { d: `M${f(xt0)} ${wallTop.y} L${f(xt1)} ${wallTop.y} L${f(xb1)} ${wallBot.y} L${f(xb0)} ${wallBot.y}Z`, fill: j % 2 ? C.red : C.cream };
  });
  const roof = `M${apex.x} ${apex.y} C82 50 46 80 ${roofL} ${eave} L${roofR} ${eave} C154 80 118 50 ${apex.x} ${apex.y}Z`;
  const wall = `M${wallTop.l} ${wallTop.y} L${wallTop.r} ${wallTop.y} L${wallBot.r} ${wallBot.y} L${wallBot.l} ${wallBot.y}Z`;
  return (
    <svg className={`ck-tent${className ? ` ${className}` : ""}`} viewBox="0 0 200 172" aria-hidden focusable="false" style={style}>
      <defs>
        <clipPath id={`${id}r`}>
          <path d={roof} />
        </clipPath>
        <clipPath id={`${id}w`}>
          <path d={wall} />
        </clipPath>
      </defs>
      <ellipse cx="100" cy="162" rx="94" ry="6.5" fill={C.ink} opacity=".16" />
      {/* the pennant on its pole */}
      <path d="M100 6 L100 32" stroke={C.ink} strokeWidth="1.4" strokeLinecap="round" />
      <path className="ck-tent__flag" d="M100 7 C106 6 114 10 123 9 L117 14 L123 19 C114 20 106 16 100 17Z" fill={C.red} stroke={C.ink} strokeWidth=".9" strokeLinejoin="round" />
      <circle cx="100" cy="6" r="1.8" fill={C.gold} stroke={C.ink} strokeWidth=".7" />
      {/* the walls */}
      <g clipPath={`url(#${id}w)`}>
        {walls.map((w, i) => (
          <path key={i} d={w.d} fill={w.fill} />
        ))}
        <rect x="0" y={wallTop.y} width="200" height="10" fill={C.ink} opacity=".12" />
      </g>
      <path d={wall} fill="none" stroke={C.ink} strokeWidth="1.1" strokeLinejoin="round" />
      {/* the doorway, its flaps tied back */}
      <path d="M100 112 C95 130 88 148 82 160 L118 160 C112 148 105 130 100 112Z" fill={C.navy} />
      <path d="M100 112 C94 126 86 140 76 160 L84 160 C88 146 92 134 90 130 C94 124 97 118 100 112Z" fill={C.paper} stroke={C.ink} strokeWidth=".9" strokeLinejoin="round" />
      <path d="M100 112 C106 126 114 140 124 160 L116 160 C112 146 108 134 110 130 C106 124 103 118 100 112Z" fill={C.paper} stroke={C.ink} strokeWidth=".9" strokeLinejoin="round" />
      <circle cx="90" cy="130" r="1.6" fill={C.gold} stroke={C.ink} strokeWidth=".6" />
      <circle cx="110" cy="130" r="1.6" fill={C.gold} stroke={C.ink} strokeWidth=".6" />
      {/* the roof */}
      <g clipPath={`url(#${id}r)`}>
        {wedges.map((w, i) => (
          <path key={i} d={w.d} fill={w.fill} />
        ))}
        <path d={`M${apex.x} ${apex.y} C82 50 46 80 ${roofL} ${eave} L${roofL} ${eave + 4} L${apex.x} ${apex.y}`} fill={C.ink} opacity=".08" />
      </g>
      <path d={roof} fill="none" stroke={C.ink} strokeWidth="1.1" strokeLinejoin="round" />
      {/* the valance */}
      {scallops.map((s, i) => (
        <path key={i} d={s.d} fill={s.fill} stroke={C.ink} strokeWidth=".9" strokeLinejoin="round" />
      ))}
      <rect x={roofL - 1} y={eave - 3} width={roofR - roofL + 2} height="4" rx="1.5" fill={C.gold} stroke={C.ink} strokeWidth=".9" />
      {/* little flags at the eaves */}
      <path d={`M${roofL} ${eave - 2} L${roofL - 2} ${eave - 16}`} stroke={C.ink} strokeWidth="1" strokeLinecap="round" />
      <path d={`M${roofL - 2} ${eave - 16} L${roofL - 13} ${eave - 13} L${roofL - 2} ${eave - 10}Z`} fill={C.blue} stroke={C.ink} strokeWidth=".8" strokeLinejoin="round" />
      <path d={`M${roofR} ${eave - 2} L${roofR + 2} ${eave - 16}`} stroke={C.ink} strokeWidth="1" strokeLinecap="round" />
      <path d={`M${roofR + 2} ${eave - 16} L${roofR + 13} ${eave - 13} L${roofR + 2} ${eave - 10}Z`} fill={C.blue} stroke={C.ink} strokeWidth=".8" strokeLinejoin="round" />
    </svg>
  );
}

const BUNTING = [C.red, C.gold, C.blue, C.cream, C.teal];

/** A string of pennants, sagging between its two ends. */
export function Bunting({ className, flags = 11, sag = 22, colors = BUNTING, style }: { className?: string; flags?: number; sag?: number; colors?: string[]; style?: CSSProperties }) {
  const W = 300;
  const P0 = { x: 0, y: 4 }, P1 = { x: W / 2, y: 4 + sag * 2 }, P2 = { x: W, y: 4 };
  const at = (t: number) => ({ x: (1 - t) ** 2 * P0.x + 2 * (1 - t) * t * P1.x + t ** 2 * P2.x, y: (1 - t) ** 2 * P0.y + 2 * (1 - t) * t * P1.y + t ** 2 * P2.y });
  const gap = 0.18;
  const pennants = Array.from({ length: flags }, (_, i) => {
    const t0 = (i + gap / 2) / flags, t1 = (i + 1 - gap / 2) / flags;
    const a = at(t0), b = at(t1), m = at((t0 + t1) / 2);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    // the tip hangs straight down from the middle of its top edge
    return { d: `M${f(a.x)} ${f(a.y)} L${f(b.x)} ${f(b.y)} L${f(m.x)} ${f(m.y + len * 1.15)}Z`, fill: colors[i % colors.length], i };
  });
  return (
    <svg className={`ck-bunting${className ? ` ${className}` : ""}`} viewBox={`0 0 ${W} ${f(4 + sag + 34)}`} aria-hidden focusable="false" style={style}>
      <path d={`M${P0.x} ${P0.y} Q${P1.x} ${P1.y} ${P2.x} ${P2.y}`} fill="none" stroke={C.ink} strokeWidth="1.1" />
      {pennants.map((p) => (
        <path key={p.i} className="ck-bunting__flag" d={p.d} fill={p.fill} stroke={C.ink} strokeWidth=".9" strokeLinejoin="round" style={{ ["--n" as string]: p.i }} />
      ))}
    </svg>
  );
}

/** A balloon on its string, in any colour. */
export function Balloon({ className, color = C.red, style }: { className?: string; color?: string; style?: CSSProperties }) {
  return (
    <svg className={`ck-balloon${className ? ` ${className}` : ""}`} viewBox="0 0 40 100" aria-hidden focusable="false" style={style}>
      <path d="M20 54 C15 64 25 72 19 82 C16 88 22 94 20 100" fill="none" stroke={C.ink} strokeWidth=".9" strokeLinecap="round" />
      <path d="M17.6 50 L22.4 50 L21.6 54.5 L18.4 54.5Z" fill={shade(color, 0.78)} stroke={C.ink} strokeWidth=".7" strokeLinejoin="round" />
      <path d="M20 2 C31 2 38 11 38 22 C38 36 27 47 20 50 C13 47 2 36 2 22 C2 11 9 2 20 2Z" fill={color} stroke={C.ink} strokeWidth=".9" />
      <path d="M30 8 C37 14 38 26 33 35 C29 42 24 46 20 50 C26 43 33 33 32 22 C31.5 16 31 12 30 8Z" fill={shade(color, 0.8)} opacity=".55" />
      <ellipse cx="12.5" cy="15" rx="2.6" ry="6.2" transform="rotate(-24 12.5 15)" fill="#fff" opacity=".5" />
    </svg>
  );
}

/** A Ferris wheel on its A-frame, its cars in turn red, mustard and blue; the rim's bulbs twinkle. */
export function FerrisWheel({ className, style }: { className?: string; style?: CSSProperties }) {
  const cx = 70, cy = 64, R = 52;
  const cars = 12;
  const pts = Array.from({ length: cars }, (_, i) => {
    const a = (i / cars) * Math.PI * 2 - Math.PI / 2;
    return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, i };
  });
  const bulbs = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return { x: cx + Math.cos(a) * (R - 6), y: cy + Math.sin(a) * (R - 6), i };
  });
  const carColor = [C.red, C.gold, C.blue];
  return (
    <svg className={`ck-ferris${className ? ` ${className}` : ""}`} viewBox="0 0 140 164" aria-hidden focusable="false" style={style}>
      <ellipse cx="70" cy="158" rx="58" ry="4.5" fill={C.ink} opacity=".14" />
      <path d={`M${cx} ${cy} L30 156 M${cx} ${cy} L110 156 M40 120 L100 120`} stroke={C.ink} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M24 156 H116" stroke={C.ink} strokeWidth="2.4" strokeLinecap="round" />
      <g>
        {pts.map((p) => (
          <path key={p.i} d={`M${cx} ${cy} L${f(p.x)} ${f(p.y)}`} stroke={C.ink} strokeWidth=".9" />
        ))}
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.ink} strokeWidth="2" />
        <circle cx={cx} cy={cy} r={R - 6} fill="none" stroke={C.goldDp} strokeWidth="1" />
        {bulbs.map((b) => (
          <circle key={b.i} className="ck-ferris__bulb" cx={f(b.x)} cy={f(b.y)} r="1.5" fill={C.paper} stroke={C.goldDp} strokeWidth=".5" style={{ ["--n" as string]: b.i % 4 }} />
        ))}
        <circle cx={cx} cy={cy} r="6" fill={C.red} stroke={C.ink} strokeWidth="1.1" />
        <circle cx={cx} cy={cy} r="2" fill={C.gold} />
      </g>
      {pts.map((p) => (
        <g key={p.i}>
          <path d={`M${f(p.x)} ${f(p.y)} L${f(p.x)} ${f(p.y + 4)}`} stroke={C.ink} strokeWidth=".9" />
          <path d={`M${f(p.x - 6)} ${f(p.y + 4)} H${f(p.x + 6)} C${f(p.x + 6)} ${f(p.y + 11)} ${f(p.x - 6)} ${f(p.y + 11)} ${f(p.x - 6)} ${f(p.y + 4)}Z`} fill={carColor[p.i % 3]} stroke={C.ink} strokeWidth=".9" strokeLinejoin="round" />
        </g>
      ))}
    </svg>
  );
}

/** A circus pedestal drum, red with a band of sage and cream triangles, gold rims. */
export function Pedestal({ className, style }: { className?: string; style?: CSSProperties }) {
  const id = useId().replace(/:/g, "");
  const T = 8, w = 148 / T;
  const body = "M6 14 L6 50 A74 12 0 0 0 154 50 L154 14 A74 10 0 0 1 6 14Z";
  return (
    <svg className={`ck-pedestal${className ? ` ${className}` : ""}`} viewBox="0 0 160 70" aria-hidden focusable="false" style={style}>
      <defs>
        <clipPath id={`${id}b`}>
          <path d={body} />
        </clipPath>
      </defs>
      <path d={body} fill={C.red} />
      <g clipPath={`url(#${id}b)`}>
        {Array.from({ length: T }, (_, k) => (
          <path key={k} d={`M${f(6 + k * w)} 20 L${f(6 + (k + 1) * w)} 20 L${f(6 + (k + 0.5) * w)} 48Z`} fill={k % 2 ? C.cream : C.teal} stroke={C.ink} strokeWidth=".8" strokeLinejoin="round" />
        ))}
        <path d="M6 50 A74 12 0 0 0 154 50 L154 66 L6 66Z" fill={C.gold} />
        <rect x="0" y="14" width="160" height="6" fill={C.gold} />
        <path d="M120 10 L154 10 L154 70 L120 70Z" fill={C.ink} opacity=".1" />
      </g>
      <path d={body} fill="none" stroke={C.ink} strokeWidth="1.1" strokeLinejoin="round" />
      <ellipse cx="80" cy="14" rx="74" ry="10" fill={C.cream} stroke={C.ink} strokeWidth="1.1" />
      <ellipse cx="80" cy="14" rx="62" ry="7" fill="none" stroke={C.goldDp} strokeWidth=".9" />
    </svg>
  );
}

/** An awning's edge: red and cream stripes ending in a row of scallops, gold-trimmed (stretched to
 *  whatever it's laid across). */
export function Valance({ className, scallops = 12 }: { className?: string; scallops?: number }) {
  const W = 300, H = 30, band = 14;
  const sw = W / scallops;
  return (
    <svg className={`ck-valance${className ? ` ${className}` : ""}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden focusable="false">
      {Array.from({ length: scallops }, (_, i) => (
        <path key={i} d={`M${f(i * sw)} 0 H${f((i + 1) * sw)} V${band} A${f(sw / 2)} ${H - band} 0 0 1 ${f(i * sw)} ${band}Z`} fill={i % 2 ? C.cream : C.red} stroke={C.ink} strokeWidth=".8" vectorEffect="non-scaling-stroke" />
      ))}
      <rect x="0" y={band - 3} width={W} height="2.4" fill={C.gold} />
    </svg>
  );
}

