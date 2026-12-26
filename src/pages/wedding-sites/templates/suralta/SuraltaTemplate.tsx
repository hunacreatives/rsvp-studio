import { useEffect, useId, useRef, useState } from "react";
import type { TemplateProps } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { loadFontFamilies } from "../../presentation/loadFonts";
import { creditHref, useSiteCredit } from "../../engine/siteCredit";
import { calendarUrl } from "../../content/calendar";
import { parseEventDate } from "../../content/parseEventDate";
import { useRsvpForm } from "../../spec/runtime/useRsvpForm";
import { DIR, V, shapeNow, start } from "./engine";
import { CSS } from "./style";

/**
 * The Suralta year-end party and retirement celebration (Dec 29 2026): a BESPOKE, semi-custom build for
 * one event. Three screens, one swipe each: gold falls over PIT at dusk and lands as "Jaime" while the
 * town's lights come on; the camera flies down to the gym ("Come as you are"); the reply, and a yes
 * brings the gold down again as "See you!". Moving parts in engine.ts, looks in style.ts; the pictures
 * come from ~/rsvp-renders/yearend (Blender).
 */

// The first picture of this device's flight, asked for the moment this chunk loads.
if (typeof document !== "undefined" && !document.getElementById("suralta-preload")) {
  for (const f of ["off", "s0"]) {
    const l = document.createElement("link"), k = shapeNow();
    l.rel = "preload";
    l.as = "image";
    l.href = `${DIR}${f === "off" ? `off-${k}` : `${k}-s0`}.webp${V}`;
    if (f === "off") l.id = "suralta-preload";
    document.head.appendChild(l);
  }
}

const MAPS = "https://www.google.com/maps/dir/?api=1&destination=11.0533557,124.3880326";
const whenLine = (iso?: string) => {
  const d = iso ? parseEventDate(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "Tuesday, December 29, 10:30 AM";
  const day = d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  return iso?.includes("T") ? `${day}, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : day;
};

export default function SuraltaTemplate({ content, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  loadFontFamilies("suralta", ["Young+Serif", "Instrument+Sans:wght@400;500;600"]);
  const root = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof start> | null>(null);
  const moving = (live || demo) && !editorPreview && !gallery;
  const form = useRsvpForm(content, editorPreview, { asksAttending: true });
  const [done, setDone] = useState<"yes" | "no" | null>(null);
  const credit = useSiteCredit();
  const id = useId();

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const animate = moving && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const html = document.documentElement, bg = html.style.backgroundColor, restore = window.history.scrollRestoration;
    if (moving) {
      // a refresh starts the invitation over, never halfway down with the opening playing behind it
      window.history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
      html.style.backgroundColor = "#20271f";
    }
    const e = start(el, { animate });
    engine.current = e;
    return () => {
      e.dispose();
      engine.current = null;
      if (moving) {
        window.history.scrollRestoration = restore;
        html.style.backgroundColor = bg;
      }
    };
  }, [moving]);

  useEffect(() => {
    if (form.state !== "success") return;
    const kind = form.attending === "no" ? "no" : "yes";
    (document.activeElement as HTMLElement | null)?.blur?.();
    setDone(kind);
    engine.current?.replied(kind);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.state]);

  const again = () => {
    setDone(null);
    engine.current?.again();
  };
  const going = form.attending === "yes";
  const guests = Math.max(1, Number(form.values.guests ?? 1) || 1);
  const pick = (v: "yes" | "no") => {
    form.set("attending", v);
    form.set("guests", v === "no" ? "0" : String(guests));
  };
  // the event's own title in the guest's calendar, not "Jaime Suralta Sr. — You're Invited"
  const cal = calendarUrl(content)?.replace(/([?&]text=)[^&]*/, `$1${encodeURIComponent("Year-End Party & Retirement Celebration, Jaime Suralta Sr.")}`);
  const href = creditHref(credit.slug);

  return (
    <div ref={root} className="ye">
      <style>{CSS}</style>
      <div className="ye-bg" aria-hidden="true">
        <picture className="ye-off">
          <source media="(min-aspect-ratio: 4/5)" srcSet={`${DIR}off-wide.webp${V}`} />
          <img src={`${DIR}off-tall.webp${V}`} alt="" />
        </picture>
        <div className="ye-lit" />
        <div className="ye-sh" />
        <div className="ye-dim" />
      </div>

      <section className="ye-top">
        <div className="ye-gold" aria-hidden="true" />
        <div className="ye-a">
          <p className="sf in">
            Year-End Party
            <br />
            &amp; Retirement Celebration
          </p>
          <p className="in">In honor of</p>
        </div>
        <h1 className="vh">
          Jaime<span> Suralta Sr.</span>
        </h1>
        <div className="ye-b">
          <p className="sf in" aria-hidden="true">
            Suralta Sr.
          </p>
          <p className="w in">
            {whenLine(content.eventDate)}
            <br />
            {content.primaryLocation?.name || "PIT Gymnasium"}
          </p>
        </div>
      </section>

      <section className="ye-info">
        <div>
          <p className="l">What to wear</p>
          <p className="sf">Come as you are.</p>
          <div className="ye-row">
            {cal ? (
              <a className="ye-btn o" href={cal} target="_blank" rel="noopener noreferrer">
                Add to calendar
              </a>
            ) : null}
            <a className="ye-btn o" href={content.primaryLocation?.mapUrl || MAPS} target="_blank" rel="noopener noreferrer">
              Get directions
            </a>
          </div>
        </div>
      </section>

      <section className="ye-rsvp" id="rsvp">
        <div className="ye-gold2" aria-hidden="true" />
        <div className="ye-f">
          <h2>Will you be there?</h2>
          {form.closed ? (
            <p className="ye-by" role="status">
              {form.closedText}
            </p>
          ) : (
            <>
              {form.replyBy ? <p className="ye-by">{form.replyBy}</p> : null}
              <form className={going ? "going" : undefined} onSubmit={form.submit} noValidate>
                <input className="ye-hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={(e) => form.setWebsite(e.target.value)} />
                <div>
                  <label htmlFor={`${id}-n`}>Your name</label>
                  <input id={`${id}-n`} type="text" autoComplete="name" autoCapitalize="words" placeholder="First and last name" value={form.values.name ?? ""} onChange={(e) => form.set("name", e.target.value)} />
                </div>
                <div className="ye-two" role="group" aria-label="Will you be there?">
                  <button type="button" className="ye-pick" aria-pressed={going} onClick={() => pick("yes")}>
                    Yes, I’ll be there
                  </button>
                  <button type="button" className="ye-pick" aria-pressed={form.attending === "no"} onClick={() => pick("no")}>
                    Sorry, I can’t
                  </button>
                </div>
                {going ? (
                  <div className="ye-n" role="group" aria-label="How many are coming, including you">
                    <span>How many, including you?</span>
                    <div>
                      <button type="button" aria-label="One fewer" disabled={guests <= 1} onClick={() => form.set("guests", String(guests - 1))}>
                        −
                      </button>
                      <output aria-live="polite">{guests}</output>
                      <button type="button" aria-label="One more" disabled={guests >= form.maxGuests} onClick={() => form.set("guests", String(guests + 1))}>
                        +
                      </button>
                    </div>
                  </div>
                ) : null}
                <div className="ye-fe">
                  <label htmlFor={`${id}-e`}>Email</label>
                  <input id={`${id}-e`} {...form.contactProps} autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.values.contact ?? ""} onChange={(e) => form.set("contact", e.target.value)} />
                </div>
                {form.error ? (
                  <p className="ye-err" role="alert">
                    {form.error}
                  </p>
                ) : null}
                <button type="submit" className="ye-btn" disabled={form.state === "submitting" || editorPreview}>
                  {form.state === "submitting" ? "Sending…" : "Send my reply"}
                </button>
              </form>
            </>
          )}
        </div>
        <div className="ye-end" role="status">
          {done === "no" ? (
            <>
              <h2>Thank you.</h2>
              <p>We’ll miss you.</p>
            </>
          ) : done === "yes" ? (
            <p>
              <span className="vh">See you! </span>We saved you a seat.
            </p>
          ) : null}
          {done && form.copyNote ? <p>{form.copyNote}</p> : null}
          {done ? (
            <button type="button" className="ye-link" onClick={again}>
              Change my reply
            </button>
          ) : null}
        </div>
        <footer className="ye-foot">
          Made with love by
          <a className="logo" href={href} target="_blank" rel="noopener">
            <img src="/brand/logotype-white.webp" alt="The RSVP Studio" />
          </a>
          <div className="more">
            {credit.tablesUrl ? <a href={credit.tablesUrl}>Find your table</a> : null}
            {credit.photosUrl ? <a href={credit.photosUrl}>Share your photos</a> : null}
            <a href={href} target="_blank" rel="noopener">
              Make your own
            </a>
          </div>
        </footer>
      </section>
    </div>
  );
}
