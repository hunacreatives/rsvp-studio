import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/lib/Reveal";
import EnvelopeArt from "./EnvelopeArt";
import ThemeArt from "./ThemeArt";
import ExportArt from "./ExportArt";
import RsvpArt from "./RsvpArt";
import GuestsArt from "./GuestsArt";
import SeatingArt from "./SeatingArt";

const CARD = "block w-full aspect-[8/7] rounded-[14px] shadow-[0_30px_60px_-30px_rgba(0,7,39,0.28)]";

const CARDS = [
  { title: "Interactive", copy: "The first \u201cwow\u201d before anything else.", Art: EnvelopeArt },
  { title: "Made for each guest", copy: "Every invite says their name.", Art: GuestsArt },
  { title: "Effortless", copy: "RSVPs made simple.", Art: RsvpArt },
  { title: "Personal", copy: "Designed around you.", Art: ThemeArt },
  { title: "Seating, sorted", copy: "Guests find their table.", Art: SeatingArt },
  { title: "Export to sheet", copy: "Guest list ready.", Art: ExportArt },
];

export default function ValueProps() {
  const track = useRef<HTMLDivElement | null>(null);
  // Which ends the carousel is at, so the arrow that can't go further fades out (apple.com).
  const [edge, setEdge] = useState({ start: true, end: false });
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const check = () => setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    check();
    el.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      el.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  const scrollBy = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * (el.clientWidth * 0.7), behavior: "smooth" });
  };

  return (
    <section className="pt-10 pb-6 md:pt-14 md:pb-10" style={{ background: "var(--tile-bg, var(--warm-white))" }}>
      <div className="container-x">
        {/* Heading and arrows share a row (tablet and up), so the cards sit right under the heading. */}
        <div className="md:flex md:items-end md:justify-between md:gap-8">
        <Reveal
          as="h2"
          className="h-section max-w-3xl text-[var(--ink)]"
        >
          Everything you need to make your celebration unforgettable.
        </Reveal>

        {/* apple.com-style carousel arrows: pale circles with a dark chevron, tinted with the brand's
            indigo; the one that can't go further goes paler still. */}
        <div className="mt-6 md:mt-0 flex shrink-0 items-center justify-end gap-2.5">
          {([
            ["Previous", -1, "M14.5 6l-6 6 6 6", edge.start],
            ["Next", 1, "M9.5 6l6 6-6 6", edge.end],
          ] as const).map(([label, dir, path, off]) => (
            <button
              key={label}
              aria-label={label}
              disabled={off}
              onClick={() => scrollBy(dir)}
              className="grid h-10 w-10 place-items-center rounded-full bg-[rgba(37,38,94,0.09)] text-[rgba(37,38,94,0.78)] transition-colors duration-200 enabled:hover:bg-[rgba(37,38,94,0.15)] enabled:hover:text-[var(--indigo)] disabled:cursor-default disabled:bg-[rgba(37,38,94,0.05)] disabled:text-[rgba(37,38,94,0.28)] md:h-9 md:w-9"
            >
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={path} />
              </svg>
            </button>
          ))}
        </div>
        </div>
      </div>

        {/* apple.com-style carousel: the track runs to the screen's edges, so the next card peeks in
            on the right, while its padding keeps the first card in line with the heading (the
            1200px content column, 24px / 40px side padding, like .container-x). */}
        <div
          ref={track}
          className="mt-2 md:mt-7 flex gap-6 md:gap-8 overflow-x-auto snap-x snap-mandatory pt-3 pb-4 px-[max(24px,calc((100%-1200px)/2+24px))] scroll-px-[max(24px,calc((100%-1200px)/2+24px))] md:px-[max(40px,calc((100%-1200px)/2+40px))] md:scroll-px-[max(40px,calc((100%-1200px)/2+40px))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {CARDS.map((c) => (
            <div
              key={c.title}
              className="group snap-start shrink-0 w-[80%] sm:w-[45%] lg:w-[31.5%]"
            >
              {/* Hover (mouse only), like the Bunot panel: the card grows a touch and lifts on a soft
                  shadow, on a slow ease. The track's top padding leaves room so the zoom isn't clipped. */}
              <div className="rounded-[14px] transition-[transform,box-shadow] duration-700 ease-[cubic-bezier(0.25,0.1,0.25,1)] [@media(hover:hover)]:group-hover:scale-[1.02] [@media(hover:hover)]:group-hover:shadow-[0_28px_60px_-34px_rgba(29,31,70,0.45)] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                <c.Art className={CARD} />
              </div>
              <h3 className="mt-5 font-display text-xl leading-tight font-semibold text-[var(--ink)]">
                {c.title}
              </h3>
              <p className="mt-1 text-[15px] leading-small text-[var(--slate)]">{c.copy}</p>
            </div>
          ))}
        </div>
    </section>
  );
}
