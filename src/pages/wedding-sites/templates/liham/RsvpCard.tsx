import { useEffect, useId, useState } from "react";
import type { EventContent } from "../../content/types";
import { customValue } from "../../content/custom";
import { useRsvpForm } from "../../spec/runtime/useRsvpForm";
import RsvpQuestions from "../shared/RsvpQuestions";
import { Field, siteEdit } from "../shared/siteEdit";
import { Rule, Sheet } from "./art";

// The reply card, a smaller card of the letter's stock at the end of the desk: "Joyfully accepts / Regretfully declines" in
// script, how many are coming, the couple's own questions and a note. Posts to the shared RSVP
// endpoint (useRsvpForm).

export default function RsvpCard({ content, editorPreview, names }: { content: EventContent; editorPreview: boolean; names: string }) {
  const E = editorPreview;
  const [done, setDone] = useState(false);
  const form = useRsvpForm(content, E, { asksAttending: true });
  const id = useId();
  const cv = (k: string) => customValue(content, k);
  const thanks = cv("thankYou") || "Thank you. We can’t wait to celebrate with you.";

  useEffect(() => {
    if (form.state === "success") setDone(true);
  }, [form.state]);

  const going = form.values.attending === "yes";
  const choose = (v: "yes" | "no") => {
    form.set("attending", v);
    form.set("guests", v === "no" ? "0" : form.values.guests && form.values.guests !== "0" ? form.values.guests : "1");
  };
  const counts = Array.from({ length: Math.min(form.maxGuests, 6) }, (_, i) => i + 1);

  return (
    <Sheet id="rsvp" tilt={0.35} className="lh-reply" edit={siteEdit(E).section("rsvp")}>
      {done ? (
        <div className="lh-done" role="status">
          <h2 className="lh-title">{form.attending === "no" ? "You’ll Be Missed" : "Thank You"}</h2>
          <Rule />
          <p className="lh-text">{form.attending === "no" ? `Thank you for letting ${names || "us"} know.` : thanks}</p>
          {form.copyNote ? <p className="lh-text lh-text--soft">{form.copyNote}</p> : null}
          <button type="button" className="lh-btn lh-btn--line" onClick={() => setDone(false)}>
            Change my reply
          </button>
        </div>
      ) : (
        <>
          <Field as="h2" path="custom.rsvpTitle" value={cv("rsvpTitle")} fallback="Kindly Reply" placeholder="" editor={E} className="lh-title" />
          <Rule />
          {form.replyBy ? <p className="lh-text lh-text--soft">{form.replyBy}</p> : null}
          {form.closed ? (
            <p className="lh-text" role="status">
              {form.closedText}
            </p>
          ) : (
            <form className="lh-form" onSubmit={form.submit} noValidate>
              <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => form.setWebsite(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} aria-hidden />
              <div>
                <label htmlFor={`${id}-name`}>Your name</label>
                <input id={`${id}-name`} className="lh-field" type="text" autoComplete="name" autoCapitalize="words" placeholder="First and last name" value={form.values.name ?? ""} onChange={(e) => form.set("name", e.target.value)} />
              </div>
              <div className="lh-choice" role="group" aria-label="Will you attend?">
                <button type="button" className={`lh-choice__opt${going ? " is-picked" : ""}`} aria-pressed={going} onClick={() => choose("yes")}>
                  <span className="lh-tick" aria-hidden />
                  Joyfully accepts
                </button>
                <button type="button" className={`lh-choice__opt${form.values.attending === "no" ? " is-picked" : ""}`} aria-pressed={form.values.attending === "no"} onClick={() => choose("no")}>
                  <span className="lh-tick" aria-hidden />
                  Regretfully declines
                </button>
              </div>
              <div>
                <label htmlFor={`${id}-contact`}>{form.contactMode === "mobile" ? "Mobile number" : "Email"}</label>
                <input id={`${id}-contact`} className="lh-field" {...form.contactProps} autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.values.contact ?? ""} onChange={(e) => form.set("contact", e.target.value)} />
              </div>
              {going ? (
                <div>
                  <label htmlFor={`${id}-guests`}>Number attending, including you</label>
                  <div className="lh-count2" id={`${id}-guests`} role="radiogroup" aria-label="Number attending">
                    {counts.map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={(form.values.guests ?? "1") === String(n)} className={`lh-count2__n${(form.values.guests ?? "1") === String(n) ? " is-picked" : ""}`} onClick={() => form.set("guests", String(n))}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              {going ? <RsvpQuestions form={form} idPrefix={id} askPartyNames={content.askPartyNames} fieldClassName="lh-field" /> : null}
              <div>
                <label htmlFor={`${id}-note`}>A note for {names || "the couple"} (optional)</label>
                <textarea id={`${id}-note`} className="lh-field" rows={3} maxLength={500} placeholder="Your wishes…" value={form.values.message ?? ""} onChange={(e) => form.set("message", e.target.value)} />
              </div>
              {form.error ? (
                <p className="lh-error" role="alert">
                  {form.error}
                </p>
              ) : null}
              <button type="submit" className="lh-btn lh-btn--wide" disabled={form.state === "submitting" || E} title={E ? "Guests can reply once your site is published" : undefined}>
                {form.state === "submitting" ? "Sending…" : cv("rsvpButton") || "Send my reply"}
              </button>
            </form>
          )}
        </>
      )}
    </Sheet>
  );
}
