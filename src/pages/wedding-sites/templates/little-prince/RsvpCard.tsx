import { useEffect, useId, useState } from "react";
import type { EventContent } from "../../content/types";
import { customValue } from "../../content/custom";
import { useRsvpForm } from "../../spec/runtime/useRsvpForm";
import RsvpQuestions from "../shared/RsvpQuestions";
import { Field } from "../shared/siteEdit";
import { birthdayWord } from "../shared/birthday";
import { ageOf } from "./content";
import { Star } from "./art";

// Little Prince's reply card (Castle's, in this design's dress): "Joyfully accepts" or "Regretfully
// declines" first, then the name, an email for their copy, how many are coming, the hosts' own
// questions and a note. Posts to the shared RSVP endpoint (useRsvpForm); a sent reply turns into a
// thank-you under a painted star.

export default function RsvpCard({ content, editorPreview, name }: { content: EventContent; editorPreview: boolean; name: string }) {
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
  // 1 to 5 as buttons; past that (when they may bring more), "More" opens a box to type the number in
  const counts = Array.from({ length: Math.min(form.maxGuests, 5) }, (_, i) => i + 1);
  const canTypeMore = form.maxGuests > 5;
  const [typing, setTyping] = useState(false);
  const typed = (raw: string) => form.set("guests", raw.replace(/\D/g, "").slice(0, 2));
  // on leaving the box: a whole number from 1 to the most they may bring
  const settle = () => {
    const n = Number(form.values.guests);
    form.set("guests", String(Math.min(form.maxGuests, Math.max(1, Number.isFinite(n) && n > 0 ? Math.round(n) : 1))));
  };
  const seats = form.invitee?.seatLimit && form.invitee.seats ? form.invitee.seats : 0;
  const guests = form.values.guests ?? "1";

  if (done)
    return (
      <div className="lp-reply lp-reply--done" role="status">
        <Star className="lp-reply__star" />
        <p className="lp-kicker">{form.attending === "no" ? "With regret" : "With joy"}</p>
        <h3 className="lp-reply__thanks">{form.attending === "no" ? "We’ll miss you" : "Thank you"}</h3>
        <p className="lp-p">
          {form.attending === "no" ? `Thank you for letting us know. ${name || "He"} will be thinking of you.` : customValue(content, "thankYou") || `We can’t wait to celebrate ${name ? `${name}’s` : "his"} ${birthdayWord(ageOf(content) || 1)} birthday with you.`}
        </p>
        {form.copyNote ? <p className="lp-small">{form.copyNote}</p> : null}
        <button type="button" className="lp-btn lp-btn--line" onClick={() => setDone(false)}>
          Change my reply
        </button>
      </div>
    );

  return (
    <div className="lp-reply">
      {form.replyBy ? <p className="lp-kicker lp-reply__by">{form.replyBy}</p> : null}
      {seats ? <p className="lp-small">We’ve saved {seats} {seats === 1 ? "seat" : "seats"} for you.</p> : null}
      {form.closed ? (
        <p className="lp-p" role="status">
          {form.closedText}
        </p>
      ) : (
        <form className="lp-form" onSubmit={form.submit} noValidate>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => form.setWebsite(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} aria-hidden />
          <div className="lp-choices" role="group" aria-label="Will you attend?">
            <button type="button" className={`lp-choice${going ? " is-on" : ""}`} aria-pressed={going} onClick={() => choose("yes")}>
              <i aria-hidden />
              Joyfully accepts
            </button>
            <button type="button" className={`lp-choice${form.values.attending === "no" ? " is-on" : ""}`} aria-pressed={form.values.attending === "no"} onClick={() => choose("no")}>
              <i aria-hidden />
              Regretfully declines
            </button>
          </div>
          {open ? (
            <div className="lp-fields">
              <label className="lp-line" htmlFor={`${id}-name`}>
                <span>Your name</span>
                <input id={`${id}-name`} className="lp-field" type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="next" value={form.values.name ?? ""} onChange={(e) => form.set("name", e.target.value)} />
              </label>
              <label className="lp-line" htmlFor={`${id}-contact`}>
                <span>{form.contactMode === "mobile" ? "Mobile" : "Email, for your copy"}</span>
                <input id={`${id}-contact`} className="lp-field" {...form.contactProps} placeholder="" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" value={form.values.contact ?? ""} onChange={(e) => form.set("contact", e.target.value)} />
              </label>
              {going ? (
                <div className="lp-count-pick">
                  <span className="lp-line__label">Guests, including you</span>
                  <div className="lp-counts" role="radiogroup" aria-label="Guests, including you">
                    {counts.map((n) => {
                      const on = !typing && guests === String(n);
                      return (
                        <button key={n} type="button" role="radio" aria-checked={on} className={`lp-n${on ? " is-on" : ""}`} onClick={() => { setTyping(false); form.set("guests", String(n)); }}>
                          {n}
                        </button>
                      );
                    })}
                    {canTypeMore ? (
                      <button type="button" role="radio" aria-checked={typing} className={`lp-n lp-n--more${typing ? " is-on" : ""}`} onClick={() => { setTyping(true); form.set("guests", Number(guests) > 5 ? guests : ""); }}>
                        More
                      </button>
                    ) : null}
                  </div>
                  {canTypeMore && typing ? (
                    <label className="lp-line lp-count-type" htmlFor={`${id}-guests`}>
                      <span>How many guests in total, including you?</span>
                      <input id={`${id}-guests`} className="lp-field" type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" enterKeyHint="next" placeholder="e.g. 7" autoFocus value={form.values.guests ?? ""} onChange={(e) => typed(e.target.value)} onBlur={settle} />
                      <small className="lp-small">Up to {form.maxGuests}</small>
                    </label>
                  ) : null}
                </div>
              ) : null}
              {going ? <RsvpQuestions form={form} idPrefix={id} askPartyNames={content.askPartyNames} labelClassName="lp-line__label lp-qlabel" fieldClassName="lp-field lp-field--box" /> : null}
              <label className="lp-line lp-line--note" htmlFor={`${id}-note`}>
                <span>A message for {name || "the little prince"}</span>
                <textarea id={`${id}-note`} className="lp-field" rows={2} maxLength={500} value={form.values.message ?? ""} onChange={(e) => form.set("message", e.target.value)} />
              </label>
              {form.error ? (
                <p className="lp-error" role="alert">
                  {form.error}
                </p>
              ) : null}
              <button type="submit" className="lp-btn" disabled={form.state === "submitting" || E} title={E ? "Guests can reply once your site is published" : undefined}>
                {form.state === "submitting" ? "Sending…" : <Field path="custom.rsvpButton" value={customValue(content, "rsvpButton")} fallback="Send my reply" placeholder="" editor={E} />}
              </button>
              {E ? <p className="lp-small">Preview only. Guests can reply once your site is published.</p> : null}
            </div>
          ) : null}
        </form>
      )}
    </div>
  );
}
