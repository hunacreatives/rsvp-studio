import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Reveal } from "@/lib/Reveal";
import Carousel from "./Carousel";

gsap.registerPlugin(ScrollTrigger);

// Matches the shadow built into the wax seal image, at card size.
const SHADOW = "drop-shadow(9px 8px 9px rgba(0,0,0,0.35))";

const PLACES = [
  { label: "Website", img: "/services/monogram/ipad-ct.webp", shadow: SHADOW },
  { label: "Invitations", img: "/services/monogram/invitation-mc.webp", shadow: SHADOW, box: "top-[24%] px-8 pb-8" },
  { label: "Envelope", img: "/services/monogram/envelope-al.webp", shadow: SHADOW },
  {
    label: "Seal",
    img: "/services/monogram/seal-sf-blue.png",
    box: "top-[20%] pl-2 pr-24 pb-[88px]",
    behind: { img: "/services/monogram/seal-rk-ivory.webp", alt: "An embossed ivory seal", box: "right-[6.4%] top-[39%] w-[49%]" },
  },
  // Tall piece: taller box, nudged right so its arch rises beside the title.
  { label: "Menu", img: "/services/monogram/menu-olive.webp", shadow: SHADOW, box: "top-[13%] pl-16 pr-3 pb-4" },
  { label: "Napkin", img: "/services/monogram/napkin-airy.webp", shadow: SHADOW },
  // The label's crest sits beside the bottle, large enough to read.
  {
    label: "Wine Bottle",
    img: "/services/monogram/wine-mb.webp",
    shadow: SHADOW,
    box: "top-[13%] pl-28 pr-0 pb-4",
    behind: { img: "/services/monogram/crest-mb.webp", alt: "The crest on the label, up close", box: "left-[4%] top-[28%] w-[55%]" },
  },
];

export default function BelongEverywhere() {
  const root = useRef<HTMLElement | null>(null);

  // Each object sits a little deeper than its card and drifts as the row
  // scrolls by (the ImageBand parallax, scaled down for a card).
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-depth]").forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: 7 },
          {
            yPercent: -7,
            ease: "none",
            scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="overflow-hidden pt-3 pb-14 md:pt-5 md:pb-20" style={{ background: "var(--warm-white)" }}>
      <div className="container-x">
        <Reveal as="h2" className="h-section text-[var(--slate)]">
          Designed to belong <span className="text-[var(--ink)]">everywhere.</span>
        </Reveal>

        <div className="mt-10 md:mt-12">
          <Carousel ariaLabel="Where your monogram appears">
            {PLACES.map((p, i) => (
              <Reveal
                as="figure"
                key={p.label}
                delay={(i % 4) * 0.06}
                className="group relative snap-start shrink-0 w-[74%] sm:w-[44%] lg:w-[23.5%] aspect-[274/318] overflow-hidden rounded-[22px] bg-[#f4f4f6]"
              >
                <figcaption className="relative z-10 px-6 pt-6 text-[22px] font-bold tracking-[-0.01em] text-[var(--ink)]">
                  {p.label}
                </figcaption>
                {p.behind && (
                  <div data-depth="object" className={`absolute ${p.behind.box}`}>
                    <img
                      src={p.behind.img}
                      alt={p.behind.alt}
                      className="w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      style={{ filter: SHADOW }}
                    />
                  </div>
                )}
                <div className={`absolute inset-x-0 bottom-0 ${p.box ?? "top-[26%] px-8 pb-6"}`}>
                  <div data-depth="object" className="h-full w-full">
                    {/* Object + its light share one box; both use "contain", so
                        the hover shine lines up with the object exactly. */}
                    <div
                      className="relative h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      style={{ "--shine-mask": `url(${p.img})` } as CSSProperties}
                    >
                      <img
                        src={p.img}
                        alt={`Monogram on ${p.label.toLowerCase()}`}
                        className="h-full w-full object-contain"
                        style={p.shadow ? { filter: p.shadow } : undefined}
                      />
                      <span className="shine-pass shine-pass--hover shine-pass--contain" aria-hidden />
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </Carousel>
        </div>
      </div>
    </section>
  );
}
