import { useEffect, useState, type CSSProperties } from "react";
import type { TemplateProps } from "../../engine/registry";
import { usePrefersReducedMotion } from "../../engine/motion";
import { resolveEventTheme } from "../../engine/theme";
import type { BaseTemplateSettings } from "../../presentation/types";
import { loadFontFamilies } from "../../presentation/loadFonts";
import { useSiteCredit } from "../../engine/siteCredit";
import { customValue } from "../../content/custom";
import { AddItem, Field, HiddenSection, siteEdit, TimeField } from "../shared/siteEdit";
import { eventIsOver, timeOf } from "../under-glass/content";
import { ExchangeSection, Faqs, Footer, lenOf, longDay, Reply, sortedSchedule, Title, useCountdown, useExchange, useReveal, Venue } from "../xmas-kit/kit";
import { LAYOUT, TILE_MM } from "./layout";
import { MN_CSS } from "./styles";

/**
 * Media Noche (free, Dec 2026): New Year's Eve from above, on one navy polka-dot cloth the whole page
 * long (rendered in Blender, ~/rsvp-renders/xmas/scripts/medianoche.py). Twelve round fruits ring a
 * round card like the hours of a clock; the party's name is on the card.
 *   opening  — the twelve fruits land round the clock one by one, twelve o'clock first (live only)
 *   ambient  — the hanging lamp sways a little (its light drifts over the table); coins catch the light
 * Below, the night is set out on cream cards on the same cloth, with grapes, coins and a torotot.
 */

const BASE = "/event-templates/xmas-medianoche";
const V = 1;
const FRAME = { tall: { w: 390, h: 844 }, wide: { w: 1150, h: 720 } } as const;
// where the coins lie in each picture (mm from the picture's centre, y up): their glints
const GLINTS = {
  tall: [
    [-95, -62],
    [-70, -88],
    [-118, -80],
    [112, -292],
    [96, -315],
  ],
  wide: [
    [-420, -175],
    [-455, -150],
    [-395, -210],
    [478, 205],
    [505, 180],
  ],
} as const;

function Hero({ shot, moving, landed }: { shot: "tall" | "wide"; moving: boolean; landed: boolean }) {
  const L = LAYOUT[shot];
  const F = FRAME[shot];
  return (
    <div className={`mn-pic mn-pic--${shot}`} aria-hidden>
      <img className="mn-bg" src={`${BASE}/${shot}/bg.webp?v=${V}`} alt="" draggable={false} />
      {Object.entries(L.pieces)
        .filter(([k]) => k.startsWith("fruit-"))
        .map(([k, p]) => {
          const i = Number(k.slice(6));
          return (
            <img
              key={k}
              className={`mn-fruit${moving ? " is-moving" : ""}${landed || !moving ? " is-down" : ""}`}
              src={`${BASE}/${shot}/${k}.webp?v=${V}`}
              alt=""
              draggable={false}
              style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%`, ["--i" as string]: i } as CSSProperties}
            />
          );
        })}
      {/* the lamp's light, drifting a little as it sways */}
      <span className="mn-lamp" style={{ left: `${L.card.x}%`, top: `${L.card.y}%` }} />
      {GLINTS[shot].map(([x, y], i) => (
        <span key={i} className="mn-glint" style={{ left: `${((x + F.w / 2) / F.w) * 100}%`, top: `${((F.h / 2 - y) / F.h) * 100}%`, ["--d" as string]: `${i * 1.7}s` } as CSSProperties} />
      ))}
    </div>
  );
}

export default function XmasMediaNocheTemplate({ content, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  loadFontFamilies("xmas-mn", ["Fraunces:ital,opsz,wght@0,9..144,500..600;1,9..144,500..600", "Jost:wght@400;500;600"]);
  const credit = useSiteCredit();
  const theme = resolveEventTheme(settings);
  const reduced = usePrefersReducedMotion();
  const E = editorPreview;
  const ed = siteEdit(E);
  const vis = settings.sectionVisibility;
  const moving = !reduced && !E && !gallery;
  const exchange = useExchange(content, { live, editor: E, demo });
  useReveal(moving, "mn-reveal");
  const countdown = useCountdown(content.eventDate);

  // the opening: wait for the cloth, then let the fruits land
  const [landed, setLanded] = useState(false);
  useEffect(() => {
    if (!moving) return;
    const t = setTimeout(() => setLanded(true), 350);
    return () => clearTimeout(t);
  }, [moving]);

  const day = longDay(content.eventDate);
  const at = content.eventDate.includes("T") ? timeOf(content.eventDate) : "";
  const schedule = sortedSchedule(content, E);
  const over = !E && eventIsOver(content.eventDate);
  const dress = customValue(content, "dressCode");
  const rev = moving ? "mn-reveal" : "";
  const fallback = "Media Noche";

  const vars = {
    ["--mn-serif" as string]: theme.displayFont,
    ["--mn-sans" as string]: theme.bodyFont,
    ["--cx-t" as string]: LAYOUT.tall.card.x,
    ["--cy-t" as string]: LAYOUT.tall.card.y,
    ["--cr-t" as string]: LAYOUT.tall.card.r,
    ["--cx-w" as string]: LAYOUT.wide.card.x,
    ["--cy-w" as string]: LAYOUT.wide.card.y,
    ["--cr-w" as string]: LAYOUT.wide.card.r,
    ["--tile" as string]: `url(${BASE}/tile.webp?v=${V})`,
    ["--tile-t" as string]: `${(TILE_MM / FRAME.tall.w) * 100}cqw`,
    ["--tile-w" as string]: `${(TILE_MM / FRAME.wide.w) * 100}cqw`,
    ["--hh-t" as string]: `${(FRAME.tall.h / FRAME.tall.w) * 100}cqw`,
    ["--hh-w" as string]: `${(FRAME.wide.h / FRAME.wide.w) * 100}cqw`,
  } as CSSProperties;

  const prop = (name: "grapes" | "coins" | "torotot", cls: string) => {
    const p = LAYOUT.tall.pieces[`prop-${name}`];
    // drawn at the cloth's scale: the tall pictures are 2 px per mm
    return <img className={`mn-prop ${cls}`} src={`${BASE}/${name}-tall.webp?v=${V}`} alt="" aria-hidden draggable={false} style={{ ["--pw" as string]: p.pw / 2 } as CSSProperties} />;
  };

  return (
    <div className={`mn-root${gallery ? "" : " mn-page"}${moving ? " is-moving" : ""}`} style={vars}>
      <style>{MN_CSS}</style>
      <section className="mn-hero">
        <Hero shot="tall" moving={moving} landed={landed} />
        <Hero shot="wide" moving={moving} landed={landed} />
        <div className={`mn-card${moving ? " is-moving" : ""}${landed || !moving ? " is-in" : ""}`}>
          {customValue(content, "kicker") || E ? <Field as="p" className="mn-k" path="custom.kicker" value={customValue(content, "kicker")} placeholder="A small line (optional)" editor={E} /> : null}
          {E ? (
            <Field as="h1" className="mn-title" data-len={lenOf(content, fallback)} path="custom.title" value={customValue(content, "title")} fallback={fallback} placeholder="" editor={E}>
              <Title c={content} fallback={fallback} />
            </Field>
          ) : (
            <h1 className="mn-title" data-len={lenOf(content, fallback)}>
              <Title c={content} fallback={fallback} />
            </h1>
          )}
          <p className="mn-when" {...ed.open("dateVenue")}>
            {day ? <span className="mn-nw">{day}</span> : E ? "Your date" : null}
            {at ? <span className="mn-at">{at}</span> : null}
          </p>
          {countdown && !over ? <p className="mn-count">{countdown}</p> : null}
        </div>
      </section>

      {gallery ? null : (
        <div className="mn-body">
          {vis.schedule !== false ? (
            <div className="mn-slot">
              {prop("grapes", "mn-prop--grapes")}
            <section className={`mn-paper mn-night ${rev}`} {...ed.section("schedule")}>
              <Field as="h2" className="mn-h" path="custom.detailsTitle" value={customValue(content, "detailsTitle")} fallback="The night" placeholder="" editor={E} />
              {schedule.length || E ? (
                <ol className="mn-sched" {...ed.list("schedule")}>
                  {schedule.map((s) => (
                    <li key={s.id} {...ed.item(s.id)}>
                      <TimeField start={s.startTime} end={s.endTime} editor={E} />
                      <Field as="b" path="label" value={s.label} placeholder="What’s happening" editor={E} />
                    </li>
                  ))}
                </ol>
              ) : null}
              <AddItem list="schedule" label={schedule.length ? "Add to the night" : "Add the night"} editor={E} />
            </section>
            </div>
          ) : (
            <HiddenSection k="schedule" label="The night" editor={E} />
          )}

          <div className="mn-slot">
            {prop("coins", "mn-prop--coins")}
          <section className={`mn-paper mn-where ${rev}`} {...ed.open("dateVenue")}>
            <div className="mn-where__col">
              <h2 className="mn-h mn-h--s">Where</h2>
              <Venue content={content} editor={E} />
            </div>
            {dress || E ? (
              <div className="mn-where__col">
                <h2 className="mn-h mn-h--s">Wear</h2>
                <Field as="p" path="custom.dressCode" value={dress} placeholder="Polka dots, for luck" editor={E} />
              </div>
            ) : null}
          </section>
          </div>

          <ExchangeSection x={exchange} editor={E} vis={vis} ed={ed} className="mn-paper mn-x" rev={rev} />
          <Faqs content={content} editor={E} vis={vis} ed={ed} className="mn-paper mn-faq" rev={rev} />

          {over ? (
            <section className={`mn-paper mn-over ${rev}`}>
              <p>That was the night.</p>
              <h2 className="mn-h">Happy New Year.</h2>
            </section>
          ) : vis.rsvp !== false ? (
            <div className="mn-slot">
              {prop("torotot", "mn-prop--torotot")}
            <section id="rsvp" className={`mn-paper mn-reply ${rev}`} {...ed.section("rsvp")}>
              <Reply
                content={content}
                editor={E}
                exchange={exchange}
                copy={{ title: "Will you be there at midnight?", yes: "I’ll be there", no: "Can’t make it", send: "Send my reply", sent: "Reply sent", thanks: "Wear something with dots. Bring your appetite." }}
                frame={({ heading, kicker, body, done }) => (
                  <>
                    {done ? null : (
                      <>
                        {kicker ? <p className="mn-by">{kicker}</p> : null}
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
          {credit.show ? <Footer className="mn-foot" /> : null}
        </div>
      )}
    </div>
  );
}
