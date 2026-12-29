import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HOME_H1 } from "../../../../api/_lib/brand"; // the server puts the same words in the HTML

gsap.registerPlugin(ScrollTrigger);

// Invitation cards drifting either side of the phone. All stills: a dozen clips playing in moving rows
// made the hero stutter, so our own websites show one picture each (a frame of their live demo). Their
// recorded loops are still in /public/home/invites (<name>.webm and .mp4), unused.
// Raise this whenever a picture is replaced, so browsers fetch the new file instead of a cached one.
const CARD_V = 16;
const site = (name: string) => `/home/invites/${name}-poster.webp?v=${CARD_V}`;
const INVITES = [
  // upper row
  site("little-prince"),
  site("jci-induction"), // JCI Zugbuana's 36th Induction
  site("opening-night"),
  site("tercel-at-41"), // these three: their Our Work covers
  site("gel-at-30"),
  // lower row
  site("circus"),
  site("claudy-at-30"),
  site("last-save"), // Francis' Last Save Before Thirty
  site("special-delivery"),
  site("by-the-sea"),
];
const CARD_CLASS =
  "mr-4 sm:mr-5 md:mr-7 w-[150px] md:w-[230px] max-sm:h-[calc((100cqh-16px)/2)] max-sm:w-auto aspect-[4/5] rounded-[14px] object-cover opacity-80 shadow-[0_18px_40px_-24px_rgba(0,7,39,0.35)]";
// Rows dissolve into the page at both sides instead of being cut off.
const EDGE_FADE = {
  maskImage: "linear-gradient(to right, transparent, #000 18%, #000 82%, transparent)",
  WebkitMaskImage: "linear-gradient(to right, transparent, #000 18%, #000 82%, transparent)",
};
const UPPER = INVITES.slice(0, 5);
const LOWER = INVITES.slice(5);

// "Happy Birthday" around the world — cycles in the hero pill.
const GREETINGS = [
  "Happy Birthday",
  "Maligayang Kaarawan",
  "Feliz Cumpleaños",
  "Joyeux Anniversaire",
  "Buon Compleanno",
  "Alles Gute zum Geburtstag",
  "お誕生日おめでとう",
  "生日快乐",
  "Feliz Aniversário",
  "С Днём Рождения",
  "생일 축하합니다",
  "जन्मदिन मुबारक हो",
  "Selamat Ulang Tahun",
  "สุขสันต์วันเกิด",
  "عيد ميلاد سعيد",
];

// The hero phone shows carloandtrixia.com itself (the featured project), captured on a 480×1014
// phone screen without its music player, in two parts:
//  1. a 5.4s clip of the live site (30 fps): the wax seal, the tap, the envelope opening onto the
//     names over the sea. Its poster is the seal.
//  2. the whole page as one tall still (480×9999, its top matching the clip's last frame), which the
//     browser scrolls on the GPU. A video of a page scroll judders; this moves at the screen's own
//     refresh rate, at an even pace with eased ends.
// Then a hold on the footer, a fade back to the seal, and round again. Reduced motion keeps one
// still capture instead (the names over their hands).
const PHONE_DIR = "/home/hero-phone";
const PHONE_STILL = `${PHONE_DIR}/carlo-trixia-1.webp`;
// Raise this whenever the phone is re-captured.
const PHONE_V = 2;
const PHONE_SRC = { w: 480, h: 1014, pageH: 9999 }; // capture size, in its own pixels
const PAGE_SCROLL_MS = 27000; // the full page, top to footer
const PAGE_EASE_AT = 0.1; // the first and last 10% of the time speed up and slow down

// Runs the loop on the phone screen: intro clip, then the page scroll, then back to the seal.
function PhoneScreen() {
  const screen = useRef<HTMLDivElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const page = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const box = screen.current, v = video.current, img = page.current;
    if (!box || !v || !img) return;
    let stopped = false;
    let wake: (() => void) | null = null;
    const anims: Animation[] = [];
    // Each step resolves early when the component unmounts, so the loop can end.
    const sleep = (ms: number) =>
      new Promise<void>((r) => {
        const t = window.setTimeout(() => { wake = null; r(); }, ms);
        wake = () => { window.clearTimeout(t); r(); };
      });
    const play = (a: Animation) => { anims.push(a); return a.finished.then(() => {}, () => {}); };
    const intro = () =>
      new Promise<void>((resolve) => {
        let t = 0;
        const done = () => { v.removeEventListener("ended", done); window.clearTimeout(t); wake = null; resolve(); };
        wake = done;
        v.addEventListener("ended", done);
        t = window.setTimeout(done, 9000); // stalled: carry on with the page
        v.currentTime = 0;
        // No autoplay (iOS low power mode, for one): show the seal briefly, then the page.
        v.play().catch(() => { window.clearTimeout(t); t = window.setTimeout(done, 2500); });
      });
    // The page fills the screen the way the clip does (object-cover, from the top).
    const fit = () => {
      const s = Math.max(box.clientWidth / PHONE_SRC.w, box.clientHeight / PHONE_SRC.h);
      img.style.width = `${PHONE_SRC.w * s}px`;
      img.style.left = `${(box.clientWidth - PHONE_SRC.w * s) / 2}px`;
      return PHONE_SRC.pageH * s - box.clientHeight;
    };

    (async () => {
      const ready = img.decode().catch(() => {}); // decodes while the intro plays
      while (!stopped) {
        await intro();
        await ready;
        if (stopped) break;
        const travel = fit();
        const y = (p: number) => ({ transform: `translate3d(0,${(-travel * p).toFixed(2)}px,0)` });
        // An even pace, eased in and out over the first and last tenth (speeds match at the joins).
        const edge = PAGE_EASE_AT / (1 - PAGE_EASE_AT) / 2;
        await play(img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease", fill: "forwards" }));
        if (stopped) break;
        await play(
          img.animate(
            [
              { ...y(0), offset: 0, easing: "cubic-bezier(0.333,0,0.667,0.333)" },
              { ...y(edge), offset: PAGE_EASE_AT, easing: "linear" },
              { ...y(1 - edge), offset: 1 - PAGE_EASE_AT, easing: "cubic-bezier(0.333,0.667,0.667,1)" },
              { ...y(1), offset: 1 },
            ],
            { duration: PAGE_SCROLL_MS, fill: "forwards" },
          ),
        );
        if (stopped) break;
        await sleep(1600);
        v.currentTime = 0; // the seal waits underneath
        await play(img.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 800, easing: "ease", fill: "forwards" }));
        anims.splice(0).forEach((a) => a.cancel());
      }
    })();

    return () => {
      stopped = true;
      wake?.();
      anims.splice(0).forEach((a) => a.cancel());
      v.pause();
    };
  }, []);

  return (
    <div ref={screen} className="absolute inset-0" role="img" aria-label="Carlo & Trixia wedding website on a phone: the seal opens, then the page scrolls from Welcome to the RSVP">
      <video
        ref={video}
        className="absolute inset-0 h-full w-full object-cover object-top"
        width={432}
        height={912}
        poster={`${PHONE_DIR}/carlo-trixia-poster.webp?v=${PHONE_V}`}
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        aria-hidden
      >
        <source src={`${PHONE_DIR}/carlo-trixia-intro.webm?v=${PHONE_V}`} type="video/webm" />
        <source src={`${PHONE_DIR}/carlo-trixia-intro.mp4?v=${PHONE_V}`} type="video/mp4" />
      </video>
      <img
        ref={page}
        src={`${PHONE_DIR}/carlo-trixia-page.webp?v=${PHONE_V}`}
        width={PHONE_SRC.w}
        height={PHONE_SRC.pageH}
        alt=""
        decoding="async"
        fetchPriority="low"
        className="absolute top-0 left-0 h-auto w-full max-w-none opacity-0 will-change-transform"
      />
    </div>
  );
}

export default function Hero() {
  const navigate = useNavigate();
  const root = useRef<HTMLDivElement | null>(null);
  const phone = useRef<HTMLDivElement | null>(null);
  const [greetIdx, setGreetIdx] = useState(0);
  // Reduced motion: the video cards (Little Prince, Circus) show their still posters instead of playing.
  const [reduceMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );

  // Phones: the hero is exactly one screen below the top bar. Measure where it starts.
  useLayoutEffect(() => {
    const set = () => {
      const el = root.current;
      if (el) el.style.setProperty("--hero-top", `${el.getBoundingClientRect().top + window.scrollY}px`);
    };
    set();
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);

  useEffect(() => {
    const id = window.setInterval(
      () => setGreetIdx((i) => (i + 1) % GREETINGS.length),
      2200,
    );
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        phone.current,
        { scale: 0.85 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top 80%",
            end: "top 20%",
            scrub: true,
          },
        },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={root}
      // The phone's shadow runs past the bottom edge, which clips it: the ::after fades the last
      // 32px into the background so it dissolves instead of stopping on a line (stays below the pill).
      className="relative overflow-hidden pt-5 sm:pt-12 md:pt-14 pb-6 sm:pb-7 max-sm:flex max-sm:h-[max(calc(100svh-var(--hero-top,96px)),640px)] max-sm:flex-col after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:z-30 after:h-8 after:bg-[linear-gradient(to_bottom,transparent,var(--warm-white))] after:content-['']"
      style={{ background: "var(--warm-white)" }}
    >
      <div className="container-x relative z-10 shrink-0 text-center">
        {/* The greeting sits above the headline as a quiet label, changing language. */}
        <p className="mb-2 flex justify-center text-[15px] text-[var(--slate)] sm:mb-4 md:text-[17px]" aria-label="Greetings in any language">
          <span className="relative inline-flex h-[1.5em] items-center overflow-hidden font-display italic">
            <span key={greetIdx} className="greet-swap block leading-none whitespace-nowrap">
              {GREETINGS[greetIdx]}
            </span>
          </span>
        </p>
        <h1
          className="font-display font-semibold tracking-[-0.02em] leading-[1.12] mx-auto max-w-3xl text-[var(--ink)] text-balance"
          style={{ fontSize: "clamp(1.6rem, 6.6vw, 2.9rem)" }}
        >
          {HOME_H1}
        </h1>
        {/* The price always gets its own line; tablet and up keep the first sentence on one line. */}
        <p className="mx-auto mt-2.5 max-w-[40rem] text-[15px] leading-relaxed sm:mt-4 text-[var(--slate)] text-balance md:text-[17px]">
          <span className="sm:whitespace-nowrap">Weddings, birthdays, christenings and more, with RSVPs built in.</span>{" "}
          <br />
          <span className="whitespace-nowrap">Websites from ₱3,000.</span>
        </p>
        {/* One button; doing it yourself is the quieter option beside it. */}
        {/* Phones skip these: the top bar has "Get a quote" and the menu has the builder,
            so the phone and cards come up sooner. */}
        {/* apple.com-style: a compact sentence-case pill and a plain text link, same size, no shadow. */}
        <div className="mt-6 hidden items-center justify-center gap-x-6 gap-y-3 sm:flex sm:flex-row">
          <button className="btn btn-primary w-full max-w-[280px] sm:w-auto sm:max-w-none !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none" onClick={() => navigate("/enquire#start")}>
            Get a quote
          </button>
          <button className="text-link group inline-flex min-h-11 items-center gap-1 text-[14px]" onClick={() => navigate("/build")}>
            <span>Make it yourself</span>
            {/* The same yellow "Free" pill as Bunot in the menu. */}
            <span className="ml-0.5 inline-block rounded-full bg-[#dcf5e4] px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-[0.06em] text-[#2f7d52]">Free</span>
            <i className="ri-arrow-right-line transition-transform group-hover:translate-x-0.5" aria-hidden />
          </button>
        </div>
      </div>

      {/* Parallax card field + phone */}
      {/* On phones this fills the rest of the screen, and the rows and phone size to it. */}
      <div className="relative mt-5 sm:mt-14 md:mt-16 max-sm:mb-6 max-sm:min-h-0 max-sm:flex-1 max-sm:[container-type:size]">
        {/* Two rows drifting opposite ways, softened so the phone carries the eye. */}
        {[UPPER, LOWER].map((row, r) => (
          <div key={r} className={`overflow-hidden ${r ? "mt-4 sm:mt-5 md:mt-7" : ""}`} style={EDGE_FADE} aria-hidden>
            <div
              className={`marquee-track flex w-max ${r ? "marquee-track--reverse" : ""}`}
              style={{ animationDuration: "70s" }}
            >
              {[...row, ...row, ...row, ...row].map((src, i) => (
                <img key={i} src={src} alt="" width={480} height={600} decoding="async" className={CARD_CLASS} />
              ))}
            </div>
          </div>
        ))}

        {/* Sticky-feeling phone mockup, centered over the field */}
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          {/* Hover zoom lives on this wrapper: the phone itself is scaled by the scroll animation. */}
          <div className="group/phone pointer-events-auto transition-transform duration-700 ease-out [@media(hover:hover)]:hover:scale-[1.008] motion-reduce:transition-none motion-reduce:[@media(hover:hover)]:hover:scale-100">
          <div
            ref={phone}
            className="relative w-[190px] md:w-[270px] max-sm:h-[min(100cqh,560px)] max-sm:w-auto aspect-[9/19] rounded-[38px] border-[10px] border-[#111] bg-[#111] shadow-[0_50px_90px_-30px_rgba(0,7,39,0.5)] transition-shadow duration-700 [@media(hover:hover)]:group-hover/phone:shadow-[0_54px_94px_-30px_rgba(0,7,39,0.54)]"
          >
            <div className="absolute left-1/2 top-2 -translate-x-1/2 w-16 h-1.5 rounded-full bg-black/70 z-10" />
            <div className="absolute inset-0 rounded-[28px] overflow-hidden bg-[#3f4a32]">
              {reduceMotion ? (
                <img src={PHONE_STILL} alt="Carlo & Trixia wedding website on a phone" className="absolute inset-0 h-full w-full object-cover object-top" />
              ) : (
                <PhoneScreen />
              )}
            </div>

            {/* Featured tag — links to the case study. apple.com-style: a frosted-glass pill, plain
                sentence-case text (grey label, dark name) and a small chevron, no dot or capitals. */}
            <Link
              to="/portfolio/carlo-and-trixia"
              className="group absolute left-1/2 -bottom-5 z-20 -translate-x-1/2 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white/90 px-4 py-2.5 md:py-2 text-[12px] md:text-[12.5px] leading-none ring-1 ring-black/[0.06] backdrop-blur-xl backdrop-saturate-150 before:absolute before:-inset-2 before:content-[''] text-[var(--ink)] shadow-[0_8px_24px_-12px_rgba(0,7,39,0.25)]"
            >
              <span className="text-[var(--slate)]">Featured</span>
              <span className="transition-colors group-hover:text-[var(--acc-blue)]">Carlo &amp; Trixia</span>
              <i className="ri-arrow-right-s-line -ml-0.5 text-[14px] text-[var(--slate)] transition-[transform,color] group-hover:translate-x-0.5 group-hover:text-[var(--acc-blue)]" aria-hidden />
            </Link>
          </div>
          </div>
        </div>
      </div>

      {/* No second button under the phone: "Get a quote" is in the hero and the top bar already. */}

    </section>
  );
}
