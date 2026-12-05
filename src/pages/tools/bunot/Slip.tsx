import { useEffect, useMemo, useState } from "react";

// The bunot itself: a few folded papers. Tap one and it lifts out, then unfolds to show the
// name, the way the paper draw works at the office. Which paper you tap doesn't matter (the
// name was drawn on the server); the picking is the ritual. Reduced motion: shown open.

const PAPERS = 7;

// The names are handwritten, like a real paper from the bowl.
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

export default function Slip({ name, onOpened, still = false }: { name: string; onOpened?: () => void; still?: boolean }) {
  useHandwriting();
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [picked, setPicked] = useState<number | null>(still || reduce ? 0 : null);
  const [open, setOpen] = useState(still || reduce);
  // A loose pile: each paper's place and turn, fixed for this visit.
  const pile = useMemo(
    () =>
      Array.from({ length: PAPERS }, (_, i) => {
        const a = (i / PAPERS) * Math.PI * 2 + Math.random() * 0.6;
        const r = i === 0 ? 0 : 22 + Math.random() * 30;
        return { x: Math.cos(a) * r * 1.5, y: Math.sin(a) * r * 0.7, rot: -40 + Math.random() * 80, delay: i * 0.25 };
      }),
    [],
  );
  useEffect(() => {
    if (picked === null || open) return;
    const t = window.setTimeout(() => setOpen(true), 650);
    return () => window.clearTimeout(t);
  }, [picked, open]);
  useEffect(() => {
    if (open) onOpened?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div className={`bn-slips${picked !== null ? " is-picked" : ""}${open ? " is-open" : ""}`}>
      {pile.map((p, i) => {
        const chosen = picked === i;
        return (
          <button
            key={i}
            type="button"
            className={`bn-paper${chosen ? " is-chosen" : ""}`}
            style={{ "--x": `${p.x}px`, "--y": `${p.y}px`, "--rot": `${p.rot}deg`, "--d": `${p.delay}s` } as React.CSSProperties}
            onClick={() => picked === null && setPicked(i)}
            disabled={picked !== null && !chosen}
            aria-label={chosen ? `Your paper: ${name}` : "Pick this paper"}
          >
            <span className="bn-fold top" aria-hidden />
            <span className="bn-fold mid">{chosen ? <span className="bn-name">{name}</span> : null}</span>
            <span className="bn-fold bot" aria-hidden />
          </button>
        );
      })}
      {picked === null ? <p className="bn-slips-hint">Pick a paper</p> : null}
    </div>
  );
}
