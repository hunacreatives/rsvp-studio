import { useEffect, useId, useState, type ReactNode } from "react";
import type { EventContent } from "../../content/types";
import { customValue } from "../../content/custom";
import { useRsvpForm } from "../../spec/runtime/useRsvpForm";
import RsvpQuestions from "../shared/RsvpQuestions";
import { Field } from "../shared/siteEdit";

// Rotunda's reply, under the garden table: the name, an email for their copy, "Joyfully
// accepts" or "Regretfully declines" in script, how many are coming, the hosts' own questions
// and a note. Posts to the shared RSVP endpoint (useRsvpForm); a sent reply turns into a
// thank-you in script.

export default function RsvpCard({ content, editorPreview, names, credit }: { content: EventContent; editorPreview: boolean; names: string; credit?: ReactNode }) {
  const form = useRsvpForm(content, editorPreview, { asksAttending: true });
  const [done, setDone] = useState(false);
  const id = useId();
  const E = editorPreview;

  useEffect(() => {
    if (form.state === "success") setDone(true);
  }, [form.state]);

  const attending = form.values.attending ?? "yes";
  const going = attending === "yes";
  const guests = Math.max(1, Number(form.values.guests || 1));
  const max = Math.min(form.maxGuests, 10);
  const seats = form.invitee?.seatLimit && form.invitee.seats ? form.invitee.seats : 0;
  const first = (form.values.name ?? "").trim().split(/\s+/)[0];
  const choose = (v: "yes" | "no") => {
    form.set("attending", v);
    form.set("guests", v === "no" ? "0" : String(guests));
  };
  // the form starts on "Joyfully accepts", like a printed reply card
  useEffect(() => {
    if (!form.values.attending) {
      form.set("attending", "yes");
      form.set("guests", "1");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (done)
    return (
      <div className="rt-thanks" role="status">
        <h3>{form.attending === "no" ? `We’ll miss you${first ? `, ${first}` : ""}` : `Thank you${first ? `, ${first}` : ""}`}</h3>
        <p className="rt-caps">{form.attending === "no" ? "Thank you for letting us know" : customValue(content, "thankYou") || "Your reply is on its way"}</p>
        {names ? <p className="rt-caps">to {names}</p> : null}
        {form.copyNote ? <p className="rt-small">{form.copyNote}</p> : null}
        <button type="button" className="rt-textbtn" onClick={() => setDone(false)}>
          Change my reply
        </button>
        {credit}
      </div>
    );

  return (
    <div className="rt-reply">
      {seats ? <p className="rt-small">We’ve saved {seats} {seats === 1 ? "seat" : "seats"} for you.</p> : null}
      {form.closed ? (
        <p className="rt-small" role="status">
          {form.closedText}
        </p>
      ) : (
        <form className="rt-form" onSubmit={form.submit} noValidate>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => form.setWebsite(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} aria-hidden />
          <div className="rt-f">
            <label htmlFor={`${id}-name`}>Your name</label>
            <input id={`${id}-name`} type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="next" value={form.values.name ?? ""} onChange={(e) => form.set("name", e.target.value)} />
          </div>
          <div className="rt-f">
            <label htmlFor={`${id}-contact`}>{form.contactMode === "mobile" ? "Mobile" : "Email, for your copy"}</label>
            <input id={`${id}-contact`} {...form.contactProps} placeholder="" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" value={form.values.contact ?? ""} onChange={(e) => form.set("contact", e.target.value)} />
          </div>
          <div className="rt-f">
            <span className="rt-label" id={`${id}-att`}>
              Will you attend?
            </span>
            <div className="rt-choice" role="group" aria-labelledby={`${id}-att`}>
              <button type="button" aria-pressed={going} onClick={() => choose("yes")}>
                Joyfully accepts
              </button>
              <button type="button" aria-pressed={!going} onClick={() => choose("no")}>
                Regretfully declines
              </button>
            </div>
          </div>
          {going ? (
            <div className="rt-f">
              <span className="rt-label">Guests, including you</span>
              <div className="rt-count">
                <button type="button" aria-label="One fewer" disabled={guests <= 1} onClick={() => form.set("guests", String(guests - 1))}>
                  &minus;
                </button>
                <output aria-live="polite">{guests}</output>
                <button type="button" aria-label="One more" disabled={guests >= max} onClick={() => form.set("guests", String(guests + 1))}>
                  +
                </button>
              </div>
            </div>
          ) : null}
          {going ? <RsvpQuestions form={form} idPrefix={id} askPartyNames={content.askPartyNames} labelClassName="rt-label" fieldClassName="rt-input" /> : null}
          <div className="rt-f">
            <label htmlFor={`${id}-note`}>A note for the couple</label>
            <textarea id={`${id}-note`} rows={3} maxLength={500} value={form.values.message ?? ""} onChange={(e) => form.set("message", e.target.value)} />
          </div>
          {form.error ? (
            <p className="rt-error" role="alert">
              {form.error}
            </p>
          ) : null}
          <button type="submit" className="rt-send" disabled={form.state === "submitting" || E} title={E ? "Guests can reply once your site is published" : undefined}>
            {form.state === "submitting" ? "Sending…" : <Field path="custom.rsvpButton" value={customValue(content, "rsvpButton")} fallback="Send reply" placeholder="" editor={E} />}
          </button>
          {E ? <p className="rt-small">Preview only. Guests can reply once your site is published.</p> : null}
        </form>
      )}
      {credit}
    </div>
  );
}
