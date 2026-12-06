import { Fragment, lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useSignedIn } from "../seating/cloud";
import { useCreateEvent } from "@/pages/account/useCreateEvent";
import InvitePicker, { type InvitePick } from "./InvitePicker";
import {
  addPerson,
  clearFlag,
  currentTheme,
  deleteGroup,
  draw,
  errorText,
  getGroup,
  groupLink,
  isChristmasDesign,
  isDraw,
  myChristmasInvites,
  niceDate,
  parseNames,
  personalLink,
  peso,
  putIn,
  removePerson,
  renamePerson,
  resetPerson,
  setEvent,
  status as loadStatus,
  updateGroup,
  type Group,
  type Member,
  type MyInvite,
  type Status,
} from "./api";
import { useAsk } from "./Ask";
const AuthModal = lazy(() => import("@/pages/home/components/AuthModal"));
import { demoInvites, previewing } from "./demo";
import { OutlineCard, PillButton, ProgressBar } from "@/pages/account/portal/ui";
import "./bunot.css";
import DateInput from "@/components/fields/DateInput";

// /tools/monito-monita/:id — the organizer's page for one exchange. Share (the group link, or
// the party invite), draw, see who has opened their paper (never who drew who), copy this
// week's theme for the group chat, and fix the list: add, rename, reset a PIN, remove.

const KIND_LABEL: Record<string, string> = { weekly: "Monito monita, weekly gifts", once: "Monito monita, one gift", numbers: "Bring a gift, draw a number", steal: "White elephant" };

export default function Dashboard() {
  const { id = "" } = useParams();
  const signed = useSignedIn();
  const { userId, ready } = previewing() ? { userId: "preview", ready: true } : signed;
  const navigate = useNavigate();
  const [authOpen, setAuthOpen] = useState(false);
  const [group, setGroup] = useState<Group | null | undefined>(undefined);
  const [st, setSt] = useState<Status | null>(null);
  const [site, setSite] = useState<{ slug: string; live: boolean; templateId: string | null } | null>(null);
  // a pasted-names exchange adding a party invite (the picker opens from the links at the bottom)
  const [addingInvite, setAddingInvite] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<"people" | "weeks">("people");
  const toastTimer = useRef<number | undefined>(undefined);
  const { ask, sheet } = useAsk();

  const say = (t: string) => {
    setToast(t);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };
  const reload = useCallback(async () => {
    try {
      const [g, s] = await Promise.all([getGroup(id), loadStatus(id)]);
      setGroup(g);
      setSt(s);
      if (g?.event_id) {
        const { data } = await supabase
          .from("wedding_sites")
          .select("slug, published_at, live:published_presentation->>activeTemplateId, draft:draft_presentation->>activeTemplateId")
          .eq("event_id", g.event_id)
          .maybeSingle();
        const row = data as { slug: string; published_at: string | null; live: string | null; draft: string | null } | null;
        // the design guests see: the published one once it's live
        setSite(row ? { slug: row.slug, live: !!row.published_at, templateId: row.published_at ? row.live : row.draft } : null);
      } else setSite(null);
    } catch {
      setGroup(null);
    }
  }, [id]);
  useEffect(() => {
    if (ready && userId) void reload();
    else if (ready) setGroup(null);
  }, [ready, userId, reload]);
  useEffect(() => {
    if (group) document.title = `${group.name} · Bunot`;
  }, [group]);

  /** Runs an organizer action; true when it worked (forms keep what was typed when it didn't). */
  const act = async (fn: () => Promise<unknown>, done?: string): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      if (done) say(done);
      await reload();
      return true;
    } catch (e) {
      const text = errorText(e);
      setError(text);
      say(text); // where they are on the page, not only at its top
      return false;
    } finally {
      setBusy(false);
    }
  };
  // A leaked name: a new PIN and a different name. Says truthfully whether anyone else's changed.
  const newPick = async (p: Member) => {
    if (!(await ask({ title: `Reset ${p.name}?`, body: "They set a new PIN and get a different name, so whoever opened theirs saw the wrong one.", ok: "Reset" }))) return;
    void act(async () => {
      const r = await resetPerson(p.id, true);
      const n = r.changed ?? (r.other_changed ? 1 : 0);
      say(n ? `${p.name} gets a new name. ${n === 1 ? "One other person’s name" : `${n} other people’s names`} changed too; they’ll see a note on their paper.` : `${p.name} can set a new PIN and gets a new name`);
    });
  };
  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      say(done);
    } catch {
      // the clipboard was refused (some in-app browsers): the text, selected, to copy by hand
      await ask({ title: "Copy this", body: "Press and hold the text, then Copy.", ok: "Done", text });
    }
  };

  if (group === undefined) return <div className="bn-app" />;
  // Signed out (Messenger's browser keeps its own sign-in): sign in, and land back here.
  if (ready && !userId)
    return (
      <div className="bn-app">
        <main className="bn-app-main">
          <div className="bn-card bn-center" style={{ marginTop: 40 }}>
            <h1 className="bn-h1">Sign in to open your exchange</h1>
            <p className="bn-muted">Use the account you made it with. If this opened inside Messenger or Facebook, you may need to sign in again here.</p>
            <button type="button" className="bn-btn primary wide" onClick={() => setAuthOpen(true)}>
              Sign in
            </button>
          </div>
        </main>
        {authOpen ? (
          <Suspense fallback={null}>
            <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} initialMode="signin" next={`/tools/monito-monita/${id}`} />
          </Suspense>
        ) : null}
      </div>
    );
  if (group === null || !st)
    return (
      <div className="bn-app">
        <main className="bn-app-main">
          <div className="bn-card bn-center" style={{ marginTop: 40 }}>
            <h1 className="bn-h1">We couldn’t open this exchange</h1>
            <p className="bn-muted">It belongs to another account, or it was deleted.</p>
            <Link className="bn-btn primary wide" to="/tools/monito-monita">
              Back to Bunot
            </Link>
          </div>
        </main>
      </div>
    );

  const drawKind = isDraw(group.kind);
  const people = st.people;
  const opened = people.filter((p) => p.looked).length;
  const wished = people.filter((p) => p.wished).length;
  const flagged = people.filter((p) => p.flagged);
  const waiting = people.filter((p) => drawKind && st.drawn && !p.in_draw);
  const leaving = people.filter((p) => p.left);
  const week = currentTheme(group.themes);
  const inviteUrl = site ? `${window.location.origin}/invite/${site.slug}` : null;
  const link = group.join_mode === "list" ? groupLink(group.code) : inviteUrl;
  // The message for the group chat: the party, when and where, the exchange in one plain line,
  // and what to do with the link. In lines, the way people post in a GC.
  const when = [group.party_date ? niceDate(group.party_date, true) : "", group.venue?.trim() ?? ""].filter(Boolean).join(" · ");
  const gift = group.budget ? peso(group.budget) : "";
  const exchangeLine =
    group.kind === "weekly"
      ? `Monito monita: a small gift each week${group.weekly_budget ? ` (around ${peso(group.weekly_budget)})` : ""}, then ${gift ? `a ${gift} gift` : "the big gift"} at the party.`
      : group.kind === "once"
        ? `Monito monita${gift ? `, ${gift} gift` : ""}.`
        : group.kind === "numbers"
          ? `Bring a wrapped gift${gift ? `, around ${gift}` : ""}. We draw numbers at the party.`
          : `White elephant: bring a wrapped gift${gift ? `, around ${gift}` : ""}. Open one or steal one at the party.`;
  const themesLine = group.kind === "weekly" && group.themes.length ? `Themes: ${group.themes.map((t) => `${t.theme}${t.date ? ` (${niceDate(t.date)})` : ""}`).join(", ")}.` : "";
  const gcMessage = [
    `${group.name} 🎄`,
    when,
    exchangeLine,
    themesLine,
    group.join_mode === "list"
      ? drawKind
        ? `Tap your name and set a PIN to see who you got. Keep it to yourself:\n${groupLink(group.code)}`
        : `Everything’s here:\n${groupLink(group.code)}`
      : `${drawKind ? "RSVP yes and you’re in the draw:" : "RSVP here:"}\n${inviteUrl ?? ""}`,
    group.join_mode === "list" && inviteUrl && site?.live ? `Party details and RSVP:\n${inviteUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const themeMessage =
    week >= 0
      ? [
          `Monito monita, this week: ${group.themes[week].theme}${group.weekly_budget ? ` (around ${peso(group.weekly_budget)})` : ""}${group.themes[week].date ? `, ${niceDate(group.themes[week].date, true)}` : ""}.`,
          `Your monito’s wishlist is on your paper:\n${link ?? ""}`,
        ].join("\n")
      : "";

  const kindLine = [KIND_LABEL[group.kind], niceDate(group.party_date, true), group.budget ? `${peso(group.budget)} budget` : ""].filter(Boolean).join(" · ");
  const alerts = flagged.length + waiting.length + leaving.length;

  // Laid out like the account dashboard (src/pages/account/portal): the app header, a Lora title,
  // pill actions, and the people as one outlined list.
  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-white/95 backdrop-blur">
        <div className="container-x flex h-16 items-center gap-3">
          <Link to="/tools/monito-monita" className="flex min-h-11 shrink-0 items-center gap-2" aria-label="Bunot">
            <img src="/brand/logotype-dark.webp" alt="The RSVP Studio" className="h-8 w-auto md:h-9" />
          </Link>
          <span className="flex-1" />
          <Link to={`/tools/monito-monita/${group.id}/party`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 text-[14px] font-medium text-white hover:bg-[#1b2148]">
            <i className="ri-tv-2-line text-[16px]" aria-hidden /> Party screen
          </Link>
        </div>
      </header>

      <main className="container-x max-w-[880px] pb-24 pt-8 md:pt-12">
        <Link to="/tools/monito-monita" className="inline-flex min-h-11 items-center gap-1 text-[14px] text-[var(--slate)] hover:text-[var(--ink)]">
          <i className="ri-arrow-left-s-line text-[18px]" aria-hidden /> Your exchanges
        </Link>
        <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.1] tracking-[-0.02em] text-[var(--ink)] text-balance md:text-[2.6rem]">{group.name}</h1>
        <p className="mt-2 text-[15px] text-[var(--slate)]">
          {kindLine.split(" · ").map((f, i) => (
            <Fragment key={f}>
              {i ? " · " : ""}
              <span className="whitespace-nowrap">{f}</span>
            </Fragment>
          ))}
        </p>

        {error ? <p className="mt-5 rounded-2xl bg-[#fff3f0] px-4 py-3 text-[14px] text-[#c2412d]">{error}</p> : null}

        {group.join_mode === "rsvp" && !site ? (
          <OutlineCard className="mt-8 p-5 md:p-6">
            <NoInvite group={group} onMade={reload} />
          </OutlineCard>
        ) : group.join_mode === "rsvp" && site && !isChristmasDesign(site.templateId) ? (
          // only the Christmas designs ask "Count me in" (supabase/bunot-invite-link.sql), so on any
          // other design nobody new joins
          <OutlineCard className="mt-8 flex flex-wrap items-center justify-between gap-3 p-5 md:p-6">
            <p className="min-w-0 flex-1 basis-[280px] text-[15px] text-[var(--ink)]">
              Your invite isn’t on a Christmas design{site.live ? "" : " yet"}, so RSVPs don’t join the exchange. Switch it to Office desk, The gift table or Raffle night.
            </p>
            <Link className="inline-flex min-h-10 items-center rounded-full bg-[var(--acc-blue)] px-4 text-[14px] font-medium text-white" to={`/account/events/${group.event_id}/site-builder`}>
              Change the design
            </Link>
          </OutlineCard>
        ) : group.join_mode === "rsvp" && site && !site.live ? (
          <OutlineCard className="mt-8 flex flex-wrap items-center justify-between gap-3 p-5 md:p-6">
            <p className="text-[15px] text-[var(--ink)]">Publish your invite. Everyone who RSVPs yes joins the exchange.</p>
            <Link className="inline-flex min-h-10 items-center rounded-full bg-[var(--acc-blue)] px-4 text-[14px] font-medium text-white" to={`/account/events/${group.event_id}/site-builder/edit`}>
              Finish the invite
            </Link>
          </OutlineCard>
        ) : null}

        {alerts ? (
          <OutlineCard className="mt-8 overflow-hidden">
            {flagged.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--line)] px-5 py-4 last:border-b-0">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#e0533d]" aria-hidden />
                <p className="min-w-0 flex-1 basis-[calc(100%-1.5rem)] text-[15px] text-[var(--ink)] sm:basis-auto">
                  <b className="font-semibold">{p.name}</b> says someone else opened their name.
                </p>
                <span className="flex gap-2 max-sm:pl-6">
                  <PillButton tone="danger" disabled={busy} onClick={() => newPick(p)}>
                    New PIN and name
                  </PillButton>
                  <PillButton disabled={busy} onClick={() => act(() => clearFlag(p.id), "Dismissed")}>
                    Dismiss
                  </PillButton>
                </span>
              </div>
            ))}
            {waiting.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--line)] px-5 py-4 last:border-b-0">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#f0b429]" aria-hidden />
                <p className="min-w-0 flex-1 basis-[calc(100%-1.5rem)] text-[15px] text-[var(--ink)] sm:basis-auto">
                  <b className="font-semibold">{p.name}</b> RSVP’d after the draw closed for changes.
                </p>
                <span className="flex gap-2 max-sm:pl-6">
                  <PillButton tone="dark" disabled={busy} onClick={() => act(() => putIn(p.id), `${p.name} is in the draw`)}>
                    Put in the draw
                  </PillButton>
                  <PillButton disabled={busy} onClick={() => act(() => removePerson(p.id), `${p.name} removed`)}>
                    Leave out
                  </PillButton>
                </span>
              </div>
            ))}
            {leaving.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--line)] px-5 py-4 last:border-b-0">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#f0b429]" aria-hidden />
                <p className="min-w-0 flex-1 basis-[calc(100%-1.5rem)] text-[15px] text-[var(--ink)] sm:basis-auto">
                  <b className="font-semibold">{p.name}</b> can’t make it anymore.
                </p>
                <PillButton tone="dark" disabled={busy} onClick={() => act(() => removePerson(p.id), `${p.name} is out; whoever drew them takes their pick`)}>
                  Take out of the draw
                </PillButton>
              </div>
            ))}
          </OutlineCard>
        ) : null}

        {/* One box, four sections: share, this week, the draw, the details. Each does one thing. */}
        <OutlineCard className="mt-8 grid overflow-hidden sm:grid-cols-2">
          <Cell
            label={group.join_mode === "list" ? "Share with the group" : "Your party invite"}
            value={link && (group.join_mode === "list" || site?.live) ? link.replace(/^https?:\/\//, "") : "Not published yet"}
            mono={!!link}
            action={link && (group.join_mode === "list" || site?.live) ? "Copy the message for the group chat" : group.event_id ? "Finish the invite" : undefined}
            onClick={link && (group.join_mode === "list" || site?.live) ? () => copy(gcMessage, "Copied. Paste it in the group chat") : group.event_id ? () => navigate(`/account/events/${group.event_id}/site-builder/edit`) : undefined}
          />
          {group.kind === "weekly" && group.themes.length ? (
            <Cell
              label={week >= 0 && group.themes[week].date ? `This week · ${niceDate(group.themes[week].date, true)}` : "This week"}
              value={week >= 0 ? group.themes[week].theme : "No theme yet"}
              action={week >= 0 ? "Copy the reminder for the group chat" : undefined}
              onClick={week >= 0 ? () => copy(themeMessage, "This week’s reminder copied") : undefined}
            />
          ) : (
            <Cell label="The party" value={group.party_date ? niceDate(group.party_date, true) : "No date yet"} action="Open the party screen" onClick={() => navigate(`/tools/monito-monita/${group.id}/party`)} />
          )}
          {drawKind ? (
            st.drawn ? (
              <Cell label="Opened their paper" value={`${opened} of ${people.length}`} sub={`${wished} wrote a wishlist`} bar={people.length ? (opened / people.length) * 100 : 0} />
            ) : (
              <Cell
                label="The draw"
                value={people.length < 3 ? "Needs 3 people" : group.draw_on ? `On ${niceDate(group.draw_on, true)}` : "Not drawn yet"}
                action={people.length >= 3 ? "Draw names now" : undefined}
                onClick={people.length >= 3 && !busy ? () => act(() => draw(group.id), "Names drawn") : undefined}
              />
            )
          ) : (
            <Cell label="People" value={`${people.length} in`} sub="Everyone brings one wrapped gift" />
          )}
          <Cell
            label="Details"
            value={group.budget ? `${peso(group.budget)} gift` : "No budget set"}
            sub={[group.kind === "weekly" && group.weekly_budget ? `${peso(group.weekly_budget)} each week` : "", group.venue ?? ""].filter(Boolean).join(" · ") || undefined}
            action={editing ? "Close" : "Edit details"}
            onClick={() => setEditing((v) => !v)}
          />
        </OutlineCard>
        {editing ? <EditDetails group={group} onSave={(patch) => act(() => updateGroup(group.id, patch), "Saved").then((ok) => ok && setEditing(false))} /> : null}

        {/* people | weeks, as filter pills over one outlined list */}
        <div className="mt-10 flex flex-wrap items-center gap-2">
          {(["people", "weeks"] as const)
            .filter((t) => t === "people" || (group.kind === "weekly" && group.themes.length))
            .map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`min-h-9 rounded-full border px-4 text-[14px] font-medium ${tab === t ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--ink)] bg-white text-[var(--ink)]"}`}
              >
                {t === "people" ? `People · ${people.length}` : "Weeks"}
              </button>
            ))}
        </div>

        {tab === "people" ? (
          // not overflow-hidden: a person's ⋯ menu opens below its row and must not be cut off (the last rows)
          <OutlineCard className="mt-4">
            <AddPeople
              disabled={busy}
              onAdd={(names) =>
                act(
                  async () => {
                    for (const p of names) await addPerson(group.id, p.name, p.pair ?? null);
                  },
                  names.length === 1 ? `${names[0].name} added${st.drawn && drawKind ? " and slotted into the draw" : ""}` : `${names.length} added`,
                )
              }
            />
            <ul>
              {people.map((p) => (
                <PersonRow key={p.id} p={p} drawKind={drawKind} drawn={st.drawn} busy={busy} act={act} copy={copy} newPick={newPick} ask={ask} />
              ))}
            </ul>
          </OutlineCard>
        ) : (
          <OutlineCard className="mt-4 overflow-hidden">
            {group.themes.map((w, i) => (
              <div key={i} className="flex items-center gap-4 border-b border-[var(--line)] px-5 py-4 last:border-b-0">
                <span className="w-24 shrink-0 text-[14px] text-[var(--slate)]">{w.date ? niceDate(w.date, true) : `Week ${i + 1}`}</span>
                <span className="flex-1 text-[15px] font-medium text-[var(--ink)]">{w.theme}</span>
                {i === week ? <span className="rounded-full bg-[#e8efff] px-2.5 py-1 text-[12px] font-semibold text-[var(--acc-blue)]">This week</span> : null}
              </div>
            ))}
          </OutlineCard>
        )}

        {drawKind ? (
          <p className="mt-4 text-[14px] text-[var(--slate)]">
            {group.join_mode === "list" ? "In the draw too? Open the link and tap your name like everyone else. " : ""}
            Who drew who stays hidden from everyone, you included, until the party{group.party_date ? ` on ${niceDate(group.party_date, true)}` : ""}. Then the Party screen reveals it.
          </p>
        ) : null}

        {addingInvite && !site ? (
          <OutlineCard className="mt-14 p-5 md:p-6">
            <NoInvite group={group} onMade={reload} />
          </OutlineCard>
        ) : null}

        <div className="mt-14 flex flex-wrap gap-x-6 gap-y-2 border-t border-[var(--line)] pt-6 text-[14px]">
          {group.join_mode === "list" ? (
            site ? (
              <Link className="text-[var(--slate)] underline underline-offset-4 hover:text-[var(--ink)]" to={`/account/events/${group.event_id}/site-builder/edit`}>
                Edit the party invite
              </Link>
            ) : (
              <button className="text-[var(--slate)] underline underline-offset-4 hover:text-[var(--ink)]" onClick={() => setAddingInvite((v) => !v)}>
                {addingInvite ? "Not now" : "Add a party invite"}
              </button>
            )
          ) : null}
          {drawKind && st.drawn ? (
            <button
              className="text-[var(--slate)] underline underline-offset-4 hover:text-[var(--ink)]"
              disabled={busy}
              onClick={async () => {
                if (await ask({ title: "Draw again for everyone?", body: opened ? `${opened} ${opened === 1 ? "person has" : "people have"} already seen a name and will get a new one.` : undefined, ok: "Redraw" })) void act(() => draw(group.id), "Drawn again");
              }}
            >
              Redraw everyone
            </button>
          ) : null}
          <button
            className="text-[#c2412d] underline underline-offset-4"
            onClick={async () => {
              if (await ask({ title: `Delete “${group.name}”?`, body: "Everyone’s papers and wishlists go with it.", ok: "Delete", danger: true })) void act(() => deleteGroup(group.id).then(() => navigate("/tools/monito-monita", { replace: true })));
            }}
          >
            Delete this exchange
          </button>
        </div>
      </main>
      {sheet}
      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-50 max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-full bg-[var(--ink)] px-5 py-3 text-[14px] text-white shadow-lg" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

/** One section of the box: a small label, the value, and (optionally) the one thing it does. */
function Cell({ label, value, sub, action, onClick, bar, mono = false }: { label: string; value: string; sub?: string; action?: string; onClick?: () => void; bar?: number; mono?: boolean }) {
  const body = (
    <>
      <span className="block text-[13px] text-[var(--slate)]">{label}</span>
      <span className={`mt-1 block truncate text-[var(--ink)] ${mono ? "text-[15px] font-medium" : "font-display text-[1.35rem] font-semibold leading-tight"}`}>{value}</span>
      {bar !== undefined ? (
        <span className="mt-3 block">
          <ProgressBar value={bar} />
        </span>
      ) : null}
      {sub ? <span className="mt-2 block text-[13px] text-[var(--slate)]">{sub}</span> : null}
      {action ? (
        <span className="mt-3 inline-flex items-center gap-1 text-[14px] font-medium text-[var(--acc-blue)]">
          {action} <i className="ri-arrow-right-line" aria-hidden />
        </span>
      ) : null}
    </>
  );
  const cls = "block min-w-0 border-[var(--line)] p-5 text-left sm:[&:nth-child(odd)]:border-r [&:nth-child(-n+2)]:border-b max-sm:[&:not(:last-child)]:border-b md:p-6";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} transition-colors hover:bg-[var(--paper)]`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function PersonRow({ p, drawKind, drawn, busy, act, copy, newPick, ask }: { p: Member; drawKind: boolean; drawn: boolean; busy: boolean; act: (fn: () => Promise<unknown>, done?: string) => Promise<boolean>; copy: (t: string, done: string) => Promise<void>; newPick: (p: Member) => void; ask: ReturnType<typeof useAsk>["ask"] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  // status pills in the account dashboard's style (IN PROGRESS / COMPLETED)
  const pill = (label: string, bg: string, fg: string) => (
    <span className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em]" style={{ background: bg, color: fg }}>
      {label}
    </span>
  );
  const tag = p.flagged ? pill("Flagged", "#ffe9e3", "#c2412d") : drawKind ? (p.looked ? pill("Opened", "#e7f7d9", "#3d6b12") : pill(drawn ? "Not yet" : "Waiting", "#ececf3", "#5b5b72")) : null;
  const sub = [p.pair ? "Kept apart from their partner" : "", p.by_rsvp ? "Joined by RSVP" : "", drawKind && p.wished ? "Has a wishlist" : ""].filter(Boolean).join(" · ");
  const tints = ["#ffe3ee", "#e6f4fa", "#fff1c2", "#e2f6ea", "#efe8fd", "#ffeae3"];
  const tint = tints[[...p.name].reduce((n, c) => n + c.charCodeAt(0), 0) % tints.length];
  return (
    <li className="flex items-center gap-3 border-t border-[var(--line)] px-4 py-3 md:px-5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-[15px] font-semibold text-[var(--ink)]" style={{ background: tint }} aria-hidden>
        {p.name
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0])
          .join("")
          .toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium text-[var(--ink)]">{p.name}</p>
        {sub ? <p className="truncate text-[13px] text-[var(--slate)]">{sub}</p> : null}
      </div>
      {tag}
      <div className="bn-menu" ref={ref}>
        <button aria-label={`More for ${p.name}`} onClick={() => setOpen((v) => !v)}>
          ⋯
        </button>
        {open ? (
          <div className="bn-menu-pop" onClick={() => setOpen(false)}>
            {drawKind && p.token ? <button onClick={() => copy(personalLink(p.token!), `${p.name}’s link copied. Send it only to them`)}>Copy their personal link</button> : null}
            <button
              onClick={async () => {
                const name = await ask({ title: "Rename", ok: "Save", input: p.name });
                if (typeof name === "string" && name !== p.name) void act(() => renamePerson(p.id, name), "Renamed");
              }}
            >
              Rename
            </button>
            {drawKind && p.looked ? <button onClick={() => act(() => resetPerson(p.id), `${p.name} can set a new PIN. Their pick stays the same`)}>Reset their PIN</button> : null}
            {drawKind && p.looked ? <button onClick={() => newPick(p)}>Someone else opened it: reset with a new pick</button> : null}
            <button
              className="red"
              disabled={busy}
              onClick={async () => {
                if (await ask({ title: `Remove ${p.name}?`, body: drawKind && drawn ? "Whoever drew them takes over their pick." : undefined, ok: "Remove", danger: true })) void act(() => removePerson(p.id), `${p.name} removed`);
              }}
            >
              Remove
            </button>
          </div>
        ) : null}
      </div>
    </li>
  );
}

function AddPeople({ onAdd, disabled }: { onAdd: (people: { name: string; pair?: string }[]) => Promise<boolean>; disabled: boolean }) {
  // one name, or a list pasted from the group chat (one per line): a textarea keeps the lines
  const [text, setText] = useState("");
  const many = parseNames(text).people.length;
  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const { people } = parseNames(text);
    if (!people.length) return;
    // each added couple gets its own key, so it never collides with the original list's
    const stamp = Date.now().toString(36);
    if (await onAdd(people.map((p) => (p.pair ? { ...p, pair: `${p.pair}-${stamp}` } : p)))) setText("");
  };
  return (
    <form onSubmit={submit} className="flex items-center gap-2 rounded-t-[inherit] bg-[var(--paper)] px-4 py-3 md:px-5">
      <i className="ri-user-add-line text-[18px] text-[var(--slate)]" aria-hidden />
      <textarea
        rows={Math.min(6, Math.max(1, text.split("\n").length))}
        className="min-h-10 min-w-0 flex-1 resize-none bg-transparent py-2 text-[15px] leading-[1.4] text-[var(--ink)] outline-none placeholder:text-[rgba(0,7,39,0.4)]"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !text.includes("\n")) {
            e.preventDefault();
            void submit();
          }
        }}
        placeholder="Add a name (a latecomer, or “Ana & Ben”)"
        aria-label="Add someone"
      />
      <PillButton tone="dark" disabled={disabled || !text.trim()}>
        {many > 1 ? `Add ${many}` : "Add"}
      </PillButton>
    </form>
  );
}

function NoInvite({ group, onMade }: { group: Group; onMade: () => Promise<void> }) {
  const { createEvent, errorDetail } = useCreateEvent();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // invites they already made on a Christmas design, not linked to another exchange
  const [mine, setMine] = useState<MyInvite[]>([]);
  useEffect(() => {
    if (previewing()) return void setMine(demoInvites());
    let alive = true;
    void myChristmasInvites().then((all) => alive && setMine(all.filter((m) => !m.groupId)));
    return () => {
      alive = false;
    };
  }, []);
  const choose = async (p: InvitePick) => {
    setBusy(true);
    setErr(null);
    try {
      if ("event" in p) {
        await setEvent(group.id, p.event);
        await onMade();
        return;
      }
      const eventId = await createEvent({ eventType: "other", hostNames: [], name: group.name, eventDate: group.party_date ?? undefined, venueName: group.venue ?? undefined, templateId: p.template });
      if (eventId) {
        await setEvent(group.id, eventId);
        await onMade();
        navigate(`/account/events/${eventId}/site-builder/edit`);
      }
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <p className="bn-muted">
        {group.join_mode === "rsvp" ? "People join this exchange by RSVPing on the party invite. " : "Guests RSVP there for the party. The names stay as you pasted them. "}
        {mine.length ? "Use one you already made, or start a free one." : "Pick one to make it. Free."}
      </p>
      <InvitePicker mine={mine} pick={null} onPick={(p) => void choose(p)} disabled={busy} />
      {err || errorDetail ? <p className="bn-alert">{err ?? errorDetail}</p> : null}
    </>
  );
}

function EditDetails({ group, onSave }: { group: Group; onSave: (patch: Partial<Group>) => Promise<void> }) {
  const [f, setF] = useState({
    name: group.name,
    party_date: group.party_date ?? "",
    venue: group.venue ?? "",
    budget: group.budget?.toString() ?? "",
    weekly_budget: group.weekly_budget?.toString() ?? "",
    note: group.note ?? "",
    draw_on: group.draw_on ?? "",
    themes: group.themes,
    steals_max: group.steals_max,
  });
  const num = (s: string) => (s.trim() ? Number(s.replace(/[^\d]/g, "")) : null);
  return (
    <form
      className="bn-card"
      style={{ marginTop: 16 }}
      onSubmit={(e) => {
        e.preventDefault();
        void onSave({
          name: f.name.trim() || group.name,
          party_date: f.party_date || null,
          venue: f.venue.trim() || null,
          budget: num(f.budget),
          weekly_budget: num(f.weekly_budget),
          note: f.note.trim() || null,
          draw_on: f.draw_on || null,
          themes: f.themes.filter((t) => t.theme.trim()),
          steals_max: f.steals_max,
        });
      }}
    >
      <label className="bn-label">Name</label>
      <input className="bn-input" value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <div className="bn-pair">
        <div>
          <label className="bn-label">Party date</label>
          <DateInput className="bn-input" value={f.party_date} onChange={(v) => setF({ ...f, party_date: v })} />
        </div>
        <div>
          <label className="bn-label">Venue</label>
          <input className="bn-input" value={f.venue} maxLength={120} onChange={(e) => setF({ ...f, venue: e.target.value })} />
        </div>
      </div>
      <div className="bn-pair">
        <div>
          <label className="bn-label">{group.kind === "weekly" ? "Final gift budget" : "Gift budget"}</label>
          <input className="bn-input" inputMode="numeric" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} />
        </div>
        {group.kind === "weekly" ? (
          <div>
            <label className="bn-label">Each week</label>
            <input className="bn-input" inputMode="numeric" value={f.weekly_budget} onChange={(e) => setF({ ...f, weekly_budget: e.target.value })} />
          </div>
        ) : group.kind === "steal" ? (
          <div>
            <label className="bn-label">Steals per gift</label>
            <select className="bn-select" value={f.steals_max} onChange={(e) => setF({ ...f, steals_max: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
      {isDraw(group.kind) && !group.drawn_at ? (
        <>
          <label className="bn-label">Draw date</label>
          <DateInput className="bn-input" value={f.draw_on} onChange={(v) => setF({ ...f, draw_on: v })} />
        </>
      ) : null}
      {group.kind === "weekly" ? (
        <>
          <label className="bn-label">Weekly themes</label>
          {f.themes.map((t, i) => (
            <div key={i} className="bn-theme-row">
              <DateInput className="bn-input" value={t.date} onChange={(v) => setF({ ...f, themes: f.themes.map((x, j) => (j === i ? { ...x, date: v } : x)) })} />
              <input className="bn-input" value={t.theme} maxLength={80} onChange={(e) => setF({ ...f, themes: f.themes.map((x, j) => (j === i ? { ...x, theme: e.target.value } : x)) })} />
              <button type="button" className="bn-x" aria-label="Remove" onClick={() => setF({ ...f, themes: f.themes.filter((_, j) => j !== i) })}>
                ×
              </button>
            </div>
          ))}
          <button type="button" className="bn-link" onClick={() => setF({ ...f, themes: [...f.themes, { date: "", theme: "" }] })}>
            Add a week
          </button>
        </>
      ) : null}
      <label className="bn-label">Note for everyone</label>
      <input className="bn-input" value={f.note} maxLength={400} onChange={(e) => setF({ ...f, note: e.target.value })} />
      <button className="bn-btn primary wide">Save</button>
    </form>
  );
}
