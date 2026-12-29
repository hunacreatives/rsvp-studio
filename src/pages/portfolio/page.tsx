import type { CSSProperties } from "react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AnnouncementBar from "@/pages/home/components/AnnouncementBar";
import Navbar from "@/pages/home/components/Navbar";
import FooterSection from "@/pages/home/components/FooterSection";
import InvitePlaceholder from "@/pages/home/components/InvitePlaceholder";
import { Reveal } from "@/lib/Reveal";
import { WORKS, type Work } from "./works";
import { inquiryLink } from "@/pages/enquire/prefill";
import { inquiryFor } from "./inquiry";
import Toolbar, { type Sort } from "./components/Toolbar";

type Category =
  | "All"
  | "Milestone Events Website"
  | "Monogram"
  | "Digital Save the Date"
  | "Stationery";

const CATEGORIES: Category[] = [
  "All",
  "Milestone Events Website",
  "Monogram",
  "Digital Save the Date",
  "Stationery",
];

// Apple's own ease (its menus and sheets): quick to start, long soft landing.
const EASE_OUT = "cubic-bezier(0.32, 0.72, 0, 1)";

export default function PortfolioPage() {
  // Menu links (/portfolio#monogram …) pre-select a category.
  const { hash } = useLocation();
  const fromHash = (h: string): Category =>
    ({ "#milestone": "Milestone Events Website", "#monogram": "Monogram", "#save-the-date": "Digital Save the Date", "#stationery": "Stationery" } as Record<string, Category>)[h] ?? "All";
  const [category, setCategory] = useState<Category>(() => fromHash(hash));
  useEffect(() => setCategory(fromHash(hash)), [hash]);

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("newest");

  // The tab, then the search (every word must appear in the name, service, category or occasion),
  // then the order.
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = WORKS.filter(
      (w) =>
        (category === "All" || w.category === category) &&
        words.every((q) => [w.title, w.meta, w.category, ...w.tags].join(" ").toLowerCase().includes(q)),
    );
    if (sort === "newest" || sort === "oldest") {
      const byDate = [...list].sort((a, b) => b.added.localeCompare(a.added));
      return sort === "newest" ? byDate : byDate.reverse();
    }
    const byName = [...list].sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: "base", numeric: true }));
    return sort === "az" ? byName : byName.reverse();
  }, [category, query, sort]);

  // When the list changes the cards glide to their new places and new ones fade in (FLIP), so a
  // search, sort or tab never makes the grid jump. Positions are in page coordinates.
  const grid = useRef<HTMLDivElement | null>(null);
  const placed = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const before = placed.current;
    const now = new Map<string, { x: number; y: number }>();
    el.querySelectorAll<HTMLElement>("[data-slug]").forEach((card) => {
      const r = card.getBoundingClientRect();
      const at = { x: r.left + window.scrollX, y: r.top + window.scrollY };
      now.set(card.dataset.slug!, at);
      if (still || !before.size) return;
      const was = before.get(card.dataset.slug!);
      if (!was) {
        card.animate([{ opacity: 0, transform: "scale(0.96)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: EASE_OUT });
      } else if (was.x !== at.x || was.y !== at.y) {
        card.animate([{ transform: `translate(${was.x - at.x}px, ${was.y - at.y}px)` }, { transform: "none" }], { duration: 650, easing: EASE_OUT });
      }
    });
    placed.current = now;
  }, [shown]);
  // a resize moves every card: forget the old places so the next change doesn't fly from them
  useEffect(() => {
    const forget = () => (placed.current = new Map());
    window.addEventListener("resize", forget);
    return () => window.removeEventListener("resize", forget);
  }, []);

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main>
        <section
          className="pt-6 pb-6 text-center md:pt-10 md:pb-10"
          style={{ background: "var(--warm-white)" }}
        >
          <div className="container-x">
            <h1
              className="mx-auto max-w-3xl text-balance font-display font-semibold leading-[1.1] tracking-[-0.02em] text-[var(--ink)]"
              style={{ fontSize: "clamp(2.125rem, 4.5vw, 3.25rem)" }}
            >
              Featured Work
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-[var(--slate)] text-balance text-[15px] leading-body md:text-[18px] md:tracking-body">
              Celebrations, thoughtfully brought to life.
            </p>
          </div>
        </section>

        <section className="pb-12 pt-8 md:pb-16 md:pt-10" style={{ background: "var(--warm-white)" }}>
          <div className="container-x">
            <Toolbar<Category>
              options={CATEGORIES}
              value={category}
              onChange={setCategory}
              label="Filter by service"
              query={query}
              onQuery={setQuery}
              sort={sort}
              onSort={setSort}
              count={shown.length}
              noun="project"
            />

            <div ref={grid} className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:mt-10 sm:gap-x-6 sm:gap-y-14 lg:grid-cols-4">
              {shown.map((w, i) => {
                const card = (
                  <div className="text-center">
                    <div className="relative overflow-hidden rounded-[14px]" style={{ boxShadow: "0 30px 60px -30px rgba(0,7,39,0.28)" }}>
                      {w.art ? (
                        <MonogramTile w={w} />
                      ) : w.thumbnail ? (
                        <img
                          src={w.thumbnail}
                          alt={w.title}
                          className="aspect-[3/4] w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none [@media(hover:hover)]:group-hover:scale-[1.03]"
                        />
                      ) : (
                        <InvitePlaceholder seed={w.seed} className="w-full aspect-[3/4]" />
                      )}
                      {/* On hover: a soft shade rises from the bottom and an apple.com-style pill drifts up into
                          it (frosted glass, sentence case, a small chevron; ↗ when it opens the live site). */}
                      <span className="pointer-events-none absolute inset-0 hidden items-end justify-center bg-gradient-to-t from-black/30 via-black/5 to-transparent pb-4 opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none sm:flex [@media(hover:hover)]:group-hover:opacity-100 group-focus-visible:opacity-100">
                        <span className="inline-flex translate-y-1.5 items-center gap-0.5 rounded-full bg-white/85 py-[7px] pl-3.5 pr-2.5 text-[12.5px] leading-none tracking-caption text-[var(--ink)] ring-1 ring-black/[0.06] backdrop-blur-xl backdrop-saturate-150 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none [@media(hover:hover)]:group-hover:translate-y-0 group-focus-visible:translate-y-0">
                          {w.demoUrl ? "See it live" : w.liveUrl ? "View project" : "Ask about this"}
                          <i className={`${w.demoUrl ? "ri-arrow-right-up-line" : "ri-arrow-right-s-line"} text-[13px] text-[var(--slate)]`} aria-hidden />
                        </span>
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-base font-semibold leading-snug tracking-[-0.025em] text-[var(--ink)] sm:text-lg lg:text-[15px] xl:text-lg">
                      {w.title}
                    </h3>
                    {/* The service on one line, the occasion (or monogram style) on the next. */}
                    <p className="mt-1 text-[12px] leading-caption tracking-caption text-[var(--slate)] sm:text-[13px] sm:leading-small sm:tracking-small">
                      {w.meta.split(/\s+(?:·|\/\/)\s+/).map((part) => (
                        <span key={part} className="block">{part}</span>
                      ))}
                    </p>
                    {/* Touch screens have no hover, so the card's action is spelled out. */}
                    <span className="mt-2 inline-block text-[13px] font-medium text-[var(--acc-blue)] [@media(hover:hover)]:hidden">
                      {w.demoUrl ? "See it live ↗" : w.liveUrl ? "View project →" : "Ask about this →"}
                    </span>
                  </div>
                );
                return (
                  <div key={w.slug} data-slug={w.slug}>
                  <Reveal delay={(i % 4) * 0.04}>
                    {/* Live sites open their case study; the rest go straight to an inquiry like this one. */}
                    {w.demoUrl ? (
                      // A design demo opens live, as guests see it (the Watercolor Collection: static pages outside
                      // the app; Little Prince: CollectionDemoPage).
                      <a className="group block" href={w.demoUrl} target="_blank" rel="noopener">{card}</a>
                    ) : (
                      <Link className="group block" to={w.liveUrl ? `/portfolio/${w.slug}` : inquiryLink(inquiryFor(w))}>{card}</Link>
                    )}
                  </Reveal>
                  </div>
                );
              })}
            </div>

            {shown.length === 0 && (
              <p className="mt-12 text-center text-[14px] leading-small tracking-small text-[var(--slate)]">
                {query.trim() ? (
                  <>
                    No projects match &ldquo;{query.trim()}&rdquo;{category !== "All" ? <> in {category}</> : null}.{" "}
                    <button type="button" onClick={() => setQuery("")} className="text-link">
                      Clear search
                    </button>
                  </>
                ) : (
                  "No work to show here yet."
                )}
              </p>
            )}
          </div>
        </section>
      </main>
      <FooterSection />
    </>
  );
}

/** A monogram as it would be finished, filling the same 3:4 frame as the site screenshots. */
function MonogramTile({ w }: { w: Work }) {
  const zoom = "transition-transform duration-500 group-hover:scale-[1.04]";
  if (w.art === "cover")
    return (
      <div className="relative aspect-[3/4] w-full overflow-hidden">
        <img src={w.thumbnail} alt={w.title} className={`absolute inset-0 h-full w-full object-cover ${zoom}`} />
      </div>
    );
  if (w.art === "contain")
    return (
      <div className="relative aspect-[3/4] w-full overflow-hidden" style={{ background: "radial-gradient(120% 90% at 50% 35%, #fbf8f2 0%, #ece6db 100%)" }}>
        {w.backdrop ? <img src={w.backdrop} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null}
        <img src={w.thumbnail} alt={w.title} className={`absolute inset-[9%] h-[82%] w-[82%] object-contain drop-shadow-[0_18px_28px_rgba(60,40,20,0.22)] ${zoom}`} />
      </div>
    );
  const foil = w.art === "foil";
  const mask = { WebkitMaskImage: `url(${w.mark})`, maskImage: `url(${w.mark})`, WebkitMaskSize: "contain", maskSize: "contain", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat", WebkitMaskPosition: "center", maskPosition: "center" } as CSSProperties;
  return (
    <div
      role="img"
      aria-label={w.title}
      className="relative aspect-[3/4] w-full overflow-hidden"
      style={{
        background: foil
          ? "radial-gradient(110% 80% at 50% 30%, #23365c 0%, #101c35 70%, #0b1427 100%)"
          : "radial-gradient(120% 90% at 50% 30%, #fbf7f0 0%, #efe7da 100%)",
      }}
    >
      {/* the mark: wrapper casts the shadow (filters run before masks), child is the masked ink/foil */}
      <div
        className={`absolute inset-x-[16%] inset-y-[22%] ${zoom}`}
        style={{
          filter: foil
            ? "drop-shadow(0 2px 1px rgba(0,0,0,0.45)) drop-shadow(0 10px 18px rgba(0,0,0,0.35))"
            : "drop-shadow(0 1px 0 rgba(255,255,255,0.9)) drop-shadow(0 -1px 0 rgba(60,40,25,0.25))",
        }}
      >
        <div
          className="h-full w-full"
          style={{
            ...mask,
            background: foil
              ? "linear-gradient(135deg, #a9782c 0%, #f6e2a4 28%, #b98a3b 48%, #f1d68f 68%, #9c6d27 100%)"
              : "#4a3326",
          }}
        />
        {/* light catching the foil / ink on hover — the site's single-pass glint */}
        <span className="shine-pass shine-pass--hover shine-pass--contain" style={{ "--shine-mask": `url(${w.mark})` } as CSSProperties} aria-hidden />
      </div>
    </div>
  );
}
