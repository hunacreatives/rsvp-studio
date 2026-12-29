import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { goTo } from "@/lib/goTo";

gsap.registerPlugin(ScrollTrigger);

type Props = {
  eyebrow?: string;
  title: ReactNode;
  subtitle: ReactNode;
  /** Optional: a page hero can be just the words. */
  ctaLabel?: string;
  ctaTo?: string;
  /** h1 when the band is the page's hero (e.g. Services); h2 otherwise. */
  as?: "h1" | "h2";
  /** A second button beside the first, same weight (e.g. one per audience). */
  secondCta?: { label: string; to: string };
  /** background photo */
  image?: string;
  /** gradient stack, where there's no photo yet */
  bg?: string;
  /** extra softening for the photo, in px */
  blur?: number;
  /** A pale photo: a lighter shade behind the text and a touch more brightness. */
  light?: boolean;
  /** Several photos that crossfade in turn, each with its own shade behind the text
   *  (0–1, stronger for pale photos so the white words stay readable) and, optionally, its own
   *  shade colour as "r,g,b" (navy by default; a warm tone suits a white photo). Replaces image. */
  slides?: { src: string; shade?: number; tint?: string }[];
  /** A page's hero (Services): shorter than the homepage's bands, so the page's own content
   *  starts sooner. */
  short?: boolean;
};

export default function ImageBand({
  eyebrow,
  title,
  subtitle,
  ctaLabel,
  ctaTo,
  secondCta,
  image,
  bg,
  blur,
  light,
  slides,
  short,
  as: Heading = "h2",
}: Props) {
  const navigate = useNavigate();
  const root = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const photos = slides ?? (image ? [{ src: image }] : []);
  const [shown, setShown] = useState(0);

  const [onScreen, setOnScreen] = useState(false);
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // The slideshow only runs while the band is on screen. The pill in the indicator fills over
  // 6s and its animationend moves to the next photo, so the bar and the photos never drift apart.
  useEffect(() => {
    const el = root.current;
    if (!el || photos.length < 2) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [photos.length]);

  const shadeFor = (shade?: number, tint = "0,7,39") =>
    shade != null
      ? `radial-gradient(ellipse 55% 60% at 50% 50%, rgba(${tint},${shade}), rgba(${tint},0) 100%)`
      : light
        ? "radial-gradient(ellipse 50% 55% at 50% 50%, rgba(0,7,39,0.24), rgba(0,7,39,0) 100%)"
        : "radial-gradient(ellipse 55% 60% at 50% 50%, rgba(0,7,39,0.38), rgba(0,7,39,0.06) 100%)";
  const fade = "opacity 1.6s ease-in-out";

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        layer.current,
        { yPercent: -12 },
        {
          yPercent: 12,
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top bottom",
            end: "bottom top",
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
      className={`relative overflow-hidden isolate flex items-center justify-center text-center ${short ? "min-h-[280px] md:min-h-[400px] py-14 md:py-20" : "min-h-[380px] md:min-h-[600px] py-20 md:py-28"}`}
    >
      <div
        ref={layer}
        className="absolute inset-0 -z-10 scale-110"
        style={{
          background: photos.length ? undefined : bg,
          // the layer is scaled 110% inside overflow-hidden, so blurred edges never show
          filter: [blur ? `blur(${blur}px)` : "", light ? "brightness(1.08)" : ""].join(" ").trim() || undefined,
        }}
      >
        {photos.map((p, i) => (
          <div
            key={p.src}
            className="absolute inset-0"
            style={{ background: `url(${p.src}) center / cover no-repeat`, opacity: i === shown ? 1 : 0, transition: fade }}
          />
        ))}
      </div>
      {/* Photos get shade only behind the text, so the edges keep their colour. */}
      {photos.length ? (
        photos.map((p, i) => (
          <div
            key={p.src}
            className="absolute inset-0 -z-10"
            style={{ background: shadeFor(p.shade, p.tint), opacity: i === shown ? 1 : 0, transition: fade }}
          />
        ))
      ) : (
        <div className="absolute inset-0 -z-10" style={{ background: "rgba(0,7,39,0.42)" }} />
      )}

      <div className="container-x">
        {eyebrow && (
          <p className="eyebrow !text-white/70 mb-4">{eyebrow}</p>
        )}
        <Heading className="h-section text-white mx-auto max-w-3xl [text-shadow:0_2px_24px_rgba(0,7,39,0.35)]">{title}</Heading>
        <p className="mt-4 text-white/90 [text-shadow:0_1px_12px_rgba(0,7,39,0.4)] text-base md:text-lg mx-auto max-w-xl text-balance">{subtitle}</p>
        {ctaLabel && ctaTo ? (
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {[{ label: ctaLabel, to: ctaTo }, ...(secondCta ? [secondCta] : [])].map((c) => (
            <button
              key={c.to}
              className="btn btn-white max-w-full text-balance !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none"
              onClick={() => goTo(navigate, c.to)}
            >
              {c.label}
            </button>
          ))}
        </div>
        ) : null}
      </div>

      {/* apple.com-style slideshow indicator, bottom right: the current photo is a pill that fills
          over its 6s, the others are dots. No backing: a soft shadow keeps them visible on the white veil. */}
      {photos.length > 1 && (
        <div className="absolute bottom-5 right-5 flex items-center gap-1.5 md:bottom-7 md:right-8">
          {photos.map((p, i) => (
            <button
              key={p.src}
              type="button"
              aria-label={`Show photo ${i + 1} of ${photos.length}`}
              aria-current={i === shown}
              onClick={() => setShown(i)}
              className={`relative h-2 overflow-hidden rounded-full shadow-[0_0_6px_rgba(0,7,39,0.35)] transition-[width,background-color] duration-500 ease-out before:absolute before:-inset-x-1 before:-inset-y-2.5 before:content-[''] ${
                i === shown ? "w-11 bg-[rgba(0,7,39,0.2)]" : "w-2 bg-white/75 hover:bg-white"
              }`}
            >
              {i === shown && (
                <span
                  key={shown}
                  className="absolute inset-y-0 left-0 rounded-full bg-white"
                  style={
                    still
                      ? { width: "100%" }
                      : {
                          animation: "band-fill 6s linear forwards",
                          animationPlayState: onScreen ? "running" : "paused",
                        }
                  }
                  onAnimationEnd={() => setShown((n) => (n + 1) % photos.length)}
                />
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
