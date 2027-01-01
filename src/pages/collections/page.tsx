import { useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AnnouncementBar from "@/pages/home/components/AnnouncementBar";
import Navbar from "@/pages/home/components/Navbar";
import FooterSection from "@/pages/home/components/FooterSection";
import FeatureIcon, { FeatureIconStyles, type FeatureIconName } from "@/pages/home/components/FeatureIcon";
import { Reveal } from "@/lib/Reveal";
import { lenisRef } from "@/lib/lenis";
import { inquiryLink } from "@/pages/enquire/prefill";
import Toolbar, { type Sort } from "@/pages/portfolio/components/Toolbar";

gsap.registerPlugin(ScrollTrigger);

type EventType = "Wedding" | "Baby Shower" | "Birthday" | "Engagement";

const FILTERS: ("All" | EventType)[] = [
  "All",
  // life order, as in the Services menu's Collections column
  "Engagement",
  "Wedding",
  "Baby Shower",
  "Birthday",
];

type Collection = {
  name: string;
  tagline: string;
  events: EventType[];
  /** When it went up on the site (ISO date): the page shows the newest first. */
  added: string;
  img: string;
  /** The group it belongs to, so a search for the group finds it. */
  group?: string;
  /** Where it can be seen live (CollectionDemoPage), for a design that's on the site. */
  live?: string;
};

const COLLECTIONS: Collection[] = [
  // the little-prince design (templates/little-prince), a first birthday the studio sets up for each client
  { name: "Little Prince", tagline: "A watercolour storybook for a birthday up among the stars, at any age.", events: ["Birthday"], added: "2026-12-14", img: "/collections/little-prince.webp?v=2", live: "/collections/little-prince" },
  // the circus design (templates/circus), a first birthday the studio sets up for each client
  { name: "Circus", tagline: "Tear the ticket and step inside a storybook circus, for birthdays of any age.", events: ["Birthday"], added: "2026-12-18", img: "/collections/circus.webp?v=2", live: "/collections/circus" },
  // the under-the-sea design (templates/under-the-sea), a first birthday the studio sets up for each client
  { name: "Under the Sea", tagline: "Swim up from the sea bed to a birthday above the waves, at any age.", events: ["Birthday"], added: "2026-12-29", img: "/collections/under-the-sea.webp?v=14", live: "/collections/under-the-sea" },
  // the into-the-wild design (templates/into-the-wild), a jungle safari birthday the studio sets up for each client
  { name: "Jungle Safari", tagline: "A walk through the jungle and out on safari, for birthdays of all ages.", events: ["Birthday"], added: "2026-12-31", img: "/collections/into-the-wild.webp?v=10", live: "/collections/jungle-safari" },
];

// The Watercolor Collection: wedding invitations painted on cut paper, built scene by scene as guests scroll.
// Each one is live at /collections/<slug> (vercel.json rewrites it to the static page in /public/watercolor/<slug>/).
const WATERCOLOR: { name: string; slug: string; tagline: string; events: EventType[]; added: string }[] = [
  { name: "Opening Night", slug: "opening-night", events: ["Wedding"], added: "2026-11-18", tagline: "The curtain rises on your names, then your day plays out in a paper theatre." },
  { name: "Special Delivery", slug: "special-delivery", events: ["Wedding"], added: "2026-11-18", tagline: "Break the wax seal, and your wedding day unfolds like a letter, scene by scene." },
  { name: "By the Sea", slug: "by-the-sea", events: ["Wedding"], added: "2026-11-18", tagline: "Set sail across paper waves to your wedding day, with replies sent in a bottle." },
];

// Only the event types that have a design.
const OPTIONS = FILTERS.filter((f) => f === "All" || [...WATERCOLOR, ...COLLECTIONS].some((c) => c.events.includes(f)));

type Filter = (typeof FILTERS)[number];

const FACTS: { icon: FeatureIconName; text: string; strong?: string }[] = [
  { icon: "sparkle", text: "From", strong: "₱3,000" },
  { icon: "clock", text: "Ready in", strong: "5–7 business days" },
  { icon: "wand", text: "We set it up with your details and photos" },
];

// Every design as a card for the grid under the toolbar: the watercolor three as well, though they also have
// their own place above it, so "All" really is all of them.
const DESIGNS: Collection[] = [
  ...COLLECTIONS,
  ...WATERCOLOR.map(({ slug, ...w }) => ({ ...w, group: "Watercolor Collection", img: `/collections/watercolor/${slug}.webp`, live: `/collections/${slug}` })),
];

/** The tab, then the search (every word must appear in the name, description, occasion or group), then the order. */
function pick(list: Collection[], filter: Filter, query: string, sort: Sort): Collection[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = list.filter(
    (c) =>
      (filter === "All" || c.events.includes(filter)) &&
      words.every((q) => [c.name, c.tagline, c.group ?? "", ...c.events].join(" ").toLowerCase().includes(q)),
  );
  const byName = (a: Collection, b: Collection) => a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true });
  return found.sort((a, b) =>
    sort === "az" ? byName(a, b) : sort === "za" ? byName(b, a) : sort === "newest" ? b.added.localeCompare(a.added) : a.added.localeCompare(b.added),
  );
}

/** Under each design: the pill asks us to make it, the quiet link opens it live. They stack when the card is narrow. */
function CardActions({ name, live, onMake }: { name: string; live: string; onMake: () => void }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3.5">
      <button
        type="button"
        onClick={onMake}
        aria-label={`Have us make this: ${name}`}
        className="btn btn-primary !px-3.5 !py-[6px] !text-[12.5px] !font-normal !normal-case !tracking-normal !shadow-none whitespace-nowrap"
      >
        Have us make this
      </button>
      <a
        href={live}
        target="_blank"
        rel="noopener"
        aria-label={`See it live: ${name}`}
        className="text-link inline-flex min-h-11 items-center gap-0.5 whitespace-nowrap text-[12.5px]"
      >
        See it live
        <i className="ri-arrow-right-s-line text-[14px]" aria-hidden />
      </a>
    </div>
  );
}

function WatercolorCollection() {
  const navigate = useNavigate();
  return (
    <section id="watercolor" className="scroll-mt-24 pb-6 pt-12 md:pb-10 md:pt-16" style={{ background: "var(--warm-white)" }} aria-labelledby="watercolor-title">
      <div className="container-x">
        <Reveal className="mx-auto max-w-[760px] text-center">
          <p className="flex items-center justify-center gap-2 text-[14px] leading-small tracking-small text-[var(--slate)]">
            <span className="rounded-full bg-[#fff1cc] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8a6a10]">New</span>
            For weddings
          </p>
          <h2 id="watercolor-title" className="h-section mt-3 whitespace-nowrap text-[min(1.5rem,6.2vw)] sm:text-[1.75rem] lg:text-[2.25rem] text-[var(--ink)]">The Watercolor Collection</h2>
          <p className="mx-auto mt-2 max-w-[560px] text-balance text-[14px] leading-body text-[var(--slate)] sm:text-[15px]">
            Hand-painted paper scenes that come together as your guests scroll.
          </p>
        </Reveal>

        {/* Phones: swipe through the three. Wider screens: side by side. */}
        <div className="-mx-6 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] sm:mx-auto sm:max-w-[960px] sm:justify-center sm:gap-6 sm:overflow-visible sm:px-0">
          {WATERCOLOR.map((w, i) => (
            <Reveal key={w.slug} delay={i * 0.06} className="w-[72vw] max-w-[300px] shrink-0 snap-center text-center sm:w-[calc((100%-3rem)/3)] sm:max-w-none">
              <a href={`/collections/${w.slug}`} target="_blank" rel="noopener" className="group block" aria-label={`See ${w.name} live`}>
                <div className="relative aspect-[9/16] overflow-hidden rounded-[18px] bg-[var(--paper)] shadow-[0_24px_48px_-32px_rgba(40,40,60,0.45)] sm:rounded-[22px]">
                  <img
                    src={`/collections/watercolor/${w.slug}.webp`}
                    alt={`The ${w.name} wedding invitation`}
                    loading="eager"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </div>
              </a>
              <h3 className="mt-4 font-display text-xl font-semibold leading-snug text-[var(--ink)]">{w.name}</h3>
              <p className="mt-1 text-balance text-sm leading-normal text-[var(--slate)]">{w.tagline}</p>
              <CardActions
                name={w.name}
                live={`/collections/${w.slug}`}
                onMake={() => navigate(inquiryLink({ service: "website", design: "semi-custom", collection: w.name, occasion: "Wedding" }))}
              />
            </Reveal>
          ))}
        </div>

        <p className="mt-10 text-center text-[15px] text-[var(--slate)]">Two more designs are coming soon.</p>
      </div>
    </section>
  );
}

/** "#baby-shower" → "Baby Shower" (menu links pre-select a filter). */
const fromHash = <T extends string>(options: readonly T[], hash: string, fallback: T): T =>
  options.find((o) => o.toLowerCase().replace(/[^a-z]+/g, "-") === hash.replace(/^#/, "").toLowerCase()) ?? fallback;

function CollectionsGrid({ shown, filter }: { shown: Collection[]; filter: Filter }) {
  const navigate = useNavigate();

  return (
    <section className="pb-16 pt-8 md:pb-24 md:pt-10" style={{ background: "var(--warm-white)" }}>
      <div className="container-x">
        {/* The same card size as Our Work (two across, four on laptops); a single short
            row sits centred, and more than a row fills from the left, as there. */}
        <div className={`flex flex-wrap gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-14 ${shown.length > 4 ? "" : shown.length > 2 ? "lg:justify-center" : "justify-center"}`}>
          {shown.map((c, i) => (
            <Reveal key={c.name} delay={(i % 4) * 0.04} className="w-[calc((100%-0.75rem)/2)] text-center sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)]">
              {c.live ? (
                // A design that can be seen live: its photo opens the demo (as the Watercolor Collection's
                // do); "Have us make this" is spelled out under it.
                <>
                  <a href={c.live} target="_blank" rel="noopener" className="group block" aria-label={`See ${c.name} live`}>
                    <div className="relative aspect-[3/4] overflow-hidden rounded-[14px] bg-[var(--paper)] shadow-[0_30px_60px_-30px_rgba(0,7,39,0.28)]">
                      <img
                        src={c.img}
                        alt={`The ${c.name} collection`}
                        loading={i < 4 ? "eager" : "lazy"}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                      <span className="absolute inset-x-3 bottom-3 hidden rounded-full bg-white/90 px-4 py-2 text-center text-[13px] font-medium text-[var(--ink)] opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">
                        See it live ↗
                      </span>
                    </div>
                  </a>
                  <h3 className="mt-3 font-display text-base font-semibold leading-snug text-[var(--ink)] sm:text-lg">{c.name}</h3>
                  <p className="mt-1 text-balance text-[12px] leading-tight tracking-caption text-[var(--slate)] sm:text-[13px] sm:tracking-small">{c.tagline}</p>
                </>
              ) : (
              /* The whole card asks about this design (Semi-Custom website, this collection). */
              <button
                type="button"
                onClick={() => navigate(inquiryLink({ service: "website", design: "semi-custom", collection: c.name, occasion: filter === "All" ? undefined : filter }))}
                className="group block w-full text-center"
                aria-label={`Have us make the ${c.name} design`}
              >
                <div className="relative aspect-[3/4] overflow-hidden rounded-[14px] bg-[var(--paper)] shadow-[0_30px_60px_-30px_rgba(0,7,39,0.28)]">
                  <img
                    src={c.img}
                    alt={`The ${c.name} collection`}
                    loading={i < 4 ? "eager" : "lazy"}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                  <span className="absolute inset-x-3 bottom-3 hidden rounded-full bg-white/90 px-4 py-2 text-center text-[13px] font-medium text-[var(--ink)] opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">
                    Have us make this →
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-semibold leading-snug text-[var(--ink)] sm:text-lg">
                  {c.name}
                </h3>
                <p className="mt-1 text-balance text-[12px] leading-tight tracking-caption text-[var(--slate)] sm:text-[13px] sm:tracking-small">{c.tagline}</p>
                {/* Touch screens have no hover, so the card's action is spelled out. */}
                <span className="mt-2 inline-block text-[13px] font-medium text-[var(--acc-blue)] [@media(hover:hover)]:hidden">
                  Have us make this →
                </span>
              </button>
              )}
              {c.live ? (
                <CardActions
                  name={c.name}
                  live={c.live}
                  onMake={() => navigate(inquiryLink({ service: "website", design: "semi-custom", collection: c.name, occasion: filter === "All" ? undefined : filter }))}
                />
              ) : null}
            </Reveal>
          ))}
        </div>

        {/* Real sites live on Portfolio; this page stays the menu of designs. Quiet dark links under a hairline,
            so they don't read as more card buttons. */}
        <div className={`${shown.length ? "mt-14 md:mt-20" : "mt-8"} mx-auto flex max-w-[548px] flex-col items-center justify-center border-t border-black/10 pt-5 sm:flex-row sm:gap-x-10 md:pt-6`}>
          <Link to="/portfolio" className="text-link inline-flex min-h-11 items-center gap-0.5 text-[14px]">
            See websites we’ve made
            <i className="ri-arrow-right-s-line text-[16px]" aria-hidden />
          </Link>
          <Link to="/build" className="text-link inline-flex min-h-11 items-center gap-0.5 text-[14px]">
            Build your own for free
            <i className="ri-arrow-right-s-line text-[16px]" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

// Custom = the premium tier. Same treatment as the Crest card on Monogram (warm
// champagne panel, warm ring), with a real Custom site we made instead of decoration.
function BespokeBanner() {
  const navigate = useNavigate();
  const root = useRef<HTMLElement | null>(null);

  // The set grows into place as the band scrolls in (the home hero's phone does the same),
  // then the wax seal is pressed on once.
  const shot = useRef<HTMLDivElement | null>(null);
  const seal = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        shot.current,
        { scale: 0.88 },
        { scale: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top 85%", end: "center 55%", scrub: true } },
      );
      gsap.from(seal.current, {
        scale: 1.5,
        autoAlpha: 0,
        rotation: 8,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: { trigger: shot.current, start: "top 55%", once: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="py-12 md:py-16" style={{ background: "var(--warm-white)" }}>
      <div className="container-x">
        <Reveal
          // the same sizes as the home page's Bunot panel (BunotBand.tsx)
          className="relative isolate grid items-center gap-7 overflow-hidden rounded-[24px] px-5 py-8 ring-1 ring-[#e8dbc4] shadow-[0_40px_80px_-48px_rgba(120,90,40,0.45)] sm:p-8 md:grid-cols-[1.2fr_1fr] md:gap-9 md:rounded-[32px] md:p-10 md:pl-12"
          style={{ background: "linear-gradient(160deg, #fbf6ec 0%, #f0e2ca 100%)" }}
        >
          {/* the sepia lake from their site's cover, fading into the panel */}
          <img
            src="/services/milestone/carlo-lake.webp"
            alt=""
            loading="lazy"
            className="pointer-events-none absolute bottom-0 right-0 -z-10 h-[420px] w-full object-cover object-[50%_40%] opacity-60 [mask-image:linear-gradient(to_bottom,transparent,#000_45%)] md:h-full md:w-[60%] md:[mask-image:linear-gradient(to_right,transparent,#000_55%)]"
          />
          <div className="text-center md:self-end md:text-left">
            <h2 className="h-section whitespace-nowrap text-[min(1.5rem,6.2vw)] sm:text-[1.75rem] lg:text-[2.25rem] text-[var(--ink)]">
              Looking for something
              <br /> uniquely yours?
            </h2>
            <p className="mt-3 max-w-[500px] text-[15px] leading-relaxed text-[var(--slate)] max-md:mx-auto lg:max-w-none">
              <span className="block text-balance">Semi-custom changes the words and photos.</span>
              <span className="block text-balance xl:whitespace-nowrap">Custom changes the art: every scene is designed from scratch around your story.</span>
            </p>
            <ul className="mt-4 inline-grid gap-1.5 text-left text-[14px] leading-small text-[var(--ink)]">
              {["Designed from scratch, just for you", "2 rounds of changes", "RSVP management and a free domain included", "Ready in 3–4 weeks"].map((x) => (
                <li key={x} className="flex gap-2">
                  <i className="ri-check-line mt-px text-[15px] text-[#9a7432]" aria-hidden />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[14px] text-[var(--slate)]">
              From <strong className="text-[var(--ink)]">₱8,000</strong>
            </p>
            <div className="mt-4 flex flex-col items-center justify-center gap-3 sm:flex-row md:justify-start">
              <button className="btn btn-primary !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none whitespace-nowrap" onClick={() => navigate(inquiryLink({ service: "website", design: "custom" }))}>
                Ask about Custom design
              </button>
              <Link to="/portfolio" className="btn btn-ghost !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal whitespace-nowrap">
                See our work
              </Link>
            </div>
          </div>

          {/* One couple's whole set: their site on a laptop and a phone, with the envelope, wax seal and lilies
              drawn for it. Everything is sized in % so it scales as one picture. */}
          <div className="mx-auto w-full max-w-[460px] md:flex md:max-w-[430px] md:flex-col md:self-stretch">
            <div
              ref={shot}
              role="img"
              aria-label="Carlo & Trixia's Custom wedding website on a laptop and a phone, with lilies and their envelope closed by a CT wax seal"
              className="relative aspect-[460/400] w-full will-change-transform md:my-auto"
            >
              <img src="/services/milestone/carlo-laptop.webp" alt="" loading="lazy" className="absolute left-[3%] top-[3%] w-[94%] drop-shadow-[0_24px_30px_rgba(60,40,20,0.3)]" />
              <div className="absolute right-[-3%] top-[30%] w-[21.5%] overflow-hidden rounded-[14%/6.6%] bg-[#15130f] p-[1%] shadow-[0_24px_40px_-12px_rgba(60,40,20,0.5)]">
                <img src="/home/hero-phone/carlo-trixia-3.webp" alt="" loading="lazy" className="block w-full rounded-[12%/5.7%]" />
              </div>
              <img src="/services/milestone/carlo-lily.webp" alt="" loading="lazy" className="absolute left-[-4%] top-[30%] w-[25%] -rotate-[10deg]" />
              <img src="/services/milestone/carlo-lily-spray.webp" alt="" loading="lazy" className="absolute left-[34%] top-[64%] w-[24%]" />
              <img src="/services/milestone/carlo-envelope.webp" alt="" loading="lazy" className="absolute left-[-1%] top-[53%] w-[42%] drop-shadow-[0_14px_18px_rgba(60,40,20,0.35)]" />
              <img
                ref={seal}
                src="/services/milestone/carlo-seal.webp"
                alt=""
                loading="lazy"
                className="absolute left-[16.3%] top-[71.4%] w-[10.5%] drop-shadow-[0_6px_8px_rgba(60,40,20,0.35)]"
              />
            </div>
            {/* as tall as the button beside it and on the same bottom line, so the two line up */}
            <p className="-mt-1.5 text-center text-[13px] text-[var(--ink)] md:mt-[-7%] md:flex md:min-h-[40px] md:items-center md:justify-center">
              <span>
              Designed from scratch for{" "}
              <Link to="/portfolio/carlo-and-trixia" className="text-link whitespace-nowrap font-medium">
                Carlo &amp; Trixia
                <i className="ri-arrow-right-s-line align-[-1px] text-[14px]" aria-hidden />
              </Link>
              </span>
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function CollectionsPage() {
  // Menu links (/collections#birthday …) pre-select an event type.
  const { hash } = useLocation();
  const [filter, setFilter] = useState<Filter>(() => fromHash(OPTIONS, hash, "All"));
  useEffect(() => setFilter(fromHash(OPTIONS, hash, "All")), [hash]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const shown = useMemo(() => pick(DESIGNS, filter, query, sort), [filter, query, sort]);
  const count = shown.length;

  // A menu link to an event type lands on the toolbar, with that tab's designs under it.
  const toolbar = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (fromHash(OPTIONS, hash, "All") === "All") return;
    const id = window.setTimeout(() => {
      const el = toolbar.current;
      if (!el) return;
      if (lenisRef.current) lenisRef.current.scrollTo(el, { offset: -70 });
      else el.scrollIntoView();
    }, 350);
    return () => window.clearTimeout(id);
  }, [hash]);

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main>
        <section
          className="pt-6 md:pt-10 pb-4 text-center"
          style={{ background: "var(--warm-white)" }}
        >
          <div className="container-x">
            <h1
              className="text-balance font-display font-semibold leading-[1.1] tracking-[-0.02em] text-[var(--ink)]"
              style={{ fontSize: "clamp(2.125rem, 4.5vw, 3.25rem)" }}
            >
              Semi-Custom Website Collections
            </h1>
            <p className="mt-3 text-[var(--slate)] text-balance text-[15px] leading-body md:text-[18px] md:tracking-body">
              Pick one of our signature designs. We make it yours.
            </p>
            {/* The three facts people check first, as soft pills with the home page's "All included" icons.
                Semi-Custom is done for you — not the do-it-yourself builder, which has its own templates. */}
            <FeatureIconStyles />
            <ul className="mx-auto mt-5 flex max-w-[360px] flex-wrap items-center justify-center gap-2 sm:max-w-none sm:gap-3 md:mt-6">
              {FACTS.map((f, i) => (
                <li key={f.icon} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white py-1.5 pl-2 pr-3.5 text-[13px] leading-small text-[var(--ink)] ring-1 ring-black/[0.06] sm:gap-2 sm:py-2 sm:pl-2.5 sm:pr-4 sm:text-[14px]">
                  <FeatureIcon name={f.icon} delay={i * 0.35} className="shrink-0 text-[22px] sm:text-[24px]" />
                  <span>
                    {f.text} {f.strong ? <strong className="font-semibold">{f.strong}</strong> : null}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <WatercolorCollection />

        <section ref={toolbar} className="scroll-mt-[70px] pt-8 md:pt-10" style={{ background: "var(--warm-white)" }} aria-label="Find a design">
          <div className="container-x">
            <Toolbar<Filter>
              options={OPTIONS}
              value={filter}
              onChange={setFilter}
              label="Filter by event type"
              query={query}
              onQuery={setQuery}
              sort={sort}
              onSort={setSort}
              count={count}
              noun="design"
            />
            {count === 0 ? (
              <p className="mt-12 text-center text-[14px] leading-small tracking-small text-[var(--slate)]">
                No designs match &ldquo;{query.trim()}&rdquo;{filter !== "All" ? <> in {filter}</> : null}.{" "}
                <button type="button" onClick={() => setQuery("")} className="text-link">
                  Clear search
                </button>
              </p>
            ) : null}
          </div>
        </section>

        <CollectionsGrid shown={shown} filter={filter} />
        <BespokeBanner />
      </main>
      <FooterSection />
    </>
  );
}
