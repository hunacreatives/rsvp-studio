import type { CSSProperties, ReactNode } from "react";
import { FRAMES, LAYOUT, type LayerName } from "./layout";

// Liham's pieces. The envelope, the wax seal and the letter's first page are Cycles renders (top
// down, orthographic: ~/rsvp-renders/liham, pieces.py → post.py → /public/event-templates/liham).
// Each tinted piece comes as two images: its shape (NAME_m, the page fills it with the palette
// colour) and its light (NAME, white and black with alpha over that colour — the same as a
// hard-light blend, but with no blend mode, so it holds up inside the 3D flap and fold). Shadows
// are their own images, laid on as they are. All words stay live HTML on top.

export const ART = "/event-templates/liham/";
const TINTED = ["env_front", "env_liner", "env_flaps", "env_top", "env_open", "seal", "page1"] as const;
const SHADOWS = ["env_sh", "env_flaps_sh", "env_top_sh", "env_open_sh", "seal_sh", "page1_sh"] as const;
export const ART_FIRST = [...TINTED.flatMap((n) => [`${ART}${n}_m.webp`, `${ART}${n}.webp`]), `${ART}desk.webp`];
export const ART_LATER = [...SHADOWS.map((n) => `${ART}${n}.webp`), `${ART}paper.webp`];

type Group = keyof typeof FRAMES;

/** Where a layer sits in its group's frame, in % of it. */
const box = (name: LayerName): CSSProperties => {
  const b = LAYOUT[name];
  return { left: `${b.left}%`, top: `${b.top}%`, width: `${b.width}%`, height: `${b.height}%` };
};

/** A group's frame: w x h mm on screen (--k px per mm), its origin where the parent's CSS puts it. */
export function Frame({ group, className = "", style, children }: { group: Group; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const f = FRAMES[group];
  return (
    <div className={`lh-frame ${className}`} style={{ ["--fw" as string]: f.w, ["--fh" as string]: f.h, ["--fcx" as string]: f.cx, ["--fcy" as string]: f.cy, ...style }}>
      {children}
    </div>
  );
}

/** A rendered piece in a colour: the shape filled flat, its own light and shade laid over it. */
export function Piece({ name, color, paper = false, className = "" }: { name: (typeof TINTED)[number]; color: string; paper?: boolean; className?: string }) {
  const m = `url("${ART}${name}_m.webp")`;
  return (
    <div className={`lh-piece${paper ? " lh-piece--paper" : ""} ${className}`} style={box(name)} aria-hidden>
      {/* paper: the letter stock's fibres (a grey tile, hard-light inside this one background) under the light */}
      <div className="lh-piece__fill" style={{ backgroundColor: color, WebkitMaskImage: m, maskImage: m }} />
      <img src={`${ART}${name}.webp`} alt="" draggable={false} />
    </div>
  );
}

/** A piece's shadow (warm near-black with alpha). */
export function Shadow({ name, className = "" }: { name: (typeof SHADOWS)[number]; className?: string }) {
  return <img className={`lh-sh ${className}`} src={`${ART}${name}.webp`} alt="" aria-hidden draggable={false} style={box(name)} />;
}

/** A page of the letter after the first: the same cream stock, lying a little askew on the desk. */
export function Sheet({ children, tilt = 0, n, className = "", id, edit }: { children: ReactNode; tilt?: number; n?: number; className?: string; id?: string; edit?: Record<string, string> }) {
  return (
    <section id={id} className={`lh-sheet ${className}`} style={{ ["--tilt" as string]: `${tilt}deg` }} {...edit}>
      {children}
      {n ? <p className="lh-sheet__n" aria-hidden>{`– ${n} –`}</p> : null}
    </section>
  );
}

/** A fine rule under a heading, as on engraved stationery. */
export function Rule() {
  return <span className="lh-rule" aria-hidden />;
}
