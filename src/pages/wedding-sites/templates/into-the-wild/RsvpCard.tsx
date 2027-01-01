import { useEffect, useId, useState } from "react";
import type { EventContent } from "../../content/types";
import { customValue } from "../../content/custom";
import { useRsvpForm } from "../../spec/runtime/useRsvpForm";
import RsvpQuestions from "../shared/RsvpQuestions";
import { Field } from "../shared/siteEdit";

// Jungle Safari's reply card (the other semi-custom designs', in this one's dress): "Joyfully accepts" or "Regretfully
// declines" first, then the name, an email for their copy, how many are coming, the hosts' own
// questions and a note. Posts to the shared RSVP endpoint (useRsvpForm); a sent reply turns into a
// thank-you from the lion, and a yes sets off a burst from the sun (onSent).

export default function RsvpCard({ content, editorPreview, name, birthday, onSent }: { content: EventContent; editorPreview: boolean; name: string; birthday: string; onSent?: (yes: boolean) => void }) {
  const form = useRsvpForm(content, editorPreview, { asksAttending: true });
  const [done, setDone] = useState(false);
  const id = useId();
  const E = editorPreview;

  useEffect(() => {
    if (form.state !== "success") return;
    setDone(true);
    onSent?.(form.attending !== "no");
    // once for each reply sent
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      <div className="iw-reply iw-reply--done" role="status">
        <img className="iw-reply__star" src="/event-templates/into-the-wild/lion-face.webp?v=1" alt="" aria-hidden />
        <p className="iw-kicker">{form.attending === "no" ? "With regret" : "With joy"}</p>
        <h3 className="iw-reply__thanks">{form.attending === "no" ? "We’ll miss you" : "Thank you"}</h3>
        <p className="iw-p">
          {form.attending === "no" ? `Thank you for letting us know. ${name || "Our little one"} will be thinking of you.` : customValue(content, "thankYou") || `We can’t wait to celebrate ${name ? `${name}’s` : "this"} ${birthday} birthday with you.`}
        </p>
        {form.copyNote ? <p className="iw-small">{form.copyNote}</p> : null}
        <button type="button" className="iw-btn iw-btn--line" onClick={() => setDone(false)}>
          Change my reply
        </button>
      </div>
    );

  return (
    <div className="iw-reply">
      {form.replyBy ? <p className="iw-kicker iw-reply__by">{form.replyBy.split(/(?<=^Please reply by) /).map((line) => <span key={line}>{line} </span>)}</p> : null}
      {seats ? <p className="iw-small">We’ve saved {seats} {seats === 1 ? "seat" : "seats"} for you.</p> : null}
      {form.closed ? (
        <p className="iw-p" role="status">
          {form.closedText}
        </p>
      ) : (
        <form className="iw-form" onSubmit={form.submit} noValidate>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => form.setWebsite(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} aria-hidden />
          <div className="iw-choices" role="group" aria-label="Will you attend?">
            <button type="button" className={`iw-choice${going ? " is-on" : ""}`} aria-pressed={going} onClick={() => choose("yes")}>
              <i aria-hidden />
              Joyfully accepts
            </button>
            <button type="button" className={`iw-choice${form.values.attending === "no" ? " is-on" : ""}`} aria-pressed={form.values.attending === "no"} onClick={() => choose("no")}>
              <i aria-hidden />
              Regretfully declines
            </button>
          </div>
          {open ? (
            <div className="iw-fields">
              <label className="iw-line" htmlFor={`${id}-name`}>
                <span>Your name</span>
                <input id={`${id}-name`} className="iw-field" type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="next" value={form.values.name ?? ""} onChange={(e) => form.set("name", e.target.value)} />
              </label>
              <label className="iw-line" htmlFor={`${id}-contact`}>
                <span>{form.contactMode === "mobile" ? "Mobile" : "Email, for your copy"}</span>
                <input id={`${id}-contact`} className="iw-field" {...form.contactProps} placeholder="" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" value={form.values.contact ?? ""} onChange={(e) => form.set("contact", e.target.value)} />
              </label>
              {going ? (
                <div className="iw-count-pick">
                  <span className="iw-line__label">Guests, including you</span>
                  <div className="iw-counts" role="radiogroup" aria-label="Guests, including you">
                    {counts.map((n) => {
                      const on = !typing && guests === String(n);
                      return (
                        <button key={n} type="button" role="radio" aria-checked={on} className={`iw-n${on ? " is-on" : ""}`} onClick={() => { setTyping(false); form.set("guests", String(n)); }}>
                          {n}
                        </button>
                      );
                    })}
                    {canTypeMore ? (
                      <button type="button" role="radio" aria-checked={typing} className={`iw-n iw-n--more${typing ? " is-on" : ""}`} onClick={() => { setTyping(true); form.set("guests", Number(guests) > 5 ? guests : ""); }}>
                        More
                      </button>
                    ) : null}
                  </div>
                  {canTypeMore && typing ? (
                    <label className="iw-line iw-count-type" htmlFor={`${id}-guests`}>
                      <span>How many guests in total, including you?</span>
                      <input id={`${id}-guests`} className="iw-field" type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" enterKeyHint="next" placeholder="e.g. 7" autoFocus value={form.values.guests ?? ""} onChange={(e) => typed(e.target.value)} onBlur={settle} />
                      <small className="iw-small">Up to {form.maxGuests}</small>
                    </label>
                  ) : null}
                </div>
              ) : null}
              {going ? <RsvpQuestions form={form} idPrefix={id} askPartyNames={content.askPartyNames} labelClassName="iw-line__label iw-qlabel" fieldClassName="iw-field iw-field--box" /> : null}
              <label className="iw-line iw-line--note" htmlFor={`${id}-note`}>
                <span>A message for {name || "the birthday star"}</span>
                <textarea id={`${id}-note`} className="iw-field" rows={2} maxLength={500} value={form.values.message ?? ""} onChange={(e) => form.set("message", e.target.value)} />
              </label>
              {form.error ? (
                <p className="iw-error" role="alert">
                  {form.error}
                </p>
              ) : null}
              <button type="submit" className="iw-btn" disabled={form.state === "submitting" || E} title={E ? "Guests can reply once your site is published" : undefined}>
                {form.state === "submitting" ? "Sending…" : <Field path="custom.rsvpButton" value={customValue(content, "rsvpButton")} fallback="Send my reply" placeholder="" editor={E} />}
              </button>
              {E ? <p className="iw-small">Preview only. Guests can reply once your site is published.</p> : null}
            </div>
          ) : null}
        </form>
      )}
    </div>
  );
}
