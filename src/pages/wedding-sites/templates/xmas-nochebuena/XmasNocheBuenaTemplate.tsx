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
import { ExchangeSection, Faqs, Footer, lenOf, longDay, Reply, sortedSchedule, Title, useExchange, useReveal, Venue } from "../xmas-kit/kit";
import { LAYOUT } from "./layout";
import { TB_CSS } from "./styles";

/**
 * The gift table (free, Dec 2026): the Noche Buena table from above, one long table the whole page
 * (rendered in Blender, ~/rsvp-renders/xmas/scripts/table.py). The party's name is printed on the
 * menu card at the head of the table.
 *   opening  — the candles light one by one: each candle's own light is a separate picture (its
 *              render lit, minus the table with every candle out), added on top, so the glow really
 *              falls on the queso, the flan and the cloth around it (live only; lit in the builder)
 *   ambient  — every flame flickers on its own beat
 * Below, the runner carries on: the night on menu cards, dishes either side.
 */

const BASE = "/event-templates/xmas-nochebuena";
const V = 1;

function Picture({ shot, moving, lit }: { shot: "tall" | "wide"; moving: boolean; lit: boolean }) {
  const L = LAYOUT[shot];
  return (
    <div className={`tb-pic tb-pic--${shot}`} aria-hidden>
      <img className="tb-base" src={`${BASE}/base-${shot}.webp?v=${V}`} alt="" draggable={false} />
      {L.lights.map((l, i) => (
        <img
          key={i}
          className={`tb-light${moving ? " is-moving" : ""}${lit || !moving ? " is-lit" : ""}`}
          src={`${BASE}/light-${shot}-${i}.webp?v=${V}`}
          alt=""
          draggable={false}
          style={{ left: `${l.x}%`, top: `${l.y}%`, width: `${l.w}%`, ["--i" as string]: i, ["--fd" as string]: `${1.7 + i * 0.37}s` } as CSSProperties}
        />
      ))}
    </div>
  );
}

export default function XmasNocheBuenaTemplate({ content, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  loadFontFamilies("xmas-tb", ["Fraunces:ital,opsz,wght@0,9..144,500..600;1,9..144,500..600", "Jost:wght@400;500;600"]);
  const credit = useSiteCredit();
  const theme = resolveEventTheme(settings);
  const reduced = usePrefersReducedMotion();
  const E = editorPreview;
  const ed = siteEdit(E);
  const vis = settings.sectionVisibility;
  const moving = !reduced && !E && !gallery;
  const exchange = useExchange(content, { live, editor: E, demo });
  useReveal(moving, "tb-reveal");

  const [lit, setLit] = useState(false);
  useEffect(() => {
    if (!moving) return;
    const t = setTimeout(() => setLit(true), 300);
    return () => clearTimeout(t);
  }, [moving]);

  const day = longDay(content.eventDate);
  const at = content.eventDate.includes("T") ? timeOf(content.eventDate) : "";
  const schedule = sortedSchedule(content, E);
  const over = !E && eventIsOver(content.eventDate);
  const dress = customValue(content, "dressCode");
  const rev = moving ? "tb-reveal" : "";
  const fallback = "Noche Buena";

  const card = (s: { x: number; y: number; w: number; h: number }, k: string) => ({ [`--kx-${k}`]: s.x, [`--ky-${k}`]: s.y, [`--kw-${k}`]: s.w, [`--kh-${k}`]: s.h });
  const vars = {
    ["--tb-serif" as string]: theme.displayFont,
    ["--tb-sans" as string]: theme.bodyFont,
    ...card(LAYOUT.tall.card, "t"),
    ...card(LAYOUT.wide.card, "w"),
    ["--ar-t" as string]: `${LAYOUT.tall.px[0]}/${LAYOUT.tall.px[1]}`,
    ["--ar-w" as string]: `${LAYOUT.wide.px[0]}/${LAYOUT.wide.px[1]}`,
    ["--mmw-t" as string]: LAYOUT.tall.mm[0],
    ["--mmw-w" as string]: LAYOUT.wide.mm[0],
    ["--linen" as string]: `url(${BASE}/linen.webp?v=${V})`,
    ["--runner" as string]: `url(${BASE}/runner.webp?v=${V})`,
  } as CSSProperties;

  // a dish lying on the cloth beside a card, at the table's scale (the cut-outs are 1.95 px per mm)
  const dish = (name: keyof typeof LAYOUT.props, cls: string) => {
    const p = LAYOUT.props[name];
    return p ? <img className={`tb-dish ${cls}`} src={`${BASE}/${name}.webp?v=${V}`} alt="" aria-hidden draggable={false} style={{ ["--pw" as string]: p.pw / LAYOUT.pxmm } as CSSProperties} /> : null;
  };

  return (
    <div className={`tb-root${gallery ? "" : " tb-page"}${moving ? " is-moving" : ""}`} style={vars}>
      <style>{TB_CSS}</style>
      <section className="tb-hero">
        <Picture shot="tall" moving={moving} lit={lit} />
        <Picture shot="wide" moving={moving} lit={lit} />
        {/* the words printed on the menu card */}
        <div className="tb-menu">
          {customValue(content, "kicker") || E ? <Field as="p" className="tb-k" path="custom.kicker" value={customValue(content, "kicker")} placeholder="A small line (optional)" editor={E} /> : null}
          {E ? (
            <Field as="h1" className="tb-title" data-len={lenOf(content, fallback)} path="custom.title" value={customValue(content, "title")} fallback={fallback} placeholder="" editor={E}>
              <Title c={content} fallback={fallback} />
            </Field>
          ) : (
            <h1 className="tb-title" data-len={lenOf(content, fallback)}>
              <Title c={content} fallback={fallback} />
            </h1>
          )}
          <p className="tb-when" {...ed.open("dateVenue")}>
            {day ? <span className="tb-nw">{day}</span> : E ? "Your date" : null}
            {at ? <span>{at}</span> : null}
          </p>
          {content.primaryLocation.name?.trim() ? (
            <>
              <span className="tb-rule" aria-hidden />
              <p className="tb-where" {...ed.open("dateVenue")}>
                {content.primaryLocation.name.trim()}
              </p>
            </>
          ) : null}
        </div>
      </section>

      {gallery ? null : (
        <div className="tb-body">
          {vis.schedule !== false ? (
            <div className="tb-slot">
              {dish("flan", "tb-dish--r")}
              <section className={`tb-paper tb-night ${rev}`} {...ed.section("schedule")}>
                <p className="tb-orn" aria-hidden>
                  ✦
                </p>
                <Field as="h2" className="tb-h" path="custom.detailsTitle" value={customValue(content, "detailsTitle")} fallback="The night" placeholder="" editor={E} />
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
              </section>
            </div>
          ) : (
            <HiddenSection k="schedule" label="The night" editor={E} />
          )}

          <div className="tb-slot">
            {dish("queso", "tb-dish--l")}
            <section className={`tb-paper tb-where-card ${rev}`} {...ed.open("dateVenue")}>
              <div>
                <h2 className="tb-h tb-h--s">Where</h2>
                <Venue content={content} editor={E} />
              </div>
              {dress || E ? (
                <div>
                  <h2 className="tb-h tb-h--s">Wear</h2>
                  <Field as="p" path="custom.dressCode" value={dress} placeholder="Something red" editor={E} />
                </div>
              ) : null}
            </section>
          </div>

          <div className="tb-slot">
            {dish("bowl", "tb-dish--r")}
            <ExchangeSection x={exchange} editor={E} vis={vis} ed={ed} className="tb-paper tb-x" rev={rev} />
          </div>
          <Faqs content={content} editor={E} vis={vis} ed={ed} className="tb-paper tb-faq" rev={rev} />

          {over ? (
            <section className={`tb-paper tb-over ${rev}`}>
              <p>That was Noche Buena.</p>
              <h2 className="tb-h">Merry Christmas.</h2>
            </section>
          ) : vis.rsvp !== false ? (
            <div className="tb-slot">
              {dish("cake", "tb-dish--l")}
              {dish("gifts", "tb-dish--r tb-dish--low")}
              <section id="rsvp" className={`tb-paper tb-place ${rev}`} {...ed.section("rsvp")}>
                <Reply
                  content={content}
                  editor={E}
                  exchange={exchange}
                  copy={{ title: "Will you join us?", yes: "Save me a seat", no: "I can’t join", send: "Send my reply", sent: "Your seat is saved", thanks: "Merry Christmas. Bring your appetite." }}
                  frame={({ heading, kicker, body, done }) => (
                    <>
                      {done ? null : (
                        <>
                          {kicker ? <p className="tb-by">{kicker}</p> : null}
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
          {credit.show ? <Footer className="tb-foot" /> : null}
        </div>
      )}
    </div>
  );
}
