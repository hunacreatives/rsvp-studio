import { useState, type CSSProperties } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { inquiryLink } from "@/pages/enquire/prefill";
import { CATEGORY_HASH, inquiryFor } from "./inquiry";
import AnnouncementBar from "@/pages/home/components/AnnouncementBar";
import Navbar from "@/pages/home/components/Navbar";
import FooterSection from "@/pages/home/components/FooterSection";
import { Reveal } from "@/lib/Reveal";
import FeatureIcon, { FeatureIconStyles } from "@/pages/home/components/FeatureIcon";
import DeviceFrame, { type Sound } from "./components/DeviceFrame";
import { WORKS } from "./works";

// apple.com's compact pill and its blue text link with a chevron.
const PILL =
  "btn btn-primary !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none";
const LINK =
  "text-link group inline-flex min-h-11 items-center gap-0.5 text-[14px]";

/**
 * A case study, laid out like an apple.com product page: the name and a line about it, then the
 * live site on a silver laptop with the iPhone in front of it (both scrollable), what was built,
 * and a closing tile to start one. Sections are tiles with a 12px gap, as on the home page.
 */
export default function PortfolioDetail() {
  const { slug } = useParams();
  const work = WORKS.find((w) => w.slug === slug);
  const navigate = useNavigate();
  // A site with music plays on one screen at a time: the one the visitor said yes to.
  const [playing, setPlaying] = useState<string | null>(null);
  const soundFor = (screen: string): Sound | undefined =>
    work?.music
      ? {
          live: playing === screen,
          onLive: () => setPlaying(screen),
          tint: work.music,
          quietSrc: work.music.quietUrl,
        }
      : undefined;

  // Only delivered sites have a case study page; anything else asks about it instead.
  if (!work) return <Navigate to="/portfolio" replace />;
  if (!work.liveUrl)
    return <Navigate to={inquiryLink(inquiryFor(work))} replace />;

  const ask = inquiryLink(inquiryFor(work));
  const more = `/portfolio#${CATEGORY_HASH[work.category]}`;
  const [service, occasion] = work.meta.split(/\s+(?:·|\/\/)\s+/);

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main
        className="mb-3 flex flex-col gap-3"
        style={
          {
            background: "var(--warm-white)",
            ["--tile-bg" as string]: "#f9f9f1",
          } as CSSProperties
        }
      >
        {/* The name and a line about it. No link out: these are real clients' live sites, and a
            visitor could RSVP on one; the devices below show it instead. */}
        <section className="pt-6 text-center md:pt-10">
          <div className="container-x">
            {/* Breadcrumb, as apple.com's: the way back, a chevron, then where you are. */}
            <nav aria-label="Breadcrumb" className="text-left">
              <ol className="flex min-h-11 flex-wrap items-center gap-x-1.5 text-[13px] leading-small tracking-small md:text-[14px]">
                <li>
                  <Link
                    to={more}
                    className="text-[var(--slate)] transition-colors [@media(hover:hover)]:hover:text-[var(--acc-blue)]"
                  >
                    Featured Work
                  </Link>
                </li>
                <li
                  aria-hidden
                  className="flex text-[15px] text-[var(--slate)] opacity-60"
                >
                  <i className="ri-arrow-right-s-line" />
                </li>
                <li aria-current="page" className="text-[var(--ink)]">
                  {work.title}
                </li>
              </ol>
            </nav>
            <Reveal>
              <p className="mt-4 text-[14px] leading-small tracking-small text-[var(--slate)] md:mt-6 md:text-[17px] md:leading-snug md:tracking-body">
                {occasion ? `${service} · ${occasion}` : service}
              </p>
              <h1
                className="mx-auto mt-2 max-w-3xl text-balance font-display font-semibold leading-display tracking-[-0.02em] text-[var(--ink)]"
                style={{ fontSize: "clamp(2.125rem, 4.5vw, 3.25rem)" }}
              >
                {work.title}
              </h1>
              <p className="mx-auto mt-3 max-w-lg text-balance md:max-w-[42rem] text-[14px] leading-small tracking-small text-[var(--slate)] md:mt-4 md:text-[15px] md:leading-body">
                {work.description}
              </p>
            </Reveal>
          </div>
        </section>

        {/* The stage: the site on a silver laptop with the iPhone standing in front of it, at its
            lower right (apple.com's pairing). Phones: the iPhone first, large enough to use, then the
            laptop as a picture of the desktop site. The ask comes after, once they've looked. */}
        <section
          className="overflow-hidden pb-10 pt-6 md:pb-16 md:pt-12"
          aria-label={`${work.title} on a laptop and a phone`}
        >
          <div className="container-x">
            <div
              className="relative mx-auto hidden md:block"
              style={{ width: "min(100%, 1040px)" }}
            >
              <DeviceFrame
                type="laptop"
                src={work.liveUrl}
                title={`${work.title} on a laptop`}
                width="84%"
                style={{ marginLeft: "4%" }}
                sound={soundFor("laptop")}
              />
              <DeviceFrame
                type="phone"
                src={work.liveUrl}
                title={`${work.title} on a phone`}
                width="19%"
                sound={soundFor("phone")}
                className="absolute bottom-[1.6%] right-0 z-10"
              />
            </div>
            <div className="flex flex-col items-center gap-12 md:hidden">
              <DeviceFrame
                type="phone"
                src={work.liveUrl}
                title={`${work.title} on a phone`}
                width="min(300px, 76vw)"
                sound={soundFor("phone-sm")}
              />
              <DeviceFrame
                type="laptop"
                src={work.liveUrl}
                title={`${work.title} on a laptop`}
                width="86%"
                sound={soundFor("laptop-sm")}
              />
            </div>
            {/* How to use the screens: the sites open on a cover (a seal, an envelope) that takes a click
                before there's anything to scroll. Centred under the laptop. */}
            <div
              className="mx-auto mt-6 md:mt-8"
              style={{ width: "min(100%, 1040px)" }}
            >
              <p className="flex items-center justify-center gap-2.5 text-balance text-center text-[13px] leading-small tracking-small text-[var(--slate)] md:ml-[4%] md:w-[84%]">
                <span className="tap-dot text-[var(--acc-blue)]" aria-hidden />
                <span className="[@media(hover:none)]:hidden">
                  Click a screen to open the site, then scroll to look around.
                </span>
                <span className="hidden [@media(hover:none)]:inline">
                  Tap the phone, open the site, then scroll to look around.
                </span>
              </p>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 md:mt-10">
              <button className={PILL} onClick={() => navigate(ask)}>
                Ask about something like this
              </button>
              <Link to={more} className={LINK}>
                See more like this
                <i
                  className="ri-arrow-right-s-line text-[17px] transition-transform [@media(hover:hover)]:group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </div>
          </div>
        </section>

        {/* What was built: the project's own highlights as apple.com's service row: a large line icon,
            a short title and a line of text, centred in columns, nothing else. */}
        {work.highlights?.length ? (
          <section
            className="py-10 md:py-14"
            style={{ background: "var(--tile-bg)" }}
          >
            <div className="container-x">
              <Reveal>
                <h2 className="text-center font-display text-[26px] font-semibold leading-headline tracking-[-0.02em] text-[var(--ink)] md:text-[32px]">
                  What we built
                </h2>
              </Reveal>
              <FeatureIconStyles />
              <ul
                className={`mx-auto mt-8 grid gap-x-8 gap-y-10 text-center md:mt-10 ${
                  work.highlights.length === 2
                    ? "max-w-2xl sm:grid-cols-2"
                    : "max-w-5xl sm:grid-cols-3"
                }`}
              >
                {work.highlights.map((h, i) => (
                  <Reveal as="li" key={h.title} delay={i * 0.06}>
                    <FeatureIcon name={h.icon} delay={i * 0.35} className="mx-auto block text-[48px] md:text-[54px]" />
                    <h3 className="mt-4 font-display text-[17px] font-semibold leading-snug text-[var(--ink)] md:mt-5 md:text-[19px]">
                      {h.title}
                    </h3>
                    <p className="mx-auto mt-1 max-w-[15rem] text-pretty text-[13px] leading-small tracking-small text-[var(--ink)] md:text-[14px]">
                      {h.text}
                    </p>
                  </Reveal>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        {/* The closing tile: start one. */}
        <section
          className="py-10 text-center md:py-14"
          style={{ background: "var(--tile-bg)" }}
        >
          <div className="container-x">
            <Reveal>
              <h2 className="h-section mx-auto max-w-2xl text-balance font-display font-semibold tracking-[-0.02em] text-[var(--ink)]">
                Planning something like this?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-balance text-[var(--slate)] text-[15px] leading-body md:text-[18px] md:tracking-body">
                Tell us about your celebration and we&rsquo;ll send you a quote.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                <button className={PILL} onClick={() => navigate(ask)}>
                  Get a quote
                </button>
                <Link to="/portfolio" className={LINK}>
                  See all our work
                  <i
                    className="ri-arrow-right-s-line text-[17px] transition-transform [@media(hover:hover)]:group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <FooterSection />
    </>
  );
}
