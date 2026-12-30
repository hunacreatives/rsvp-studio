import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { TemplateProps } from "../../engine/registry";
import { usePrefersReducedMotion } from "../../engine/motion";
import { resolveEventTheme } from "../../engine/theme";
import { CreditLine, useSiteCredit } from "../../engine/siteCredit";
import type { BaseTemplateSettings } from "../../presentation/types";
import { loadFontFamilies } from "../../presentation/loadFonts";
import { customValue } from "../../content/custom";
import VenueLinks from "../shared/VenueLinks";
import { CashGifts, hasCashGifts } from "../shared/CashGifts";
import EntourageBlock, { entourageTitle } from "../shared/Entourage";
import { Countdown } from "../shared/Countdown";
import { PhotoSlot, withAddSlots } from "../shared/PhotoSlot";
import { photosOf, useReveal } from "../shared/reveal";
import { AddItem, Field, HiddenSection, TimeField, inOrder, siteEdit } from "../shared/siteEdit";
import { coupleNames, dateLine, eventIsOver, nameLines, timeOf } from "../vellum/content";
import { Envelope, Flower, HeartFrame, Icon, Ribbon, WavyStripes } from "./art";
import { accentsOn, whimsicalRetroColors, textOn } from "./colors";
import { iconFor } from "./icons";
import RsvpCard from "./RsvpCard";
import { SQ_SECTIONS } from "./sections";
import { WHIMSICAL_RETRO_CSS } from "./styles";

/**
 * Whimsical Retro (weddings, free): a retro, whimsical wedding website in wavy bands of colour, with ribbons
 * that draw themselves round the frames, turning flowers and little line drawings.
 *  - Published page and design preview: a striped curtain with an envelope. A tap (or any scroll)
 *    opens it: the card comes up, then the stripes slide apart, up and down in turn.
 *  - Builder: already open, every line editable where it is. Gallery card: the first screen.
 *  - The bands take their colours in turn, whatever the host's order, so two alike never touch.
 *  - Reduced motion: no animation, the tap opens it at once.
 */

const OPEN_MS = 3450;
const STRIPES = 13;
const TILTS = [-4, 3, -2.5, 4.5, -3.5, 2];
const INSIDE_HASHES = ["#details", "#rsvp"];

type Tone = { band: string; on: string; acc: string; acc2: string };

function Band({ tone, className = "", id, edit, backdrop, flowers = true, children }: { tone: Tone; className?: string; id?: string; edit?: object; backdrop?: ReactNode; flowers?: boolean; children: ReactNode }) {
  const style = { ["--band" as string]: tone.band, ["--on" as string]: tone.on, ["--acc" as string]: tone.acc } as CSSProperties;
  return (
    <section id={id} className={`sq-band ${className}`} style={style} {...edit}>
      <div className="sq-band__bg" aria-hidden>
        {backdrop}
      </div>
      {flowers ? (
        <div className="sq-band__flowers" aria-hidden>
          <Flower kind="star" color={tone.on} size={70} />
          <Flower color={tone.acc2} middle={tone.on} size={70} />
          <Flower color={tone.acc} middle={tone.on === tone.acc ? tone.band : tone.on} size={70} />
          <Flower kind="star" color={tone.on} size={70} />
          <Flower color={tone.acc2} middle={tone.on} size={70} />
          <Flower color={tone.acc} middle={tone.on === tone.acc ? tone.band : tone.on} size={70} />
        </div>
      ) : null}
      <div className="sq-band__in">{children}</div>
    </section>
  );
}

export default function WhimsicalRetroTemplate({ content, settings, editorPreview: E = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  loadFontFamilies("whimsical-retro", ["Shrikhand"]);
  const full = (live || demo) && !E && !gallery;
  const theme = resolveEventTheme(settings);
  const credit = useSiteCredit();
  const reduced = usePrefersReducedMotion();
  const ed = siteEdit(E);
  const vis = settings.sectionVisibility as Record<string, boolean | undefined>;
  const shown = (k: string) => vis[k] !== false;
  const rootRef = useRef<HTMLDivElement>(null);

  const [startOpen] = useState(() => !full || INSIDE_HASHES.includes(window.location.hash));
  const [phase, setPhase] = useState<"closed" | "opening" | "open">(startOpen ? "open" : "closed");
  const open = useCallback(() => setPhase((p) => (p !== "closed" ? p : reduced ? "open" : "opening")), [reduced]);
  useEffect(() => {
    if (phase !== "opening") return;
    const t = window.setTimeout(() => setPhase("open"), OPEN_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  // while the curtain is up the page holds still; a scroll or a key opens it instead
  useEffect(() => {
    if (phase === "open") return;
    const html = document.documentElement, prev = html.style.overflow;
    html.style.overflow = "hidden";
    window.scrollTo(0, 0);
    const key = (e: KeyboardEvent) => ["ArrowDown", "PageDown", " ", "Enter"].includes(e.key) && (e.preventDefault(), open());
    let y0 = 0;
    const start = (e: TouchEvent) => (y0 = e.touches[0]?.clientY ?? 0);
    const move = (e: TouchEvent) => Math.abs((e.touches[0]?.clientY ?? 0) - y0) > 24 && open();
    window.addEventListener("wheel", open, { passive: true });
    window.addEventListener("keydown", key);
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    return () => {
      html.style.overflow = prev;
      window.removeEventListener("wheel", open);
      window.removeEventListener("keydown", key);
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move);
    };
  }, [phase, open]);

  useEffect(() => {
    if (!full || !startOpen || !window.location.hash) return;
    const t = window.setTimeout(() => document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "start" }), 300);
    return () => window.clearTimeout(t);
  }, [full, startOpen]);

  const cv = (k: string) => customValue(content, k);
  const names = coupleNames(content);
  const lines = nameLines(names);
  const longest = Math.max(4, ...lines.map((l) => l.length));
  const when = dateLine(content.eventDate);
  const time = content.eventDate.includes("T") && !content.eventDate.includes("T00:00") ? timeOf(content.eventDate) : "";
  const venue = content.primaryLocation.name?.trim() ?? "";
  const address = content.primaryLocation.addressLine?.trim() ?? "";

  // the photos, in order: the heart, the story, the venue, the last picture, then the prints
  const photos = photosOf(content);
  const own = settings.heroImage?.masterUrl ? settings.heroImage : null;
  const rest = photos.filter((p) => !own || p.image.masterUrl !== own.masterUrl);
  const heart = own ?? rest.shift()?.image;
  const storyPhoto = rest.shift()?.image;
  const venuePhoto = content.primaryLocation.photo?.masterUrl ? content.primaryLocation.photo : rest.shift()?.image;
  const lastPhoto = rest.shift()?.image;

  const story = (content.story ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const schedule = E ? content.schedule : [...content.schedule].sort((x, y) => x.startTime.localeCompare(y.startTime));
  const dress = cv("dressCode");
  const swatches = (content.motifColors ?? []).filter((x) => /^#[0-9a-f]{3,8}$/i.test(x));
  const groups = (content.entourage ?? []).filter((g) => E || g.people.some((p) => p.trim()));
  const stays = content.accommodations.filter((a) => E || a.name.trim());
  const travel = content.travelInformation.filter((t) => E || t.title.trim() || t.body.trim());
  const faqs = [...content.faqs].sort((x, y) => x.order - y.order).filter((f) => E || f.question.trim());
  const over = !E && eventIsOver(content.eventDate);

  useReveal(rootRef, full && !reduced && phase !== "closed", [phase === "closed", schedule.length, faqs.length]);

  const c = whimsicalRetroColors(settings.paletteId);
  const tone = (band: string): Tone => {
    const [acc, acc2] = accentsOn(band, c);
    return { band, on: textOn(band, c), acc, acc2 };
  };
  const vars = {
    ["--sq-paper" as string]: c.paper,
    ["--sq-ink" as string]: c.ink,
    ["--sq-a" as string]: c.a,
    ["--sq-b" as string]: c.b,
    ["--sq-c" as string]: c.c,
    ["--sq-on-a" as string]: textOn(c.a, c),
    ["--sq-on-c" as string]: textOn(c.c, c),
    ["--sq-script" as string]: theme.displayFont,
    ["--sq-sans" as string]: theme.bodyFont,
    ["--sq-chunk" as string]: `"Shrikhand", ${theme.displayFont}`,
    ["--len" as string]: longest,
  } as CSSProperties;

  const title = (key: string, fallback: string) => <Field as="h2" path={`custom.${key}`} value={cv(key)} fallback={fallback} placeholder="" editor={E} className="sq-title" />;
  const nameParts =
    lines.length === 2 ? (
      <>
        <span>{lines[0]}</span> <span className="sq-amp">&amp;</span> <span>{lines[1]}</span>
      </>
    ) : (
      names
    );

  // what each section has to show, and the section itself on whichever colour it lands on
  const blocks: Record<string, { has: boolean; view: (t: Tone) => ReactNode }> = {
    hostIntro: {
      has: story.length > 0,
      view: (t) => (
        <Band tone={t} edit={ed.section("hostIntro")}>
          <div className={`sq-two is-flipped${storyPhoto || E ? " has-photo" : ""}`}>
            <div className="sq-two__words" data-reveal>
              {title("storyTitle", "Our love story")}
              {story.length ? (
                story.map((p, i) => <Field key={i} as="p" path={`story#${i}`} value={p} placeholder="" editor={E} multiline className="sq-text" />)
              ) : (
                <Field as="p" path="story#0" value="" placeholder="How you met, or how the question was popped." editor={E} multiline className="sq-text" />
              )}
            </div>
            {storyPhoto || E ? (
              <div className="sq-frame" data-reveal>
                <PhotoSlot image={storyPhoto} editorPreview={E} className="sq-frame__photo" label="Add a photo" />
                <Ribbon kind="loop" size={17} inset={12} stroke={4} color={t.acc} />
                <Flower kind="star" color={t.on} size={62} style={{ left: -30, top: -26 }} />
                <Flower color={t.acc2} middle={t.on} size={54} style={{ right: -24, bottom: -20 }} />
              </div>
            ) : null}
          </div>
        </Band>
      ),
    },
    venue: {
      has: !!(when || venue),
      view: (t) => (
        <Band tone={t} id="details" edit={ed.section("venue")}>
          {venuePhoto || E ? (
            <div className="sq-oval" data-reveal>
              <PhotoSlot image={venuePhoto} editorPreview={E} className="sq-oval__photo" label="Add a photo" />
              <Ribbon shape="oval" kind="loop" size={11} inset={-9} stroke={3} color={t.on} />
              <Flower kind="star" color={t.on} size={56} style={{ right: "2%", top: "-6%" }} />
              <Flower color={t.acc} middle={t.on} size={50} style={{ left: "3%", bottom: "0%" }} />
            </div>
          ) : null}
          <div data-reveal>
            {title("venueTitle", "When and where")}
            <div className="sq-where">
              {when || E ? (
                <p className={`sq-where__date${when ? "" : " sq-hint"}`} {...ed.open("dateVenue")}>
                  {when ?? "Set your date"}
                </p>
              ) : null}
              {time ? <p {...ed.open("dateVenue")}>{time}</p> : null}
              {venue || E ? <Field as="p" path="primaryLocation.name" value={venue} placeholder="Your venue" editor={E} className="sq-sub" /> : null}
              {address || E ? <Field as="p" path="primaryLocation.addressLine" value={address} placeholder="Address" editor={E} /> : null}
              <VenueLinks content={content} font="var(--sq-sans)" color={t.on} size={16} style={{ marginTop: 10 }} />
            </div>
          </div>
        </Band>
      ),
    },
    schedule: {
      has: schedule.length > 0,
      view: (t) => (
        <Band tone={t} className="sq-band--day" flowers={false} edit={ed.section("schedule")} backdrop={<WavyStripes color={c.b} />}>
          <div className="sq-card" data-reveal>
            <span className="sq-card__bg" aria-hidden />
            <Ribbon size={15} inset={15} stroke={6} color={c.a} />
            <Flower color={c.paper} middle={c.ink} size={74} style={{ left: -18, top: -24 }} />
            <Flower color={c.a} middle={c.ink} size={60} style={{ right: -14, top: "31%" }} />
            <Flower color={c.c} middle={c.ink} size={56} style={{ left: -16, top: "63%" }} />
            <Flower color={c.paper} middle={c.ink} size={70} style={{ right: -16, bottom: -22 }} />
            {title("dayTitle", "The day")}
            <ul className="sq-day" {...ed.list("schedule")}>
              {schedule.map((s) => (
                <li key={s.id} {...ed.item(s.id)}>
                  <Icon name={iconFor(s.label)} />
                  <TimeField start={s.startTime} end={s.endTime} editor={E} className="sq-day__time" />
                  <Field as="p" path="label" value={s.label} placeholder="What’s happening" editor={E} className="sq-sub" />
                  {s.description || E ? <Field as="p" path="description" value={s.description} placeholder="A detail (optional)" editor={E} className="sq-day__note" /> : null}
                </li>
              ))}
            </ul>
            <AddItem list="schedule" label={schedule.length ? "Add to the day" : "Add the order of the day"} editor={E} style={{ marginTop: 28 }} />
          </div>
        </Band>
      ),
    },
    dress: {
      has: !!dress || swatches.length > 0,
      view: (t) => (
        <Band tone={t} edit={ed.section("dress")}>
          <div data-reveal>
            <Icon name="dress" className="sq-lead" />
            {title("dressTitle", "What to wear")}
            <Field as="p" path="custom.dressCode" value={dress} placeholder="Garden party, the more colour the better." editor={E} multiline className="sq-text" />
            {swatches.length ? (
              <div className="sq-swatches" aria-hidden>
                {swatches.map((x, i) => (
                  <Flower key={`${x}${i}`} color={x} middle={t.on} size={58} still style={{ position: "static" }} />
                ))}
              </div>
            ) : null}
          </div>
        </Band>
      ),
    },
    entourage: {
      has: groups.length > 0,
      view: (t) => (
        <Band tone={t} edit={ed.section("entourage")}>
          <div data-reveal>
            <h2 className="sq-title">{entourageTitle(content)}</h2>
            <EntourageBlock content={{ ...content, motifColors: [] }} heading={false} editor={E} ink={t.on} muted={t.on} displayFont="var(--sq-script)" bodyFont="var(--sq-sans)" />
          </div>
        </Band>
      ),
    },
    stay: {
      has: (shown("accommodations") && stays.length > 0) || (shown("travelInformation") && travel.length > 0),
      view: (t) => (
        <Band tone={t} edit={ed.section("stay", ["accommodations", "travelInformation"])}>
          <div data-reveal>
            <Icon name={stays.length && shown("accommodations") ? "suitcase" : "car"} className="sq-lead" />
            {title("stayTitle", "Rest and roam")}
          </div>
          {shown("accommodations") ? (
            <>
              <div className="sq-places" {...ed.list("accommodations")}>
                {stays.map((a) => (
                  <div key={a.id} className="sq-place" {...ed.item(a.id)} data-reveal>
                    <Field as="h3" path="name" value={a.name} placeholder="Where to stay" editor={E} className="sq-sub" />
                    {a.addressLine || E ? <Field as="p" path="addressLine" value={a.addressLine} placeholder="Address" editor={E} /> : null}
                    {a.notes || E ? <Field as="p" path="notes" value={a.notes} placeholder="A note (a rate, a code)" editor={E} multiline className="sq-small" /> : null}
                    {(a.bookingUrl || a.mapUrl) && !E ? (
                      <a className="sq-btn sq-btn--line" href={a.bookingUrl || a.mapUrl} target="_blank" rel="noopener noreferrer">
                        {a.bookingUrl ? "Book a room" : "Open in Maps"}
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
              <AddItem list="accommodations" label="Add a place to stay" editor={E} style={{ marginTop: 24 }} />
            </>
          ) : null}
          {shown("travelInformation") ? (
            <>
              <div className="sq-places" style={{ marginTop: stays.length && shown("accommodations") ? 44 : 0 }} {...ed.list("travelInformation")}>
                {travel.map((x) => (
                  <div key={x.id} className="sq-place" {...ed.item(x.id)} data-reveal>
                    <Field as="h3" path="title" value={x.title} placeholder="From Manila" editor={E} className="sq-sub" />
                    <Field as="p" path="body" value={x.body} placeholder="How to get here" editor={E} multiline />
                  </div>
                ))}
              </div>
              <AddItem list="travelInformation" label="Add travel info" editor={E} style={{ marginTop: 24 }} />
            </>
          ) : null}
        </Band>
      ),
    },
    gallery: {
      has: rest.length > 0,
      view: (t) => (
        <Band tone={t} edit={ed.section("gallery")}>
          <div data-reveal>{title("photosTitle", "Us, lately")}</div>
          <div className="sq-prints" data-reveal>
            <Ribbon kind="loop" size={19} inset={14} stroke={4.5} color={t.acc} />
            <div className="sq-prints__list" {...ed.list("gallery")}>
              {withAddSlots(rest, E, 2).map((g, i) => (
                <figure key={g?.id ?? `add-${i}`} {...(g ? ed.item(g.id) : {})} className="sq-print sq-print__turn" style={{ ["--tilt" as string]: `${TILTS[i % TILTS.length]}deg` }}>
                  <PhotoSlot image={g?.image} editorPreview={E} className="sq-print__photo" label="Add a photo" />
                  <figcaption>{g?.caption || (E && g) ? <Field path="caption" value={g?.caption} placeholder="Add a note" editor={E} /> : null}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </Band>
      ),
    },
    registry: {
      has: content.registryLinks.length > 0 || hasCashGifts(content),
      view: (t) => (
        <Band tone={t} edit={ed.section("registry")}>
          <div data-reveal>
            <Icon name="gift" className="sq-lead" />
            {title("giftTitle", "Gifts")}
            {content.cashGiftNote ? null : <Field as="p" path="custom.giftNote" value={cv("giftNote")} fallback="Having you there is the gift. If you’d still like to give something, here’s how." placeholder="" editor={E} multiline className="sq-text" />}
            <div className="sq-links" {...ed.list("registryLinks")}>
              {content.registryLinks.map((r) => (
                <a key={r.id} {...ed.item(r.id)} className="sq-btn" href={E ? undefined : r.url || undefined} target="_blank" rel="noopener noreferrer">
                  <Field path="storeName" value={r.storeName} placeholder="Store" editor={E} />
                </a>
              ))}
              <AddItem list="registryLinks" label="Add a gift link" editor={E} />
            </div>
            <CashGifts content={content} editor={E} look={{ ink: t.on, muted: t.on, surface: `color-mix(in srgb, ${t.on} 7%, transparent)`, line: `color-mix(in srgb, ${t.on} 34%, transparent)`, bodyFont: "var(--sq-sans)", displayFont: "var(--sq-sans)", radius: 22 }} />
          </div>
        </Band>
      ),
    },
    faqs: {
      has: faqs.length > 0,
      view: (t) => (
        <Band tone={t} edit={ed.section("faqs")}>
          <div data-reveal>{title("faqTitle", "Good questions")}</div>
          <div className="sq-faqs" {...ed.list("faqs")}>
            {faqs.map((f) => (
              <div key={f.id} {...ed.item(f.id)} data-reveal>
                <Field as="h3" path="question" value={f.question} placeholder="A question" editor={E} />
                <Field as="p" path="answer" value={f.answer} placeholder="The answer" editor={E} multiline />
              </div>
            ))}
          </div>
          <AddItem list="faqs" label={faqs.length ? "Add a question" : "Add your first question"} editor={E} style={{ marginTop: 26 }} />
        </Band>
      ),
    },
  };

  // Paper, the first colour, the second, and round again, skipping whatever the band before it shows.
  // The day has its own stripes (the second colour on paper).
  const cycle = [c.paper, c.a, c.b];
  let turn = 0;
  let before: string[] = [c.b];
  const nextTone = () => {
    while (before.includes(cycle[turn % 3])) turn++;
    const band = cycle[turn++ % 3];
    before = [band];
    return tone(band);
  };
  const sections = inOrder(SQ_SECTIONS.map((x) => x.key), settings.sectionOrder).map((k) => {
    const def = SQ_SECTIONS.find((x) => x.key === k)!;
    const keys = def.vis ?? [k];
    if (!keys.some(shown)) return <HiddenSection key={k} k={k} vis={keys} label={def.label} editor={E} />;
    if (!blocks[k].has && !E) return null;
    let t: Tone;
    if (k === "schedule") {
      t = tone(c.paper);
      before = [c.paper, c.b];
    } else t = nextTone();
    return <Fragment key={k}>{blocks[k].view(t)}</Fragment>;
  });
  const endTone = tone(c.a);
  const heroTone = tone(c.a), introTone = tone(c.b);
  const replyTone = tone(c.ink);
  const showCount = !!content.eventDate && !over;

  return (
    <div ref={rootRef} className="sq-root" style={vars}>
      <style>{WHIMSICAL_RETRO_CSS}</style>

      <div className={`sq${full ? " sq--full" : ""}${reduced ? "" : " sq--motion"}`} inert={phase === "closed"}>
        <header className="sq-hero" style={{ ["--band" as string]: heroTone.band, ["--on" as string]: heroTone.on, ["--acc" as string]: heroTone.acc } as CSSProperties}>
          <Flower kind="star" color={heroTone.on} size={74} style={{ left: "11%", top: "13%" }} />
          <Flower color={c.paper} middle={heroTone.on} size={84} style={{ right: "8%", top: "9%" }} />
          <Flower color={c.b} middle={heroTone.on} size={78} style={{ left: "8%", bottom: "9%" }} />
          <Flower kind="star" color={heroTone.on} size={62} style={{ right: "11%", bottom: "11%" }} />
          <Flower color={c.c} middle={heroTone.on} size={62} style={{ left: -24, top: "41%" }} />
          <Flower color={c.b} middle={heroTone.on} size={66} style={{ right: -28, top: "33%" }} />
          <Flower color={c.paper} middle={heroTone.on} size={46} style={{ left: "33%", bottom: "7.5%" }} />
          <Flower color={c.b} middle={heroTone.on} size={44} style={{ left: "45%", top: "4%" }} />
          <Flower className="is-wide" color={c.paper} middle={heroTone.on} size={72} style={{ left: "21%", top: "52%" }} />
          <Flower className="is-wide" kind="star" color={heroTone.on} size={54} style={{ right: "22%", top: "33%" }} />
          <Flower className="is-wide" color={c.c} middle={heroTone.on} size={64} style={{ right: "19%", bottom: "24%" }} />
          <Flower className="is-wide" color={c.c} middle={heroTone.on} size={56} style={{ left: "25%", top: "14%" }} />
          <Field as="p" path="custom.kicker" value={cv("kicker")} fallback="We’re getting married" placeholder="" editor={E} className="sq-hero__kicker" />
          <Field as="h1" path="custom.names" value={names} placeholder="Your names" editor={E} className={`sq-hero__names${lines.length === 2 ? "" : " is-one"}`}>
            {nameParts}
          </Field>
          <div className="sq-hero__facts">
            {when || E ? (
              <p className={when ? "" : "sq-hint"} {...ed.open("dateVenue")}>
                {when ?? "Set your date"}
              </p>
            ) : null}
            {address || venue || E ? <Field as="p" path="custom.placeLine" value={cv("placeLine")} fallback={address || venue || undefined} placeholder="The place" editor={E} className="sq-sub" /> : null}
          </div>
        </header>

        {phase === "closed" ? null : (
          <main>
            <Band tone={introTone}>
              <div className={`sq-two${heart || E ? " has-photo" : ""}`}>
                <div className="sq-two__words" data-reveal>
                  <Field
                    as="p"
                    path="custom.message"
                    value={cv("message")}
                    fallback={"You’ve been there for the big days and the ordinary ones, so this one wouldn’t be right without you.\n\nHere’s everything you need: the plan, the place, and a spot to tell us you’re coming."}
                    placeholder=""
                    editor={E}
                    multiline
                    className="sq-text"
                  />
                  <p className="sq-sign">{names}</p>
                  {shown("rsvp") && !over ? (
                    <div className="sq-links">
                      <button type="button" className="sq-btn" onClick={() => document.getElementById("rsvp")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })}>
                        <Field path="custom.replyButton" value={cv("replyButton")} fallback="Reply now" placeholder="" editor={E} />
                      </button>
                    </div>
                  ) : null}
                </div>
                {heart || E ? (
                  <div data-reveal>
                    <HeartFrame mount={introTone.on}>
                      <PhotoSlot image={heart} editorPreview={E} className="sq-heart__img" label="Add your photo" eager />
                    </HeartFrame>
                  </div>
                ) : null}
              </div>
            </Band>

            {shown("countdown") ? (
              showCount ? (
                <div className="sq-days" {...ed.section("countdown")}>
                  <div className="sq-plaque">
                    <span className="sq-plaque__bg" aria-hidden />
                    <Field as="h2" path="custom.countTitle" value={cv("countTitle")} fallback="The countdown is on" placeholder="" editor={E} className="sq-sub" />
                    <Countdown iso={content.eventDate} live={full || E} prefix="sq" />
                  </div>
                </div>
              ) : null
            ) : (
              <HiddenSection k="countdown" label="Countdown" editor={E} />
            )}

            {sections}

            {over ? (
              <Band tone={replyTone}>
                <h2 className="sq-title">Thank you</h2>
                <p className="sq-text">{cv("afterParty") || `Thank you for celebrating with ${names || "us"}.`}</p>
              </Band>
            ) : shown("rsvp") ? (
              <Band tone={replyTone} id="rsvp" edit={ed.section("rsvp")}>
                <div style={{ ["--on-acc" as string]: textOn(replyTone.acc, c) } as CSSProperties}>
                  <RsvpCard content={content} editorPreview={E} names={names} />
                </div>
              </Band>
            ) : (
              <HiddenSection k="rsvp" label="RSVP" editor={E} />
            )}

            <Band tone={endTone}>
              <div className={`sq-end${lastPhoto ? " has-photo" : ""}`} data-reveal>
                {lastPhoto ? (
                  <div className="sq-end__photo">
                    <PhotoSlot image={lastPhoto} className="sq-end__img" />
                  </div>
                ) : null}
                <div className="sq-end__words">
                  <Field as="p" path="custom.closing" value={cv("closing")} fallback="We can’t wait to celebrate with you" placeholder="" editor={E} className="sq-title" />
                  <p>{names}</p>
                </div>
              </div>
              {credit.show ? (
                <p className="sq-credit">
                  <CreditLine linkStyle={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: 3 }} />
                </p>
              ) : null}
            </Band>
          </main>
        )}
      </div>

      {phase === "open" ? null : (
        <div className={`sq-open ${phase === "opening" ? "is-opening" : reduced ? "" : "is-waiting"}`}>
          <div className="sq-open__stripes" aria-hidden>
            {Array.from({ length: STRIPES }, (_, i) => (
              <i key={i} style={{ ["--i" as string]: i } as CSSProperties} />
            ))}
          </div>
          <div className="sq-open__mid">
            <div className="sq-open__plaque">
              <span className="sq-open__bg" aria-hidden />
              <p className="sq-open__kicker">{cv("openKicker") || "You have an invitation"}</p>
              <p className="sq-open__from">from</p>
              <p className="sq-open__names">{nameParts}</p>
            </div>
            <button type="button" className="sq-open__hit" onClick={open}>
              <Envelope wax={c.ink} letters={lines.length === 2 ? `${lines[0][0]} & ${lines[1][0]}` : (names[0] ?? "")} />
              <span className="sq-open__tap">{cv("openText") || "Tap to open"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
