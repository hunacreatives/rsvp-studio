import { useNavigate } from "react-router-dom";
import { Reveal } from "@/lib/Reveal";

// Three ways to get a site, side by side with prices, just before the FAQ
// (where Greenvelope puts pricing). Facts match catalog.ts and the collections page.
type Way = {
  name: string;
  free?: boolean;
  price: string;
  copy: string;
  points: string[];
  cta: { label: string; to: string };
  second?: { label: string; to: string };
};

const WAYS: Way[] = [
  {
    name: "Make it yourself",
    free: true,
    price: "Free to start",
    copy: "Pick a design, add your details and publish it yourself.",
    points: ["Live in minutes", "RSVPs and a guest list on every site", "Premium extras if you want them"],
    cta: { label: "Start building", to: "/build" },
  },
  {
    name: "Semi-custom",
    price: "From ₱3,000",
    copy: "One of our designs, set up by us with your words and photos.",
    points: ["Ready in 5–7 business days", "1 round of changes", "Your RSVP form and guest list"],
    cta: { label: "Get a quote", to: "/enquire#start" },
    second: { label: "See the designs", to: "/collections" },
  },
  {
    name: "Custom",
    price: "From ₱8,000",
    copy: "Designed from scratch around your celebration and your story.",
    points: ["Ready in 3–4 weeks", "2 rounds of changes", "RSVP management and a free domain"],
    cta: { label: "Get a quote", to: "/enquire#start" },
    second: { label: "See our work", to: "/portfolio#milestone" },
  },
];

export default function ThreeWays() {
  const navigate = useNavigate();
  return (
    <section className="py-10 md:py-14" style={{ background: "var(--tile-bg, var(--warm-white))" }}>
      <div className="container-x text-center">
        <Reveal as="h2" className="h-section text-[var(--ink)] text-balance">
          Three ways to get your site
        </Reveal>
        <Reveal as="p" className="mx-auto mt-3 max-w-xl text-[var(--slate)] text-balance text-[15px] leading-body md:text-[18px] md:tracking-body">
          Build it yourself for free, or let us make it for you.
        </Reveal>

        <div className="mx-auto mt-7 grid max-w-[1080px] grid-cols-1 gap-3 text-left sm:gap-5 md:mt-10 md:grid-cols-3">
          {WAYS.map((w, i) => (
            <Reveal key={w.name} delay={i * 0.08} className="h-full">
              <div className="flex h-full flex-col rounded-2xl border border-[var(--line)] bg-white p-6 shadow-[0_20px_40px_-28px_rgba(0,7,39,0.2)] transition-[transform,box-shadow] duration-700 ease-out sm:p-7 [@media(hover:hover)]:hover:scale-[1.02] [@media(hover:hover)]:hover:shadow-[0_28px_60px_-34px_rgba(29,31,70,0.45)] motion-reduce:transition-none motion-reduce:[@media(hover:hover)]:hover:scale-100">
                <h3 className="flex items-center gap-2 font-display text-xl leading-tight font-semibold text-[var(--ink)]">
                  {w.name}
                  {w.free && (
                    <span className="inline-block rounded-full bg-[#dcf5e4] px-1.5 py-[1px] font-sans text-[10px] font-semibold uppercase tracking-[0.06em] text-[#2f7d52]">
                      Free
                    </span>
                  )}
                </h3>
                <p className="mt-1 text-[15px] leading-small text-[var(--ink)]">{w.price}</p>
                <p className="mt-3 text-[15px] leading-small text-[var(--slate)]">{w.copy}</p>
                <ul className="mt-4 space-y-2 border-t border-[var(--line)] pt-4">
                  {w.points.map((p) => (
                    <li key={p} className="flex items-start gap-2 text-[14px] leading-small text-[var(--slate)]">
                      <i className="ri-check-line mt-[1px] text-[15px] text-[var(--acc-blue)]" aria-hidden />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-6">
                  <button
                    className="btn btn-primary !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none"
                    onClick={() => navigate(w.cta.to)}
                  >
                    {w.cta.label}
                  </button>
                  {w.second && (
                    <button
                      className="text-link group inline-flex min-h-11 items-center gap-1 text-[14px]"
                      onClick={() => navigate(w.second!.to)}
                    >
                      <span>{w.second.label}</span>
                      <i className="ri-arrow-right-line transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </button>
                  )}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
