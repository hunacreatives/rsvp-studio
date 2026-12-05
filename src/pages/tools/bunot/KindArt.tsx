import { Character } from "@/components/CharacterLoader";
import { Bowl, Hat } from "./BunotScene";
import type { Kind } from "./api";

// The picture on each "What's your exchange?" card: our characters and the scene's flat props,
// showing what that exchange is, not describing it.

function Box({ body, ribbon, w = 36, h = 30, n }: { body: string; ribbon: string; w?: number; h?: number; n?: number }) {
  return (
    <svg viewBox={`0 0 ${w + 8} ${h + 14}`} style={{ width: w * 1.6, display: "block", overflow: "visible" }} aria-hidden>
      <rect x="4" y="12" width={w} height={h} rx="4" fill={body} />
      <rect x="2" y="12" width={w + 4} height={h * 0.24} rx="3" fill={body} />
      <rect x={4 + w / 2 - 3.5} y="12" width="7" height={h} fill={ribbon} />
      <path d={`M${4 + w / 2} 12 C${w / 2 - 10} 0 ${w / 2 - 14} 10 ${4 + w / 2} 12`} fill={ribbon} />
      <path d={`M${4 + w / 2} 12 C${w / 2 + 18} 0 ${w / 2 + 22} 10 ${4 + w / 2} 12`} fill={ribbon} />
      {n !== undefined ? (
        <>
          <circle cx={w - 2} cy={h + 4} r="9" fill="#fff" />
          <text x={w - 2} y={h + 8} textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif" fill="#000727">
            {n}
          </text>
        </>
      ) : null}
    </svg>
  );
}

function Hatted({ name, width, hat, faceLeft }: { name: string; width: number; hat: { l: number; t: number; w: number; r: number; flip?: boolean }; faceLeft?: boolean }) {
  return (
    <div style={{ position: "relative", width }}>
      <Character name={name} faceLeft={faceLeft} />
      <div style={{ position: "absolute", left: `${hat.l}%`, top: `${hat.t}%`, width: `${hat.w}%`, transform: `rotate(${hat.r}deg)` }}>
        <Hat flip={hat.flip} />
      </div>
    </div>
  );
}

export default function KindArt({ kind }: { kind: Kind }) {
  if (kind === "weekly")
    return (
      <div className="bn-art">
        <Hatted name="pink" width={92} hat={{ l: 6, t: -30, w: 44, r: -16 }} />
        <div className="bn-art-row">
          <Box body="#ffc800" ribbon="#ff7052" w={20} h={16} />
          <Box body="#3fb6dc" ribbon="#fff" w={24} h={20} />
          <Box body="#ff7052" ribbon="#ffc800" w={34} h={30} />
        </div>
      </div>
    );
  if (kind === "once")
    return (
      <div className="bn-art">
        <div style={{ width: 92 }}>
          <Bowl />
        </div>
        <Hatted name="blue" width={74} hat={{ l: 24, t: -27, w: 56, r: -6 }} />
      </div>
    );
  if (kind === "numbers")
    return (
      <div className="bn-art">
        <div className="bn-art-row">
          <Box body="#7540ee" ribbon="#ffc800" w={28} h={24} n={1} />
          <Box body="#3fb6dc" ribbon="#fff" w={28} h={24} n={2} />
          <Box body="#ff7052" ribbon="#ffc800" w={28} h={24} n={3} />
        </div>
      </div>
    );
  return (
    <div className="bn-art">
      <Hatted name="orange" width={84} hat={{ l: 20, t: -24, w: 50, r: 10, flip: true }} faceLeft />
      <div className="bn-art-steal">
        <Box body="#2dc76d" ribbon="#ff7052" w={32} h={28} />
        <svg viewBox="0 0 60 30" className="bn-art-arrow" aria-hidden>
          <path d="M56 22 C40 2 18 2 6 16" fill="none" stroke="#000727" strokeWidth="3" strokeLinecap="round" opacity=".55" />
          <path d="M2 10 L6 18 L14 14" fill="none" stroke="#000727" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity=".55" />
        </svg>
      </div>
    </div>
  );
}
