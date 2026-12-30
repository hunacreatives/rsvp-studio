import { useEffect, useId, useState } from "react";
import type { EventContent } from "../../content/types";
import { customValue } from "../../content/custom";
import { useRsvpForm } from "../../spec/runtime/useRsvpForm";
import RsvpQuestions from "../shared/RsvpQuestions";
import { Field } from "../shared/siteEdit";

// The reply, straight on the dark band: coming or not, how many, food, the couple's own questions and
// a note. Posts to the shared RSVP endpoint (useRsvpForm).

export default function RsvpCard({ content, editorPreview: E, names }: { content: EventContent; editorPreview: boolean; names: string }) {
  const [done, setDone] = useState(false);
  const form = useRsvpForm(content, E, { asksAttending: true });
  const id = useId();
  const cv = (k: string) => customValue(content, k);

  useEffect(() => {
    if (form.state === "success") setDone(true);
  }, [form.state]);

  const going = form.values.attending === "yes";
  const guests = form.values.guests ?? "1";
  const choose = (v: "yes" | "no") => {
    form.set("attending", v);
    form.set("guests", v === "no" ? "0" : form.values.guests && form.values.guests !== "0" ? form.values.guests : "1");
  };

  if (done)
    return (
      <div className="sq-reply" role="status">
        <h2 className="sq-title">{form.attending === "no" ? "We’ll miss you" : "Yay, see you there"}</h2>
        <p className="sq-text">{form.attending === "no" ? `Thank you for letting ${names || "us"} know.` : cv("thankYou") || "Thank you. We’ve saved you a spot on the dance floor."}</p>
        {form.copyNote ? <p className="sq-text sq-small">{form.copyNote}</p> : null}
        <div className="sq-links">
          <button type="button" className="sq-btn sq-btn--line" onClick={() => setDone(false)}>
            Change my reply
          </button>
        </div>
      </div>
    );

  return (
    <div className="sq-reply">
      <Field as="h2" path="custom.rsvpTitle" value={cv("rsvpTitle")} fallback="Kindly reply" placeholder="" editor={E} className="sq-title" />
      {form.replyBy ? <p className="sq-text">{form.replyBy}</p> : null}
      {form.closed ? (
        <p className="sq-text" role="status">
          {form.closedText}
        </p>
      ) : (
        <form className="sq-form" onSubmit={form.submit} noValidate>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => form.setWebsite(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} aria-hidden />
          <div>
            <label htmlFor={`${id}-name`}>Your name</label>
            <input id={`${id}-name`} className="sq-field" type="text" autoComplete="name" autoCapitalize="words" placeholder="First and last name" value={form.values.name ?? ""} onChange={(e) => form.set("name", e.target.value)} />
          </div>
          <div>
            <label htmlFor={`${id}-contact`}>{form.contactMode === "mobile" ? "Mobile number" : "Email"}</label>
            <input id={`${id}-contact`} className="sq-field" {...form.contactProps} autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.values.contact ?? ""} onChange={(e) => form.set("contact", e.target.value)} />
          </div>
          <fieldset>
            <legend>Will you be there?</legend>
            <div className="sq-choice">
              <button type="button" aria-pressed={going} onClick={() => choose("yes")}>
                Yes, wouldn’t miss it
              </button>
              <button type="button" aria-pressed={form.values.attending === "no"} onClick={() => choose("no")}>
                Sorry, I can’t make it
              </button>
            </div>
          </fieldset>
          {going ? (
            <>
              {form.maxGuests > 1 ? (
                <div>
                  <label id={`${id}-guests`}>How many are coming, including you?</label>
                  <div className="sq-count2" role="radiogroup" aria-labelledby={`${id}-guests`}>
                    {Array.from({ length: Math.min(form.maxGuests, 6) }, (_, i) => String(i + 1)).map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={guests === n} onClick={() => form.set("guests", n)}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <div>
                <label htmlFor={`${id}-food`}>Allergies or food needs (optional)</label>
                <input id={`${id}-food`} className="sq-field" value={form.values.dietary ?? ""} onChange={(e) => form.set("dietary", e.target.value)} />
              </div>
              <RsvpQuestions form={form} idPrefix={id} askPartyNames={content.askPartyNames} fieldClassName="sq-field" fieldStyle={{ fontSize: 17 }} />
            </>
          ) : null}
          <div>
            <label htmlFor={`${id}-note`}>A note for {names || "the couple"} (optional)</label>
            <textarea id={`${id}-note`} className="sq-field" rows={3} maxLength={500} value={form.values.message ?? ""} onChange={(e) => form.set("message", e.target.value)} />
          </div>
          {form.error ? (
            <p className="sq-error" role="alert">
              {form.error}
            </p>
          ) : null}
          <button type="submit" className="sq-btn" disabled={form.state === "submitting" || E} title={E ? "Guests can reply once your site is published" : undefined}>
            {form.state === "submitting" ? "Sending…" : cv("rsvpButton") || "Send my reply"}
          </button>
        </form>
      )}
    </div>
  );
}
