import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { preload } from "react-dom";
import type { TemplateProps } from "../../engine/registry";
import type { GalleryItem } from "../../content/types";
import { usePrefersReducedMotion } from "../../engine/motion";
import { resolveEventTheme } from "../../engine/theme";
import type { BaseTemplateSettings } from "../../presentation/types";
import { CreditLine, useSiteCredit } from "../../engine/siteCredit";
import { customValue } from "../../content/custom";
import VenueLinks from "../shared/VenueLinks";
import { CashGifts, hasCashGifts } from "../shared/CashGifts";
import EntourageBlock, { entourageTitle } from "../shared/Entourage";
import { Countdown } from "../shared/Countdown";
import { PhotoSlot, withAddSlots } from "../shared/PhotoSlot";
import { photosOf, useReveal } from "../shared/reveal";
import { AddItem, Field, HiddenSection, inOrder, siteEdit } from "../shared/siteEdit";
import { ART_FIRST, ART_LATER, Frame, Piece, Rule, Shadow, Sheet } from "./art";
import { coupleNames, dateLine, eventIsOver, monogram, nameLines, timeOf, timeWords } from "./content";
import RsvpCard from "./RsvpCard";
import { LH_SECTIONS } from "./sections";
import { LIHAM_CSS } from "./styles";

/**
 * Liham (weddings, free): the invitation as a real letter, photographed from above on an oak desk.
 *  - Published page and design preview: a sealed envelope, the couple's initials pressed into the
 *    wax. A tap on the seal (or on the line under it, or any scroll) opens it: the seal pops off
 *    onto the desk, the flap folds back, the letter slides out of the pocket, the envelope is set
 *    aside and the letter unfolds. Its first page is the invitation itself; each section after it
 *    is one more page of the same cream stock, then the photos as prints and the reply card.
 *  - Builder: already open, every line editable where it is (the initials too, on the seal).
 *  - Gallery card: the sealed envelope. Reduced motion: no animation, the tap opens it at once.
 */

const OPEN_MS = 3500;
const TILTS = [-0.6, 0.5, -0.4, 0.6, -0.5, 0.4, -0.3, 0.5];
const PRINT_TILTS = [-0.7, 0.6, 0.5, -0.6, 0.7, -0.5, -0.6, 0.5];
const INSIDE_HASHES = ["#details", "#rsvp"];

type Print = { g: GalleryItem | null; i: number };
const isWide = (g: GalleryItem | null) => !!(g?.image.width && g.image.height && g.image.width > g.image.height * 1.15);
/** Prints in rows: a wide photo has a row to itself, upright ones pair up. */
function pileRows(items: (GalleryItem | null)[]): Print[][] {
  const rows: Print[][] = [];
  let wait: Print | null = null;
  items.forEach((g, i) => {
    if (isWide(g)) rows.push([{ g, i }]);
    else if (wait) {
      rows.push([wait, { g, i }]);
      wait = null;
    } else wait = { g, i };
  });
  if (wait) rows.push([wait]);
  return rows;
}

function luminance(c: string): number {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return 0.5;
  const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join("") : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Shrinks the first page's words (--fit, 0.55–1) until every block fits its half of the page. */
function useFit(deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const blocks = () => [...el.querySelectorAll<HTMLElement>(".lh-block")];
    const fits = () => blocks().every((b) => b.scrollHeight <= b.clientHeight + 1 && b.scrollWidth <= b.clientWidth + 1);
    const run = () => {
      el.style.setProperty("--fit", "1");
      if (fits()) return;
      let lo = 0.55, hi = 1;
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) / 2;
        el.style.setProperty("--fit", String(mid));
        if (fits()) lo = mid;
        else hi = mid;
      }
      el.style.setProperty("--fit", String(lo));
    };
    run();
    let live = true;
    document.fonts?.ready.then(() => live && run());
    const ro = new ResizeObserver(() => run());
    ro.observe(el);
    return () => {
      live = false;
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

function Title({ path, value, fallback, editor }: { path: string; value: string; fallback: string; editor: boolean }) {
  return (
    <>
      <Field as="h2" path={path} value={value} fallback={fallback} placeholder="" editor={editor} className="lh-title" />
      <Rule />
    </>
  );
}

export default function LihamTemplate({ content, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  const E = editorPreview;
  const full = (live || demo) && !E && !gallery;
  const credit = useSiteCredit();
  const theme = resolveEventTheme(settings);
  const reduced = usePrefersReducedMotion();
  const ed = siteEdit(E);
  const vis = settings.sectionVisibility;
  const rootRef = useRef<HTMLDivElement>(null);
  for (const href of ART_FIRST) preload(href, { as: "image", fetchPriority: "high" });
  for (const href of ART_LATER) preload(href, { as: "image", fetchPriority: "low" });

  // sealed → opening → open
  const [startOpen] = useState(() => E || (full && typeof window !== "undefined" && INSIDE_HASHES.includes(window.location.hash)) || (!full && !gallery));
  const [phase, setPhase] = useState<"closed" | "opening" | "open">(startOpen ? "open" : "closed");
  const open = useCallback(() => {
    setPhase((p) => {
      if (p !== "closed") return p;
      if (reduced) return "open";
      window.setTimeout(() => setPhase("open"), OPEN_MS);
      return "opening";
    });
  }, [reduced]);

  // while it's sealed the page holds still; any scroll or key opens it instead
  useEffect(() => {
    if (!full || phase !== "closed") return;
    const html = document.documentElement, prev = html.style.overflow;
    html.style.overflow = "hidden";
    window.scrollTo(0, 0);
    const go = () => open();
    const key = (e: KeyboardEvent) => ["ArrowDown", "PageDown", " ", "Enter"].includes(e.key) && (e.preventDefault(), open());
    let y0 = 0;
    const ts = (e: TouchEvent) => (y0 = e.touches[0]?.clientY ?? 0);
    const tm = (e: TouchEvent) => Math.abs((e.touches[0]?.clientY ?? 0) - y0) > 24 && open();
    window.addEventListener("wheel", go, { passive: true });
    window.addEventListener("keydown", key);
    window.addEventListener("touchstart", ts, { passive: true });
    window.addEventListener("touchmove", tm, { passive: true });
    return () => {
      html.style.overflow = prev;
      window.removeEventListener("wheel", go);
      window.removeEventListener("keydown", key);
      window.removeEventListener("touchstart", ts);
      window.removeEventListener("touchmove", tm);
    };
  }, [full, phase, open]);

  useEffect(() => {
    if (full && startOpen && window.location.hash === "#rsvp") {
      const t = window.setTimeout(() => document.getElementById("rsvp")?.scrollIntoView({ block: "start" }), 300);
      return () => window.clearTimeout(t);
    }
  }, [full, startOpen]);

  const names = coupleNames(content);
  const lines = nameLines(names);
  const initials = monogram(content);
  const when = dateLine(content.eventDate);
  const words = timeWords(content.eventDate);
  const venue = content.primaryLocation.name?.trim() ?? "";
  const town = customValue(content, "town") || content.primaryLocation.addressLine?.trim() || "";
  const photos = photosOf(content);
  const cover = settings.heroImage?.masterUrl ? settings.heroImage : null;
  // the photos as prints; a cover photo set in the builder goes first
  const prints: GalleryItem[] = cover && !photos.some((p) => p.image.masterUrl === cover.masterUrl) ? [{ id: "lh-cover", order: -1, image: cover }, ...photos] : photos;
  const story = (content.story ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const schedule = E ? content.schedule : [...content.schedule].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const dress = customValue(content, "dressCode");
  const swatches = (content.motifColors ?? []).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c));
  const stays = content.accommodations.filter((a) => E || a.name.trim());
  const travel = content.travelInformation.filter((t) => E || t.title.trim() || t.body.trim());
  const faqs = [...content.faqs].sort((a, b) => a.order - b.order).filter((f) => E || f.question.trim());
  const groups = (content.entourage ?? []).filter((g) => g.people.some((p) => p.trim()));
  const gifts = content.registryLinks.length > 0 || hasCashGifts(content);
  const over = !E && eventIsOver(content.eventDate);
  const showRsvp = vis.rsvp !== false;
  const cv = (k: string) => customValue(content, k);

  const fitRef = useFit([names, when, words, venue, town, cv("kicker"), cv("inviteLine"), cv("reception"), E]);
  useReveal(rootRef, full && !reduced && phase === "open", [phase, schedule.length, faqs.length]);

  // Dark palettes swap roles (a dark page colour, light ink): the paper stays light, with dark type.
  const bgDark = luminance(theme.background) < 0.3;
  const paperBase = bgDark ? `color-mix(in srgb, ${theme.ink} 22%, #fff)` : theme.background;
  const pageInk = bgDark ? theme.background : theme.ink;
  const vars = {
    ["--lh-paper" as string]: `color-mix(in srgb, ${paperBase} 88%, #fff)`,
    ["--lh-env" as string]: `color-mix(in srgb, ${paperBase} 30%, #fff)`,
    ["--lh-liner" as string]: `color-mix(in srgb, ${theme.muted} 22%, #fff)`,
    ["--lh-wax" as string]: theme.muted,
    ["--lh-page-ink" as string]: pageInk,
    ["--lh-desk-ink" as string]: `color-mix(in srgb, ${pageInk} 85%, #000)`,
    ["--lh-ink" as string]: pageInk,
    ["--lh-script" as string]: theme.displayFont,
    ["--lh-serif" as string]: theme.bodyFont,
  } as CSSProperties;

  const sealed = phase !== "open";
  const toRsvp = () => document.getElementById("rsvp")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });

  // each section is one more page of the letter, numbered from 2
  let pageNo = 1;
  const nextPage = () => ++pageNo;
  const blocks: Record<string, () => ReactNode> = {
    hostIntro: () =>
      story.length || E ? (
        <Sheet tilt={TILTS[0]} n={nextPage()} edit={ed.section("hostIntro")}>
          <Title path="custom.storyTitle" value={cv("storyTitle")} fallback="Our Story" editor={E} />
          {story.length ? (
            story.map((p, i) => <Field key={i} as="p" path={`story#${i}`} value={p} placeholder="" editor={E} multiline className="lh-text" data-reveal />)
          ) : (
            <Field as="p" path="story#0" value="" placeholder="How you met, or a note to your guests." editor={E} multiline className="lh-text" />
          )}
        </Sheet>
      ) : null,
    schedule: () =>
      schedule.length || E ? (
        <Sheet tilt={TILTS[1]} n={nextPage()} edit={ed.section("schedule")}>
          <Title path="custom.dayTitle" value={cv("dayTitle")} fallback="The Day" editor={E} />
          <ol className="lh-day" {...ed.list("schedule")}>
            {schedule.map((s) => (
              <li key={s.id} {...ed.item(s.id)} data-reveal>
                <span className="lh-day__time">{timeOf(s.startTime)}</span>
                <span className="lh-day__what">
                  <Field path="label" value={s.label} placeholder="What’s happening" editor={E} />
                  {s.description || E ? <Field as="em" path="description" value={s.description} placeholder="" editor={E} /> : null}
                </span>
              </li>
            ))}
          </ol>
          <AddItem list="schedule" label={schedule.length ? "Add to the day" : "Add the order of the day"} editor={E} />
        </Sheet>
      ) : null,
    dress: () =>
      dress || swatches.length || E ? (
        <Sheet tilt={TILTS[2]} n={nextPage()} edit={ed.section("dress")}>
          <Title path="custom.dressTitle" value={cv("dressTitle")} fallback="What to Wear" editor={E} />
          <Field as="p" path="custom.dressCode" value={dress} placeholder="Formal, in cream and deep red." editor={E} multiline className="lh-text" data-reveal />
          {swatches.length ? (
            <div className="lh-swatches" data-reveal>
              {swatches.map((c) => (
                <span key={c} style={{ background: c }} />
              ))}
            </div>
          ) : null}
        </Sheet>
      ) : null,
    entourage: () =>
      groups.length ? (
        <Sheet tilt={TILTS[3]} n={nextPage()} edit={ed.section("entourage")}>
          <h2 className="lh-title">{entourageTitle(content)}</h2>
          <Rule />
          <EntourageBlock content={{ ...content, motifColors: [] }} heading={false} ink="var(--lh-page-ink)" muted="var(--lh-page-ink)" displayFont="var(--lh-serif)" bodyFont="var(--lh-serif)" />
        </Sheet>
      ) : null,
    stay: () =>
      (vis.travelInformation !== false && travel.length) || (vis.accommodations !== false && stays.length) || E ? (
        <Sheet tilt={TILTS[4]} n={nextPage()} edit={ed.section("stay", ["travelInformation", "accommodations"])}>
          <Title path="custom.stayTitle" value={cv("stayTitle")} fallback="Getting There" editor={E} />
          {vis.travelInformation !== false ? (
            <div {...ed.list("travelInformation")}>
              {travel.map((t) => (
                <div key={t.id} className="lh-item" {...ed.item(t.id)} data-reveal>
                  <Field as="p" path="title" value={t.title} placeholder="From Manila" editor={E} className="lh-item__title" />
                  <Field as="p" path="body" value={t.body} placeholder="How to get here" editor={E} multiline className="lh-text" />
                </div>
              ))}
              <AddItem list="travelInformation" label="Add travel info" editor={E} />
            </div>
          ) : null}
          {vis.accommodations !== false ? (
            <div {...ed.list("accommodations")}>
              {stays.map((a) => (
                <div key={a.id} className="lh-item" {...ed.item(a.id)} data-reveal>
                  <p className="lh-item__title">
                    {a.bookingUrl && !E ? (
                      <a href={a.bookingUrl} target="_blank" rel="noopener noreferrer">
                        {a.name}
                      </a>
                    ) : (
                      <Field path="name" value={a.name} placeholder="Where to stay" editor={E} />
                    )}
                  </p>
                  {a.addressLine || E ? <Field as="p" path="addressLine" value={a.addressLine} placeholder="Address" editor={E} className="lh-text" /> : null}
                  {a.notes || E ? <Field as="p" path="notes" value={a.notes} placeholder="A note (a rate, a code)" editor={E} className="lh-text lh-text--soft" /> : null}
                </div>
              ))}
              <AddItem list="accommodations" label="Add a place to stay" editor={E} />
            </div>
          ) : null}
        </Sheet>
      ) : null,
    registry: () =>
      gifts || E ? (
        <Sheet tilt={TILTS[5]} n={nextPage()} edit={ed.section("registry")}>
          <Title path="custom.giftTitle" value={cv("giftTitle")} fallback="Gifts" editor={E} />
          {content.cashGiftNote ? null : <Field as="p" path="custom.giftNote" value={cv("giftNote")} fallback="Your presence is the greatest gift. Should you wish to give, here’s how." placeholder="" editor={E} multiline className="lh-text" />}
          {content.registryLinks.length || E ? (
            <div className="lh-links" {...ed.list("registryLinks")}>
              {content.registryLinks.map((r) => (
                <a key={r.id} {...ed.item(r.id)} className="lh-btn lh-btn--line" href={E ? undefined : r.url || undefined} target="_blank" rel="noopener noreferrer">
                  <Field path="storeName" value={r.storeName} placeholder="Store" editor={E} />
                </a>
              ))}
              <AddItem list="registryLinks" label="Add a gift link" editor={E} />
            </div>
          ) : null}
          <CashGifts content={content} look={{ ink: "var(--lh-page-ink)", muted: "var(--lh-page-ink)", surface: "rgba(255,255,255,.5)", line: "color-mix(in srgb, var(--lh-page-ink) 22%, transparent)", bodyFont: "var(--lh-serif)", displayFont: "var(--lh-serif)", radius: 2 }} />
        </Sheet>
      ) : null,
    faqs: () =>
      faqs.length || E ? (
        <Sheet tilt={TILTS[6]} n={nextPage()} edit={ed.section("faqs")}>
          <Title path="custom.faqTitle" value={cv("faqTitle")} fallback="Good to Know" editor={E} />
          <div {...ed.list("faqs")}>
            {faqs.map((f) => (
              <div key={f.id} className="lh-item" {...ed.item(f.id)} data-reveal>
                <Field as="p" path="question" value={f.question} placeholder="A question" editor={E} className="lh-item__title" />
                <Field as="p" path="answer" value={f.answer} placeholder="The answer" editor={E} multiline className="lh-text" />
              </div>
            ))}
          </div>
          <AddItem list="faqs" label={faqs.length ? "Add a question" : "Add your first question"} editor={E} />
        </Sheet>
      ) : null,
    gallery: () =>
      prints.length || E ? (
        <section className="lh-photos" {...ed.section("gallery")}>
          <Title path="custom.photosTitle" value={cv("photosTitle")} fallback="Moments" editor={E} />
          <div className="lh-pile" {...ed.list("gallery")}>
            {pileRows(withAddSlots(prints, E, 2)).map((row, r) => (
              <div key={r} className={`lh-pile__row${row.some(({ g }) => g && (g.caption || E)) ? " has-note" : ""}`}>
                {row.map(({ g, i }) => (
                  <figure key={g?.id ?? `add-${i}`} {...(g && g.id !== "lh-cover" ? ed.item(g.id) : {})} className={`lh-pile__print${isWide(g) ? " is-wide" : ""}`} style={{ ["--tilt" as string]: `${PRINT_TILTS[i % PRINT_TILTS.length]}deg` }} data-reveal>
                    <PhotoSlot image={g?.image} editorPreview={E} className="lh-pile__photo" label="Add a photo" />
                    <figcaption className="lh-pile__cap">{g?.caption || (E && g && g.id !== "lh-cover") ? <Field path="caption" value={g?.caption} placeholder="Add a note" editor={E} /> : null}</figcaption>
                  </figure>
                ))}
              </div>
            ))}
          </div>
        </section>
      ) : null,
  };

  const border = ["none", "classic"].includes(cv("photoBorder")) ? cv("photoBorder") : "thin";
  const cls = ["lh", `lh--border-${border}`, full ? "lh--full" : "", !reduced ? "lh--motion" : "", phase === "closed" ? "is-closed" : "", phase === "opening" ? "is-opening" : "", phase === "open" ? "is-open" : "", gallery ? "lh--gallery" : ""].filter(Boolean).join(" ");
  const [a, b] = initials.split("&");
  const openText = cv("openText") || "Tap the seal to open";

  return (
    <div ref={rootRef} className={cls} style={vars}>
      <style>{LIHAM_CSS}</style>

      <header className="lh-hero">
        <div className="lh-stage" onClick={sealed && phase === "closed" ? open : undefined}>
          {/* the envelope, layer by layer (the letter slides out between them) */}
          <Frame group="env" className="lh-env lh-env--sh">
            <Shadow name="env_sh" />
          </Frame>
          <Frame group="env" className="lh-env lh-env--opensh">
            <Shadow name="env_open_sh" />
          </Frame>
          <Frame group="env" className="lh-env lh-env--open">
            <div className="lh-flap lh-flap--open">
              <Piece name="env_open" color="var(--lh-env)" />
            </div>
          </Frame>
          <Frame group="env" className="lh-env lh-env--front">
            <Piece name="env_front" color="var(--lh-env)" />
            <Piece name="env_liner" color="var(--lh-liner)" />
          </Frame>

          {/* the letter's first page: the invitation, folded once */}
          <div className="lh-page">
            <Frame group="page1">
              <Shadow name="page1_sh" />
            </Frame>
            <div ref={fitRef} className="lh-words">
              <div className="lh-half lh-half--bottom">
                <Frame group="page1">
                  <Piece name="page1" color="var(--lh-paper)" paper />
                </Frame>
                <div className="lh-block lh-block--bottom">
                  <Field as="p" path="custom.inviteLine" value={cv("inviteLine")} fallback={"request the pleasure of your company\nat the celebration of their marriage"} placeholder="" editor={E} multiline className="lh-invite" style={{ whiteSpace: "pre-line" }} />
                  {when || words ? (
                    <p className="lh-date" {...ed.open("dateVenue")}>
                      {when}
                      {words ? <span className="lh-time">{words}</span> : null}
                    </p>
                  ) : E ? (
                    <p className="lh-date lh-hint" {...ed.open("dateVenue")}>
                      Set your date
                    </p>
                  ) : null}
                  {venue || E ? <Field as="p" path="primaryLocation.name" value={venue} placeholder="Your venue" editor={E} className="lh-venue" /> : null}
                  {town || E ? <Field as="p" path="custom.town" value={cv("town")} fallback={town || undefined} placeholder="Town" editor={E} className="lh-town" /> : null}
                  {cv("reception") || E ? <Field as="p" path="custom.reception" value={cv("reception")} placeholder="Reception to follow" editor={E} className="lh-reception" /> : null}
                </div>
              </div>
              <div className="lh-half lh-half--top">
                <div className="lh-face">
                  <Frame group="page1">
                    <Piece name="page1" color="var(--lh-paper)" paper />
                  </Frame>
                  <div className="lh-block lh-block--top">
                    <Field as="p" path="custom.kicker" value={cv("kicker")} fallback="Together with their families" placeholder="" editor={E} className="lh-kicker" />
                    {/* the names on their own lines, "and" between (the text still reads "Bea & Paolo") */}
                    <Field as="h1" path="custom.names" value={names} placeholder="Your names" editor={E} className="lh-names">
                      {lines.length === 2 ? (
                        <>
                          <span>{lines[0]}</span> <span className="lh-names__and">and</span> <span>{lines[1]}</span>
                        </>
                      ) : (
                        names
                      )}
                    </Field>
                  </div>
                </div>
                <div className="lh-back" />
              </div>
            </div>
          </div>

          <Frame group="env" className="lh-env lh-env--flaps">
            <Shadow name="env_flaps_sh" />
            <Piece name="env_flaps" color="var(--lh-env)" />
            {/* their names, written on the back of the envelope under the seal */}
            <p className="lh-env__names" aria-hidden={!sealed}>
              {names}
            </p>
          </Frame>
          <Frame group="env" className="lh-env lh-env--top">
            <div className="lh-flap lh-flap--top">
              <Shadow name="env_top_sh" />
              <Piece name="env_top" color="var(--lh-env)" />
            </div>
          </Frame>

          {/* the wax seal, the initials pressed into it */}
          <Frame group="seal" className="lh-sealsh">
            <Shadow name="seal_sh" />
          </Frame>
          <Frame group="seal" className="lh-seal">
            <Piece name="seal" color="var(--lh-wax)" />
            {E ? (
              <Field as="p" path="custom.monogram" value={cv("monogram")} fallback={initials} placeholder="B&P" editor={E} className="lh-mono" />
            ) : (
              <p className="lh-mono" aria-hidden>
                {b !== undefined ? (
                  <>
                    {a}
                    <span className="lh-mono__amp">&amp;</span>
                    {b}
                  </>
                ) : (
                  initials
                )}
              </p>
            )}
            {full && phase === "closed" ? <button type="button" className="lh-seal__hit" onClick={open} aria-label={openText} /> : null}
          </Frame>
        </div>

        {sealed ? (
          full && phase === "closed" ? (
            <button type="button" className="lh-open" onClick={open}>
              {openText}
            </button>
          ) : null
        ) : (
          <div className="lh-under">
            <VenueLinks content={content} font="var(--lh-serif)" color="var(--lh-desk-ink)" size={15} />
            {vis.countdown !== false && content.eventDate && !over ? <Countdown iso={content.eventDate} live={full || E} prefix="lh" /> : null}
            {showRsvp && !over ? (
              <button type="button" className="lh-btn" onClick={toRsvp}>
                <Field path="custom.replyButton" value={cv("replyButton")} fallback="Kindly reply" placeholder="" editor={E} />
              </button>
            ) : null}
          </div>
        )}
      </header>

      {sealed && full ? null : (
        <main className="lh-after">
          {inOrder(LH_SECTIONS.map((x) => x.key), settings.sectionOrder).map((k) => {
            const def = LH_SECTIONS.find((x) => x.key === k)!;
            const keys = def.vis ?? [k];
            const on = keys.some((x) => (vis as Record<string, boolean | undefined>)[x] !== false);
            return <Fragment key={k}>{on ? blocks[k]() : <HiddenSection k={k} vis={keys} label={def.label} editor={E} />}</Fragment>;
          })}

          {over ? (
            <Sheet tilt={0.3} className="lh-reply">
              <h2 className="lh-title">Thank You</h2>
              <Rule />
              <Field as="p" path="custom.afterParty" value={cv("afterParty")} fallback={`Thank you for celebrating with ${names || "us"}.`} placeholder="" editor={E} className="lh-text" />
            </Sheet>
          ) : showRsvp ? (
            <RsvpCard content={content} editorPreview={E} names={names} />
          ) : (
            <HiddenSection k="rsvp" label="RSVP" editor={E} />
          )}

          <Field as="p" path="custom.closing" value={cv("closing")} fallback="With love, and with joy" placeholder="" editor={E} className="lh-closing" />
          {credit.show ? (
            <p className="lh-credit">
              <CreditLine linkStyle={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: 3 }} />
            </p>
          ) : null}
        </main>
      )}
    </div>
  );
}
