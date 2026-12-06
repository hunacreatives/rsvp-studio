import type { CSSProperties } from "react";

// Christmas snow on the public pages (Dec 2026; mounted by Navbar, which picks the pages). The page is warm white, so the flakes are a pale
// brand blue instead of white: they read on the cream sections and still show over the photo bands.
// Fixed layer, never clickable, under the sticky top bar (z-50). Only falls Dec 1 – Jan 6 (Three
// Kings), so it switches itself off after the season. Off for reduced motion.

const CSS = `
.snow { position: fixed; inset: 0; z-index: 40; pointer-events: none; overflow: hidden; }
.snow i { position: absolute; top: 0; left: var(--x); width: var(--z); height: var(--z); border-radius: 50%;
  background: radial-gradient(circle, #c3cff3 0 45%, rgba(195, 207, 243, 0.55) 60%, rgba(195, 207, 243, 0) 72%); opacity: var(--o); will-change: transform;
  animation: snow-fall var(--d) linear var(--dl) infinite; }
@keyframes snow-fall {
  0% { transform: translate3d(0, -4vh, 0); }
  50% { transform: translate3d(var(--s), 52vh, 0); }
  100% { transform: translate3d(0, 106vh, 0); }
}
@media (max-width: 640px) { .snow i:nth-child(n + 25) { display: none; } }
@media (prefers-reduced-motion: reduce) { .snow { display: none; } }
`;

// Fixed values so the flakes don't jump between renders.
const FLAKES = Array.from({ length: 48 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return {
    "--x": `${(r(2) * 100).toFixed(1)}%`,
    "--z": `${4 + Math.round(r(1) * 5)}px`,
    "--d": `${(12 + r(3) * 10).toFixed(1)}s`,
    "--dl": `${(-r(4) * 22).toFixed(1)}s`,
    "--s": `${Math.round((r(5) - 0.5) * 70)}px`,
    "--o": (0.5 + r(6) * 0.45).toFixed(2),
  } as CSSProperties;
});

function inSeason(d = new Date()) {
  const m = d.getMonth();
  return m === 11 || (m === 0 && d.getDate() <= 6);
}

export default function Snowfall() {
  if (!inSeason()) return null;
  return (
    <div className="snow" aria-hidden>
      <style>{CSS}</style>
      {FLAKES.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  );
}
