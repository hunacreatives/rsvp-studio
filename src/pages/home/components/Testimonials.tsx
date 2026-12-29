import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Reveal } from "@/lib/Reveal";

gsap.registerPlugin(ScrollTrigger);

/**
 * Client testimonials in a row that moves left on its own, in a seamless loop (the row holds two
 * identical copies). Hovering the row slows it to a stop so a card can be read. Desktop adds an
 * opening: the cards start fanned like a pile on a table (positions and tilts follow the design,
 * as % of a 700-wide pile, painted in this order) and scrolling spreads the pile into the row
 * before it starts moving. To add a testimonial, add it to QUOTES and to the row in ROWS. (ROWS
 * takes a second row too: it rests one copy to the left and moves right.)
 */
type Quote = { quote: string; name: string; place: string; bg: string; ink: string; x: number; y: number; r: number };

const QUOTES: Quote[] = [
  {
    quote: "Our wedding website was literally perfect! 🫶 It looked beautiful, was so easy for our guests to use, and made keeping track of RSVPs so much less stressful for us. Highly recommend! ✨",
    name: "Mark & Nicole",
    place: "Philippines",
    bg: "#F1DAFF",
    ink: "#A85CE1",
    x: 2,
    y: 32.6,
    r: -10.26,
  },
  {
    quote: "I wanted something special for her birthday, and the website really brought the whole princess theme together. Everyone loved it!",
    name: "Radge",
    place: "Philippines",
    bg: "#D0FEDD",
    ink: "#6E9A12",
    x: 21.3,
    y: 49.4,
    r: -11.03,
  },
  {
    quote: "I loved that we could really make the website our own. 😭 It was so different and unique, and it matched my floral theme perfectly! 🌸",
    name: "Gel",
    place: "Philippines",
    bg: "#EAFF6B",
    ink: "#5F8410",
    x: 65.1,
    y: 7.3,
    r: 13.62,
  },
  {
    quote: "I wanted my birthday invitation to feel different, and this was exactly it. Everyone kept asking where I made it!",
    name: "Cloudy",
    place: "Philippines",
    bg: "#FFCDF6",
    ink: "#CB33A3",
    x: 28,
    y: 11.1,
    r: -10.52,
  },
  {
    quote: "I gave them our theme and they absolutely overdelivered. The website turned out even better than I imagined, it felt so us and brought the whole wedding vision together. 😭🤍",
    name: "Trixia",
    place: "Philippines",
    bg: "#CDEDFF",
    ink: "#3F86E6",
    x: 54.7,
    y: 30,
    r: 12.85,
  },
  {
    quote: "Already sent the links na! Thank youuuu so much and nindooot kaayo! Will definitely recommend you to others 💕🫶",
    name: "Jacky",
    place: "Philippines",
    bg: "#FFE1C7",
    ink: "#D2641A",
    x: 43,
    y: 58,
    r: 5.4,
  },
];

const CARD_CSS = `
.rs-tcard { transition: transform .35s cubic-bezier(.2,.7,.2,1), box-shadow .35s; }
.rs-tcard:hover, .rs-tcard:focus-within { transform: scale(1.04); box-shadow: 0 24px 50px -20px rgba(0,7,39,.35); }
.rs-tslot:hover, .rs-tslot:focus-within { z-index: 30 !important; }
@media (prefers-reduced-motion: reduce) { .rs-tcard { transition: none; } }
`;

// One copy of each row, left to right (in the pile's left-to-right order, so the spread reads
// naturally). "pile" marks cards that start in the desktop pile; any others fade in as it
// spreads. Rows need the same number of cards.
const ROWS: { name: string; pile: boolean }[][] = [
  [{ name: "Mark & Nicole", pile: true }, { name: "Radge", pile: true }, { name: "Cloudy", pile: true }, { name: "Jacky", pile: true }, { name: "Trixia", pile: true }, { name: "Gel", pile: true }],
];
const N = ROWS[0].length;
const TILTS = [-2, 1.5, -1, 2, -1.5]; // small resting tilts in the rows
const PILE_W = 700;
const PILE_H = 300; // how far the pile's card tops spread down (kept short so it fits one row's height)
const SPEED = 30; // px per second the rows move

/** Mix a card's accent ink 65/35 with the site navy, so body text clears 4.5:1 on its pastel. */
function deepInk(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number, navy: number) => Math.round(c * 0.65 + navy * 0.35);
  return `rgb(${mix(n >> 16, 0)}, ${mix((n >> 8) & 255, 7)}, ${mix(n & 255, 39)})`;
}

function Card({ q, className = "", focusable = true }: { q: Quote; className?: string; focusable?: boolean }) {
  return (
    <figure className={`rounded-[24px] p-6 text-left shadow-[0_14px_34px_-22px_rgba(0,7,39,0.35)] ${className}`} style={{ background: q.bg, color: q.ink }} tabIndex={focusable ? 0 : -1}>
      <div className="flex gap-1 text-[17px]" aria-label="5 out of 5 stars">
        {Array.from({ length: 5 }, (_, i) => (
          <i key={i} className="ri-star-fill" aria-hidden />
        ))}
      </div>
      <blockquote className="mt-3 text-[14px] leading-relaxed md:text-[13.5px]" style={{ color: deepInk(q.ink) }}>
        &ldquo;{q.quote}&rdquo;
      </blockquote>
      <figcaption className="mt-4 border-t pt-3" style={{ borderColor: q.ink }}>
        <p className="text-[14px] font-semibold italic">{q.name}</p>
        <p className="text-[13px]" style={{ color: deepInk(q.ink) }}>{q.place}</p>
      </figcaption>
    </figure>
  );
}

export default function Testimonials() {
  const stage = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add({ motion: "(prefers-reduced-motion: no-preference)", desk: "(min-width: 768px)" }, (ctx) => {
      const { motion, desk } = ctx.conditions as { motion: boolean; desk: boolean };
      const st = stage.current;
      if (!motion || !st) return;
      const rows = [...st.querySelectorAll<HTMLElement>("[data-row]")];
      const tracks = rows.map((row) => row.firstElementChild as HTMLElement);
      const counters = rows.map((row) => [...row.querySelectorAll<HTMLElement>("[data-counter]")]);
      // One loop period: from a card to the same card in the second copy.
      const periodOf = (t: HTMLElement) => {
        const slots = t.querySelectorAll<HTMLElement>("[data-slot]");
        return slots[N].offsetLeft - slots[0].offsetLeft;
      };
      let periods = tracks.map(periodOf);
      const onResize = () => { periods = tracks.map(periodOf); };
      window.addEventListener("resize", onResize);
      const base = (r: number) => (r === 0 ? 0 : -periods[r]); // rest position: the first copy in view

      // The rows always move: the top row left (a second row would go right). Hovering a row
      // eases it to a stop so a card can be read; leaving starts it again.
      const off = rows.map(() => 0); // how far each row has moved, within one loop
      const pace = rows.map(() => ({ v: 1 }));
      const offs = tracks.map((t, r) => {
        const enter = () => gsap.to(pace[r], { v: 0, duration: 0.5, overwrite: true });
        const leave = () => gsap.to(pace[r], { v: 1, duration: 0.6, overwrite: true });
        t.addEventListener("mouseenter", enter);
        t.addEventListener("mouseleave", leave);
        return () => { t.removeEventListener("mouseenter", enter); t.removeEventListener("mouseleave", leave); };
      });

      // Desktop opening: the cards start in a pile and spread into the row as you scroll. While
      // they are piled, a counter layer cancels the row's movement, so the pile stays put; it lets
      // go as the cards spread, and they join the moving row. "spread" is 0 piled, 1 in the row.
      let spreadTween: gsap.core.Tween | null = null;
      const spread = () => (spreadTween ? spreadTween.ratio : 1);
      if (desk) {
        const tl = gsap.timeline({ scrollTrigger: { trigger: st, start: "top 75%", end: "top 20%", scrub: 0.8, invalidateOnRefresh: true } });
        rows.forEach((row, r) => {
          const track = tracks[r];
          track.querySelectorAll<HTMLElement>("[data-slot]").forEach((slot) => {
            const mover = slot.querySelector<HTMLElement>("[data-mover]")!;
            if (slot.dataset.pile !== "1") {
              tl.fromTo(mover, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.45, ease: "power1.out" }, 0.65);
              return;
            }
            const q = QUOTES.find((x) => x.name === slot.dataset.name)!;
            const tilt = Number(slot.dataset.tilt);
            // Holds as a pile for the first stretch of scroll, then moves from its place in the
            // pile (centred on the stage) to its slot. Offsets are layout positions, so they
            // ignore whatever transforms are applied when re-measured.
            const sx = () => row.offsetLeft + track.offsetLeft + base(r) + slot.offsetLeft;
            const sy = () => row.offsetTop + track.offsetTop + slot.offsetTop;
            const dx = () => (st.clientWidth - PILE_W) / 2 + (q.x / 100) * PILE_W - sx();
            // The pile's card tops spread over the top half of PILE_H; the whole pile is centred.
            const dy = () => {
              const h = Math.max(...[...track.querySelectorAll<HTMLElement>("[data-slot]")].map((x) => x.offsetHeight));
              return (st.clientHeight - (0.46 * PILE_H + h)) / 2 + ((q.y - 4) / 100) * PILE_H - sy();
            };
            const tw = gsap.fromTo(mover, { x: dx, y: dy, rotation: q.r }, { x: 0, y: 0, rotation: tilt, ease: "power2.inOut", duration: 0.85 });
            tl.add(tw, 0.2);
            spreadTween ??= tw;
          });
        });
      }

      // Only run while the section is on screen.
      let visible = false;
      const seen = ScrollTrigger.create({ trigger: st, start: "top bottom", end: "bottom top", onToggle: (self) => { visible = self.isActive; } });
      visible = seen.isActive;
      const tick = (_time: number, dt: number) => {
        if (!visible) return;
        const p = spread();
        const step = (SPEED * Math.min(dt, 100)) / 1000;
        rows.forEach((_, r) => {
          const P = periods[r];
          off[r] += (r === 0 ? -step : step) * pace[r].v;
          // Wrap to the identical copy, which can't be seen, unless the cards are mid-spread.
          if (p === 0 || p === 1) {
            if (off[r] <= -P) off[r] += P;
            if (off[r] >= P) off[r] -= P;
          }
          gsap.set(tracks[r], { x: base(r) + off[r] });
          if (counters[r].length) gsap.set(counters[r], { x: -off[r] * (1 - p) });
        });
      };
      gsap.ticker.add(tick);
      return () => {
        gsap.ticker.remove(tick);
        seen.kill();
        window.removeEventListener("resize", onResize);
        offs.forEach((o) => o());
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <section className="py-10 md:py-14 overflow-hidden" style={{ background: "var(--tile-bg, var(--warm-white))" }}>
      <style>{CARD_CSS}</style>
      <div className="container-x text-center">
        <Reveal as="h2" className="h-section text-[var(--ink)]">
          What people are saying.
        </Reveal>
      </div>

      {/* The row(s). Row > track (the moving loop: two copies) > slot (stacking) > counter > mover
          (pile to row, desktop) > card (hover), so the moves never fight. The second row rests shifted one
          copy left, so it can move right. --tw and --tg are the card width and gap. */}
      <div ref={stage} className="relative mt-8 md:mt-12 md:flex md:min-h-[440px] md:flex-col md:justify-center [--tg:20px] [--tw:250px] md:[--tg:28px] md:[--tw:262px]">
        {ROWS.map((row, r) => (
          <div key={r} data-row className={`relative ${r ? "mt-5 md:mt-6" : ""}`}>
            <div
              className="relative flex w-max items-start gap-[var(--tg)]"
              style={{
                left: `calc(50% - (${N} * var(--tw) + ${N - 1} * var(--tg)) / 2)`,
                transform: r ? `translateX(calc(-${N} * (var(--tw) + var(--tg))))` : undefined,
              }}
            >
              {[0, 1].flatMap((copy) =>
                row.map((slot, i) => {
                  const q = QUOTES.find((x) => x.name === slot.name)!;
                  const tilt = TILTS[(i + r) % TILTS.length];
                  // The copy in view at rest holds the pile cards: the first copy on the top row,
                  // the second on the bottom row (which rests shifted one copy left).
                  const pile = slot.pile && copy === (r === 0 ? 0 : 1);
                  const shown = copy === (r === 0 ? 0 : 1);
                  return (
                    <div
                      key={`${slot.name}-${copy}`}
                      data-slot
                      data-pile={pile ? "1" : "0"}
                      data-name={q.name}
                      data-tilt={tilt}
                      className="rs-tslot relative w-[var(--tw)] shrink-0"
                      style={{ zIndex: pile ? QUOTES.indexOf(q) + 1 : 0 }}
                      aria-hidden={shown ? undefined : true}
                    >
                      {/* counter (holds the pile still while the row moves) > mover (pile to row) */}
                      <div data-counter={pile ? "" : undefined}>
                        <div data-mover style={{ transform: `rotate(${tilt}deg)` }}>
                          <Card q={q} className="rs-tcard" focusable={shown} />
                        </div>
                      </div>
                    </div>
                  );
                }),
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
