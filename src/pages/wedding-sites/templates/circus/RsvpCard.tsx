import { useEffect, useId, useState } from "react";
import type { EventContent } from "../../content/types";
import { customValue } from "../../content/custom";
import { useRsvpForm } from "../../spec/runtime/useRsvpForm";
import RsvpQuestions from "../shared/RsvpQuestions";
import { Field } from "../shared/siteEdit";
import { birthdayWord } from "../shared/birthday";
import { ageOf } from "./content";
import { EL } from "./styles";

// Circus's reply, printed on an admission ticket (the template draws the ticket around it):
// "Count me in!" or "Sadly, I can't" first, then the name, an email for their copy, how many are
// coming, the hosts' own questions and a note. Posts to the shared RSVP endpoint (useRsvpForm); a
// sent reply turns into "See you under the big top!" under a striped circus ball.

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
      <div className="ck-reply ck-reply--done" role="status">
        <img className="ck-el ck-reply__star" src={EL("ball-small")} alt="" aria-hidden />
        <p className="ck-kicker">{form.attending === "no" ? "With regret" : "Your seat is saved"}</p>
        <h3 className="ck-reply__thanks">{form.attending === "no" ? "We’ll miss you!" : "See you under the big top!"}</h3>
        <p className="ck-p">
          {form.attending === "no" ? `Thank you for letting us know. ${name || "Our little star"} will be thinking of you.` : customValue(content, "thankYou") || `We can’t wait to celebrate ${name ? `${name}’s` : "the"} ${birthdayWord(ageOf(content))} birthday with you.`}
        </p>
        {form.copyNote ? <p className="ck-small">{form.copyNote}</p> : null}
        <button type="button" className="ck-btn ck-btn--line" onClick={() => setDone(false)}>
          Change my reply
        </button>
      </div>
    );

  return (
    <div className="ck-reply">
      {form.replyBy ? <p className="ck-kicker ck-reply__by">{replyByLine(form.replyBy)}</p> : null}
      {seats ? <p className="ck-small">We’ve saved {seats} {seats === 1 ? "seat" : "seats"} for you.</p> : null}
      {form.closed ? (
        <p className="ck-p" role="status">
          {form.closedText}
        </p>
      ) : (
        <form className="ck-form" onSubmit={form.submit} noValidate>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => form.setWebsite(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} aria-hidden />
          <div className="ck-choices" role="group" aria-label="Will you attend?">
            <button type="button" className={`ck-choice${going ? " is-on" : ""}`} aria-pressed={going} onClick={() => choose("yes")}>
              <i aria-hidden />
              Count me in!
            </button>
            <button type="button" className={`ck-choice${form.values.attending === "no" ? " is-on" : ""}`} aria-pressed={form.values.attending === "no"} onClick={() => choose("no")}>
              <i aria-hidden />
              Sadly, I can’t
            </button>
          </div>
          {open ? (
            <div className="ck-fields">
              <label className="ck-line" htmlFor={`${id}-name`}>
                <span>Your name</span>
                <input id={`${id}-name`} className="ck-field" type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="next" value={form.values.name ?? ""} onChange={(e) => form.set("name", e.target.value)} />
              </label>
              <label className="ck-line" htmlFor={`${id}-contact`}>
                <span>{form.contactMode === "mobile" ? "Mobile" : "Email, for your copy"}</span>
                <input id={`${id}-contact`} className="ck-field" {...form.contactProps} placeholder="" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" value={form.values.contact ?? ""} onChange={(e) => form.set("contact", e.target.value)} />
              </label>
              {going ? (
                <div className="ck-count-pick">
                  <span className="ck-line__label">Seats, including yours</span>
                  <div className="ck-counts" role="radiogroup" aria-label="Seats, including yours">
                    {counts.map((n) => {
                      const on = !typing && guests === String(n);
                      return (
                        <button key={n} type="button" role="radio" aria-checked={on} className={`ck-n${on ? " is-on" : ""}`} onClick={() => { setTyping(false); form.set("guests", String(n)); }}>
                          {n}
                        </button>
                      );
                    })}
                    {canTypeMore ? (
                      <button type="button" role="radio" aria-checked={typing} className={`ck-n ck-n--more${typing ? " is-on" : ""}`} onClick={() => { setTyping(true); form.set("guests", Number(guests) > 5 ? guests : ""); }}>
                        More
                      </button>
                    ) : null}
                  </div>
                  {canTypeMore && typing ? (
                    <label className="ck-line ck-count-type" htmlFor={`${id}-guests`}>
                      <span>How many seats in total, including yours?</span>
                      <input id={`${id}-guests`} className="ck-field" type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" enterKeyHint="next" placeholder="e.g. 7" autoFocus value={form.values.guests ?? ""} onChange={(e) => typed(e.target.value)} onBlur={settle} />
                      <small className="ck-small">Up to {form.maxGuests}</small>
                    </label>
                  ) : null}
                </div>
              ) : null}
              {going ? <RsvpQuestions form={form} idPrefix={id} askPartyNames={content.askPartyNames} labelClassName="ck-line__label ck-qlabel" fieldClassName="ck-field ck-field--box" /> : null}
              <label className="ck-line ck-line--note" htmlFor={`${id}-note`}>
                <span>A message for {name || "the birthday star"}</span>
                <textarea id={`${id}-note`} className="ck-field" rows={2} maxLength={500} value={form.values.message ?? ""} onChange={(e) => form.set("message", e.target.value)} />
              </label>
              {form.error ? (
                <p className="ck-error" role="alert">
                  {form.error}
                </p>
              ) : null}
              <button type="submit" className="ck-btn" disabled={form.state === "submitting" || E} title={E ? "Guests can reply once your site is published" : undefined}>
                {form.state === "submitting" ? "Sending…" : <Field path="custom.rsvpButton" value={customValue(content, "rsvpButton")} fallback="Send my reply" placeholder="" editor={E} />}
              </button>
              {E ? <p className="ck-small">Preview only. Guests can reply once your site is published.</p> : null}
            </div>
          ) : null}
        </form>
      )}
    </div>
  );
}

// "Please reply by Monday, May 31.": the date (weekday and all) kept on one line, the words before it
// free to wrap
function replyByLine(text: string) {
  const m = /^(.*\bby\s+)(.+)$/i.exec(text);
  if (!m) return text;
  return (
    <>
      {m[1]}
      <span className="ck-nowrap">{m[2]}</span>
    </>
  );
}
