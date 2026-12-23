import { useEffect, useRef, useState, type ReactNode } from "react";
import BunotBand from "./BunotBand";
import PamaskoBand, { pamaskoOpen } from "./PamaskoBand";

// Homepage: our two free Christmas tools as slides in one band (Dec 23 2026): Pamasko, then Bunot,
// each 10 s. Both cards sit in the same grid cell, so the band is as tall as the taller one and
// nothing below jumps; the one showing fades and slides in. The timer is the active dot's fill
// (a CSS animation): when it finishes, the next slide. Hovering or tabbing into the band pauses
// it, a dot jumps to its slide, and phones swipe. Reduced motion: no timer, the dots still work.
// From midnight on Christmas (the visitor's own) Pamasko is gone and Bunot shows alone, no dots.

const SLIDE_MS = 10_000;

type Slide = { key: string; label: string; card: ReactNode };

export default function HolidaySlides() {
  const slides: Slide[] = [
    ...(pamaskoOpen() ? [{ key: "pamasko", label: "Pamasko", card: <PamaskoBand /> }] : []),
    { key: "bunot", label: "Bunot", card: <BunotBand /> },
  ];
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const n = slides.length;
  const go = (i: number) => setAt(((i % n) + n) % n);

  // a hidden tab doesn't move on
  useEffect(() => {
    const vis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, []);

  return (
    <section className="py-12 md:py-20" style={{ background: "var(--warm-white)" }} aria-roledescription="carousel" aria-label="Free Christmas tools">
      <div
        className="container-x"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
        }}
      >
        <div
          className="grid"
          onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
          onTouchEnd={(e) => {
            const t = touch.current;
            touch.current = null;
            if (!t || n < 2) return;
            const dx = e.changedTouches[0].clientX - t.x, dy = e.changedTouches[0].clientY - t.y;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1));
          }}
        >
          {slides.map((s, i) => {
            const on = i === at;
            return (
              <div
                key={s.key}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${n}: ${s.label}`}
                inert={!on}
                className="[grid-area:1/1] transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                style={{ opacity: on ? 1 : 0, transform: on ? "none" : `translateX(${i < at ? -28 : 28}px) scale(0.985)`, zIndex: on ? 1 : 0 }}
              >
                {s.card}
              </div>
            );
          })}
        </div>

        {n > 1 && (
          <div className="mt-5 flex justify-center gap-2" role="tablist" aria-label="Choose a slide">
            {slides.map((s, i) => {
              const on = i === at;
              return (
                <button
                  key={s.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-label={s.label}
                  onClick={() => go(i)}
                  className="group flex h-6 items-center"
                >
                  <span
                    className="relative block h-2 overflow-hidden rounded-full bg-[rgba(0,7,39,0.16)] transition-[width] duration-500 group-hover:bg-[rgba(0,7,39,0.26)]"
                    style={{ width: on ? 36 : 8 }}
                  >
                    {on && (
                      <span
                        key={`${at}`}
                        className="hs-fill absolute inset-y-0 left-0 block rounded-full bg-[var(--ink)]"
                        style={{
                          width: still ? "100%" : undefined,
                          animation: still ? "none" : `hs-fill ${SLIDE_MS}ms linear forwards`,
                          animationPlayState: paused ? "paused" : "running",
                        }}
                        onAnimationEnd={() => go(at + 1)}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <style>{"@keyframes hs-fill { from { width: 0% } to { width: 100% } }"}</style>
    </section>
  );
}
