import { useMemo, useState } from "react";
import { formatDate } from "@/pages/account/portal/format";
import { StatusPill } from "@/pages/account/portal/ui";
import type * as studio from "../studioApi";

// Studio → Projects → Pamasko: how many people used it. The totals, trees and gifts per day
// (Manila), and every tree with its owner and counts. Counts only: the letters and who left
// which gift belong to the tree's owner (supabase/studio-pamasko.sql never returns them).

const n = (v: number) => v.toLocaleString("en-PH");
const plural = (v: number, one: string, many = `${one}s`) => `${n(v)} ${v === 1 ? one : many}`;

export default function PamaskoUsage({ data }: { data: studio.PamaskoUsage | null | undefined }) {
  const [query, setQuery] = useState("");
  const rows = useMemo(() => data?.trees ?? [], [data]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((t) => `${t.name} ${t.code} ${t.email ?? ""} ${t.owner_name ?? ""}`.toLowerCase().includes(q));
  }, [rows, query]);

  if (data === undefined) return <p className="text-[14px] text-[var(--slate)]">Loading…</p>;
  if (data === null) return <p className="text-[14px] text-[var(--slate)]">Couldn’t load this. Run supabase/studio-pamasko.sql on the live database first.</p>;

  const t = data.totals;
  const tiles: { label: string; value: number; sub: string }[] = [
    { label: "Trees made", value: t.trees, sub: `by ${plural(t.makers, "person", "people")}` },
    { label: "Gifts left", value: t.gifts, sub: `by ${plural(t.givers, "person", "people")}` },
    { label: "Trees with gifts", value: t.trees_with_gifts, sub: t.trees ? `${Math.round((t.trees_with_gifts / t.trees) * 100)}% of trees` : "—" },
    { label: "Midnight email", value: t.notify_on, sub: t.emailed ? `${n(t.emailed)} sent · ${n(t.saved)} saved to an account` : `${n(t.saved)} saved to an account` },
  ];
  const days = data.days.slice(-21);
  const peak = Math.max(1, ...days.map((d) => Math.max(d.trees, d.gifts)));

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((x) => (
          <div key={x.label} className="min-w-0 rounded-[20px] border border-[var(--line)] bg-white px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--slate)] sm:tracking-[0.08em]">{x.label}</p>
            <p className="mt-1 text-[22px] font-semibold text-[var(--ink)] [font-variant-numeric:tabular-nums] sm:text-[28px]">{n(x.value)}</p>
            <p className="mt-0.5 text-[12px] text-[var(--slate)]">{x.sub}</p>
          </div>
        ))}
      </div>

      {t.gifts_opened > 0 && (
        <p className="text-[14px] text-[var(--slate)]">
          Opened on Christmas: <span className="font-semibold text-[var(--ink)]">{plural(t.opened_trees, "tree")}</span>, {plural(t.gifts_opened, "gift")}
        </p>
      )}

      {/* per day, Manila time: trees (ink) and gifts (blue), side by side */}
      {days.length > 0 && (
        <div className="rounded-[22px] border border-[var(--line)] bg-white px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--slate)]">Per day</p>
            <p className="flex items-center gap-4 text-[12px] text-[var(--slate)]">
              <span className="flex items-center gap-1.5"><i className="block h-2.5 w-2.5 rounded-[3px] bg-[var(--ink)]" /> Trees</span>
              <span className="flex items-center gap-1.5"><i className="block h-2.5 w-2.5 rounded-[3px] bg-[var(--acc-blue)]" /> Gifts</span>
            </p>
          </div>
          <div className="mt-4 flex h-[120px] items-end gap-[6px] overflow-x-auto">
            {days.map((d) => (
              <div key={d.day} className="flex min-w-[26px] flex-1 flex-col items-center gap-1.5" title={`${formatDate(d.day)}: ${plural(d.trees, "tree")}, ${plural(d.gifts, "gift")}`}>
                <div className="flex h-[92px] w-full items-end justify-center gap-[3px]">
                  <span className="block w-[40%] max-w-[12px] rounded-t-[3px] bg-[var(--ink)]" style={{ height: `${(d.trees / peak) * 100}%`, minHeight: d.trees ? 2 : 0 }} />
                  <span className="block w-[40%] max-w-[12px] rounded-t-[3px] bg-[var(--acc-blue)]" style={{ height: `${(d.gifts / peak) * 100}%`, minHeight: d.gifts ? 2 : 0 }} />
                </div>
                <span className="text-[11px] text-[var(--slate)] [font-variant-numeric:tabular-nums]">{new Date(`${d.day}T00:00:00`).getDate()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-[var(--slate)]">
          <span className="font-semibold text-[var(--ink)]">{plural(rows.length, "tree")}</span>
          {rows.length === 500 ? " (the newest 500)" : ""}
        </p>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, code or email"
          className="w-full rounded-full border border-[var(--line)] bg-white px-4 py-2.5 text-[16px] outline-none focus:border-[var(--ink)] sm:w-[280px] md:text-[14px]"
        />
      </div>
      <div className="rounded-[22px] border border-[var(--line)] bg-white">
        {visible.length ? (
          <ul className="divide-y divide-[var(--line)]">
            {visible.map((tree) => (
              <li key={tree.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <span className="min-w-0 flex-1">
                  <a href={`/pamasko/${tree.code}`} target="_blank" rel="noreferrer" className="block truncate text-[15px] font-semibold text-[var(--ink)] hover:underline">
                    {tree.name}’s tree
                  </a>
                  <span className="block truncate text-[13px] text-[var(--slate)]">{tree.email || tree.owner_name || "Not saved to an account"}</span>
                  <span className="mt-0.5 block text-[12px] text-[var(--slate)]">
                    {plural(tree.gifts, "gift")}
                    {tree.opened ? ` · ${n(tree.opened)} opened` : ""}
                    {` · ${tree.tz.replace(/_/g, " ")}`}
                    {` · /pamasko/${tree.code}`}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1.5">
                  {tree.emailed ? <StatusPill tone="lime">Emailed</StatusPill> : tree.notify ? <StatusPill tone="lavender">Email on</StatusPill> : null}
                  <span className="text-[12px] text-[var(--slate)]">Made {formatDate(tree.created_at)}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-8 text-[14px] text-[var(--slate)]">{rows.length ? "Nothing matches." : "No trees yet."}</p>
        )}
      </div>
    </section>
  );
}
