import type { CSSProperties, ReactNode } from "react";
import type { ImageAsset } from "../../content/types";
import { PhotoSlot } from "../shared/PhotoSlot";
import { KIT_META } from "./kit-meta";

// Scrapbook's paper kit: every piece is a Blender render (~/rsvp-renders/scrapbook), seen from
// straight above under one key light from the top left, with its shadow rendered on its own.
//   lit pieces (prints, stamp, tape, photo corners): a shape mask the page fills (a photo, the
//     palette's colour, a washi pattern) + a white/black light layer over it. No blend modes, so
//     they animate cleanly and any palette works.
//   baked pieces (paper clip, kraft tag): full colour.
//   sheets (deckle note, cardstock, ticket): 9-slice border-images, so they stretch to any text.
// Sizes are real millimetres times --k (CSS px per mm, set on .sb from the container width).

const V = "v=1";
export const kitUrl = (n: string) => `/event-templates/scrapbook/kit/${n}.webp?${V}`;
export const flowerUrl = (n: string) => `/event-templates/scrapbook/kit/flowers/${n}.webp?${V}`;

type Vars = Record<string, string | number>;
const boxVars = (name: string): Vars => {
  const m = KIT_META[name];
  return { "--bw": m.box[2], "--bh": m.box[3], "--bx": m.box[0], "--by": m.box[1], "--sw": m.sh[0], "--shh": m.sh[1] };
};

export type Wash = "plain" | "grid" | "dots" | "stripe" | "kraft" | "blush";

/** One rendered piece. `fill` / `fillClass` colour a lit piece; children sit inside its shape. */
export function Piece({
  name,
  lit = true,
  fillClass = "",
  fill,
  tilt = 0,
  s,
  className = "",
  style,
  children,
  over,
  eager,
  ...rest
}: {
  name: string;
  lit?: boolean;
  fillClass?: string;
  fill?: string;
  tilt?: number;
  s?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  /** drawn over the piece, not clipped to its shape (tape on a print, photo corners) */
  over?: ReactNode;
  eager?: boolean;
} & Record<string, unknown>) {
  const load = eager ? "eager" : "lazy";
  return (
    <div className={`sbk ${className}`} style={{ ...boxVars(name), "--tilt": `${tilt}deg`, ...(s ? { "--s": s } : {}), ...style } as CSSProperties} {...rest}>
      <img className="sbk__sh" src={kitUrl(`${name}_sh`)} alt="" aria-hidden loading={load} decoding="async" />
      {lit ? (
        <>
          <div className={`sbk__fill ${fillClass}`} style={{ WebkitMaskImage: `url(${kitUrl(`${name}_m`)})`, maskImage: `url(${kitUrl(`${name}_m`)})`, ...(fill ? { background: fill } : {}) }}>
            {children}
          </div>
          <img className="sbk__lt" src={kitUrl(name)} alt="" aria-hidden loading={load} decoding="async" />
        </>
      ) : (
        <>
          <img className="sbk__img" src={kitUrl(name)} alt="" aria-hidden loading={load} decoding="async" />
          {children}
        </>
      )}
      {over}
    </div>
  );
}

export type TapeSpec = { v?: "a" | "b" | "c" | "d"; wash?: Wash; edge?: "top" | "bottom" | "left" | "right"; t?: number; jit?: number; cover?: number };

/** A strip of washi tape laid ALONG its parent's edge (parallel to it), straddling the edge so
 *  part of the strip lies on the page and part laps onto the photo. `t` is where along the edge
 *  it sits; `cover` (~0.4) is how much of the thin strip's width laps onto the photo; `jit` tilts
 *  it a few degrees off true. --offx/--offy slide it outward along the edge's normal. */
export function Tape({ v = "a", wash = "plain", edge = "top", t = 0.5, jit = 0, cover = 0.4 }: TapeSpec) {
  const ang = (edge === "left" || edge === "right" ? 90 : 0) + jit;
  const mag = 0.5 - cover; // how far to push the strip off the photo, in strip-widths
  const off = { top: [0, -mag], bottom: [0, mag], left: [-mag, 0], right: [mag, 0] }[edge];
  const pos: CSSProperties =
    edge === "top" || edge === "bottom" ? { left: `${t * 100}%`, top: edge === "top" ? "0%" : "100%" } : { top: `${t * 100}%`, left: edge === "left" ? "0%" : "100%" };
  return <Piece name={`tape_${v}`} fillClass={`sb-wash sb-wash--${wash}`} tilt={ang} className="sbk--tape" style={{ ...pos, "--offx": off[0], "--offy": off[1] } as CSSProperties} />;
}

const CORNERS: [string, string, number][] = [
  ["0%", "0%", 0],
  ["100%", "0%", 90],
  ["100%", "100%", 180],
  ["0%", "100%", 270],
];

/** A photo print (4:5 or 4:3), its corners curling a little, held by tape or photo corners. */
export function Print({
  image,
  editorPreview,
  wide = false,
  tilt = 0,
  s,
  tapes = [],
  corners = false,
  className = "",
  style,
  eager,
  ...rest
}: {
  image?: ImageAsset | null;
  editorPreview?: boolean;
  wide?: boolean;
  tilt?: number;
  s?: number;
  tapes?: TapeSpec[];
  corners?: boolean;
  className?: string;
  style?: CSSProperties;
  eager?: boolean;
} & Record<string, unknown>) {
  if (!image && !editorPreview) return null;
  return (
    <Piece
      name={wide ? "print43" : "print45"}
      fill="#fbf8f2"
      tilt={tilt}
      s={s}
      eager={eager}
      className={`sb-print ${className}`}
      style={style}
      data-reveal
      over={
        <>
          {corners
            ? CORNERS.map(([x, y, r]) => (
                <Piece key={r} name="corner" fillClass="sb-corner" tilt={r} className="sbk--corner" style={{ left: x, top: y }} />
              ))
            : null}
          {tapes.map((tp, i) => (
            <Tape key={i} {...tp} />
          ))}
        </>
      }
      {...rest}
    >
      <div className="sbk__photo">
        <PhotoSlot image={image} editorPreview={editorPreview} className="sb-print__img" eager={eager} />
      </div>
    </Piece>
  );
}

/** A real pressed flower from a 1924 album (Smithsonian Libraries, public domain). */
export function Flower({ n, className = "", style, tilt = 0 }: { n: "phlox" | "bluebells" | "adder" | "stem" | "saxifrage" | "beauty"; className?: string; style?: CSSProperties; tilt?: number }) {
  return <img className={`sb-flower sb-flower--${n} ${className}`} src={flowerUrl(n)} alt="" aria-hidden loading="lazy" decoding="async" data-reveal style={{ "--tilt": `${tilt}deg`, ...style } as CSSProperties} />;
}

/** A sheet that grows with its text: a deckle-edged cotton note, or cut cardstock. */
export function Sheet({ kind = "note", className = "", tilt = 0, children, style, ...rest }: { kind?: "note" | "card"; className?: string; tilt?: number; children: ReactNode; style?: CSSProperties } & Record<string, unknown>) {
  return (
    <div className={`sb-sheet sb-sheet--${kind} ${className}`} style={{ "--tilt": `${tilt}deg`, ...style } as CSSProperties} {...rest}>
      <div className="sb-sheet__in">{children}</div>
    </div>
  );
}

/** A die-cut ticket: `children` on the main part, `stub` on the torn-off end. */
export function Ticket({ children, stub, className = "", tilt = 0, ...rest }: { children: ReactNode; stub: ReactNode; className?: string; tilt?: number } & Record<string, unknown>) {
  return (
    <div className={`sb-ticket ${className}`} style={{ "--tilt": `${tilt}deg` } as CSSProperties} {...rest}>
      <div className="sb-ticket__in">
        <div className="sb-ticket__main">{children}</div>
      </div>
      <div className="sb-ticket__stub">{stub}</div>
    </div>
  );
}

/** A paper clip, for a note's top edge. */
export const Clip = ({ className = "", tilt = -4, s = 0.78 }: { className?: string; tilt?: number; s?: number }) => <Piece name="clip" lit={false} tilt={tilt} s={s} className={`sbk--clip ${className}`} />;

/** A postage stamp: the couple's photo (or the palette's colour with a year). */
export function Stamp({ image, label, className = "", tilt = 6 }: { image?: ImageAsset | null; label?: ReactNode; className?: string; tilt?: number }) {
  return (
    <Piece name="stamp" fill="#fbf8f2" tilt={tilt} className={`sb-stamp ${className}`}>
      <div className="sb-stamp__in">{image?.masterUrl ? <PhotoSlot image={image} className="sb-print__img" /> : <span>{label}</span>}</div>
    </Piece>
  );
}
