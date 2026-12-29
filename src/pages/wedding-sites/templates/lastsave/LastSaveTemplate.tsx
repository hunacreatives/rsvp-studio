import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { TemplateProps } from "../../engine/registry";
import { usePrefersReducedMotion } from "../../engine/motion";
import { resolveEventTheme } from "../../engine/theme";
import type { BaseTemplateSettings } from "../../presentation/types";
import { loadFontFamilies } from "../../presentation/loadFonts";
import { CreditLine, useSiteCredit } from "../../engine/siteCredit";
import { customValue } from "../../content/custom";
import type { EventContent } from "../../content/types";
import { parseEventDate } from "../../content/parseEventDate";
import VenueLinks from "../shared/VenueLinks";
import { AddItem, Field, HiddenSection, siteEdit } from "../shared/siteEdit";
import { CashGifts, hasCashGifts } from "../shared/CashGifts";
import { eventIsOver, timeOf } from "../under-glass/content";
import { piece } from "./assets";
import RsvpCard from "./RsvpCard";
import { LAST_SAVE_CSS } from "./styles";

/**
 * Last Save (dinner, then a game night with two teams). One long walnut table seen from above,
 * rendered in Blender, its light following the evening: the dinner at sunset (place settings, the
 * candles not yet lit), the details at dusk (a controller beside a half-finished glass), then night
 * for the teams (a red and a blue controller), the prizes (a medal, two wrapped boxes) and the reply,
 * where a real wheel draws the guest's team (Wheel.tsx; the server picks: api/wedding-rsvp.ts).
 * On the published page it opens on a console's start screen: press start, file 29 loads, the screen
 * splits open onto the table.
 */

const NUMBERS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const words = (n: number) => (n < 20 ? NUMBERS[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? `-${NUMBERS[n % 10]}` : "") : String(n));

/** The two teams: the host's names (Red and Blue unless changed; the server uses the same). */
export function teamsOf(c: EventContent): [string, string] {
  const a = (customValue(c, "teamA") || "Red").slice(0, 24);
  let b = (customValue(c, "teamB") || "Blue").slice(0, 24);
  if (b.toLowerCase() === a.toLowerCase()) b = `${b} 2`;
  return [a, b];
}
export const firstName = (c: EventContent) => customValue(c, "names") || c.hosts.map((h) => h.name.trim().split(/\s+/)[0]).filter(Boolean).join(" & ");
const age = (c: EventContent) => {
  const n = Number((customValue(c, "milestone").match(/\d+/) ?? [])[0]);
  return Number.isFinite(n) && n > 0 && n < 120 ? n : null;
};
/** "Last save before thirty." — the last word in italics. */
function Title({ c }: { c: EventContent }) {
  const own = customValue(c, "title");
  const n = age(c);
  const text = own || (n ? `Last save before ${words(n + 1)}.` : "Last save.");
  const i = text.trimEnd().lastIndexOf(" ");
  return i > 0 ? (
    <>
      {text.slice(0, i + 1)}
      <em>{text.slice(i + 1)}</em>
    </>
  ) : (
    <>{text}</>
  );
}
const shortDay = (iso: string) => {
  const d = iso ? parseEventDate(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) : "";
};
const longDay = (iso: string) => {
  const d = iso ? parseEventDate(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }) : "";
};

export default function LastSaveTemplate({ content, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  loadFontFamilies("lastsave", ["Instrument+Serif:ital@0;1", "Manrope:wght@400;500;600", "JetBrains+Mono:wght@400;500"]);
  const credit = useSiteCredit();
  const theme = resolveEventTheme(settings);
  const reduced = usePrefersReducedMotion();
  const moving = !reduced && !editorPreview && !gallery;
  const pageRef = useRef<HTMLDivElement>(null);
  const E = editorPreview;
  const ed = siteEdit(E);
  const vis = settings.sectionVisibility;

  // The intro: the published page (and the design's own preview) only, once per visit, never for a
  // link straight to the reply, never with reduced motion.
  const [intro, setIntro] = useState<"off" | "start" | "files" | "cursor" | "load" | "open">(() => {
    if (!(live || demo) || !moving || typeof window === "undefined") return "off";
    if (window.location.hash === "#rsvp") return "off";
    try {
      if (!demo && sessionStorage.getItem(`ls-intro:${content.slug}`) === "1" && !new URLSearchParams(window.location.search).has("intro")) return "off";
    } catch {
      /* private mode: show it */
    }
    return "start";
  });
  const ready = intro === "off" || intro === "open";
  useEffect(() => {
    if (intro === "off" || intro === "open") return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev;
    };
  }, [intro]);
  const openIntro = () => {
    setIntro("open");
    try {
      sessionStorage.setItem(`ls-intro:${content.slug}`, "1");
    } catch {
      /* fine */
    }
    setTimeout(() => setIntro("off"), 1000);
  };
  const startIntro = () => {
    if (intro !== "start") return;
    setIntro("files");
    setTimeout(() => setIntro((s) => (s === "files" ? "cursor" : s)), 520);
    setTimeout(() => setIntro((s) => (s === "cursor" ? "load" : s)), 900);
    setTimeout(() => setIntro((s) => (s === "load" ? (openIntro(), "open") : s)), 2450);
  };
  useEffect(() => {
    if (intro !== "start") return;
    const go = () => startIntro();
    const key = (e: KeyboardEvent) => (e.key === "Escape" ? openIntro() : startIntro());
    addEventListener("wheel", go, { passive: true });
    addEventListener("touchmove", go, { passive: true });
    addEventListener("keydown", key);
    return () => {
      removeEventListener("wheel", go);
      removeEventListener("touchmove", go);
      removeEventListener("keydown", key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intro]);

  // each section's table lines up with the page's, so the grain runs on as the light changes
  useLayoutEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    const place = () => page.querySelectorAll<HTMLElement>(".ls-sec").forEach((s) => s.style.setProperty("--top", `${s.offsetTop}px`));
    place();
    const ro = new ResizeObserver(place);
    ro.observe(page);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (live && window.location.hash === "#rsvp") setTimeout(() => document.getElementById("rsvp")?.scrollIntoView({ block: "start" }), 300);
  }, [live]);

  const name = firstName(content);
  const n = age(content);
  const teams = teamsOf(content);
  const day = shortDay(content.eventDate);
  const at = content.eventDate.includes("T") ? timeOf(content.eventDate) : "";
  const venue = content.primaryLocation.name?.trim() ?? "";
  const address = content.primaryLocation.addressLine?.trim() ?? "";
  const schedule = [...content.schedule].sort((a, b) => a.startTime.localeCompare(b.startTime)).filter((s) => E || s.label.trim());
  const faqs = [...content.faqs].sort((a, b) => a.order - b.order).filter((f) => E || f.question.trim());
  const cash = hasCashGifts(content);
  const gifts = content.registryLinks.length > 0 || cash || !!customValue(content, "giftNote");
  // (the portfolio's sample copy stays open: the reply and the wheel are the best of it)
  const over = !E && !demo && eventIsOver(content.eventDate);
  const [giftsOpen, setGiftsOpen] = useState(false);
  const prizes = [
    { k: "prizeTeam", title: `${customValue(content, "prizeTeamTitle") || "Winning team"}`, tk: "prizeTeamTitle", fallback: "Everybody on it takes something home." },
    { k: "prizeMvp", title: customValue(content, "prizeMvpTitle") || "MVP", tk: "prizeMvpTitle", fallback: "Carry your team, get something extra. Even if they still lose." },
    ...(customValue(content, "prizeExtra") || E ? [{ k: "prizeExtra", title: customValue(content, "prizeExtraTitle") || "One more", tk: "prizeExtraTitle", fallback: "" }] : []),
  ];
  const toDetails = () => document.getElementById("ls-details")?.scrollIntoView({ behavior: moving ? "smooth" : "auto", block: "start" });

  const vars = { ["--ls-serif" as string]: theme.displayFont, ["--ls-sans" as string]: theme.bodyFont } as CSSProperties;
  const cls = ["ls-root", moving ? "ls-motion" : "", gallery ? "ls-gallery" : "", ready ? "ls-ready" : "ls-waiting"].filter(Boolean).join(" ");
  const fileWhen = [day, at].filter(Boolean).join(" · ");

  return (
    <div className={cls} style={vars}>
      <style>{LAST_SAVE_CSS}</style>
      <div className="ls-page" ref={pageRef} style={E ? ({ ["--hero-h" as string]: "820px" } as CSSProperties) : undefined}>
        {/* 1. the load screen, at sunset */}
        <section className="ls-sec ls-sunset ls-hero">
          {piece("settingL_sunset", "ls-p-setL")}
          {piece("settingR_sunset", "ls-p-setR")}
          {piece("votiveoff_sunset", "ls-p-off1")}
          {piece("votiveoff_sunset", "ls-p-off2")}
          <div className="ls-wash ls-sunwash" />
          <div className="ls-ui">
            <Field as="p" className="ls-k" path="custom.heroLine" value={customValue(content, "heroLine")} fallback={`File ${n ?? "1"} loaded`} placeholder="" editor={E} />
            {E && customValue(content, "title") ? (
              <Field as="h1" className="ls-title" path="custom.title" value={customValue(content, "title")} placeholder="" editor={E} />
            ) : (
              <h1 className="ls-title" {...(E ? { title: "Change the title in the Last Save details (or the age)" } : {})}>
                <Title c={content} />
              </h1>
            )}
            <ol className="ls-files" aria-label="Save files">
              <li className="ls-file is-on">
                <span className="ls-file__no">{n ?? "01"}</span>
                <span className="ls-file__main">
                  <Field as="b" path="custom.names" value={customValue(content, "names")} fallback={name || undefined} placeholder="Your name" editor={E} />
                  <span>{fileWhen || (E ? "Your date" : "")}</span>
                  <Field as="span" path="custom.placeLine" value={customValue(content, "placeLine")} fallback={venue || undefined} placeholder="Where" editor={E} />
                </span>
                <span className="ls-file__lv">{n ? `LV ${n}` : ""}</span>
                <span className="ls-file__bar" aria-hidden>
                  <i />
                </span>
                <span className="ls-file__state">Saved</span>
              </li>
              <li className="ls-file is-empty" aria-label="The next file, empty">
                <span className="ls-file__no">{n ? n + 1 : "02"}</span>
                <span className="ls-file__main">
                  <b>Empty</b>
                </span>
              </li>
            </ol>
            {gallery ? null : (
              <button type="button" className="ls-cue" onClick={ed.on ? undefined : toDetails}>
                Scroll
                <i />
              </button>
            )}
          </div>
        </section>

        {gallery ? null : (
          <>
            {/* 2. the details, at dusk */}
            {vis.schedule !== false ? (
              <section className="ls-sec ls-dusk ls-details" id="ls-details" {...ed.section("schedule")}>
                {piece("pregame_dusk", "ls-p-pre")}
                <div className="ls-col">
                  <Field as="p" className="ls-k" path="custom.dayTitle" value={customValue(content, "dayTitle")} fallback={longDay(content.eventDate) || "The night"} placeholder="" editor={E} />
                  <div className="ls-legs" {...ed.list("schedule")}>
                    {schedule.map((s, i) => (
                      <div key={s.id} className="ls-leg" {...ed.item(s.id)}>
                        <span className="ls-leg__n">{String(i + 1).padStart(2, "0")}</span>
                        <Field as="h2" className="ls-h2" path="label" value={s.label} placeholder="What’s happening" editor={E} />
                        <span className="ls-leg__t">{timeOf(s.startTime) || (E ? "Time" : "")}</span>
                        {s.description || E ? <Field as="p" className="ls-p" path="description" value={s.description} placeholder="A line about it" editor={E} multiline /> : null}
                      </div>
                    ))}
                  </div>
                  <AddItem list="schedule" label={schedule.length ? "Add to the night" : "Add the night"} editor={E} />
                  {venue || address || E ? (
                    <div className="ls-venue">
                      <Field as="p" className="ls-venue__name" path="primaryLocation.name" value={venue} placeholder="The venue" editor={E} />
                      <Field as="p" className="ls-small" path="primaryLocation.addressLine" value={address} placeholder="Address" editor={E} />
                      {venue || address ? (
                        <div style={{ marginTop: 12 }}>
                          <VenueLinks content={content} font="var(--ls-mono)" color="var(--ink)" size={12} />
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </section>
            ) : (
              <HiddenSection k="schedule" label="The night" editor={E} />
            )}

            {/* 3. teams */}
            {vis.teams !== false ? (
              <section className="ls-sec ls-night ls-teams" {...ed.section("teams")}>
                <div className="ls-vig" />
                {piece("teams_night", "ls-p-teams")}
                <div className="ls-col">
                  <p className="ls-k">Teams</p>
                  <h2 className="ls-h2 ls-vs">
                    <span className="r">{teams[0]}</span>
                    <em>or</em>
                    <span className="b">{teams[1]}</span>
                  </h2>
                  <Field as="p" className="ls-p" path="custom.teamsNote" value={customValue(content, "teamsNote")} fallback="The wheel picks your team when you RSVP. Wear your colour. No switching, even if you hate your teammates." placeholder="" editor={E} multiline />
                  {customValue(content, "dressCode") || E ? <Field as="p" className="ls-small" path="custom.dressCode" value={customValue(content, "dressCode")} placeholder="Anything else to wear (optional)" editor={E} /> : null}
                </div>
              </section>
            ) : (
              <HiddenSection k="teams" label="Teams" editor={E} />
            )}

            {/* 4. prizes */}
            {vis.prizes !== false ? (
              <section className="ls-sec ls-night ls-prizes" {...ed.section("prizes")}>
                <div className="ls-vig" />
                {piece("prizes_night", "ls-p-prizes")}
                <div className="ls-col">
                  <Field as="p" className="ls-k" path="custom.prizesTitle" value={customValue(content, "prizesTitle")} fallback="Yes, there are prizes" placeholder="" editor={E} />
                  <dl className="ls-prizelist">
                    {prizes.map((p) => (
                      <div key={p.k}>
                        <dt>
                          <Field path={`custom.${p.tk}`} value={customValue(content, p.tk)} fallback={p.title} placeholder="" editor={E} />
                        </dt>
                        <Field as="dd" path={`custom.${p.k}`} value={customValue(content, p.k)} fallback={p.fallback || undefined} placeholder="A third prize (optional)" editor={E} />
                      </div>
                    ))}
                  </dl>
                </div>
              </section>
            ) : (
              <HiddenSection k="prizes" label="Prizes" editor={E} />
            )}

            {/* gifts and FAQs, only when the host adds them */}
            {vis.registry !== false && (gifts || E) ? (
              <section className="ls-sec ls-night ls-extra" {...ed.section("registry")}>
                <div className="ls-col">
                  <Field as="p" className="ls-k" path="custom.giftTitle" value={customValue(content, "giftTitle")} fallback="Gifts" placeholder="" editor={E} />
                  <Field as="p" className="ls-p" path="custom.giftNote" value={customValue(content, "giftNote")} fallback={content.cashGiftNote?.trim() || "Just show up. That’s the gift."} placeholder="" editor={E} multiline />
                  {content.registryLinks.length ? (
                    <div className="ls-links">
                      {content.registryLinks.map((r) => (
                        <a key={r.id} className="ls-btn ls-btn--line" href={r.url || undefined} target="_blank" rel="noopener noreferrer">
                          {r.storeName}
                        </a>
                      ))}
                    </div>
                  ) : null}
                  {cash ? (
                    giftsOpen ? (
                      <div style={{ marginTop: 22 }}>
                        <CashGifts content={{ ...content, cashGiftNote: "" }} look={{ ink: "#f1ebe1", muted: "rgba(241,235,225,.66)", surface: "rgba(18,11,7,.6)", line: "rgba(241,235,225,.18)", bodyFont: "var(--ls-sans)", displayFont: "var(--ls-serif)", radius: 10 }} />
                      </div>
                    ) : (
                      <div className="ls-links">
                        <button type="button" className="ls-btn ls-btn--line" onClick={() => setGiftsOpen(true)}>
                          {customValue(content, "giftButton") || "View gift details"}
                        </button>
                      </div>
                    )
                  ) : null}
                </div>
              </section>
            ) : vis.registry === false ? (
              <HiddenSection k="registry" label="Gifts" editor={E} />
            ) : null}
            {vis.faqs !== false && (faqs.length || E) ? (
              <section className="ls-sec ls-night ls-extra" {...ed.section("faqs")}>
                <div className="ls-col">
                  <Field as="p" className="ls-k" path="custom.faqTitle" value={customValue(content, "faqTitle")} fallback="Good to know" placeholder="" editor={E} />
                  <div style={{ marginTop: 22 }} {...ed.list("faqs")}>
                    {faqs.map((f) => (
                      <div key={f.id} className="ls-faq" {...ed.item(f.id)}>
                        <Field as="b" path="question" value={f.question} placeholder="A question" editor={E} />
                        <Field as="span" path="answer" value={f.answer} placeholder="The answer" editor={E} multiline />
                      </div>
                    ))}
                  </div>
                  <AddItem list="faqs" label={faqs.length ? "Add a question" : "Add a question guests ask"} editor={E} />
                </div>
              </section>
            ) : vis.faqs === false ? (
              <HiddenSection k="faqs" label="Good to know" editor={E} />
            ) : null}

            {/* 5. the reply, under the wheel */}
            <section className="ls-sec ls-night ls-rsvp" {...ed.section("rsvp")}>
              <div className="ls-vig" />
              {over ? (
                <div className="ls-col" style={{ textAlign: "center", paddingTop: "8vh" }}>
                  <p className="ls-k">Game over</p>
                  <h2 className="ls-h2" style={{ marginTop: 14 }}>
                    Thanks for playing.
                  </h2>
                  {customValue(content, "afterParty") ? <p className="ls-p" style={{ margin: "14px auto 0" }}>{customValue(content, "afterParty")}</p> : null}
                </div>
              ) : vis.rsvp !== false ? (
                <div id="rsvp">
                  <RsvpCard content={content} teams={teams} editorPreview={E} still={!moving} />
                </div>
              ) : (
                <HiddenSection k="rsvp" label="RSVP" editor={E} />
              )}
              {credit.show ? (
                <p className="ls-maker">
                  <CreditLine linkStyle={{ color: "inherit", textDecoration: "none", fontWeight: 600 }} />
                </p>
              ) : null}
            </section>
          </>
        )}
      </div>

      {intro !== "off" && typeof document !== "undefined"
        ? createPortal(
            <div
              className={`ls-intro ${intro === "start" ? "" : "s1"} ${intro === "cursor" || intro === "load" || intro === "open" ? "s2" : ""} ${intro === "load" || intro === "open" ? "s3" : ""} ${intro === "open" ? "open" : ""}`}
              style={{ ...vars, ["--ink" as string]: "#f1ebe1", ["--muted" as string]: "rgba(241,235,225,.62)", ["--ls-mono" as string]: '"JetBrains Mono", ui-monospace, Menlo, monospace' } as CSSProperties}
              role="dialog"
              aria-label="Press start"
              onClick={startIntro}
            >
              <style>{LAST_SAVE_CSS}</style>
              <div className="half t" />
              <div className="half b" />
              <div className="stage">
                <p className="ls-in-start">Press start</p>
                <div className="ls-in-files" aria-hidden>
                  <div style={{ position: "relative", display: "grid", gap: 10 }}>
                    <i className="ls-in-cursor" />
                    <div className="ls-in-file on">
                      <span className="no">{n ?? "01"}</span>
                      <span>
                        <b>{name}</b>
                        <span className="sub">{fileWhen}</span>
                      </span>
                      <span className="sub">{n ? `LV ${n}` : ""}</span>
                    </div>
                    <div className="ls-in-file empty">
                      <span className="no">{n ? n + 1 : "02"}</span>
                      <span>
                        <b>EMPTY</b>
                      </span>
                    </div>
                  </div>
                  <div className="ls-in-load">
                    <span>Loading</span>
                    <span className="b">
                      <i />
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="ls-in-skip"
                onClick={(e) => {
                  e.stopPropagation();
                  openIntro();
                }}
              >
                Skip
              </button>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
