import { useEffect, useId, useRef, useState } from "react";
import type { EventContent } from "../../content/types";
import { customValue } from "../../content/custom";
import { useRsvpForm } from "../../spec/runtime/useRsvpForm";
import RsvpQuestions from "../shared/RsvpQuestions";
import { Field } from "../shared/siteEdit";
import { piece } from "./assets";
import Wheel, { type WheelHandle } from "./Wheel";

// The reply, under the wheel. Coming or not, name, email; then (coming) the wheel spins and lands on
// the team the server put them in (api/wedding-rsvp.ts keeps the two teams even; a guest replying
// again keeps theirs), and the page says what colour to wear.

export default function RsvpCard({ content, teams, editorPreview, still }: { content: EventContent; teams: [string, string]; editorPreview: boolean; still: boolean }) {
  const form = useRsvpForm(content, editorPreview, { asksAttending: true, teams: [...teams] });
  const wheel = useRef<WheelHandle>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"form" | "spinning" | "done">("form");
  const id = useId();
  const going = form.values.attending === "yes";
  const seats = Number(form.values.guests ?? 1) || 1;
  const team = form.team ? teams.indexOf(form.team) : -1;

  // a reply went through: a yes spins the wheel (in view), a no just says thanks
  useEffect(() => {
    if (form.state !== "success") return;
    if (form.attending === "no" || team < 0) {
      setPhase("done");
      return;
    }
    setPhase("spinning");
    boxRef.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
    const t = setTimeout(() => wheel.current?.spin(team as 0 | 1).then(() => setPhase("done")), still ? 0 : 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.state]);

  const choose = (v: "yes" | "no") => {
    form.set("attending", v);
    form.set("guests", v === "no" ? "0" : String(Math.max(1, seats)));
  };
  const setSeats = (n: number) => form.set("guests", String(Math.min(form.maxGuests, Math.max(1, n))));
  const colour = team === 0 ? "var(--red)" : "var(--blue)";

  return (
    <>
      <div className="ls-wheelbox" ref={boxRef}>
        <Wheel ref={wheel} instant={still} still={still} />
        {piece("votive_night", "ls-p-v1")}
        {piece("votive_night", "ls-p-v2")}
        <i className="ls-glow ls-p-v1" />
        <i className="ls-glow b ls-p-v2" />
      </div>
      <div className="ls-col">
        {phase === "done" ? (
          form.attending === "no" || team < 0 ? (
            <div className="ls-result" role="status">
              <p className="ls-k">Reply sent</p>
              <h2 className="ls-h2">{form.attending === "no" ? "We’ll miss you." : "You’re in."}</h2>
              <p className="ls-p">{form.attending === "no" ? "Thanks for letting us know." : customValue(content, "thankYou") || "See you at dinner."}</p>
              {form.copyNote ? <p className="ls-small">{form.copyNote}</p> : null}
              <button type="button" className="ls-btn ls-btn--line" onClick={() => setPhase("form")}>
                Change my reply
              </button>
            </div>
          ) : (
            <div className="ls-result" role="status">
              <p className="ls-k">You’re on</p>
              <h2 className="ls-team" style={{ color: colour }}>
                Team {teams[team]}
              </h2>
              <p className="ls-p">
                Wear {teams[team].toLowerCase()}. {customValue(content, "thankYou") || "See you at dinner."}
              </p>
              {form.copyNote ? <p className="ls-small">{form.copyNote}</p> : null}
              <button type="button" className="ls-btn ls-btn--line" onClick={() => setPhase("form")}>
                Change my reply
              </button>
            </div>
          )
        ) : phase === "spinning" ? (
          <div className="ls-result" role="status" aria-live="polite">
            <p className="ls-k">Spinning…</p>
          </div>
        ) : (
          <>
            <p className="ls-k">{form.replyBy ?? "RSVP"}</p>
            <Field as="h2" className="ls-h2" path="custom.rsvpTitle" value={customValue(content, "rsvpTitle")} fallback="You in?" placeholder="" editor={editorPreview} style={{ marginTop: 14 }} />
            {form.closed ? (
              <p className="ls-p" role="status" style={{ marginTop: 14 }}>
                {form.closedText}
              </p>
            ) : (
              <form className="ls-form" onSubmit={form.submit} noValidate>
                <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => form.setWebsite(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} aria-hidden />
                <div className="ls-pills" role="group" aria-label="Will you come?">
                  <button type="button" className={`ls-pill${going ? " is-on" : ""}`} aria-pressed={going} onClick={() => choose("yes")}>
                    I’m in
                  </button>
                  <button type="button" className={`ls-pill${form.values.attending === "no" ? " is-on" : ""}`} aria-pressed={form.values.attending === "no"} onClick={() => choose("no")}>
                    Can’t make it
                  </button>
                </div>
                <label htmlFor={`${id}-name`}>Your name</label>
                <input id={`${id}-name`} className="ls-field" type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="next" value={form.values.name ?? ""} onChange={(e) => form.set("name", e.target.value)} />
                <label htmlFor={`${id}-contact`}>{form.contactMode === "mobile" ? "Mobile number" : "Email"}</label>
                <input id={`${id}-contact`} className="ls-field" {...form.contactProps} autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" value={form.values.contact ?? ""} onChange={(e) => form.set("contact", e.target.value)} />
                {going && form.maxGuests > 1 ? (
                  <div className="ls-seats">
                    <span>Coming, you included</span>
                    <span className="ls-seats__ctrl">
                      <button type="button" aria-label="One fewer" disabled={seats <= 1} onClick={() => setSeats(seats - 1)}>
                        −
                      </button>
                      <output aria-live="polite">{seats}</output>
                      <button type="button" aria-label="One more" disabled={seats >= form.maxGuests} onClick={() => setSeats(seats + 1)}>
                        +
                      </button>
                    </span>
                  </div>
                ) : null}
                {going && seats > 1 ? <p className="ls-small">Whoever you bring plays on your team.</p> : null}
                {going ? <RsvpQuestions form={form} idPrefix={id} askPartyNames={content.askPartyNames} fieldClassName="ls-field" /> : null}
                {form.error ? (
                  <p className="ls-error" role="alert">
                    {form.error}
                  </p>
                ) : null}
                <button type="submit" className="ls-btn" disabled={form.state === "submitting" || editorPreview} title={editorPreview ? "Guests can reply once your site is published" : undefined}>
                  {form.state === "submitting" ? "Sending…" : form.values.attending === "no" ? "Send" : customValue(content, "rsvpButton") || "Spin for my team"}
                </button>
                {editorPreview ? <p className="ls-small">Preview only. Guests can reply once the site is published.</p> : null}
              </form>
            )}
          </>
        )}
      </div>
    </>
  );
}
