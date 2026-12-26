import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { usePortal } from "@/pages/account/portal/PortalContext";
import { ProjectStatusPill } from "@/pages/account/portal/components/blocks";
import { formatDate } from "@/pages/account/portal/format";
import { FilterTabs, PillButton, StatusPill } from "@/pages/account/portal/ui";
import ProjectEditor, { NewProjectForm } from "../ProjectEditor";
import { projectFromLead } from "../leads";
import * as studio from "../studioApi";
import { linkHost, wishParts } from "@/pages/tools/bunot/api";
import { StudioHeader, useStudio } from "../StudioLayout";
import { DEMO_BUNOT, DEMO_MESA, DEMO_QUIZ, DEMO_TOOLS, DEMO_WAITING } from "../toolsDemo";
import PamaskoUsage from "./PamaskoUsage";
import QuizUsage from "./QuizUsage";

type Filter = "all" | "in_progress" | "completed" | "unlinked" | "diy" | "bunot" | "mesa" | "pamasko" | "quiz" | "deleted";

export default function ProjectsPage() {
  const { projects, demo, refresh } = usePortal();
  const { owners, members } = useStudio();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const selected = params.get("project");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  // Studio projects vs websites customers built themselves (Build Your Website).
  const isDiy = (p: (typeof projects)[number]) => p.managed_by_studio === false;
  const studioProjects = projects.filter((p) => !isDiy(p));
  const diyCount = projects.length - studioProjects.length;
  const [diy, setDiy] = useState<Record<string, studio.DiySite>>({});
  useEffect(() => {
    if (filter !== "diy" || demo) return;
    studio.loadDiySites(projects.filter(isDiy).map((p) => p.id)).then(setDiy);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, projects, demo]);

  // The free tools (Bunot, Mesa): loaded up front so the tabs can show their counts.
  const [tools, setTools] = useState<studio.ToolUsage | null | undefined>(undefined);
  useEffect(() => {
    if (demo) setTools(DEMO_TOOLS);
    else studio.loadToolUsage().then(setTools);
  }, [demo]);
  const toolTab = filter === "bunot" || filter === "mesa";
  // Pamasko (the Christmas tree): its own counts, loaded up front for the tab's number
  const [pamasko, setPamasko] = useState<studio.PamaskoUsage | null | undefined>(undefined);
  useEffect(() => {
    if (demo) setPamasko({ totals: { trees: 0, makers: 0, gifts: 0, givers: 0, trees_with_gifts: 0, saved: 0, notify_on: 0, emailed: 0, opened_trees: 0, gifts_opened: 0 }, days: [], trees: [] });
    else studio.loadPamaskoUsage().then(setPamasko);
  }, [demo]);
  // The 2027 quiz: fresh numbers every time the tab is opened
  const [quiz, setQuiz] = useState<studio.QuizUsage | null | undefined>(undefined);
  useEffect(() => {
    if (demo) setQuiz(DEMO_QUIZ);
    else if (quiz === undefined || filter === "quiz") studio.loadQuizUsage().then(setQuiz);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, filter === "quiz"]);

  // Deleted in the last 30 days — restorable until the daily job removes them.
  const [deleted, setDeleted] = useState<studio.DeletedProject[]>([]);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  useEffect(() => {
    if (filter === "deleted" && !demo) studio.loadDeletedProjects().then(setDeleted);
  }, [filter, demo]);
  const restore = async (id: string) => {
    setRestoring(id);
    setRestoreError(null);
    try {
      await studio.restoreProject(id);
      setDeleted((d) => d.filter((p) => p.id !== id));
      await refresh();
    } catch (e) {
      setRestoreError(e instanceof Error ? e.message : "Couldn’t restore it.");
    } finally {
      setRestoring(null);
    }
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter === "diy" ? !isDiy(p) : isDiy(p)) return false;
      if (filter === "unlinked" ? !!p.owner_id : filter !== "all" && filter !== "diy" && p.project_status !== filter) return false;
      const owner = owners[p.id];
      return !q || `${p.name} ${owner?.email ?? ""} ${owner?.full_name ?? ""}`.toLowerCase().includes(q);
    });
  }, [projects, query, owners, filter]);

  const select = (id: string) => {
    const next = new URLSearchParams(params);
    next.set("project", id);
    setParams(next);
    // Below xl the editor replaces the list, so bring it into view.
    if (window.matchMedia("(max-width: 1279px)").matches) window.scrollTo({ top: 0 });
  };
  const project = projects.find((p) => p.id === selected) ?? null;
  // Phones/tablets show the list or the editor, never both.
  const editing = selected === "new" || !!project;
  const backToList = () => {
    const next = new URLSearchParams(params);
    next.delete("project");
    next.delete("lead");
    setParams(next);
  };
  // "Turn into project" from Studio → Leads: pre-fill from what they told us.
  const leadId = params.get("lead");
  const [lead, setLead] = useState<studio.Lead | null>(null);
  useEffect(() => {
    if (!leadId) return setLead(null);
    studio.loadLeads().then((all) => setLead(all?.find((l) => l.id === leadId) ?? null));
  }, [leadId]);

  return (
    <>
      <StudioHeader
        title="Projects"
        tabs="projects"
        hideOnPhone={editing}
        sub={
          filter === "diy"
            ? "Websites customers built themselves with Build Your Website."
            : filter === "bunot"
              ? "Monito monita exchanges made with Bunot."
              : filter === "mesa"
                ? "Seating plans saved to an account with Mesa."
                : filter === "pamasko"
                  ? "Christmas trees made with Pamasko, and the gifts friends left under them."
                  : filter === "quiz"
                    ? "How many people played the quiz at thersvpstudio.com/2027."
                    : "Every client project — set progress, tasks, invoices, and access."
        }
        action={
          <PillButton tone="dark" className="!px-5 !py-2.5" onClick={() => select("new")} disabled={demo}>
            <i className="ri-add-line" /> New project
          </PillButton>
        }
      />
      <div className={`mb-5 ${editing && filter !== "deleted" && filter !== "pamasko" && filter !== "quiz" && !toolTab ? "hidden xl:block" : ""}`}>
        <FilterTabs<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: `All (${studioProjects.length})` },
            { value: "in_progress", label: "In progress" },
            { value: "completed", label: "Completed" },
            { value: "unlinked", label: "No client yet" },
            { value: "diy", label: `DIY websites (${diyCount})` },
            { value: "bunot", label: tools ? `Bunot (${tools.bunot.length})` : "Bunot" },
            { value: "mesa", label: tools ? `Mesa (${tools.mesa.length})` : "Mesa" },
            { value: "pamasko", label: pamasko ? `Pamasko (${pamasko.totals.trees})` : "Pamasko" },
            { value: "quiz", label: quiz ? `2027 quiz (${quiz.totals.finish ?? 0})` : "2027 quiz" },
            { value: "deleted", label: "Deleted" },
          ]}
        />
      </div>

      {filter === "pamasko" ? (
        <PamaskoUsage data={pamasko} />
      ) : filter === "quiz" ? (
        <QuizUsage data={quiz} waiting={demo ? DEMO_WAITING : undefined} />
      ) : toolTab ? (
        <ToolList which={filter as "bunot" | "mesa"} tools={tools} demo={demo} />
      ) : filter === "deleted" ? (
        <section className="rounded-[22px] border border-[var(--line)] bg-white">
          {deleted.length ? (
            <ul className="divide-y divide-[var(--line)]">
              {deleted.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-[var(--ink)]">{p.name}</span>
                    <span className="block text-[13px] text-[var(--slate)]">
                      {p.managed_by_studio ? "Studio project" : "DIY website"} · deleted {formatDate(p.deleted_at)} · removed for good {formatDate(new Date(Date.parse(p.deleted_at) + 30 * 86_400_000).toISOString())}
                    </span>
                  </span>
                  <PillButton onClick={() => restore(p.id)} disabled={restoring === p.id || demo}>
                    {restoring === p.id ? "Restoring…" : "Restore"}
                  </PillButton>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-[14px] text-[var(--slate)]">Nothing deleted in the last 30 days.</p>
          )}
          {restoreError ? <p className="px-5 pb-4 text-[13px] text-[#c2412d]">{restoreError}</p> : null}
        </section>
      ) : (
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className={`min-w-0 space-y-3 ${editing ? "hidden xl:block" : ""}`}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects or clients"
            className="w-full rounded-full border border-[var(--line)] bg-white px-4 py-2.5 text-[16px] outline-none focus:border-[var(--ink)] md:text-[14px]"
          />
          <ul className="space-y-1.5 xl:max-h-[72vh] xl:overflow-y-auto xl:pr-1" data-lenis-prevent>
            {visible.map((p) => {
              const owner = owners[p.id];
              return (
                <li key={p.id}>
                  <button
                    onClick={() => select(p.id)}
                    className={`w-full rounded-2xl border px-4 py-3 text-left transition-colors ${selected === p.id ? "border-[var(--ink)] bg-white" : "border-transparent bg-white/70 hover:bg-white"}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-[var(--ink)]">{p.name}</span>
                      {/* Progress is the Studio's own job tracker; DIY sites don't use it. */}
                      {!isDiy(p) ? <span className="text-[12px] text-[var(--slate)]">{p.progress}%</span> : null}
                    </span>
                    <span className="block truncate text-[13px] text-[var(--slate)]">
                      {owner ? owner.email || owner.full_name : p.owner_id ? "Client" : "No client linked yet"}
                    </span>
                    {filter === "diy" && diy[p.id] ? (
                      <span className="mt-1 block text-[12px] text-[var(--slate)]">
                        {/* Live / Draft is the pill below; this line is just the details. */}
                        {diy[p.id].published_at ? (
                          <>
                            <a href={`/invite/${diy[p.id].slug}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-[var(--acc-blue)] hover:underline">View site</a>
                            {" · "}
                          </>
                        ) : null}
                        {`${diy[p.id].rsvps} RSVP${diy[p.id].rsvps === 1 ? "" : "s"}`}
                        {diy[p.id].paid ? ` · paid ₱${diy[p.id].paid.toLocaleString("en-PH")}` : ""}
                        {diy[p.id].template ? ` · ${diy[p.id].template}` : ""}
                      </span>
                    ) : null}
                    <span className="mt-1.5 flex items-center justify-between">
                      <ProjectStatusPill project={p} />
                      <span className="text-[12px] text-[var(--slate)]">{formatDate(p.updated_at)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
            {!visible.length ? <li className="px-2 py-6 text-[14px] text-[var(--slate)]">No projects match.</li> : null}
          </ul>
        </aside>

        <section className="min-w-0">
          {editing ? (
            <button onClick={backToList} className="-ml-2 mb-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-[14px] font-medium text-[var(--ink)] xl:hidden">
              <i className="ri-arrow-left-line text-[18px]" /> All projects
            </button>
          ) : null}
          {editing && project ? <h1 className="mb-4 break-words font-display text-[1.7rem] font-semibold leading-tight text-[var(--ink)] md:hidden">{project.name}</h1> : null}
          {selected === "new" ? (
            leadId && !lead ? (
              <p className="text-[14px] text-[var(--slate)]">Loading the lead…</p>
            ) : (
              <NewProjectForm
                key={lead?.id ?? "blank"}
                onCreated={(id) => {
                  const next = new URLSearchParams(params);
                  next.delete("lead");
                  next.set("project", id);
                  setParams(next);
                }}
                prefill={lead ? projectFromLead(lead) : undefined}
                leadId={lead?.id}
              />
            )
          ) : project ? (
            <ProjectEditor
              key={project.id}
              project={project}
              owner={owners[project.id]}
              members={members[project.id] ?? []}
              onOpenInbox={() => navigate(`/studio/inbox?project=${project.id}`)}
              onDeleted={() => {
                const next = new URLSearchParams(params);
                next.delete("project");
                setParams(next);
              }}
            />
          ) : (
            <div className="hidden min-h-[320px] place-items-center rounded-[22px] border border-dashed xl:grid border-[var(--line)] bg-white/60 text-[var(--slate)]">
              Select a project to manage it.
            </div>
          )}
        </section>
      </div>
      )}
    </>
  );
}

const KIND_LABEL: Record<studio.BunotUse["kind"], string> = { weekly: "Weekly gifts", once: "One gift", numbers: "Number draw", steal: "White elephant" };
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-PH")} ${n === 1 ? one : many}`;

/** Bunot exchanges or Mesa plans, newest first, with who made them. Read-only: they belong to their owners. */
function ToolList({ which, tools, demo }: { which: "bunot" | "mesa"; tools: studio.ToolUsage | null | undefined; demo: boolean }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const rows = useMemo<(studio.BunotUse | studio.MesaUse)[]>(() => (tools ? (which === "bunot" ? tools.bunot : tools.mesa) : []), [tools, which]);
  const creators = new Set(rows.map((r) => r.owner_id)).size;
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => `${"name" in r ? r.name : r.title} ${r.email ?? ""} ${r.owner_name ?? ""}`.toLowerCase().includes(q));
  }, [rows, query]);

  if (tools === undefined) return <p className="text-[14px] text-[var(--slate)]">Loading…</p>;
  if (tools === null) return <p className="text-[14px] text-[var(--slate)]">Couldn’t load this. Run supabase/studio-tool-usage.sql on the live database first.</p>;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-[var(--slate)]">
          <span className="font-semibold text-[var(--ink)]">{plural(creators, "person", "people")}</span> made{" "}
          {which === "bunot" ? plural(rows.length, "exchange") : plural(rows.length, "seating plan")}
          {which === "bunot" ? ` · ${plural(tools.bunot.reduce((n, g) => n + g.people, 0), "person", "people")} in them` : ""}
        </p>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or email"
          className="w-full rounded-full border border-[var(--line)] bg-white px-4 py-2.5 text-[16px] outline-none focus:border-[var(--ink)] sm:w-[280px] md:text-[14px]"
        />
      </div>
      <div className="rounded-[22px] border border-[var(--line)] bg-white">
        {visible.length ? (
          <ul className="divide-y divide-[var(--line)]">
            {visible.map((r) => {
              const owner = r.email || r.owner_name || "Deleted account";
              if (which === "bunot") {
                const g = r as studio.BunotUse;
                const monito = g.kind === "weekly" || g.kind === "once";
                return (
                  <li key={g.id}>
                  <div role="button" tabIndex={0} aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? null : g.id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(open === g.id ? null : g.id))} className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-[#faf8f4]">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-[var(--ink)]">{g.name}</span>
                      <span className="block truncate text-[13px] text-[var(--slate)]">{owner}</span>
                      <span className="mt-0.5 block text-[12px] text-[var(--slate)]">
                        {KIND_LABEL[g.kind]} · {plural(g.people, "person", "people")}
                        {monito && g.drawn ? ` · ${g.opened} opened their paper` : ""}
                        {g.join_mode === "rsvp" ? " · joins by RSVP" : ""}
                        {g.party_date ? ` · party ${formatDate(g.party_date)}` : ""}
                        {monito && !g.drawn && g.draw_on ? ` · draws ${formatDate(g.draw_on)}` : ""}
                        {g.invite_slug ? (
                          <>
                            {" · "}
                            <a href={`/invite/${g.invite_slug}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-[var(--acc-blue)] hover:underline">View invite</a>
                          </>
                        ) : null}
                      </span>
                    </span>
                    <span className="flex flex-col items-end gap-1.5">
                      {monito ? <StatusPill tone={g.drawn ? "lime" : "grey"}>{g.drawn ? "Drawn" : "Not drawn"}</StatusPill> : null}
                      <span className="text-[12px] text-[var(--slate)]">Made {formatDate(g.created_at)}</span>
                    </span>
                  </div>
                  {open === g.id ? <BunotDetail id={g.id} kind={g.kind} demo={demo} /> : null}
                  </li>
                );
              }
              const m = r as studio.MesaUse;
              return (
                <li key={m.id}>
                <div role="button" tabIndex={0} aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(open === m.id ? null : m.id))} className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-[#faf8f4]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-[var(--ink)]">{m.title}</span>
                    <span className="block truncate text-[13px] text-[var(--slate)]">{owner}</span>
                    <span className="mt-0.5 block text-[12px] text-[var(--slate)]">
                      {m.kind ? `${m.kind[0].toUpperCase()}${m.kind.slice(1)} · ` : ""}
                      {plural(m.guests, "guest")} · {plural(m.tables, "table")}
                      {m.guests ? ` · ${m.seated} seated` : ""}
                      {m.site_slug ? (
                        <>
                          {" · "}
                          <a href={`/invite/${m.site_slug}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-[var(--acc-blue)] hover:underline">Linked to an invite</a>
                        </>
                      ) : null}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1.5">
                    {m.shared ? <StatusPill tone="lavender">Shared</StatusPill> : null}
                    <span className="text-[12px] text-[var(--slate)]">Made {formatDate(m.created_at)}</span>
                  </span>
                </div>
                {open === m.id ? <MesaDetail id={m.id} demo={demo} /> : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-5 py-8 text-[14px] text-[var(--slate)]">{rows.length ? "Nothing matches." : which === "bunot" ? "No exchanges yet." : "No saved seating plans yet."}</p>
        )}
      </div>
    </section>
  );
}

const peso = (n: number | null) => (n == null ? null : `₱${n.toLocaleString("en-PH")}`);

/** The facts in a row of small label/value pairs. */
function Facts({ items }: { items: [string, ReactNode][] }) {
  const shown = items.filter(([, v]) => v !== null && v !== undefined && v !== "");
  if (!shown.length) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
      {shown.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--slate)]">{k}</dt>
          <dd className="mt-0.5 break-words text-[14px] text-[var(--ink)]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One exchange: its settings, everyone in it and their wishlists. Who drew whom sits behind a button,
 *  so opening an exchange you're in yourself doesn't spoil it (studio-bunot-pairs.sql). */
function BunotDetail({ id, kind, demo }: { id: string; kind: studio.BunotUse["kind"]; demo: boolean }) {
  const [d, setD] = useState<studio.BunotDetail | null | undefined>(undefined);
  const [pairs, setPairs] = useState(false);
  useEffect(() => {
    if (demo) setD(DEMO_BUNOT);
    else studio.loadBunotDetail(id).then(setD);
  }, [id, demo]);
  if (d === undefined) return <p className="border-t border-[var(--line)] bg-[#faf8f4] px-5 py-4 text-[13px] text-[var(--slate)]">Loading…</p>;
  if (!d) return <p className="border-t border-[var(--line)] bg-[#faf8f4] px-5 py-4 text-[13px] text-[var(--slate)]">Couldn’t load this exchange.</p>;
  const monito = kind === "weekly" || kind === "once";
  const inIt = d.people.filter((p) => !p.left);
  const themes = d.themes.filter((t) => t.theme);
  // older SQL (before studio-bunot-pairs.sql) sends no picks: no button then
  const hasPairs = monito && !!d.drawn_at && d.people.some((p) => p.drew !== undefined);
  const showPairs = hasPairs && pairs;
  return (
    <div className="space-y-5 border-t border-[var(--line)] bg-[#faf8f4] px-5 py-5">
      <Facts
        items={[
          ["Group link", d.open_link ? <a href={`/bunot/${d.code}`} target="_blank" rel="noreferrer" className="text-[var(--acc-blue)] hover:underline">/bunot/{d.code}</a> : "Turned off"],
          ["Budget", peso(d.budget)],
          ["Weekly budget", kind === "weekly" ? peso(d.weekly_budget) : null],
          ["Venue", d.venue],
          ["Drawn", d.drawn_at ? formatDate(d.drawn_at) : monito ? "Not yet" : null],
          ["Revealed", d.revealed_at ? formatDate(d.revealed_at) : null],
          ["Papers opened", monito && d.drawn_at ? `${inIt.filter((p) => p.opened_at).length} of ${inIt.length}` : null],
          ["Wishlists", monito ? `${inIt.filter((p) => p.wishlist).length} of ${inIt.length}` : null],
        ]}
      />
      {d.note ? <p className="max-w-[70ch] whitespace-pre-wrap text-[14px] text-[var(--ink)]">{d.note}</p> : null}
      {themes.length ? (
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--slate)]">Weekly themes</p>
          <ul className="space-y-1 text-[14px] text-[var(--ink)]">
            {themes.map((t, i) => (
              <li key={i}>
                {t.date ? <span className="text-[var(--slate)]">{formatDate(t.date)} · </span> : null}
                {t.theme}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--slate)]">People ({inIt.length})</p>
          {hasPairs ? (
            <button type="button" onClick={() => setPairs(!pairs)} className="text-[13px] font-medium text-[var(--acc-blue)] hover:underline">
              {pairs ? "Hide who drew whom" : "Show who drew whom"}
            </button>
          ) : null}
        </div>
        {d.people.length ? (
          <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="text-[11px] uppercase tracking-[0.06em] text-[var(--slate)]">
                <tr className="border-b border-[var(--line)]">
                  <th className="px-4 py-2.5 font-semibold">Name</th>
                  <th className="px-4 py-2.5 font-semibold">Joined</th>
                  {showPairs ? <th className="px-4 py-2.5 font-semibold">Drew</th> : null}
                  {monito ? <th className="px-4 py-2.5 font-semibold">Paper</th> : null}
                  {monito ? <th className="px-4 py-2.5 font-semibold">Wishlist</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {d.people.map((p, i) => (
                  <tr key={i} className={p.left ? "text-[var(--slate)]" : "text-[var(--ink)]"}>
                    <td className="px-4 py-2.5">
                      <span className="font-medium">{p.name}</span>
                      {p.pair ? <span className="text-[var(--slate)]"> · couple</span> : null}
                      {p.email ? <span className="block text-[12px] text-[var(--slate)]">{p.email}</span> : null}
                    </td>
                    <td className="px-4 py-2.5">{p.left ? "Left (can’t make it)" : `${p.by_rsvp ? "By RSVP" : "Added by the organizer"} · ${formatDate(p.joined_at)}`}</td>
                    {showPairs ? <td className="px-4 py-2.5 font-medium">{p.drew ?? "—"}</td> : null}
                    {monito ? (
                      <td className="px-4 py-2.5">
                        {p.flagged ? <StatusPill tone="coral">Flagged</StatusPill> : p.opened_at ? `Opened ${formatDate(p.opened_at)}` : d.drawn_at ? "Not yet" : "—"}
                      </td>
                    ) : null}
                    {monito ? (
                      <td className="px-4 py-2.5">
                        {p.wishes?.length ? (
                          <ul className="space-y-0.5">
                            {p.wishes.map((w, j) => {
                              const { text, link, photo } = wishParts(w);
                              return (
                                <li key={j} className="flex items-center gap-2">
                                  {photo ? (
                                    <a href={photo} target="_blank" rel="noopener noreferrer">
                                      <img src={photo} alt="" className="h-7 w-7 rounded object-cover" />
                                    </a>
                                  ) : null}
                                  <span>{text}</span>
                                  {link ? (
                                    <a href={link} target="_blank" rel="noopener noreferrer nofollow" className="text-[var(--acc-blue,#2f61d5)] underline underline-offset-2">
                                      {linkHost(link)}
                                    </a>
                                  ) : null}
                                </li>
                              );
                            })}
                          </ul>
                        ) : p.wishlist ? "Written" : "—"}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[13px] text-[var(--slate)]">Nobody in it yet.</p>
        )}
        {hasPairs ? <p className="mt-2 text-[12px] text-[var(--slate)]">Staff only. The organizer and the guests never see who drew whom before the party.</p> : null}
      </div>
    </div>
  );
}

/** One seating plan: every table with who sits there, then whoever isn't seated. */
function MesaDetail({ id, demo }: { id: string; demo: boolean }) {
  const [d, setD] = useState<studio.MesaDetail | null | undefined>(undefined);
  useEffect(() => {
    if (demo) setD(DEMO_MESA);
    else studio.loadMesaDetail(id).then(setD);
  }, [id, demo]);
  if (d === undefined) return <p className="border-t border-[var(--line)] bg-[#faf8f4] px-5 py-4 text-[13px] text-[var(--slate)]">Loading…</p>;
  if (!d) return <p className="border-t border-[var(--line)] bg-[#faf8f4] px-5 py-4 text-[13px] text-[var(--slate)]">Couldn’t load this plan.</p>;
  const group = new Map(d.groups.map((g) => [g.id, g.name]));
  const at = new Map<string, studio.MesaDetail["guests"]>();
  for (const g of d.guests) if (g.tableId) at.set(g.tableId, [...(at.get(g.tableId) ?? []), g]);
  const unseated = d.guests.filter((g) => !g.tableId);
  const meals = new Map<string, number>();
  for (const g of d.guests) if (g.meal?.trim()) meals.set(g.meal.trim(), (meals.get(g.meal.trim()) ?? 0) + 1);
  const replies = { yes: d.guests.filter((g) => g.reply === "yes").length, no: d.guests.filter((g) => g.reply === "no").length };
  const guestLine = (g: studio.MesaDetail["guests"][number]) => (
    <li key={g.id}>
      {g.name}
      {g.groupId && group.get(g.groupId) ? <span className="text-[var(--slate)]"> · {group.get(g.groupId)}</span> : null}
      {g.tags?.length ? <span className="text-[var(--slate)]"> · {g.tags.join(", ")}</span> : null}
      {g.meal ? <span className="text-[var(--slate)]"> · {g.meal}</span> : null}
      {g.reply === "no" ? <span className="text-[#b23b22]"> · can’t make it</span> : null}
    </li>
  );
  return (
    <div className="space-y-5 border-t border-[var(--line)] bg-[#faf8f4] px-5 py-5">
      <Facts
        items={[
          ["Guests", d.guests.length.toLocaleString("en-PH")],
          ["Seated", `${d.guests.length - unseated.length} of ${d.guests.length}`],
          ["Tables", `${d.tables.length} · ${d.tables.reduce((n, t) => n + t.seats, 0)} seats`],
          ["Replies", replies.yes || replies.no ? `${replies.yes} coming · ${replies.no} can’t` : null],
          ["Meals", meals.size ? [...meals].map(([k, n]) => `${n} ${k}`).join(" · ") : null],
          ["Share link", d.share_token ? <a href={`/tools/seating-chart-maker/view/${d.share_token}`} target="_blank" rel="noreferrer" className="text-[var(--acc-blue)] hover:underline">View the plan</a> : null],
        ]}
      />
      {d.tables.length ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {d.tables.map((t) => {
            const list = (at.get(t.id) ?? []).sort((a, b) => (a.seat ?? 0) - (b.seat ?? 0));
            return (
              <div key={t.id} className="rounded-2xl border border-[var(--line)] bg-white px-4 py-3">
                <p className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-[var(--ink)]">{t.label || "Table"}</span>
                  <span className="text-[12px] text-[var(--slate)]">{list.length}/{t.seats}</span>
                </p>
                {list.length ? <ul className="mt-1.5 space-y-0.5 text-[13px] text-[var(--ink)]">{list.map(guestLine)}</ul> : <p className="mt-1.5 text-[13px] text-[var(--slate)]">Empty</p>}
              </div>
            );
          })}
        </div>
      ) : null}
      {unseated.length ? (
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--slate)]">Not seated ({unseated.length})</p>
          <ul className="columns-1 gap-6 space-y-0.5 text-[13px] text-[var(--ink)] sm:columns-2 lg:columns-3">{unseated.map(guestLine)}</ul>
        </div>
      ) : null}
      {!d.guests.length && !d.tables.length ? <p className="text-[13px] text-[var(--slate)]">An empty plan: no tables or guests yet.</p> : null}
    </div>
  );
}
