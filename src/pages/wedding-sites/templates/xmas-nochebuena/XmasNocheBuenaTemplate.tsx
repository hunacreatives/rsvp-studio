import type { CSSProperties } from "react";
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
import { TB_CSS } from "./styles";

/**
 * The gift table (free, Dec 2026): the Noche Buena table from above by candlelight, rendered in
 * Blender (~/rsvp-renders/xmas/scripts/table.py). The party's name is printed on the menu card at
 * the head of the table. The table stays put behind the whole page (kit XK_PIN_CSS); the cards come
 * up over it.
 *   opening  — the candles light one by one: whole rendered frames (state-k = the first k candles
 *              lit) fade in over each other, so the glow really falls on the queso and the cloth
 *   ambient  — a soft glow over each flame flickers on its own beat
 * Only the picture for this width is loaded (tall on phones, wide otherwise).
 */

const BASE = "/event-templates/xmas-nochebuena";
const V = 2;

function Picture({ shot, moving }: { shot: "tall" | "wide"; moving: boolean }) {
  const L = LAYOUT[shot];
  const last = L.states - 1;
  // still (builder, gallery, reduced motion): the table with every candle lit, one picture
  const states = moving ? Array.from({ length: L.states }, (_, k) => k) : [last];
  return (
    <div className="tb-pic" aria-hidden>
      {states.map((k) => (
        <img
          key={k}
          className={`tb-state${moving && k > 0 ? " is-moving" : ""}`}
          src={`${BASE}/${shot}/state-${k}.webp?v=${V}`}
          alt=""
          draggable={false}
          style={{ ["--i" as string]: k - 1 } as CSSProperties}
        />
      ))}
      {L.flames.map(([x, y], i) => (
        <span
          key={i}
          className={`tb-glow${moving ? " is-moving" : ""}`}
          style={{ left: `${x}%`, top: `${y}%`, ["--i" as string]: i, ["--fd" as string]: `${1.6 + i * 0.37}s` } as CSSProperties}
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
  // the table stays behind the whole page (not in the builder or a gallery card)
  const pinned = !E && !gallery;
  const pin = usePinDim(pinned);
  const [rootRef, shot] = useShot();
  useReveal(moving, "tb-reveal");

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
    ["--arn-t" as string]: LAYOUT.tall.px[0] / LAYOUT.tall.px[1],
    ["--arn-w" as string]: LAYOUT.wide.px[0] / LAYOUT.wide.px[1],
  } as CSSProperties;

  return (
    <div ref={rootRef} className={`tb-root${gallery ? "" : " tb-page"}${moving ? " is-moving" : ""}`} style={vars}>
      <style>{TB_CSS + XK_PIN_CSS}</style>
      <div ref={pin} className={`xk-pin${pinned ? " is-pinned" : ""}`}>
      <section className="tb-hero">
        <Picture shot={shot} moving={moving} />
        {/* the words printed on the menu card */}
        <div className="tb-menu xk-fade">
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
      </div>

      {gallery ? null : (
        <div className="tb-body">
          {vis.schedule !== false ? (
            <div className="tb-slot">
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
