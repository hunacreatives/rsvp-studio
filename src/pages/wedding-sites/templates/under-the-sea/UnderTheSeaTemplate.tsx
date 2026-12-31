import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { inquiryLink } from "@/pages/enquire/prefill";
import type { TemplateProps } from "../../engine/registry";
import { usePrefersReducedMotion } from "../../engine/motion";
import type { BaseTemplateSettings } from "../../presentation/types";
import { loadFontFamilies } from "../../presentation/loadFonts";
import { CreditLine, useSiteCredit } from "../../engine/siteCredit";
import { customValue } from "../../content/custom";
import { CashGifts, hasCashGifts } from "../shared/CashGifts";
import { Countdown } from "../shared/Countdown";
import { photosOf, useReveal } from "../shared/reveal";
import { photoFit } from "../shared/photoFit";
import { AddItem, Field, HiddenSection, TimeField, siteEdit } from "../shared/siteEdit";
import { dateParts, eventIsOver, princessName as celebrantName, timeOf, timeSpan } from "../castle/content";
import { Anchor, Bubbles, Oyster, Outfits, Crabs, Creature, Currents, Depth, Dinghy, Jelly, Ledge, Lettering, RayRise, Rays, Scene, Shells, Sky, Swimmer, TintShell, LetterBottle, Chest, Loot } from "./art";
import BirthdayPicker from "../shared/BirthdayPicker";
import PhotoViewer, { type ViewerItem } from "../shared/PhotoViewer";
import { ageWord, birthdayWord, MAX_STEPS, milestones } from "../shared/birthday";
import ColorPicker from "./ColorPicker";
import { ageOf, MONTH_NOTES, YEAR_NOTES } from "./content";
import { ART } from "./drawings";
import RsvpCard from "./RsvpCard";
import { US_CSS, US_DESK_CSS } from "./styles";
import { CLIMB, RISE } from "./swim";

/**
 * Under the Sea (a first birthday): flat, bright sea life in one tall stretch of water, sky at the top
 * and sea bed at the foot.
 *  - The opening (published page and design preview): the painted sea bed. A tap (or Enter / Space) swims up:
 *    the camera rises past the whale, the reef and its animals, all on their way somewhere, before a background in layers, and through the surface
 *    beside a leaping dolphin to the sky, where the child's name is (one tall picture, .us-world, let down; its layers at their own speeds).
 *  - The invitation goes back down: the name in the sky, then under the surface one sheet each for the
 *    parents' note, the birthday star in a bubble, the celebration, what to wear, the programme, gifts, good to
 *    know and the reply. A painted sea bed (art.tsx: Scene) stays still behind them, and animals swim
 *    in the gaps between the sheets (GAPS).
 *  - Builder, gallery card and reduced motion: everything rests in place, no opening.
 */

// Caprasimo: the title, the name, headings, numbers and buttons, a soft picture-book face (one weight); Nunito: everything else
const FONTS = ["Caprasimo", "Patrick+Hand", "Nunito:ital,wght@0,500;0,600;0,700;0,800;1,600"];
/** The swim up, tap to open page: the climb (swim.ts), then the opening fades (styles.ts: .us-cover). */
const SWIM_MS = CLIMB * 1000 + 700;
// …and until the boat has come to rest: the opening, out of sight by then, is taken down only now, so that never jolts it
const SETTLED_MS = CLIMB * 1000 + 3800;
const DEFAULT_SWATCHES = ["#8fd0d8", "#f2937f", "#f7d27a", "#f3dcb0", "#a9d3b2"];
/** the page's width on a computer or tablet: the widest phones' */
const COLUMN = 430;
/** Shown as a phone on a computer (as Little Prince and Circus are): wide enough, and a mouse. */
const DESK_QUERY = "(min-width: 860px) and (hover: hover)";
/** The phone's height on a computer (an iPhone 18 Pro's, 402 x 874, scaled down to 92% of a shorter window); 0 when not on one. */
const deskHeight = () => (window.matchMedia(DESK_QUERY).matches ? Math.round(Math.min(874, window.innerHeight * 0.92)) : 0);

/** the two fish in the shallows, under the countdown */
const FISH = { top: "auto", bottom: "9%" };
/** The way there in Google Maps: the host's own link, or directions to the venue. */
function directions({ primaryLocation: p }: TemplateProps<BaseTemplateSettings>["content"]) {
  const to = [p.name, p.addressLine].map((s) => s?.trim()).filter(Boolean).join(", ");
  return p.mapUrl || (to ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(to)}` : "");
}

const DEFAULT_LETTER = [
  "One year ago, the tiniest wave came along and swept us off our feet. Since then, every giggle, every splash and every sleepy cuddle has been pure treasure.",
  "Now our little one is turning one, and we’d love for you to dive into the fun with us. Come make a splash, and help us make this very first birthday one to remember.",
];
/** for a later birthday */
const olderLetter = (age: number) => [
  "Every year with our little one has been a brand-new ocean to explore, full of big questions, bigger giggles and sand in absolutely everything.",
  `Now our little one is turning ${ageWord(age)}, and we’d love for you to dive into the fun with us. Come make a splash, and help us make this ${birthdayWord(age)} birthday one to remember.`,
];

// The photos under the birthday star: up to eleven, one a month for a first birthday, one a year for a later one
// (shared/birthday.ts), each in an open shell on the sand. Until the host adds them, the samples' show who lives outside.
// index.tsx's galleryLimit is 1 + MAX_STEPS.
/** who asks each question */
const ASKING = ["blueTang", "clownfish", "puffer", "butterfly", "seahorse"] as const;
const OUTSIDE = ["shrimp", "clownfish", "seahorse", "turtle", "octopus", "tang", "jellyfish", "starfish", "butterfly", "squid", "dolphin"] as const;
// the photo viewer and the birthday buttons, in the invitation's paper and colours
const VIEWER_LOOK = {
  "--pv-veil": "rgba(12,46,66,.55)",
  "--pv-paper": "#fffdf8",
  "--pv-art": "radial-gradient(circle at 50% 35%,#d5f1f3,#8fd3dc)",
  "--pv-accent": "#a43a33",
  "--pv-text": "#1b4a60",
  "--pv-title": '400 25px/1.15 "Caprasimo",Georgia,serif',
  "--pv-body": '500 16px/1.45 "Nunito",system-ui,sans-serif',
} as CSSProperties;
const PICKER_LOOK = { "--bp-paper": "#fff6e6", "--bp-ink": "var(--us-ink)", "--bp-accent": "var(--us-coral-dp)", "--bp-line": "rgba(27,74,96,.18)", "--bp-font": "var(--us-body)" } as CSSProperties;

export default function UnderTheSeaTemplate({ content: given, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  const credit = useSiteCredit();
  // Which birthday it is. On the sample, the buttons under the photos try another one (nothing is saved); in the
  // builder they set it (custom.age).
  const [tryAge, setTryAge] = useState<number | null>(null);
  const content = tryAge ? { ...given, custom: { ...given.custom, age: String(tryAge) } } : given;
  const age = ageOf(content);
  const letterWords = age === 1 ? DEFAULT_LETTER : olderLetter(age);
  // the photo open in the viewer (its place in `views`), or null
  const [viewing, setViewing] = useState<number | null>(null);
  loadFontFamilies("under-the-sea", FONTS);
  const reduced = usePrefersReducedMotion();
  const E = editorPreview;
  const page = live || demo;
  const moving = !reduced && !E && !gallery;
  const framed = page && !E && !gallery;
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const cashRef = useRef<HTMLDivElement>(null);
  const [desk, setDesk] = useState(() => (framed && typeof window !== "undefined" ? deskHeight() : 0));
  const [qr, setQr] = useState("");
  const [boot] = useState(() => page && moving && (typeof window === "undefined" || window.location.hash !== "#rsvp"));
  const [phase, setPhase] = useState<"sealed" | "diving" | "open">(boot ? "sealed" : "open");
  const [giftsOpen, setGiftsOpen] = useState(false);
  // the sample's Red / Pink buttons (nothing is saved)
  const [tryColor, setTryColor] = useState<string>();
  const ed = siteEdit(E);

  useEffect(() => {
    if (!framed) return;
    const mq = window.matchMedia(DESK_QUERY);
    const on = () => setDesk(deskHeight());
    mq.addEventListener("change", on);
    window.addEventListener("resize", on);
    return () => {
      mq.removeEventListener("change", on);
      window.removeEventListener("resize", on);
    };
  }, [framed]);
  useEffect(() => {
    if (!desk || qr) return;
    let off = false;
    import("qrcode")
      .then((QR) => QR.toDataURL(window.location.href.split("#")[0], { margin: 0, width: 296, color: { dark: "#1b4a60", light: "#00000000" } }))
      .then((u) => !off && setQr(u))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [desk, qr]);
  useEffect(() => {
    if (giftsOpen) cashRef.current?.focus({ preventScroll: true });
  }, [giftsOpen]);

  // a phone's column wherever it's opened, never wider than the room it's given (the builder's scaled
  // previews, a scrollbar); the gallery card fills its frame
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const fit = () => {
      if (root.clientWidth > 0) root.style.setProperty("--us-w", `${gallery ? root.clientWidth : Math.min(COLUMN, root.clientWidth)}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    return () => ro.disconnect();
  }, [gallery]);

  const vis = settings.sectionVisibility;
  const name = celebrantName(content);
  const parts = dateParts(content.eventDate);
  const time = timeSpan(content);
  const at = timeOf(content.eventDate);
  const way = directions(content);
  const dateLine = parts ? `${parts.weekday}, ${parts.month} ${parts.day}${at ? ` at ${at.replace(":00", "")}` : `, ${parts.year}`}` : "";
  const venue = content.primaryLocation.name?.trim() ?? "";
  const address = content.primaryLocation.addressLine?.trim() ?? "";
  const photos = photosOf(content);
  const photo = settings.heroImage?.masterUrl ? settings.heroImage : photos[0]?.image;
  const album = photos.filter((p) => p.image.masterUrl !== photo?.masterUrl).slice(0, MAX_STEPS);
  const story = (content.story ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const schedule = [...content.schedule].sort((a, b) => a.startTime.localeCompare(b.startTime)).filter((s) => E || s.label.trim());
  const dress = customValue(content, "dressCode");
  const swatches = (content.motifColors ?? []).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)).slice(0, 6);
  const faqs = [...content.faqs].sort((a, b) => a.order - b.order).filter((f) => E || f.question.trim());
  const cash = hasCashGifts(content);
  const gifts = content.registryLinks.length > 0 || cash || !!customValue(content, "giftNote");
  const over = !E && eventIsOver(content.eventDate);
  const openLabel = customValue(content, "openLabel") || "Tap to swim up";
  const coverTitle = customValue(content, "coverTitle") || (age === 1 ? "Oneder the Sea" : "Under the Sea");
  // over the title only if the host types one ("Blake’s")
  const coverName = customValue(content, "coverName");
  const color = tryColor ?? customValue(content, "color");
  const rose = color === "rose" ? "us-rose" : "";
  const picks = !live && !gallery && (E || demo);

  const show = {
    letter: vis.hostIntro !== false,
    // on the published page only once there's a photo; the samples and the builder show where it goes
    portrait: vis.portrait !== false && (!live || !!photo?.masterUrl),
    dress: vis.dress !== false && (!!dress || swatches.length > 0 || E),
    schedule: vis.schedule !== false && (schedule.length > 0 || E),
    registry: vis.registry !== false && (gifts || E),
    faqs: vis.faqs !== false && (faqs.length > 0 || E),
    rsvp: over || vis.rsvp !== false,
  };
  const KEYS = ["letter", "portrait", "dress", "schedule", "registry", "faqs", "rsvp"] as const;
  const order = gallery ? [] : KEYS.filter((k) => show[k]);
  const orderKey = order.join(",");
  useReveal(rootRef, page && moving, [orderKey]);

  // the words by the anchor fade once the guest is on the way down, and come back at the top
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (!page || E) return;
    const box = desk ? scrollRef.current : null;
    const on = () => setScrolled((box ? box.scrollTop : window.scrollY) > 24);
    on();
    const from = box ?? window;
    from.addEventListener("scroll", on, { passive: true });
    return () => from.removeEventListener("scroll", on);
  }, [page, E, desk]);

  // parts of the page well off the screen rest (data-still pauses everything in them)
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !page || !moving || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute("data-still", !e.isIntersecting)), { root: desk ? scrollRef.current : null, rootMargin: "40% 0px 40% 0px" });
    root.querySelectorAll(".us-hero, .us-sec, .us-end").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [page, moving, orderKey, desk]);

  // a phone too slow for all of it (under about 26 frames a second on the opening): the small parts rest, the big moves stay
  const [lite, setLite] = useState(false);
  useEffect(() => {
    if (phase !== "sealed") return;
    let frame = 0, last = 0, begun = 0;
    const gaps: number[] = [];
    const tick = (now: number) => {
      begun ||= now;
      // not while it's still loading, nor the gap after the tab was away
      if (last && now - begun > 900 && now - last < 400) gaps.push(now - last);
      last = now;
      if (gaps.length < 24) frame = requestAnimationFrame(tick);
      else if (gaps.sort((a, b) => a - b)[12] > 38) setLite(true);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  // the browser round the page (the status bar, Safari's toolbar) in its colour: the deep water, then the sky
  const tone = phase === "sealed" ? "#96d4e5" : "#e8f9ff";
  useEffect(() => {
    if (E || gallery) return;
    const html = document.documentElement, body = document.body;
    const prev = [html.style.backgroundColor, body.style.backgroundColor];
    html.style.backgroundColor = tone;
    body.style.backgroundColor = tone;
    const old = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const meta = old ?? document.head.appendChild(Object.assign(document.createElement("meta"), { name: "theme-color" }));
    const was = meta.content;
    meta.content = tone;
    return () => {
      [html.style.backgroundColor, body.style.backgroundColor] = prev;
      if (old) old.content = was;
      else meta.remove();
    };
  }, [E, gallery, tone]);

  // the opening waits for a tap (a click, so a swipe doesn't start it) or Enter / Space; the page can't scroll until it's open
  useEffect(() => {
    if (phase === "open") return;
    const box = desk ? scrollRef.current : null;
    const held = box ?? document.documentElement, prev = held.style.overflow;
    held.style.overflow = "hidden";
    (box ?? window).scrollTo(0, 0);
    let t = 0, t2 = 0;
    const open = () => setPhase("open");
    const go = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Enter" && e.key !== " ") return;
      // the "Have us make this" link beside the phone and the color buttons are not a tap on the sea
      if (e.target instanceof Element && e.target.closest("a, [data-no-swim]")) return;
      if (e instanceof KeyboardEvent) e.preventDefault();
      setPhase("diving");
    };
    if (phase === "diving") {
      t = window.setTimeout(() => {
        held.style.overflow = prev;
        (box ?? window).addEventListener("scroll", open, { once: true, passive: true });
      }, SWIM_MS);
      t2 = window.setTimeout(open, SETTLED_MS);
    }
    else {
      window.addEventListener("click", go);
      window.addEventListener("keydown", go);
    }
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(t2);
      (box ?? window).removeEventListener("scroll", open);
      window.removeEventListener("click", go);
      window.removeEventListener("keydown", go);
      held.style.overflow = prev;
    };
  }, [phase, desk]);
  useEffect(() => {
    if (live && window.location.hash === "#rsvp") setTimeout(() => document.getElementById("rsvp")?.scrollIntoView({ block: "start" }), 300);
  }, [live]);

  const longest = Math.max(5, ...name.split(/\s+/).map((w) => w.length));
  const vars = {
    ...(desk ? { ["--us-sh" as string]: `${desk / 100}px` } : {}),
    ["--us-name-k" as string]: Math.min(/\s/.test(name) ? 0.64 : 1, 6.2 / longest).toFixed(3),
  } as CSSProperties;
  const cls = ["us-root", `us-${phase}`, boot ? "us-boot" : "", moving && page ? "us-motion" : "", gallery ? "us-gallery" : "", lite ? "us-lite" : "", rose].filter(Boolean).join(" ");

  const text = (key: string, className: string, fallback: string, as: "p" | "h2" | "span" = "p", multiline = false) => (
    <Field as={as} className={className} path={`custom.${key}`} value={customValue(content, key)} fallback={fallback} placeholder="" editor={E} multiline={multiline} />
  );
  const head = (k: [string, string], t: [string, string]) => (
    <header className="us-head" data-reveal>
      {text(k[0], "us-kicker", k[1])}
      {text(t[0], "us-h2", t[1], "h2")}
      <svg className="us-rule" viewBox="0 0 120 10" aria-hidden>
        <path d="M2 5q7.25-6 14.5 0t14.5 0 14.5 0 14.5 0 14.5 0 14.5 0 14.5 0 14.5 0" />
      </svg>
    </header>
  );
  const section = (key: string, body: ReactNode, opts: { sec?: string; around?: ReactNode } = {}) => (
    <section key={key} id={key === "rsvp" ? key : undefined} className={`us-sec us-sec--${key}`} {...(opts.sec ? ed.section(opts.sec) : {})}>
      <div className="us-gap" aria-hidden>{GAPS[key]}</div>
      <div className="us-sheet">
        <div className="us-sheet__in">{body}</div>
        {opts.around}
      </div>
    </section>
  );
  const camera = (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <circle cx="12" cy="12.5" r="3.4" />
      <path d="M8.5 6l1.4-2h4.2l1.4 2" />
    </svg>
  );

  // ---------------------------------------------------------------- the sky and the name
  const h = (i: number) => ({ "data-h": "", style: { ["--i" as string]: i } as CSSProperties });
  const turning = customValue(content, "birthdayLine") || `is turning ${ageWord(age)}!`;
  const boat = (
    <Dinghy
      flag={new RegExp(`\\b(${ageWord(age)}|${birthdayWord(age)}|${age}(st|nd|rd|th)?)\\b`, "i").test(turning) ? age : undefined}
      buttons={
        !over && !gallery && (vis.rsvp !== false || way) ? (
          <>
            {vis.rsvp !== false ? (
              <a className="us-board" href="#rsvp">
                <Field path="custom.heroButton" value={customValue(content, "heroButton")} fallback="Save my spot" placeholder="" editor={E} />
              </a>
            ) : null}
            {way ? (
              <a className="us-board us-board--way" href={way} target="_blank" rel="noopener noreferrer" aria-label="Directions in Google Maps">
                <Field path="custom.mapButton" value={customValue(content, "mapButton")} fallback="Get directions" placeholder="" editor={E} />
              </a>
            ) : null}
          </>
        ) : null
      }
    >
      {text("welcomeLine", "us-hero__over", "Dive in and celebrate")}
      {E ? (
        <Field as="h1" className="us-name" path="custom.name" value={customValue(content, "name")} fallback={celebrantName({ ...content, custom: {} }) || undefined} placeholder="The name" editor={E} />
      ) : (
        <h1 className="us-name">{name}</h1>
      )}
      {text("birthdayLine", "us-hero__under", `is turning ${ageWord(age)}!`)}
      {dateLine || customValue(content, "dateLine") || E ? (
        <Field as="p" className="us-hero__date" path="custom.dateLine" value={customValue(content, "dateLine")} fallback={dateLine || undefined} placeholder="Your date (set it in Event details)" editor={E} />
      ) : null}
      {venue || customValue(content, "placeLine") || E ? (
        <Field as="p" className="us-hero__place" path="custom.placeLine" value={customValue(content, "placeLine")} fallback={venue || undefined} placeholder="Your venue" editor={E} />
      ) : null}
    </Dinghy>
  );
  // the words either side of the anchor, split at the middle space ("Scroll" / "down")
  const scrollWords = (customValue(content, "scrollLabel") || "Scroll down").trim().split(/\s+/);
  const scroll = [scrollWords.slice(0, Math.floor(scrollWords.length / 2)).join(" "), scrollWords.slice(Math.floor(scrollWords.length / 2)).join(" ")];
  const hung = vis.countdown !== false && !!content.eventDate && !over;
  const hero = (
    <header className="us-hero">
      <Sky boat={boat} leap={boot && phase !== "open"}>
        <Shells is="shallow" />
        <Creature is="angelfish" move="swim" className="us-hero__fish us-hero__fish--l" style={{ right: "10%", ...FISH, width: "13%" }} flip />
        <Creature is="butterfly" move="swim" className="us-hero__fish us-hero__fish--r" style={{ left: "13%", ...FISH, width: "16%" }} />
      </Sky>
      {picks ? (
        <div className="us-hero__pick" {...h(6)}>
          <ColorPicker value={color} edit={E} onTry={setTryColor} />
        </div>
      ) : null}
      {gallery ? null : vis.countdown !== false && content.eventDate && !over ? (
        <div className="us-hero__count" {...ed.section("countdown")}>
          <div {...h(7)}>
            {text("countLabel", "us-kicker", "Until we make a splash")}
            <Countdown iso={content.eventDate} live={page || E} prefix="us" />
          </div>
        </div>
      ) : vis.countdown === false ? (
        <div className="us-hero__count">
          <HiddenSection k="countdown" label="Countdown" editor={E} />
        </div>
      ) : null}
      {gallery || !order.length ? null : (
        <div className="us-hero__down" {...h(9)}>
          {E ? (
            // not a button here: its words are typed on the page
            <div className="us-down">
              <Anchor rope={hung} />
              <Field path="custom.scrollLabel" value={customValue(content, "scrollLabel")} fallback="Scroll down" placeholder="" editor={E} />
            </div>
          ) : (
            <button type="button" className={`us-down${scrolled ? " us-down--gone" : ""}`} aria-label={scrollWords.join(" ")} onClick={() => rootRef.current?.querySelector(".us-sec")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })}>
              <span>{scroll[0]}</span>
              <Anchor rope={hung} />
              <span>{scroll[1]}</span>
            </button>
          )}
        </div>
      )}
    </header>
  );

  const signed = (customValue(content, "letterSign") || "With love, Daddy & Mommy").trim();
  const sign = signed.match(/^(.+?,)\s*(.+)$/)?.slice(1) ?? [signed];

  // ---------------------------------------------------------------- the photos
  // What the viewer goes through: the months (or years) in order, then the birthday star. In the builder a tap on a
  // photo is for changing it, so nothing opens there.
  const marks = milestones(age, MONTH_NOTES, YEAR_NOTES);
  const labelOf = (n: number) => marks[n]?.label ?? "";
  const views: ViewerItem[] =
    E || gallery || vis.milestones === false
      ? []
      : album.length || live
        ? album.map((p, n) => ({ id: p.id, src: p.image.masterUrl, alt: p.image.alt || p.caption || labelOf(n), title: p.caption?.trim() || labelOf(n), text: p.back?.trim() }))
        : OUTSIDE.slice(0, marks.length).map((k, n) => ({ id: k, src: ART[k], alt: "", title: marks[n].label, text: marks[n].note, art: true }));
  const star = photos.find((p) => p.image.masterUrl === photo?.masterUrl);
  const starAt = !E && !gallery && photo?.masterUrl ? views.length : -1;
  if (photo?.masterUrl && starAt >= 0) views.push({ id: "star", src: photo.masterUrl, alt: photo.alt || name, title: star?.caption?.trim() || customValue(content, "portraitName") || name || "The Birthday Star", text: star?.back?.trim() });
  const starPhoto = photo?.masterUrl ? (
    <img src={photo.masterUrl} alt={photo.alt || name} loading="lazy" decoding="async" style={photoFit(photo, 0.5, 0.4)} />
  ) : (
    <img className="us-print__art" src={ART.puffer} alt="" aria-hidden loading="lazy" />
  );
  const step = (key: string, inside: ReactNode, caption: string, view?: number) => (
    <figure key={key}>
      {view === undefined ? (
        <span className="us-shellpic">{inside}</span>
      ) : (
        <button type="button" aria-haspopup="dialog" aria-label={caption ? `Open the photo: ${caption}` : "Open the photo"} onClick={() => setViewing(view)}>
          <span className="us-shellpic">{inside}</span>
        </button>
      )}
      <figcaption>{caption}</figcaption>
    </figure>
  );
  // in the builder, the months or years still free (a later birthday isn't always told year by year: always one more, up to the most there can be)
  const free = E ? Math.max(marks.length - album.length, age > 1 && album.length < MAX_STEPS ? 1 : 0) : 0;
  const steps: ReactNode[] = gallery
    ? []
    : [
        ...album.map((p, n) => step(p.id, <img src={p.image.masterUrl} alt={p.image.alt || p.caption || labelOf(n)} loading="lazy" decoding="async" style={photoFit(p.image, 0.5, 0.4)} />, p.caption?.trim() || labelOf(n), E ? undefined : n)),
        ...Array.from({ length: free }, (_, k) => {
          const label = labelOf(album.length + k);
          return (
            <figure key={`add${k}`} className="us-prints__add" data-add-photo role="button" aria-label={`Add a photo${label ? `: ${label}` : ""}`}>
              <span className="us-shellpic">
                <span>+ Add</span>
              </span>
              <figcaption>{label}</figcaption>
            </figure>
          );
        }),
        ...(!E && !live && !album.length ? OUTSIDE.slice(0, marks.length).map((k, n) => step(k, <img className="us-print__art" src={ART[k]} alt="" loading="lazy" />, labelOf(n), n)) : []),
      ];
  // which birthday it is: the host sets it in the builder, a visitor tries it on the sample
  const picker = picks ? <BirthdayPicker age={age} edit={E ? (n) => `custom.age=${n === 1 ? "" : n}` : undefined} onTry={setTryAge} style={PICKER_LOOK} /> : null;

  // ---------------------------------------------------------------- the sheets
  const pieces: Record<(typeof KEYS)[number], () => ReactNode> = {
    letter: () =>
      section(
        "letter",
        <>
          <header className="us-note__head" data-reveal>
            {text("letterKicker", "us-kicker", "A message in the waves")}
            {text("letterTitle", "us-h2", "From Daddy & Mommy", "h2")}
          </header>
          <div className="us-letter" data-reveal>
            {/* one list, empty or not: the first paragraph stays the same field while it's being typed */}
            {(story.length ? story : [""]).map((p, n) => (
              <Field key={n} as="p" className="us-p" path={story.length ? `story#${n}` : "story"} value={p} fallback={story.length ? undefined : letterWords[0]} placeholder="" editor={E} multiline />
            ))}
            {!story.length && !E ? <p className="us-p">{letterWords[1]}</p> : null}
          </div>
          {/* signed on two lines, broken after the first comma ("With love," / "Daddy & Mommy"); as typed in the builder */}
          {E ? text("letterSign", "us-sign", "With love, Daddy & Mommy") : <p className="us-sign">{sign.map((l) => <span key={l}>{l}</span>)}</p>}
        </>,
        { sec: "hostIntro", around: <LetterBottle /> },
      ),
    portrait: () =>
      section(
        "portrait",
        <>
          {head(["portraitKicker", "Our greatest treasure"], ["portraitTitle", "The Birthday Star"])}
          <div className="us-find">
            <div className="us-hoard" data-reveal>
              <Chest>
                <div className="us-star">
                  {starAt >= 0 ? (
                    <button type="button" aria-haspopup="dialog" aria-label={`Open the photo: ${views[starAt].title}`} onClick={() => setViewing(starAt)}>
                      <span className="us-print">{starPhoto}</span>
                    </button>
                  ) : (
                    <span className="us-print">{starPhoto}</span>
                  )}
                  {photo?.masterUrl || gallery || live ? null : (
                    <div className="us-photo__hint" {...(E ? { "data-add-photo": true, role: "button", "aria-label": "Add a photo" } : { "aria-hidden": true })}>
                      {camera} {E ? "Add a photo" : "Your photo here"}
                    </div>
                  )}
                </div>
              </Chest>
              {name || customValue(content, "portraitName") || E ? <Field as="p" className="us-star__name" path="custom.portraitName" value={customValue(content, "portraitName")} fallback={name || undefined} placeholder="Name" editor={E} /> : null}
            </div>
            {vis.milestones !== false ? (
              steps.length || picker ? (
                <div className="us-loot" data-reveal {...ed.section("milestones")}>
                  {text("albumLine", "us-loot__line", "Watch me grow")}
                  <div className="us-prints">{steps}</div>
                  {picker}
                </div>
              ) : null
            ) : (
              <HiddenSection k="milestones" label="Milestone photos" editor={E} />
            )}
          </div>
        </>,
        { sec: "portrait" },
      ),
    dress: () =>
      section(
        "dress",
        <>
          {head(["dressKicker", "Dress code"], ["dressTitle", "What to Wear"])}
          <Outfits />
          <Field as="p" className="us-p us-p--lead" path="custom.dressCode" value={dress} placeholder="Seaside casual in soft blues, coral and sand. Little mermaids, pirates and fish are very welcome!" editor={E} multiline data-reveal />
          <div data-reveal>
            <div className="us-tints" {...ed.open("entourage")} title={E ? "Choose the suggested colors" : undefined}>
              {(swatches.length ? swatches : DEFAULT_SWATCHES).map((c, n) => (
                <TintShell key={`${c}${n}`} color={c} />
              ))}
            </div>
            {text("swatchLabel", "us-kicker", "Suggested colors")}
            {E ? <p className="us-small" {...ed.open("entourage")}>Tap the shells to choose the colors.</p> : null}
          </div>
        </>,
        { sec: "dress" },
      ),
    schedule: () =>
      section(
        "schedule",
        <>
          {head(["programKicker", "Go with the flow"], ["programTitle", "The Program"])}
          <div className="us-notice">
          <ol className="us-prog" {...ed.list("schedule")}>
            {schedule.map((s) => (
              <li key={s.id} {...ed.item(s.id)} data-reveal>
                <TimeField className="us-prog__time" start={s.startTime} end={s.endTime} editor={E} />
                <Field as="b" path="label" value={s.label} placeholder="What’s happening" editor={E} />
                {s.description || E ? <Field as="p" className="us-prog__note" path="description" value={s.description} placeholder="A note (optional)" editor={E} multiline /> : null}
              </li>
            ))}
          </ol>
          <AddItem list="schedule" label={schedule.length ? "Add to the program" : "Add the program"} editor={E} />
          </div>
        </>,
        { sec: "schedule" },
      ),
    registry: () =>
      section(
        "registry",
        <>
          <Oyster />
          {head(["giftKicker", "The treasure chest"], ["giftTitle", "Gifts"])}
          <Field as="p" className="us-p us-p--lead" path="custom.giftNote" value={customValue(content, "giftNote")} fallback={content.cashGiftNote?.trim() || "Having you there is the real treasure. Should you wish to give something more, a little gift for our birthday star’s treasure chest would be warmly received."} placeholder="" editor={E} multiline data-reveal />
          {content.registryLinks.length ? (
            <div className="us-btns" data-reveal>
              {content.registryLinks.map((r) => (
                <a key={r.id} className="us-btn us-btn--line us-btn--sm" href={r.url || undefined} target="_blank" rel="noopener noreferrer">
                  {r.storeName}
                </a>
              ))}
            </div>
          ) : null}
          {cash || E ? (
            giftsOpen || E ? (
              <div className="us-cash" ref={cashRef} tabIndex={-1}>
                <CashGifts content={{ ...content, cashGiftNote: "" }} editor={E} look={{ ink: "var(--us-ink)", muted: "var(--us-soft)", surface: "#fffefa", line: "rgba(95,170,185,0.4)", bodyFont: "var(--us-body)", displayFont: "var(--us-display)", radius: 18 }} />
              </div>
            ) : (
              <div className="us-btns" data-reveal>
                <button type="button" className="us-btn us-btn--line us-btn--sm" onClick={() => setGiftsOpen(true)}>
                  <Field path="custom.giftButton" value={customValue(content, "giftButton")} fallback="Open the chest" placeholder="" editor={E} />
                </button>
              </div>
            )
          ) : null}
          <Loot />
        </>,
        { sec: "registry" },
      ),
    faqs: () =>
      section(
        "faqs",
        <>
          {head(["faqKicker", "Before you dive in"], ["faqTitle", "Good to Know"])}
          <div className="us-faqs" {...ed.list("faqs")}>
            {faqs.map((f, n) => (
              <div key={f.id} className="us-faq" {...ed.item(f.id)} data-reveal>
                <img className="us-faq__fish" src={ART[ASKING[n % ASKING.length]]} alt="" loading="lazy" />
                <Field as="b" path="question" value={f.question} placeholder="A question" editor={E} />
                <Field as="p" className="us-p" path="answer" value={f.answer} placeholder="The answer" editor={E} multiline />
              </div>
            ))}
          </div>
          <AddItem list="faqs" label="Add a question" editor={E} />
        </>,
        { sec: "faqs" },
      ),
    rsvp: () =>
      section(
        "rsvp",
        over ? (
          <>
            {head(["rsvpKicker", "With thanks"], ["afterTitle", "Thank You"])}
            <div className="us-notice">
              <p className="us-p us-p--lead">{customValue(content, "afterParty") || `Thank you for celebrating ${name ? `${name}’s` : "this"} ${birthdayWord(age)} birthday with us.`}</p>
            </div>
          </>
        ) : (
          <>
            {head(["rsvpKicker", "Kindly reply"], ["rsvpTitle", "Are You Diving In?"])}
            <div className="us-notice" data-reveal>
              <div className="us-replywrap">
                <RsvpCard content={content} editorPreview={E} name={name} birthday={birthdayWord(age)} />
              </div>
            </div>
          </>
        ),
        { sec: over ? undefined : "rsvp" },
      ),
  };
  const HIDE: Partial<Record<(typeof KEYS)[number], [string, string]>> = {
    letter: ["hostIntro", "A note from Daddy & Mommy"],
    portrait: ["portrait", "The birthday star (photo)"],
    dress: ["dress", "What to wear"],
    schedule: ["schedule", "The program"],
    registry: ["registry", "Gifts"],
    faqs: ["faqs", "Good to know"],
    rsvp: ["rsvp", "RSVP"],
  };

  // ---------------------------------------------------------------- the sea bed
  const ending = (
    <footer className="us-end">
      <Jelly s={17} at={0.35} style={{ right: "6%", width: "13%" }} />
      <Crabs />
      <RayRise className="us-end__ray" />
      <div className="us-end__words" data-reveal>
        {text("closingLine", "us-h2 us-end__line", "Sea you there!")}
        {text("closingNote", "us-p", "Thank you for being part of our little one’s big blue world.", "p", true)}
        {text("closingSign", "us-end__sign", name ? `With love, ${name}` : "With love")}
      </div>
      {credit.show ? (
        <p className="us-maker">
          <CreditLine makeYourOwn={false} linkStyle={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: 3 }} />
        </p>
      ) : null}
    </footer>
  );

  // ---------------------------------------------------------------- the opening
  // y: where on the tall picture, in screens' hundredths; x and w in the column's
  const put = (x: number, y: number, w: number): CSSProperties => ({ left: `${x}%`, top: `calc(${y} * var(--us-sh))`, width: `${w}%` });
  const cover = (
    <div className="us-cover" {...(phase === "sealed" ? { role: "button", tabIndex: 0, "aria-label": `${[coverName, coverTitle].filter(Boolean).join(" ")}. ${openLabel}` } : { "aria-hidden": true })}>
      <div className="us-world">
        <div className="us-world__in">
          <Depth is="far" y={-24} speed={0.45} w={112} />
          <Depth is="middle" y={8} speed={0.72} w={106} />
          <Currents rows={DEEP} />
        </div>
        {/* the top of the picture is open: what shows there is the first screen's own sky, let down with it (styles.ts) */}
        <Rays />
        <Scene className="us-landing" sway={moving} />
        <Crabs />
        <div className="us-landing__bubbles">
          <Shells is="sand" />
          <Bubbles many />
        </div>
        <div className="us-title">
          <p className="us-title__over">{customValue(content, "coverLine") || "You’re invited"}</p>
          {coverName ? <p className="us-title__name" style={{ ["--n" as string]: Math.min(11.5, 125 / coverName.length).toFixed(1) } as CSSProperties}>{coverName}</p> : null}
          <p className="us-title__big">
            <Lettering text={coverTitle} />
          </p>
        </div>
      </div>
      {/* the reef, and who the guest swims up past */}
      <div className="us-layer">
        <Swimmer is="jellyfish" x={28} y={150} w={9} up={12} across={3} move="pulse" hazy />
        <Swimmer is="school" x={-12} y={105} w={52} across={-14} move="swim" flip />
        <Ledge is="garden" y={112} w={54} right>
          <Creature is="seahorse" move="hover" style={{ left: "2%", top: "-6%", width: "22%" }} flip />
        </Ledge>
        <Swimmer is="turtle" x={23} y={130} w={38} across={10} up={4} tilt={-9} move="swim" />
        <Swimmer is="turtle" x={-1} y={141} w={21} across={11} up={5} tilt={-14} move="swim" />
        <Swimmer is="squid" x={82} y={164} w={15} up={14} tilt={-6} />
        <Swimmer is="shark" x={33} y={147} w={56} across={13} move="swim" />
        <Ledge is="den" y={161} w={56}>
          <Creature is="octopus" move="bob" style={{ left: "35%", top: "2%", width: "46%" }} />
        </Ledge>
        <Swimmer is="jellyfish" x={70} y={171} w={19} up={24} across={-2} tilt={-5} move="pulse" />
        <Swimmer is="jellyfish" x={56} y={186} w={12} up={20} across={3} tilt={6} move="pulse" />
        <Swimmer is="whale" x={3} y={201} w={96} across={-6} move="swim" />
      </div>
      {/* in front of the reef: the stingray, which swims up with the guest and then off to the side, and jellyfish on their way up */}
      <div className="us-escort">
        <div className="us-escort__bed">
          <Jelly s={16} at={0.3} style={{ left: "2%", width: "12%" }} />
          <Jelly s={21} at={0.12} style={{ left: "85%", width: "9%" }} />
        </div>
        <div className="us-reef__bubbles">
          <Shells is="reef" />
          <Bubbles many />
        </div>
        <RayRise style={put(32, RISE + 54, 33)} />
      </div>
      {/* right by the guest, going past fast */}
      <div className="us-near">
        <Depth is="near" y={106} speed={1.5} w={114} />
      </div>
      <div className="us-rush">
        {RUSH.map(([x, s, d, t], i) => (
          <i key={i} style={{ left: `${x}%`, width: `calc(${s} * var(--us-vw))`, height: `calc(${s} * var(--us-vw))`, animationDelay: `${d}s`, animationDuration: `${t}s` }} />
        ))}
      </div>
      <p className="us-go">
        {openLabel}
      </p>
    </div>
  );

  const site = (
    <div ref={rootRef} className={cls} style={vars}>
      <style>{US_CSS}</style>
      <div className="us-col">
        {phase !== "open" ? cover : null}
        {phase === "sealed" && picks ? <ColorPicker value={color} onTry={setTryColor} className="us-pick--cover" /> : null}
        {hero}
        {gallery ? null : (
          <div className="us-deep">
          <div className="us-scene" aria-hidden>
            <Scene className="us-scene__img" sway={page && moving} />
            <Bubbles />
            <Shells is="page" />
          </div>
          <main className="us-main">
            {order.map((k) => pieces[k]())}
            {KEYS.map((k) => {
              const x = HIDE[k];
              return x && vis[x[0] as keyof typeof vis] === false && !(k === "rsvp" && over) ? <HiddenSection key={`h-${k}`} k={x[0]} label={x[1]} editor={E} /> : null;
            })}
          </main>
          {ending}
          </div>
        )}
      </div>
      {viewing !== null && views[viewing] ? <PhotoViewer items={views} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} scroller={scrollRef} style={VIEWER_LOOK} /> : null}
    </div>
  );
  if (!framed) return site;

  // On a computer: the phone on the right, the words and the QR code on the left (as Little Prince and Circus do)
  const scan = (
    <div className="us-desk__scan">
      {qr ? <img src={qr} alt="QR code that opens this invitation" /> : null}
      <div>
        <p className="us-desk__k">Best opened on your phone</p>
        <p className="us-desk__t">Scan the code with your camera, or explore it right here.</p>
      </div>
    </div>
  );
  return (
    <div
      className={`us-desk ${desk ? "" : "us-desk--off"} ${rose}`}
      style={desk ? ({ ["--us-ph" as string]: `${desk}px`, ["--us-pw" as string]: `${Math.round((desk * 402) / 874)}px` } as CSSProperties) : undefined}
      onWheel={(e) => {
        const box = desk && scrollRef.current?.style.overflow !== "hidden" ? scrollRef.current : null;
        if (box && !box.contains(e.target as Node)) box.scrollBy({ top: e.deltaY });
      }}
    >
      <style>{US_DESK_CSS}</style>
      {desk ? (
        <div className="us-desk__sea us-motion" aria-hidden>
          <Sky wide />
        </div>
      ) : null}
      {desk ? (
        <aside className="us-desk__aside">
          {demo || name ? <p className="us-desk__name">{demo ? "Under the Sea" : name}</p> : null}
          {demo ? (
            <>
              <p className="us-desk__d">Swim up from the sea bed to a {birthdayWord(age)} birthday above the waves.</p>
              <a className="us-desk__cta" href={inquiryLink({ service: "website", design: "semi-custom", collection: "Under the Sea", occasion: "birthday" })}>
                Have us make this
              </a>
            </>
          ) : null}
          {scan}
        </aside>
      ) : null}
      <div className="us-desk__phone">
        <div ref={scrollRef} className="us-desk__scroll">
          {site}
        </div>
      </div>
    </div>
  );
}

// The currents in the open water on the way up (art.tsx: Currents)
const DEEP = [[0, 12, 0.8], [11, 15, 0.9], [22, 11, 0.8], [33, 16, 0.95], [44, 13, 0.85]] as const;
// The rush of bubbles as the camera goes under: left %, size (hundredths of the column), when, how long
const RUSH: readonly (readonly [number, number, number, number])[] = [
  [4, 9, 0.5, 1.5], [14, 4, 0.75, 1.3], [22, 13, 0.6, 1.7], [31, 5, 0.95, 1.4], [39, 8, 0.45, 1.4], [47, 16, 0.8, 1.8], [56, 5, 0.6, 1.3], [64, 10, 1, 1.6], [72, 4, 0.5, 1.2], [79, 14, 0.7, 1.7], [88, 7, 0.9, 1.5], [94, 11, 0.55, 1.6],
  [10, 6, 1.7, 2], [34, 4, 2.1, 1.9], [58, 7, 1.9, 2.1], [84, 5, 2.4, 1.9], [20, 5, 2.9, 1.8], [70, 6, 3, 1.8],
];

// Who swims in the open water over each sheet, from the surface down: x and w in hundredths of the page's width, y the same, from the gap's top
const at = (x: number, y: number, w: number) => ({ left: `${x}%`, top: `calc(${y} * var(--us-vw))`, width: `${w}%`, ["--x"]: x, ["--w"]: w }) as CSSProperties;
const GAPS: Record<string, ReactNode> = {
  letter: (
    <>
      <Creature is="school" move="swim" className="us-school" style={at(38, 5, 50)} />
      <Creature is="seahorse" move="hover" className="us-horse" style={at(13, 9, 14)} flip />
    </>
  ),
  portrait: (
    <>
      {/* the two swim across together: the same --w, so the same pace */}
      <Creature is="clownfish" move="swim" drift="r" style={at(50, 7, 25)} />
      <Creature is="blueTang" move="swim" drift="r" style={{ ...at(22, 13, 25), width: "21%" }} />
      <Creature is="starfish" move="still" style={{ ...at(8, 24, 13), rotate: "-14deg" }} />
    </>
  ),
  dress: (
    <>
      <Creature is="turtle" move="swim" drift="r" style={at(30, 4, 36)} />
      <Creature is="turtle" move="swim" drift="r" style={at(7, 22, 20)} />
      <Creature is="squid" move="still" className="us-squirt" style={at(78, 10, 14)} />
    </>
  ),
  schedule: (
    <>
      <Creature is="dolphinSwims" move="still" drift="r" className="us-porpoise" style={at(12, 4, 50)} />
      <Creature is="tang" move="still" className="us-roam" style={at(74, 39, 14)} />
    </>
  ),
  registry: (
    <>
      <Creature is="shark" move="swim" drift="r" style={at(16, 7, 52)} />
      <Creature is="jellyfish" move="pulse" style={at(78, 9, 14)} />
    </>
  ),
  faqs: <Creature is="whale" move="swim" drift="l" style={at(13, 3, 70)} />,
  rsvp: (
    <>
      <Creature is="octopus" className="us-jet" style={at(34, 7, 32)} />
      <Creature is="urchin" move="still" className="us-urchin-go" style={at(6, 34, 14)} />
      <Creature is="clam" move="still" className="us-clap" style={at(77, 27, 17)} />
    </>
  ),
};
