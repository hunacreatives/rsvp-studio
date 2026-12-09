import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { LAYOUT, type LayerName } from "./layout";

// Vellum's pieces. The card, the vellum jacket and the silk ribbon are Cycles renders (top-down,
// orthographic: ~/rsvp-renders/vellum, scene.py → post.py → /public/event-templates/vellum).
// Every piece is rendered twice: the piece alone in neutral grey (flat = 50%), tinted here with
// the palette colour through hard-light so every palette still works; and its shadow alone,
// laid on as it is. The linen and the insert cards' cotton are grey tiles tinted the same way.
// All words stay live HTML on top.

export const ART = "/event-templates/vellum/";
export const ART_FILES = (["card", "card_sh", "vellum", "vellum_sh", "band_l", "band_l_sh", "band_r", "band_r_sh", "bow", "bow_sh"] as const).map((f) => `${ART}${f}.webp`);

/** Where a layer sits on the stage (168 x 232 mm), in % of it. */
export const box = (name: LayerName): CSSProperties => {
  const b = LAYOUT[name];
  return { left: `${b.left}%`, top: `${b.top}%`, width: `${b.width}%`, height: `${b.height}%` };
};

/** A rendered piece in a colour: its alpha cuts the shape, its grey shading lights the colour. */
export function Lit({ name, color, className = "", children }: { name: LayerName; color: string; className?: string; children?: ReactNode }) {
  const url = `url("${ART}${name}.webp")`;
  return (
    <div className={`vl-lit ${className}`} style={{ ...box(name), background: color, WebkitMaskImage: url, maskImage: url }} aria-hidden>
      <img src={`${ART}${name}.webp`} alt="" draggable={false} />
      {children}
    </div>
  );
}

/** A piece's shadow (warm near-black with alpha). */
export function Shadow({ name, className = "" }: { name: LayerName; className?: string }) {
  return <img className={`vl-sh ${className}`} src={`${ART}${name}.webp`} alt="" aria-hidden draggable={false} style={box(name)} />;
}

/** A softly torn edge around a w x h box: two layers of smooth noise, ~1.5 px deep. */
function softDeckle(w: number, h: number, seed: number) {
  const m = 2.2;
  const wave = (s: number) =>
    Math.sin(s * 0.21 + seed * 1.7) * 0.7 + Math.sin(s * 0.53 + seed * 4.1) * 0.45 + Math.sin(s * 1.37 + seed * 2.3) * 0.28 + Math.sin(s * 3.1 + seed * 7.9) * 0.14;
  const pts: string[] = [];
  const step = 3;
  let s = 0;
  const push = (x: number, y: number) => pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  for (let x = m; x <= w - m; x += step, s += step) push(x, m + wave(s));
  for (let y = m; y <= h - m; y += step, s += step) push(w - m + wave(s), y);
  for (let x = w - m; x >= m; x -= step, s += step) push(x, h - m + wave(s));
  for (let y = h - m; y >= m; y -= step, s += step) push(m + wave(s), y);
  return `M${pts.join("L")}Z`;
}

/** The element's border box (the clip covers the padding too; contentRect would leave it out). */
function useBorderBox(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.offsetWidth, h = el.offsetHeight;
      setSize((s) => (Math.abs(s.w - w) < 0.5 && Math.abs(s.h - h) < 0.5 ? s : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** An insert card: cotton paper with a softly torn edge, lying a little askew on the linen. */
export function Insert({ children, tilt = 0, seed = 1, className = "", id, edit }: { children: ReactNode; tilt?: number; seed?: number; className?: string; id?: string; edit?: Record<string, string> }) {
  const ref = useRef<HTMLDivElement>(null);
  const { w, h } = useBorderBox(ref);
  const clip = useMemo(() => (w && h ? `path("${softDeckle(w, h, seed)}")` : undefined), [w, h, seed]);
  return (
    <section id={id} className={`vl-insert ${className}`} style={{ ["--tilt" as string]: `${tilt}deg` }} {...edit}>
      <div ref={ref} className="vl-insert__paper" style={clip ? { clipPath: clip } : undefined}>
        {children}
      </div>
    </section>
  );
}

/** A small rule with a lozenge, between the title and the words. */
export function Rule() {
  return (
    <svg className="vl-rule" viewBox="0 0 120 10" aria-hidden>
      <path d="M8 5H52M68 5H112" stroke="currentColor" strokeWidth=".8" strokeOpacity=".55" />
      <path d="M60 1.6L63.4 5 60 8.4 56.6 5Z" fill="none" stroke="currentColor" strokeWidth=".8" />
    </svg>
  );
}
