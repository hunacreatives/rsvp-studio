import { Reveal } from "@/lib/Reveal";
import StepArt from "./StepArt";

const STEPS = [
  {
    n: 1,
    title: "Choose your service",
    copy: "Pick your type of service.",
  },
  {
    n: 2,
    title: "Share your details",
    copy: "Tell us about your celebration. Names, date, venue, and the details that matter.",
  },
  {
    n: 3,
    title: "Leave the rest to us",
    copy: "We'll bring it all together, beautifully designed and ready to share.",
  },
];

export default function HowItWorks() {
  return (
    <section className="py-10 md:py-14" style={{ background: "var(--tile-bg, var(--warm-white))" }}>
      <div className="container-x text-center">
        <Reveal as="h2" className="h-section text-[var(--ink)]">
          How we bring your story to life
        </Reveal>
      </div>

      <div className="container-x mt-8 md:mt-10 grid gap-8 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <Reveal key={s.n} delay={i * 0.08} className="group text-center md:text-left">
            {/* apple.com-style hover, like the site's other cards: the card zooms a touch with a softer,
                deeper shadow on a slow ease (mouse only, still for reduced motion). */}
            <div className="relative mx-auto w-full max-w-[420px] rounded-[14px] transition-[transform,box-shadow] duration-700 ease-[cubic-bezier(0.25,0.1,0.25,1)] md:max-w-none [@media(hover:hover)]:group-hover:scale-[1.02] [@media(hover:hover)]:group-hover:shadow-[0_28px_60px_-34px_rgba(29,31,70,0.45)] motion-reduce:transition-none motion-reduce:[@media(hover:hover)]:group-hover:scale-100">
              <StepArt step={s.n} />
              <span className="absolute right-4 top-4 grid place-items-center w-8 h-8 rounded-full bg-white text-[var(--ink)] text-sm font-semibold shadow">
                {s.n}
              </span>
            </div>
            <h3 className="mt-5 font-display text-xl leading-tight font-semibold text-[var(--ink)]">
              {s.title}
            </h3>
            <p className="mt-1 text-[15px] leading-small text-[var(--slate)]">{s.copy}</p>
          </Reveal>
        ))}
      </div>

      <Reveal
        as="p"
        className="container-x mt-20 text-center font-display text-[19px] md:text-[21px] leading-snug text-[var(--slate)] max-w-2xl mx-auto text-balance"
      >
        "The first impression of your event starts with the invitation. Make it
        unforgettable."
      </Reveal>
    </section>
  );
}
