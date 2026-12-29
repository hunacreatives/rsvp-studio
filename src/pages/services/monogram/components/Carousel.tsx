import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

/** Horizontal scroll-snap carousel with prev/next controls. */
export default function Carousel({
  children,
  ariaLabel,
}: {
  children: ReactNode;
  ariaLabel: string;
}) {
  const track = useRef<HTMLDivElement | null>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const by = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.75, behavior: "smooth" });
  };

  // Dim the arrow that can't go any further.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => {
      setAtStart(el.scrollLeft <= 4);
      setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="relative">
      {/* Track runs past the container to the right edge of the screen. */}
      <div
        ref={track}
        className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-2 mr-[calc(50%-50vw)] pr-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      {/* Same arrows as the homepage's "Everything you need" row (ValueProps.tsx). */}
      <div className="mt-6 flex justify-end gap-2.5">
        {([
          ["previous", -1, "M14.5 6l-6 6 6 6", atStart],
          ["next", 1, "M9.5 6l6 6-6 6", atEnd],
        ] as const).map(([label, dir, path, off]) => (
          <button
            key={label}
            type="button"
            aria-label={`${ariaLabel} — ${label}`}
            disabled={off}
            onClick={() => by(dir)}
            className="grid h-10 w-10 place-items-center rounded-full bg-[rgba(37,38,94,0.09)] text-[rgba(37,38,94,0.78)] transition-colors duration-200 enabled:hover:bg-[rgba(37,38,94,0.15)] enabled:hover:text-[var(--indigo)] disabled:cursor-default disabled:bg-[rgba(37,38,94,0.05)] disabled:text-[rgba(37,38,94,0.28)] md:h-9 md:w-9"
          >
            <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={path} />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
