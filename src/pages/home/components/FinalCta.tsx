import { useNavigate } from "react-router-dom";
import { Reveal } from "@/lib/Reveal";

// Closing banner after the FAQ (Joy and Greenvelope end this way): the hero's two
// choices again, for people who read to the bottom.
export default function FinalCta() {
  const navigate = useNavigate();
  return (
    <section className="py-10 md:py-14" style={{ background: "var(--tile-bg, var(--warm-white))" }}>
      <div className="container-x text-center">
        <Reveal as="h2" className="h-section text-[var(--ink)] text-balance">
          Ready when you are.
        </Reveal>
        <Reveal as="p" className="mx-auto mt-3 max-w-xl text-[var(--slate)] text-balance text-[15px] leading-body md:text-[18px] md:tracking-body">
          Tell us about your celebration, or start building yours in&nbsp;minutes.
        </Reveal>
        <Reveal className="mt-6 flex flex-col items-center justify-center gap-x-6 gap-y-2 sm:flex-row">
          <button
            className="btn btn-primary !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none"
            onClick={() => navigate("/enquire#start")}
          >
            Get a quote
          </button>
          <button
            className="text-link group inline-flex min-h-11 items-center gap-1 text-[14px]"
            onClick={() => navigate("/build")}
          >
            <span>Make it yourself</span>
            <span className="ml-0.5 inline-block rounded-full bg-[#dcf5e4] px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-[0.06em] text-[#2f7d52]">Free</span>
            <i className="ri-arrow-right-line transition-transform group-hover:translate-x-0.5" aria-hidden />
          </button>
        </Reveal>
      </div>
    </section>
  );
}
