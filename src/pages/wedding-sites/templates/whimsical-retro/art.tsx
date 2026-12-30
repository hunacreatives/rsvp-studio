import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

// Whimsical Retro's art, all drawn in code: ribbons that wander round a frame, wavy stripes, flowers, the
// heart, the envelope and the little line drawings.

type Pt = [number, number];

/** The outline a ribbon follows, as points: a rounded rectangle or an ellipse, `inset` from the box. */
function outline(w: number, h: number, shape: "box" | "oval", inset: number): Pt[] {
  const pts: Pt[] = [];
  const W = Math.max(1, w - inset * 2), H = Math.max(1, h - inset * 2);
  if (shape === "oval") {
    for (let i = 0; i < 360; i++) {
      const t = (i / 360) * Math.PI * 2;
      pts.push([w / 2 + (W / 2) * Math.cos(t), h / 2 + (H / 2) * Math.sin(t)]);
    }
    return pts;
  }
  const r = Math.min(W, H) * 0.14;
  const corner = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= 16; i++) {
      const t = from + (i / 16) * (Math.PI / 2);
      pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
    }
  };
  const x0 = inset, y0 = inset, x1 = inset + W, y1 = inset + H;
  corner(x1 - r, y0 + r, -Math.PI / 2);
  corner(x1 - r, y1 - r, 0);
  corner(x0 + r, y1 - r, Math.PI / 2);
  corner(x0 + r, y0 + r, Math.PI);
  return pts;
}

/**
 * A ribbon round that outline. "wiggle" swings in and out; "loop" also runs back on itself, which
 * makes the curls. The swing varies slowly along the way, so it reads as drawn by hand.
 */
function ribbonPath(w: number, h: number, shape: "box" | "oval", kind: "wiggle" | "loop", size: number, inset: number): string {
  const base = outline(w, h, shape, inset);
  const len = [0];
  for (let i = 1; i <= base.length; i++) {
    const p = base[i - 1], q = base[i % base.length];
    len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
  }
  const total = len[base.length];
  const wave = kind === "loop" ? size * 2.5 : size * 5;
  const turns = Math.max(6, Math.round(total / wave));
  const steps = turns * 22;
  let seg = 0, d = "";
  for (let i = 0; i < steps; i++) {
    const s = (total * i) / steps;
    while (seg < base.length - 1 && len[seg + 1] < s) seg++;
    const p = base[seg], q = base[(seg + 1) % base.length];
    const l = Math.max(0.001, len[seg + 1] - len[seg]), t = (s - len[seg]) / l;
    const tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l;
    const phase = (Math.PI * 2 * turns * i) / steps, round = (Math.PI * 2 * i) / steps;
    const drift = 1 + 0.22 * Math.sin(3 * round + 1) + 0.14 * Math.sin(5 * round);
    const out = Math.sin(phase) * size * drift * (kind === "loop" ? 0.72 : 0.8);
    const along = kind === "loop" ? Math.cos(phase) * size * 0.8 * drift : 0;
    d += `${i ? "L" : "M"}${(p[0] + (q[0] - p[0]) * t + ty * out + tx * along).toFixed(1)} ${(p[1] + (q[1] - p[1]) * t - tx * out + ty * along).toFixed(1)}`;
  }
  return `${d}Z`;
}

/** A ribbon round its parent (which must be positioned). It draws itself in when its block is revealed. */
export function Ribbon({ shape = "box", kind = "wiggle", size = 14, inset = 0, stroke = 5, color, className = "" }: { shape?: "box" | "oval"; kind?: "wiggle" | "loop"; size?: number; inset?: number; stroke?: number; color: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<Pt>([0, 0]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setBox((b) => (b[0] === el.offsetWidth && b[1] === el.offsetHeight ? b : [el.offsetWidth, el.offsetHeight]));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const d = useMemo(() => (box[0] > 20 && box[1] > 20 ? ribbonPath(box[0], box[1], shape, kind, size, inset) : ""), [box, shape, kind, size, inset]);
  return (
    <span ref={ref} className={`sq-ribbon ${className}`} aria-hidden>
      {d ? (
        <svg width={box[0]} height={box[1]}>
          <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={stroke} strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      ) : null}
    </span>
  );
}

/** Wavy vertical stripes over the whole parent. */
export function WavyStripes({ color }: { color: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  return (
    <svg className="sq-stripes" width="100%" height="100%" aria-hidden>
      <defs>
        <pattern id={id} width="120" height="420" patternUnits="userSpaceOnUse">
          {[-120, 0, 120].map((x) => (
            <path key={x} transform={`translate(${x} 0)`} d="M20 0C48 70 48 140 20 210S-8 350 20 420H80C52 350 52 280 80 210S108 70 80 0Z" fill={color} />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

const PETAL = "M0 -5C-9 -14 -11 -34 0 -46C11 -34 9 -14 0 -5Z";
const ROUND = "M0 -4C-13 -12 -15 -40 0 -44C15 -40 13 -12 0 -4Z";

/** A flower: "daisy" (round petals, a middle) or "star" (narrow ones, like an ink blot). */
export function Flower({ kind = "daisy", color, middle, size, style, still = false, className = "" }: { className?: string; kind?: "daisy" | "star"; color: string; middle?: string; size: number; style?: CSSProperties; still?: boolean }) {
  const n = kind === "daisy" ? 7 : 8;
  return (
    <svg className={`sq-flower${still ? "" : " sq-flower--turn"} ${className}`} viewBox="-50 -50 100 100" width={size} height={size} style={style} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={kind === "daisy" ? ROUND : PETAL} fill={color} transform={`rotate(${(360 / n) * i + (i % 2 ? 3 : -2)}) scale(${i % 3 ? 1 : 0.92})`} />
      ))}
      {middle ? <circle r="10" fill={middle} /> : null}
    </svg>
  );
}

const HEART = "M50 91C18 66 3 48 3 29C3 13 15 4 27 4C37 4 45 9 50 19C55 9 63 4 73 4C85 4 97 13 97 29C97 48 82 66 50 91Z";

/** A photo cut out as a heart, on a heart-shaped mount a little larger and turned the other way. */
export function HeartFrame({ mount, children }: { mount: string; children: ReactNode }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  return (
    <div className="sq-heart">
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
        <clipPath id={id} clipPathUnits="objectBoundingBox">
          <path d={HEART} transform="scale(.01)" />
        </clipPath>
      </svg>
      <svg className="sq-heart__mount" viewBox="0 0 100 95" preserveAspectRatio="none" aria-hidden>
        <path d={HEART} fill={mount} />
      </svg>
      <div className="sq-heart__photo" style={{ clipPath: `url(#${id})` }}>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ line drawings (72 x 72) */

const ICONS: Record<string, ReactNode> = {
  rings: (
    <>
      <circle cx="27" cy="45" r="17" />
      <circle cx="27" cy="45" r="12.5" />
      <circle cx="48" cy="47" r="15" />
      <circle cx="48" cy="47" r="11" />
      <path d="M19 20l4-6h9l4 6-9 9zM19 20h17M24 20l3 8 4-8" />
    </>
  ),
  chapel: (
    <>
      <path d="M14 62V36l22-17 22 17v26M8 62h56M36 19V6M31 11h10" />
      <path d="M29 62V50c0-9 14-9 14 0v12M36 44v18" />
      <path d="M36 37c-8-5-3-10 0-6 3-4 8 1 0 6zM20 45v8M52 45v8" />
    </>
  ),
  drinks: (
    <>
      <path d="M8 20c1 14 24 12 23-3zM21 30l4 27M15 59l19-3M10 24c7 2 14 1 20-3" />
      <path d="M64 20c-1 14-24 12-23-3zM51 30l-4 27M57 59l-19-3M62 24c-7 2-14 1-20-3" />
      <path d="M36 4v7M27 6l3 5M45 6l-3 5" />
    </>
  ),
  dinner: (
    <>
      <path d="M12 48c0-31 48-31 48 0zM6 48h60M12 55h48M32 24c0-6 8-6 8 0" />
      <path d="M21 41c1-6 5-9 9-10M26 12c-4-4 3-5 0-9M46 12c-4-4 3-5 0-9" />
    </>
  ),
  cake: (
    <>
      <path d="M12 62V46h48v16M20 46V32h32v14M28 32V21h16v11M6 62h60" />
      <path d="M12 51c4 6 8 6 12 0 4 6 8 6 12 0 4 6 8 6 12 0 4 6 8 6 12 0M20 37c4 5 7 5 11 0 3 5 7 5 10 0 4 5 7 5 11 0" />
      <path d="M36 17c-11-7-4-14 0-8 4-6 11 1 0 8z" />
    </>
  ),
  party: (
    <>
      <circle cx="36" cy="40" r="22" />
      <path d="M36 4v14M15 34h42M15 47h42M36 18c-13 13-13 31 0 44M36 18c13 13 13 31 0 44M36 18v44" />
      <path d="M10 10v8M6 14h8M61 16v8M57 20h8M65 58v6M62 61h6" />
    </>
  ),
  car: (
    <>
      <path d="M10 50H6c-2-9 1-15 8-16 5-15 11-19 24-19 10 0 15 6 19 18 8 1 11 7 9 17h-6M26 50h20" />
      <path d="M20 33c3-9 6-12 14-12v12zM39 21c6 0 10 4 12 12H39zM42 39h5" />
      <circle cx="18" cy="51" r="7.5" />
      <circle cx="53" cy="51" r="7.5" />
      <path d="M18 51h.1M53 51h.1M36 11c-8-5-3-10 0-6 3-4 8 1 0 6z" />
    </>
  ),
  camera: (
    <>
      <path d="M8 22h14l5-8h18l5 8h14v36H8zM14 30h6" />
      <circle cx="36" cy="40" r="12" />
      <path d="M36 46c-9-6-3-11 0-6 3-5 9 0 0 6z" />
    </>
  ),
  bouquet: (
    <>
      <circle cx="36" cy="18" r="8" />
      <circle cx="21" cy="26" r="8" />
      <circle cx="51" cy="26" r="8" />
      <path d="M36 18h.1M21 26h.1M51 26h.1M24 34l10 14M48 34L38 48M36 26v22M30 48h12M31 48l-7 17M36 48v18M41 48l7 17M28 52c-9-5-9 6 0 2M44 52c9-5 9 6 0 2" />
    </>
  ),
  music: (
    <>
      <path d="M26 52V17l30-7v35M26 27l30-7" />
      <ellipse cx="19" cy="53" rx="8" ry="6" transform="rotate(-18 19 53)" />
      <ellipse cx="49" cy="46" rx="8" ry="6" transform="rotate(-18 49 46)" />
    </>
  ),
  coffee: (
    <>
      <path d="M12 28h38v16c0 10-7 16-19 16S12 54 12 44zM50 32c13-3 13 16-1 16M8 65h46" />
      <path d="M23 20c-5-5 4-7 0-13M33 20c-5-5 4-7 0-13M43 20c-5-5 4-7 0-13" />
    </>
  ),
  heart: <path d="M36 60C9 41 9 15 24 14c7 0 11 6 12 11 1-5 5-11 12-11 15 1 15 27-12 46zM20 29c0-5 2-8 5-8" />,
  dress: (
    <>
      <path d="M14 8c1 6 3 9 6 9s5-3 6-9M14 8c1 9-1 14-3 18h18c-2-4-4-9-3-18M11 26C8 40 5 52 4 63h32C35 52 32 40 29 26M20 30c-2 12-3 22-3 33" />
      <path d="M42 63V25l9-8 4 7 4-7 9 8v38zM51 17l4 24 4-24M55 41v22M51 27l8 5M59 27l-8 5M47 46h4" />
    </>
  ),
  key: (
    <>
      <circle cx="23" cy="23" r="14" />
      <path d="M23 28c-10-6-3-12 0-6 3-6 10 0 0 6zM33 33l28 28M52 52l6-6M45 45l5-5" />
    </>
  ),
  suitcase: (
    <>
      <path d="M10 24h52v36H10zM26 24v-9h20v9M20 24v36M52 24v36M16 60v5M56 60v5" />
      <path d="M36 50c-11-8-4-14 0-7 4-7 11-1 0 7z" />
    </>
  ),
  gift: (
    <>
      <path d="M12 34h48v30H12zM8 23h56v11H8zM32 23v41M40 23v41" />
      <path d="M36 23C14 21 21 3 36 23C51 3 58 21 36 23z" />
    </>
  ),
};

export function Icon({ name, size = 72, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <svg className={`sq-icon ${className}`} viewBox="0 0 72 72" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICONS[name] ?? ICONS.heart}
    </svg>
  );
}

/** The envelope on the opening screen: back, the card inside, the pocket, the flap and its wax heart. */
export function Envelope({ wax, letters }: { wax: string; letters: string }) {
  return (
    <span className="sq-env" aria-hidden>
      <span className="sq-env__back" />
      <span className="sq-env__card">
        <span>{letters}</span>
      </span>
      <svg className="sq-env__front" viewBox="0 0 320 210" preserveAspectRatio="none">
        <path d="M0 6L150 118Q160 126 170 118L320 6V200Q320 210 310 210H10Q0 210 0 200Z" fill="var(--sq-env)" />
        <path d="M3 206L138 109M317 206L182 109" stroke="rgba(60,30,20,.16)" strokeWidth="1.5" fill="none" />
      </svg>
      <span className="sq-env__flap">
        <svg viewBox="0 0 320 136" preserveAspectRatio="none">
          <path d="M0 8Q0 0 10 0H310Q320 0 320 8L172 128Q160 138 148 128Z" fill="var(--sq-flap)" />
        </svg>
      </span>
      <svg className="sq-env__seal" viewBox="0 0 100 100">
        <path d="M50 3C62 1 66 9 76 12C88 15 92 22 92 33C93 43 99 48 96 59C94 70 87 73 80 82C73 91 65 90 54 96C43 98 38 92 28 89C17 86 12 81 9 70C7 60 1 54 4 43C6 32 13 29 19 20C27 10 38 9 50 3Z" fill={wax} />
        <circle cx="50" cy="50" r="33" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="2.5" />
        <path d={HEART} transform="translate(30 32) scale(.4)" fill="rgba(255,255,255,.82)" />
      </svg>
    </span>
  );
}
