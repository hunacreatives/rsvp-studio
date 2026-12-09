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
import { ART, ART_FILES, Insert, Lit, Rule, Shadow, box } from "./art";
import { coupleNames, dateLine, eventIsOver, nameLines, timeOf, timeWords } from "./content";
import RsvpCard from "./RsvpCard";
import { VL_SECTIONS } from "./sections";
import { VELLUM_CSS } from "./styles";

/**
 * Vellum (weddings, free): the invitation photographed from above, on a linen tablecloth. A
 * cotton card with torn (deckled) edges lies under a frosted vellum jacket, tied with a silk
 * ribbon in a bow; the names show softly through the vellum.
 *  - Published page and design preview: the card waits, tied. A tap on the bow (or on "Untie
 *    the ribbon", or any scroll) slides the ribbon off, lifts the vellum away and the words
 *    come up sharp. The page then goes on down the tablecloth: the photo as a print, then one
 *    insert card per section (story, the day, what to wear, entourage, travel and stay, gifts,
 *    questions) and the reply card.
 *  - Builder: the card is already open, every line editable where it is.
 *  - Gallery card: the tied invitation. Reduced motion: no animation, the tap opens it at once.
 */

const OPEN_MS = 2100;
/** How each print in the pile lies on the cloth (degrees), in turn. */
const TILTS = [-0.7, 0.6, 0.5, -0.6, 0.7, -0.5, -0.6, 0.5];

type Print = { g: GalleryItem | null; i: number };
const isWide = (g: GalleryItem | null) => !!(g?.image.width && g.image.height && g.image.width > g.image.height * 1.15);
/**
 * The prints in rows: a wide photo has a row to itself, upright ones pair up. An upright one waiting
 * for its pair lets a wide one go first rather than sit alone; only an odd one out, at the end, does.
 */
function pileRows(items: (GalleryItem | null)[]): Print[][] {
  const rows: Print[][] = [];
  let wait: Print | null = null;
  items.forEach((g, i) => {
    if (isWide(g)) {
      rows.push([{ g, i }]);
    } else if (wait) {
      rows.push([wait, { g, i }]);
      wait = null;
    } else wait = { g, i };
  });
  if (wait) rows.push([wait]);
  return rows;
}
const INSIDE_HASHES = ["#details", "#rsvp"];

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

/** Shrinks the card's words (--fit, 0.55–1) until both blocks fit their places on the card. */
function useFit(deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const blocks = () => [...el.querySelectorAll<HTMLElement>(".vl-face__block")];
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
      <Field as="h2" path={path} value={value} fallback={fallback} placeholder="" editor={editor} className="vl-title" />
      <Rule />
    </>
  );
}

export default function VellumTemplate({ content, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  const E = editorPreview;
  const full = (live || demo) && !E && !gallery;
  const credit = useSiteCredit();
  const theme = resolveEventTheme(settings);
  const reduced = usePrefersReducedMotion();
  const ed = siteEdit(E);
  const vis = settings.sectionVisibility;
  const rootRef = useRef<HTMLDivElement>(null);
  for (const href of ART_FILES) preload(href, { as: "image", fetchPriority: href.includes("_sh") ? "low" : "high" });

  // closed (tied) → opening (the ribbon slides off, the vellum lifts) → open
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

  // while it's tied the page holds still; any scroll or key unties it instead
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
  const when = dateLine(content.eventDate);
  const words = timeWords(content.eventDate);
  const venue = content.primaryLocation.name?.trim() ?? "";
  const town = customValue(content, "town") || content.primaryLocation.addressLine?.trim() || "";
  const photos = photosOf(content);
  const cover = settings.heroImage?.masterUrl ? settings.heroImage : photos[0]?.image;
  // the rest of the photos, as a pile of prints on the cloth (the first one is the print under the card)
  const pile = photos.filter((p) => p.image !== cover && p.image.masterUrl !== cover?.masterUrl);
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

  // Dark palettes swap roles (a dark page, light ink): the card stays light paper with dark type.
  const bgDark = luminance(theme.background) < 0.3;
  const vars = {
    ["--vl-bg" as string]: theme.background,
    ["--vl-ink" as string]: theme.ink,
    ["--vl-ribbon" as string]: theme.muted,
    ["--vl-paper" as string]: bgDark ? `color-mix(in srgb, ${theme.ink} 30%, #fff)` : `color-mix(in srgb, ${theme.background} 38%, #fff)`,
    ["--vl-card-ink" as string]: bgDark ? theme.background : theme.ink,
    ["--vl-script" as string]: theme.displayFont,
    ["--vl-serif" as string]: theme.bodyFont,
  } as CSSProperties;

  const tied = phase !== "open";
  const toRsvp = () => document.getElementById("rsvp")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });

  // the sections, in the host's order
  const blocks: Record<string, () => ReactNode> = {
    hostIntro: () =>
      story.length || E ? (
        <Insert tilt={-0.5} seed={3} edit={ed.section("hostIntro")}>
          <Title path="custom.storyTitle" value={cv("storyTitle")} fallback="Our Story" editor={E} />
          {story.length ? (
            story.map((p, i) => <Field key={i} as="p" path={`story#${i}`} value={p} placeholder="" editor={E} multiline className="vl-text" data-reveal />)
          ) : (
            <Field as="p" path="story#0" value="" placeholder="How you met, or a note to your guests." editor={E} multiline className="vl-text" />
          )}
        </Insert>
      ) : null,
    gallery: () =>
      pile.length || E ? (
        <section className="vl-photos" {...ed.section("gallery")}>
          <Title path="custom.photosTitle" value={cv("photosTitle")} fallback="Moments" editor={E} />
          <div className="vl-pile" {...ed.list("gallery")}>
            {pileRows(withAddSlots(pile, E, 2)).map((row, r) => (
              <div key={r} className={`vl-pile__row${row.length === 1 ? " is-lone" : ""}${row.some(({ g }) => g && (g.caption || E)) ? " has-note" : ""}`}>
                {row.map(({ g, i }) => {
                  return (
                    <figure
                      key={g?.id ?? `add-${i}`}
                      {...(g ? ed.item(g.id) : {})}
                      className={`vl-pile__print${isWide(g) ? " is-wide" : ""}`}
                      style={{ ["--tilt" as string]: `${TILTS[i % TILTS.length]}deg` }}
                      data-reveal
                    >
                      <PhotoSlot image={g?.image} editorPreview={E} className="vl-pile__photo" label="Add a photo" />
                      {/* every print keeps the same strip under the photo, note or not, so a pair lines up */}
                      <figcaption className="vl-pile__cap">{g?.caption || (E && g) ? <Field path="caption" value={g?.caption} placeholder="Add a note" editor={E} /> : null}</figcaption>
                    </figure>
                  );
                })}
              </div>
            ))}
          </div>
        </section>
      ) : null,
    schedule: () =>
      schedule.length || E ? (
        <Insert tilt={0.45} seed={5} edit={ed.section("schedule")}>
          <Title path="custom.dayTitle" value={cv("dayTitle")} fallback="The Day" editor={E} />
          <ol className="vl-day" {...ed.list("schedule")}>
            {schedule.map((s) => (
              <li key={s.id} {...ed.item(s.id)} data-reveal>
                <span className="vl-day__time">{timeOf(s.startTime)}</span>
                <span className="vl-day__what">
                  <Field path="label" value={s.label} placeholder="What’s happening" editor={E} />
                  {s.description || E ? <Field as="em" path="description" value={s.description} placeholder="" editor={E} /> : null}
                </span>
              </li>
            ))}
          </ol>
          <AddItem list="schedule" label={schedule.length ? "Add to the day" : "Add the order of the day"} editor={E} />
        </Insert>
      ) : null,
    dress: () =>
      dress || swatches.length || E ? (
        <Insert tilt={-0.35} seed={7} edit={ed.section("dress")}>
          <Title path="custom.dressTitle" value={cv("dressTitle")} fallback="What to Wear" editor={E} />
          <Field as="p" path="custom.dressCode" value={dress} placeholder="Garden formal, in soft blues and neutrals." editor={E} multiline className="vl-text" data-reveal />
          {swatches.length ? (
            <div className="vl-swatches" data-reveal>
              {swatches.map((c) => (
                <span key={c} style={{ background: c }} />
              ))}
            </div>
          ) : null}
        </Insert>
      ) : null,
    entourage: () =>
      groups.length ? (
        <Insert tilt={0.3} seed={9} edit={ed.section("entourage")}>
          <h2 className="vl-title">{entourageTitle(content)}</h2>
          <Rule />
          <EntourageBlock content={{ ...content, motifColors: [] }} heading={false} ink="var(--vl-card-ink)" muted="var(--vl-card-ink)" displayFont="var(--vl-serif)" bodyFont="var(--vl-serif)" />
        </Insert>
      ) : null,
    stay: () =>
      (vis.travelInformation !== false && travel.length) || (vis.accommodations !== false && stays.length) || E ? (
        <Insert tilt={-0.45} seed={11} edit={ed.section("stay", ["travelInformation", "accommodations"])}>
          <Title path="custom.stayTitle" value={cv("stayTitle")} fallback="Getting There" editor={E} />
          {vis.travelInformation !== false ? (
            <div {...ed.list("travelInformation")}>
              {travel.map((t) => (
                <div key={t.id} className="vl-item" {...ed.item(t.id)} data-reveal>
                  <Field as="p" path="title" value={t.title} placeholder="From Manila" editor={E} className="vl-item__title" />
                  <Field as="p" path="body" value={t.body} placeholder="How to get here" editor={E} multiline className="vl-text" />
                </div>
              ))}
              <AddItem list="travelInformation" label="Add travel info" editor={E} />
            </div>
          ) : null}
          {vis.accommodations !== false ? (
            <div {...ed.list("accommodations")}>
              {stays.map((a) => (
                <div key={a.id} className="vl-item" {...ed.item(a.id)} data-reveal>
                  <p className="vl-item__title">
                    {a.bookingUrl && !E ? (
                      <a href={a.bookingUrl} target="_blank" rel="noopener noreferrer">
                        {a.name}
                      </a>
                    ) : (
                      <Field path="name" value={a.name} placeholder="Where to stay" editor={E} />
                    )}
                  </p>
                  {a.addressLine || E ? <Field as="p" path="addressLine" value={a.addressLine} placeholder="Address" editor={E} className="vl-text" /> : null}
                  {a.notes || E ? <Field as="p" path="notes" value={a.notes} placeholder="A note (a rate, a code)" editor={E} className="vl-text vl-text--soft" /> : null}
                </div>
              ))}
              <AddItem list="accommodations" label="Add a place to stay" editor={E} />
            </div>
          ) : null}
        </Insert>
      ) : null,
    registry: () =>
      gifts || E ? (
        <Insert tilt={0.4} seed={13} edit={ed.section("registry")}>
          <Title path="custom.giftTitle" value={cv("giftTitle")} fallback="Gifts" editor={E} />
          {content.cashGiftNote ? null : <Field as="p" path="custom.giftNote" value={cv("giftNote")} fallback="Your presence is the greatest gift. Should you wish to give, here’s how." placeholder="" editor={E} multiline className="vl-text" />}
          {content.registryLinks.length || E ? (
            <div className="vl-links" {...ed.list("registryLinks")}>
              {content.registryLinks.map((r) => (
                <a key={r.id} {...ed.item(r.id)} className="vl-btn vl-btn--line" href={E ? undefined : r.url || undefined} target="_blank" rel="noopener noreferrer">
                  <Field path="storeName" value={r.storeName} placeholder="Store" editor={E} />
                </a>
              ))}
              <AddItem list="registryLinks" label="Add a gift link" editor={E} />
            </div>
          ) : null}
          <CashGifts content={content} look={{ ink: "var(--vl-card-ink)", muted: "var(--vl-card-ink)", surface: "rgba(255,255,255,.55)", line: "color-mix(in srgb, var(--vl-card-ink) 22%, transparent)", bodyFont: "var(--vl-serif)", displayFont: "var(--vl-serif)", radius: 2 }} />
        </Insert>
      ) : null,
    faqs: () =>
      faqs.length || E ? (
        <Insert tilt={-0.3} seed={17} edit={ed.section("faqs")}>
          <Title path="custom.faqTitle" value={cv("faqTitle")} fallback="Good to Know" editor={E} />
          <div {...ed.list("faqs")}>
            {faqs.map((f) => (
              <div key={f.id} className="vl-item" {...ed.item(f.id)} data-reveal>
                <Field as="p" path="question" value={f.question} placeholder="A question" editor={E} className="vl-item__title" />
                <Field as="p" path="answer" value={f.answer} placeholder="The answer" editor={E} multiline className="vl-text" />
              </div>
            ))}
          </div>
          <AddItem list="faqs" label={faqs.length ? "Add a question" : "Add your first question"} editor={E} />
        </Insert>
      ) : null,
  };

  // the photo prints' white border: thin (default), none, or classic (wide, an instant photo)
  const border = ["none", "classic"].includes(cv("photoBorder")) ? cv("photoBorder") : "thin";
  const cls = ["vl", `vl--border-${border}`, full ? "vl--full" : "", !reduced ? "vl--motion" : "", phase === "closed" ? "is-closed" : "", phase === "opening" ? "is-opening" : "", phase === "open" ? "is-open" : "", gallery ? "vl--gallery" : ""].filter(Boolean).join(" ");

  return (
    <div ref={rootRef} className={cls} style={vars}>
      <style>{VELLUM_CSS}</style>

      <header className="vl-hero">
        <div className="vl-stage" onClick={tied ? open : undefined}>
          <Shadow name="card_sh" />
          <Lit name="card" color="var(--vl-paper)" />

          {/* the invitation, printed on the card */}
          <div ref={fitRef} className="vl-face">
            <div className="vl-face__block vl-face__block--top">
              <Field as="p" path="custom.kicker" value={cv("kicker")} fallback="Together with their families" placeholder="" editor={E} className="vl-face__line" />
              {/* the names on their own lines, the ampersand between (the text still reads "Lia & Marco") */}
              <Field as="h1" path="custom.names" value={names} placeholder="Your names" editor={E} className="vl-face__names">
                {lines.length === 2 ? (
                  <>
                    <span>{lines[0]}</span> <span className="vl-face__amp">&amp;</span> <span>{lines[1]}</span>
                  </>
                ) : (
                  names
                )}
              </Field>
              <Field as="p" path="custom.inviteLine" value={cv("inviteLine")} fallback={"request the pleasure of your company\nat the celebration of their marriage"} placeholder="" editor={E} multiline className="vl-face__line" style={{ whiteSpace: "pre-line" }} />
              {when ? (
                <p className="vl-face__date" {...ed.open("dateVenue")}>
                  {when}
                </p>
              ) : E ? (
                <p className="vl-face__date vl-hint" {...ed.open("dateVenue")}>
                  Set your date
                </p>
              ) : null}
              {words ? (
                <p className="vl-face__line" {...ed.open("dateVenue")}>
                  {words}
                </p>
              ) : null}
            </div>
            <div className="vl-face__block vl-face__block--bottom">
              {venue || E ? <Field as="p" path="primaryLocation.name" value={venue} placeholder="Your venue" editor={E} className="vl-face__venue" /> : null}
              {town || E ? <Field as="p" path="custom.town" value={cv("town")} fallback={town || undefined} placeholder="Town" editor={E} className="vl-face__line" /> : null}
              <Field as="p" path="custom.reception" value={cv("reception")} fallback="Reception to follow" placeholder="" editor={E} className="vl-face__script" />
            </div>
          </div>

          {tied ? (
            <>
              <div className="vl-veil" aria-hidden>
                <Shadow name="vellum_sh" />
                <div className="vl-veil__sheet">
                  {/* frosted: the card's words blur through it; the render's light and curl lie on top */}
                  <div className="vl-frost" style={box("vellum")} />
                  <img className="vl-veil__shade" src={`${ART}vellum.webp`} alt="" draggable={false} style={box("vellum")} />
                </div>
              </div>
              <div className="vl-band vl-band--l" aria-hidden>
                <Shadow name="band_l_sh" />
                <Lit name="band_l" color="var(--vl-ribbon)" />
              </div>
              <div className="vl-band vl-band--r" aria-hidden>
                <Shadow name="band_r_sh" />
                <Lit name="band_r" color="var(--vl-ribbon)" />
              </div>
              <div className="vl-bow">
                <Shadow name="bow_sh" />
                <Lit name="bow" color="var(--vl-ribbon)" />
                {full ? <button type="button" className="vl-bow__hit" onClick={open} aria-label={cv("openText") || "Untie the ribbon"} /> : null}
              </div>
            </>
          ) : null}
        </div>

        {tied ? (
          full ? (
            <button type="button" className="vl-untie" onClick={open}>
              {cv("openText") || "Untie the ribbon"}
            </button>
          ) : null
        ) : (
          <div className="vl-under">
            <VenueLinks content={content} font="var(--vl-serif)" color="var(--vl-ink)" size={15} />
            {vis.countdown !== false && content.eventDate && !over ? <Countdown iso={content.eventDate} live={full || E} prefix="vl" /> : null}
            {showRsvp && !over ? (
              <button type="button" className="vl-btn" onClick={toRsvp}>
                <Field path="custom.replyButton" value={cv("replyButton")} fallback="Kindly reply" placeholder="" editor={E} />
              </button>
            ) : null}
          </div>
        )}
      </header>

      {tied && full ? null : (
        <main className="vl-after">
          {cover || E ? (
            <figure className="vl-print" data-reveal>
              <PhotoSlot image={cover} editorPreview={E} className="vl-print__photo" label="Add your photo" />
            </figure>
          ) : null}

          {inOrder(VL_SECTIONS.map((x) => x.key), settings.sectionOrder).map((k) => {
            const def = VL_SECTIONS.find((x) => x.key === k)!;
            const keys = def.vis ?? [k];
            const on = keys.some((x) => (vis as Record<string, boolean | undefined>)[x] !== false);
            return <Fragment key={k}>{on ? blocks[k]() : <HiddenSection k={k} vis={keys} label={def.label} editor={E} />}</Fragment>;
          })}

          {over ? (
            <Insert tilt={0.3} seed={19}>
              <h2 className="vl-title">Thank You</h2>
              <Rule />
              <Field as="p" path="custom.afterParty" value={cv("afterParty")} fallback={`Thank you for celebrating with ${names || "us"}.`} placeholder="" editor={E} className="vl-text" />
            </Insert>
          ) : showRsvp ? (
            <RsvpCard content={content} editorPreview={E} names={names} />
          ) : (
            <HiddenSection k="rsvp" label="RSVP" editor={E} />
          )}


          <Field as="p" path="custom.closing" value={cv("closing")} fallback="With love, and with joy" placeholder="" editor={E} className="vl-closing" />
          {credit.show ? (
            <p className="vl-credit">
              <CreditLine linkStyle={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: 3 }} />
            </p>
          ) : null}
        </main>
      )}
    </div>
  );
}
