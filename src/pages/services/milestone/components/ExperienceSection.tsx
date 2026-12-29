import { useNavigate } from "react-router-dom";
import { Reveal } from "@/lib/Reveal";
import { inquiryLink } from "@/pages/enquire/prefill";
import FeatureIcon, { FeatureIconStyles } from "@/pages/home/components/FeatureIcon";

// "Two Ways to Celebrate" + "Choose Your Experience" in one: each plan is a
// single card — what it is, an example, the price, how to start, what's in it.
const PLANS = [
  {
    title: "Semi-Custom",
    lines: ["Beautifully refined.", "Built from our signature collection."],
    price: "₱3,000",
    img: "/services/milestone/semicustom-by-the-sea.webp",
    alt: "By the Sea, a semi-custom wedding website: a paper sailboat on watercolor waves, with Clara and Mateo on its sail",
    design: "semi-custom",
    second: { label: "See the designs", to: "/collections" },
    features: [
      { icon: "cards", title: "Our signature designs", copy: "Only through us, never in the do-it-yourself builder" },
      { icon: "heart", title: "Personalized content", copy: "We tailor the content to your story and celebration" },
      { icon: "clock", title: "Ready in 5–7 business days", copy: "One round of changes included" },
      { icon: "sparkle", title: "Elegant and refined", copy: "Timeless designs with a curated, elevated look" },
      { icon: "tap", title: "Curated interactions", copy: "Carefully selected animations and interactive elements" },
      { icon: "globe", title: "Your own domain, as an add-on", copy: "Add your own web address from ₱1,499 a year" },
    ],
  },
  {
    title: "Custom",
    lines: ["Designed around your story.", "Every detail, entirely yours."],
    price: "₱8,000",
    img: "/services/milestone/custom-cover.webp",
    alt: "Custom wedding website: Carlo & Trixia’s cover, their ivory wax seal over two sepia photos",
    design: "custom",
    second: { label: "See our work", to: "/portfolio#milestone" },
    features: [
      { icon: "pen", title: "Designed from scratch", copy: "Every scene and illustration made new for you, never reused" },
      { icon: "guests", title: "Collaborative design", copy: "A hands-on experience from start to finish" },
      { icon: "clock", title: "Ready in 3–4 weeks", copy: "Two rounds of changes included" },
      { icon: "wand", title: "Custom animations", copy: "Interactions and motion designed only for your site" },
      { icon: "rsvp", title: "RSVP management included", copy: "We follow up with guests and send you the headcount" },
      { icon: "globe", title: "Free domain", copy: "A free .com or .net for the first year, subject to availability" },
    ],
  },
] as const;

export default function ExperienceSection() {
  const navigate = useNavigate();

  return (
    <section className="py-10 md:py-14" style={{ background: "var(--paper)" }}>
      <div className="container-x">
        <FeatureIconStyles />
        <Reveal className="text-center">
          <h2 className="h-section text-[var(--ink)]">Two Ways to Celebrate</h2>
          <p className="mt-3 text-[var(--slate)] text-[15px] leading-body md:text-[18px] md:tracking-body">Choose your experience.</p>
        </Reveal>

        <div className="mx-auto mt-10 grid max-w-[1040px] gap-6 md:mt-14 md:grid-cols-2 md:gap-x-8 md:gap-y-0">
          {PLANS.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.12} className="h-full md:row-span-10 md:grid md:grid-rows-subgrid">
              <article className="flex h-full flex-col md:row-span-10 md:grid md:grid-rows-subgrid rounded-[28px] bg-white p-5 shadow-[0_18px_40px_-30px_rgba(0,7,39,0.25)] transition-[transform,box-shadow] duration-500 ease-out hover:-translate-y-1.5 hover:shadow-[0_30px_60px_-30px_rgba(0,7,39,0.35)] sm:p-8 md:p-10">
                <header className="text-center">
                  <h3 className="font-display text-2xl font-semibold text-[var(--ink)]">{p.title}</h3>
                  <p className="mt-2 text-[var(--slate)]">
                    {p.lines.map((l) => (
                      <span key={l} className="block">
                        {l}
                      </span>
                    ))}
                  </p>
                </header>

                {/* each design as a still picture */}
                <div className="mt-6 aspect-[4/3] overflow-hidden rounded-2xl bg-[var(--paper)]">
                  <img src={p.img} alt={p.alt} loading="lazy" className="h-full w-full object-cover object-top" />
                </div>

                <p className="mt-6 text-center text-[var(--slate)]">
                  starts at <span className="font-semibold text-[var(--acc-blue)]">{p.price}</span>
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-b border-[var(--line)] pb-6 md:pb-8">
                  <button
                    className="btn btn-primary !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none"
                    aria-label={`Get a ${p.title} quote`}
                    onClick={() => navigate(inquiryLink({ service: "website", design: p.design }))}
                  >
                    Get a quote
                  </button>
                  <button
                    className="text-link group inline-flex min-h-11 items-center gap-1 text-[14px]"
                    onClick={() => navigate(p.second.to)}
                  >
                    <span>{p.second.label}</span>
                    <i className="ri-arrow-right-line transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </button>
                </div>

                <ul className="contents" role="list">
                  {p.features.map((f, j) => (
                    <li key={f.title} className="flex flex-col items-center pt-8 text-center md:pt-10">
                      <FeatureIcon name={f.icon} delay={j * 0.35} className="text-[2.25rem] md:text-[2.5rem]" />
                      <p className="mt-2.5 text-[15px] leading-body text-[var(--ink)]">{f.title}</p>
                      <p className="mx-auto mt-0.5 max-w-[17rem] text-[12px] font-light leading-small tracking-small text-[var(--slate)] text-balance md:text-[13px]">{f.copy}</p>
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
