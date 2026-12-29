import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Reveal } from "@/lib/Reveal";
import { goTo } from "@/lib/goTo";
import { faqId } from "@/pages/faqs/faq-data";

/**
 * Real questions people ask. Large screens: the words on the left and the questions in a pile on
 * the right, dropped one after another the first time the pile scrolls into view: each falls,
 * lands on the floor or on the pills already down, bounces a little and settles, and the pill it
 * lands on gives a small dip. They touch but never overlap, so every question stays readable.
 *
 * The pile was worked out by dropping the pills in this order in a small simulation: each falls
 * at its own tilt until it just touches the floor or a pill below (5px clear). dx is the pill's
 * centre from the pile's centre (px, so the shape is the same at every width), b how high it
 * landed (px from the floor), r its tilt, on the pills it rests on (their indexes, for the dip).
 * Below the large breakpoint they become a list under the heading instead.
 */
const QUESTIONS: { q: string; dx: number; b: number; r: number; on: number[] }[] = [
  // In the order they fall. Each opens its own answer on /faqs (the words must match faq-data's).
  { q: "I need an urgent website. Can you rush my order?", dx: -14, b: 9.5, r: -2.7, on: [] },
  { q: "Do you handle printing as well?", dx: 131, b: 72.3, r: 8.8, on: [0] },
  { q: "Is Build Your Website free?", dx: -150, b: 53.3, r: -7, on: [0] },
  { q: "How many revisions do you offer?", dx: 129, b: 119, r: 9.1, on: [1] },
  { q: "Can we have a custom domain?", dx: -146, b: 149.5, r: -2.8, on: [3] },
  { q: "What happens if guests don\u2019t RSVP?", dx: 124, b: 183.8, r: 6.9, on: [4] },
  { q: "Can guests send cash gifts?", dx: -153, b: 194.8, r: -3, on: [4] },
  { q: "How long does it take?", dx: 151, b: 233, r: 2.9, on: [5] },
  { q: "Do you offer payment plans?", dx: -124, b: 245.5, r: -4.9, on: [6] },
  { q: "What does RSVP management include?", dx: 106, b: 292.3, r: 4.6, on: [8] },
  { q: "Can our website be password protected?", dx: -54, b: 349.3, r: -3.3, on: [9] },
];
const PILE_H = 405;

// Hover zoom like the site's cards: mouse only, a 0.5s ease, off for reduced motion.
// The tilt and centring use the separate rotate/translate properties so the scale adds to them.
// A white edge and a soft shadow give each pill a little body in the pile.
const pillClass =
  "inline-flex items-center justify-center rounded-full px-4 shadow-[0_8px_18px_-10px_rgba(24,98,221,0.4)] ring-1 ring-white text-[12px] font-medium uppercase tracking-[0.04em] transition-[transform,box-shadow] duration-500 ease-out [@media(hover:hover)]:hover:scale-[1.06] [@media(hover:hover)]:hover:shadow-[0_14px_30px_-18px_rgba(24,98,221,0.5)] motion-reduce:transition-none";
const pillStyle = { background: "#F0F1FF", color: "#1862DD" } as const;

// The fall: each pill drops in through the top edge of the section's tile (the tile clips it, so
// it slides in from the edge): a soft gravity in, one gentle bounce up off whatever it hit, and
// an easy settle (no extra hops, so it reads smooth). Farther falls take a little longer, as they
// would. Each pill starts a little after the one before it.
const STAGGER_MS = 180;
const LAND_AT = 0.66; // share of the fall's time when it first touches down
const fallMs = (from: number) => Math.round(420 + 420 * Math.sqrt(from / 100));
const fall = (from: number, spin: number) => [
  { transform: `translateY(${-from}px) rotate(${spin}deg)`, easing: "cubic-bezier(.42,0,.86,.6)" },
  { transform: "translateY(0) rotate(0deg)", offset: LAND_AT, easing: "cubic-bezier(.2,.7,.35,1)" },
  { transform: "translateY(-8px) rotate(0deg)", offset: 0.83, easing: "cubic-bezier(.45,0,.55,1)" },
  { transform: "translateY(0) rotate(0deg)" },
];
// the pill it lands on gives a little under the weight, and eases back
const dip = [
  { transform: "translateY(0)", easing: "cubic-bezier(.3,.6,.4,1)" },
  { transform: "translateY(2px)", offset: 0.35, easing: "cubic-bezier(.45,0,.55,1)" },
  { transform: "translateY(0)" },
];

/** The original pair, just smaller: about the height of the site's other buttons. */
function Actions({ className }: { className: string }) {
  const navigate = useNavigate();
  return (
    <Reveal className={`flex flex-wrap items-center gap-3 ${className}`}>
      <button className="btn btn-primary !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none" onClick={() => navigate("/faqs")}>
        Explore FAQs
      </button>
      <button className="btn btn-outline-blue !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none" onClick={() => navigate("/enquire#start")}>
        Get in Touch
      </button>
    </Reveal>
  );
}

function Pile() {
  const navigate = useNavigate();
  const box = useRef<HTMLDivElement | null>(null);
  const pills = useRef<(HTMLAnchorElement | null)[]>([]);
  // Hidden until they fall (only when they will fall: no JS or reduced motion shows the pile as is).
  const [waiting, setWaiting] = useState(false);

  useLayoutEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setWaiting(true);
  }, []);

  useEffect(() => {
    const tile = box.current?.closest("section");
    if (!waiting || !tile) return;
    // Starts once most of the tile is on screen (or it fills most of a short screen), so the top
    // edge they fall through is in view.
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || (e.intersectionRatio < 0.6 && e.intersectionRect.height < innerHeight * 0.75)) return;
        io.disconnect();
        // the pile is only shown on large screens: if it is hidden (a phone), there is nothing to drop
        if (!box.current?.offsetParent) return setWaiting(false);
        const top = tile.getBoundingClientRect().top;
        QUESTIONS.forEach((p, i) => {
          const el = pills.current[i];
          if (!el) return;
          // from just above the tile's top edge: the whole (tilted) pill starts out of sight
          const from = Math.max(40, el.getBoundingClientRect().bottom - top + 24);
          const ms = fallMs(from), delay = i * STAGGER_MS;
          el.animate(fall(from, -p.r * 0.4 + (i % 2 ? 3 : -3)), { duration: ms, delay, fill: "backwards" });
          for (const k of p.on) pills.current[k]?.animate(dip, { duration: 520, delay: delay + ms * LAND_AT, composite: "add" });
        });
        setWaiting(false);
      },
      { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] },
    );
    io.observe(tile);
    return () => io.disconnect();
  }, [waiting]);

  return (
    <div ref={box} data-qa-pile className="relative hidden lg:block" style={{ height: PILE_H }}>
      {QUESTIONS.map((p, i) => (
        <Link
          key={p.q}
          ref={(el) => void (pills.current[i] = el)}
          to={`/faqs#${faqId(p.q)}`}
          onClick={(e) => (e.preventDefault(), goTo(navigate, `/faqs#${faqId(p.q)}`))}
          className={`${pillClass} absolute h-[40px] whitespace-nowrap will-change-transform [translate:-50%_0]`}
          style={{ ...pillStyle, left: `calc(50% + ${p.dx}px)`, bottom: p.b, rotate: `${p.r}deg`, opacity: waiting ? 0 : undefined }}
        >
          {p.q}
        </Link>
      ))}
    </div>
  );
}

export default function QuestionsAnswered() {
  const navigate = useNavigate();
  return (
    <section className="overflow-hidden py-10 md:py-14" style={{ background: "var(--tile-bg, var(--warm-white))" }}>
      <div className="container-x text-center">
        <div className="mx-auto max-w-[1100px] lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-8">
          <div className="lg:text-left">
            <Reveal as="h2" className="h-section text-[var(--ink)]">
              You asked. <br className="hidden lg:inline" />
              We answered.
            </Reveal>
            <Reveal as="p" className="mx-auto mt-4 max-w-2xl text-[var(--slate)] lg:mx-0 lg:max-w-md text-[15px] leading-body md:text-[18px] md:tracking-body">
              Everything you need to know about our services, collections,{" "}
              <br className="hidden sm:inline lg:hidden" />
              timelines, and process, all in one place.
            </Reveal>
            <Actions className="mt-7 hidden lg:flex" />
          </div>
          <Pile />
        </div>

        {/* Phones: the same questions, wrapped under the heading */}
        <div className="mx-auto mt-8 flex max-w-md flex-col gap-2.5 lg:hidden">
          {QUESTIONS.map((p) => (
            <Link
              key={p.q}
              to={`/faqs#${faqId(p.q)}`}
              onClick={(e) => (e.preventDefault(), goTo(navigate, `/faqs#${faqId(p.q)}`))}
              className="flex min-h-[48px] items-center justify-between gap-3 rounded-2xl px-5 py-3 text-left text-[15px] font-medium leading-snug transition-transform duration-500 ease-out [@media(hover:hover)]:hover:scale-[1.02] motion-reduce:transition-none"
              style={pillStyle}
            >
              <span>{p.q}</span>
              <i className="ri-arrow-right-line shrink-0 text-lg" aria-hidden />
            </Link>
          ))}
        </div>
        <Actions className="mt-9 justify-center lg:hidden" />
      </div>
    </section>
  );
}
