import { useEffect, type CSSProperties, type ReactNode } from "react";
import { THEATRE } from "./theatre";

// Bunot's Christmas: a paper theatre rendered in Blender (~/rsvp-teaser/bunot/diorama.py, approved
// Dec 5 2026 from Francis's references): a red scalloped proscenium with candy-cane posts and warm
// bulbs, a paper moon, stars and a parol hanging on threads, snowy hills, and our characters cut
// from paper in paper Santa hats around the bowl of folded papers.
//   BunotScene: the hero. Snow falls over it, and on a 7s loop a paper rises out of the bowl to the
//     heart's hand, opens to show a name, a "!" pops, and it's tucked away. Positions come from the
//     render (theatre.ts, written by export.py), so the paper starts at the bowl's rim.
//   NightBand: the same theatre without the cast ("sky" render), behind the person's page title,
//     the front page's cards and the party screen.
// The flat props (Bowl, Gifts, Hat) stay for the exchange-choice cards (KindArt).

const LOOP = "7s";

const CSS = `
.bt { position: relative; overflow: hidden; isolation: isolate; aspect-ratio: 16 / 9; border-radius: 28px; background: #1d1f46; }
@media (max-width: 640px) { .bt { aspect-ratio: 4 / 5; border-radius: 22px; } }
.bt > picture img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.bt-band { position: relative; overflow: hidden; isolation: isolate; background: #1d1f46 url("/tools/bunot/theatre-sky.webp?v=2") center 12% / cover no-repeat; }
@media (max-width: 640px) { .bt-band { background-image: url("/tools/bunot/theatre-sky-tall.webp?v=2"); background-position: center 8%; } }
.bt * { box-sizing: border-box; }
/* snow: moved by transform only (measured in the layer's own height, cqh). Animating the top offset made the
   browser redo the page's layout on every frame, and the whole home page stuttered. */
.bt-snow { position: absolute; inset: 0; z-index: 2; pointer-events: none; container-type: size; }
.bt-flake { position: absolute; top: 0; border-radius: 50%; background: #fff; pointer-events: none; z-index: 2; animation: bt-fall var(--d) linear var(--dl) infinite; opacity: var(--o); }
@keyframes bt-fall { 0% { transform: translate3d(0, -4cqh, 0); } 50% { transform: translate3d(var(--s), 50cqh, 0); } 100% { transform: translate3d(0, 104cqh, 0); } }
/* the paper: out of the bowl to the heart's hand, open, then tucked away. Anchors are % of the
   picture from the left and the bottom; phones use the tall render's (…m). */
.bt-slip, .bt-open, .bt-pop { position: absolute; z-index: 3; opacity: 0; }
/* its path moves a layer the size of the scene, so % means % of the picture (and no layout per frame) */
.bt-way { position: absolute; inset: 0; z-index: 3; pointer-events: none; animation: bt-way ${LOOP} ease-in-out infinite; }
@keyframes bt-way {
  0%, 12% { transform: none; }
  24% { transform: translate(calc((var(--hx) - var(--bx)) / 2), calc(var(--by) - var(--hy) - 10%)); }
  32%, 100% { transform: translate(calc(var(--hx) - var(--bx)), calc(var(--by) - var(--hy))); }
}
.bt-slip { width: 3.2%; left: var(--bx); bottom: var(--by); animation: bt-slip ${LOOP} ease-in-out infinite; }
.bt-open { width: 17%; left: calc(var(--hx) - 8.5%); bottom: calc(var(--hy) + 13%); transform-origin: 50% 100%; animation: bt-open ${LOOP} ease-in-out infinite; }
.bt-pop { width: 1.8%; left: calc(var(--hx) + 9.5%); bottom: calc(var(--hy) + 25%); animation: bt-pop ${LOOP} ease-out infinite; }
@media (max-width: 640px) {
  .bt { --bx: var(--bxm); --by: var(--bym); --hx: var(--hxm); --hy: var(--hym); }
  .bt-slip { width: 7%; } .bt-open { width: 46%; left: calc(var(--hx) - 12%); } .bt-pop { width: 4%; left: calc(var(--hx) + 33%); bottom: calc(var(--hy) + 15%); }
}
@keyframes bt-slip {
  0%, 8% { opacity: 0; transform: rotate(10deg) scale(.7); }
  12% { opacity: 1; }
  24% { transform: rotate(-12deg) scale(1); }
  32%, 36% { opacity: 1; transform: rotate(-8deg) scale(1); }
  40%, 100% { opacity: 0; }
}
@keyframes bt-open {
  0%, 36% { opacity: 0; transform: scale(.4, .25) rotate(-8deg); }
  42% { opacity: 1; transform: scale(1) rotate(-4deg); }
  44% { transform: scale(1.04) rotate(-4deg); }
  70% { opacity: 1; transform: scale(1) rotate(-4deg); }
  78% { opacity: 1; transform: translate(-20%, 40%) scale(.5, .3) rotate(-20deg); }
  82%, 100% { opacity: 0; transform: translate(-40%, 60%) scale(.3, .2) rotate(-30deg); }
}
@keyframes bt-pop { 0%, 43% { opacity: 0; transform: translateY(20%) scale(.6); } 47% { opacity: 1; transform: none; } 60% { opacity: 1; } 66%, 100% { opacity: 0; transform: translateY(-20%); } }
/* the opened paper, cut from the same paper as the theatre */
.bt-paper { position: relative; border-radius: 4px; padding: 14% 8% 16%; text-align: center; background: #fbf6ea url("/tools/bunot/paper.webp") center / 220px; box-shadow: 0 14px 26px -12px rgba(0, 0, 0, 0.6); }
.bt-paper::before, .bt-paper::after { content: ""; position: absolute; left: 0; right: 0; height: 1px; background: rgba(110, 90, 60, 0.2); }
.bt-paper::before { top: 33%; } .bt-paper::after { top: 66%; }
.bt-paper span { display: block; font-family: "Caveat", "Segoe Print", cursive; font-weight: 600; color: #1c2a52; font-size: clamp(16px, 2.5cqw, 40px); line-height: 1; white-space: nowrap; }
.bt { container-type: inline-size; }
@media (max-width: 640px) { .bt-paper span { font-size: 7cqw; } }
@media (prefers-reduced-motion: reduce) { .bt *, .bt-band * { animation: none !important; } .bt-flake, .bt-slip, .bt-pop { display: none; } .bt-open { opacity: 1; } }
`;

type V = Record<string, string>;
const vars = (v: V) => Object.fromEntries(Object.entries(v).map(([k, x]) => [`--${k}`, x])) as CSSProperties;

// Snowflakes: fixed so the scene is the same on every render (no hydration jumps).
const FLAKES = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  const size = 2 + Math.round(r(1) * 4);
  return { left: `${(r(2) * 100).toFixed(1)}%`, size, d: `${(9 + r(3) * 9).toFixed(1)}s`, dl: `${(-r(4) * 18).toFixed(1)}s`, s: `${Math.round((r(5) - 0.5) * 60)}px`, o: (0.45 + r(6) * 0.5).toFixed(2), blur: size > 4 };
});


function Flakes({ n }: { n: number }) {
  return (
    <div className="bt-snow" aria-hidden>
      {FLAKES.slice(0, n).map((f, i) => (
        <span key={i} className="bt-flake" aria-hidden style={{ left: f.left, width: f.size, height: f.size, filter: f.blur ? "blur(1px)" : undefined, ...vars({ d: f.d, dl: f.dl, s: f.s, o: f.o }) }} />
      ))}
    </div>
  );
}

/** The bowl of papers, flat like the characters: clear glass as a pale tint with one highlight,
 *  folded papers in the brand pastels showing through, a lighter rim. No outline, no shadow. */
export function Bowl() {
  const papers = [
    [30, 112, -18, "#fff6dc"], [44, 116, 12, "#ffd9cf"], [58, 110, -6, "#cfeefa"], [72, 117, 20, "#fff6dc"], [86, 111, -14, "#e2d8ff"], [100, 116, 8, "#ffe9a3"], [114, 110, -22, "#fff6dc"], [127, 115, 16, "#ffd9cf"],
    [38, 100, 24, "#ffe9a3"], [53, 97, -10, "#fff6dc"], [67, 101, 6, "#e2d8ff"], [81, 96, -20, "#cfeefa"], [95, 100, 14, "#fff6dc"], [109, 97, -4, "#ffd9cf"], [122, 101, 22, "#fff6dc"],
    [50, 86, -16, "#cfeefa"], [64, 83, 10, "#fff6dc"], [78, 86, -8, "#ffe9a3"], [92, 82, 18, "#fff6dc"], [106, 86, -12, "#e2d8ff"],
  ] as const;
  return (
    <svg viewBox="0 0 160 140" className="block w-full" aria-hidden>
      <defs>
        <clipPath id="bs-bowl-in">
          <path d="M44 24 C24 34 10 56 10 80 C10 112 40 134 80 134 C120 134 150 112 150 80 C150 56 136 34 116 24 Z" />
        </clipPath>
      </defs>
      {/* the glass */}
      <path d="M44 24 C24 34 10 56 10 80 C10 112 40 134 80 134 C120 134 150 112 150 80 C150 56 136 34 116 24 Z" fill="#cfd8ff" opacity=".22" />
      {/* papers, inside the glass */}
      <g clipPath="url(#bs-bowl-in)">
        {papers.map(([x, y, r, c], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            <rect x="-9" y="-6" width="18" height="12" rx="2" fill={c} />
            <rect x="-9" y="-1" width="18" height="2" fill="#000" opacity=".06" />
          </g>
        ))}
      </g>
      {/* rim, and one highlight on the glass */}
      <ellipse cx="80" cy="24" rx="37" ry="7" fill="#e7ecff" opacity=".55" />
      <ellipse cx="80" cy="24" rx="31" ry="4.2" fill="#25265e" opacity=".55" />
      <path d="M30 62 C26 72 26 84 30 94" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}

/** Three presents, flat like the characters, in the brand accents. */
export function Gifts() {
  const Box = ({ x, y, w, h, body, ribbon }: { x: number; y: number; w: number; h: number; body: string; ribbon: string }) => (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="5" fill={body} />
      <rect x={x - 3} y={y} width={w + 6} height={h * 0.22} rx="4" fill={body} />
      <rect x={x + w / 2 - 4.5} y={y} width="9" height={h} fill={ribbon} />
      <rect x={x - 3} y={y + h * 0.08} width={w + 6} height="7" fill={ribbon} opacity=".9" />
      <path d={`M${x + w / 2} ${y} C${x + w / 2 - 18} ${y - 20} ${x + w / 2 - 26} ${y - 4} ${x + w / 2} ${y}`} fill={ribbon} />
      <path d={`M${x + w / 2} ${y} C${x + w / 2 + 18} ${y - 20} ${x + w / 2 + 26} ${y - 4} ${x + w / 2} ${y}`} fill={ribbon} />
      <circle cx={x + w / 2} cy={y} r="4.5" fill={ribbon} />
    </g>
  );
  return (
    <svg viewBox="0 0 170 120" className="block w-full overflow-visible" aria-hidden>
      <Box x={70} y={26} w={46} h={92} body="#3fb6dc" ribbon="#ffffff" />
      <Box x={10} y={54} w={62} h={64} body="#ff7052" ribbon="#ffc800" />
      <Box x={108} y={76} w={44} h={42} body="#ffc800" ribbon="#7540ee" />
    </svg>
  );
}

/** A Santa hat in the characters' own flat style: no outline, one red, a soft white trim and pom. */
export function Hat({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 100 78" className="block w-full" style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden>
      <path d="M14 60 C20 34 34 10 58 6 C74 4 86 12 90 26 C84 22 76 21 70 26 C66 34 72 48 80 60 Z" fill="#e8473b" />
      <path d="M58 6 C74 4 86 12 90 26 C84 22 76 21 70 26 C66 20 62 12 58 6 Z" fill="#c9362c" opacity=".55" />
      <rect x="6" y="56" width="82" height="18" rx="9" fill="#fff" />
      <circle cx="90" cy="27" r="9" fill="#fff" />
    </svg>
  );
}

/** The theatre without the cast, behind a header or the party screen. Children sit on top. */
export function NightBand({ className = "", flakes = 30, children }: { className?: string; flakes?: number; children?: ReactNode; ground?: boolean; parol?: boolean }) {
  return (
    <div className={`bt-band ${className}`} aria-hidden={children ? undefined : true}>
      <style>{CSS}</style>
      <Flakes n={flakes} />
      {children ? <div className="relative" style={{ zIndex: 3 }}>{children}</div> : null}
    </div>
  );
}

// the names are handwritten (same font as the person's paper)
function useHandwriting() {
  useEffect(() => {
    if (document.getElementById("bn-caveat")) return;
    const l = document.createElement("link");
    l.id = "bn-caveat";
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Caveat:wght@600&display=swap";
    document.head.appendChild(l);
  }, []);
}

export default function BunotScene({ name = "Tita Lorna", className = "" }: { name?: string; className?: string }) {
  useHandwriting();
  const w = THEATRE.wide;
  const t = THEATRE.tall;
  const at = vars({ bx: `${w.bowl.x - 1.6}%`, by: `${w.bowl.y}%`, hx: `${w.hand.x}%`, hy: `${w.hand.y}%`, bxm: `${t.bowl.x - 3.5}%`, bym: `${t.bowl.y}%`, hxm: `${t.hand.x}%`, hym: `${t.hand.y}%` });
  return (
    <div className={`bt ${className}`} style={at} role="img" aria-label="A paper theatre at Christmas: three RSVP Studio characters in Santa hats draw names from a bowl of folded papers, under a paper moon, stars and a parol">
      <style>{CSS}</style>
      <picture>
        <source media="(max-width: 640px)" srcSet="/tools/bunot/theatre-tall.webp?v=2" />
        <img src="/tools/bunot/theatre-wide.webp?v=2" alt="" draggable={false} />
      </picture>
      <Flakes n={40} />
      <div className="bt-way" aria-hidden>
        <div className="bt-slip">
          <svg viewBox="0 0 40 26" className="block w-full">
            <rect x="2" y="3" width="36" height="20" rx="2" fill="#fbf6ea" />
            <rect x="2" y="12" width="36" height="2" fill="#000" opacity=".08" />
          </svg>
        </div>
      </div>
      <div className="bt-open" aria-hidden>
        <div className="bt-paper">
          <span>{name}</span>
        </div>
      </div>
      <div className="bt-pop" aria-hidden>
        <svg viewBox="0 0 20 40" className="block w-full">
          <rect x="6" y="0" width="8" height="26" rx="4" fill="#ffc800" />
          <circle cx="10" cy="34" r="4.5" fill="#ffc800" />
        </svg>
      </div>
    </div>
  );
}
