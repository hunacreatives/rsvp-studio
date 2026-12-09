import { Fragment, lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useSignedIn } from "../seating/cloud";
import { useCreateEvent } from "@/pages/account/useCreateEvent";
import InvitePicker, { moveQuestion, type InvitePick } from "./InvitePicker";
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
  setJoinMode,
  splitHousehold,
  splitPerson,
  status as loadStatus,
  updateGroup,
  type Group,
  type JoinMode,
  type Member,
  type MyInvite,
  type Status,
} from "./api";
import { useAsk } from "./Ask";
const AuthModal = lazy(() => import("@/pages/home/components/AuthModal"));
import { demoInvites, previewing } from "./demo";
import { Field, FIELD, FIELD_STYLE, FilterTabs, Input, OutlineCard, Panel, PillButton, ProgressBar, SectionTitle, Select, StatusPill } from "@/pages/account/portal/ui";
import "./bunot.css";
import DateInput from "@/components/fields/DateInput";

// /tools/bunot/:id — the organizer's page for one exchange. Share (the group link, or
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
            <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} initialMode="signin" next={`/tools/bunot/${id}`} />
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
            <Link className="bn-btn primary wide" to="/tools/bunot">
              Back to Bunot
            </Link>
          </div>
        </main>
      </div>
    );

  const drawKind = isDraw(group.kind);
  const people = st.people;
  const opened = people.filter((p) => p.seen).length;
  const wished = people.filter((p) => p.wished).length;
  const flagged = people.filter((p) => p.flagged);
  const waiting = people.filter((p) => drawKind && st.drawn && !p.in_draw);
  const leaving = people.filter((p) => p.left);
  const week = currentTheme(group.themes);
  const inviteUrl = site ? `${window.location.origin}/invite/${site.slug}` : null;
  // RSVP exchanges share the invite until the draw; after it, the paper link (tap your name, enter your PIN)
  const paperTime = group.join_mode === "rsvp" && drawKind && st.drawn;
  const link = group.join_mode === "list" || paperTime ? groupLink(group.code) : inviteUrl;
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
      : paperTime
        ? `Names are drawn. Tap your name and enter your PIN to see who you got:\n${groupLink(group.code)}\nNo PIN yet? Open the link we sent when you RSVP’d.${inviteUrl ? `\nHaven’t RSVP’d yet? You can still join:\n${inviteUrl}` : ""}`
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

  // every fact once, here: what kind, how much, when, where (the Next card never repeats them)
  const money = group.kind === "weekly" && group.weekly_budget ? `${peso(group.weekly_budget)} a week${group.budget ? `, ${peso(group.budget)} final` : ""}` : group.budget ? `${peso(group.budget)} gift` : "";
  const facts = [KIND_LABEL[group.kind], money, group.party_date ? niceDate(group.party_date, true) : "", group.venue?.trim() ?? ""].filter(Boolean);
  const alerts = flagged.length + waiting.length + leaving.length;
  // the invite still needs something before anyone can join: that card is the next step instead
  const blocked = group.join_mode === "rsvp" && (!site || !isChristmasDesign(site.templateId) || !site.live);
  const shareable = !!link && (group.join_mode === "list" || !!site?.live);
  const needed = drawKind && !st.drawn ? Math.max(0, 3 - people.length) : 0;
  // drawn, and nobody has opened a paper: redraw sits in the Next card, not the footer
  const untouched = drawKind && st.drawn && people.length > 0 && opened === 0 && !(group.kind === "weekly" && week >= 0);

  // Laid out like the account dashboard (src/pages/account/portal): the app header, a Lora title,
  // pill actions, and the people as one outlined list.
  return (
    <div className="bn-dash min-h-screen bg-white">
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-white/95 backdrop-blur">
        <div className="container-x flex h-16 items-center gap-3">
          <Link to="/tools/bunot" className="flex min-h-11 shrink-0 items-center gap-2" aria-label="Bunot">
            <img src="/brand/logotype-dark.webp" alt="The RSVP Studio" className="h-8 w-auto md:h-9" />
          </Link>
          <span className="flex-1" />
          <Link to={`/tools/bunot/${group.id}/party`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 text-[14px] font-medium text-white hover:bg-[#1b2148]">
            <i className="ri-tv-2-line text-[16px]" aria-hidden /> Party screen
          </Link>
        </div>
      </header>

      <main className="container-x max-w-[880px] pb-24 pt-8 md:pt-12">
        <Link to="/tools/bunot" className="inline-flex min-h-11 items-center gap-1 text-[14px] text-[var(--slate)] hover:text-[var(--ink)]">
          <i className="ri-arrow-left-s-line text-[18px]" aria-hidden /> Your exchanges
        </Link>
        <h1 className="mt-2 font-display text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.02em] text-[var(--ink)] text-balance md:text-[3.2rem]">{group.name}</h1>
        <p className="mt-2 text-[15px] text-[var(--slate)]">
          {facts.map((f, i) => (
            <Fragment key={f}>
              {i ? " · " : ""}
              <span className="whitespace-nowrap">{f}</span>
            </Fragment>
          ))}
          <button type="button" onClick={() => setEditing((v) => !v)} className="ml-3 whitespace-nowrap text-[var(--ink)] underline underline-offset-4 hover:text-[var(--acc-blue)]">
            {editing ? "Close" : "Edit details"}
          </button>
        </p>
        {editing ? (
          <EditDetails
            group={group}
            ask={ask}
            onCancel={() => setEditing(false)}
            onSave={(patch, mode) =>
              act(async () => {
                if (mode !== group.join_mode) await setJoinMode(group.id, mode);
                await updateGroup(group.id, patch);
              }, "Saved").then((ok) => ok && setEditing(false))
            }
          />
        ) : null}

        {error ? <p className="mt-5 rounded-2xl bg-[#fff3f0] px-4 py-3 text-[14px] text-[#c2412d]">{error}</p> : null}

        {group.join_mode === "rsvp" && !site ? (
          <OutlineCard className="mt-8 p-5 md:p-6">
            <NoInvite group={group} onMade={reload} ask={ask} />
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

        {/* No draw date: nothing draws the names until the organizer taps Draw, and nobody gets the
            draw-day emails (api/_lib/bunot-draw-day.ts). Shown until there's a date or a draw. */}
        {drawKind && !st.drawn && !group.draw_on ? (
          <DrawDateNudge
            partyDate={group.party_date}
            rsvp={group.join_mode === "rsvp"}
            busy={busy}
            onSet={(day) => act(() => updateGroup(group.id, { draw_on: day }), `Names are drawn on ${niceDate(day, true)}`)}
          />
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

        {/* The one thing to do now. It changes with the exchange: get everyone in → draw → this
            week's theme → papers opened. Everything else on the page is the list below. */}
        {!blocked && !alerts ? (
          <NextStep
            busy={busy}
            {...(drawKind && !st.drawn && people.length < 3
              ? {
                  title: "Get everyone in",
                  body: group.join_mode === "list" ? "Send the link. Everyone taps their name and gets a paper." : "Send the invite. Everyone who RSVPs yes gets a paper.",
                  primary: { label: "Copy the group chat message", icon: "ri-chat-3-line", run: () => copy(gcMessage, "Copied. Paste it in the group chat") },
                }
              : drawKind && !st.drawn
                ? {
                    title: "Ready to draw",
                    body: group.draw_on ? `Names are drawn on ${niceDate(group.draw_on, true)}, or draw now. Latecomers can still be added after.` : "Draw when everyone’s in. Latecomers can still be added after.",
                    primary: { label: "Draw names now", icon: "ri-shuffle-line", run: () => act(() => draw(group.id), "Names drawn") },
                    secondary: { label: "Copy the group chat message", icon: "ri-chat-3-line", run: () => copy(gcMessage, "Copied. Paste it in the group chat") },
                  }
                : drawKind && group.kind === "weekly" && week >= 0
                  ? {
                      title: `This week: ${group.themes[week].theme}`,
                      body: `${opened} of ${people.length} opened their paper · ${wished} wrote a wishlist`,
                      bar: people.length ? (opened / people.length) * 100 : 0,
                      primary: { label: "Copy this week’s reminder", icon: "ri-chat-3-line", run: () => copy(themeMessage, "This week’s reminder copied") },
                    }
                  : drawKind && untouched
                    ? {
                        // nobody has seen a name: the list can still change with no one noticing
                        title: "The papers are out",
                        body: "Nobody has opened their paper yet, so fix the list freely: add, remove or rename below. Or redraw for everyone.",
                        primary: { label: "Copy the group chat message", icon: "ri-chat-3-line", run: () => copy(gcMessage, "Copied. Paste it in the group chat") },
                        secondary: { label: "Redraw everyone", icon: "ri-shuffle-line", run: () => act(() => draw(group.id), "Drawn again") },
                      }
                  : drawKind
                    ? {
                        title: opened === people.length ? "Everyone has their name" : "The papers are out",
                        body: `${opened} of ${people.length} opened their paper · ${wished} wrote a wishlist`,
                        bar: people.length ? (opened / people.length) * 100 : 0,
                        primary: opened === people.length ? undefined : { label: "Copy the group chat message", icon: "ri-chat-3-line", run: () => copy(gcMessage, "Copied. Paste it in the group chat") },
                      }
                    : {
                        title: "Get everyone in",
                        body: "Everyone brings one wrapped gift. The party screen runs the rest.",
                        primary: { label: "Copy the group chat message", icon: "ri-chat-3-line", run: () => copy(gcMessage, "Copied. Paste it in the group chat") },
                      })}
            link={shareable ? link! : null}
            linkLabel={paperTime ? "Copy paper link" : "Copy link"}
            onCopyLink={() => copy(link!, paperTime ? "Paper link copied. Everyone taps their name and enters their PIN" : "Link copied")}
          />
        ) : null}

        {/* the papers (people), and the weeks when there are themes */}
        <div className="mt-12">
          <SectionTitle
            action={
              group.kind === "weekly" && group.themes.length ? (
                <FilterTabs<"people" | "weeks">
                  options={[
                    { value: "people", label: "People" },
                    { value: "weeks", label: "Weeks" },
                  ]}
                  value={tab}
                  onChange={setTab}
                />
              ) : undefined
            }
          >
            {tab === "weeks" ? "Weekly themes" : "People"} {tab === "people" ? <span className="font-normal text-[var(--slate)]">· {people.length}</span> : null}
          </SectionTitle>
        </div>
        {tab === "people" ? (
          // not overflow-hidden: a person's ⋯ menu opens below its row and must not be cut off (the last rows)
          <OutlineCard>
            <AddPeople
              disabled={busy}
              byRsvp={group.join_mode === "rsvp"}
              pairs={drawKind}
              drawn={drawKind && st.drawn}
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
                <PersonRow key={p.id} p={p} drawKind={drawKind} drawn={st.drawn} busy={busy} act={act} copy={copy} newPick={newPick} ask={ask} say={say} />
              ))}
              {needed ? (
                <li className="flex items-center gap-3 border-t border-[var(--line)] px-4 py-3 md:px-5">
                  <span className="flex shrink-0 -space-x-1.5">
                    {Array.from({ length: needed }, (_, i) => (
                      <span key={i} className="bn-slip is-empty" aria-hidden>
                        <i />
                      </span>
                    ))}
                  </span>
                  <p className="text-[15px] text-[var(--slate)]">{needed === 3 ? "No one yet. It takes 3 to draw." : `${needed} more to draw`}</p>
                </li>
              ) : null}
            </ul>
          </OutlineCard>
        ) : (
          <OutlineCard className="overflow-hidden">
            {group.themes.map((w, i) => (
              <div key={i} className="flex items-center gap-4 border-b border-[var(--line)] px-5 py-4 last:border-b-0">
                <span className="w-24 shrink-0 text-[14px] text-[var(--slate)]">{w.date ? niceDate(w.date, true) : `Week ${i + 1}`}</span>
                <span className="flex-1 text-[15px] font-medium text-[var(--ink)]">{w.theme}</span>
                {i === week ? <StatusPill tone="lavender">This week</StatusPill> : null}
              </div>
            ))}
          </OutlineCard>
        )}

        {drawKind ? (
          <p className="mt-4 text-[14px] text-[var(--slate)]">
            {group.join_mode === "list" ? "In the draw too? Open the link and tap your name like everyone else. " : ""}
            Who drew who stays hidden from everyone, you included, until the party. Then the party screen reveals it.
          </p>
        ) : null}

        {addingInvite && !site ? (
          <OutlineCard className="mt-14 p-5 md:p-6">
            <NoInvite group={group} onMade={reload} ask={ask} />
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
          {drawKind && st.drawn && !untouched ? (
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
              if (await ask({ title: `Delete “${group.name}”?`, body: "Everyone’s papers and wishlists go with it.", ok: "Delete", danger: true })) void act(() => deleteGroup(group.id).then(() => navigate("/tools/bunot", { replace: true })));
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

/** "No draw date yet": pick the day right here (suggested: a week before the party, or tomorrow). */
function DrawDateNudge({ partyDate, rsvp, busy, onSet }: { partyDate: string | null; rsvp: boolean; busy: boolean; onSet: (day: string) => unknown }) {
  const manila = (offset: number, from?: string) => new Date((from ? Date.parse(`${from}T00:00:00Z`) : Date.now() + 8 * 3_600_000) + offset * 86_400_000).toISOString().slice(0, 10);
  const tomorrow = manila(1);
  const weekBefore = partyDate ? manila(-7, partyDate) : "";
  const [day, setDay] = useState(weekBefore && weekBefore >= tomorrow ? weekBefore : tomorrow);
  return (
    <OutlineCard className="mt-8 p-5 md:p-6">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#f0b429]" aria-hidden />
        <div className="min-w-0 flex-1 basis-[260px]">
          <p className="text-[15px] font-semibold text-[var(--ink)]">No draw date yet</p>
          <p className="mt-1 text-[14px] text-[var(--slate)]">
            Names stay undrawn until you pick a day or tap Draw. On the day, Bunot draws them{rsvp ? " and emails everyone who RSVP’d their paper" : ""}, and we’ll send you a reminder for the group chat.
          </p>
        </div>
      </div>
      <form
        className="mt-4 flex flex-wrap items-center gap-2 pl-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (day) void onSet(day);
        }}
      >
        <DateInput className={`${FIELD} !w-auto min-w-[180px]`} style={FIELD_STYLE} value={day} onChange={setDay} />
        <PillButton tone="dark" type="submit" disabled={busy || !day}>
          Set the draw date
        </PillButton>
      </form>
    </OutlineCard>
  );
}

type Act = { label: string; icon: string; run: () => unknown };
/** The one next step, on the account dashboard's paper panel: a Lora title, one line, the main
    button (and maybe a second), and the link with its own Copy link pill. */
function NextStep({ title, body, bar, primary, secondary, link, linkLabel = "Copy link", onCopyLink, busy }: { title: string; body: string; bar?: number; primary?: Act; secondary?: Act; link: string | null; linkLabel?: string; onCopyLink: () => void; busy: boolean }) {
  return (
    <Panel className="mt-8 p-6 md:p-8">
      <h2 className="font-display text-[1.6rem] font-semibold leading-tight tracking-[-0.01em] text-[var(--ink)] md:text-[1.9rem]">{title}</h2>
      <p className="mt-2 text-[15px] text-[var(--slate)]">{body}</p>
      {bar !== undefined ? (
        <span className="mt-4 block max-w-[420px]">
          <ProgressBar value={bar} />
        </span>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {primary ? (
          <PillButton tone="dark" disabled={busy} onClick={() => void primary.run()}>
            <i className={`${primary.icon} text-[16px]`} aria-hidden /> {primary.label}
          </PillButton>
        ) : null}
        {secondary ? (
          <PillButton disabled={busy} onClick={() => void secondary.run()}>
            <i className={`${secondary.icon} text-[16px]`} aria-hidden /> {secondary.label}
          </PillButton>
        ) : null}
        {link ? (
          <PillButton onClick={onCopyLink} title={link.replace(/^https?:\/\//, "")}>
            <i className="ri-link text-[16px]" aria-hidden /> {linkLabel}
          </PillButton>
        ) : null}
      </div>
    </Panel>
  );
}

/** A person's paper, in the bowl's pastel colours: folded until they open it, then open with their name on it. */
function Slip({ tint, open, flagged }: { tint: string; open: boolean; flagged: boolean }) {
  return (
    <span className={`bn-slip${open ? " is-open" : ""}${flagged ? " is-flagged" : ""}`} style={{ ["--slip" as string]: tint }} aria-hidden>
      <i />
    </span>
  );
}

function PersonRow({ p, drawKind, drawn, busy, act, copy, newPick, ask, say }: { p: Member; drawKind: boolean; drawn: boolean; busy: boolean; act: (fn: () => Promise<unknown>, done?: string) => Promise<boolean>; copy: (t: string, done: string) => Promise<void>; newPick: (p: Member) => void; ask: ReturnType<typeof useAsk>["ask"]; say: (t: string) => void }) {
  // a couple or family typed as one name ("Inah & AJ & JB"): split them into their own papers
  const parts = splitHousehold(p.name).filter(Boolean);
  const split = async () => {
    const inDraw = drawKind && drawn && !p.left;
    if (
      !(await ask({
        title: `Split into ${parts.length} people?`,
        body: `${parts.join(", ")} each get their own paper and never draw each other.${inDraw ? " Each new person is slotted into the draw." : ""}`,
        ok: "Split",
      }))
    )
      return;
    let r: { added: number; changed: number } | null = null;
    const ok = await act(async () => {
      r = await splitPerson(p.id, parts);
    });
    const res = r as { added: number; changed: number } | null;
    if (ok && res) say(res.changed ? `Split into ${parts.length}. ${res.changed === 1 ? "One other person’s name" : `${res.changed} other people’s names`} changed; they’ll see a note on their paper.` : `Split into ${parts.length} people`);
  };
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  // the paper says folded/opened; the words say it plainly (only a flag gets a coloured pill)
  const tag = p.flagged ? <StatusPill tone="coral">Flagged</StatusPill> : drawKind && drawn ? <StatusPill tone={p.seen ? "lime" : "grey"}>{p.seen ? "Opened" : "Not yet"}</StatusPill> : null;
  const sub = [p.pair ? "Kept apart from their partner" : "", p.by_rsvp ? "Joined by RSVP" : "", drawKind && p.wished ? "Has a wishlist" : ""].filter(Boolean).join(" · ");
  // the bowl's paper colours (the Bunot art)
  const tints = ["#f6c9d6", "#c9e3ef", "#f7e3a6", "#cfe8d4", "#ddd2f3", "#f7d2c4"];
  const tint = tints[[...p.name].reduce((n, c) => n + c.charCodeAt(0), 0) % tints.length];
  return (
    <li className="flex items-center gap-3 border-t border-[var(--line)] px-4 py-3 md:px-5">
      <Slip tint={tint} open={drawKind && p.seen} flagged={p.flagged} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium text-[var(--ink)]">{p.name}</p>
        {sub ? <p className="truncate text-[13px] text-[var(--slate)]">{sub}</p> : null}
      </div>
      {drawKind && drawn && !p.seen && p.token ? (
        <button className="shrink-0 text-[13px] font-semibold text-[var(--acc-blue)] underline-offset-2 hover:underline" onClick={() => copy(personalLink(p.token!), `${p.name}’s link copied. Send it only to them`)}>
          Copy link
        </button>
      ) : null}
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
            {parts.length > 1 ? <button onClick={() => void split()}>Split into {parts.length} people</button> : null}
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

function AddPeople({ onAdd, disabled, byRsvp, pairs, drawn }: { onAdd: (people: { name: string; pair?: string }[]) => Promise<boolean>; disabled: boolean; byRsvp: boolean; pairs: boolean; drawn: boolean }) {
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
    <form onSubmit={submit} className="rounded-t-[inherit] border-b border-[var(--line)] bg-[var(--paper)] px-4 py-4 md:px-5">
      <label htmlFor="bn-add-people" className="block text-[15px] font-semibold text-[var(--ink)]">
        {drawn ? "Forgot someone?" : "Add people"}
      </label>
      <p className="mt-0.5 text-[13.5px] leading-[1.45] text-[var(--slate)]">
        {drawn
          ? "Add them here, no need to start over. Only one other person’s pick changes."
          : byRsvp
            ? "Everyone who RSVPs yes shows up here. Add anyone else by name."
            : "Type a name, or paste a list with one name per line."}
        {pairs ? " A couple or family on one line, like “Ana & Ben”, never draw each other." : ""}
      </p>
      <div className="mt-3 flex items-start gap-2">
        <textarea
          id="bn-add-people"
          rows={Math.min(6, Math.max(1, text.split("\n").length))}
          className={`${FIELD} min-w-0 flex-1 resize-none leading-[1.4]`}
          style={FIELD_STYLE}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !text.includes("\n")) {
              e.preventDefault();
              void submit();
            }
          }}
          placeholder="Juan dela Cruz"
        />
        <PillButton tone="dark" disabled={disabled || !text.trim()} className="mt-[3px] shrink-0">
          {many > 1 ? `Add ${many}` : "Add"}
        </PillButton>
      </div>
    </form>
  );
}

function NoInvite({ group, onMade, ask }: { group: Group; onMade: () => Promise<void>; ask: ReturnType<typeof useAsk>["ask"] }) {
  const { createEvent, errorDetail } = useCreateEvent();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // invites they already made on a Christmas design, not linked to another exchange
  const [mine, setMine] = useState<MyInvite[]>([]);
  useEffect(() => {
    if (previewing()) return void setMine(demoInvites());
    let alive = true;
    // every Christmas invite but this exchange's own; one another exchange uses can be moved here
    void myChristmasInvites().then((all) => alive && setMine(all.filter((m) => m.groupId !== group.id)));
    return () => {
      alive = false;
    };
  }, [group.id]);
  const choose = async (p: InvitePick) => {
    setBusy(true);
    setErr(null);
    try {
      if ("event" in p) {
        const used = mine.find((m) => m.eventId === p.event && m.groupId);
        if (used && !(await ask(moveQuestion(used, group.name)))) return;
        await setEvent(group.id, p.event, !!used);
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

function EditDetails({ group, onSave, onCancel, ask }: { group: Group; onSave: (patch: Partial<Group>, mode: JoinMode) => Promise<void>; onCancel: () => void; ask: ReturnType<typeof useAsk>["ask"] }) {
  // how people join, changeable any time (it used to take a whole new exchange)
  const [mode, setMode] = useState<JoinMode>(group.join_mode);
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
  const date = (v: string, on: (v: string) => void) => <DateInput className={FIELD} style={FIELD_STYLE} value={v} onChange={on} />;
  // the account dashboard's form: labelled fields in an outlined card, Save changes + Cancel
  return (
    <OutlineCard className="mt-6 p-5 md:p-7">
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            mode !== group.join_mode &&
            !(await ask(
              mode === "rsvp"
                ? { title: "Switch to RSVPs?", body: "Everyone already in stays in. From now on, guests who RSVP yes on the party invite join too.", ok: "Switch" }
                : { title: "Switch to pasted names?", body: "Everyone already in stays in, the ones who joined by RSVP too. New RSVPs no longer join; you add people by name.", ok: "Switch" },
            ))
          )
            return;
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
          }, mode);
        }}
      >
        <div className="sm:col-span-2">
          <Field label="Name">
            <Input value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Field>
        </div>
        <Field label="Party date">{date(f.party_date, (v) => setF({ ...f, party_date: v }))}</Field>
        <Field label="Venue">
          <Input value={f.venue} maxLength={120} onChange={(e) => setF({ ...f, venue: e.target.value })} />
        </Field>
        <Field label={group.kind === "weekly" ? "Final gift budget" : "Gift budget"}>
          <Input inputMode="numeric" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} />
        </Field>
        {group.kind === "weekly" ? (
          <Field label="Each week">
            <Input inputMode="numeric" value={f.weekly_budget} onChange={(e) => setF({ ...f, weekly_budget: e.target.value })} />
          </Field>
        ) : group.kind === "steal" ? (
          <Field label="Steals per gift">
            <Select value={f.steals_max} onChange={(e) => setF({ ...f, steals_max: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </Select>
          </Field>
        ) : (
          <span className="max-sm:hidden" />
        )}
        {isDraw(group.kind) && !group.drawn_at ? <Field label="Draw date">{date(f.draw_on, (v) => setF({ ...f, draw_on: v }))}</Field> : null}
        {group.kind === "weekly" ? (
          <div className="sm:col-span-2">
            <span className="mb-1.5 block text-[14px] font-medium text-[var(--ink)]">Weekly themes</span>
            {f.themes.map((t, i) => (
              <div key={i} className="mb-2 grid grid-cols-[150px_1fr_auto] items-center gap-2 max-sm:grid-cols-[120px_1fr_auto]">
                {date(t.date, (v) => setF({ ...f, themes: f.themes.map((x, j) => (j === i ? { ...x, date: v } : x)) }))}
                <Input value={t.theme} maxLength={80} onChange={(e) => setF({ ...f, themes: f.themes.map((x, j) => (j === i ? { ...x, theme: e.target.value } : x)) })} />
                <button type="button" className="grid h-10 w-10 place-items-center rounded-full text-[20px] text-[var(--slate)] hover:bg-[var(--paper)]" aria-label="Remove" onClick={() => setF({ ...f, themes: f.themes.filter((_, j) => j !== i) })}>
                  ×
                </button>
              </div>
            ))}
            <PillButton type="button" onClick={() => setF({ ...f, themes: [...f.themes, { date: "", theme: "" }] })}>
              <i className="ri-add-line text-[16px]" aria-hidden /> Add a week
            </PillButton>
          </div>
        ) : null}
        <div className="sm:col-span-2">
          <Field label="How people join">
            <Select value={mode} onChange={(e) => setMode(e.target.value as JoinMode)}>
              <option value="list">I add the names</option>
              <option value="rsvp">They RSVP on the invite</option>
            </Select>
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Note for everyone">
            <Input value={f.note} maxLength={400} onChange={(e) => setF({ ...f, note: e.target.value })} />
          </Field>
        </div>
        <div className="flex gap-2 sm:col-span-2">
          <PillButton tone="dark" type="submit">
            Save changes
          </PillButton>
          <PillButton type="button" onClick={onCancel}>
            Cancel
          </PillButton>
        </div>
      </form>
    </OutlineCard>
  );
}
