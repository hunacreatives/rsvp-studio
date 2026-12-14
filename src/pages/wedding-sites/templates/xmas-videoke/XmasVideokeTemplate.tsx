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
import { dateOf, ExchangeSection, Faqs, Footer, lenOf, Reply, sortedSchedule, titleText, useExchange, usePinDim, useReveal, useShot, Venue, XK_PIN_CSS } from "../xmas-kit/kit";
import { LAYOUT } from "./layout";
import { VK_CSS } from "./styles";

/**
 * Videoke night (free, Dec 2026): the living-room videoke, front-on (rendered in Blender,
 * ~/rsvp-renders/xmas/scripts/videoke.py). The TV is the invite: the party's name is the song on
 * screen, and it fills in yellow as if sung.
 *   opening  — the lyric fills, word by word, left to right (and again every so often; live only)
 *   ambient  — the Christmas lights twinkle, the parols glow, the screen's backdrop drifts
 *   reply    — a yes ends on the videoke score: it rolls up to 100
 * The room stays pinned behind the whole page; the song-book line-up and cards scroll up over it.
 */

const BASE = "/event-templates/xmas-videoke";
const V = 2;

/** The song number on screen: the date and hour (Dec 18, 7 PM → 12187), or the host's own. */
function songNo(c: { eventDate: string; custom?: Record<string, unknown> }, own: string) {
  if (own.trim()) return own.trim().slice(0, 6);
  const d = dateOf(c.eventDate);
  if (!d) return "12345";
  return `${d.getMonth() + 1}${String(d.getDate()).padStart(2, "0")}${d.getHours() % 10}`;
}

function Picture({ shot, moving, no }: { shot: "tall" | "wide"; moving: boolean; no: string }) {
  const L = LAYOUT[shot];
  return (
    <div className={`vk-pic vk-pic--${shot}`} aria-hidden>
      <img className="vk-bg" src={`${BASE}/bg-${shot}.webp?v=${V}`} alt="" draggable={false} />
      {/* the song number on the videoke box's red LED, the same as on the screen */}
      <span className="vk-led" style={{ left: `${L.led.x}%`, top: `${L.led.y}%`, width: `${L.led.w}%`, height: `${L.led.h}%`, ["--lh" as string]: `${L.led.h}cqw` } as CSSProperties}>
        {no}
      </span>
      {moving
        ? L.bulbs.map(([x, y, c], i) => (
            <span key={i} className="vk-twinkle" style={{ left: `${x}%`, top: `${y}%`, ["--c" as string]: `rgb(${c.map((v) => Math.round(Math.min(1, v) * 255)).join(",")})`, ["--d" as string]: `${2.4 + ((i * 37) % 23) / 10}s`, ["--dl" as string]: `-${((i * 53) % 40) / 10}s` } as CSSProperties} />
          ))
        : null}
      {moving ? L.parols.map(([x, y, r], i) => <span key={i} className="vk-parol" style={{ left: `${x}%`, top: `${y}%`, width: `${r * 5}%`, ["--dl" as string]: `-${i * 2.1}s` } as CSSProperties} />) : null}
    </div>
  );
}

/** The score after a yes: rolls from 00 up to 100. */
function Score({ run }: { run: boolean }) {
  const [n, setN] = useState(run ? 0 : 100);
  const raf = useRef(0);
  useEffect(() => {
    if (!run) return;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 1600);
      setN(Math.round(100 * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [run]);
  return (
    <div className="vk-score" aria-label="Your score: 100">
      <span className="vk-score__k">Score</span>
      <b>{String(n).padStart(2, "0")}</b>
    </div>
  );
}

export default function XmasVideokeTemplate({ content, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  loadFontFamilies("xmas-vk", ["Jost:wght@400;500;600;700", "Fraunces:ital,opsz,wght@0,9..144,500..600;1,9..144,500", "Oswald:wght@500;600"]);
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
  useReveal(moving, "vk-reveal");
  const [scored, setScored] = useState(false);

  const d = dateOf(content.eventDate);
  const day = d ? d.toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric" }) : "";
  const at = content.eventDate.includes("T") ? timeOf(content.eventDate) : "";
  const venue = content.primaryLocation.name?.trim() ?? "";
  const schedule = sortedSchedule(content, E);
  const over = !E && eventIsOver(content.eventDate);
  const dress = customValue(content, "dressCode");
  const no = songNo(content, customValue(content, "songNumber"));
  const rev = moving ? "vk-reveal" : "";
  const fallback = "Videoke Night";

  const scr = (s: { x: number; y: number; w: number; h: number }, k: string) => ({
    [`--sx-${k}`]: s.x,
    [`--sy-${k}`]: s.y,
    [`--sw-${k}`]: s.w,
    [`--sh-${k}`]: s.h,
  });
  const vars = {
    ["--vk-serif" as string]: theme.displayFont,
    ["--vk-sans" as string]: theme.bodyFont,
    ...scr(LAYOUT.tall.screen, "t"),
    ...scr(LAYOUT.wide.screen, "w"),
    ["--ar-t" as string]: `${LAYOUT.tall.px[0]}/${LAYOUT.tall.px[1]}`,
    ["--ar-w" as string]: `${LAYOUT.wide.px[0]}/${LAYOUT.wide.px[1]}`,
    ["--arn-t" as string]: LAYOUT.tall.px[0] / LAYOUT.tall.px[1],
    ["--arn-w" as string]: LAYOUT.wide.px[0] / LAYOUT.wide.px[1],
  } as CSSProperties;

  return (
    <div ref={rootRef} className={`vk-root${gallery ? "" : " vk-page"}${moving ? " is-moving" : ""}`} style={vars}>
      <style>{VK_CSS + XK_PIN_CSS}</style>
      <div ref={pin} className={`xk-pin${pinned ? " is-pinned" : ""}`}>
      <section className="vk-hero">
        <Picture shot={shot} moving={moving} no={no} />
        {/* the TV screen: the backdrop, the song number, the name as the lyric */}
        <div className="vk-screen">
          <span className="vk-scenic" aria-hidden />
          <p className="vk-no xk-fade" aria-hidden>
            ♪ {no}
          </p>
          <p className="vk-res xk-fade" aria-hidden>
            {customValue(content, "kicker") || "Reserve 1"}
          </p>
          <div className="vk-lyric xk-fade" data-len={lenOf(content, fallback)}>
            {E ? (
              <Field as="h1" className="vk-title" path="custom.title" value={customValue(content, "title")} fallback={fallback} placeholder="" editor={E}>
                {titleText(content, fallback)}
              </Field>
            ) : (
              <h1 className="vk-title">
                {/* the same words twice: white underneath, the "sung" yellow wiping over them */}
                <span className="vk-title__base">{titleText(content, fallback)}</span>
                {moving ? (
                  <span className="vk-title__sung" aria-hidden>
                    {titleText(content, fallback)}
                  </span>
                ) : null}
              </h1>
            )}
          </div>
          <p className="vk-sub xk-fade" {...ed.open("dateVenue")}>
            {/* each part stays whole: a narrow screen breaks the line between them, never inside */}
            {[day, at, venue].filter(Boolean).map((t, i) => (
              <span key={i}>
                {/* the dot stays with the part before it, so a new line never starts with one */}
                {i ? "\u00a0· " : ""}
                <span className="vk-nw">{t}</span>
              </span>
            ))}
            {!day && !at && !venue && E ? "Your date" : null}
          </p>
        </div>
      </section>
      </div>

      {gallery ? null : (
        <div className="vk-body">
          {vis.schedule !== false ? (
            <section className={`vk-book ${rev}`} {...ed.section("schedule")}>
              <div className="vk-book__bar" aria-hidden>
                <span>No.</span>
                <span>What’s on</span>
                <span>Time</span>
              </div>
              <Field as="h2" className="vk-h" path="custom.detailsTitle" value={customValue(content, "detailsTitle")} fallback="Tonight’s line-up" placeholder="" editor={E} />
              {schedule.length || E ? (
                <ol className="vk-lineup" {...ed.list("schedule")}>
                  {schedule.map((s, i) => (
                    <li key={s.id} {...ed.item(s.id)}>
                      <span className="vk-lineup__no">{String(Number(no.replace(/\D/g, "") || 0) + i + 1).slice(-5)}</span>
                      <Field as="b" path="label" value={s.label} placeholder="What’s happening" editor={E} />
                      <TimeField start={s.startTime} end={s.endTime} editor={E} />
                    </li>
                  ))}
                </ol>
              ) : null}
              <AddItem list="schedule" label={schedule.length ? "Add to the line-up" : "Add the line-up"} editor={E} />
            </section>
          ) : (
            <HiddenSection k="schedule" label="The line-up" editor={E} />
          )}

          <section className={`vk-card vk-where ${rev}`} {...ed.open("dateVenue")}>
            <div>
              <h2 className="vk-h vk-h--s">Where</h2>
              <Venue content={content} editor={E} align="left" />
            </div>
            {dress || E ? (
              <div>
                <h2 className="vk-h vk-h--s">Wear</h2>
                <Field as="p" path="custom.dressCode" value={dress} placeholder="Something that sparkles" editor={E} />
              </div>
            ) : null}
          </section>

          <ExchangeSection x={exchange} editor={E} vis={vis} ed={ed} className="vk-card vk-x" rev={rev} />
          <Faqs content={content} editor={E} vis={vis} ed={ed} className="vk-card vk-faq" rev={rev} />

          {over ? (
            <section className={`vk-card vk-over ${rev}`}>
              <p>That was the night.</p>
              <h2 className="vk-h">Merry Christmas.</h2>
            </section>
          ) : vis.rsvp !== false ? (
            <div className="vk-slot">
              <section id="rsvp" className={`vk-card vk-reply ${rev}`} {...ed.section("rsvp")}>
                <Reply
                  content={content}
                  editor={E}
                  exchange={exchange}
                  onDone={(yes) => yes && setScored(true)}
                  copy={{ title: "Are you singing with us?", yes: "Count me in", no: "Can’t make it", send: "Reserve my song", sent: "You’re on the list", thanks: "Warm up your voice. The mic is yours after dinner." }}
                  frame={({ heading, kicker, body, done }) => (
                    <>
                      {done ? <Score run={moving && scored} /> : null}
                      {done ? null : (
                        <>
                          {kicker ? <p className="vk-by">{kicker}</p> : null}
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
          {credit.show ? <Footer className="vk-foot" /> : null}
        </div>
      )}
    </div>
  );
}
