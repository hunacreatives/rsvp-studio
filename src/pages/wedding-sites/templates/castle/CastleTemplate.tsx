import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import type { TemplateProps } from "../../engine/registry";
import { usePrefersReducedMotion } from "../../engine/motion";
import { resolveEventTheme } from "../../engine/theme";
import type { BaseTemplateSettings } from "../../presentation/types";
import { loadFontFamilies } from "../../presentation/loadFonts";
import { CreditLine, useSiteCredit } from "../../engine/siteCredit";
import { customValue } from "../../content/custom";
import VenueLinks from "../shared/VenueLinks";
import { CashGifts, hasCashGifts } from "../shared/CashGifts";
import { Countdown } from "../shared/Countdown";
import { photosOf, useReveal } from "../shared/reveal";
import { photoFit } from "../shared/photoFit";
import { Paper, STATIONERY_CSS } from "../shared/stationery";
import { AddItem, Field, HiddenSection, TimeField, siteEdit } from "../shared/siteEdit";
import { Bow, Butterfly, Castle, Crown, CrownRule, EnvelopeBack, EnvelopeFlap, EnvelopePocket, FloralSpray, GownSketch, PortraitFrame, PortraitStandIn, Seal, Sparkle, SuitSketch, TiaraVignette, WashEdge, WatercolorDefs } from "./art";
import { dateLine, dateParts, eventIsOver, princessName, sealLetter, timeSpan } from "./content";
import { C } from "./colors";
import RsvpCard from "./RsvpCard";
import { CASTLE_CSS } from "./styles";

/**
 * Castle (a princess's first birthday, christenings): a royal fairytale told as fine stationery,
 * painted in pen and watercolour on ivory, baby pink and champagne with a little matte gold.
 *  - The opening (published page and design preview): a baby-pink envelope sealed with rose wax,
 *    a crown and her initial. A tap lifts the seal, the flap opens on its printed liner, the card
 *    rises out of the pocket, and the envelope melts away into the first page.
 *  - The first page: "Once upon a time…", her photo in a palace arch (a painted tiara until one
 *    is added), the castle behind it, her name in script, "Our little princess is turning ONE".
 *  - Then one section each, ivory and baby pink in turn: the celebration (date, time, venue,
 *    countdown), the parents' letter, royal attire (sketches and bows in her colours), the
 *    programme, gifts, good to know, the reply card, and "…happily ever after".
 *  - Gentle fades as each part arrives, a little parallax on the castle and the flowers.
 *    Builder, gallery card and reduced motion: everything rests in place, no envelope.
 */

const SCRIPT = ["Pinyon+Script"];
const OPEN_MS = 3200;
// The ribbons under Royal Attire until the host picks her motif colours: baby pink,
// champagne, ivory and mauve.
const DEFAULT_SWATCHES = ["#f3c3cd", "#e9d8bf", "#fbf1ea", "#dcb8c8"];

const DEFAULT_LETTER =
  "A year ago, our little princess arrived and turned our world into a fairytale. Every giggle, every first and every sleepy cuddle has been a gift we never knew we were waiting for.\n\nNow she is turning one, and we would be so honoured to have you with us as we celebrate her. Come as you are, bring your warmest wishes, and help us make her very first birthday a day to remember.";

/** A little parallax: [data-par] elements drift against the scroll by their factor. */
function useParallax(root: RefObject<HTMLElement | null>, on: boolean, key: string) {
  useEffect(() => {
    const el = root.current;
    if (!on || !el) return;
    const items = [...el.querySelectorAll<HTMLElement>("[data-par]")];
    let raf = 0;
    const tick = () => {
      raf = 0;
      const vh = window.innerHeight;
      for (const it of items) {
        const box = (it.parentElement ?? it).getBoundingClientRect();
        if (box.bottom < -vh || box.top > vh * 2) continue;
        const off = (box.top + box.height / 2 - vh / 2) * Number(it.dataset.par || 0);
        it.style.translate = `0 ${off.toFixed(1)}px`;
      }
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      items.forEach((it) => (it.style.translate = ""));
    };
  }, [root, on, key]);
}

export default function CastleTemplate({ content, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  const credit = useSiteCredit();
  const theme = resolveEventTheme(settings);
  loadFontFamilies("castle-script", SCRIPT);
  const reduced = usePrefersReducedMotion();
  const E = editorPreview;
  const page = live || demo;
  const moving = !reduced && !E && !gallery;
  const rootRef = useRef<HTMLDivElement>(null);
  const [boot] = useState(() => page && moving && (typeof window === "undefined" || window.location.hash !== "#rsvp"));
  const [phase, setPhase] = useState<"sealed" | "opening" | "open">(boot ? "sealed" : "open");
  const [giftsOpen, setGiftsOpen] = useState(false);
  const ed = siteEdit(E);

  const vis = settings.sectionVisibility;
  const name = princessName(content);
  const letter = sealLetter(content, name);
  const parts = dateParts(content.eventDate);
  const when = customValue(content, "dateLine") || dateLine(content.eventDate);
  const time = timeSpan(content);
  const venue = content.primaryLocation.name?.trim() ?? "";
  const address = content.primaryLocation.addressLine?.trim() ?? "";
  const photos = photosOf(content);
  const photo = settings.heroImage?.masterUrl ? settings.heroImage : photos[0]?.image;
  // her portrait: the next photo after the first page's, or the same one when there's only one
  const portrait = (settings.heroImage?.masterUrl ? photos[0]?.image : photos[1]?.image) ?? photo;
  const story = (content.story ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const schedule = [...content.schedule].sort((a, b) => a.startTime.localeCompare(b.startTime)).filter((s) => E || s.label.trim());
  const dress = customValue(content, "dressCode");
  const swatches = (content.motifColors ?? []).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)).slice(0, 6);
  const faqs = [...content.faqs].sort((a, b) => a.order - b.order).filter((f) => E || f.question.trim());
  const cash = hasCashGifts(content);
  const gifts = content.registryLinks.length > 0 || cash || !!customValue(content, "giftNote");
  const over = !E && eventIsOver(content.eventDate);

  const show = {
    letter: vis.hostIntro !== false,
    dress: vis.dress !== false && (!!dress || swatches.length > 0 || E),
    schedule: vis.schedule !== false && (schedule.length > 0 || E),
    registry: vis.registry !== false && (gifts || E),
    faqs: vis.faqs !== false && (faqs.length > 0 || E),
    rsvp: over || vis.rsvp !== false,
  };
  const order = gallery ? [] : (["details", "letter", "dress", "schedule", "registry", "faqs", "rsvp"] as const).filter((k) => k === "details" || show[k]);
  const orderKey = order.join(",");

  useReveal(rootRef, page && moving, [orderKey]);
  useParallax(rootRef, page && moving, orderKey);

  // the opening: sealed until a tap, a key, a scroll or a swipe; the page can't scroll until it's open
  useEffect(() => {
    if (phase === "open") return;
    const html = document.documentElement, prev = html.style.overflow;
    html.style.overflow = "hidden";
    window.scrollTo(0, 0);
    if (phase === "opening") {
      const t = window.setTimeout(() => setPhase("open"), OPEN_MS);
      return () => {
        window.clearTimeout(t);
        html.style.overflow = prev;
      };
    }
    const go = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Enter" && e.key !== " " && e.key !== "ArrowDown" && e.key !== "PageDown") return;
      setPhase("opening");
    };
    const evs = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    evs.forEach((ev) => window.addEventListener(ev, go, { passive: true }));
    return () => {
      evs.forEach((ev) => window.removeEventListener(ev, go));
      html.style.overflow = prev;
    };
  }, [phase]);
  useEffect(() => {
    if (live && window.location.hash === "#rsvp") setTimeout(() => document.getElementById("rsvp")?.scrollIntoView({ block: "start" }), 300);
  }, [live]);

  const longest = Math.max(4, ...name.split(/\s+/).map((w) => w.length));
  const vars = {
    ["--cs-ink" as string]: theme.ink,
    ["--cs-muted" as string]: theme.muted,
    ["--cs-display" as string]: theme.displayFont,
    ["--cs-body" as string]: theme.bodyFont,
    ["--cs-name-k" as string]: Math.min(1, 7 / longest).toFixed(3),
    ["--st-paper" as string]: "#fffdf9",
  } as CSSProperties;
  const cls = ["cs-root", `cs-${phase}`, boot ? "cs-boot" : "", moving && page ? "cs-motion" : "", gallery ? "cs-gallery" : "", E ? "cs-editor" : ""].filter(Boolean).join(" ");
  const maker = credit.show ? (
    <p className="cs-maker">
      <CreditLine linkStyle={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: 3 }} />
    </p>
  ) : null;

  const kicker = (key: string, fallback: string) => <Field as="p" className="cs-kicker" path={`custom.${key}`} value={customValue(content, key)} fallback={fallback} placeholder="" editor={E} />;
  const title = (key: string, fallback: string) => <Field as="h2" className="cs-h2" path={`custom.${key}`} value={customValue(content, key)} fallback={fallback} placeholder="" editor={E} />;
  const head = (k: [string, string], t: [string, string]) => (
    <header className="cs-head" data-reveal>
      {kicker(...k)}
      {title(...t)}
      <CrownRule />
    </header>
  );
  const section = (key: string, i: number, body: ReactNode, sec?: string, extra?: ReactNode) => {
    const wash = i % 2 === 1;
    return (
      <section key={key} id={key === "rsvp" ? "rsvp" : key === "details" ? "details" : undefined} className={`cs-sec cs-sec--${key}${wash ? " cs-sec--wash" : ""}`} {...(sec ? ed.section(sec) : {})}>
        {wash ? <WashEdge /> : null}
        {extra}
        <div className="cs-sec__in">{body}</div>
        {wash ? <WashEdge flip /> : null}
      </section>
    );
  };

  // Where her photo goes, while it's still the painted stand-in: "Add her photo" in the builder
  // (a tap opens the photo picker), "Her photo here" on the samples. Never on the published page
  // or the gallery card.
  const photoHint = (where: string) => {
    if (live || gallery) return null;
    const camera = (
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <rect x="3" y="6" width="18" height="13" rx="2.5" />
        <circle cx="12" cy="12.5" r="3.4" />
        <path d="M8.5 6l1.4-2h4.2l1.4 2" />
      </svg>
    );
    return E ? (
      <div className={`cs-photo-hint ${where}`} data-add-photo role="button" aria-label="Add her photo">
        {camera}
        Add her photo
      </div>
    ) : (
      <div className={`cs-photo-hint ${where}`} aria-hidden>
        {camera}
        Her photo here
      </div>
    );
  };

  const archHint = photo?.masterUrl ? null : photoHint("cs-photo-hint--arch");

  // ---------------------------------------------------------------- the first page
  const hero = (
    <header className="cs-hero">
      <div className="cs-hero__sky" aria-hidden>
        <Sparkle className="cs-s1" size={14} />
        <Sparkle className="cs-s2" size={9} />
        <Sparkle className="cs-s3" size={11} />
        <Sparkle className="cs-s4" size={8} />
        <Sparkle className="cs-s5" size={12} />
      </div>
      <div className="cs-hero__grid">
        <div className="cs-hero__art">
          <div className="cs-hero__castle" aria-hidden>
            <div data-par="-0.08">
              <Castle mist="#fbe9ec" />
            </div>
          </div>
          <div className="cs-arch" data-h style={{ ["--i" as string]: 1 }}>
            <Bow className="cs-arch__bow" />
            <div className="cs-arch__frame">
              <div className="cs-arch__photo">
                {photo?.masterUrl ? (
                  <img src={photo.masterUrl} alt={photo.alt || (name ? `${name}` : "")} decoding="async" fetchPriority="high" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", ...photoFit(photo, 0.5, 0.4) }} />
                ) : (
                  // While the "photo here" label shows, the arch stays a clean placeholder;
                  // the tiara only stands in once nobody is being asked for her photo.
                  archHint ?? <TiaraVignette />
                )}
              </div>
            </div>
            <FloralSpray className="cs-arch__spray cs-arch__spray--l" seed={2} />
            <FloralSpray className="cs-arch__spray cs-arch__spray--r" seed={6} />
          </div>
        </div>
        <div className="cs-hero__text">
          <Field as="p" className="cs-once" data-h style={{ ["--i" as string]: 2 }} path="custom.onceLine" value={customValue(content, "onceLine")} fallback="Once upon a time…" placeholder="" editor={E} />
          {E ? (
            <Field as="h1" className="cs-name" data-h style={{ ["--i" as string]: 3 }} path="custom.name" value={customValue(content, "name")} fallback={princessName({ ...content, custom: {} }) || undefined} placeholder="Her name" editor={E} />
          ) : (
            <h1 className="cs-name" data-h style={{ ["--i" as string]: 3 }}>
              {name}
            </h1>
          )}
          <Field as="p" className="cs-turning" data-h style={{ ["--i" as string]: 4 }} path="custom.turningLine" value={customValue(content, "turningLine")} fallback="Our little princess is turning" placeholder="" editor={E} />
          <p className="cs-one" data-h style={{ ["--i" as string]: 5 }}>
            <i aria-hidden />
            <Field path="custom.ageWord" value={customValue(content, "ageWord")} fallback="ONE" placeholder="" editor={E} />
            <i aria-hidden />
          </p>
          {when || E ? (
            <p className="cs-when" data-h style={{ ["--i" as string]: 6 }}>
              <Field path="custom.dateLine" value={customValue(content, "dateLine")} fallback={dateLine(content.eventDate) ?? undefined} placeholder="Your date (set it in Event details)" editor={E} />
            </p>
          ) : null}
          <Field as="p" className="cs-invite" data-h style={{ ["--i" as string]: 7 }} path="custom.inviteLine" value={customValue(content, "inviteLine")} fallback="Join us for a royal celebration of her very first birthday" placeholder="" editor={E} multiline />
        </div>
      </div>
      <FloralSpray className="cs-hero__corner cs-hero__corner--l" seed={9} />
      <FloralSpray className="cs-hero__corner cs-hero__corner--r" seed={12} />
      {gallery ? null : (
        <a className="cs-cue" href="#details" aria-label="To the details" data-h style={{ ["--i" as string]: 8 }}>
          <span>
            <Field path="custom.cueLabel" value={customValue(content, "cueLabel")} fallback="The celebration" placeholder="" editor={E} />
          </span>
          <i aria-hidden />
        </a>
      )}
    </header>
  );

  // ---------------------------------------------------------------- the sections
  const pieces: Record<string, (i: number) => ReactNode> = {
    details: (i) =>
      section(
        "details",
        i,
        <>
          {head(["detailsKicker", "Save the date"], ["detailsTitle", "The Royal Celebration"])}
          {vis.portrait !== false ? (
            <figure className="cs-portrait" data-reveal {...ed.section("portrait")}>
              <div className="cs-portrait__art">
                <div className="cs-portrait__photo">
                  {portrait?.masterUrl ? (
                    <img src={portrait.masterUrl} alt={portrait.alt || name} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", ...photoFit(portrait, 0.5, 0.4) }} />
                  ) : (
                    <PortraitStandIn />
                  )}
                  {!portrait?.masterUrl ? photoHint("cs-photo-hint--portrait") : null}
                </div>
                <PortraitFrame />
                <Bow className="cs-portrait__bow" />
                <FloralSpray className="cs-portrait__spray cs-portrait__spray--l" seed={51} />
                <FloralSpray className="cs-portrait__spray cs-portrait__spray--r" seed={55} />
              </div>
              <figcaption>
                <Field as="span" className="cs-kicker" path="custom.portraitLabel" value={customValue(content, "portraitLabel")} fallback="Her Royal Highness" placeholder="" editor={E} />
                <Field as="span" className="cs-portrait__name" path="custom.portraitName" value={customValue(content, "portraitName")} fallback={name ? `Princess ${name}` : undefined} placeholder="Princess …" editor={E} />
              </figcaption>
            </figure>
          ) : (
            <HiddenSection k="portrait" label="Her royal portrait" editor={E} />
          )}
          {parts ? (
            <div className="cs-cal" data-reveal>
              <p className="cs-cal__month">{parts.month}</p>
              <div className="cs-cal__row">
                <span>{parts.weekday}</span>
                <b>{parts.day}</b>
                <span>{parts.year}</span>
              </div>
              {time ? <p className="cs-cal__time">{time}</p> : null}
            </div>
          ) : E ? (
            <p className="cs-small">Set your date in Event details.</p>
          ) : null}
          {venue || address || E ? (
            <div className="cs-venue" data-reveal>
              <p className="cs-kicker cs-kicker--soft">The venue</p>
              <Field as="p" className="cs-venue__name" path="primaryLocation.name" value={venue} placeholder="Venue" editor={E} />
              <Field as="p" className="cs-p" path="primaryLocation.addressLine" value={address} placeholder="Complete address" editor={E} multiline />
              {venue || address ? (
                <div className="cs-links">
                  <VenueLinks content={content} font="var(--cs-body)" color="var(--cs-ink)" align="center" size={14} />
                </div>
              ) : null}
            </div>
          ) : null}
          {vis.countdown !== false && content.eventDate && !over ? (
            <div className="cs-countwrap" data-reveal {...ed.section("countdown")}>
              <Field as="p" className="cs-kicker cs-kicker--soft" path="custom.countLabel" value={customValue(content, "countLabel")} fallback="Until the celebration" placeholder="" editor={E} />
              <Countdown iso={content.eventDate} live={page || E} prefix="cs" />
            </div>
          ) : vis.countdown === false ? (
            <HiddenSection k="countdown" label="Countdown" editor={E} />
          ) : null}
        </>,
        undefined,
        <>
          <Butterfly className="cs-fly--a" />
          <Sparkle className="cs-deco cs-deco--a" size={10} />
          <Sparkle className="cs-deco cs-deco--b" size={13} />
        </>,
      ),
    letter: (i) =>
      section(
        "letter",
        i,
        <div className="cs-letterwrap" data-reveal>
          <Paper edge="deckle" tone="ivory" seed={3} className="cs-letter">
            <Crown className="cs-letter__crown" />
            <Field as="h2" className="cs-h2 cs-h2--small" path="custom.letterTitle" value={customValue(content, "letterTitle")} fallback="A Note from Mommy & Daddy" placeholder="" editor={E} />
            <div className="cs-letter__body">
              {story.length ? (
                story.map((p, n) => <Field key={n} as="p" className="cs-letter__p" path={`story#${n}`} value={p} placeholder="" editor={E} multiline />)
              ) : (
                <Field as="p" className="cs-letter__p" path="story" value="" fallback={DEFAULT_LETTER.split("\n\n")[0]} placeholder="" editor={E} multiline />
              )}
              {!story.length && !E ? <p className="cs-letter__p">{DEFAULT_LETTER.split("\n\n")[1]}</p> : null}
            </div>
            <Field as="p" className="cs-sign" path="custom.letterSign" value={customValue(content, "letterSign")} fallback="With all our love, Mommy & Daddy" placeholder="" editor={E} />
          </Paper>
        </div>,
        "hostIntro",
        <>
          <div className="cs-sec__flora cs-sec__flora--l" aria-hidden>
            <div data-par="0.05">
              <FloralSpray seed={14} />
            </div>
          </div>
          <Butterfly className="cs-fly--b" />
          <Butterfly className="cs-fly--c" tint={C.champagne} />
        </>,
      ),
    dress: (i) =>
      section(
        "dress",
        i,
        <>
          {head(["dressKicker", "Dress code"], ["dressTitle", "Royal Attire"])}
          <Field as="p" className="cs-p cs-p--lead" path="custom.dressCode" value={dress} placeholder="Garden party. Princesses in tulle and soft pastels, princes in light suits or polos." editor={E} multiline data-reveal />
          <div className="cs-looks" data-reveal>
            <figure>
              <GownSketch tint={swatches[0] ?? C.pinkDp} />
              <Field as="figcaption" path="custom.dressLadies" value={customValue(content, "dressLadies")} fallback="Princesses & ladies" placeholder="" editor={E} />
            </figure>
            <figure>
              <SuitSketch tint={swatches[1] ?? C.champagne} />
              <Field as="figcaption" path="custom.dressGents" value={customValue(content, "dressGents")} fallback="Princes & gentlemen" placeholder="" editor={E} />
            </figure>
          </div>
          <div className="cs-palette" data-reveal>
            {/* Her colours as ribbons: the host's motif colours, else the design's own. In the
                builder a tap on them opens the colour picker (Entourage & motif). */}
            <div className={`cs-palette__bows${E ? " cs-palette__bows--edit" : ""}`} {...ed.open("entourage")} title={E ? "Choose her colours" : undefined}>
              {(swatches.length ? swatches : DEFAULT_SWATCHES).map((c, n) => (
                <Bow key={`${c}${n}`} tint={c} />
              ))}
            </div>
            <Field as="p" className="cs-kicker cs-kicker--soft" path="custom.swatchLabel" value={customValue(content, "swatchLabel")} fallback="Her royal colours" placeholder="" editor={E} />
            {E ? (
              <p className="cs-small" {...ed.open("entourage")}>
                {swatches.length ? "Tap the ribbons to change her colours." : "These are the design’s colours. Tap the ribbons to choose her own."}
              </p>
            ) : null}
          </div>
        </>,
        "dress",
      ),
    schedule: (i) =>
      section(
        "schedule",
        i,
        <>
          {head(["programKicker", "The order of the day"], ["programTitle", "The Royal Programme"])}
          <ol className="cs-prog" {...ed.list("schedule")}>
            {schedule.map((s) => (
              <li key={s.id} {...ed.item(s.id)} data-reveal>
                <span className="cs-prog__dot" aria-hidden>
                  <Sparkle size={12} />
                </span>
                <TimeField className="cs-prog__time" start={s.startTime} end={s.endTime} editor={E} />
                <Field as="b" className="cs-prog__what" path="label" value={s.label} placeholder="What’s happening" editor={E} />
                {s.description || E ? <Field as="p" className="cs-prog__note" path="description" value={s.description} placeholder="A note (optional)" editor={E} multiline /> : null}
              </li>
            ))}
          </ol>
          <AddItem list="schedule" label={schedule.length ? "Add to the programme" : "Add the programme"} editor={E} />
        </>,
        "schedule",
        <div className="cs-sec__flora cs-sec__flora--r" aria-hidden>
          <div data-par="0.05">
            <FloralSpray seed={21} />
          </div>
        </div>,
      ),
    registry: (i) =>
      section(
        "registry",
        i,
        <>
          {head(["giftKicker", "With gratitude"], ["giftTitle", "Royal Wishes"])}
          <Field as="p" className="cs-p cs-p--lead" path="custom.giftNote" value={customValue(content, "giftNote")} fallback={content.cashGiftNote?.trim() || "Your presence is the most precious gift. Should you wish to bless her further, a gift towards her little treasure chest would be warmly received."} placeholder="" editor={E} multiline data-reveal />
          {content.registryLinks.length ? (
            <div className="cs-btns" data-reveal>
              {content.registryLinks.map((r) => (
                <a key={r.id} className="cs-btn cs-btn--line" href={r.url || undefined} target="_blank" rel="noopener noreferrer">
                  {r.storeName}
                </a>
              ))}
            </div>
          ) : null}
          {cash || E ? (
            giftsOpen || E ? (
              <div className="cs-cash" data-reveal>
                <CashGifts content={{ ...content, cashGiftNote: "" }} editor={E} look={{ ink: "var(--cs-ink)", muted: "var(--cs-muted)", surface: "rgba(255,253,249,0.85)", line: "rgba(168,134,90,0.35)", bodyFont: "var(--cs-body)", displayFont: "var(--cs-display)", radius: 14 }} />
              </div>
            ) : (
              <div className="cs-btns" data-reveal>
                <button type="button" className="cs-btn cs-btn--line" onClick={() => setGiftsOpen(true)}>
                  <Field path="custom.giftButton" value={customValue(content, "giftButton")} fallback="View gift details" placeholder="" editor={E} />
                </button>
              </div>
            )
          ) : null}
        </>,
        "registry",
      ),
    faqs: (i) =>
      section(
        "faqs",
        i,
        <>
          {head(["faqKicker", "Before you come"], ["faqTitle", "Good to Know"])}
          <div className="cs-faqs" {...ed.list("faqs")}>
            {faqs.map((f) => (
              <div key={f.id} className="cs-faq" {...ed.item(f.id)} data-reveal>
                <Field as="b" path="question" value={f.question} placeholder="A question" editor={E} />
                <Field as="p" className="cs-p" path="answer" value={f.answer} placeholder="The answer" editor={E} multiline />
              </div>
            ))}
          </div>
          <AddItem list="faqs" label="Add a question" editor={E} />
        </>,
        "faqs",
      ),
    rsvp: (i) =>
      section(
        "rsvp",
        i,
        over ? (
          <>
            {head(["rsvpKicker", "With thanks"], ["afterTitle", "Thank You"])}
            <p className="cs-p cs-p--lead">{customValue(content, "afterParty") || `Thank you for celebrating ${name ? `${name}’s` : "her"} first birthday with us.`}</p>
          </>
        ) : (
          <>
            {head(["rsvpKicker", "Kindly reply"], ["rsvpTitle", "Will You Join Us?"])}
            <div className="cs-replywrap" data-reveal>
              <Paper edge="deckle" tone="ivory" seed={7} className="cs-replycard">
                <RsvpCard content={content} editorPreview={E} name={name} />
              </Paper>
            </div>
          </>
        ),
        over ? undefined : "rsvp",
        <>
          <Butterfly className="cs-fly--d" />
          <Sparkle className="cs-deco cs-deco--c" size={11} />
        </>,
      ),
  };

  const hidden: Record<string, ReactNode> = {
    letter: vis.hostIntro === false ? <HiddenSection key="h-letter" k="hostIntro" label="A note from Mommy & Daddy" editor={E} /> : null,
    dress: vis.dress === false ? <HiddenSection key="h-dress" k="dress" label="Royal attire" editor={E} /> : null,
    schedule: vis.schedule === false ? <HiddenSection key="h-schedule" k="schedule" label="The programme" editor={E} /> : null,
    registry: vis.registry === false ? <HiddenSection key="h-registry" k="registry" label="Gifts" editor={E} /> : null,
    faqs: vis.faqs === false ? <HiddenSection key="h-faqs" k="faqs" label="Good to know" editor={E} /> : null,
    rsvp: vis.rsvp === false && !over ? <HiddenSection key="h-rsvp" k="rsvp" label="RSVP" editor={E} /> : null,
  };

  // ---------------------------------------------------------------- the end
  const ending = gallery ? null : (
    <footer className="cs-end">
      <div className="cs-end__sky" aria-hidden>
        <Sparkle className="cs-e1" size={12} />
        <Sparkle className="cs-e2" size={8} />
        <Sparkle className="cs-e3" size={10} />
        <Sparkle className="cs-e4" size={7} />
        <Sparkle className="cs-e5" size={13} />
        <Sparkle className="cs-e6" size={9} />
      </div>
      <div className="cs-end__words" data-reveal>
        <Field as="p" className="cs-end__line" path="custom.closingLine" value={customValue(content, "closingLine")} fallback="…and they lived happily ever after." placeholder="" editor={E} />
        <Field as="p" className="cs-p" path="custom.closingNote" value={customValue(content, "closingNote")} fallback="Thank you for being part of her story. Your love and wishes make her first chapter all the more magical." placeholder="" editor={E} multiline />
        <Field as="p" className="cs-sign" path="custom.closingSign" value={customValue(content, "closingSign")} fallback={name ? `With love, ${name}` : "With love"} placeholder="" editor={E} />
      </div>
      <div className="cs-end__art" aria-hidden>
        <div className="cs-end__castle">
          <div data-par="-0.06">
            <Castle mist="#f3d6de" />
          </div>
        </div>
        <FloralSpray className="cs-end__spray cs-end__spray--l" seed={31} />
        <FloralSpray className="cs-end__spray cs-end__spray--r" seed={35} />
        <Butterfly className="cs-fly--e" />
      </div>
      {maker ? <div className="cs-end__maker">{maker}</div> : null}
    </footer>
  );

  return (
    <div ref={rootRef} className={cls} style={vars}>
      <style>{STATIONERY_CSS}</style>
      <style>{CASTLE_CSS}</style>
      <WatercolorDefs />
      {phase !== "open" ? (
        <div className="cs-cover" aria-label={customValue(content, "openLabel") || "Tap the seal to open"} role="button" tabIndex={0}>
          <div className="cs-cover__fl cs-cover__fl--tl" aria-hidden>
            <FloralSpray seed={41} />
          </div>
          <div className="cs-cover__fl cs-cover__fl--br" aria-hidden>
            <FloralSpray seed={44} />
          </div>
          <Sparkle className="cs-c1" size={12} />
          <Sparkle className="cs-c2" size={9} />
          <Sparkle className="cs-c3" size={14} />
          <div className="cs-cover__in">
            <Crown className="cs-cover__crown" />
            <p className="cs-cover__kicker">{customValue(content, "coverLine") || "A Royal Invitation"}</p>
            <div className="cs-env" aria-hidden>
              <div className="cs-env__back">
                <EnvelopeBack />
              </div>
              <div className="cs-env__card">
                <Crown className="cs-mini__crown" />
                <p className="cs-mini__once">{customValue(content, "onceLine") || "Once upon a time…"}</p>
                {name ? <p className="cs-mini__name">{name}</p> : null}
              </div>
              <div className="cs-env__pocket">
                <EnvelopePocket />
              </div>
              <div className="cs-env__flap">
                <EnvelopeFlap />
              </div>
              <div className="cs-env__seal">
                <Seal letter={letter} />
              </div>
            </div>
            <p className="cs-cover__go">{customValue(content, "openLabel") || "Tap the seal to open"}</p>
          </div>
        </div>
      ) : null}
      {hero}
      {gallery ? null : (
        <main className="cs-main">
          {order.map((k, i) => (
            <div key={k} className="cs-slot">
              {pieces[k](i)}
            </div>
          ))}
          {(["letter", "dress", "schedule", "registry", "faqs", "rsvp"] as const).map((k) => (order.includes(k) ? null : hidden[k]))}
        </main>
      )}
      {ending}
    </div>
  );
}
