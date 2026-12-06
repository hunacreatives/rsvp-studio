import { createContext, useContext, useState, type FormEvent } from "react";
import type { EventContent } from "../../content/types";
import { rsvpWindow } from "../../content/rsvpDeadline";
import { getSitePassword } from "../../public/sitePassword";
import { useInvitee } from "../../engine/invitee";
import { emailProblemOffline } from "@/lib/emailCheck";

export type SubmitState = "idle" | "submitting" | "success" | "error";

/** A design's sample (the gallery's preview page): the form works, but nothing is sent and no one is told. */
export const RsvpSampleContext = createContext(false);

/**
 * A design's own RSVP form (website section or traced canvas): the values
 * guests type, and the POST to /api/wedding-rsvp. `website` is the hidden
 * spam trap — real guests never fill it.
 * `closed` / `closedText`: the event has passed, or so has the hosts' "reply by" date (forms show closedText
 * instead of their fields); `replyBy`: the line to show above an open form.
 */
export function useRsvpForm(content: EventContent, editorPreview: boolean | undefined, opts: { asksAttending: boolean; /** A team draw (Last Save): the two teams, for the sample's pretend draw. */ teams?: string[] }) {
  // A personal link: their name already in, and (Premium) their seats as the most they can bring.
  const invitee = useInvitee();
  const sample = useContext(RsvpSampleContext);
  const [values, setValues] = useState<Record<string, string>>(() => (invitee ? { name: invitee.name } : {}));
  const maxGuests = invitee?.seatLimit && invitee.seats ? Math.max(1, invitee.seats) : 10;
  // The hosts' own questions (answers go in as q:<id>; party names as "partyNames").
  const questions = content.rsvpQuestions ?? [];
  const [state, setState] = useState<SubmitState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [website, setWebsite] = useState("");
  // True only when the server actually sent the guest a confirmation email (or, with texting on, a text).
  const [emailed, setEmailed] = useState(false);
  const [texted, setTexted] = useState(false);
  // A team draw (Last Save): the team the server put this guest in (api/wedding-rsvp.ts).
  const [team, setTeam] = useState<string | null>(null);
  // A Christmas exchange on this invite (Bunot): the guest's own link to their paper, once they're in.
  // url is null when the link went to their email or phone only (a repeat reply; api/wedding-rsvp.ts)
  const [exchange, setExchange] = useState<{ kind: string; url: string | null; sent?: boolean } | null>(null);
  // The server didn't send a copy because the address can't receive mail (the thank-you asks them to check it).
  const [badEmail, setBadEmail] = useState(false);
  // An address we questioned ("Did you mean …?") and the guest sent again unchanged: they're sure, so it goes.
  const [warnedEmail, setWarnedEmail] = useState<string | null>(null);
  // Typing clears the last error; changing anything after a sent reply makes it a new reply to send (a design's
  // "Change my reply" then waits for its Send, rather than taking the new answer as already sent).
  const set = (k: string, v: string) => {
    setValues((cur) => ({ ...cur, [k]: v }));
    setError(null);
    setState((s) => (s === "success" || s === "error" ? "idle" : s));
  };
  const attending = values.attending === "yes" ? "yes" : values.attending === "no" ? "no" : null;
  // A design's sample in the gallery never closes, even once its demo date has passed.
  const replyWindow = rsvpWindow(content);
  const closed = replyWindow.closed && !sample;
  const { replyBy, closedText } = replyWindow;
  // "Email or mobile": one field, but the right keyboard. Phones open a number pad for a
  // mobile number (lolos and lolas without email) and an email keyboard otherwise.
  // Email only for now: texting guests isn't on yet (the toggle comes back with it; the server still accepts a number)
  const [contactMode, setContactMode] = useState<"email" | "mobile">("email");
  const contactProps =
    contactMode === "mobile"
      ? ({ type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "0917 123 4567" } as const)
      : ({ type: "email", inputMode: "email", autoComplete: "email", placeholder: "you@email.com" } as const);
  const toggleContact = (inputId?: string) => {
    setContactMode((m) => (m === "email" ? "mobile" : "email"));
    set("contact", "");
    // Re-focus so the phone swaps keyboards straight away.
    if (inputId) setTimeout(() => document.getElementById(inputId)?.focus(), 0);
  };
  const contactToggleLabel = contactMode === "email" ? "Use a mobile number instead" : "Use an email instead";

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (editorPreview) return;
    if (closed) {
      setError(closedText);
      setState("error");
      return;
    }
    if (!(values.name ?? "").trim()) {
      setError("Please enter your name.");
      return;
    }
    if (opts.asksAttending && !attending) {
      setError("Please let us know if you can come.");
      return;
    }
    const missing = attending !== "no" ? questions.find((q) => q.required && !(values[`q:${q.id}`] ?? "").trim()) : undefined;
    if (missing) {
      setError(`Please answer: ${missing.label}`);
      return;
    }
    // A typo or a made-up address: ask before sending (it would only bounce). Never a dead end: sending
    // again with the same address sends the RSVP, and the server just doesn't email it (src/lib/emailCheck.ts).
    const contact = (values.contact ?? "").trim();
    const guestEmail = (contact.includes("@") ? contact : (values.email ?? "")).trim().toLowerCase();
    const emailIssue = guestEmail ? emailProblemOffline(guestEmail) : null;
    if (emailIssue && warnedEmail !== guestEmail) {
      setWarnedEmail(guestEmail);
      setError(`${emailIssue} If yours is right, just send again.`);
      return;
    }
    // The sample: a moment's pause, then the thank-you, with nothing sent.
    if (sample) {
      setState("submitting");
      setError(null);
      const teams = opts.teams ?? [];
      setTeam(attending !== "no" && teams.length ? teams[Math.floor(Math.random() * teams.length)] : null);
      setExchange(null);
      setTimeout(() => setState("success"), 450);
      return;
    }
    setState("submitting");
    setError(null);
    try {
      // A busy moment (the link just went to a big group chat): wait and try again, quietly.
      const post = () => fetch("/api/wedding-rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: content.slug,
          // A password-protected site: the password the guest unlocked it with.
          password: getSitePassword(content.slug),
          name: values.name ?? "",
          // One "Email or mobile number" field (built-in templates), or a design's own email field.
          contact: values.contact ?? "",
          email: values.email ?? "",
          message: values.message ?? "",
          website,
          attending,
          // No "are you coming?" question in the design: a reply means yes.
          guests: attending === "no" ? 0 : Math.min(maxGuests, Number(values.guests ?? 1) || 1),
          // Designs that ask how many of the party are kids (Calado): sent only then.
          ...(values.kids !== undefined && attending !== "no" ? { kids: Math.max(0, Number(values.kids) || 0) } : {}),
          // Designs with a message wall: whether the guest wants their message shown there.
          ...(values.share !== undefined ? { share: values.share === "1" } : {}),
          dietary: attending !== "no" ? values.dietary ?? "" : "",
          // A personal link ties the reply to that guest.
          g: invitee?.token ?? "",
          // A design with a Christmas exchange: "count me in" (on unless the guest unticks it).
          ...(values.bunot !== undefined ? { bunot: values.bunot !== "no" } : {}),
          answers:
            attending === "no"
              ? {}
              : {
                  ...Object.fromEntries(questions.map((q) => [q.id, (values[`q:${q.id}`] ?? "").trim()]).filter(([, v]) => v)),
                  ...(content.askPartyNames && (values.partyNames ?? "").trim() ? { _party: values.partyNames.trim() } : {}),
                },
        }),
      });
      let res = await post();
      let data = (await res.json().catch(() => ({}))) as { error?: string; emailed?: boolean; texted?: boolean; badEmail?: boolean; retry?: boolean; team?: string; exchange?: { kind: string; url: string | null; sent?: boolean } };
      for (let attempt = 0; res.status === 429 && data.retry && attempt < 3; attempt++) {
        await new Promise((r) => setTimeout(r, 4000 + attempt * 3000));
        res = await post();
        data = (await res.json().catch(() => ({}))) as typeof data;
      }
      if (!res.ok) throw new Error(data.error ?? "Something went wrong — please try again.");
      setEmailed(data.emailed === true);
      setTexted(data.texted === true);
      setBadEmail(data.badEmail === true);
      setTeam(typeof data.team === "string" && data.team ? data.team : null);
      setExchange(data.exchange && typeof data.exchange.kind === "string" ? data.exchange : null);
      setState("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong — please try again.");
      setState("error");
    }
  }

  // The line every design shows under "you're on the list", when a copy really went out.
  const copyNote = sample ? "This is a sample. On your site, replies come to you." : emailed ? "A copy is on its way to your email." : badEmail ? "We couldn’t send you a copy. Please check the spelling of your email." : texted ? "A copy is on its way to your phone." : null;
  return { values, set, state, error, website, setWebsite, attending, submit, emailed, copyNote, closed: closed && !editorPreview, replyBy, closedText, contactMode, contactProps, toggleContact, contactToggleLabel, invitee, maxGuests, questions, team, exchange };
}
