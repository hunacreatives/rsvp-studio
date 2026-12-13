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
import { dateOf, ExchangeSection, Faqs, Footer, lenOf, Reply, sortedSchedule, titleText, useExchange, useReveal, Venue } from "../xmas-kit/kit";
import { LAYOUT } from "./layout";
import { DK_CSS } from "./styles";

/**
 * Office desk (free, Dec 2026): an inter-office envelope on a walnut desk, from above (rendered in
 * Blender, ~/rsvp-renders/xmas/scripts/desk.py). The party's name is written on it in marker, the
 * date is a purple-black office stamp, and the next free line of the routing grid is "Everyone".
 *   opening  — the string unwinds off its two buttons and the flap swings open (a rendered clip of
 *              the envelope's part of the picture, feathered into the still; live only)
 *   ambient  — the string lights twinkle; steam rises off the coffee
 * Below, the same desk: a tear-off calendar, sticky notes, the night as a to-do list, a memo to reply.
 */

const BASE = "/event-templates/xmas-office";
const V = 1;

function Picture({ shot, moving }: { shot: "tall" | "wide"; moving: boolean }) {
  const L = LAYOUT[shot];
  const vid = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const v = vid.current;
    if (!moving || !v) return;
    const t = setTimeout(() => {
      if (v.offsetParent === null) return;
      v.play().catch(() => undefined);
    }, 900);
    return () => clearTimeout(t);
  }, [moving]);
  const box = "open" in L ? (L.open as readonly number[]) : null;
  return (
    <div className={`dk-pic dk-pic--${shot}`} aria-hidden>
      <img className="dk-base" src={`${BASE}/base-${shot}.webp?v=${V}`} alt="" draggable={false} />
      {moving && box ? (
        <video ref={vid} className={`dk-open${on ? " is-on" : ""}`} src={`${BASE}/open-${shot}.mp4?v=${V}`} muted playsInline preload="auto" onPlaying={() => setOn(true)} style={{ left: `${box[0]}%`, top: `${box[1]}%`, width: `${box[2]}%`, height: `${box[3]}%` }} />
      ) : null}
      {moving
        ? L.bulbs.map(([x, y, c], i) => (
            <span key={i} className="dk-twinkle" style={{ left: `${x}%`, top: `${y}%`, ["--c" as string]: `rgb(${c.map((v) => Math.round(Math.min(1, v) * 255)).join(",")})`, ["--d" as string]: `${2.2 + ((i * 41) % 19) / 10}s`, ["--dl" as string]: `-${((i * 29) % 30) / 10}s` } as CSSProperties} />
          ))
        : null}
      {moving
        ? L.mugs.map(([x, y], i) => (
            <span key={i} className="dk-steam" style={{ left: `${x}%`, top: `${y}%` }}>
              <i />
              <i />
              <i />
            </span>
          ))
        : null}
    </div>
  );
}

export default function XmasOfficeTemplate({ content, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  loadFontFamilies("xmas-dk", ["Permanent Marker", "Special Elite", "Caveat:wght@600;700", "Fraunces:ital,opsz,wght@0,9..144,500..600;1,9..144,500", "Jost:wght@400;500;600"]);
  const credit = useSiteCredit();
  const theme = resolveEventTheme(settings);
  const reduced = usePrefersReducedMotion();
  const E = editorPreview;
  const ed = siteEdit(E);
  const vis = settings.sectionVisibility;
  const moving = !reduced && !E && !gallery;
  const exchange = useExchange(content, { live, editor: E, demo });
  useReveal(moving, "dk-reveal");

  const d = dateOf(content.eventDate);
  const at = content.eventDate.includes("T") ? timeOf(content.eventDate) : "";
  const venue = content.primaryLocation.name?.trim() ?? "";
  const schedule = sortedSchedule(content, E);
  const over = !E && eventIsOver(content.eventDate);
  const dress = customValue(content, "dressCode");
  const rev = moving ? "dk-reveal" : "";
  const fallback = "Christmas Party";
  const stampDate = d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }).replace(",", "").toUpperCase() : "";

  const env = (e: { c: readonly number[]; w: number; h: number; rot: number }, k: string) => ({ [`--ex-${k}`]: e.c[0], [`--ey-${k}`]: e.c[1], [`--ew-${k}`]: e.w, [`--eh-${k}`]: e.h, [`--er-${k}`]: `${-e.rot}deg` });
  const vars = {
    ["--dk-serif" as string]: theme.displayFont,
    ["--dk-sans" as string]: theme.bodyFont,
    ...env(LAYOUT.tall.env, "t"),
    ...env(LAYOUT.wide.env, "w"),
    ["--ar-t" as string]: `${LAYOUT.tall.px[0]}/${LAYOUT.tall.px[1]}`,
    ["--ar-w" as string]: `${LAYOUT.wide.px[0]}/${LAYOUT.wide.px[1]}`,
    ["--wood" as string]: `url(${BASE}/wood.webp?v=${V})`,
  } as CSSProperties;

  const thing = (name: keyof typeof LAYOUT.props, cls: string) => {
    const p = LAYOUT.props[name];
    return p ? <img className={`dk-thing ${cls}`} src={`${BASE}/${name}.webp?v=${V}`} alt="" aria-hidden draggable={false} style={{ ["--pw" as string]: p.pw / LAYOUT.pxmm } as CSSProperties} /> : null;
  };

  return (
    <div className={`dk-root${gallery ? "" : " dk-page"}${moving ? " is-moving" : ""}`} style={vars}>
      <style>{DK_CSS}</style>
      <section className="dk-hero">
        <Picture shot="tall" moving={moving} />
        <Picture shot="wide" moving={moving} />
        {/* the words on the envelope, turned with it */}
        <div className="dk-env">
          {E ? (
            <Field as="h1" className="dk-marker" data-len={lenOf(content, fallback)} path="custom.title" value={customValue(content, "title")} fallback={fallback} placeholder="" editor={E}>
              {titleText(content, fallback)}
            </Field>
          ) : (
            <h1 className="dk-marker" data-len={lenOf(content, fallback)}>
              {titleText(content, fallback)}
            </h1>
          )}
          <p className="dk-route">
            <Field as="span" className="dk-route__to" path="custom.routeTo" value={customValue(content, "routeTo")} fallback="Everyone" placeholder="" editor={E} />
            <Field as="span" className="dk-route__dept" path="custom.routeDept" value={customValue(content, "routeDept")} fallback="All depts." placeholder="" editor={E} />
          </p>
          <p className="dk-stamp" {...ed.open("dateVenue")}>
            <b>{stampDate || (E ? "SET DATE" : "")}</b>
            {[at, venue].filter(Boolean).join(" · ")}
          </p>
        </div>
      </section>

      {gallery ? null : (
        <div className="dk-body">
          {vis.schedule !== false ? (
            <div className="dk-spread" {...ed.section("schedule")}>
              {thing("plant", "dk-thing--plant")}
              {/* a tear-off desk calendar */}
              <div className={`dk-cal ${rev}`} {...ed.open("dateVenue")}>
                <span className="dk-cal__mo">{d ? d.toLocaleDateString("en-US", { month: "long" }) : "December"}</span>
                <b className="dk-cal__day">{d ? d.getDate() : "—"}</b>
                <span className="dk-cal__wd">{d ? d.toLocaleDateString("en-US", { weekday: "long" }) : E ? "Set the date" : ""}</span>
                {at ? <span className="dk-cal__time">{at}</span> : null}
              </div>
              <div className="dk-notes">
                {venue || content.primaryLocation.addressLine || E ? (
                  <div className={`dk-note dk-note--y ${rev}`}>
                    <h2 className="dk-note__k">Where</h2>
                    <Venue content={content} editor={E} align="left" />
                  </div>
                ) : null}
                {dress || E ? (
                  <div className={`dk-note dk-note--g ${rev}`}>
                    <h2 className="dk-note__k">Wear</h2>
                    <Field as="p" path="custom.dressCode" value={dress} placeholder="Red, green or anything sparkly" editor={E} />
                  </div>
                ) : null}
              </div>
              {schedule.length || E ? (
                <div className={`dk-pad ${rev}`}>
                  <Field as="h2" className="dk-pad__h" path="custom.detailsTitle" value={customValue(content, "detailsTitle")} fallback="To do tonight" placeholder="" editor={E} />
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
            </div>
          ) : (
            <HiddenSection k="schedule" label="The details" editor={E} />
          )}

          <div className="dk-slot">
            {thing("cane", "dk-thing--cane")}
            <ExchangeSection x={exchange} editor={E} vis={vis} ed={ed} className="dk-tag" rev={rev} />
          </div>
          <Faqs content={content} editor={E} vis={vis} ed={ed} className="dk-paper dk-faq" rev={rev} />

          {over ? (
            <section className={`dk-paper dk-over ${rev}`}>
              <p>That was the party.</p>
              <h2 className="dk-h">Merry Christmas.</h2>
            </section>
          ) : vis.rsvp !== false ? (
            <div className="dk-slot">
              {thing("stapler", "dk-thing--stapler")}
              <section id="rsvp" className={`dk-paper dk-memo ${rev}`} {...ed.section("rsvp")}>
                <Reply
                  content={content}
                  editor={E}
                  exchange={exchange}
                  copy={{ title: "Will you be there?", yes: "I’ll be there", no: "Can’t make it", send: "Send memo", sent: "Memo received", thanks: "Merry Christmas. Bring your appetite." }}
                  frame={({ heading, kicker, body, done }) => (
                    <>
                      <p className="dk-memo__brand">Memo</p>
                      {done ? null : (
                        <>
                          <p className="dk-memo__to">
                            <span>To</span> <Field as="b" path="custom.memoTo" value={customValue(content, "memoTo")} fallback="The party committee" placeholder="" editor={E} />
                          </p>
                          {kicker ? <p className="dk-memo__by">{kicker}</p> : null}
                          {heading}
                        </>
                      )}
                      {body}
                    </>
                  )}
                />
              </section>
            </div>
          ) : (
            <HiddenSection k="rsvp" label="RSVP" editor={E} />
          )}
          {credit.show ? <Footer className="dk-foot" /> : null}
        </div>
      )}
    </div>
  );
}
