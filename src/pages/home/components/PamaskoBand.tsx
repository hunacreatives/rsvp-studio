import { useNavigate } from "react-router-dom";
import { Reveal } from "@/lib/Reveal";
import { trackEvent } from "@/lib/analytics";
import { PAMASKO_STEPS } from "../../../../api/_lib/pamasko-copy";

// Homepage: Pamasko, our free Christmas tree (Dec 23 2026), the first of the holiday slides
// (HolidaySlides.tsx, with Bunot) until Christmas. White and
// warm like Pamasko itself, with the tree as a picture (no 3D on the homepage: it stays fast). The
// button goes to /pamasko with the name field ready, so making a tree is: type your name, tap.
// HolidaySlides drops it at midnight on Christmas in the visitor's own time zone, when trees close.

const CLOSES = new Date(2026, 11, 25).getTime(); // local midnight, Dec 25
export const pamaskoOpen = () => Date.now() < CLOSES;

export default function PamaskoBand() {
  const navigate = useNavigate();
  const start = () => {
    trackEvent("pamasko_start", { from: "home" });
    navigate("/pamasko?start=1");
  };

  return (
        <div
          className="relative grid h-full items-center gap-4 overflow-hidden rounded-[24px] p-5 pt-8 sm:p-8 md:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:grid-cols-[minmax(0,6fr)_minmax(0,4fr)] xl:grid-cols-[minmax(0,5fr)_minmax(0,5fr)] md:gap-6 md:rounded-[32px] md:p-10 md:pl-12"
          style={{
            background: "radial-gradient(90% 80% at 78% 40%, rgba(255, 214, 140, 0.32), transparent 62%), linear-gradient(180deg, #fffdf8, #f6f3ec)",
            boxShadow: "inset 0 0 0 1px rgba(0, 7, 39, 0.07), 0 30px 70px -40px rgba(0, 7, 39, 0.35)",
          }}
        >
          <div className="px-1 md:px-0">
            <Reveal as="p" className="mb-4 inline-flex items-center gap-2 rounded-full bg-[rgba(0,7,39,0.06)] py-1 pl-1 pr-3.5 text-[13px] font-semibold text-[var(--ink)] md:text-[14px]">
              <span className="rounded-full bg-[#fff1cc] px-2.5 py-0.5 text-[12px] text-[#8a6a10]">New</span>
              <span className="-ml-1 rounded-full bg-[#dcf5e4] px-2.5 py-0.5 text-[12px] text-[#2f7d52]">Free</span>
              <span className="whitespace-nowrap">Opens<span className="hidden sm:inline"> at midnight</span> on Christmas</span>
            </Reveal>
            <Reveal as="h2" className="h-section text-[var(--ink)]">
              Make your Christmas tree
            </Reveal>
            <Reveal as="p" delay={0.06} className="mt-3 text-[15px] leading-body text-[#4a4b63] text-balance lg:text-[17px] lg:tracking-body">
              Post it on your story. Friends leave you gifts with a message, and you open them all at midnight on&nbsp;Christmas.
            </Reveal>
            {/* the steps, as one line */}
            <Reveal as="ol" delay={0.08} className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-2 text-[14px] font-medium text-[var(--ink)]">
              {PAMASKO_STEPS.slice(0, 3).map(([title], i) => (
                <li key={title} className="flex items-center gap-2">
                  {i ? <i className="ri-arrow-right-line text-[rgba(0,7,39,0.3)]" aria-hidden /> : null}
                  <span className="rounded-full bg-white px-3 py-1 shadow-[0_1px_3px_rgba(0,7,39,0.1)]">{title}</span>
                </li>
              ))}
            </Reveal>
            <Reveal delay={0.1} className="mt-6">
              <button type="button" onClick={start} className="btn btn-primary w-full max-w-[280px] sm:w-auto !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none">
                Make my tree
              </button>
            </Reveal>
          </div>

          <Reveal delay={0.12} className="-mx-2 md:mx-0">
            <button type="button" onClick={start} className="block w-full" aria-label="Make your Christmas tree">
              <img src="/pamasko/tree-band.webp" alt="A Christmas tree with gifts under it" width={920} height={911} loading="lazy" decoding="async" className="mx-auto block w-full max-w-[460px]" />
            </button>
          </Reveal>
        </div>
  );
}
