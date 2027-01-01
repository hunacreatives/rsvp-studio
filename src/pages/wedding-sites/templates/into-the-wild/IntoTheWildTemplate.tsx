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
import BirthdayPicker from "../shared/BirthdayPicker";
import PhotoViewer, { type ViewerItem } from "../shared/PhotoViewer";
import { ageWord, birthdayWord, MAX_STEPS, milestones } from "../shared/birthday";
import { Animal, Backdrop, Climber, Curtain, Eruption, Glade, Herd, Lava, Presents, Sky, Smoke, TintLeaf } from "./art";
import { ageOf, letterFor, MONTH_NOTES, titleFor, twoLines, YEAR_NOTES } from "./content";
import { pic } from "./pic";
import { wind } from "./wind";
import RsvpCard from "./RsvpCard";
import { IW_CSS, IW_DESK_CSS, WALK } from "./styles";

/**
 * Jungle Safari (a birthday safari, at any age): one day's walk through painted country.
 *  - The opening (published page and design preview): a misty wood behind a curtain of leaves. A tap (or Enter / Space)
 *    closes broad leaves over the whole screen, then they peel away two or three at a time from a clearing where the child’s
 *    name hangs from a bough, a small volcano smokes far off and the animals stroll by.
 *  - The invitation is the rest of the day, in three places whose scenes stay still while the page scrolls (ZONES):
 *    the morning wood (the parents' note, the photos), the plains in the afternoon (what to wear, the programme,
 *    gifts, good to know, the reply); the goodbye is back in the opening's wood. A yes sends a burst out of the savanna's sun.
 *  - Builder, gallery card and reduced motion: everything rests in place, no opening.
 */

// Ranchers: the title, the name, headings, numbers and buttons, a painted park-sign face (one weight); Baloo 2: everything else
const FONTS = ["Ranchers", "Baloo+2:wght@500;600;700;800"];
/** The walk in, tap to open page (styles.ts: .iw-cover). */
/** The leaves that close over the opening, then part on the invitation two or three at a time (`turn` 0 first, from the
 *  middle outward): which leaf (shut-1 … shut-12), where its stalk is (% across, % down), its lean, its height, turn, and
 *  1 to turn it over. Back to front: the dark thickets, then the leaves, each hiding the stalks of those above it. */
const SHUT: [leaf: number, x: number, y: number, lean: number, size: number, turn: number, over?: 1][] = [
  [11, 20, 38, -8, 122, 4], [12, 85, 41, 8, 128, 4], [12, 23, 72, -4, 122, 2], [11, 80, 71, 6, 122, 2, 1], [11, 20, 111, 0, 122, 5, 1], [12, 80, 111, 4, 122, 5],
  [7, 34, 28, 6, 84, 3], [9, 8, 26, -14, 70, 5], [3, 92, 34, -12, 92, 4], [5, 70, 34, 14, 78, 3],
  [2, 60, 66, 4, 124, 0], [1, 6, 56, 20, 104, 1], [8, 86, 74, -10, 82, 1], [10, 98, 58, -34, 64, 3],
  [4, 34, 82, 8, 82, 0], [9, 4, 82, 12, 64, 3], [3, 94, 92, -8, 96, 1, 1],
  [6, 76, 98, -6, 76, 2], [7, 92, 114, 10, 88, 4], [1, 26, 118, 14, 96, 3, 1], [5, 62, 108, -10, 62, 5, 1], [10, 0, 112, 22, 62, 5],
];
const WALK_MS = WALK * 1000;
// …and until everyone has come out to say hello: the opening is taken down only then, and they set off on their stroll
const SETTLED_MS = WALK * 1000 + 300;
const DEFAULT_SWATCHES = ["#5b8f4e", "#c9a66b", "#e58a3c", "#f3e3bd", "#7a4c2c"];
/** the page's width on a computer or tablet: the widest phones' */
const COLUMN = 430;
/** Shown as a phone on a computer (as the other semi-custom designs are): wide enough, and a mouse. */
const DESK_QUERY = "(min-width: 860px) and (hover: hover)";
/** The phone's height on a computer (402 x 874, scaled down to 92% of a shorter window); 0 when not on one. */
const deskHeight = () => (window.matchMedia(DESK_QUERY).matches ? Math.round(Math.min(874, window.innerHeight * 0.92)) : 0);

/** The way there in Google Maps: the host's own link, or directions to the venue. */
function directions({ primaryLocation: p }: TemplateProps<BaseTemplateSettings>["content"]) {
  const to = [p.name, p.addressLine].map((s) => s?.trim()).filter(Boolean).join(", ");
  return p.mapUrl || (to ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(to)}` : "");
}

/** who stands at each stop of the programme, asks each question, and fills the photos until the host adds them */
const STOPS = ["giraffe", "monkey", "lion", "elephant", "hippo", "zebra", "toucan"] as const;
const ASKING = ["zebra", "toucan", "hippo", "monkey", "giraffe"] as const;
const SAMPLES = ["lion", "monkey", "elephant", "toucan", "zebra", "giraffe", "hippo", "lion", "elephant", "monkey", "zebra"] as const;
// the photo viewer and the birthday buttons, in the invitation's paper and colours
const VIEWER_LOOK = {
  "--pv-veil": "rgba(18,44,30,.62)",
  "--pv-paper": "#fffaec",
  "--pv-art": "radial-gradient(circle at 50% 35%,#eef5d3,#a9cc7e)",
  "--pv-accent": "#b04420",
  "--pv-text": "#23402c",
  "--pv-title": '400 27px/1.1 "Ranchers",Impact,sans-serif',
  "--pv-body": '500 16px/1.4 "Baloo 2",system-ui,sans-serif',
} as CSSProperties;
const PICKER_LOOK = { "--bp-paper": "#fffaec", "--bp-ink": "var(--iw-ink)", "--bp-accent": "var(--iw-lava-dp)", "--bp-line": "rgba(35,64,44,.2)", "--bp-font": "var(--iw-body)" } as CSSProperties;

export default function IntoTheWildTemplate({ content: given, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  const credit = useSiteCredit();
  // Which birthday it is. On the sample, the buttons under the photos try another one (nothing is saved); in the
  // builder they set it (custom.age).
  const [tryAge, setTryAge] = useState<number | null>(null);
  const content = tryAge ? { ...given, custom: { ...given.custom, age: String(tryAge) } } : given;
  const age = ageOf(content);
  const letterWords = letterFor(age);
  // the photo open in the viewer (its place in `views`), or null
  const [viewing, setViewing] = useState<number | null>(null);
  // a yes was sent: counts up, so each one sets the burst off again
  const [erupted, setErupted] = useState(0);
  loadFontFamilies("into-the-wild", FONTS);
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
  const [phase, setPhase] = useState<"sealed" | "walking" | "open">(boot ? "sealed" : "open");
  const [giftsOpen, setGiftsOpen] = useState(false);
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
      .then((QR) => QR.toDataURL(window.location.href.split("#")[0], { margin: 0, width: 296, color: { dark: "#23402c", light: "#00000000" } }))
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
      if (root.clientWidth > 0) root.style.setProperty("--iw-w", `${gallery ? root.clientWidth : Math.min(COLUMN, root.clientWidth)}px`);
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
  const openLabel = customValue(content, "openLabel") || "Tap to explore";
  const typedTitle = customValue(content, "coverTitle");
  const coverTitle = typedTitle ? twoLines(typedTitle) : titleFor(age);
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


  // parts of the page well off the screen rest (data-still pauses everything in them)
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !page || !moving || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute("data-still", !e.isIntersecting)), { root: desk ? scrollRef.current : null, rootMargin: "40% 0px 40% 0px" });
    root.querySelectorAll(".iw-hero, .iw-sec, .iw-end, .iw-bg").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [page, moving, orderKey, desk]);


  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (E || gallery || phase !== "open") return;
    const box = desk ? scrollRef.current : null, on = box ?? window;
    const look = () => setScrolled((box ? box.scrollTop : window.scrollY) > 12);
    look();
    on.addEventListener("scroll", look, { passive: true });
    return () => on.removeEventListener("scroll", look);
  }, [E, gallery, phase, desk]);

  // the browser round the page (the status bar, Safari's toolbar) in its colour: the wood, then the sky
  const tone = phase === "sealed" ? "#bfe0cf" : "#5fc3cf";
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
    let t = 0, t2 = 0, asked = false, gone = false;
    const open = () => setPhase("open");
    const go = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Enter" && e.key !== " ") return;
      // the "Have us make this" link beside the phone is not a tap on the leaves
      if (e.target instanceof Element && e.target.closest("a")) return;
      if (e instanceof KeyboardEvent) e.preventDefault();
      if (asked) return;
      asked = true;
      // on a slow connection the leaves and what they open on may still be loading: wait for them, but never long
      const pics = Array.from(rootRef.current?.querySelectorAll<HTMLImageElement>(".iw-shut img,.iw-hero img") ?? []);
      const late = new Promise((done) => (t = window.setTimeout(done, 5000)));
      void Promise.race([Promise.allSettled(pics.map((i) => i.decode())), late]).then(() => {
        if (!gone) setPhase("walking");
      });
    };
    if (phase === "walking") {
      t = window.setTimeout(() => {
        held.style.overflow = prev;
        (box ?? window).addEventListener("scroll", open, { once: true, passive: true });
      }, WALK_MS);
      t2 = window.setTimeout(open, SETTLED_MS);
    }
    else {
      window.addEventListener("click", go);
      window.addEventListener("keydown", go);
    }
    return () => {
      gone = true;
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


  const longest = Math.max(4, ...name.split(/\s+/).map((w) => w.length));
  const vars = {
    ...(desk ? { ["--iw-sh" as string]: `${desk / 100}px` } : {}),
    ["--iw-name" as string]: Math.min(/\s/.test(name) ? 20 : 31, 148 / longest).toFixed(1),
  } as CSSProperties;
  const cls = ["iw-root", `iw-${phase}`, boot ? "iw-boot" : "", moving && page ? "iw-motion" : "", gallery ? "iw-gallery" : ""].filter(Boolean).join(" ");

  const text = (key: string, className: string, fallback: string, as: "p" | "h2" | "span" = "p", multiline = false) => (
    <Field as={as} className={className} path={`custom.${key}`} value={customValue(content, key)} fallback={fallback} placeholder="" editor={E} multiline={multiline} />
  );
  const head = (k: [string, string], t: [string, string]) => (
    <header className="iw-head" data-reveal>
      {text(k[0], "iw-kicker", k[1])}
      {text(t[0], "iw-h2", t[1], "h2")}
    </header>
  );
  const section = (key: string, body: ReactNode, opts: { sec?: string } = {}) => (
    <section key={key} id={key === "rsvp" ? key : undefined} className={`iw-sec iw-sec--${key}`} {...(opts.sec ? ed.section(opts.sec) : {})}>
      <div className="iw-gap" aria-hidden>{GAPS[key]}</div>
      <div className="iw-sheet">
        {(DECO[key] ?? []).map((d) => <i key={d} className={`iw-deco iw-deco--${d}`} aria-hidden />)}
        {body}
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

  // ---------------------------------------------------------------- the clearing and the name
  const hero = (
    <header className="iw-hero">
      <div className="iw-clearing" aria-hidden>
        <Sky is="day" />
        <img className="iw-clearing__back" src={pic("clearing-back")} alt="" />
        <Lava x={486} y={1120} s={330} />
        <Smoke className="iw-smoke--far" />
        <img className="iw-clearing__ground" src={pic("clearing-ground")} alt="" />
        <div className="iw-tree iw-tree--l">
          <img src={pic("tree-left")} alt="" />
          <img className="iw-wind iw-crown" src={pic("crown-left")} alt="" style={wind(180, 0, 0.3)} />
        </div>
        <div className="iw-tree iw-tree--r">
          <img src={pic("tree-right")} alt="" />
          <img className="iw-wind iw-crown" src={pic("crown-right")} alt="" style={wind(180, 1, 0.3)} />
        </div>
      </div>
      <Animal is="giraffe" walks className="iw-in iw-in--l" style={{ ["--x" as string]: -47, ["--b" as string]: 53, ["--w" as string]: 41 }} beat={1} />
      <Animal is="elephant" walks className="iw-in iw-in--r" style={{ ["--x" as string]: 7, ["--b" as string]: 53, ["--w" as string]: 43 }} beat={2.2} />
      <Animal is="lion" className="iw-in iw-in--up iw-hop" style={{ ["--x" as string]: -21, ["--b" as string]: 49, ["--w" as string]: 28 }} beat={0.4} />
      <div className="iw-bough" aria-hidden>
        <img src={pic("bough")} alt="" />
        <img className="iw-wind iw-hang iw-hang--1" src={pic("hang-1")} alt="" style={wind(180, 0.1, 1.1)} />
        <img className="iw-wind iw-hang iw-hang--2" src={pic("hang-2")} alt="" style={wind(180, 0.9, 1.1)} />
      </div>
      <div className="iw-sign">
        <img src={pic("sign")} alt="" aria-hidden />
        <img className="iw-spray iw-spray--1 iw-wind" src={pic("spray-1")} alt="" aria-hidden style={wind(0, 0.1, 0.75)} />
        <img className="iw-spray iw-spray--2 iw-wind" src={pic("spray-2")} alt="" aria-hidden style={wind(0, 0.9, 0.75)} />
        <div className="iw-sign__words">
          {text("welcomeLine", "iw-sign__over", "Our little explorer")}
          {E ? (
            <Field as="h1" className="iw-name" path="custom.name" value={customValue(content, "name")} fallback={celebrantName({ ...content, custom: {} }) || undefined} placeholder="The name" editor={E} />
          ) : (
            <h1 className="iw-name">{name}</h1>
          )}
          {text("birthdayLine", "iw-sign__under", `is turning ${ageWord(age)}!`)}
          {dateLine || customValue(content, "dateLine") || E ? (
            <Field as="p" className="iw-sign__date" path="custom.dateLine" value={customValue(content, "dateLine")} fallback={dateLine || undefined} placeholder="Your date (set it in Event details)" editor={E} />
          ) : null}
          {venue || customValue(content, "placeLine") || E ? (
            <Field as="p" className="iw-sign__place" path="custom.placeLine" value={customValue(content, "placeLine")} fallback={venue || undefined} placeholder="Your venue" editor={E} />
          ) : null}
        </div>
      </div>
      <div className="iw-hero__foot">
        {!over && !gallery && (vis.rsvp !== false || way) ? (
          <div className="iw-boards">
            {vis.rsvp !== false ? (
              <a className="iw-board" href="#rsvp">
                <Field path="custom.heroButton" value={customValue(content, "heroButton")} fallback="Join the pack" placeholder="" editor={E} />
              </a>
            ) : null}
            {way ? (
              <a className="iw-board iw-board--way" href={way} target="_blank" rel="noopener noreferrer" aria-label="Directions in Google Maps">
                <Field path="custom.mapButton" value={customValue(content, "mapButton")} fallback="Get directions" placeholder="" editor={E} />
              </a>
            ) : null}
          </div>
        ) : null}
        {gallery ? null : vis.countdown !== false && content.eventDate && !over ? (
          <div className="iw-until" {...ed.section("countdown")}>
            {text("countLabel", "iw-until__line", "The adventure begins in")}
            <Countdown iso={content.eventDate} live={page || E} prefix="iw" />
          </div>
        ) : vis.countdown === false ? (
          <HiddenSection k="countdown" label="Countdown" editor={E} />
        ) : null}
      </div>
    </header>
  );

  // "Scroll down", at the foot of the first screen: gone as soon as the page moves, back again at its top
  const cue =
    !E && !gallery && order.length ? (
      <div className={`iw-cue ${scrolled || phase !== "open" ? "iw-cue--off" : ""}`}>
        <button type="button" tabIndex={scrolled || phase !== "open" ? -1 : 0} aria-hidden={scrolled || phase !== "open"} onClick={() => ((desk ? scrollRef.current : null) ?? window).scrollTo({ top: rootRef.current?.querySelector<HTMLElement>(".iw-hero")?.offsetHeight ?? 0, behavior: moving ? "smooth" : "auto" })}>
          Scroll down
          <svg viewBox="0 0 20 14" aria-hidden>
            <path d="M3 3L10 10.5L17 3" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    ) : null;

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
        : SAMPLES.slice(0, marks.length).map((k, n) => ({ id: k, src: pic(`${k}-face`), alt: "", title: marks[n].label, text: marks[n].note, art: true }));
  const star = photos.find((p) => p.image.masterUrl === photo?.masterUrl);
  const starAt = !E && !gallery && photo?.masterUrl ? views.length : -1;
  if (photo?.masterUrl && starAt >= 0) views.push({ id: "star", src: photo.masterUrl, alt: photo.alt || name, title: star?.caption?.trim() || customValue(content, "portraitName") || name || "The Birthday Star", text: star?.back?.trim() });
  const starPhoto = photo?.masterUrl ? (
    <img src={photo.masterUrl} alt={photo.alt || name} loading="lazy" decoding="async" style={photoFit(photo, 0.5, 0.4)} />
  ) : (
    <img className="iw-star__art" src={pic("lion-face")} alt="" aria-hidden loading="lazy" />
  );
  const step = (key: string, inside: ReactNode, caption: string, view?: number) => (
    <figure key={key}>
      {view === undefined ? (
        <span className="iw-print">{inside}</span>
      ) : (
        <button type="button" aria-haspopup="dialog" aria-label={caption ? `Open the photo: ${caption}` : "Open the photo"} onClick={() => setViewing(view)}>
          <span className="iw-print">{inside}</span>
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
            <figure key={`add${k}`} className="iw-prints__add" data-add-photo role="button" aria-label={`Add a photo${label ? `: ${label}` : ""}`}>
              <span className="iw-print">
                <span>+ Add</span>
              </span>
              <figcaption>{label}</figcaption>
            </figure>
          );
        }),
        ...(!E && !live && !album.length ? SAMPLES.slice(0, marks.length).map((k, n) => step(`${k}${n}`, <img className="iw-print__art" src={pic(`${k}-face`)} alt="" loading="lazy" />, labelOf(n), n)) : []),
      ];
  // which birthday it is: the host sets it in the builder, a visitor tries it on the sample
  const picker = picks ? <BirthdayPicker age={age} edit={E ? (n) => `custom.age=${n === 1 ? "" : n}` : undefined} onTry={setTryAge} style={PICKER_LOOK} /> : null;

  // the reply is in: back up to the thank-you, with the sun over it, which throws out a burst for a yes
  const sent = (yes: boolean) => {
    document.getElementById("rsvp")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    if (yes) window.setTimeout(() => setErupted((n) => n + 1), reduced ? 0 : 450);
  };

  // ---------------------------------------------------------------- the sheets
  const pieces: Record<(typeof KEYS)[number], () => ReactNode> = {
    letter: () =>
      section(
        "letter",
        <>
          {head(["letterKicker", "News from base camp"], ["letterTitle", "A Note from Daddy & Mommy"])}
          <div className="iw-letter" data-reveal>
            {/* one list, empty or not: the first paragraph stays the same field while it's being typed */}
            {(story.length ? story : [""]).map((p, n) => (
              <Field key={n} as="p" className="iw-p" path={story.length ? `story#${n}` : "story"} value={p} fallback={story.length ? undefined : letterWords[0]} placeholder="" editor={E} multiline />
            ))}
            {!story.length && !E ? <p className="iw-p">{letterWords[1]}</p> : null}
          </div>
          {/* signed on two lines, broken after the first comma ("With love," / "Daddy & Mommy"); as typed in the builder */}
          {E ? text("letterSign", "iw-signed", "With love, Daddy & Mommy") : <p className="iw-signed">{sign.map((l) => <span key={l}>{l}</span>)}</p>}
        </>,
        { sec: "hostIntro" },
      ),
    portrait: () =>
      section(
        "portrait",
        <>
          {head(["portraitKicker", "Spotted in the wild"], ["portraitTitle", "The Birthday Star"])}
          <div className="iw-star" data-reveal>
            {starAt >= 0 ? (
              <button type="button" aria-haspopup="dialog" aria-label={`Open the photo: ${views[starAt].title}`} onClick={() => setViewing(starAt)}>
                {starPhoto}
              </button>
            ) : (
              <span className="iw-star__pic">{starPhoto}</span>
            )}
            <img className="iw-star__wreath" src={pic("wreath")} alt="" aria-hidden />
            {photo?.masterUrl || gallery || live ? null : (
              <div className="iw-star__hint" {...(E ? { "data-add-photo": true, role: "button", "aria-label": "Add a photo" } : { "aria-hidden": true })}>
                {camera} {E ? "Add a photo" : "Your photo here"}
              </div>
            )}
          </div>
          {name || customValue(content, "portraitName") || E ? <Field as="p" className="iw-star__name" path="custom.portraitName" value={customValue(content, "portraitName")} fallback={name || undefined} placeholder="Name" editor={E} /> : null}
          {vis.milestones !== false ? (
            steps.length || picker ? (
              <div className="iw-grow" {...ed.section("milestones")}>
                {text("albumLine", "iw-grow__line", "Watch me grow")}
                <div className="iw-prints">{steps}</div>
                {picker}
              </div>
            ) : null
          ) : (
            <HiddenSection k="milestones" label="Milestone photos" editor={E} />
          )}
        </>,
        { sec: "portrait" },
      ),
    dress: () =>
      section(
        "dress",
        <>
          {head(["dressKicker", "Dress code"], ["dressTitle", "What to Wear"])}
          <div className="iw-kit" aria-hidden data-reveal>
            <img src={pic("binoculars")} alt="" loading="lazy" />
            <img src={pic("shirt")} alt="" loading="lazy" />
            <img src={pic("hat")} alt="" loading="lazy" />
          </div>
          <Field as="p" className="iw-p iw-p--lead" path="custom.dressCode" value={dress} placeholder="Safari casual in greens, khaki and sunny yellow. Little lions, zebras and explorers are very welcome!" editor={E} multiline data-reveal />
          <div data-reveal>
            <div className="iw-tints" {...ed.open("entourage")} title={E ? "Choose the suggested colors" : undefined}>
              {(swatches.length ? swatches : DEFAULT_SWATCHES).map((c, n) => (
                <TintLeaf key={`${c}${n}`} color={c} />
              ))}
            </div>
            {text("swatchLabel", "iw-kicker", "Suggested colors")}
            {E ? <p className="iw-small" {...ed.open("entourage")}>Tap the leaves to choose the colors.</p> : null}
          </div>
        </>,
        { sec: "dress" },
      ),
    schedule: () =>
      section(
        "schedule",
        <>
          {head(["programKicker", "Follow the trail"], ["programTitle", "The Program"])}
          <ol className="iw-prog" {...ed.list("schedule")}>
            {schedule.map((s, n) => (
              <li key={s.id} {...ed.item(s.id)} data-reveal>
                <img className="iw-prog__who" src={pic(`${STOPS[n % STOPS.length]}-face`)} alt="" loading="lazy" />
                <div>
                  <TimeField className="iw-prog__time" start={s.startTime} end={s.endTime} editor={E} />
                  <Field as="b" path="label" value={s.label} placeholder="What’s happening" editor={E} />
                  {s.description || E ? <Field as="p" className="iw-prog__note" path="description" value={s.description} placeholder="A note (optional)" editor={E} multiline /> : null}
                </div>
              </li>
            ))}
          </ol>
          <AddItem list="schedule" label={schedule.length ? "Add to the program" : "Add the program"} editor={E} />
        </>,
        { sec: "schedule" },
      ),
    registry: () =>
      section(
        "registry",
        <>
          {head(["giftKicker", "For our wild one"], ["giftTitle", "Gifts"])}
          <div data-reveal>
            <Presents />
          </div>
          <Field as="p" className="iw-p iw-p--lead" path="custom.giftNote" value={customValue(content, "giftNote")} fallback={content.cashGiftNote?.trim() || "Having you in our pack is the best gift of all. Should you wish to give something more, a little help for our explorer’s next adventure would be warmly received."} placeholder="" editor={E} multiline data-reveal />
          {content.registryLinks.length ? (
            <div className="iw-btns" data-reveal>
              {content.registryLinks.map((r) => (
                <a key={r.id} className="iw-btn iw-btn--line iw-btn--sm" href={r.url || undefined} target="_blank" rel="noopener noreferrer">
                  {r.storeName}
                </a>
              ))}
            </div>
          ) : null}
          {cash || E ? (
            giftsOpen || E ? (
              <div className="iw-cash" ref={cashRef} tabIndex={-1}>
                <CashGifts content={{ ...content, cashGiftNote: "" }} editor={E} look={{ ink: "var(--iw-ink)", muted: "var(--iw-soft)", surface: "#fffdf4", line: "#cbd6a8", bodyFont: "var(--iw-body)", displayFont: "var(--iw-display)", radius: 18 }} />
              </div>
            ) : (
              <div className="iw-btns" data-reveal>
                <button type="button" className="iw-btn iw-btn--line iw-btn--sm" onClick={() => setGiftsOpen(true)}>
                  <Field path="custom.giftButton" value={customValue(content, "giftButton")} fallback="See gift details" placeholder="" editor={E} />
                </button>
              </div>
            )
          ) : null}
        </>,
        { sec: "registry" },
      ),
    faqs: () =>
      section(
        "faqs",
        <>
          {head(["faqKicker", "Before you set off"], ["faqTitle", "Good to Know"])}
          <div className="iw-faqs" {...ed.list("faqs")}>
            {faqs.map((f, n) => (
              <div key={f.id} className="iw-faq" {...ed.item(f.id)} data-reveal>
                <img className="iw-faq__who" src={pic(`${ASKING[n % ASKING.length]}-face`)} alt="" loading="lazy" />
                <div className="iw-faq__says">
                  <Field as="b" path="question" value={f.question} placeholder="A question" editor={E} />
                  <Field as="p" className="iw-p" path="answer" value={f.answer} placeholder="The answer" editor={E} multiline />
                </div>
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
            <div className="iw-pass">{head(["rsvpKicker", "With thanks"], ["afterTitle", "Thank You"])}</div>
            <div className="iw-stub">
            <p className="iw-p iw-p--lead">{customValue(content, "afterParty") || `Thank you for celebrating ${name ? `${name}’s` : "this"} ${birthdayWord(age)} birthday with us.`}</p>
            </div>
          </>
        ) : (
          <>
            <div className="iw-pass">{head(["rsvpKicker", "Kindly reply"], ["rsvpTitle", "Are You Joining the Pack?"])}</div>
            <div className="iw-stub">
            <div className="iw-replywrap" data-reveal>
              <RsvpCard content={content} editorPreview={E} name={name} birthday={birthdayWord(age)} onSent={sent} />
            </div>
            </div>
          </>
        ),
        { sec: over ? undefined : "rsvp" },
      ),
  };
  const HIDE: Record<(typeof KEYS)[number], [string, string]> = {
    letter: ["hostIntro", "A note from Daddy & Mommy"],
    portrait: ["portrait", "The birthday star (photo)"],
    dress: ["dress", "What to wear"],
    schedule: ["schedule", "The program"],
    registry: ["registry", "Gifts"],
    faqs: ["faqs", "Good to know"],
    rsvp: ["rsvp", "RSVP"],
  };

  // ---------------------------------------------------------------- goodbye, back in the opening's wood
  const ending = (
    <footer className="iw-end">
      <div className="iw-end__scene" aria-hidden>
        <img className="iw-wood" src={pic("scene-jungle")} alt="" />
        <div className="iw-rays">
          <i />
          <i />
          <i />
        </div>
        <div className="iw-motes">
          {MOTES.map(([x, y, s, d], i) => (
            <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${-d}s` }} />
          ))}
        </div>
      </div>
      <div className="iw-band" aria-hidden>
        <img src={pic("band-jungle")} alt="" />
      </div>
      <div className="iw-end__words" data-reveal>
        {text("closingLine", "iw-h2 iw-end__line", "See you in the wild!")}
        {text("closingNote", "iw-p", "Thank you for being part of our little one’s big adventure.", "p", true)}
        {text("closingSign", "iw-end__sign", name ? `With love, ${name}` : "With love")}
      </div>
      <div className="iw-pack" aria-hidden>
        <Animal is="giraffe" legs style={{ left: "1%", bottom: "24%", width: "33%" }} beat={0.6} />
        <Animal is="elephant" legs style={{ right: "0%", bottom: "22%", width: "44%" }} beat={1.7} />
        <Animal is="zebra" legs style={{ left: "30%", bottom: "18%", width: "31%" }} beat={2.4} />
        <Animal is="hippo" legs style={{ right: "3%", bottom: "2%", width: "41%" }} beat={0.2} />
        <Animal is="lion" style={{ left: "8%", bottom: "0%", width: "33%" }} beat={1.2} />
      </div>
      {credit.show ? (
        <p className="iw-maker">
          <CreditLine makeYourOwn={false} linkStyle={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: 3 }} />
        </p>
      ) : null}
    </footer>
  );

  // the two places, each with its sheets; one with nothing in it isn't there
  const zones = ZONES.map((z) => {
    const keys = order.filter((k) => z.keys.includes(k));
    const hidden = E ? z.keys.filter((k) => vis[HIDE[k][0] as keyof typeof vis] === false) : [];
    const last = z.is === "savanna";
    if (!keys.length && !hidden.length && !last) return null;
    return (
      <div key={z.is} className={`iw-zone iw-zone--${z.is}${last ? " iw-zone--last" : ""}`}>
        <div className="iw-band" aria-hidden>
          {z.band === "jungle" ? <Curtain at="hedge" /> : <img className="iw-wind iw-band__under" src={pic(`under-${z.band}`)} alt="" style={wind(180, 0.5, 0.45)} />}
          <img src={pic(`band-${z.band}`)} alt="" />
        </div>
        <Backdrop is={z.is === "jungle" ? "glade" : z.is}>
          {z.is === "jungle" ? <Glade /> : null}
          {z.is === "savanna" ? (
            <>
              <Sky is="gold" />
              <Herd />
            </>
          ) : null}
        </Backdrop>
        {last && erupted && !reduced ? <Eruption key={erupted} /> : null}
        <div className="iw-stack">
          {keys.map((k) => pieces[k]())}
          {hidden.map((k) => (
            <HiddenSection key={`h-${k}`} k={HIDE[k][0]} label={HIDE[k][1]} editor={E} />
          ))}
          {last ? ending : null}
        </div>
      </div>
    );
  });

  // ---------------------------------------------------------------- the opening
  const cover = (
    <div className="iw-cover" {...(phase === "sealed" ? { role: "button", tabIndex: 0, "aria-label": `${customValue(content, "coverLine") || "You’re invited"}: ${coverTitle.join(" ")}. ${openLabel}` } : { "aria-hidden": true })}>
      <div className="iw-outside">
      <img className="iw-wood" src={pic("scene-jungle")} alt="" />
      <div className="iw-rays">
        <i />
        <i />
        <i />
      </div>
      <div className="iw-near iw-near--far">
        <Animal is="zebra" walks style={{ ["--x" as string]: -42, ["--b" as string]: 58, ["--w" as string]: 41 }} beat={1.4} />
        <Animal is="hippo" walks style={{ ["--x" as string]: -4, ["--b" as string]: 53, ["--w" as string]: 47 }} beat={0.5} />
      </div>
      <Curtain at="l" />
      <Curtain at="r" />
      <Curtain at="top" />
      <div className="iw-near">
        <div className="iw-swing iw-liana">
          <img src={pic("liana")} alt="" />
          <Animal is="monkey" beat={1.8} />
        </div>
      </div>
      <Curtain at="near" />
      <div className="iw-motes">
        {MOTES.map(([x, y, s, d], i) => (
          <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${-d}s` }} />
        ))}
      </div>
      <div className="iw-title">
        <p className="iw-title__over">{customValue(content, "coverLine") || "You’re invited"}</p>
        <p className={`iw-title__big${/[gjpqy,]/.test(coverTitle[0]) ? " iw-title__big--low" : ""}${coverTitle.length > 2 ? " iw-title__big--three" : ""}`} style={{ ["--n" as string]: Math.min(33, (coverTitle.length > 2 ? 139 : 158) / Math.max(...coverTitle.map((l) => l.length))).toFixed(1) } as CSSProperties}>
          {/* each line twice: its thick outline, then the letters with their coat on */}
          {coverTitle.map((l) => (
            <span key={l} data-line={l}>
              <b>{l}</b>
            </span>
          ))}
        </p>
      </div>
      <p className="iw-go">{openLabel}</p>
      </div>
      <div className="iw-shut">
        {SHUT.map(([leaf, x, y, lean, size, turn, over], i) => (
          <img key={i} src={pic(`shut-${leaf}`)} alt="" style={{ left: `${x}%`, top: `${y}%`, height: `calc(${size} * var(--iw-c))`, rotate: `${lean}deg`, scale: over ? "-1 1" : undefined, ["--s" as string]: x < 50 ? -1 : 1, ["--t" as string]: turn } as CSSProperties} />
        ))}
      </div>
    </div>
  );

  const site = (
    <div ref={rootRef} className={cls} style={vars}>
      <style>{IW_CSS}</style>
      <div className="iw-col">
        {phase !== "open" ? cover : null}
        {hero}
        {cue}
        {gallery ? null : <main className="iw-deep">{zones}</main>}
      </div>
      {viewing !== null && views[viewing] ? <PhotoViewer items={views} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} scroller={scrollRef} style={VIEWER_LOOK} /> : null}
    </div>
  );
  if (!framed) return site;

  // On a computer: the phone on the right, the words and the QR code on the left (as the other semi-custom designs do)
  return (
    <div
      className={`iw-desk ${desk ? "" : "iw-desk--off"}`}
      style={desk ? ({ ["--iw-ph" as string]: `${desk}px`, ["--iw-pw" as string]: `${Math.round((desk * 402) / 874)}px` } as CSSProperties) : undefined}
      onWheel={(e) => {
        const box = desk && scrollRef.current?.style.overflow !== "hidden" ? scrollRef.current : null;
        if (box && !box.contains(e.target as Node)) box.scrollBy({ top: e.deltaY });
      }}
    >
      <style>{IW_DESK_CSS}</style>
      {desk ? (
        <div className="iw-desk__wild" aria-hidden>
          <Curtain at="l" className="iw-desk__l" />
          <Curtain at="r" className="iw-desk__r" />
        </div>
      ) : null}
      {desk ? (
        <aside className="iw-desk__aside">
          {demo || name ? <p className="iw-desk__name">{demo ? "Jungle Safari" : name}</p> : null}
          {demo ? (
            <>
              <p className="iw-desk__d">A walk through the jungle and out on safari, for birthdays of all ages.</p>
              <a className="iw-desk__cta" href={inquiryLink({ service: "website", design: "semi-custom", collection: "Jungle Safari", occasion: "birthday" })}>
                Have us make this
              </a>
            </>
          ) : null}
          <div className="iw-desk__scan">
            {qr ? <img src={qr} alt="QR code that opens this invitation" /> : null}
            <div>
              <p className="iw-desk__k">Best opened on your phone</p>
              <p className="iw-desk__t">Scan the code with your camera, or explore it right here.</p>
            </div>
          </div>
        </aside>
      ) : null}
      <div className="iw-desk__phone">
        <div ref={scrollRef} className="iw-desk__scroll">
          {site}
        </div>
      </div>
    </div>
  );
}

// The places the day goes through, the sheets in each, and what grows over the seam where it begins
const ZONES: { is: string; band: string; keys: string[] & readonly ("letter" | "portrait" | "dress" | "schedule" | "registry" | "faqs" | "rsvp")[] }[] = [
  { is: "jungle", band: "jungle", keys: ["letter", "portrait"] },
  { is: "savanna", band: "savanna", keys: ["dress", "schedule", "registry", "faqs", "rsvp"] },
];

// Specks of light in the wood: left %, top %, size, when
const MOTES = [[14, 34, 5, 0], [31, 56, 4, 2.2], [46, 47, 6, 4.1], [58, 61, 4, 1.1], [70, 38, 5, 3.3], [83, 52, 4, 5.2], [24, 70, 5, 3.9], [64, 73, 5, 0.6], [40, 82, 4, 2.8], [88, 68, 5, 1.7]] as const;

// Who is over each sheet in the wood (on the plains the animals are out in the scene itself: Herd in art.tsx)
const on = (left: number, width: number, down = 0): CSSProperties => ({ left: `${left}%`, width: `${width}%`, bottom: `calc(${-down} * var(--iw-vw))` });
// what lies on each sheet, under its words (styles.ts): the journal's rings, the board's page and pins, the bag's straps…
const DECO: Record<string, string[]> = {
  letter: ["page", "pin", "pin2", "spray", "spray2"],
  portrait: ["rings"],
  dress: ["handle", "strap", "strap2"],
  schedule: ["compass", "trail"],
  registry: ["stamp", "mark"],
  faqs: ["glow", "lights", "cane", "cane2"],
  rsvp: ["inside", "flap", "flap2", "tent", "foot"],
};
const GAPS: Record<string, ReactNode> = {
  // two toucans facing each other, the second (a little bigger) seen in a mirror; it sets off once the first is home
  letter: (
    <>
      <Animal is="toucan" style={on(64, 25, 4.4)} beat={0.5} />
      <div className="iw-mirror">
        <Animal is="toucan" style={{ ...on(62, 30, 5.2), ["--wait" as string]: "6.5s" }} beat={2.1} />
      </div>
    </>
  ),
  portrait: (
    // two monkeys: one dangles by an arm, the other climbs over to it on all fours and back
    <>
      <Climber id={1} far />
      <img className="iw-gap__bough" src={pic("branch")} alt="" />
      <Climber id={1} />
      <div className="iw-mirror">
        <Climber id={2} />
      </div>
    </>
  ),
};
