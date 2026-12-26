import { useEffect, useRef } from "react";
import { Reveal } from "@/lib/Reveal";
import { trackEvent } from "@/lib/analytics";
import { nextMatch } from "@/lib/quiz2027";

// Homepage: the 2027 quiz (/2027), in Bunot's place from Dec 28 2026 (HolidaySlides.tsx is kept for
// next Christmas). The quiz's share picture, alive: the question, then five of its people, who climb
// up into the card one after another and keep moving. They are the quiz's own drawings (quizCast.js),
// loaded only when the band comes near, and they stop when it is out of sight. Phones show three.

const NAVY = "#25265e"; // the quiz's own ink
// where each one stands, as in the share picture: middle and height in % of the stage
const CAST = [
  { at: "[--x:11.5%] [--h:82%] max-md:hidden" },
  { at: "[--x:30%] [--h:87%] max-md:[--x:15%] max-md:[--h:74%]" },
  { at: "[--x:49%] [--h:100%] max-md:[--x:50%] max-md:[--h:92%]" },
  { at: "[--x:68.5%] [--h:87%] max-md:[--x:85%] max-md:[--h:74%]" },
  { at: "[--x:87.5%] [--h:82%] max-md:hidden" },
];

function useCast() {
  const stage = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const spots = [...el.querySelectorAll<HTMLElement>("[data-who]")];
    let draw: ((t: number) => string)[] | null = null;
    let frame = 0, last = 0, seen = false, gone = false;
    const paint = (t: number) => spots.forEach((s, i) => {
      if (s.offsetParent) s.innerHTML = draw![i](t);
    });
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 30) return; // about 30 a second is plenty for these
      last = now;
      paint(now / 1000);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (!draw || !seen) return;
      if (still) paint(1.2);
      else frame = requestAnimationFrame(tick);
    };
    const near = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !draw) {
        import("./quizCast").then((m) => {
          if (gone) return;
          draw = m.cast;
          run();
        }, () => {}); // offline: the words and the button still work
      }
      run();
    }, { rootMargin: "200px" });
    const here = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.dataset.up = "true";
      here.disconnect();
    }, { threshold: 0.35 });
    near.observe(el);
    here.observe(el);
    if (still) window.addEventListener("resize", run);
    return () => {
      gone = true;
      window.removeEventListener("resize", run);
      cancelAnimationFrame(frame);
      near.disconnect();
      here.disconnect();
    };
  }, []);
  return stage;
}

export default function QuizBand() {
  const stage = useCast();
  const day = nextMatch();
  return (
    <section className="py-12 md:py-20" style={{ background: "var(--warm-white)" }} aria-label="New Year Quiz">
      <div className="container-x">
        <div className="relative overflow-hidden rounded-[24px] bg-[#ffd36b] pt-10 text-center md:rounded-[32px] md:pt-14" style={{ color: NAVY }}>
          <div className="px-5 md:px-10">
            <Reveal as="h2" className="h-section text-balance !text-[11.4vw] !font-bold !leading-[1.02] !tracking-[0.002em] [-webkit-text-stroke:0.022em_currentColor] md:!text-[clamp(3rem,6.5vw,5.2rem)]">
              Who will you be in&nbsp;2027?
            </Reveal>
            <Reveal as="p" delay={0.06} className="mx-auto mt-4 max-w-[34rem] text-[17px] leading-relaxed text-balance md:text-[19px]">
              {day ? (
                <>
                  Take the free quiz, then write one letter. On {day}, someone could say yes to it before they see your&nbsp;face.
                </>
              ) : (
                <>Take the free quiz about the year you had and the one you&nbsp;want.</>
              )}
            </Reveal>
            <Reveal delay={0.1} className="mt-6">
              <a href="/2027" onClick={() => trackEvent("quiz_2027_open", { from: "home" })} className="btn w-full max-w-[280px] text-white sm:w-auto" style={{ background: NAVY }}>
                Find out
              </a>
            </Reveal>
          </div>
          <div ref={stage} className="group relative mt-1 aspect-[10/7] md:-mt-5 md:aspect-[1200/380]" aria-hidden>
            {CAST.map((c, i) => (
              <div
                key={i}
                data-who
                className={`absolute bottom-[1%] left-[var(--x)] aspect-[400/430] h-[var(--h)] -translate-x-1/2 translate-y-[115%] transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1.25,0.36,1)] group-data-[up=true]:translate-y-0 motion-reduce:translate-y-0 motion-reduce:transition-none [&_svg]:block [&_svg]:h-full [&_svg]:w-full [&_svg]:overflow-visible ${c.at}`}
                style={{ transitionDelay: `${[240, 120, 0, 180, 300][i]}ms` }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
