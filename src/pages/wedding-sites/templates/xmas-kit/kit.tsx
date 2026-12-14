import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { customValue } from "../../content/custom";
import type { EventContent } from "../../content/types";
import { parseEventDate } from "../../content/parseEventDate";
import { useRsvpForm } from "../../spec/runtime/useRsvpForm";
import { clockOf } from "../../content/scheduleTime";
import { creditHref, useSiteCredit } from "../../engine/siteCredit";
import VenueLinks from "../shared/VenueLinks";
import RsvpQuestions from "../shared/RsvpQuestions";
import { AddItem, Field, HiddenSection, type siteEdit } from "../shared/siteEdit";
import type { BaseTemplateSettings } from "../../presentation/types";
import { exchangeForInvite, niceDate, peso, type ExchangeInfo } from "@/pages/tools/bunot/api";

/**
 * The working parts every Christmas-season invite shares (Dec 2026: Office desk, The gift table,
 * Raffle night, Videoke night, Media Noche). Each design draws its own scene and dresses these in its
 * own paper; the parts only supply the words, the editing hooks and the RSVP logic. Class names
 * are passed in, so one design's CSS never leaks into another's.
 */

export const KIND: Record<string, string> = { weekly: "Monito monita, weekly gifts", once: "Monito monita, one gift", numbers: "Bring a gift, draw a number", steal: "White elephant" };

export const dateOf = (iso: string) => {
  const d = iso ? parseEventDate(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};
export const longDay = (iso: string) => dateOf(iso)?.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) ?? "";

export const titleText = (c: EventContent, fallback = "Christmas Party") => customValue(c, "title") || c.hosts.map((h) => h.name.trim()).filter(Boolean).join(" & ") || fallback;
/** a length class for the party's name, so a long one steps down a size and stays in its space */
export const lenOf = (c: EventContent, fallback?: string) => {
  const n = titleText(c, fallback).length;
  return n > 44 ? "longer" : n > 28 ? "long" : n > 16 ? "mid" : undefined;
};

/** The party's name with its last word in italics; a hyphenated word never breaks at its hyphen. */
export function Title({ c, fallback }: { c: EventContent; fallback?: string }) {
  const text = titleText(c, fallback);
  const i = text.trimEnd().lastIndexOf(" ");
  const keep = (t: string) => t.split(/(\S*-\S*)/).map((part, k) => (part.includes("-") ? <span key={k} style={{ whiteSpace: "nowrap" }}>{part}</span> : part));
  return i > 0 ? (
    <>
      {keep(text.slice(0, i + 1))}
      <em>{keep(text.slice(i + 1))}</em>
    </>
  ) : (
    <>{keep(text)}</>
  );
}

export const SAMPLE_EXCHANGE: ExchangeInfo = {
  name: "Christmas Party",
  kind: "weekly",
  join_mode: "rsvp",
  party_date: "2026-12-19",
  venue: null,
  budget: 500,
  weekly_budget: 100,
  note: null,
  themes: [
    { date: "2026-12-05", theme: "Something sweet" },
    { date: "2026-12-12", theme: "Something soft" },
  ],
  steals_max: 3,
  draw_on: null,
  drawn: true,
  code: "sample",
};

/** The party's exchange (Bunot): on the published page and in the builder; the sample in demos. */
export function useExchange(content: EventContent, { live, editor, demo }: { live: boolean; editor: boolean; demo: boolean }) {
  const [exchange, setExchange] = useState<ExchangeInfo | null>(demo ? SAMPLE_EXCHANGE : null);
  useEffect(() => {
    if (!(live || editor) || !content.slug) return;
    let alive = true;
    void exchangeForInvite(content.slug).then((x) => alive && setExchange(x));
    return () => {
      alive = false;
    };
  }, [live, editor, content.slug]);
  return exchange;
}

/** Things marked `cls` settle in as they come into view; pieces that mount later are picked up too. */
export function useReveal(moving: boolean, cls: string) {
  useEffect(() => {
    if (!moving) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("is-in"), io.unobserve(e.target))), { threshold: 0.15 });
    const seen = new WeakSet<Element>();
    const watch = () =>
      document.querySelectorAll<HTMLElement>(`.${cls}:not(.is-in)`).forEach((el) => {
        if (!seen.has(el)) (seen.add(el), io.observe(el));
      });
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(document.body, { childList: true, subtree: true });
    const t = setTimeout(() => document.querySelectorAll(`.${cls}`).forEach((el) => el.classList.add("is-in")), 4000);
    return () => {
      io.disconnect();
      mo.disconnect();
      clearTimeout(t);
    };
  }, [moving, cls]);
}

/** The schedule in time order; an item without a time goes last. Empty rows only in the builder. */
export function sortedSchedule(content: EventContent, editor: boolean) {
  return [...content.schedule]
    .sort((a, b) => Number(!clockOf(a.startTime)) - Number(!clockOf(b.startTime)) || a.startTime.localeCompare(b.startTime))
    .filter((s) => editor || s.label.trim());
}

export function Venue({ content, editor, align = "center", block = true, linkSize = 14 }: { content: EventContent; editor: boolean; align?: "center" | "left"; block?: boolean; linkSize?: number }) {
  const venue = content.primaryLocation.name?.trim() ?? "";
  const address = content.primaryLocation.addressLine?.trim() ?? "";
  if (!(venue || address || editor)) return null;
  return (
    <>
      <Field as={block ? "p" : "b"} path="primaryLocation.name" value={venue} placeholder="The venue" editor={editor} />
      {address || editor ? <Field as={block ? "p" : "span"} className="xk-addr" path="primaryLocation.addressLine" value={address} placeholder="Address" editor={editor} /> : null}
      {venue || address ? (
        <span className="xk-links">
          <VenueLinks content={content} font="inherit" color="currentColor" size={linkSize} align={align} />
        </span>
      ) : null}
    </>
  );
}

/** The exchange's facts: kind, budget, weekly themes, how to join. `x` null in the builder = the how-to. */
export function ExchangeFacts({ x, editor, rsvpHidden, k = "xk-x" }: { x: ExchangeInfo | null; editor: boolean; rsvpHidden: boolean; k?: string }) {
  if (!x)
    return editor ? (
      <>
        <p className={`${k}__h`}>The exchange</p>
        <p className={`${k}__p`}>Doing a monito monita? On this event’s page in your account, tap “Add a monito monita”. Guests who RSVP yes join the draw, and its budget and weeks show here.</p>
      </>
    ) : null;
  const draw = x.kind === "weekly" || x.kind === "once";
  return (
    <>
      <p className={`${k}__h`}>{KIND[x.kind] ?? "Exchange gift"}</p>
      {x.budget || (x.kind === "weekly" && x.weekly_budget) ? (
        <p className={`${k}__budget`}>
          {x.kind === "weekly" && x.weekly_budget ? (
            <>
              {peso(x.weekly_budget)} <span>each week</span>
              {x.budget ? (
                <>
                  <br />
                  {peso(x.budget)} <span>final gift</span>
                </>
              ) : null}
            </>
          ) : (
            <>
              {peso(x.budget!)} <span>gift</span>
            </>
          )}
        </p>
      ) : null}
      {x.kind === "weekly" && x.themes.length ? (
        <ul className={`${k}__weeks`}>
          {x.themes.map((t, i) => (
            <li key={i}>
              <span>{t.date ? niceDate(t.date) : `Week ${i + 1}`}</span> {t.theme}
            </li>
          ))}
        </ul>
      ) : null}
      <p className={`${k}__p`}>
        {!draw
          ? "Bring one wrapped gift. We draw at the party."
          : x.join_mode === "list"
            ? "The names are in. Your link to see who you drew is in the group chat."
            : rsvpHidden
              ? "Your organizer adds everyone to the draw."
              : `RSVP yes and you’re in the draw${x.draw_on && !x.drawn ? `, names drawn ${niceDate(x.draw_on, true)}` : ""}.`}
      </p>
    </>
  );
}

/** The exchange as a section, hidden when there's none (except in the builder). */
export function ExchangeSection({ x, editor, vis, ed, className, rev = "", k }: { x: ExchangeInfo | null; editor: boolean; vis: BaseTemplateSettings["sectionVisibility"]; ed: ReturnType<typeof siteEdit>; className: string; rev?: string; k?: string }) {
  if (vis.exchange === false) return <HiddenSection k="exchange" label="The exchange" editor={editor} />;
  if (!x && !editor) return null;
  return (
    <section className={`${className} ${rev}`} {...ed.section("exchange")}>
      <ExchangeFacts x={x} editor={editor} rsvpHidden={vis.rsvp === false} k={k} />
    </section>
  );
}

export function Faqs({ content, editor, vis, ed, className, rev = "" }: { content: EventContent; editor: boolean; vis: BaseTemplateSettings["sectionVisibility"]; ed: ReturnType<typeof siteEdit>; className: string; rev?: string }) {
  const faqs = [...content.faqs].sort((a, b) => a.order - b.order).filter((f) => editor || f.question.trim());
  if (vis.faqs === false) return <HiddenSection k="faqs" label="Good to know" editor={editor} />;
  if (!faqs.length && !editor) return null;
  return (
    <section className={`${className} ${rev}`} {...ed.section("faqs")}>
      <Field as="h2" path="custom.faqTitle" value={customValue(content, "faqTitle")} fallback="Good to know" placeholder="" editor={editor} />
      <div {...ed.list("faqs")}>
        {faqs.map((f) => (
          <div key={f.id} {...ed.item(f.id)} className="xk-faq">
            <Field as="h3" path="question" value={f.question} placeholder="A question" editor={editor} />
            <Field as="p" path="answer" value={f.answer} placeholder="The answer" editor={editor} multiline />
          </div>
        ))}
      </div>
      <AddItem list="faqs" label="Add a question" editor={editor} />
    </section>
  );
}

/** The quiet sign-off at the very bottom (and the guests' own links, when the event has them). */
export function Footer({ className = "xk-foot" }: { className?: string }) {
  const { slug, photosUrl, tablesUrl } = useSiteCredit();
  const href = creditHref(slug);
  return (
    <footer className={className}>
      {tablesUrl || photosUrl ? (
        <p className={`${className}__guest`}>
          {tablesUrl ? <a href={tablesUrl}>Find your table</a> : null}
          {photosUrl ? <a href={photosUrl}>Share your photos</a> : null}
        </p>
      ) : null}
      <p className={`${className}__made`}>
        Made with love by{" "}
        <a href={href} target="_blank" rel="noopener">
          The RSVP Studio
        </a>
      </p>
      <a className={`${className}__cta`} href={href} target="_blank" rel="noopener">
        Make your own invite
      </a>
    </footer>
  );
}

export interface ReplyCopy {
  title: string;
  yes: string;
  no: string;
  send: string;
  sent: string;
  thanks: string;
}

/**
 * The RSVP: yes/no, name, contact, the event's own questions, "count me in" for the exchange. The
 * design wraps it (`frame`) in its own paper; `onDone` lets a design play its moment (the score, the
 * ticket) when a yes goes through.
 */
export function Reply({ content, editor, exchange, copy, frame, onDone }: { content: EventContent; editor: boolean; exchange: ExchangeInfo | null; copy: ReplyCopy; frame: (p: { heading: ReactNode; kicker: string; body: ReactNode; done: boolean; going: boolean }) => ReactNode; onDone?: (yes: boolean) => void }) {
  const form = useRsvpForm(content, editor, { asksAttending: true });
  const id = useId();
  const [again, setAgain] = useState(false);
  const going = form.values.attending === "yes";
  const draw = exchange && (exchange.kind === "weekly" || exchange.kind === "once");
  const done = form.state === "success" && !again;
  useEffect(() => {
    if (form.state === "success") onDone?.(form.attending !== "no");
  }, [form.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const body: ReactNode = done ? (
    <div role="status" className="xk-done">
      <p className="xk-done__k">{form.attending === "no" ? "Reply sent" : copy.sent}</p>
      <h2>{form.attending === "no" ? "We’ll miss you." : "See you there."}</h2>
      {form.attending !== "no" ? <p className="xk-done__p">{customValue(content, "thankYou") || copy.thanks}</p> : null}
      {form.exchange ? (
        <div className="xk-done__x">
          <p>{form.exchange.kind === "weekly" || form.exchange.kind === "once" ? "You’re in the monito monita. This link is yours alone: set a PIN and write your wishlist." : "You’re in the exchange gift."}</p>
          {(form.exchange.kind === "weekly" || form.exchange.kind === "once") && form.exchange.url ? (
            <a className="xk-btn" href={form.exchange.url}>
              Open my paper
            </a>
          ) : form.exchange.kind === "weekly" || form.exchange.kind === "once" ? (
            <p className="xk-dim">{form.exchange.sent ? "Your link is in your email (or texts). Open it on your own phone." : "Your link was sent when you first replied. Check your email or texts."}</p>
          ) : null}
        </div>
      ) : null}
      {form.copyNote ? <p className="xk-dim">{form.copyNote}</p> : null}
      <button type="button" className="xk-link" onClick={() => setAgain(true)}>
        Change my reply
      </button>
    </div>
  ) : form.closed ? (
    <p className="xk-done__p" role="status">
      {form.closedText}
    </p>
  ) : (
    <form className="xk-form" onSubmit={(e) => (setAgain(false), form.submit(e))} noValidate>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => form.setWebsite(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} aria-hidden />
      <div className="xk-choices" role="group" aria-label="Will you come?">
        <button type="button" className={`xk-choice${going ? " is-on" : ""}`} aria-pressed={going} onClick={() => form.set("attending", "yes")}>
          {copy.yes}
        </button>
        <button type="button" className={`xk-choice${form.values.attending === "no" ? " is-on" : ""}`} aria-pressed={form.values.attending === "no"} onClick={() => form.set("attending", "no")}>
          {copy.no}
        </button>
      </div>
      <label className="xk-field">
        <span>Your name</span>
        <input className="xk-line" type="text" autoComplete="name" autoCapitalize="words" value={form.values.name ?? ""} onChange={(e) => form.set("name", e.target.value)} />
      </label>
      <label className="xk-field">
        <span>{form.contactMode === "mobile" ? "Mobile number" : "Email"}</span>
        <input className="xk-line" {...form.contactProps} placeholder="" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.values.contact ?? ""} onChange={(e) => form.set("contact", e.target.value)} />
      </label>
      {going ? (
        <div className="xk-more">
          <RsvpQuestions form={form} idPrefix={id} askPartyNames={content.askPartyNames} fieldClassName="xk-line" />
        </div>
      ) : null}
      {going && exchange && exchange.join_mode === "rsvp" ? (
        <label className="xk-count">
          <input type="checkbox" checked={form.values.bunot !== "no"} onChange={(e) => form.set("bunot", e.target.checked ? "yes" : "no")} />
          <span>
            Count me in for the {draw ? "monito monita" : "gift exchange"}
            {exchange.budget ? (
              <em style={{ whiteSpace: "nowrap" }}>
                {" "}
                · {peso(exchange.budget)}
                {exchange.kind === "weekly" && exchange.weekly_budget ? ` + ${peso(exchange.weekly_budget)} a week` : ""}
              </em>
            ) : null}
          </span>
        </label>
      ) : null}
      {form.error ? (
        <p className="xk-error" role="alert">
          {form.error}
        </p>
      ) : null}
      <button type="submit" className="xk-btn" disabled={form.state === "submitting" || editor} title={editor ? "Guests can reply once your invite is published" : undefined}>
        {form.state === "submitting" ? "Sending…" : form.values.attending === "no" ? "Send" : customValue(content, "rsvpButton") || copy.send}
      </button>
      {editor ? <p className="xk-dim">Preview only. Guests can reply once the invite is published.</p> : null}
    </form>
  );

  const heading = <Field as="h2" className="xk-reply__h" path="custom.rsvpTitle" value={customValue(content, "rsvpTitle")} fallback={copy.title} placeholder="" editor={editor} />;
  return <>{frame({ heading, kicker: form.replyBy ?? "", body, done, going })}</>;
}

/** Days (or hours, on the day) until the party; null once it has started. */
export function useCountdown(iso: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  const d = dateOf(iso);
  if (!d) return null;
  const ms = d.getTime() - now;
  if (ms <= 0) return null;
  const days = Math.floor(ms / 86_400_000);
  if (days >= 1) return days === 1 ? "1 day to go" : `${days} days to go`;
  const hours = Math.max(1, Math.round(ms / 3_600_000));
  return hours === 1 ? "1 hour to go" : `${hours} hours to go`;
}

/**
 * The scene stays put behind the whole page (Dec 14 2026: a separate background below the hero read
 * as an abrupt change). The picture is pinned to the screen (sticky, covering it like a photo, from
 * the top), and the cards scroll up over the same scene, which dims a little as they come. In the
 * builder (and gallery cards) the picture is simply the top of the page, as before.
 */
export const XK_PIN_CSS = `
.xk-pin{position:relative}
.xk-pin.is-pinned{position:sticky;top:0;height:100svh;overflow:hidden;z-index:0}
.xk-pin.is-pinned>section{position:absolute;left:50%;top:0;width:max(100%,calc(100svh * var(--arn)));translate:-50% 0;container-type:inline-size}
.xk-pin.is-pinned::after{content:"";position:absolute;inset:0;z-index:5;pointer-events:none;background:rgba(5,4,8,.55);opacity:calc(var(--dim,0) * .85)}
.xk-pin.is-pinned+*{position:relative;z-index:1;background:none!important}
.xk-pin.is-pinned+*::before{display:none!important}
/* the hero's words fade as the cards come up, so only the scene stays behind them */
.xk-pin.is-pinned .xk-fade{opacity:calc(1 - var(--dim,0) * 1.6)}
`;

/** How far the page has scrolled past the first screen (0 to 1), written as --dim on the pinned scene. */
export function usePinDim(on: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    let raf = 0;
    const set = () => {
      raf = 0;
      el.style.setProperty("--dim", String(Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.8)))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(set);
    };
    set();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [on]);
  return ref;
}

/** Which picture this page shows: the tall (phone) or wide one, by the design's own width (the
 *  builder's phone preview is narrow in a wide window). Only that picture's files are loaded. */
export function useShot() {
  const ref = useRef<HTMLDivElement>(null);
  const [shot, setShot] = useState<"tall" | "wide">(() => (typeof window !== "undefined" && window.innerWidth <= 700 ? "tall" : "wide"));
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setShot(e.contentRect.width <= 700 ? "tall" : "wide"));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, shot] as const;
}
