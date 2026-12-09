import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import type { TemplateProps } from "../../engine/registry";
import { usePrefersReducedMotion } from "../../engine/motion";
import { resolveEventTheme } from "../../engine/theme";
import type { BaseTemplateSettings } from "../../presentation/types";
import { loadFontFamilies } from "../../presentation/loadFonts";
import { creditHref, useSiteCredit } from "../../engine/siteCredit";
import { customValue } from "../../content/custom";
import type { EventContent } from "../../content/types";
import { parseEventDate } from "../../content/parseEventDate";
import { useRsvpForm } from "../../spec/runtime/useRsvpForm";
import VenueLinks from "../shared/VenueLinks";
import RsvpQuestions from "../shared/RsvpQuestions";
import { AddItem, Field, HiddenSection, siteEdit, TimeField } from "../shared/siteEdit";
import { eventIsOver, timeOf } from "../under-glass/content";
import { clockOf } from "../../content/scheduleTime";
import { exchangeForInvite, niceDate, peso, type ExchangeInfo } from "@/pages/tools/bunot/api";
import { XMAS_CSS } from "./styles";
import type { ChristmasLook } from "./looks";

/**
 * The Christmas party invites (free, Dec 2026): Office desk, The gift table, Raffle night. Each opens
 * on a paper theatre rendered in Blender with the party's name in its calm sky and snow falling over
 * it (looks.ts). Below, each is its own set of paper things, never a form:
 *   desk   — the party on a desk: a tear-off calendar, sticky notes, a to-do list, a gift tag, and
 *            the reply as an office memo.
 *   table  — a Noche Buena menu card (the night served as courses), a gift tag, and the reply as a
 *            folded place card.
 *   raffle — a theatre programme (tonight's lineup), the exchange as a prize card, and the reply as
 *            a red raffle ticket with its stub.
 * The exchange (when the party has a Bunot exchange) shows its kind, budget and weeks; a guest who
 * replies yes is counted in (unless they untick it) and gets their own paper link.
 */

const KIND: Record<string, string> = { weekly: "Monito monita, weekly gifts", once: "Monito monita, one gift", numbers: "Bring a gift, draw a number", steal: "White elephant" };

const FLAKES = Array.from({ length: 34 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return { left: `${(r(2) * 100).toFixed(1)}%`, size: 2 + Math.round(r(1) * 4), d: `${(10 + r(3) * 9).toFixed(1)}s`, dl: `${(-r(4) * 18).toFixed(1)}s`, s: `${Math.round((r(5) - 0.5) * 60)}px`, o: (0.4 + r(6) * 0.5).toFixed(2) };
});

const dateOf = (iso: string) => {
  const d = iso ? parseEventDate(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};
const longDay = (iso: string) => dateOf(iso)?.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) ?? "";

const lenOf = (c: EventContent) => {
  const n = titleText(c).length;
  return n > 44 ? "longer" : n > 28 ? "long" : n > 16 ? "mid" : undefined;
};
const titleText = (c: EventContent) => customValue(c, "title") || c.hosts.map((h) => h.name.trim()).filter(Boolean).join(" & ") || "Christmas Party";

/** The party's name: the host's title, else "Christmas Party". The last word in italics. */
function Title({ c }: { c: EventContent }) {
  const text = titleText(c);
  const i = text.trimEnd().lastIndexOf(" ");
  // a hyphenated word ("Year-End") never breaks at its hyphen
  const keep = (t: string) => t.split(/(\S*-\S*)/).map((part, k) => (part.includes("-") ? <span key={k} className="xd-nw">{part}</span> : part));
  return i > 0 ? (
    <>
      {keep(text.slice(0, i + 1))}
      <em>{keep(text.slice(i + 1))}</em>
    </>
  ) : (
    <>{keep(text)}</>
  );
}

const SAMPLE_EXCHANGE: ExchangeInfo = {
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

type Variant = "desk" | "table" | "raffle";
const variantOf = (look: ChristmasLook): Variant => (look.id === "xmas-table" ? "table" : look.id === "xmas-raffle" ? "raffle" : "desk");

interface Bits {
  E: boolean;
  ed: ReturnType<typeof siteEdit>;
  content: EventContent;
  vis: BaseTemplateSettings["sectionVisibility"];
  rev: string;
  at: string;
  venue: string;
  address: string;
  schedule: EventContent["schedule"];
  exchange: ExchangeInfo | null;
}

export function ChristmasInvite({ look, content, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings> & { look: ChristmasLook }) {
  loadFontFamilies("xmas", ["Fraunces:ital,opsz,wght@0,9..144,500..700;1,9..144,500..700", "Jost:wght@400;500;600", "Caveat:wght@500;600;700", "Oswald:wght@500;600"]);
  const credit = useSiteCredit();
  const theme = resolveEventTheme(settings);
  const reduced = usePrefersReducedMotion();
  const E = editorPreview;
  const ed = siteEdit(E);
  const vis = settings.sectionVisibility;
  const moving = !reduced && !E && !gallery;
  const variant = variantOf(look);

  // The party's exchange (Bunot), on the published page and in the builder: its kind, budget, weeks.
  const [exchange, setExchange] = useState<ExchangeInfo | null>(demo ? SAMPLE_EXCHANGE : null);
  useEffect(() => {
    if (!(live || E) || !content.slug) return;
    let alive = true;
    void exchangeForInvite(content.slug).then((x) => alive && setExchange(x));
    return () => {
      alive = false;
    };
  }, [live, E, content.slug]);

  // paper things settle in as they come into view. Pieces that mount later (the exchange's gift
  // tag loads after the page, the reply swaps in its thank-you) are picked up too; missed, they'd
  // stay invisible and leave a blank gap on the page.
  useEffect(() => {
    if (!moving) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("is-in"), io.unobserve(e.target))), { threshold: 0.15 });
    const seen = new WeakSet<Element>();
    const watch = () =>
      document.querySelectorAll<HTMLElement>(".xd-reveal:not(.is-in)").forEach((el) => {
        if (!seen.has(el)) (seen.add(el), io.observe(el));
      });
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(document.body, { childList: true, subtree: true });
    // a last resort for anything the observer never reports (an odd scroll container, a print)
    const t = setTimeout(() => document.querySelectorAll(".xd-reveal").forEach((el) => el.classList.add("is-in")), 4000);
    return () => {
      io.disconnect();
      mo.disconnect();
      clearTimeout(t);
    };
  }, [moving]);

  const day = longDay(content.eventDate);
  const at = content.eventDate.includes("T") ? timeOf(content.eventDate) : "";
  const venue = content.primaryLocation.name?.trim() ?? "";
  const address = content.primaryLocation.addressLine?.trim() ?? "";
  // in time order; an item without a time yet goes last (not first, where guests would see it before dinner)
  const schedule = [...content.schedule]
    .sort((a, b) => Number(!clockOf(a.startTime)) - Number(!clockOf(b.startTime)) || a.startTime.localeCompare(b.startTime))
    .filter((s) => E || s.label.trim());
  const faqs = [...content.faqs].sort((a, b) => a.order - b.order).filter((f) => E || f.question.trim());
  const over = !E && eventIsOver(content.eventDate);
  const vars = {
    ["--xd-serif" as string]: theme.displayFont,
    ["--xd-sans" as string]: theme.bodyFont,
    ["--night0" as string]: look.night0,
    ["--night" as string]: look.night,
    ["--night2" as string]: look.night2,
    ["--gold" as string]: look.accent,
    ["--green" as string]: look.button,
    ["--sky-top" as string]: look.sky.top,
    ["--sky-bottom" as string]: look.sky.bottom,
    ["--sky-bottom-m" as string]: look.sky.bottomPhone,
    ["--sky-w" as string]: look.sky.width,
    ["--sky-top-m" as string]: look.sky.topPhone,
    ["--sky-w-m" as string]: look.sky.widthPhone,
  } as CSSProperties;
  const rev = moving ? "xd-reveal" : "";
  const bits: Bits = { E, ed, content, vis, rev, at, venue, address, schedule, exchange };

  const reply = over ? (
    <section className={`xv-over ${rev}`}>
      <p>That was the party.</p>
      <h2>Merry Christmas.</h2>
    </section>
  ) : vis.rsvp !== false ? (
    <section id="rsvp" className={rev} {...ed.section("rsvp")}>
      <Reply content={content} editorPreview={E} exchange={exchange} variant={variant} />
    </section>
  ) : (
    <HiddenSection k="rsvp" label="RSVP" editor={E} />
  );

  return (
    <div className={`xd-root xv-${variant}${gallery ? "" : " xv-page"}`} style={vars}>
      <style>{XMAS_CSS}</style>
      <section className="xd-hero">
        {E ? (
          // the builder's Phone preview is a narrow box in a wide window: pick the picture by the box
          <>
            <img className="xd-hero-wide" src={`/event-templates/${look.id}/hero-wide.webp?v=${look.v}`} alt="" draggable={false} />
            <img className="xd-hero-tall" src={`/event-templates/${look.id}/hero-tall.webp?v=${look.v}`} alt="" draggable={false} />
          </>
        ) : (
          <picture>
            <source media="(max-width: 700px)" srcSet={`/event-templates/${look.id}/hero-tall.webp?v=${look.v}`} />
            <img src={`/event-templates/${look.id}/hero-wide.webp?v=${look.v}`} alt="" draggable={false} />
          </picture>
        )}
        {moving && variant === "desk" ? FLAKES.map((f, i) => <span key={i} className="xd-flake" aria-hidden style={{ left: f.left, width: f.size, height: f.size, ["--d" as string]: f.d, ["--dl" as string]: f.dl, ["--s" as string]: f.s, ["--o" as string]: f.o } as CSSProperties} />) : null}
        <div className="xd-sky">
          {customValue(content, "kicker") || E ? <Field as="p" className="xd-k" path="custom.kicker" value={customValue(content, "kicker")} placeholder="A small line above the name (optional)" editor={E} /> : null}
          {E ? (
            <Field as="h1" className="xd-title" data-len={lenOf(content)} path="custom.title" value={customValue(content, "title")} fallback={titleText(content)} placeholder="" editor={E}>
              <Title c={content} />
            </Field>
          ) : (
            <h1 className="xd-title" data-len={lenOf(content)}>
              <Title c={content} />
            </h1>
          )}
          <p className="xd-when" {...ed.open("dateVenue")}>
            {/* the date and the time each stay whole: on a phone the line breaks between them */}
            {day ? <span className="xd-nw">{day}</span> : null}
            {day && at ? <span className="xd-dot"> · </span> : null}
            {at ? <span className="xd-nw xd-at">{at}</span> : null}
            {!day && !at && E ? "Your date" : null}
            {venue ? <span className="xd-where">{venue}</span> : null}
          </p>
        </div>
      </section>

      {gallery ? null : (
        <div className="xv-body">
          {variant === "desk" ? <DeskBody b={bits} /> : variant === "table" ? <TableBody b={bits} /> : <RaffleBody b={bits} />}
          {vis.faqs === false ? (
            <HiddenSection k="faqs" label="Good to know" editor={E} />
          ) : faqs.length || E ? (
            <section className={`xv-faq ${rev}`} {...ed.section("faqs")}>
              <Field as="h2" path="custom.faqTitle" value={customValue(content, "faqTitle")} fallback="Good to know" placeholder="" editor={E} />
              <div {...ed.list("faqs")}>
                {faqs.map((f) => (
                  <div key={f.id} {...ed.item(f.id)} className="xv-faq__item">
                    <Field as="h3" path="question" value={f.question} placeholder="A question" editor={E} />
                    <Field as="p" path="answer" value={f.answer} placeholder="The answer" editor={E} multiline />
                  </div>
                ))}
              </div>
              <AddItem list="faqs" label="Add a question" editor={E} />
            </section>
          ) : null}
          {reply}
          {credit.show ? <Footer /> : null}
        </div>
      )}
    </div>
  );
}

// ── shared pieces ──────────────────────────────────────────────────────────────

/** The quiet sign-off at the very bottom: who made it, and an invitation to make your own (plus the
 *  guests' own links, when the event has them). */
function Footer() {
  const { slug, photosUrl, tablesUrl } = useSiteCredit();
  const href = creditHref(slug);
  return (
    <footer className="xv-foot">
      <span className="xv-foot__orn" aria-hidden>
        ✦
      </span>
      {tablesUrl || photosUrl ? (
        <p className="xv-foot__guest">
          {tablesUrl ? <a href={tablesUrl}>Find your table</a> : null}
          {photosUrl ? <a href={photosUrl}>Share your photos</a> : null}
        </p>
      ) : null}
      <p className="xv-foot__made">
        Made with love by{" "}
        <a href={href} target="_blank" rel="noopener">
          The RSVP Studio
        </a>
      </p>
      <a className="xv-foot__cta" href={href} target="_blank" rel="noopener">
        Make your own invite
      </a>
    </footer>
  );
}

/** The exchange as a gift tag on a string (desk, table) or a prize card (raffle). */
function Exchange({ b, className }: { b: Bits; className: string }) {
  const { exchange: x, E, ed, vis, rev } = b;
  if (vis.exchange === false) return <HiddenSection k="exchange" label="The exchange" editor={E} />;
  if (!x)
    return E ? (
      <section className={className} {...ed.section("exchange")}>
        <p className="xv-tag__k">The exchange</p>
        <p className="xv-tag__p">Doing a monito monita? On this event’s page in your account, tap “Add a monito monita”. Guests who RSVP yes join the draw, and its budget and weeks show here.</p>
      </section>
    ) : null;
  const draw = x.kind === "weekly" || x.kind === "once";
  return (
    <section className={`${className} ${rev}`} {...ed.section("exchange")}>
      <p className="xv-tag__k">The exchange</p>
      <h2 className="xv-tag__h">{KIND[x.kind] ?? "Exchange gift"}</h2>
      {x.budget || (x.kind === "weekly" && x.weekly_budget) ? (
        <p className="xv-tag__budget">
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
      {x.kind === "weekly" && x.themes.length ? <p className="xv-tag__wk">Weekly themes</p> : null}
      {x.kind === "weekly" && x.themes.length ? (
        <ul className="xv-tag__weeks">
          {x.themes.map((t, i) => (
            <li key={i}>
              <span>{t.date ? niceDate(t.date) : `Week ${i + 1}`}</span> {t.theme}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="xv-tag__p">
        {!draw
          ? "Bring one wrapped gift. We draw at the party."
          : x.join_mode === "list"
            ? "The names are in. Your link to see who you drew is in the group chat."
            : vis.rsvp === false
              ? "Your organizer adds everyone to the draw."
              : `RSVP yes and you’re in the draw${x.draw_on && !x.drawn ? `, names drawn ${niceDate(x.draw_on, true)}` : ""}.`}
      </p>
    </section>
  );
}

function Venue({ b, block = false, align = "center" }: { b: Bits; block?: boolean; align?: "center" | "left" }) {
  const { venue, address, E, content } = b;
  if (!(venue || address || E)) return null;
  return (
    <>
      <Field as={block ? "p" : "b"} path="primaryLocation.name" value={venue} placeholder="The venue" editor={E} />
      {address || E ? <Field as={block ? "p" : "span"} className="xv-dim" path="primaryLocation.addressLine" value={address} placeholder="Address" editor={E} /> : null}
      {venue || address ? (
        <span className="xv-links">
          <VenueLinks content={content} font="var(--xd-sans)" color="currentColor" size={13} align={align} />
        </span>
      ) : null}
    </>
  );
}

// ── Office desk: the party on a desk ─────────────────────────────────────────

function DeskBody({ b }: { b: Bits }) {
  const { E, ed, content, vis, rev, at, schedule } = b;
  const d = dateOf(content.eventDate);
  const dress = customValue(content, "dressCode");
  return (
    <div className="dk-desk">
      {vis.schedule !== false ? (
        <section className="dk-spread" {...ed.section("schedule")}>
          {/* a tear-off desk calendar */}
          <div className={`dk-cal ${rev}`} {...ed.open("dateVenue")}>
            <span className="dk-cal__rings" aria-hidden>
              <i />
              <i />
            </span>
            <span className="dk-cal__mo">{d ? d.toLocaleDateString("en-US", { month: "long" }) : "December"}</span>
            <b className="dk-cal__day">{d ? d.getDate() : "—"}</b>
            <span className="dk-cal__wd">{d ? d.toLocaleDateString("en-US", { weekday: "long" }) : E ? "Set the date" : ""}</span>
            {at ? <span className="dk-cal__time">{at}</span> : null}
          </div>
          {/* sticky notes */}
          <div className="dk-notes">
            {b.venue || b.address || E ? (
              <div className={`dk-note dk-note--p ${rev}`}>
                <span className="dk-note__k">Where</span>
                <Venue b={b} align="left" />
              </div>
            ) : null}
            {dress || E ? (
              <div className={`dk-note dk-note--g ${rev}`}>
                <span className="dk-note__k">Wear</span>
                <Field as="b" path="custom.dressCode" value={dress} placeholder="Red, green or anything sparkly" editor={E} />
              </div>
            ) : null}
          </div>
          {/* the night as a to-do list on a notepad */}
          {schedule.length || E ? (
            <div className={`dk-pad ${rev}`}>
              <Field as="p" className="dk-pad__h" path="custom.detailsTitle" value={customValue(content, "detailsTitle")} fallback="Tonight" placeholder="" editor={E} />
              <ul {...ed.list("schedule")}>
                {schedule.map((s) => (
                  <li key={s.id} {...ed.item(s.id)}>
                    <i aria-hidden />
                    <Field as="b" path="label" value={s.label} placeholder="What’s happening" editor={E} />
                    <TimeField start={s.startTime} end={s.endTime} editor={E} />
                  </li>
                ))}
              </ul>
              <AddItem list="schedule" label={schedule.length ? "Add to the list" : "Add the night"} editor={E} />
            </div>
          ) : null}
        </section>
      ) : (
        <HiddenSection k="schedule" label="The details" editor={E} />
      )}
      <Exchange b={b} className="xv-tag" />
    </div>
  );
}

// ── The gift table: a Noche Buena menu card ──────────────────────────────────

function TableBody({ b }: { b: Bits }) {
  const { E, ed, content, vis, rev, at, schedule } = b;
  const d = dateOf(content.eventDate);
  const dress = customValue(content, "dressCode");
  return (
    <div className="tb-table">
      {vis.schedule !== false ? (
        <section className={`tb-menu ${rev}`} {...ed.section("schedule")}>
          <p className="tb-orn" aria-hidden>
            ✦ ❦ ✦
          </p>
          <Field as="h2" className="tb-date" path="custom.detailsTitle" value={customValue(content, "detailsTitle")} fallback="Tonight" placeholder="" editor={E} />

          <div className="tb-rule" aria-hidden>
            <i />✦<i />
          </div>
          {schedule.length || E ? (
            <ol className="tb-courses" {...ed.list("schedule")}>
              {schedule.map((s) => (
                <li key={s.id} {...ed.item(s.id)}>
                  <Field as="b" path="label" value={s.label} placeholder="What’s happening" editor={E} />
                  <TimeField start={s.startTime} end={s.endTime} editor={E} />
                </li>
              ))}
            </ol>
          ) : null}
          <AddItem list="schedule" label={schedule.length ? "Add to the night" : "Add the night"} editor={E} />
          <div className="tb-rule" aria-hidden>
            <i />✦<i />
          </div>
          <div className="tb-where">
            <Venue b={b} block />
          </div>
          {dress || E ? (
            <p className="tb-wear">
              <span className="tb-wear__k">Dress code</span>
              <Field as="span" path="custom.dressCode" value={dress} placeholder="Something red" editor={E} />
            </p>
          ) : null}
        </section>
      ) : (
        <HiddenSection k="schedule" label="The details" editor={E} />
      )}
      <Exchange b={b} className="xv-tag" />
    </div>
  );
}

// ── Raffle night: a theatre programme ────────────────────────────────────────

function RaffleBody({ b }: { b: Bits }) {
  const { E, ed, content, vis, rev, at, schedule } = b;
  const d = dateOf(content.eventDate);
  const dress = customValue(content, "dressCode");
  return (
    <div className="rf-house">
      {vis.schedule !== false ? (
        <section className={`rf-bill ${rev}`} {...ed.section("schedule")}>
          <Field as="h2" className="rf-bill__title" path="custom.detailsTitle" value={customValue(content, "detailsTitle")} fallback="Tonight’s programme" placeholder="" editor={E} />
          {at && timeOf(schedule[0]?.startTime ?? "") !== at ? (
            <p className="rf-bill__date" {...ed.open("dateVenue")}>
              Doors at {at}
            </p>
          ) : (
            <p className="rf-bill__date" />
          )}
          {schedule.length || E ? (
            <ol className="rf-lineup" {...ed.list("schedule")}>
              {schedule.map((s) => (
                <li key={s.id} {...ed.item(s.id)}>
                  <Field as="b" path="label" value={s.label} placeholder="What’s happening" editor={E} />
                  <i aria-hidden />
                  <TimeField start={s.startTime} end={s.endTime} editor={E} />
                </li>
              ))}
            </ol>
          ) : null}
          <AddItem list="schedule" label={schedule.length ? "Add to the programme" : "Add the programme"} editor={E} />
          <div className="rf-bill__foot">
            <div>
              <span className="rf-foot__k">Venue</span>
              <Venue b={b} block align="left" />
            </div>
            {dress || E ? (
              <div>
                <span className="rf-foot__k">Dress</span>
                <Field as="p" path="custom.dressCode" value={dress} placeholder="Black and gold" editor={E} />
              </div>
            ) : null}
          </div>
        </section>
      ) : (
        <HiddenSection k="schedule" label="The programme" editor={E} />
      )}
      <Exchange b={b} className="rf-prize" />
    </div>
  );
}

// ── the reply: a memo, a place card or a raffle ticket ───────────────────────

const REPLY_COPY: Record<Variant, { title: string; yes: string; no: string; send: string; sent: string }> = {
  desk: { title: "Will you be there?", yes: "I’ll be there", no: "Can’t make it", send: "Send memo", sent: "Memo received." },
  table: { title: "Will you join us?", yes: "Save me a seat", no: "I can’t join", send: "Send my reply", sent: "Your seat is saved." },
  raffle: { title: "Get your ticket", yes: "I’m coming", no: "Can’t make it", send: "Get my ticket", sent: "You’re on the list." },
};

function Reply({ content, editorPreview, exchange, variant }: { content: EventContent; editorPreview: boolean; exchange: ExchangeInfo | null; variant: Variant }) {
  const form = useRsvpForm(content, editorPreview, { asksAttending: true });
  const id = useId();
  const [again, setAgain] = useState(false);
  const copy = REPLY_COPY[variant];
  const going = form.values.attending === "yes";
  const draw = exchange && (exchange.kind === "weekly" || exchange.kind === "once");
  // a ticket number for the raffle: fixed per guest name, so it doesn't change while they type
  const no = String(1000 + ([...(content.slug || "x")].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9000, 7) % 9000)).padStart(4, "0");
  const done = form.state === "success" && !again;

  const inner: ReactNode = done ? (
    <div role="status" className="xv-done">
      <p className="xv-done__k">{form.attending === "no" ? "Reply sent" : copy.sent}</p>
      <h2>{form.attending === "no" ? "We’ll miss you." : "See you there."}</h2>
      {form.attending !== "no" ? <p className="xv-done__p">{customValue(content, "thankYou") || "Merry Christmas. Bring your appetite."}</p> : null}
      {form.exchange ? (
        <div className="xv-done__x">
          <p>{form.exchange.kind === "weekly" || form.exchange.kind === "once" ? "You’re in the monito monita. This link is yours alone: set a PIN and write your wishlist." : "You’re in the exchange gift."}</p>
          {(form.exchange.kind === "weekly" || form.exchange.kind === "once") && form.exchange.url ? (
            <a className="xv-btn xv-btn--gold" href={form.exchange.url}>
              Open my paper
            </a>
          ) : form.exchange.kind === "weekly" || form.exchange.kind === "once" ? (
            <p className="xv-dim">{form.exchange.sent ? "Your link is in your email (or texts). Open it on your own phone." : "Your link was sent when you first replied. Check your email or texts."}</p>
          ) : null}
        </div>
      ) : null}
      {form.copyNote ? <p className="xv-dim">{form.copyNote}</p> : null}
      <button type="button" className="xv-link" onClick={() => setAgain(true)}>
        Change my reply
      </button>
    </div>
  ) : form.closed ? (
    <p className="xv-done__p" role="status">
      {form.closedText}
    </p>
  ) : (
    <form className="xv-form" onSubmit={(e) => (setAgain(false), form.submit(e))} noValidate>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => form.setWebsite(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} aria-hidden />
      {variant === "desk" ? (
        // the memo's header lines, filled in
        <dl className="dk-memo__lines">
          <div>
            <dt>To</dt>
            <Field as="dd" path="custom.memoTo" value={customValue(content, "memoTo")} fallback="The party committee" placeholder="" editor={editorPreview} />
          </div>
          <div>
            <dt>
              <label htmlFor={`${id}-name`}>From</label>
            </dt>
            <dd>
              <input id={`${id}-name`} className="xv-line" type="text" autoComplete="name" autoCapitalize="words" placeholder="Your name" value={form.values.name ?? ""} onChange={(e) => form.set("name", e.target.value)} />
            </dd>
          </div>
          <div>
            <dt>
              <label htmlFor={`${id}-contact`}>{form.contactMode === "mobile" ? "Mobile" : "Email"}</label>
            </dt>
            <dd>
              <input id={`${id}-contact`} className="xv-line" {...form.contactProps} autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.values.contact ?? ""} onChange={(e) => form.set("contact", e.target.value)} />
            </dd>
          </div>
          <div>
            <dt>Re</dt>
            <dd className="xv-choices" role="group" aria-label="Will you come?">
              <button type="button" className={`xv-choice${going ? " is-on" : ""}`} aria-pressed={going} onClick={() => form.set("attending", "yes")}>
                {copy.yes}
              </button>
              <button type="button" className={`xv-choice${form.values.attending === "no" ? " is-on" : ""}`} aria-pressed={form.values.attending === "no"} onClick={() => form.set("attending", "no")}>
                {copy.no}
              </button>
            </dd>
          </div>
        </dl>
      ) : (
        <>
          <div className="xv-choices" role="group" aria-label="Will you come?">
            <button type="button" className={`xv-choice${going ? " is-on" : ""}`} aria-pressed={going} onClick={() => form.set("attending", "yes")}>
              {copy.yes}
            </button>
            <button type="button" className={`xv-choice${form.values.attending === "no" ? " is-on" : ""}`} aria-pressed={form.values.attending === "no"} onClick={() => form.set("attending", "no")}>
              {copy.no}
            </button>
          </div>
          <input aria-label="Your name" className="xv-line" type="text" autoComplete="name" autoCapitalize="words" placeholder="Your name" value={form.values.name ?? ""} onChange={(e) => form.set("name", e.target.value)} />
          <input aria-label={form.contactMode === "mobile" ? "Mobile number" : "Email"} className="xv-line" {...form.contactProps} autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.values.contact ?? ""} onChange={(e) => form.set("contact", e.target.value)} />
        </>
      )}
      {going ? (
        <div className="xv-more">
          <RsvpQuestions form={form} idPrefix={id} askPartyNames={content.askPartyNames} fieldClassName="xv-line" />
        </div>
      ) : null}
      {going && exchange && exchange.join_mode === "rsvp" ? (
        <label className="xv-count">
          <input type="checkbox" checked={form.values.bunot !== "no"} onChange={(e) => form.set("bunot", e.target.checked ? "yes" : "no")} />
          <span>
            Count me in for the {draw ? "monito monita" : "gift exchange"}
            {exchange.budget ? <em className="xd-nw"> · {peso(exchange.budget)}{exchange.kind === "weekly" && exchange.weekly_budget ? ` + ${peso(exchange.weekly_budget)} a week` : ""}</em> : null}
          </span>
        </label>
      ) : null}
      {form.error ? (
        <p className="xv-error" role="alert">
          {form.error}
        </p>
      ) : null}
      <button type="submit" className="xv-btn" disabled={form.state === "submitting" || editorPreview} title={editorPreview ? "Guests can reply once your invite is published" : undefined}>
        {form.state === "submitting" ? "Sending…" : (form.values.attending === "no" ? "Send" : customValue(content, "rsvpButton") || copy.send)}
      </button>
      {editorPreview ? <p className="xv-dim">Preview only. Guests can reply once the invite is published.</p> : null}
    </form>
  );

  const heading = <Field as="h2" className="xv-reply__h" path="custom.rsvpTitle" value={customValue(content, "rsvpTitle")} fallback={copy.title} placeholder="" editor={editorPreview} />;
  const kicker = form.replyBy ?? "RSVP";

  if (variant === "desk")
    return (
      <div className="dk-memo">
        <p className="dk-memo__brand">Memo</p>
        {done ? null : (
          <>
            {form.replyBy ? <p className="xv-dim">{form.replyBy}</p> : null}
            {heading}
          </>
        )}
        {inner}
      </div>
    );
  if (variant === "table")
    return (
      <div className="tb-place">
        <span className="tb-place__fold" aria-hidden />
        {done ? null : (
          <>
            <p className="tb-k">{kicker}</p>
            {heading}
          </>
        )}
        {inner}
      </div>
    );
  return (
    <div className="rf-ticket">
      <div className="rf-ticket__main">
        {done ? null : (
          <p className="rf-ticket__k">
            Admit one · <span>{kicker}</span>
          </p>
        )}
        {done ? null : heading}
        {inner}
      </div>
      <div className="rf-ticket__stub" aria-hidden>
        <span>No.</span>
        <b>{form.values.attending === "no" ? "—" : no}</b>
      </div>
    </div>
  );
}
