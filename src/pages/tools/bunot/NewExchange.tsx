import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSignedIn } from "../seating/cloud";
import { useCreateEvent } from "@/pages/account/useCreateEvent";
import { templateRegistry } from "@/pages/wedding-sites/engine/registry";
import { trackEvent } from "@/lib/analytics";
import { BUNOT_THEMES } from "../../../../api/_lib/bunot-copy";
import { CHRISTMAS_INVITES } from "./invites";
import KindArt from "./KindArt";
import { clearDraft, createGroup, emptyDraft, errorText, iso, isDraw, listGroups, loadDraft, myChristmasInvites, niceDate, parseNames, saveDraft, setEvent, suggestThemes, tooTight, type Draft, type Group, type Kind, type MyInvite } from "./api";
import InvitePicker, { moveQuestion, type InvitePick } from "./InvitePicker";
import NamesPreview from "./NamesPreview";
import { useAsk } from "./Ask";
import { demoInvites, previewing } from "./demo";
import "./bunot.css";
import DateInput from "@/components/fields/DateInput";

const AuthModal = lazy(() => import("@/pages/home/components/AuthModal"));

// /tools/bunot/new — setting up an exchange, one question per screen:
//   1 What's your exchange? (the 4 kinds the research found, plus "just the party")
//   2 The details (date, place, budget; weekly themes; steals)
//   3 How will people join? (RSVP on the invite, or paste the names) and when to draw
//   4 Pick your invite: one they already made on a Christmas design, or a new one (3 designs), or skip
// ?event=<id> (from an invite's page in the account, "Add a monito monita") starts a fresh
// exchange with that invite's name, date and venue, and that invite already picked.
// A free account comes first (Francis: account → type → details → invite). The answers are
// kept in this browser as they go, so a refresh or the sign-in round trip loses nothing.

// Short, two rows at most; the picture does the explaining (KindArt).
const KINDS: { id: Kind; title: string; line: string; tint: string }[] = [
  { id: "weekly", title: "Monito monita, weekly gifts", line: "Small gifts on themed weeks,\nthe big one at the party.", tint: "t-pink" },
  { id: "once", title: "Monito monita, one gift", line: "Draw names now,\none gift at the party.", tint: "t-sky" },
  { id: "numbers", title: "Bring a gift, draw a number", line: "Everyone brings one.\nYour number is your gift.", tint: "t-butter" },
  { id: "steal", title: "White elephant", line: "Open a gift or steal one.\nThree steals and it’s safe.", tint: "t-mint" },
];

const THEME_PICKS = BUNOT_THEMES.map(([t]) => t);

export default function NewExchange() {
  const signed = useSignedIn();
  const { userId, ready } = previewing() ? { userId: "preview", ready: true } : signed;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fromEvent = params.get("event");
  const [d, setD] = useState<Draft>(() => {
    const draft = fromEvent ? emptyDraft() : (loadDraft() ?? emptyDraft());
    // joining by RSVP needs a Christmas invite; until one is live, it's pasted names
    return CHRISTMAS_INVITES.some((c) => templateRegistry[c.id]) ? draft : { ...draft, joinMode: "list", drawWhen: draft.joinMode === "list" ? draft.drawWhen : "now" };
  });
  // back from "See the whole invite" (often the same tab in Messenger): the step they were on
  const [step, setStep] = useState(() => {
    if (fromEvent || !loadDraft()?.kind) return 0;
    try {
      return Math.min(3, Math.max(1, Number(sessionStorage.getItem("bunot:new:step")) || 1));
    } catch {
      return 1;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem("bunot:new:step", String(step));
    } catch {
      /* the first step again next time */
    }
  }, [step]);
  // made on a first try that failed further on (the invite): a retry reuses it, never a second exchange
  const [made, setMade] = useState<{ id: string } | null>(null);
  // ?pick=xmas-desk: "Use this design" on that design's full preview
  const picked = params.get("pick");
  const [pick, setPick] = useState<InvitePick | null>(fromEvent ? { event: fromEvent } : picked && CHRISTMAS_INVITES.some((c) => c.id === picked) ? { template: picked } : null);
  // the host's own Christmas invites that don't have an exchange yet
  const [mine, setMine] = useState<MyInvite[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const { createEvent } = useCreateEvent();
  const { ask, sheet } = useAsk();
  // their exchanges, to catch a second one with the same name, and one made minutes ago
  const [groups, setGroups] = useState<Group[]>([]);
  const [fresh] = useState(() => !fromEvent && !loadDraft()?.kind);
  // a name they already said "make a new one" to: not asked again
  const okName = useRef("");
  const set = (patch: Partial<Draft>) => setD((cur) => ({ ...cur, ...patch }));
  useEffect(() => saveDraft(d), [d]);
  useEffect(() => {
    if (!userId) return;
    if (previewing()) return void setMine(demoInvites());
    let alive = true;
    void myChristmasInvites().then((all) => {
      if (!alive) return;
      const from = fromEvent ? all.find((m) => m.eventId === fromEvent) : undefined;
      // this invite already has an exchange: open that one instead of starting a second
      if (from?.groupId) return navigate(`/tools/bunot/${from.groupId}`, { replace: true });
      if (from) setD((cur) => ({ ...cur, name: cur.name || from.name, partyDate: cur.partyDate || from.date || "", venue: cur.venue || from.venue || "" }));
      else if (fromEvent) setPick(null);
      // every Christmas invite, the ones another exchange uses too (picking one moves it here)
      setMine(all);
    });
    void listGroups().then((g) => alive && setGroups(g));
    return () => {
      alive = false;
    };
  }, [userId, fromEvent, navigate]);
  useEffect(() => {
    document.title = "Start an exchange · Bunot";
    window.scrollTo(0, 0);
  }, [step]);

  const draw = d.kind ? isDraw(d.kind) : false;
  // the Christmas invite designs that are live (registered) right now
  const invites = CHRISTMAS_INVITES.filter((c) => templateRegistry[c.id]);
  const parsed = useMemo(() => parseNames(d.names), [d.names]);
  const today = iso(new Date());
  // "On a date" starts with a real date (a week before the party, never before today). An empty date
  // box looked filled in Safari (it shows today, faded), and Next waited for a date that wasn't set.
  const drawPending = draw && d.drawWhen === "date" && !d.drawOn;
  useEffect(() => {
    if (!drawPending) return;
    const day = (base: string, add: number) => {
      const t = new Date(`${base}T12:00:00`);
      t.setDate(t.getDate() + add);
      return iso(t);
    };
    const week = d.partyDate ? day(d.partyDate, -7) : day(today, 7);
    const pick = week < today ? today : week;
    set({ drawOn: d.partyDate && pick > d.partyDate ? d.partyDate : pick });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawPending, d.partyDate]);

  if (!ready) return <div className="bn-app" />;
  if (!userId)
    return (
      <div className="bn-app">
        <TopBar />
        <main className="bn-app-main">
          <div className="bn-card bn-center" style={{ marginTop: 30 }}>
            <h1 className="bn-h1">Start with a free account</h1>
            <p className="bn-muted">It keeps your exchange safe and lets you manage it from any phone. Takes a few seconds with Google.</p>
            <button className="bn-btn primary wide" onClick={() => setAuthOpen(true)}>
              Create a free account
            </button>
          </div>
        </main>
        {authOpen ? (
          <Suspense fallback={null}>
            <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} initialMode="signup" next={`/tools/bunot/new${fromEvent ? `?event=${encodeURIComponent(fromEvent)}` : ""}`} />
          </Suspense>
        ) : null}
      </div>
    );

  // a family bigger than half the list can't be kept apart in one circle: say so before the draw
  const tight = d.joinMode === "list" && draw ? tooTight(parsed.people) : null;
  const canNext =
    step === 0 ? !!d.kind : step === 1 ? d.name.trim().length > 0 : step === 2 ? (d.joinMode === "rsvp" ? true : parsed.people.length >= (draw ? 3 : 2) && !tight) && !(draw && d.drawWhen === "date" && !d.drawOn) : true;
  // made minutes ago (Back from the invite builder used to land here, empty, and a second one followed)
  const recent = fresh && step === 0 ? groups.find((g) => g.created_at && Date.now() - new Date(g.created_at).getTime() < 15 * 60_000) : undefined;

  const next = async () => {
    // the same name as one they already have: that one is usually what they're after
    const name = d.name.trim().toLowerCase();
    const same = step === 1 && name !== okName.current ? groups.find((g) => g.name.trim().toLowerCase() === name) : undefined;
    if (same) {
      const when = same.created_at ? niceDate(same.created_at.slice(0, 10), true) : "";
      const open = await ask({
        title: `You already have “${same.name}”`,
        body: `${when ? `Made ${when}. ` : ""}Open it to add or remove people, change the details or redraw. Or make a new one with the same name.`,
        ok: "Open it",
        cancel: "Make a new one",
      });
      if (open) return navigate(`/tools/bunot/${same.id}`);
      okName.current = name;
    }
    setStep((s) => s + 1);
  };

  // Pasted names drawn at setup: look them over first. A wrong or missing name used to mean a whole
  // new exchange; now it's "Fix the list" here, or add/remove on the dashboard after.
  const done = async (chosen: InvitePick | null) => {
    if (!made && draw && d.joinMode === "list" && d.drawWhen === "now") {
      const n = parsed.people.length;
      const go = await ask({
        title: `Draw names for these ${n}?`,
        body: "You can still add or remove people after the draw.",
        ok: "Draw names",
        cancel: "Fix the list",
        node: <NamesPreview people={parsed.people} />,
      });
      if (!go) return setStep(2);
    }
    void finish(chosen);
  };

  // An invite another exchange uses: moving it here is a real choice, so ask
  const pickInvite = async (p: InvitePick) => {
    const used = "event" in p ? mine.find((m) => m.eventId === p.event && m.groupId) : undefined;
    if (used && !(await ask(moveQuestion(used, d.name.trim() || "this exchange")))) return;
    setPick(p);
  };
  // "On a date" with no date would never draw (bunot_maybe_draw needs draw_on): Next waits for one

  const finish = async (chosen: InvitePick | null) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const existing = chosen && "event" in chosen ? mine.find((m) => m.eventId === chosen.event) : undefined;
      const withInvite = chosen && "template" in chosen ? chosen.template : null;
      // an invite they already made: its date and venue fill any the exchange left empty
      const g = made ?? (await createGroup(existing ? { ...d, partyDate: d.partyDate || existing.date || "", venue: d.venue || existing.venue || "" } : d));
      if (!made) {
        setMade(g);
        trackEvent("bunot_create", { kind: d.kind, join: d.joinMode, invite: existing ? "existing" : (withInvite ?? "none") });
      }
      // replace: Back from the exchange (or the builder) never lands on this finished setup again
      if (existing) {
        await setEvent(g.id, existing.eventId, !!existing.groupId);
        clearDraft();
        navigate(`/tools/bunot/${g.id}`, { replace: true });
        return;
      }
      if (withInvite) {
        const eventId = await createEvent({
          eventType: "other",
          hostNames: [],
          name: d.name.trim(),
          eventDate: d.partyDate || undefined,
          venueName: d.venue.trim() || undefined,
          templateId: withInvite,
        });
        if (!eventId) throw new Error("Your exchange is saved, but the invite couldn’t be made. Tap again to try once more.");
        await setEvent(g.id, eventId);
        clearDraft();
        navigate(`/account/events/${eventId}/site-builder/edit`, { replace: true });
        return;
      }
      clearDraft();
      navigate(`/tools/bunot/${g.id}`, { replace: true });
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <div className="bn-app">
      <TopBar />
      <main className={`bn-app-main${step === 3 ? " wide" : ""}`}>
        <div className="bn-steps" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={i <= step ? "on" : undefined} />
          ))}
        </div>

        {step === 0 ? (
          <>
            {recent ? (
              <p className="bn-note" style={{ marginTop: 0, marginBottom: 18 }}>
                You just made “{recent.name}”.{" "}
                <Link to={`/tools/bunot/${recent.id}`} className="bn-link">
                  Open it
                </Link>
              </p>
            ) : null}
            <h1 className="bn-q">What’s your exchange?</h1>
            <p className="bn-muted">Pick the one your party is doing.</p>
            <div className="bn-kinds">
              {KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  className={`bn-kind${d.kind === k.id ? " on" : ""}`}
                  onClick={() => {
                    set({ kind: k.id, drawWhen: d.joinMode === "list" ? "now" : "date" });
                    setStep(1);
                  }}
                >
                  <span className={`bn-kind-pic ${k.tint}`}>
                    <KindArt kind={k.id} />
                  </span>
                  <span className="bn-kind-text">
                    <b>{k.title}</b>
                    <span className="bn-kind-line">
                      {k.line.split("\n").map((l) => (
                        <span key={l}>{l}</span>
                      ))}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <p className="bn-muted" style={{ marginTop: 18 }}>
              No exchange this year?{" "}
              <Link to="/build?occasion=christmas" className="bn-link">
                Just make the party invite
              </Link>
            </p>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <h1 className="bn-q">The party</h1>
            <label className="bn-label" htmlFor="bn-name">
              Name
            </label>
            <input id="bn-name" className="bn-input" value={d.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} placeholder="Acme Marketing Christmas Party" autoFocus />
            <div className="bn-pair">
              <div>
                <label className="bn-label" htmlFor="bn-date">
                  Party date
                </label>
                <DateInput
                  id="bn-date"
                  min={today}
                  className="bn-input"
                  value={d.partyDate}
                  onChange={(partyDate) => {
                    // weekly themes follow the party date when they still carry the suggested dates
                    set({ partyDate, ...(d.themes.length ? { themes: suggestThemes(partyDate, d.themes.map((t) => t.theme)) } : {}) });
                  }}
                />
              </div>
              <div>
                <label className="bn-label" htmlFor="bn-venue">
                  Venue <small>optional</small>
                </label>
                <input id="bn-venue" className="bn-input" value={d.venue} maxLength={120} onChange={(e) => set({ venue: e.target.value })} placeholder="The office, 12th floor" />
              </div>
            </div>
            <div className="bn-pair">
              <div>
                <label className="bn-label" htmlFor="bn-budget">
                  {d.kind === "weekly" ? "Final gift budget" : "Gift budget"}
                </label>
                <input id="bn-budget" className="bn-input" inputMode="numeric" value={d.budget} onChange={(e) => set({ budget: e.target.value.replace(/[^\d]/g, "").slice(0, 7) })} placeholder="₱500" />
              </div>
              {d.kind === "weekly" ? (
                <div>
                  <label className="bn-label" htmlFor="bn-weekly">
                    Each week <small>optional</small>
                  </label>
                  <input id="bn-weekly" className="bn-input" inputMode="numeric" value={d.weeklyBudget} onChange={(e) => set({ weeklyBudget: e.target.value.replace(/[^\d]/g, "").slice(0, 7) })} placeholder="₱100" />
                </div>
              ) : null}
              {d.kind === "steal" ? (
                <div>
                  <label className="bn-label" htmlFor="bn-steals">
                    Steals per gift
                  </label>
                  <select id="bn-steals" className="bn-select" value={d.stealsMax} onChange={(e) => set({ stealsMax: Number(e.target.value) })}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n === 3 ? "3 (usual)" : n}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>
            {d.kind === "weekly" ? <Themes d={d} set={set} /> : null}
            <label className="bn-label" htmlFor="bn-note">
              A note for everyone <small>optional</small>
            </label>
            <input id="bn-note" className="bn-input" value={d.note} maxLength={400} onChange={(e) => set({ note: e.target.value })} placeholder="Wrap it, label it, no regifting from last year" />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <h1 className="bn-q">How will people join?</h1>
            <button type="button" disabled={!invites.length} className={`bn-choice${d.joinMode === "rsvp" ? " on" : ""}`} onClick={() => set({ joinMode: "rsvp", drawWhen: "date" })}>
              <span className="dot" />
              <span>
                <b>They RSVP on the party invite</b>
                <span className="sub">{invites.length ? "Coming = in the exchange. Each person gets their own link and sets a PIN. Best when you don’t have the final list yet." : "Coming soon, with the Christmas invites."}</span>
              </span>
            </button>
            <button type="button" className={`bn-choice${d.joinMode === "list" ? " on" : ""}`} onClick={() => set({ joinMode: "list", drawWhen: "now" })}>
              <span className="dot" />
              <span>
                <b>I’ll paste the names</b>
                <span className="sub">One link for the group chat. Everyone taps their name and sets a PIN.</span>
              </span>
            </button>
            {d.joinMode === "list" ? (
              <>
                <label className="bn-label" htmlFor="bn-names">
                  Names
                </label>
                <textarea
                  id="bn-names"
                  className="bn-textarea"
                  value={d.names}
                  onChange={(e) => set({ names: e.target.value })}
                  placeholder={"Paste from the group chat or a spreadsheet, one per line.\n\nAna Reyes & Ben Cruz\nCris Santos\nDina Lim"}
                />
                <p className="bn-hint">Put a couple or family on one line, “Ana & Ben” or “Inah & AJ & JB”, and they won’t draw each other.</p>
                {d.names.trim() ? (
                  <div style={{ marginTop: 12 }}>
                    <NamesPreview people={parsed.people} repeats={parsed.repeats} />
                    {tight ? <p className="bn-alert">{tight.join(", ")} can’t all be kept apart in a list this size. Put some of them on their own lines.</p> : null}
                  </div>
                ) : null}
              </>
            ) : null}
            {draw ? (
              <>
                <label className="bn-label">When should we draw?</label>
                {d.joinMode === "list" ? (
                  <button type="button" className={`bn-choice${d.drawWhen === "now" ? " on" : ""}`} onClick={() => set({ drawWhen: "now" })}>
                    <span className="dot" />
                    <span>
                      <b>Right away</b>
                      <span className="sub">Everyone can open their paper as soon as you post the link.</span>
                    </span>
                  </button>
                ) : null}
                <button type="button" className={`bn-choice${d.drawWhen === "date" ? " on" : ""}`} onClick={() => set({ drawWhen: "date" })}>
                  <span className="dot" />
                  <span>
                    <b>On a date</b>
                    <span className="sub">
                      {d.joinMode === "rsvp" ? "Make it the day RSVPs close. Anyone who replies after still gets slotted in, until 3 days before the party. After that, you add them." : "Gives everyone time to be added first."} You can also draw early from your dashboard.
                    </span>
                  </span>
                </button>
                {d.drawWhen === "date" ? (
                  <DateInput className="bn-input" style={{ marginTop: 10 }} min={today} max={d.partyDate || undefined} value={d.drawOn} onChange={(v) => set({ drawOn: v })} aria-label="Draw date" />
                ) : null}
                {d.drawWhen === "date" && !d.drawOn ? (
                  <p className="bn-hint" style={{ marginTop: 6 }}>Pick the day names are drawn.</p>
                ) : null}
              </>
            ) : null}
          </>
        ) : null}

        {step === 3 ? (
          <>
            <h1 className="bn-q">Pick your party invite</h1>
            <p className="bn-muted">
              {mine.length ? "Use one you already made, or start a free one. " : "Free. "}
              {d.joinMode === "rsvp" ? "Guests RSVP on it and join the exchange in the same step." : "Guests RSVP there for the party. The names stay as you pasted them."}
            </p>
            <InvitePicker mine={mine} pick={pick} onPick={(p) => void pickInvite(p)} disabled={busy} />
            {!invites.length && !mine.length ? <p className="bn-note">The Christmas invites are almost ready. Set up your exchange now, and add the invite from your dashboard once they’re out.</p> : null}
            {d.joinMode === "rsvp" && (invites.length || mine.length) ? <p className="bn-hint">People join by RSVPing, so this exchange needs an invite.</p> : null}
          </>
        ) : null}

        {error ? <p className="bn-alert">{error}</p> : null}

        {step > 0 ? (
          <div className="bn-foot">
            <button className="bn-btn" onClick={() => setStep((s) => s - 1)} disabled={busy}>
              Back
            </button>
            {step < 3 ? (
              <button className="bn-btn primary" disabled={!canNext} onClick={() => void next()}>
                Next
              </button>
            ) : (
              <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
                {d.joinMode === "list" && (invites.length || mine.length) ? (
                  <button className="bn-link" disabled={busy} onClick={() => void done(null)}>
                    Skip the invite
                  </button>
                ) : null}
                <button className="bn-btn primary" disabled={(!pick && (invites.length > 0 || mine.length > 0)) || busy} onClick={() => void done(pick)}>
                  {busy ? "Setting up…" : draw && d.drawWhen === "now" ? "Draw names" : "Done"}
                </button>
              </span>
            )}
          </div>
        ) : null}
        {step === 3 && d.partyDate ? <p className="bn-hint bn-center">Party on {niceDate(d.partyDate, true)}</p> : null}
      </main>
      {sheet}
    </div>
  );
}

function TopBar() {
  // the account dashboard's header (src/pages/account/portal/PortalLayout.tsx)
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-white/95 backdrop-blur">
      <div className="container-x flex h-16 items-center gap-3">
        <Link to="/tools/bunot" className="flex min-h-11 shrink-0 items-center" aria-label="Bunot">
          <img src="/brand/logotype-dark.webp" alt="The RSVP Studio" className="h-8 w-auto md:h-9" />
        </Link>
        <span className="flex-1" />
        <Link to="/account" className="inline-flex min-h-10 items-center rounded-full px-3 text-[14px] font-medium text-[var(--ink)] hover:bg-black/5">
          Your account
        </Link>
      </div>
    </header>
  );
}

/** Weekly themes: pick from the usual ones; dates count back a week at a time from the party. */
function Themes({ d, set }: { d: Draft; set: (p: Partial<Draft>) => void }) {
  const picked = d.themes.map((t) => t.theme);
  const toggle = (t: string) => {
    const next = picked.includes(t) ? picked.filter((x) => x !== t) : [...picked, t];
    set({ themes: suggestThemes(d.partyDate, next) });
  };
  return (
    <>
      <label className="bn-label">
        Weekly themes <small>tap to add, in order</small>
      </label>
      <div className="bn-chips">
        {THEME_PICKS.map((t) => (
          <button key={t} type="button" className={`bn-chip${picked.includes(t) ? " on" : ""}`} onClick={() => toggle(t)}>
            {t}
          </button>
        ))}
      </div>
      {d.themes.map((t, i) => (
        <div key={i} className="bn-theme-row">
          <DateInput className="bn-input" value={t.date} onChange={(v) => set({ themes: d.themes.map((x, j) => (j === i ? { ...x, date: v } : x)) })} aria-label={`Week ${i + 1} date`} />
          <input className="bn-input" value={t.theme} maxLength={80} onChange={(e) => set({ themes: d.themes.map((x, j) => (j === i ? { ...x, theme: e.target.value } : x)) })} aria-label={`Week ${i + 1} theme`} />
          <button type="button" className="bn-x" aria-label="Remove this week" onClick={() => set({ themes: d.themes.filter((_, j) => j !== i) })}>
            ×
          </button>
        </div>
      ))}
      {d.themes.length ? (
        <button type="button" className="bn-link" style={{ marginTop: 6 }} onClick={() => set({ themes: [...d.themes, { date: "", theme: "" }] })}>
          Add your own
        </button>
      ) : null}
      {!d.partyDate && d.themes.length ? <p className="bn-hint">Set the party date and the weeks fill in their dates.</p> : null}
    </>
  );
}
