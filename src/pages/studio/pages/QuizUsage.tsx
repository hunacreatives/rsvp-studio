import { useEffect, useState } from "react";
import { formatDate, inboxStamp } from "@/pages/account/portal/format";
import * as studio from "../studioApi";

// Studio → Projects → 2027 quiz: how many people used thersvpstudio.com/2027. Counts only: no
// names or answers (supabase/studio-quiz-2027.sql never returns them). The one exception is the
// waiting list before December 28, whose addresses only the owner sees.

const n = (v: number) => v.toLocaleString("en-PH");
const plural = (v: number, one: string, many = `${one}s`) => `${n(v)} ${v === 1 ? one : many}`;
const names = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const place = (code: string) => names?.of(code) ?? code;

function TopList({ title, rows, empty, note }: { title: string; rows: { label: string; n: number }[]; empty: string; note?: string }) {
  const peak = Math.max(1, ...rows.map((r) => r.n));
  return (
    <div className="min-w-0 rounded-[22px] border border-[var(--line)] bg-white px-5 py-4">
      <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--slate)]">{title}</p>
      {rows.length ? (
        <ul className="mt-3 max-h-[320px] space-y-2.5 overflow-y-auto">
          {rows.map((r) => (
            <li key={r.label}>
              <p className="flex justify-between gap-3 text-[14px] text-[var(--ink)]">
                <span className="min-w-0 truncate">{r.label}</span>
                <span className="font-semibold [font-variant-numeric:tabular-nums]">{n(r.n)}</span>
              </p>
              <span className="mt-1 block h-1.5 rounded-full bg-[var(--acc-blue)]" style={{ width: `${(r.n / peak) * 100}%` }} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[14px] text-[var(--slate)]">{empty}</p>
      )}
      {note && <p className="mt-3 text-[13px] text-[var(--slate)]">{note}</p>}
    </div>
  );
}

/** Everyone who asked for the "it's open" email. The list empties itself once the quiz is open, then this goes away. */
function Waiting({ demo }: { demo?: studio.QuizWaiting }) {
  const [w, setW] = useState<studio.QuizWaiting | null | undefined>(demo);
  useEffect(() => {
    if (demo) return;
    let on = true;
    studio.loadQuizWaiting().then((d) => on && setW(d));
    return () => { on = false; };
  }, [demo]);
  const opened = Date.now() >= Date.parse("2026-12-27T22:10:00+08:00");
  if (w === undefined || (opened && !w?.count)) return null;
  if (w === null) return <p className="text-[14px] text-[var(--slate)]">Couldn’t load the waiting list. Refresh to try again.</p>;
  return (
    <div className="rounded-[22px] border border-[var(--line)] bg-white px-5 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-[17px] font-semibold text-[var(--ink)]">{w.count === 1 ? "1 person is" : `${n(w.count)} people are`} waiting for the quiz</p>
        <p className="text-[13px] text-[var(--slate)]">One email each, then we delete their address.</p>
      </div>
      {w.people && w.people.length > 0 && (
        <ul className="mt-3 max-h-[320px] divide-y divide-[var(--line)] overflow-y-auto">
          {w.people.map((p) => (
            <li key={p.email} className="flex justify-between gap-4 py-2.5 text-[14px]">
              <span className="min-w-0 truncate text-[var(--ink)]">{p.email}</span>
              <span className="shrink-0 text-[13px] text-[var(--slate)] [font-variant-numeric:tabular-nums]">{inboxStamp(p.created_at)}</span>
            </li>
          ))}
        </ul>
      )}
      {w.people && w.count > w.people.length && <p className="mt-2 text-[13px] text-[var(--slate)]">Showing the newest {n(w.people.length)}.</p>}
    </div>
  );
}

const AGES = ["18 to 24", "25 to 34", "35 to 44", "45 or older"];

/** Who is in for January 1, so we know who to post for. Nothing here needs anyone to do anything. */
function Match({ m }: { m: studio.QuizMeet | null | undefined }) {
  if (m === undefined) return null;
  if (m === null) return <p className="text-[14px] text-[var(--slate)]">The match isn’t on yet. Run supabase/quiz-2027-meet.sql on the live database first.</p>;
  const few = m.women + m.men >= 20 ? (m.women < m.men * 0.7 ? "women" : m.men < m.women * 0.7 ? "men" : null) : null;
  const tiles = [
    { label: "In for the match", value: m.joined, sub: m.waiting ? `${n(m.waiting)} more still to confirm their email` : "all confirmed by email" },
    { label: "Want a date", value: m.date, sub: `${plural(m.women, "woman", "women")}, ${plural(m.men, "man", "men")}, ${n(m.nonbinary)} non-binary` },
    { label: "Want a friend", value: m.friend, sub: "some dates also take a friend" },
    m.meets ? { label: "Both said yes", value: m.both_yes, sub: `of ${plural(m.meets, "match", "matches")}, ${n(m.left_over)} without one` } : { label: "Reported", value: m.reported, sub: "taken out automatically" },
  ];
  return (
    <div className="space-y-3">
      <p className="text-[17px] font-semibold text-[var(--ink)]">The match on January 1</p>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((x) => (
          <div key={x.label} className="min-w-0 rounded-[20px] border border-[var(--line)] bg-white px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--slate)] sm:tracking-[0.08em]">{x.label}</p>
            <p className="mt-1 text-[22px] font-semibold text-[var(--ink)] [font-variant-numeric:tabular-nums] sm:text-[28px]">{n(x.value)}</p>
            <p className="mt-0.5 text-[12px] text-[var(--slate)]">{x.sub}</p>
          </div>
        ))}
      </div>
      <p className="text-[13px] text-[var(--slate)]">
        {few ? `We need more ${few}: post for them next. ` : ""}Ages: {AGES.map((a, i) => `${a}: ${n(m.bands[i] ?? 0)}`).join(" · ")}.{m.unsent ? ` ${plural(m.unsent, "email")} still going out.` : ""}{m.failed ? ` ${plural(m.failed, "email")} could not be sent.` : ""}
      </p>
    </div>
  );
}

export default function QuizUsage({ data, waiting }: { data: studio.QuizUsage | null | undefined; waiting?: studio.QuizWaiting }) {
  const [m, setM] = useState<studio.QuizMeet | null | undefined>(undefined);
  useEffect(() => {
    let on = true;
    studio.loadQuizMeet().then((d) => on && setM(d));
    return () => { on = false; };
  }, []);
  if (data === undefined) return <p className="text-[14px] text-[var(--slate)]">Loading…</p>;
  if (data === null) return <p className="text-[14px] text-[var(--slate)]">Couldn’t load this. Run supabase/studio-quiz-2027.sql on the live database first.</p>;

  const c = (event: string) => data.totals[event] ?? 0;
  const opened = c("open") + c("open_friend"), finished = c("finish"), sent = c("sent");
  const share = (v: number, of: number, what: string) => (of ? `${Math.round((v / of) * 100)}% of ${what}` : "—");
  const countries = data.countries.filter((r) => r.country !== "XX"); // XX: finished before we kept the place (supabase/quiz-2027-everyone.sql)
  const tiles: { label: string; value: number; sub: string }[] = [
    { label: "Opened", value: opened, sub: `${n(c("open_friend"))} from a friend’s link` },
    { label: "Started", value: c("start"), sub: share(c("start"), opened, "opened") },
    { label: "Finished", value: finished, sub: share(finished, c("start"), "started") },
    { label: "Sent to a friend", value: sent, sub: share(sent, finished, "finished") },
    { label: "Shared to a story", value: c("video") + c("photo"), sub: `${n(c("video"))} video, ${n(c("photo"))} photo` },
    { label: "Email reports", value: data.emails, sub: share(data.emails, finished, "finished") },
    { label: "Characters on the map", value: data.on_map + studio.QUIZ_OURS, sub: "all over the world" },
    { label: "Started the match sign-up", value: c("meet"), sub: m ? `${n(m.joined + m.waiting)} signed up, ${n(m.joined)} confirmed` : "" },
  ];
  // every character on the map, by country
  const by = new Map(Object.entries(studio.QUIZ_OURS_BY));
  for (const r of countries) by.set(r.country, (by.get(r.country) ?? 0) + r.n);
  const onMap = [...by].map(([code, v]) => ({ label: place(code), n: v })).sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
  // who they got, counted when they finish ("is:the-name"). Before that was counted, only people on the map were known
  const got = new Map(data.characters.map((r) => [r.name, r.n]));
  for (const [event, v] of Object.entries(data.totals)) {
    if (!event.startsWith("is:")) continue;
    const name = event.slice(3).split("-").map((w) => (w === "in" ? w : w[0].toUpperCase() + w.slice(1))).join(" ");
    got.set(name, Math.max(v, got.get(name) ?? 0));
  }
  const characters = [...got].map(([name, v]) => ({ label: `The ${name}`, n: v })).sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
  const unknown = finished - characters.reduce((sum, r) => sum + r.n, 0);
  const days = data.days.slice(-21);
  const peak = Math.max(1, ...days.map((d) => d.opened));

  return (
    <section className="space-y-4">
      <Waiting demo={waiting} />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((x) => (
          <div key={x.label} className="min-w-0 rounded-[20px] border border-[var(--line)] bg-white px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--slate)] sm:tracking-[0.08em]">{x.label}</p>
            <p className="mt-1 text-[22px] font-semibold text-[var(--ink)] [font-variant-numeric:tabular-nums] sm:text-[28px]">{n(x.value)}</p>
            <p className="mt-0.5 text-[12px] text-[var(--slate)]">{x.sub}</p>
          </div>
        ))}
      </div>
      <p className="text-[13px] text-[var(--slate)]">These are visits, not names. Someone who comes back later counts again, but is on the map only once. People under 18 are not on it.{c("soon") ? ` Before it opened, ${plural(c("soon"), "visit")} saw the “opens December 28” page.` : ""}</p>

      <Match m={m} />

      {/* per day, Manila time: opened (ink) and finished (blue), side by side */}
      {days.length > 0 && (
        <div className="rounded-[22px] border border-[var(--line)] bg-white px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--slate)]">Per day</p>
            <p className="flex items-center gap-4 text-[12px] text-[var(--slate)]">
              <span className="flex items-center gap-1.5"><i className="block h-2.5 w-2.5 rounded-[3px] bg-[var(--ink)]" /> Opened</span>
              <span className="flex items-center gap-1.5"><i className="block h-2.5 w-2.5 rounded-[3px] bg-[var(--acc-blue)]" /> Finished</span>
            </p>
          </div>
          <div className="mt-4 flex h-[120px] items-end gap-[6px] overflow-x-auto">
            {days.map((d) => (
              <div key={d.day} className="flex min-w-[26px] flex-1 flex-col items-center gap-1.5" title={`${formatDate(d.day)}: ${n(d.opened)} opened, ${n(d.finished)} finished`}>
                <div className="flex h-[92px] w-full items-end justify-center gap-[3px]">
                  <span className="block w-[40%] max-w-[12px] rounded-t-[3px] bg-[var(--ink)]" style={{ height: `${(d.opened / peak) * 100}%`, minHeight: d.opened ? 2 : 0 }} />
                  <span className="block w-[40%] max-w-[12px] rounded-t-[3px] bg-[var(--acc-blue)]" style={{ height: `${Math.min(1, d.finished / peak) * 100}%`, minHeight: d.finished ? 2 : 0 }} />
                </div>
                <span className="text-[11px] text-[var(--slate)] [font-variant-numeric:tabular-nums]">{new Date(`${d.day}T00:00:00`).getDate()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <TopList title="Countries on the map" rows={onMap} empty="Nobody on the map yet." note={countries.length < data.countries.length ? `${plural(data.countries.find((r) => r.country === "XX")?.n ?? 0, "person", "people")} finished before we kept the country.` : ""} />
        <TopList title="Who they will be in 2027" rows={characters} empty="Nobody has finished yet." note={unknown > 0 ? `${plural(unknown, "person", "people")} finished before we counted this.` : ""} />
      </div>
    </section>
  );
}
