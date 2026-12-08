import { Fragment, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Slip from "./Slip";
import { NightBand } from "./BunotScene";
import {
  currentTheme,
  flagName,
  forgetMe,
  isDraw,
  niceDate,
  openGroup,
  openMine,
  peso,
  recallMe,
  rememberMe,
  type Mine,
  type Opened,
} from "./api";
import { trackEvent } from "@/lib/analytics";
import "./bunot.css";

// /bunot/:code (the group link in the chat) and /bunot/p/:token (a personal link, from an RSVP or
// sent by the organizer). Tap your name → set a 4-digit PIN the first time (enter it after) →
// pick a paper and it unfolds to your monito/monita, with their wishlist. Your own wishlist
// below. Coming back on the same phone opens straight to your paper.

type Step = { at: "names" } | { at: "pin"; person: { id: string; name: string; taken: boolean } } | { at: "mine" };

const KIND_LINE: Record<string, string> = {
  weekly: "Monito monita",
  once: "Monito monita",
  numbers: "Exchange gift",
  steal: "White elephant",
};

export default function JoinPage() {
  const { code: codeParam, token: tokenParam } = useParams();
  const code = tokenParam ? null : (codeParam ?? null);
  const token = tokenParam ?? null;
  const where = token ? `t:${token}` : `c:${code}`;
  const [group, setGroup] = useState<Opened | null | undefined>(undefined);
  const [step, setStep] = useState<Step>({ at: "names" });
  const [mine, setMine] = useState<Mine | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState(0);

  useEffect(() => {
    document.title = "Your monito monita · Bunot";
    let alive = true;
    (async () => {
      try {
        const g = await openGroup(code, token);
        if (!alive) return;
        setGroup(g);
        if (!g) return;
        // Back on the same phone: straight to their paper.
        const saved = recallMe(where);
        const person = saved && (g.personal ? g.people[0] : g.people.find((p) => p.id === saved.person));
        if (saved && person && isDraw(g.kind)) {
          const r = await openMine({ code, person: person.id, token, pin: saved.pin, claim: false });
          if (!alive) return;
          if ("error" in r) forgetMe(where);
          else {
            setMine(r);
            setStep({ at: "mine" });
            return;
          }
        }
        if (g.personal && g.people[0]) setStep({ at: "pin", person: g.people[0] });
      } catch {
        if (alive) setGroup(null);
      }
    })();
    return () => {
      alive = false;
    };
  }, [code, token, where]);

  if (group === undefined) return <Shell>{null}</Shell>;
  if (group === null)
    return (
      <Shell>
        <div className="bn-card bn-center">
          <h1 className="bn-h1">This link doesn’t open an exchange</h1>
          <p className="bn-muted">It may have been mistyped, or the exchange has ended. Ask your organizer for the link again.</p>
        </div>
      </Shell>
    );

  const head = <Head group={group} />;

  // Bring-a-gift kinds have nothing to draw ahead: just the details.
  if (!isDraw(group.kind))
    return (
      <Shell>
        {head}
        <div className="bn-card">
          <h2 className="bn-h2">{group.kind === "steal" ? "Bring one wrapped gift. Then steal a better one." : "Bring one wrapped gift"}</h2>
          <p className="bn-muted">
            {group.budget ? `Around ${peso(group.budget)}. ` : ""}
            {group.kind === "steal"
              ? `At the party everyone draws a number. On your turn, open a new gift or steal one already opened. A gift can be stolen ${group.steals_max} ${group.steals_max === 1 ? "time" : "times"}, then it’s safe.`
              : "At the party everyone draws a number, and the gift with your number is yours."}
          </p>
        </div>
      </Shell>
    );

  if (step.at === "mine" && mine)
    return (
      <Shell>
        {head}
        <MinePage
          mine={mine}
          where={where}
          onSave={async (wishes, pin) => {
            const r = await openMine({ code, person: mine.me.id, token, pin, wishes, claim: false });
            if ("error" in r) throw new Error(r.error);
            setMine(r);
          }}
          pin={recallMe(where)?.pin ?? ""}
          onSwitch={
            group.personal
              ? undefined
              : () => {
                  forgetMe(where);
                  setMine(null);
                  setStep({ at: "names" });
                  void openGroup(code, token).then((g) => g && setGroup(g));
                }
          }
        />
      </Shell>
    );

  if (step.at === "pin")
    return (
      <Shell>
        {head}
        <PinStep
          person={step.person}
          error={error}
          lockedUntil={lockedUntil}
          onBack={group.personal ? undefined : () => (setError(null), setStep({ at: "names" }))}
          onFlag={() => flagName({ code, person: step.person.id, token })}
          onSubmit={async (pin) => {
            setError(null);
            const r = await openMine({ code, person: step.person.id, token, pin });
            if ("error" in r) {
              if (r.error === "locked") setLockedUntil(Date.now() + r.minutes * 60_000);
              setError(
                r.error === "wrong_pin"
                  ? `That PIN doesn’t match. ${r.left} ${r.left === 1 ? "try" : "tries"} left.`
                  : r.error === "locked"
                    ? `Too many tries. Wait ${r.minutes} minutes, or ask your organizer to reset your PIN.`
                    : r.error === "locked_out"
                      ? "Too many wrong PINs. Ask your organizer to reset your PIN, then set a new one."
                    : r.error === "pin_format"
                      ? "Use 4 numbers."
                      : "We couldn’t find you in this exchange. Ask your organizer.",
              );
              throw new Error("wrong");
            }
            rememberMe(where, step.person.id, pin);
            trackEvent("bunot_open", { first: r.me.first_time ? 1 : 0 });
            setMine(r);
            setStep({ at: "mine" });
          }}
        />
      </Shell>
    );

  return (
    <Shell>
      {head}
      {group.closed ? (
        <div className="bn-card">
          <h2 className="bn-h2">Use your personal link</h2>
          <p className="bn-muted">This exchange sends everyone their own link. Find it in your RSVP confirmation, or ask your organizer.</p>
        </div>
      ) : (
        <NamePicker pinOnly={!!group.pin_only} people={group.people} onPick={(p) => (setError(null), setStep({ at: "pin", person: p }))} />
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="bn-join">
      <NightBand parol className="bn-join-sky" />
      <div className="bn-join-inner">{children}</div>
      <p className="bn-credit">
        <Link to="/tools/bunot">Bunot</Link> by The RSVP Studio
      </p>
    </main>
  );
}

function Head({ group }: { group: Opened }) {
  const facts = [KIND_LINE[group.kind], niceDate(group.party_date, true), group.budget ? `${peso(group.budget)} budget` : ""].filter(Boolean);
  return (
    <header className="bn-join-head">
      <p className="bn-kicker">
        {/* each fact stays whole; the line breaks at the dots between them */}
        {facts.map((f, i) => (
          <Fragment key={f}>
            {i ? " · " : ""}
            <span className="whitespace-nowrap">{f}</span>
          </Fragment>
        ))}
      </p>
      <h1 className="bn-title">{group.name}</h1>
    </header>
  );
}

function NamePicker({ people, onPick, pinOnly }: { people: Opened["people"]; onPick: (p: Opened["people"][number]) => void; pinOnly?: boolean }) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const k = q.trim().toLowerCase();
    return k ? people.filter((p) => p.name.toLowerCase().includes(k)) : people;
  }, [people, q]);
  return (
    <div className="bn-card">
      <h2 className="bn-h2">{pinOnly ? "Tap your name" : "Which one are you?"}</h2>
      {people.length > 12 ? (
        <input className="bn-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find your name" aria-label="Find your name" autoComplete="off" />
      ) : null}
      <div className="bn-names">
        {shown.map((p) => (
          <button key={p.id} type="button" className="bn-name-btn" onClick={() => onPick(p)}>
            {p.name}
          </button>
        ))}
        {!shown.length ? <p className="bn-muted">{pinOnly ? "Not on the list? Open the link we sent when you RSVP’d (by email or text)." : "No one by that name. Check the spelling, or ask your organizer to add you."}</p> : null}
      </div>
      {pinOnly && shown.length ? <p className="bn-muted" style={{ marginTop: 14 }}>Not on the list? You haven’t set a PIN yet. Open the link we sent when you RSVP’d (by email or text).</p> : null}
    </div>
  );
}

function PinStep({
  person,
  error,
  lockedUntil,
  onSubmit,
  onBack,
  onFlag,
}: {
  person: { name: string; taken: boolean };
  error: string | null;
  lockedUntil: number;
  onSubmit: (pin: string) => Promise<void>;
  onBack?: () => void;
  onFlag: () => Promise<void>;
}) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [flag, setFlag] = useState<"no" | "ask" | "sent">("no");
  const [now, setNow] = useState(Date.now());
  const locked = lockedUntil > now;
  useEffect(() => {
    if (!locked) return;
    const t = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(t);
  }, [locked]);
  const first = person.name.split(" ")[0];
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length !== 4 || busy || locked) return;
    setBusy(true);
    // a miss clears the boxes for the next try
    await onSubmit(pin).catch(() => setPin("")).finally(() => setBusy(false));
  };
  return (
    <form className="bn-card" onSubmit={submit}>
      <h2 className="bn-h2">Hi, {first}</h2>
      <p className="bn-muted">
        {person.taken ? "Enter your 4-digit PIN." : "Choose a 4-digit PIN. You’ll use it to open your paper again."}
        {!person.taken ? <> Only open your own name: your organizer is told if someone else opens it.</> : null}
      </p>
      <input
        className="bn-pin"
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
        inputMode="numeric"
        autoComplete="off"
        pattern="[0-9]*"
        aria-label="4-digit PIN"
        placeholder="••••"
        disabled={locked}
        autoFocus
      />
      {error ? <p className="bn-error">{error}</p> : null}
      <button className="bn-btn primary wide" disabled={pin.length !== 4 || busy || locked}>
        {locked ? "Locked for now" : busy ? "Opening…" : person.taken ? "Open my paper" : "Set PIN and open"}
      </button>
      <div className="bn-pin-foot">
        {onBack ? (
          <button type="button" className="bn-link" onClick={onBack}>
            Not {first}?
          </button>
        ) : (
          <span />
        )}
        {person.taken && flag === "no" ? (
          <button type="button" className="bn-link" onClick={() => setFlag("ask")}>
            I never set a PIN
          </button>
        ) : null}
      </div>
      {flag === "ask" ? (
        <div className="bn-note" style={{ marginTop: 14 }}>
          <p style={{ margin: 0 }}>
            <b>Someone else opened your name.</b> Tell your organizer and they’ll let you set a new PIN, with a different name drawn for you, so whatever they saw is wrong.
          </p>
          <div className="bn-row" style={{ justifyContent: "flex-start", marginTop: 10 }}>
            <button
              type="button"
              className="bn-btn small primary"
              onClick={async () => {
                await onFlag();
                setFlag("sent");
              }}
            >
              Tell my organizer
            </button>
            <button type="button" className="bn-link" onClick={() => setFlag("no")}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
      {flag === "sent" ? <p className="bn-note" style={{ marginTop: 14 }}>Done. Your organizer will see it on their list. Check back after they reset it.</p> : null}
    </form>
  );
}

function MinePage({ mine, where, onSave, pin, onSwitch }: { mine: Mine; where: string; onSave: (wishes: string[], pin: string) => Promise<void>; pin: string; onSwitch?: () => void }) {
  // The papers until they've unfolded theirs on this phone (a reload before tapping keeps them).
  const seenKey = `bunot:seen:${where}:${mine.me.id}:${mine.pick?.name ?? ""}`;
  const [seen] = useState(() => {
    try {
      return localStorage.getItem(seenKey) === "1";
    } catch {
      return false;
    }
  });
  const [opened, setOpened] = useState(seen);
  const t = currentTheme(mine.themes);
  const label = mine.pick ? "Your monito/monita" : "";
  return (
    <>
      {mine.pick ? (
        <section className="bn-card bn-reveal">
          <p className="bn-kicker">{label}</p>
          <Slip
            name={mine.pick.name}
            still={seen}
            onOpened={() => {
              setOpened(true);
              try {
                localStorage.setItem(seenKey, "1");
              } catch {
                /* the papers again next time */
              }
            }}
          />
          {mine.me.pick_changed_at ? <p className="bn-note">Your pick changed on {niceDate(mine.me.pick_changed_at.slice(0, 10))} because someone joined or left. This is your monito now.</p> : null}
          {opened ? (
            <div className="bn-after">
              <p className="bn-muted" style={{ marginBottom: 18 }}>Keep it secret until the party.</p>
              <h3 className="bn-h3">{mine.pick.wishes.length ? `${mine.pick.name.split(" ")[0]}’s wishlist` : `${mine.pick.name.split(" ")[0]} hasn’t written a wishlist yet`}</h3>
              {mine.pick.wishes.length ? (
                <ul className="bn-wishes">
                  {mine.pick.wishes.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              ) : (
                <p className="bn-muted">Check back. It shows here once they do.</p>
              )}
            </div>
          ) : null}
        </section>
      ) : (
        <section className="bn-card">
          <h2 className="bn-h2">You’re in, {mine.me.name.split(" ")[0]}</h2>
          <p className="bn-muted">
            {mine.drawn
              ? "Your organizer will add you to the draw. Check back here soon."
              : mine.draw_on
                ? `Names are drawn on ${niceDate(mine.draw_on, true)}. Come back then to pick your paper.`
                : "Names haven’t been drawn yet. Come back once your organizer draws."} Write your wishlist now so your monito knows what to get.
          </p>
        </section>
      )}

      {mine.themes.length ? (
        <section className="bn-card">
          <h3 className="bn-h3">The weeks</h3>
          {mine.weekly_budget ? <p className="bn-muted small">{peso(mine.weekly_budget)} each week · {mine.budget ? `${peso(mine.budget)} for the final gift` : "final gift at the party"}</p> : null}
          <ol className="bn-weeks">
            {mine.themes.map((w, i) => (
              <li key={i} className={i === t ? "is-now" : undefined}>
                <span>{w.date ? niceDate(w.date, true) : `Week ${i + 1}`}</span>
                <b>{w.theme}</b>
                {i === t ? <em>this week</em> : null}
              </li>
            ))}
            {mine.party_date ? (
              <li>
                <span>{niceDate(mine.party_date, true)}</span>
                <b>The party: the final gift</b>
              </li>
            ) : null}
          </ol>
          {mine.themes.some((w) => w.date) || mine.party_date ? (
            <button type="button" className="bn-btn small" style={{ marginTop: 12 }} onClick={() => downloadCalendar(mine)}>
              Add the dates to my calendar
            </button>
          ) : null}
        </section>
      ) : null}

      {/* not before the paper is opened: it says who they drew */}
      {mine.pick && opened ? (
        <section className="bn-card">
          <h3 className="bn-h3">At the party</h3>
          <p className="bn-muted">
            Describe {mine.pick.name.split(" ")[0]} while everyone guesses,
            <br className="max-sm:hidden" /> then hand over your gift.
          </p>
        </section>
      ) : null}

      <Wishlist initial={mine.me.wishes} onSave={(w) => onSave(w, pin)} />
      {mine.note ? (
        <section className="bn-card">
          <h3 className="bn-h3">From your organizer</h3>
          <p className="bn-muted">{mine.note}</p>
        </section>
      ) : null}
      {onSwitch ? (
        <p className="bn-center">
          <button className="bn-link" onClick={onSwitch}>
            Not {mine.me.name}? Switch
          </button>
        </p>
      ) : null}
    </>
  );
}

/** The weeks and the party as an .ics file: each theme day and the party, all-day, with a reminder
 *  the evening before (forgetting a week is the most common monito monita mishap). */
function downloadCalendar(mine: Mine) {
  const day = (d: string) => d.replace(/-/g, "");
  const next = (d: string) => {
    const x = new Date(`${d}T00:00:00`);
    x.setDate(x.getDate() + 1);
    return `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, "0")}${String(x.getDate()).padStart(2, "0")}`;
  };
  const esc = (t: string) => t.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const who = mine.pick?.name.split(" ")[0] ?? "your monito";
  const events = [
    ...mine.themes.filter((w) => w.date).map((w, i) => ({ id: `w${i}`, date: w.date, title: `Monito monita: ${w.theme}`, note: `Bring something for ${who}${mine.weekly_budget ? ` (around ${peso(mine.weekly_budget)})` : ""}.` })),
    ...(mine.party_date ? [{ id: "party", date: mine.party_date, title: `${mine.name}: the final gift`, note: `Bring ${who}’s gift${mine.budget ? ` (${peso(mine.budget)})` : ""}.` }] : []),
  ];
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//The RSVP Studio//Bunot//EN", "CALSCALE:GREGORIAN"];
  for (const e of events)
    lines.push(
      "BEGIN:VEVENT",
      `UID:bunot-${mine.code}-${mine.me.id}-${e.id}@thersvpstudio.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day(e.date)}`,
      `DTEND;VALUE=DATE:${next(e.date)}`,
      `SUMMARY:${esc(e.title)}`,
      `DESCRIPTION:${esc(e.note)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(e.title)}`,
      "TRIGGER:-PT6H",
      "END:VALARM",
      "END:VEVENT",
    );
  lines.push("END:VCALENDAR");
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "monito-monita.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function Wishlist({ initial, onSave }: { initial: string[]; onSave: (w: string[]) => Promise<void> }) {
  const [rows, setRows] = useState<string[]>(() => [...initial, "", "", ""].slice(0, Math.max(3, initial.length)));
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const dirty = rows.filter((r) => r.trim()).join("\n") !== initial.join("\n");
  const savedAlready = !dirty && initial.length > 0;
  return (
    <section className="bn-card">
      <h3 className="bn-h3">Your wishlist</h3>
      <p className="bn-muted small">Only the person who drew you sees this. Up to 5 things.</p>
      <div className="bn-wish-inputs">
        {rows.map((r, i) => (
          <input
            key={i}
            className="bn-input"
            value={r}
            maxLength={120}
            placeholder={["e.g. a mug for my desk", "e.g. size M, any color but yellow", "e.g. anything chocolate"][i] ?? "Another idea"}
            onChange={(e) => {
              setState("idle");
              setRows((cur) => cur.map((x, j) => (j === i ? e.target.value : x)));
            }}
          />
        ))}
      </div>
      <div className="bn-row">
        {rows.length < 5 ? (
          <button type="button" className="bn-link" onClick={() => setRows((cur) => [...cur, ""])}>
            Add one more
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          className="bn-btn primary"
          disabled={!dirty || state === "saving"}
          onClick={async () => {
            setState("saving");
            try {
              await onSave(rows.filter((r) => r.trim()));
              setState("saved");
            } catch {
              setState("failed");
            }
          }}
        >
          {state === "saving" ? "Saving…" : (state === "saved" && !dirty) || savedAlready ? "Saved" : "Save wishlist"}
        </button>
      </div>
      {state === "failed" ? <p className="bn-error" role="alert">Couldn’t save. Check your connection and try again, or reopen your link.</p> : null}
    </section>
  );
}
