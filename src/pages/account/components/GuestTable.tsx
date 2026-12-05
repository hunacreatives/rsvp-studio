import { useMemo, useState, type MutableRefObject } from "react";

export type Guest = {
  id: string;
  name: string | null;
  email: string | null;
  /** Shared `rsvps` table only: guests can answer with a mobile number instead. */
  phone?: string | null;
  message: string | null;
  created_at: string | null;
  bringing?: string | null;
  guest_count?: number | null;
  /** The guest asked for their message to show on the site's message wall (Under Glass). */
  message_public?: boolean | null;
  /** The host hid it from the wall. */
  message_hidden?: boolean | null;
  /** Of guest_count, how many are kids (designs that ask, e.g. Calado). */
  kid_count?: number | null;
  attending?: boolean | null;
  dietary?: string | null;
  answers?: Record<string, string> | null;
  invitee_id?: string | null;
};

/** The guest list as spreadsheet rows (the CSV and the Excel file share it). `first`: answer columns to put right after the name. */
export function guestSheet(rows: Guest[], hasDetails = rows.some((g) => g.attending !== undefined && g.attending !== null), first: string[] = []) {
  const asked = [...new Set(rows.flatMap((g) => Object.keys(g.answers ?? {})))];
  const lead = first.filter((q) => asked.includes(q));
  const questions = asked.filter((q) => !lead.includes(q));
  const kids = rows.some((g) => g.kid_count != null);
  const header = ["Name", ...lead, "Email", "Mobile", ...(hasDetails ? ["Coming", "Party size", ...(kids ? ["Kids"] : []), "Dietary"] : []), ...questions, "Bringing", "Message", "Submitted"];
  const lines = rows.map((g) => [
    g.name ?? "",
    ...lead.map((q) => g.answers?.[q] ?? ""),
    g.email ?? "",
    g.phone ?? "",
    ...(hasDetails
      ? [g.attending === true ? "Yes" : g.attending === false ? "No" : "", g.attending ? String(g.guest_count ?? 1) : "", ...(kids ? [g.attending ? String(g.kid_count ?? 0) : ""] : []), g.dietary ?? ""]
      : []),
    ...questions.map((q) => g.answers?.[q] ?? ""),
    g.bringing ?? "",
    g.message ?? "",
    g.created_at ? new Date(g.created_at).toLocaleDateString("en-PH") : "",
  ]);
  return { header, lines };
}

/** Save a guest list as a CSV (opens in Excel/Sheets). Also used before deleting a project. */
export function downloadGuestCsv(rows: Guest[], hasDetails = rows.some((g) => g.attending !== undefined && g.attending !== null), fileName = "rsvps.csv") {
  const { header, lines } = guestSheet(rows, hasDetails);
  // Every cell quoted with its quotes doubled; a leading = + - @ is neutralised so a
  // name can't run as a spreadsheet formula.
  const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const csv = [header, ...lines].map((r) => r.map(cell).join(",")).join("\n");
  // The BOM tells Excel it's UTF-8, so names like "Ñ" come through intact.
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

/** An Excel workbook for sites that group replies (content.guestGroupBy, e.g. JCI's "LO Chapter"):
 *  a Summary sheet (replies per group), every reply sorted by group, then one sheet per group. */
export function downloadGuestXlsx(rows: Guest[], groupBy: string[], fileName: string) {
  const key = groupBy[0];
  const hasDetails = rows.some((g) => g.attending !== undefined && g.attending !== null);
  const val = (g: Guest) => g.answers?.[key]?.trim() || "Not given";
  const byName = (a: Guest, b: Guest) => (a.name ?? "").localeCompare(b.name ?? "");
  const groups = new Map<string, Guest[]>();
  for (const g of [...rows].sort(byName)) groups.set(val(g), [...(groups.get(val(g)) ?? []), g]);
  const order = [...groups.keys()].sort((a, b) => (a === "Not given" ? 1 : b === "Not given" ? -1 : a.localeCompare(b)));
  const people = (gs: Guest[]) => gs.reduce((n, g) => n + (g.attending === false ? 0 : g.guest_count ?? 1), 0);
  const showPeople = rows.some((g) => (g.guest_count ?? 1) > 1);
  const all = guestSheet(order.flatMap((k) => groups.get(k)!), hasDetails, groupBy);
  void import("@/lib/xlsx").then(({ downloadXlsx }) =>
    downloadXlsx(fileName, [
      {
        name: "Summary",
        header: [key, "Replies", ...(showPeople ? ["People"] : [])],
        rows: [...order.map((k) => [k, groups.get(k)!.length, ...(showPeople ? [people(groups.get(k)!)] : [])]), ["Total", rows.length, ...(showPeople ? [people(rows)] : [])]],
      },
      { name: "All replies", header: all.header, rows: all.lines },
      ...order.map((k) => {
        const sh = guestSheet(groups.get(k)!, hasDetails, groupBy.slice(1));
        // the group's own column is the sheet's name, so it's left out of its rows
        const drop = sh.header.indexOf(key);
        return { name: k, header: sh.header.filter((_, i) => i !== drop), rows: sh.lines.map((r) => r.filter((_, i) => i !== drop)) };
      }),
    ]),
  );
}

/** `manage`: DIY projects — add a reply by hand, edit or remove one (supabase/host-rsvps.sql). */
export type GuestManage = { onAdd: () => void; onEdit: (g: Guest) => void; onDelete: (g: Guest) => void };

/** A message the guest shared to the wall: whether it shows, and the host's switch. */
function WallSwitch({ g, onToggle }: { g: Guest; onToggle?: (g: Guest) => void }) {
  if (!g.message_public || !g.message) return null;
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[12.5px] not-italic" style={{ color: "var(--slate)" }}>
      {g.message_hidden ? "Hidden from your website" : "On your website’s message wall"}
      {onToggle ? (
        <button type="button" onClick={() => onToggle(g)} className="min-h-[36px] font-medium text-[var(--acc-blue)] hover:underline">
          {g.message_hidden ? "Show it" : "Hide it"}
        </button>
      ) : null}
    </span>
  );
}

/** `exportRef`: the Guests toolbar's ⋯ → Export CSV calls this, so the file is what's on screen (search and filter applied).
 *  `groupBy`: answer labels the hosts sort replies by (content.guestGroupBy, e.g. JCI's "LO Chapter"): the
 *  first gets a count per group to tap through, the rest a dropdown each; `excelRef` then saves a workbook with a sheet per group. */
export default function GuestTable({
  guests,
  manage,
  onToggleWall,
  exportRef,
  groupBy = [],
  excelRef,
  fileBase = "rsvps",
}: {
  guests: Guest[];
  manage?: GuestManage;
  onToggleWall?: (g: Guest) => void;
  exportRef?: MutableRefObject<(() => void) | null>;
  groupBy?: string[];
  excelRef?: MutableRefObject<(() => void) | null>;
  fileBase?: string;
}) {
  const [query, setQuery] = useState("");
  // the chosen group per groupBy label ("" = all)
  const [pick, setPick] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<"all" | "with" | "without" | "coming" | "declined">("all");
  // Only newer RSVP forms ask whether guests are coming; older event
  // tables don't have these answers, so the columns appear only when used.
  const hasDetails = guests.some((g) => g.attending !== undefined && g.attending !== null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guests.filter((g) => {
      if (q && !`${g.name ?? ""} ${g.email ?? ""} ${g.phone ?? ""}`.toLowerCase().includes(q)) return false;
      if (filter === "with" && !g.message) return false;
      if (filter === "without" && g.message) return false;
      if (filter === "coming" && g.attending !== true) return false;
      if (filter === "declined" && g.attending !== false) return false;
      for (const [q, v] of Object.entries(pick)) if (v && (g.answers?.[q]?.trim() || "Not given") !== v) return false;
      return true;
    });
  }, [guests, query, filter, pick]);
  // each groupBy label's groups with their reply counts, biggest first
  const groupCounts = useMemo(
    () =>
      groupBy.map((q) => {
        const counts = new Map<string, number>();
        for (const g of guests) {
          const v = g.answers?.[q]?.trim() || "Not given";
          counts.set(v, (counts.get(v) ?? 0) + 1);
        }
        return [q, [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))] as const;
      }),
    [guests, groupBy],
  );

  const withMessage = guests.filter((g) => g.message).length;
  const coming = guests.filter((g) => g.attending === true);
  const declined = guests.filter((g) => g.attending === false).length;
  const headcount = coming.reduce((n, g) => n + (g.guest_count ?? 1), 0);
  const kidcount = coming.reduce((n, g) => n + (g.kid_count ?? 0), 0);
  const dietaryNotes = coming.filter((g) => g.dietary).length;

  // the grouped answers (e.g. LO Chapter) get their own column, so they're left out of the answers list
  const rest = (g: Guest) => Object.entries(g.answers ?? {}).filter(([q]) => !groupBy.includes(q));
  const exportCsv = () => downloadGuestCsv(filtered, hasDetails, `${fileBase}.csv`);
  if (exportRef) exportRef.current = exportCsv;
  if (excelRef) excelRef.current = groupBy.length ? () => downloadGuestXlsx(guests, groupBy, `${fileBase}.xlsx`) : null;
  // A column nobody filled in is just a row of dashes.
  const anyDietary = guests.some((g) => g.dietary?.trim());
  // "Oct 24" this year, "Oct 24, 2025" before.
  const short = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-PH", { month: "short", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) });
  };
  // Totals for the hosts' questions with a few set answers (e.g. 42 Beef · 18 Fish).
  const tallies = useMemo(() => {
    const by: Record<string, Record<string, number>> = {};
    for (const g of guests) {
      if (g.attending === false) continue;
      for (const [q, a] of Object.entries(g.answers ?? {})) {
        if (q === "Party" || groupBy.includes(q)) continue;
        // the team draw balances by people (a reply's whole party), so its totals count people too
        (by[q] ??= {})[a] = (by[q][a] ?? 0) + (q === "Team" ? Math.max(1, g.guest_count ?? 1) : 1);
      }
    }
    return Object.entries(by).filter(([, counts]) => Object.keys(counts).length <= 8);
  }, [guests, groupBy]);

  return (
    <div>
      {/* Search, then the filters as one line of counts (they replace the old summary line). */}
      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <input
          type="search"
          placeholder="Search guests…"
          aria-label="Search guests"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-xl px-4 py-2.5 text-[16px] outline-none sm:w-[260px] md:text-[15px]"
          style={{ background: "#fff", border: "1px solid rgba(0,7,39,0.16)" }}
        />
        <div className="flex flex-wrap items-center gap-x-1 gap-y-1" role="group" aria-label="Show">
          {(hasDetails
            ? ([
                ["all", "All", guests.length],
                ["coming", "Coming", coming.length],
                ["declined", "Declined", declined],
                ["with", "With a message", withMessage],
              ] as const)
            : ([
                ["all", "All", guests.length],
                ["with", "With a message", withMessage],
                ["without", "No message", guests.length - withMessage],
              ] as const)
          ).map(([f, label, n]) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className="min-h-[40px] rounded-full px-3 text-[14px] font-medium transition-colors"
              style={{ background: filter === f ? "rgba(0,7,39,0.07)" : "transparent", color: filter === f ? "var(--ink)" : "var(--slate)" }}
            >
              {label} <span className="tabular-nums" style={{ color: filter === f ? "var(--ink)" : "var(--slate)", fontWeight: 600 }}>{n}</span>
            </button>
          ))}
        </div>
      </div>

      {groupCounts.length ? (
        <div className="mb-5 rounded-2xl bg-white px-4 py-4" style={{ border: "1px solid var(--line)" }}>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <p className="text-[13px] font-semibold" style={{ color: "var(--ink)" }}>
              By {groupCounts[0][0]} <span className="font-normal" style={{ color: "var(--slate)" }}>· {groupCounts[0][1].length}</span>
            </p>
            {groupCounts.slice(1).map(([q, counts]) => (
              <select
                key={q}
                aria-label={q}
                value={pick[q] ?? ""}
                onChange={(e) => setPick((p) => ({ ...p, [q]: e.target.value }))}
                className="min-h-[40px] w-full rounded-xl bg-white px-3 text-[16px] sm:w-auto md:text-[14px]"
                style={{ border: "1px solid rgba(0,7,39,0.16)", color: "var(--ink)" }}
              >
                <option value="">Every {q.toLowerCase()}</option>
                {counts.map(([v, n]) => (
                  <option key={v} value={v}>{`${v} (${n})`}</option>
                ))}
              </select>
            ))}
          </div>
          {/* one chip per group (a row you swipe on phones); tap again to show everyone */}
          <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible" role="group" aria-label={`Show one ${groupCounts[0][0]}`}>
            {[["", guests.length] as const, ...groupCounts[0][1]].map(([v, n]) => {
              const on = (pick[groupCounts[0][0]] ?? "") === v;
              return (
                <button
                  key={v || "all"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPick((p) => ({ ...p, [groupCounts[0][0]]: on && v ? "" : v }))}
                  className="min-h-[36px] shrink-0 whitespace-nowrap rounded-full px-3 text-[13.5px] font-medium transition-colors"
                  style={{ background: on ? "var(--ink)" : "rgba(0,7,39,0.05)", color: on ? "#fff" : "var(--ink)" }}
                >
                  {v || "All"} <span className="tabular-nums" style={{ opacity: 0.6, fontWeight: 600 }}>{n}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {tallies.length ? (
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          {tallies.map(([q, counts]) => (
            <div key={q} className="rounded-2xl bg-white px-4 py-3" style={{ border: "1px solid var(--line)" }}>
              <p className="text-[13px] font-semibold" style={{ color: "var(--ink)" }}>{q}</p>
              <p className="mt-1 text-[14px]" style={{ color: "var(--slate)" }}>
                {Object.entries(counts)
                  .sort((x, y) => y[1] - x[1])
                  .map(([a, n]) => (q === "Team" ? `${a} ${n} ${n === 1 ? "person" : "people"}` : `${n} ${a}`))
                  .join(" · ")}
              </p>
              {q === "Team" ? (
                <p className="mt-1 text-[12.5px]" style={{ color: "var(--slate)" }}>
                  Each new yes joins the team with fewer people, so the teams stay even.
                </p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {/* Phones: one card per guest instead of a 7-column table. */}
      <ul className="space-y-3 md:hidden">
        {filtered.map((g) => (
          <li key={g.id} className="rounded-2xl bg-white px-4 py-4" style={{ border: "1px solid var(--line)" }}>
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 break-words text-[16px] font-semibold" style={{ color: "var(--ink)" }}>{g.name || "—"}</p>
              {hasDetails && g.attending === true ? (
                <span className="shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold" style={{ background: "#ecfbcc", color: "#3d5a12" }}>
                  Coming{g.guest_count && g.guest_count > 1 ? ` · ${g.guest_count}` : ""}
                  {g.kid_count ? ` (${g.kid_count} ${g.kid_count === 1 ? "kid" : "kids"})` : ""}
                </span>
              ) : hasDetails && g.attending === false ? (
                <span className="shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold" style={{ background: "#ececec", color: "#55556a" }}>Not coming</span>
              ) : null}
            </div>
            {groupBy.some((q) => g.answers?.[q]) ? (
              <p className="mt-0.5 text-[14px] font-medium" style={{ color: "var(--ink)" }}>
                {groupBy.map((q) => g.answers?.[q]).filter(Boolean).join(" · ")}
              </p>
            ) : null}
            {g.email || g.phone ? (
              <p className="mt-0.5 break-all text-[14px]" style={{ color: "var(--slate)" }}>
                {[g.email, g.phone].filter(Boolean).join(" · ")}
              </p>
            ) : null}
            {hasDetails && g.dietary ? (
              <p className="mt-2 text-[14px]" style={{ color: "var(--ink)" }}>
                <span style={{ color: "var(--slate)" }}>Dietary: </span>
                {g.dietary}
              </p>
            ) : null}
            {rest(g).map(([q, ans]) => (
              <p key={q} className="mt-2 text-[14px]" style={{ color: "var(--ink)" }}>
                <span style={{ color: "var(--slate)" }}>{q}: </span>
                {ans}
              </p>
            ))}
            {g.bringing ? (
              <p className="mt-2 text-[14px]" style={{ color: "var(--ink)" }}>
                <span style={{ color: "var(--slate)" }}>Bringing: </span>
                {g.bringing}
              </p>
            ) : null}
            {g.message ? (
              <p className="mt-2 text-[14px] italic" style={{ color: "var(--slate)" }}>
                “{g.message}”
                <WallSwitch g={g} onToggle={onToggleWall} />
              </p>
            ) : null}
            {g.created_at ? (
              <p className="mt-2 text-[12px]" style={{ color: "var(--slate)" }}>
                {short(g.created_at)}
              </p>
            ) : null}
            {manage ? (
              <div className="mt-2 flex gap-4">
                <button onClick={() => manage.onEdit(g)} className="min-h-[40px] text-[14px] font-medium text-[var(--acc-blue)]">Edit</button>
                <button onClick={() => manage.onDelete(g)} className="min-h-[40px] text-[14px] font-medium text-[#c2412d]">Remove</button>
              </div>
            ) : null}
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="rounded-2xl px-5 py-8 text-center text-[14px]" style={{ border: "1px solid var(--line)", color: "var(--slate)" }}>
            No RSVPs match.
          </li>
        )}
      </ul>

      <div className="hidden overflow-x-auto rounded-2xl md:block" style={{ border: "1px solid var(--line)" }}>
        <table className="w-full text-left text-[14px]">
          <thead>
            <tr style={{ background: "var(--paper)", color: "var(--slate)" }}>
              <th className="px-4 py-3 font-medium text-[12px] uppercase tracking-wide">Name</th>
              {groupBy.map((q) => (
                <th key={q} className="px-4 py-3 font-medium text-[12px] uppercase tracking-wide">{q}</th>
              ))}
              <th className="px-4 py-3 font-medium text-[12px] uppercase tracking-wide">Contact</th>
              {hasDetails ? (
                <>
                  <th className="px-4 py-3 font-medium text-[12px] uppercase tracking-wide">Coming</th>
                  <th className="px-4 py-3 font-medium text-[12px] uppercase tracking-wide">Party</th>
                  {anyDietary ? <th className="px-4 py-3 font-medium text-[12px] uppercase tracking-wide">Dietary</th> : null}
                </>
              ) : null}
              <th className="px-4 py-3 font-medium text-[12px] uppercase tracking-wide">{tallies.length || guests.some((g) => g.answers && Object.keys(g.answers).length) ? "Answers & message" : "Message"}</th>
              <th className="px-4 py-3 font-medium text-[12px] uppercase tracking-wide">Submitted</th>
              {manage ? <th className="px-4 py-3" /> : null}
            </tr>
          </thead>
          <tbody>
            {filtered.map((g) => (
              <tr key={g.id} style={{ borderTop: "1px solid var(--line)" }}>
                <td className="min-w-[170px] px-4 py-3 font-medium">{g.name}</td>
                {groupBy.map((q) => (
                  <td key={q} className="min-w-[130px] px-4 py-3">{g.answers?.[q] || "—"}</td>
                ))}
                <td className="whitespace-nowrap px-4 py-3" style={{ color: "var(--slate)" }}>
                  {g.email}
                  {g.email && g.phone ? <br /> : null}
                  {g.phone}
                </td>
                {hasDetails ? (
                  <>
                    <td className="px-4 py-3">
                      {g.attending === true ? (
                        <span className="rounded-full px-2.5 py-1 text-[12px] font-semibold" style={{ background: "#ecfbcc", color: "#3d5a12" }}>Yes</span>
                      ) : g.attending === false ? (
                        <span className="rounded-full px-2.5 py-1 text-[12px] font-semibold" style={{ background: "#ececec", color: "#55556a" }}>No</span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {g.attending ? g.guest_count ?? 1 : "—"}
                      {g.attending && g.kid_count ? <span style={{ color: "var(--slate)" }}>{` (${g.kid_count} ${g.kid_count === 1 ? "kid" : "kids"})`}</span> : null}
                    </td>
                    {anyDietary ? <td className="px-4 py-3" style={{ color: "var(--slate)" }}>{g.dietary || "—"}</td> : null}
                  </>
                ) : null}
                <td className="min-w-[220px] px-4 py-3" style={{ color: "var(--slate)" }}>
                  {rest(g).map(([q, ans]) => (
                    <span key={q} className={`block not-italic${`${q}${ans}`.length <= 32 ? " whitespace-nowrap" : ""}`}>
                      {q}: <span style={{ color: "var(--ink)" }}>{ans}</span>
                    </span>
                  ))}
                  <span className="italic">{g.message || (rest(g).length ? "" : "—")}</span>
                  <WallSwitch g={g} onToggle={onToggleWall} />
                </td>
                <td className="whitespace-nowrap px-4 py-3" style={{ color: "var(--slate)" }}>
                  {g.created_at ? short(g.created_at) : "—"}
                </td>
                {manage ? (
                  <td className="whitespace-nowrap py-1.5 pl-2 pr-3 text-right">
                    <button onClick={() => manage.onEdit(g)} aria-label={`Edit ${g.name}’s reply`} title="Edit" className="inline-grid h-9 w-9 place-items-center rounded-full text-[var(--slate)] hover:bg-[var(--paper)] hover:text-[var(--ink)]">
                      <i className="ri-pencil-line text-[17px]" />
                    </button>
                    <button onClick={() => manage.onDelete(g)} aria-label={`Remove ${g.name}’s reply`} title="Remove" className="inline-grid h-9 w-9 place-items-center rounded-full text-[var(--slate)] hover:bg-[#fff3f0] hover:text-[#c2412d]">
                      <i className="ri-close-line text-[18px]" />
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={(hasDetails ? (anyDietary ? 7 : 6) : 4) + (manage ? 1 : 0) + groupBy.length} className="px-5 py-8 text-center" style={{ color: "var(--slate)" }}>
                  No RSVPs match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* What the counts above don't say: how many people that is, kids, dietary needs. */}
      {hasDetails && (headcount !== coming.length || kidcount || dietaryNotes) ? (
        <p className="mt-3 text-[13px]" style={{ color: "var(--slate)" }}>
          {[
            `${headcount} ${headcount === 1 ? "person" : "people"} coming in total`,
            kidcount ? `${kidcount} ${kidcount === 1 ? "kid" : "kids"}` : "",
            dietaryNotes ? `${dietaryNotes} with dietary needs` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      ) : null}
    </div>
  );
}
