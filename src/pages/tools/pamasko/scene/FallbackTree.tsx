// The tree drawn flat, for phones without WebGL or when the 3D view is lost: the same felt
// colours, parol and banig, and a few of the gifts. No three.js here.
import { useId } from "react";
import type { Look, SceneGift } from "../looks";
import { FELT, PAROL_COLORS, RIBBON_COLORS, WRAP_SWATCH } from "./palette";

function star(cx: number, cy: number, R: number, r: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r : R;
    return `${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`;
  }).join(" ");
}

function tierPath(cx: number, yTop: number, yEdge: number, rt: number, rb: number, k: number, droop: number) {
  let d = `M${cx - rt},${yTop} L${cx - rb},${yEdge}`;
  const step = (2 * rb) / k;
  for (let i = 0; i < k; i++) {
    const x0 = cx - rb + i * step;
    d += ` Q${x0 + step / 2},${yEdge + droop * 2} ${x0 + step},${yEdge}`;
  }
  return `${d} L${cx + rt},${yTop} Z`;
}

const SPOTS = [
  [150, 352, 46, 36],
  [236, 356, 40, 42],
  [196, 366, 56, 26],
  [108, 344, 34, 30],
  [282, 346, 38, 30],
  [262, 372, 44, 28],
  [128, 372, 40, 26],
];

export default function FallbackTree({ look, gifts, className }: { look: Look; gifts: SceneGift[]; className?: string }) {
  const id = useId().replace(/:/g, "");
  const f = FELT[look.tree];
  const p = PAROL_COLORS[look.parol];
  const tiers = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    const rb = 150 * (1 - t) + 40 * t;
    const yEdge = 318 - i * 38;
    return { d: tierPath(200, yEdge - 58, yEdge, rb * 0.35, rb, 9 - Math.floor(i / 2), 6 + 6 * (1 - t)), yEdge };
  });
  const shown = [...gifts].sort((a, b) => a.seq - b.seq).slice(0, SPOTS.length);
  return (
    <svg className={className} viewBox="0 0 400 420" role="img" aria-label="A Christmas tree with a parol on top" style={{ display: "block", width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor={p.glow} stopOpacity="0.85" />
          <stop offset="1" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={f.light} />
          <stop offset="0.7" stopColor={f.base} />
          <stop offset="1" stopColor={f.dark} />
        </linearGradient>
      </defs>
      <ellipse cx="200" cy="356" rx="186" ry="44" fill="#000" opacity="0.25" />
      <ellipse cx="200" cy="350" rx="180" ry="40" fill="#cfae74" />
      <ellipse cx="200" cy="350" rx="142" ry="31" fill="none" stroke="#b4232f" strokeWidth="7" strokeDasharray="10 6" opacity="0.85" />
      <ellipse cx="200" cy="350" rx="162" ry="36" fill="none" stroke="#7a5530" strokeWidth="3" />
      <rect x="191" y="300" width="18" height="44" fill="#4a2f1d" />
      {tiers.map((t, i) => (
        <path key={i} d={t.d} fill={`url(#${id}f)`} stroke={f.dark} strokeWidth="1" strokeOpacity="0.5" />
      ))}
      {tiers.map((t, i) =>
        Array.from({ length: 5 }, (_, j) => (
          <circle key={`${i}-${j}`} cx={200 + (j - 2) * (110 - i * 14) * 0.42} cy={t.yEdge - 10 + (j % 2) * 4} r="3" fill="#ffd98f" />
        )),
      )}
      {shown.map((g, i) => {
        const [x, y, w, h] = SPOTS[i];
        return (
          <g key={g.seq}>
            <rect x={x - w / 2} y={y - h} width={w} height={h} rx="3" fill={WRAP_SWATCH[g.wrap]} />
            <rect x={x - 3} y={y - h} width="6" height={h} fill={RIBBON_COLORS[g.ribbon]} />
            <circle cx={x - 6} cy={y - h - 3} r="5" fill="none" stroke={RIBBON_COLORS[g.ribbon]} strokeWidth="3" />
            <circle cx={x + 6} cy={y - h - 3} r="5" fill="none" stroke={RIBBON_COLORS[g.ribbon]} strokeWidth="3" />
          </g>
        );
      })}
      <circle cx="200" cy="46" r="70" fill={`url(#${id}g)`} />
      <circle cx="200" cy="46" r="34" fill="none" stroke={p.frame} strokeWidth="2.5" />
      <polygon points={star(200, 46, 28, 12)} fill={p.face} stroke={p.frame} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M190,62 q-3,14 -1,24 M210,62 q3,14 1,24" stroke={p.tail} strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
