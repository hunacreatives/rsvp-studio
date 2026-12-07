import { useEffect, useId, useState, type ReactNode } from "react";
import type { EventContent } from "../../content/types";
import { customValue } from "../../content/custom";
import { useRsvpForm } from "../../spec/runtime/useRsvpForm";
import RsvpQuestions from "../shared/RsvpQuestions";
import { Field } from "../shared/siteEdit";
import { Crown } from "./art";

// Castle's reply card: "Joyfully accepts" or "Regretfully declines" first, then the name, an
// email for their copy, how many are coming, the hosts' own questions and a note. Posts to the
// shared RSVP endpoint (useRsvpForm); a sent reply turns into a thank-you with a little crown.

export default function RsvpCard({ content, editorPreview, name, credit }: { content: EventContent; editorPreview: boolean; name: string; credit?: ReactNode }) {
  const form = useRsvpForm(content, editorPreview, { asksAttending: true });
  const [done, setDone] = useState(false);
  const id = useId();
  const E = editorPreview;

  useEffect(() => {
    if (form.state === "success") setDone(true);
  }, [form.state]);

  const going = form.values.attending === "yes";
  const open = E || !!form.values.attending;
  const choose = (v: "yes" | "no") => {
    form.set("attending", v);
    form.set("guests", v === "no" ? "0" : form.values.guests && form.values.guests !== "0" ? form.values.guests : "1");
  };
  const counts = Array.from({ length: Math.min(form.maxGuests, 6) }, (_, i) => i + 1);
  const seats = form.invitee?.seatLimit && form.invitee.seats ? form.invitee.seats : 0;
  const guests = form.values.guests ?? "1";

  if (done)
    return (
      <div className="cs-reply cs-reply--done" role="status">
        <Crown className="cs-reply__crown" />
        <p className="cs-kicker">{form.attending === "no" ? "With regret" : "With joy"}</p>
        <h3 className="cs-reply__thanks">{form.attending === "no" ? "We’ll miss you" : "Thank you"}</h3>
        <p className="cs-p">
          {form.attending === "no" ? `Thank you for letting us know. ${name || "She"} will be thinking of you.` : customValue(content, "thankYou") || `We can’t wait to celebrate ${name ? `${name}’s` : "her"} first birthday with you.`}
        </p>
        {form.copyNote ? <p className="cs-small">{form.copyNote}</p> : null}
        <button type="button" className="cs-btn cs-btn--line" onClick={() => setDone(false)}>
          Change my reply
        </button>
        {credit}
      </div>
    );

  return (
    <div className="cs-reply">
      {form.replyBy ? <p className="cs-kicker cs-kicker--soft">{form.replyBy}</p> : null}
      {seats ? <p className="cs-small">We’ve saved {seats} {seats === 1 ? "seat" : "seats"} for you.</p> : null}
      {form.closed ? (
        <p className="cs-p" role="status">
          {form.closedText}
        </p>
      ) : (
        <form className="cs-form" onSubmit={form.submit} noValidate>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => form.setWebsite(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} aria-hidden />
          <div className="cs-choices" role="group" aria-label="Will you attend?">
            <button type="button" className={`cs-choice${going ? " is-on" : ""}`} aria-pressed={going} onClick={() => choose("yes")}>
              <i aria-hidden />
              Joyfully accepts
            </button>
            <button type="button" className={`cs-choice${form.values.attending === "no" ? " is-on" : ""}`} aria-pressed={form.values.attending === "no"} onClick={() => choose("no")}>
              <i aria-hidden />
              Regretfully declines
            </button>
          </div>
          {open ? (
            <div className="cs-fields">
              <label className="cs-line" htmlFor={`${id}-name`}>
                <span>Your name</span>
                <input id={`${id}-name`} className="cs-field" type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="next" value={form.values.name ?? ""} onChange={(e) => form.set("name", e.target.value)} />
              </label>
              <label className="cs-line" htmlFor={`${id}-contact`}>
                <span>{form.contactMode === "mobile" ? "Mobile" : "Email, for your copy"}</span>
                <input id={`${id}-contact`} className="cs-field" {...form.contactProps} placeholder="" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" value={form.values.contact ?? ""} onChange={(e) => form.set("contact", e.target.value)} />
              </label>
              {going ? (
                <div className="cs-count">
                  <span className="cs-line__label">Guests, including you</span>
                  <div className="cs-counts" role="radiogroup" aria-label="Guests, including you">
                    {counts.map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={guests === String(n)} className={`cs-n${guests === String(n) ? " is-on" : ""}`} onClick={() => form.set("guests", String(n))}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              {going ? <RsvpQuestions form={form} idPrefix={id} askPartyNames={content.askPartyNames} labelClassName="cs-line__label cs-qlabel" fieldClassName="cs-field cs-field--box" /> : null}
              <label className="cs-line cs-line--note" htmlFor={`${id}-note`}>
                <span>A message for {name || "the little princess"}</span>
                <textarea id={`${id}-note`} className="cs-field" rows={2} maxLength={500} value={form.values.message ?? ""} onChange={(e) => form.set("message", e.target.value)} />
              </label>
              {form.error ? (
                <p className="cs-error" role="alert">
                  {form.error}
                </p>
              ) : null}
              <button type="submit" className="cs-btn" disabled={form.state === "submitting" || E} title={E ? "Guests can reply once your site is published" : undefined}>
                {form.state === "submitting" ? "Sending…" : <Field path="custom.rsvpButton" value={customValue(content, "rsvpButton")} fallback="Send my reply" placeholder="" editor={E} />}
              </button>
              {E ? <p className="cs-small">Preview only. Guests can reply once your site is published.</p> : null}
            </div>
          ) : null}
        </form>
      )}
      {credit}
    </div>
  );
}
