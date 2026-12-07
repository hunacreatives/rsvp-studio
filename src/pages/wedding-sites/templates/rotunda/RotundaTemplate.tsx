import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { TemplateProps } from "../../engine/registry";
import { usePrefersReducedMotion } from "../../engine/motion";
import type { BaseTemplateSettings } from "../../presentation/types";
import { loadFontFamilies } from "../../presentation/loadFonts";
import { CreditLine, useSiteCredit } from "../../engine/siteCredit";
import { customValue } from "../../content/custom";
import { mapHref } from "../shared/VenueLinks";
import { Field, HiddenSection, siteEdit } from "../shared/siteEdit";
import { coupleNames, dateBlock, eventIsOver, replyByLine } from "./content";
import RsvpCard from "./RsvpCard";
import { startScene } from "./scene";
import { ROTUNDA_CSS } from "./styles";

/**
 * Rotunda (weddings, free): a flat invitation for the phone, painted in loose watercolour (a
 * white domed rotunda on its stairs, cypresses, roses, the couple kissing) that moves in one
 * wind. The published page and the design preview:
 *  - open on a bank of peach clouds and one word, ENTER; the clouds part like curtains;
 *  - the painting washes in back to front, the names write themselves, then the wind starts:
 *    the cypresses lean, the flowers bob, the veil lifts, clouds drift, swallows fly;
 *  - one still screen (no scrolling). "Kindly reply" glides down the garden to a table set for a
 *    reply, with the RSVP under it; "Back to the invitation" glides up again.
 *  - On a desktop it is shown as a phone on the right; the left says it is best opened on a
 *    phone, with a QR code to open it there.
 * Builder, gallery card and reduced motion: everything rests in place, the reply follows below.
 */

const FONTS = ["Ms+Madi", "Montserrat:wght@400;500"];

export default function RotundaTemplate({ content, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  const credit = useSiteCredit();
  loadFontFamilies("rotunda", FONTS);
  const reduced = usePrefersReducedMotion();
  const E = editorPreview;
  const full = (live || demo) && !E && !gallery;
  const moving = full && !reduced;
  const ed = siteEdit(E);
  const vis = settings.sectionVisibility;
  const over = !E && eventIsOver(content.eventDate);
  const showRsvp = over || vis.rsvp !== false;

  const pageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const paintRef = useRef<HTMLCanvasElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const rpaintRef = useRef<HTMLCanvasElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const linkRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const sceneRef = useRef<ReturnType<typeof startScene> | null>(null);
  const [toReply] = useState(() => full && typeof window !== "undefined" && window.location.hash === "#rsvp");
  const [go, setGo] = useState(!moving || toReply);
  const [replying, setReplying] = useState(false);
  const [desk, setDesk] = useState(false);
  const [qr, setQr] = useState("");

  const names = customValue(content, "names") || coupleNames(content);
  const date = dateBlock(content.eventDate);
  const town = customValue(content, "town");
  const venue = content.primaryLocation?.name?.trim() ?? "";
  const map = !E ? mapHref(content) : null;
  const byLine = customValue(content, "rsvpBy") || replyByLine(content);
  const textKey = [names, content.eventDate, venue, town, ...["kicker", "inviteLine", "reception", "replyLabel"].map((k) => customValue(content, k))].join("|");

  // the scene (WebGL paintings, clouds, birds, the opening)
  useEffect(() => {
    if (!cardRef.current || !wordsRef.current || !paintRef.current || !skyRef.current) return;
    const s = startScene(
      { card: cardRef.current, words: wordsRef.current, paint: paintRef.current, sky: skyRef.current, rpaint: rpaintRef.current, cover: moving && !toReply ? coverRef.current : null, replyLink: () => linkRef.current },
      { moving, flow: !full, onEntered: () => setGo(true) },
    );
    sceneRef.current = s;
    return () => {
      s.destroy();
      sceneRef.current = null;
    };
  }, [moving, full, toReply, showRsvp]);
  useEffect(() => {
    sceneRef.current?.relayout();
  }, [textKey, desk]);

  // one still screen: the page never scrolls (the reply scrolls inside itself when it must)
  useEffect(() => {
    if (!full) return;
    const html = document.documentElement, prev = html.style.overflow;
    html.style.overflow = "hidden";
    window.scrollTo(0, 0);
    return () => {
      html.style.overflow = prev;
    };
  }, [full]);

  // made for a phone: on a desktop it sits on the right with a QR code to open it on a phone
  useEffect(() => {
    if (!full) return;
    const mq = window.matchMedia("(min-width: 860px) and (hover: hover)");
    const on = () => setDesk(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [full]);
  useEffect(() => {
    if (!desk || qr) return;
    let off = false;
    import("qrcode").then((QR) => QR.toDataURL(window.location.href.split("#")[0], { margin: 0, width: 296, color: { dark: "#3a4335", light: "#00000000" } })).then((u) => !off && setQr(u)).catch(() => {});
    return () => {
      off = true;
    };
  }, [desk, qr]);

  const openReply = () => {
    if (!full) return document.getElementById("rsvp")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setReplying(true);
    sceneRef.current?.replyOpen(true);
    window.setTimeout(() => backRef.current?.focus({ preventScroll: true }), 1500);
  };
  const closeReply = () => {
    setReplying(false);
    sceneRef.current?.replyOpen(false);
    window.setTimeout(() => linkRef.current?.focus({ preventScroll: true }), 1500);
  };
  useEffect(() => {
    if (!toReply || !showRsvp) return;
    const t = window.setTimeout(openReply, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toReply, showRsvp]);
  useEffect(() => {
    if (!replying) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && closeReply();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [replying]);
  // Enter (the key) opens the clouds too
  useEffect(() => {
    if (!moving || toReply || go) return;
    const k = (e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && sceneRef.current?.enter();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [moving, toReply, go]);

  const maker = credit.show ? (
    <p className="rt-credit">
      <CreditLine linkStyle={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: 3 }} />
    </p>
  ) : null;
  const cls = ["rt", full ? "rt--full" : "rt--flow", moving ? "rt--moving" : "", go ? "is-go" : "", desk ? "rt--desk" : ""].filter(Boolean).join(" ");
  const d = (s: number): CSSProperties => ({ transitionDelay: `${s}s` });

  return (
    <div className={cls}>
      <style>{ROTUNDA_CSS}</style>
      {desk ? (
        <aside className="rt-aside">
          {names ? <p className="rt-n">{names}</p> : null}
          <p className="rt-k">Best opened on your phone</p>
          <p className="rt-t">This invitation is made for a phone. Scan the code with your camera to open it there, or explore it right here.</p>
          {qr ? <img src={qr} alt="QR code that opens this invitation" /> : null}
        </aside>
      ) : null}
      <div ref={pageRef} className={`rt-page${replying ? " is-replying" : ""}`}>
        <main ref={cardRef} className="rt-card" aria-hidden={replying || undefined}>
          <canvas ref={paintRef} className="rt-paint" aria-hidden />
          <div ref={skyRef} className="rt-sky" aria-hidden />
          {moving && !toReply ? (
            <div ref={coverRef} className="rt-cover" onClick={() => sceneRef.current?.enter()}>
              <button type="button" className="rt-enter" onClick={(e) => (e.stopPropagation(), sceneRef.current?.enter())}>
                {customValue(content, "enter") || "Enter"}
              </button>
            </div>
          ) : null}
          <div ref={wordsRef} className="rt-words">
            <Field as="p" path="custom.kicker" value={customValue(content, "kicker")} fallback={"Together\nwith their families"} placeholder="" editor={E} multiline className="rt-caps rt-in" style={{ ...d(0.6), whiteSpace: "pre-line" }} />
            <Field as="h1" path="custom.names" value={customValue(content, "names")} fallback={names || "Your names"} placeholder="" editor={E} className="rt-names rt-in" style={d(1.0)} />
            <Field as="p" path="custom.inviteLine" value={customValue(content, "inviteLine")} fallback={"Invite you to join their\nwedding celebration on"} placeholder="" editor={E} multiline className="rt-caps rt-in" style={{ ...d(2.6), whiteSpace: "pre-line" }} />
            {date ? (
              <div {...ed.open("dateVenue")}>
                <p className="rt-caps rt-in" style={{ ...d(3.0), marginTop: "3cqw" }}>
                  {date.month}
                </p>
                <div className="rt-date rt-in" style={d(3.2)}>
                  <span className="rt-date__side">{date.weekday}</span>
                  <span className="rt-date__num">{date.day}</span>
                  <span className="rt-date__side">{date.time}</span>
                </div>
                <p className="rt-caps rt-in" style={d(3.4)}>
                  {date.year}
                </p>
              </div>
            ) : E ? (
              <p className="rt-caps" {...ed.open("dateVenue")}>
                Set your date
              </p>
            ) : null}
            {venue || town || E ? (
              <p className="rt-caps rt-in" style={d(3.7)}>
                {map ? (
                  <a className="rt-venue" href={map} target="_blank" rel="noopener">
                    {[venue, town].filter(Boolean).join(" · ")}
                  </a>
                ) : (
                  <span className="rt-venue">
                    <Field path="primaryLocation.name" value={venue} placeholder="Your venue" editor={E} />
                    {town || E ? " · " : null}
                    <Field path="custom.town" value={town} placeholder="Town" editor={E} />
                  </span>
                )}
              </p>
            ) : null}
            <Field as="p" path="custom.reception" value={customValue(content, "reception")} fallback="Reception to follow" placeholder="" editor={E} className="rt-script rt-in" style={d(4.0)} />
            {over ? (
              <Field as="p" path="custom.afterParty" value={customValue(content, "afterParty")} fallback="Thank you for celebrating with us." placeholder="" editor={E} className="rt-after rt-in" style={d(4.4)} />
            ) : showRsvp ? (
              <button ref={linkRef} type="button" className="rt-link rt-in" style={d(4.4)} onClick={openReply}>
                <Field path="custom.replyLabel" value={customValue(content, "replyLabel")} fallback="Kindly reply" placeholder="" editor={E} />
              </button>
            ) : null}
          </div>
        </main>
        {showRsvp && !over ? (
          <section id="rsvp" className="rt-rs" aria-labelledby="rt-rsvp-h" aria-hidden={full && !replying ? true : undefined} {...ed.section("rsvp")}>
            {full ? (
              <button ref={backRef} type="button" className="rt-back" onClick={closeReply} tabIndex={replying ? 0 : -1}>
                ↑&nbsp; Back to the invitation
              </button>
            ) : null}
            <canvas ref={rpaintRef} className="rt-rpaint" aria-hidden />
            <div className="rt-lock">
              <Field as="p" path="custom.rsvpKicker" value={customValue(content, "rsvpKicker")} fallback="Kindly reply" placeholder="" editor={E} className="rt-kick" />
              <Field as="h2" id="rt-rsvp-h" path="custom.rsvpTitle" value={customValue(content, "rsvpTitle")} fallback="Will you join us?" placeholder="" editor={E} />
              <Field as="p" path="custom.rsvpBy" value={customValue(content, "rsvpBy")} fallback={byLine || undefined} placeholder="by the sixteenth of April" editor={E} className="rt-by" />
              <div className="rt-orn" aria-hidden />
            </div>
            <RsvpCard content={content} editorPreview={E} names={names} credit={maker} />
          </section>
        ) : (
          <>
            {E && vis.rsvp === false ? <HiddenSection k="rsvp" label="RSVP" editor={E} /> : null}
            {maker}
          </>
        )}
      </div>
    </div>
  );
}
