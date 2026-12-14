import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { TemplateProps } from "../../engine/registry";
import { usePrefersReducedMotion } from "../../engine/motion";
import { resolveEventTheme } from "../../engine/theme";
import type { BaseTemplateSettings } from "../../presentation/types";
import { loadFontFamilies } from "../../presentation/loadFonts";
import { useSiteCredit } from "../../engine/siteCredit";
import { customValue } from "../../content/custom";
import { AddItem, Field, HiddenSection, siteEdit, TimeField } from "../shared/siteEdit";
import { eventIsOver, timeOf } from "../under-glass/content";
import { ExchangeSection, Faqs, Footer, lenOf, longDay, Reply, sortedSchedule, Title, useExchange, usePinDim, useReveal, useShot, Venue, XK_PIN_CSS } from "../xmas-kit/kit";
import { LAYOUT } from "./layout";
import { RF_CSS } from "./styles";

/**
 * Raffle night (free, Dec 2026): the party stage, side-on (rendered in Blender,
 * ~/rsvp-renders/xmas/scripts/raffle.py): gold foil-fringe backdrop, velvet curtains, a brass wire
 * drum full of tickets under a spotlight, the party's name in the dark above it.
 *   opening  — the drum turns three times and settles (a rendered clip of the drum's corner of the
 *              picture, edges feathered into the still; live only)
 *   ambient  — the fringe shimmers, the haze drifts, the marquee bulbs chase
 *   reply    — a yes tears your ticket off: its stub drops away with your number
 * The stage stays pinned behind the whole page; the programme, the prize card and the ticket scroll
 * up over it.
 */

const BASE = "/event-templates/xmas-stage";
const V = 2;

function Picture({ shot, moving }: { shot: "tall" | "wide"; moving: boolean }) {
  const L = LAYOUT[shot];
  const vid = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const v = vid.current;
    if (!moving || !v) return;
    // only the clip for the picture on show plays (the other is display:none)
    const t = setTimeout(() => {
      if (v.offsetParent === null) return;
      v.play().catch(() => undefined);
    }, 600);
    return () => clearTimeout(t);
  }, [moving]);
  const box = "spin" in L ? (L.spin as readonly number[]) : null;
  return (
    <div className={`rf-pic rf-pic--${shot}`} aria-hidden>
      <img className="rf-base" src={`${BASE}/base-${shot}.webp?v=${V}`} alt="" draggable={false} />
      {moving && box ? (
        <video
          ref={vid}
          className={`rf-spin${playing ? " is-on" : ""}`}
          src={`${BASE}/spin-${shot}.mp4?v=${V}`}
          muted
          playsInline
          preload="auto"
          onPlaying={() => setPlaying(true)}
          style={{ left: `${box[0]}%`, top: `${box[1]}%`, width: `${box[2]}%`, height: `${box[3]}%` }}
        />
      ) : null}
      {moving ? <span className="rf-shimmer" /> : null}
      {moving ? <span className="rf-haze" /> : null}
      {moving ? (L.marquee as readonly (readonly number[])[]).map(([x, y], i) => <span key={i} className="rf-bulb" style={{ left: `${x}%`, top: `${y}%`, ["--i" as string]: i % 6 } as CSSProperties} />) : null}
    </div>
  );
}

export default function XmasStageTemplate({ content, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  loadFontFamilies("xmas-rf", ["Playfair Display:ital,wght@0,600;1,600", "Jost:wght@400;500;600", "Oswald:wght@500;600"]);
  const credit = useSiteCredit();
  const theme = resolveEventTheme(settings);
  const reduced = usePrefersReducedMotion();
  const E = editorPreview;
  const ed = siteEdit(E);
  const vis = settings.sectionVisibility;
  const moving = !reduced && !E && !gallery;
  const exchange = useExchange(content, { live, editor: E, demo });
  const pinned = !E && !gallery;
  const pin = usePinDim(pinned);
  const [rootRef, shot] = useShot();
  useReveal(moving, "rf-reveal");
  const [torn, setTorn] = useState(false);

  const day = longDay(content.eventDate);
  const at = content.eventDate.includes("T") ? timeOf(content.eventDate) : "";
  const venue = content.primaryLocation.name?.trim() ?? "";
  const schedule = sortedSchedule(content, E);
  const over = !E && eventIsOver(content.eventDate);
  const dress = customValue(content, "dressCode");
  const rev = moving ? "rf-reveal" : "";
  const fallback = "Raffle Night";
  // the ticket number: fixed per invite, so it doesn't change while a guest types
  const no = String(1000 + ([...(content.slug || "x")].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9000, 7) % 9000)).padStart(4, "0");

  const vars = {
    ["--rf-serif" as string]: theme.displayFont,
    ["--rf-sans" as string]: theme.bodyFont,
    ["--ar-t" as string]: `${LAYOUT.tall.px[0]}/${LAYOUT.tall.px[1]}`,
    ["--ar-w" as string]: `${LAYOUT.wide.px[0]}/${LAYOUT.wide.px[1]}`,
    ["--arn-t" as string]: LAYOUT.tall.px[0] / LAYOUT.tall.px[1],
    ["--arn-w" as string]: LAYOUT.wide.px[0] / LAYOUT.wide.px[1],
  } as CSSProperties;

  return (
    <div ref={rootRef} className={`rf-root${gallery ? "" : " rf-page"}${moving ? " is-moving" : ""}`} style={vars}>
      <style>{RF_CSS + XK_PIN_CSS}</style>
      <div ref={pin} className={`xk-pin${pinned ? " is-pinned" : ""}`}>
      <section className="rf-hero">
        <Picture shot={shot} moving={moving} />
        <div className="rf-top xk-fade">
          {customValue(content, "kicker") || E ? <Field as="p" className="rf-k" path="custom.kicker" value={customValue(content, "kicker")} placeholder="A small line (optional)" editor={E} /> : null}
          {E ? (
            <Field as="h1" className="rf-title" data-len={lenOf(content, fallback)} path="custom.title" value={customValue(content, "title")} fallback={fallback} placeholder="" editor={E}>
              <Title c={content} fallback={fallback} />
            </Field>
          ) : (
            <h1 className="rf-title" data-len={lenOf(content, fallback)}>
              <Title c={content} fallback={fallback} />
            </h1>
          )}
          <p className="rf-when" {...ed.open("dateVenue")}>
            {day ? <span className="rf-nw">{day}</span> : E ? "Your date" : null}
            {day && at ? <span className="rf-dot"> · </span> : null}
            {at ? <span className="rf-nw">{at}</span> : null}
            {venue ? <span className="rf-where">{venue}</span> : null}
          </p>
        </div>
      </section>
      </div>

      {gallery ? null : (
        <div className="rf-body">
          {vis.schedule !== false ? (
            <section className={`rf-bill ${rev}`} {...ed.section("schedule")}>
              <Field as="h2" className="rf-bill__title" path="custom.detailsTitle" value={customValue(content, "detailsTitle")} fallback="Tonight’s programme" placeholder="" editor={E} />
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
              <div className="rf-bill__foot" {...ed.open("dateVenue")}>
                <div>
                  <h3 className="rf-foot__k">Venue</h3>
                  <Venue content={content} editor={E} align="left" />
                </div>
                {dress || E ? (
                  <div>
                    <h3 className="rf-foot__k">Dress</h3>
                    <Field as="p" path="custom.dressCode" value={dress} placeholder="Black and gold" editor={E} />
                  </div>
                ) : null}
              </div>
            </section>
          ) : (
            <HiddenSection k="schedule" label="The programme" editor={E} />
          )}

          <ExchangeSection x={exchange} editor={E} vis={vis} ed={ed} className="rf-prize" rev={rev} />
          <Faqs content={content} editor={E} vis={vis} ed={ed} className="rf-card rf-faq" rev={rev} />

          {over ? (
            <section className={`rf-card rf-over ${rev}`}>
              <p>That was the party.</p>
              <h2 className="rf-bill__title">Merry Christmas.</h2>
            </section>
          ) : vis.rsvp !== false ? (
            <section id="rsvp" className={`rf-ticket${torn ? " is-torn" : ""} ${rev}`} {...ed.section("rsvp")}>
              <div className="rf-ticket__main">
                <Reply
                  content={content}
                  editor={E}
                  exchange={exchange}
                  onDone={(yes) => yes && moving && setTorn(true)}
                  copy={{ title: "Get your ticket", yes: "I’m coming", no: "Can’t make it", send: "Get my ticket", sent: "You’re on the list", thanks: "Keep your number. The drum turns after dinner." }}
                  frame={({ heading, kicker, body, done }) => (
                    <>
                      {done ? null : (
                        <>
                          {kicker ? <p className="rf-ticket__k">{kicker}</p> : null}
                          {heading}
                        </>
                      )}
                      {body}
                    </>
                  )}
                />
              </div>
              <div className="rf-ticket__stub" aria-hidden>
                <span>No.</span>
                <b>{no}</b>
              </div>
            </section>
          ) : (
            <HiddenSection k="rsvp" label="RSVP" editor={E} />
          )}
          {credit.show ? <Footer className="rf-foot" /> : null}
        </div>
      )}
    </div>
  );
}
