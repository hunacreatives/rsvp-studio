import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import SuiteUnboxing from "./stationery/components/SuiteUnboxing";
import AnnouncementBar from "@/pages/home/components/AnnouncementBar";
import Navbar from "@/pages/home/components/Navbar";
import FooterSection from "@/pages/home/components/FooterSection";
import ImageBand from "@/pages/home/components/ImageBand";
import EnvelopeArt from "@/pages/home/components/EnvelopeArt";
import { Reveal } from "@/lib/Reveal";
import { goTo } from "@/lib/goTo";


// /services — laid out from the "Services" frame in Figma (RSVP STUDIO For Dev, 2154:798):
// the homepage's photo band as the hero, Milestone beside its device mockup, Monogram and Save the Date
// as two cards, Stationery with the Essential suite unboxing, RSVP beside the dashboard on an
// iPad, and the homepage's planner band. Type and buttons are the site's own.

const WRAP = "mx-auto w-full max-w-[1012px]";

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  return reduce;
}

/** A short silent loop (the design's GIFs, as video). Still on its first frame with reduced motion. */
function LoopVideo({ src, poster, label, className = "" }: { src: string; poster: string; label: string; className?: string }) {
  const reduce = useReducedMotion();
  return reduce ? (
    <img src={poster} alt={label} className={className} />
  ) : (
    <video src={src} poster={poster} autoPlay muted loop playsInline aria-label={label} className={className} />
  );
}

// The phone in the Milestone mockup: three screens of carloandtrixia.com (the names over the
// sea, Welcome, Our Story), cut from the homepage phone's full-page capture, so without the site's
// music player; fading one into the next.
const PHONE_SCREENS = [1, 2, 3].map((n) => `/services/page/milestone-phone-${n}.webp`);

// Brushed aluminium, as the case studies' devices (portfolio/components/DeviceFrame.tsx).
const SILVER = "linear-gradient(135deg, #f3f4f6 0%, #c9ccd1 26%, #eef0f2 52%, #b6b9bf 78%, #e4e6e9 100%)";

/** Carlo & Trixia's real site on the latest 11-inch iPad Pro (M5) in portrait (a silent recording
 *  of the whole site scrolled top to bottom at the iPad Pro's own 834×1210 size, without its music
 *  player) and an iPhone in front of it at its
 *  lower right (its screens fading). Drawn in code, sized in container units (cqw, 1% of the
 *  picture's width), so the proportions hold at every size: the iPad Pro's 177.5 × 249.7 mm body,
 *  its even bezels (4.8% of its width), corners curving concentrically, the camera on the long edge,
 *  and the silver of both. */
function MilestoneDevices() {
  const reduce = useReducedMotion();
  const [screen, setScreen] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setScreen((i) => (i + 1) % PHONE_SCREENS.length), 3400);
    return () => window.clearInterval(id);
  }, [reduce]);
  return (
    <div
      className="relative w-full max-w-[330px] md:max-w-[400px]"
      style={{ containerType: "inline-size" }}
      role="img"
      aria-label="Carlo & Trixia's wedding website on an iPad Pro and an iPhone"
    >
      {/* iPad Pro: silver rim, black bezel, the 834×1210 screen (the camera sits in the right bezel). In
          the flow, so the picture is exactly its height and the iPhone's foot lines up with it. */}
      <div
        className="relative w-[76cqw] rounded-[6.6cqw] p-[0.6cqw] shadow-[0_0_0_0.1cqw_rgba(0,0,0,0.12),0_6cqw_12cqw_-6cqw_rgba(0,7,39,0.45)]"
        style={{ background: SILVER }}
      >
        <div className="relative rounded-[6cqw] bg-[#0a0a0b] p-[3.04cqw]">
          <span aria-hidden className="absolute right-[1.15cqw] top-1/2 h-[0.72cqw] w-[0.72cqw] -translate-y-1/2 rounded-full bg-[#1d2330] ring-[0.12cqw] ring-[#2b3140]" />
          <div className="overflow-hidden rounded-[3cqw] bg-[#1f2a24]" style={{ transform: "translateZ(0)" }}>
            <LoopVideo src="/services/page/milestone-ipad-pro.mp4" poster="/services/page/milestone-ipad-pro-poster.webp" label="" className="block aspect-[834/1210] w-full object-cover" />
          </div>
        </div>
      </div>
      {/* iPhone: silver band, black bezel, Dynamic Island; standing on the same line as the iPad */}
      <div
        className="absolute bottom-0 right-[4cqw] w-[32cqw] rounded-[5.5cqw] p-[0.63cqw] shadow-[0_0_0_0.1cqw_rgba(0,0,0,0.12),0_4cqw_8cqw_-3cqw_rgba(0,7,39,0.5)]"
        style={{ background: SILVER }}
      >
        <div className="rounded-[4.85cqw] bg-[#0a0a0b] p-[0.86cqw]">
          <div className="relative aspect-[402/874] overflow-hidden rounded-[4cqw] bg-[#3f4a32]" style={{ transform: "translateZ(0)" }}>
            {PHONE_SCREENS.map((src, i) => (
              <img
                key={src}
                src={src}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-1000 ease-out"
                style={{ opacity: i === screen ? 1 : 0 }}
              />
            ))}
            <span aria-hidden className="absolute left-1/2 top-[0.8cqw] z-10 h-[2.7cqw] w-[9.15cqw] -translate-x-1/2 rounded-full bg-[#0a0a0b]" />
          </div>
        </div>
      </div>
    </div>
  );
}

// Four of the builder's real designs (their gallery stills), each with the link its site would have.
const BUILD_DESIGNS = [
  { src: "/event-templates/cards/rotunda.webp", name: "Andrea & Miguel", slug: "andrea-and-miguel", alt: "Andrea & Miguel, a watercolor wedding design" },
  { src: "/event-templates/cards/freedive.webp", name: "Kai", slug: "kai-turns-30", alt: "Kai is turning thirty, an ocean design" },
  { src: "/event-templates/cards/poolside.webp", name: "Bianca", slug: "bianca-turns-30", alt: "Bianca is turning thirty, a poolside design" },
  { src: "/event-templates/cards/safari.webp", name: "Maya", slug: "maya-turns-1", alt: "Maya is turning one, a safari design" },
];

/** The builder at work: a browser window showing one design at its own link, and the designs to
 *  choose from under it. It steps through them on its own (not with reduced motion); a tap on a
 *  design shows that one, and the steps carry on from there. */
function BuildDesigns() {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);
  const [tick, setTick] = useState(0); // restarts the timer after a tap
  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setShown((i) => (i + 1) % BUILD_DESIGNS.length), 3200);
    return () => window.clearInterval(id);
  }, [reduce, tick]);
  const d = BUILD_DESIGNS[shown];
  return (
    <div className="mx-auto w-full max-w-[360px] md:max-w-[440px]">
      <div className="overflow-hidden rounded-[14px] bg-white shadow-[0_0_0_1px_rgba(0,7,39,0.06),0_30px_60px_-30px_rgba(0,7,39,0.4)] md:rounded-[18px]">
        {/* the window's bar: its three dots and the site's link */}
        <div className="relative flex h-8 items-center border-b border-black/[0.05] bg-[#f6f6f1] px-3 md:h-9">
          <span aria-hidden className="flex gap-1.5">
            {[0, 1, 2].map((n) => (
              <span key={n} className="h-2 w-2 rounded-full bg-[#d9d9d2]" />
            ))}
          </span>
          <span className="absolute left-1/2 top-1/2 flex max-w-[64%] -translate-x-1/2 -translate-y-1/2 items-center gap-1 truncate rounded-full bg-white px-2.5 py-[3px] text-[10.5px] leading-none tracking-caption text-[var(--slate)] ring-1 ring-black/[0.05] md:text-[11.5px]">
            <i className="ri-lock-fill text-[9px] opacity-60" aria-hidden />
            <span className="truncate">thersvpstudio.com/invite/{d.slug}</span>
          </span>
        </div>
        <div className="relative aspect-[4/3] bg-[#f3f2ec]">
          {BUILD_DESIGNS.map((x, i) => (
            <img
              key={x.src}
              src={x.src}
              alt={i === shown ? x.alt : ""}
              aria-hidden={i !== shown}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
              style={{ opacity: i === shown ? 1 : 0 }}
            />
          ))}
        </div>
      </div>
      {/* the designs to choose from, resting on the window's lower edge */}
      <div className="relative z-10 mx-auto -mt-6 flex w-fit gap-1.5 rounded-[16px] bg-white p-1.5 shadow-[0_0_0_1px_rgba(0,7,39,0.06),0_14px_30px_-16px_rgba(0,7,39,0.35)] md:-mt-7 md:gap-2 md:rounded-[18px] md:p-2">
        {BUILD_DESIGNS.map((x, i) => (
          <button
            key={x.src}
            type="button"
            onClick={() => {
              setShown(i);
              setTick((t) => t + 1);
            }}
            aria-label={`Show the ${x.name} design`}
            aria-pressed={i === shown}
            className={`block h-9 w-12 overflow-hidden rounded-[9px] ring-2 ring-offset-1 transition-[box-shadow,opacity] duration-300 md:h-11 md:w-[58px] md:rounded-[10px] ${
              i === shown ? "ring-[var(--acc-blue)]" : "opacity-80 ring-transparent [@media(hover:hover)]:hover:opacity-100"
            }`}
          >
            <img src={x.src} alt="" loading="lazy" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}

/** A tile's words, Mesa-style: serif title, a soft line, and a quiet arrow link. */
function TileWords({ title, line, link }: { title: string; line: string; link: { label: string; to: string } }) {
  return <ServiceText title={title} line={line} cta={link} size="md" />;
}

function Cta({ label, to }: { label: string; to: string }) {
  const navigate = useNavigate();
  return (
    <button
      className="btn btn-primary whitespace-nowrap !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none"
      onClick={() => goTo(navigate, to)}
    >
      {label}
    </button>
  );
}

/** Title, line and button, centred — the same block in every service. */
function ServiceText({ title, line, cta, as: H = "h2", size = "lg" }: { title: string; line: React.ReactNode; cta?: { label: string; to: string }; as?: "h2" | "h3"; size?: "lg" | "md" }) {
  return (
    <div className="flex flex-col items-center text-center">
      <H className={`font-display font-semibold leading-[1.1] tracking-[-0.02em] text-[var(--ink)] text-balance ${size === "lg" ? "text-[2rem] md:text-[2.5rem]" : "text-[1.7rem] md:text-[1.9rem]"}`}>{title}</H>
      <p className={`mt-2 text-[var(--slate)] text-balance ${size === "lg" ? "max-w-[26ch] text-[15px] leading-body md:text-[18px] md:tracking-body" : "max-w-[32ch] text-[15px] leading-body md:text-[18px] md:tracking-body"}`}>{line}</p>
      {cta ? (
        <div className="mt-5">
          <Cta {...cta} />
        </div>
      ) : null}
    </div>
  );
}

export default function Services() {
  return (
    <>
      <AnnouncementBar />
      <Navbar />
      {/* The homepage's tiles: below the hero, each service is its own full-width tile (#f9f9f1)
          with a 12px warm-white gap between tiles, and the planner photo band last. */}
      <main className="mb-3 flex flex-col gap-3" style={{ background: "var(--warm-white)", ["--tile-bg" as string]: "#f9f9f1" }}>
        {/* Hero: just the words on warm white, like the homepage's (the balloon photo is gone). */}
        <section className="container-x pt-6 pb-6 text-center md:pt-10 md:pb-10">
          <Reveal
            as="h1"
            className="mx-auto max-w-3xl font-display font-semibold leading-[1.1] tracking-[-0.02em] text-[var(--ink)] text-balance"
            style={{ fontSize: "clamp(2.125rem, 4.5vw, 3.25rem)" }}
          >
            Designed for celebrations{" "}
            <br className="hidden sm:inline" />
            worth remembering.
          </Reveal>
          <Reveal as="p" className="mx-auto mt-4 max-w-xl text-[var(--slate)] text-balance text-[15px] leading-body md:text-[18px] md:tracking-body">
            Event websites, save the dates, stationery and RSVPs, made with you from the first look to the last&nbsp;detail.
          </Reveal>
        </section>

        {/* Milestone Events Website */}
        <section id="milestone" className="py-10 md:py-14" style={{ background: "var(--tile-bg)" }}>
          <div className="container-x">
          <div className={`${WRAP} grid items-center gap-8 md:grid-cols-2 md:gap-0`}>
            <Reveal>
              <ServiceText title="Milestone Events Website" line="More than an invitation." cta={{ label: "Explore our packages", to: "/services/milestone" }} />
            </Reveal>
            <Reveal delay={0.08} className="flex justify-center md:justify-end">
              <MilestoneDevices />
            </Reveal>
          </div>
          </div>
        </section>

        {/* Build Your Own Website: the free builder, beside three of its real designs. Phones: the
            picture above the words, as Stationery's. */}
        <section id="build" className="py-10 md:py-14" style={{ background: "var(--tile-bg)" }}>
          <div className="container-x">
            <div className={`${WRAP} grid items-center gap-8 md:grid-cols-2 md:gap-0`}>
              <Reveal>
                <BuildDesigns />
              </Reveal>
              <Reveal delay={0.08} className="flex flex-col items-center">
                <span className="mb-3 rounded-full bg-[#dcf5e4] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#2f7d52]">Free</span>
                <ServiceText title="Build Your Own Website" line={<><span className="whitespace-nowrap">Pick a design, make it yours,</span> <br />share the link.</>} cta={{ label: "Start your free website", to: "/build" }} />
              </Reveal>
            </div>
          </div>
        </section>

        {/* RSVP Management */}
        <section id="rsvp" className="overflow-hidden py-10 md:py-14" style={{ background: "var(--tile-bg)" }}>
          <div className="container-x">
            <div className={`${WRAP} grid items-center gap-8 md:grid-cols-2 md:gap-0`}>
              <Reveal>
                <ServiceText title="RSVP Management" line="Seamlessly integrated into your event website." cta={{ label: "Learn more", to: "/services/rsvp" }} />
              </Reveal>
              <Reveal delay={0.08}>
                {/* The screen is a 2x capture of the real Guests tab (account portal, ?demo), on the latest
                    13-inch iPad Pro (M5) in landscape: its 1376×1032 screen is 4:3, as the capture; the
                    281.6 × 215.5 mm body leaves even bezels of 3% of its width; the camera sits in the
                    top edge; silver, as the Milestone devices. Sized in cqw (1% of its width). */}
                <div className="mx-auto w-full max-w-[400px] md:max-w-[460px]" style={{ containerType: "inline-size" }}>
                  <div
                    className="rounded-[4.6cqw] p-[0.45cqw] shadow-[0_0_0_0.1cqw_rgba(0,0,0,0.12),0_6cqw_12cqw_-6cqw_rgba(0,7,39,0.45)]"
                    style={{ background: SILVER }}
                  >
                    <div className="relative rounded-[4.15cqw] bg-[#0a0a0b] p-[2.53cqw]">
                      <span aria-hidden className="absolute left-1/2 top-[0.95cqw] h-[0.6cqw] w-[0.6cqw] -translate-x-1/2 rounded-full bg-[#1d2330] ring-[0.1cqw] ring-[#2b3140]" />
                      <img
                        src="/services/page/rsvp-dashboard.webp"
                        alt="The RSVP dashboard: every reply with who's coming, party size, dietary needs and messages"
                        loading="lazy"
                        className="block aspect-[4/3] w-full rounded-[1.6cqw] bg-white"
                      />
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Monogram + Save the Date: apple.com's two-up row. Two half-width tiles edge to edge, with the
            same 12px warm-white gap between them as between every tile on the page (stacked on
            phones), each with its soft gradient, the same centred words and blue button as the other
            services, and the picture rising from the bottom edge (running off it, so the tile stays short). */}
        <section className="grid gap-3 md:grid-cols-2" aria-label="Monogram Design and Digital Save the Date">
            <Reveal id="monogram" className="flex min-h-[400px] flex-col overflow-hidden px-6 pt-10 md:min-h-[440px] md:pt-14" style={{ background: "linear-gradient(160deg, #f3e9ff 0%, #ffe3ee 100%)" }}>
              <TileWords title="Monogram Design" line="A signature that belongs only to you." link={{ label: "Create your monogram", to: "/services/monogram" }} />
              {/* The seals drift a little, and a band of light sweeps across them now and then
                  (the shine is masked to the seals' own shapes, so the tile behind stays clean). */}
              <div className="mt-auto -mb-[44px] flex justify-center pt-2 md:-mb-[55px] md:pt-2">
                <div className="svc-mono aspect-[383/454] w-[264px] md:w-[330px]" style={{ "--shine-mask": "url(/services/page/monogram.webp)" } as React.CSSProperties}>
                  <img src="/services/page/monogram.webp" alt="Monograms and crests designed by the studio" loading="lazy" className="block h-full w-full" />
                  <span className="svc-mono-shine" aria-hidden />
                </div>
              </div>
            </Reveal>
            <Reveal id="save-the-date" delay={0.06} className="flex min-h-[400px] flex-col overflow-hidden px-6 pt-10 md:min-h-[440px] md:pt-14" style={{ background: "linear-gradient(160deg, #fff6d6 0%, #ffe39a 100%)" }}>
              <TileWords title="Digital Save the Date" line="The first glimpse of what’s to come." link={{ label: "Start your save the date", to: "/services/save-the-date" }} />
              {/* The homepage's "Interactive" envelope: the seal lifts and the invite rises out. */}
              <div className="mt-auto -mb-[30px] flex justify-center pt-6 md:-mb-[40px]">
                <EnvelopeArt className="block aspect-[8/7] w-[280px] rounded-t-[18px] shadow-[0_30px_60px_-30px_rgba(140,100,0,0.45)] md:w-[340px]" />
              </div>
            </Reveal>
        </section>

        {/* Stationery Design: the Essential suite unboxing from its envelope (the same as on
            /services/stationery). Phones: the picture above the words, big enough to read. */}
        <section id="stationery" className="py-10 md:py-14" style={{ background: "var(--tile-bg)" }}>
          <div className="container-x">
          <div className={`${WRAP} grid items-center gap-6 md:grid-cols-2 md:gap-0`}>
            <Reveal className="mx-auto w-full max-w-[340px] md:max-w-[440px]">
              <SuiteUnboxing suite="signature" />
            </Reveal>
            <Reveal delay={0.08}>
              <ServiceText title="Stationery Design" line="Print-ready pieces that match your suite." cta={{ label: "Explore the suites", to: "/services/stationery" }} />
            </Reveal>
          </div>
          </div>
        </section>

        {/* Planner band: the homepage's, its photo a little lighter here (a softer shade behind the words) */}
        <ImageBand
          title={
            <>
              Work with couples?{" "}
              <br className="hidden sm:inline" />
              Work with us.
            </>
          }
          subtitle={
            <>
              {/* Each sentence on its own line(s), each balanced. */}
              <span className="block text-balance">Coordinators run their clients’ events here&nbsp;free.</span>
              <span className="block text-balance">Creators earn up to 20% from the couples they&nbsp;send.</span>
            </>
          }
          ctaLabel="Coordinators"
          ctaTo="/partners"
          secondCta={{ label: "Creators", to: "/partners?type=creator" }}
          image="/home/band-flatlay.webp"
          light
        />
      </main>
      <FooterSection />
    </>
  );
}
