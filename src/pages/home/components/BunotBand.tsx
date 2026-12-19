import { lazy, Suspense, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Reveal } from "@/lib/Reveal";
import { trackEvent } from "@/lib/analytics";
import { useSignedIn } from "@/pages/tools/seating/cloud";
import BunotScene from "@/pages/tools/bunot/BunotScene";
import { BUNOT_STEPS } from "../../../../api/_lib/bunot-copy";

const AuthModal = lazy(() => import("./AuthModal"));

// Homepage: Bunot, our free monito monita draw, where the pickleball band was (Dec 19 2026;
// PickleballBand.tsx is kept for next time). Centred on a night-sky panel the colour of Bunot's
// paper theatre: the words, the button, then the theatre itself as the stage (BunotScene: snow
// falls, and every 7s a paper rises out of the bowl and opens on a name), then the three steps.
// The button starts a draw, as Bunot's own page does: signed in, straight to a new exchange;
// otherwise sign up first, then there. Words: api/_lib/bunot-copy.ts.

const NIGHT = "#1d1f46"; // the theatre's sky (BunotScene)
// The names that come out of the bowl, one each time round (BunotScene's 7s loop).
const NAMES = ["Tita Lorna", "Kuya Jun", "Ate Bea", "Sir Mike", "Lola Nena", "Paolo"];
const LOOP_MS = 7000;

/** A new name for each draw: swapped while the paper is out of sight (90% of the way round the loop). */
function useDrawnName() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let every = 0;
    const first = window.setTimeout(() => {
      setI((n) => n + 1);
      every = window.setInterval(() => setI((n) => n + 1), LOOP_MS);
    }, LOOP_MS * 0.9);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, []);
  return NAMES[i % NAMES.length];
}

export default function BunotBand() {
  const navigate = useNavigate();
  const { userId } = useSignedIn();
  const [authOpen, setAuthOpen] = useState(false);
  const name = useDrawnName();
  const start = () => {
    trackEvent("bunot_start", { signed_in: userId ? 1 : 0, from: "home" });
    if (userId) navigate("/tools/bunot/new");
    else setAuthOpen(true);
  };

  return (
    <section className="py-12 md:py-20" style={{ background: "var(--warm-white)" }}>
      <div className="container-x">
        {/* Words on the left, the moving theatre on the right, about the same height: the theatre
            takes the wider column so neither side outweighs the other. Phones: words, then theatre. */}
        <div className="grid items-center gap-7 rounded-[24px] p-5 pt-8 sm:p-8 md:grid-cols-[minmax(0,4fr)_minmax(0,6fr)] md:gap-9 md:rounded-[32px] md:p-10 md:pl-12" style={{ background: NIGHT }}>
          <div className="px-1 md:px-0">
            <Reveal as="p" className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3.5 text-[13px] font-semibold text-white md:text-[14px]">
              <span className="rounded-full bg-[var(--acc-yellow)] px-2.5 py-0.5 text-[12px] text-[var(--ink)]">Free</span>
              Christmas parties of up to 300
            </Reveal>
            <Reveal as="h2" className="h-section text-white">
              Draw names with Bunot
            </Reveal>
            <Reveal as="p" delay={0.06} className="mt-3 max-w-md text-[17px] leading-relaxed text-white/75 text-balance">
              The monito monita draw for the office, family or barkada. Nobody sees who drew who, not even&nbsp;you.
            </Reveal>
            {/* the three steps, as one line */}
            <Reveal as="ol" delay={0.08} className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-2 text-[14px] font-medium text-white">
              {BUNOT_STEPS.map(([title], i) => (
                <li key={title} className="flex items-center gap-2">
                  {i ? <i className="ri-arrow-right-line text-white/40" aria-hidden /> : null}
                  <span className="rounded-full bg-white/10 px-3 py-1">{title}</span>
                </li>
              ))}
            </Reveal>
            <Reveal delay={0.1} className="mt-6">
              <button type="button" onClick={start} className="btn btn-white w-full max-w-[280px] sm:w-auto">
                Draw names free
              </button>
            </Reveal>
          </div>

          {/* the stage: snow falls, and a paper comes out of the bowl with a new name each time */}
          <Reveal delay={0.12}>
            <BunotScene name={name} className="shadow-[0_30px_70px_-30px_rgba(0,0,0,0.7)]" />
          </Reveal>
        </div>
      </div>
      {authOpen ? (
        <Suspense fallback={null}>
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} initialMode="signup" next="/tools/bunot/new" />
        </Suspense>
      ) : null}
    </section>
  );
}
