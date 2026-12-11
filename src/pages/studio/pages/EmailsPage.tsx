import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatDate } from "@/pages/account/portal/format";
import { usePortal } from "@/pages/account/portal/PortalContext";
import { FilterTabs } from "@/pages/account/portal/ui";
import { StudioHeader } from "../StudioLayout";

// Mailing list: every email we have, one row per person, filed under the first way we got it
// (studio_mailing_list(), staff only: supabase/mailing-list-all-sources.sql). It reads the source
// tables each time, so new sign-ups, accounts, RSVPs and invites show up by themselves.
type Person = { email: string; name: string | null; source: Way; sources: Way[]; events: string[]; first_seen: string };
type Way = "signup" | "account" | "guest" | "invite" | "lead" | "partner" | "cohost" | "client";

const WAYS: { value: Way; label: string; hint: string }[] = [
  { value: "account", label: "Accounts", hint: "Made an account" },
  { value: "signup", label: "Notify me", hint: "Signed up for news" },
  { value: "guest", label: "RSVP’d", hint: "Replied on an event website" },
  { value: "invite", label: "Invite lists", hint: "On a host’s invite list or Save the Date" },
  { value: "lead", label: "Inquiries", hint: "Sent an inquiry form" },
  { value: "partner", label: "Partners", hint: "Partner or coordinator" },
  { value: "cohost", label: "Co-host invites", hint: "Invited to help run an event" },
  { value: "client", label: "Client invites", hint: "Invited to a project we built" },
];
const LABEL = Object.fromEntries(WAYS.map((w) => [w.value, w.label])) as Record<Way, string>;

export default function EmailsPage() {
  const { demo } = usePortal();
  const [rows, setRows] = useState<Person[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [way, setWay] = useState<Way | "all">("all");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (demo) return setRows([]);
    supabase.rpc("studio_mailing_list").then(({ data, error: e }) => {
      if (e) setError("Couldn’t load the list. If this is new, run supabase/mailing-list-all-sources.sql first.");
      setRows((data as Person[]) ?? []);
    });
  }, [demo]);

  const counts = useMemo(() => {
    const c: Partial<Record<Way, number>> = {};
    for (const r of rows ?? []) c[r.source] = (c[r.source] ?? 0) + 1;
    return c;
  }, [rows]);

  const q = query.trim().toLowerCase();
  const shown = (rows ?? []).filter(
    (r) => (way === "all" || r.source === way) && (!q || `${r.email} ${r.name ?? ""} ${r.events.join(" ")}`.toLowerCase().includes(q)),
  );
  const also = (r: Person) => r.sources.filter((s) => s !== r.source).map((s) => LABEL[s] ?? s);
  const detail = (r: Person) => [r.events.join(", "), also(r).length ? `also ${also(r).join(", ")}` : ""].filter(Boolean).join(" · ");

  const copyAll = async () => {
    await navigator.clipboard.writeText(shown.map((r) => r.email).join(", ")).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  const download = () => {
    const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [
      "email,name,how we got it,also,events,first seen",
      ...shown.map((r) =>
        [r.email, r.name ?? "", LABEL[r.source] ?? r.source, also(r).join("; "), r.events.join("; "), r.first_seen].map(cell).join(","),
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `rsvp-studio-emails-${way}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <StudioHeader
        title="Mailing list"
        sub={rows ? `Every email we have, by how we got it: ${rows.length} ${rows.length === 1 ? "person" : "people"}.` : "Every email we have, by how we got it."}
      />
      <div className="mb-4">
        <FilterTabs<Way | "all">
          value={way}
          onChange={setWay}
          options={[
            { value: "all", label: `All (${rows?.length ?? 0})` },
            ...WAYS.filter((w) => counts[w.value]).map((w) => ({ value: w.value, label: `${w.label} (${counts[w.value]})` })),
          ]}
        />
        {way !== "all" ? <p className="mt-2 text-[13px] text-[var(--slate)]">{WAYS.find((w) => w.value === way)?.hint}.</p> : null}
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search emails, names or events"
          className="w-full max-w-md flex-1 rounded-full border border-[var(--line)] bg-white px-4 py-2.5 text-[16px] outline-none focus:border-[var(--ink)] md:text-[14px]"
        />
        <button onClick={copyAll} disabled={!shown.length} className="btn btn-ghost min-h-11 !px-5 disabled:opacity-40">
          {copied ? "Copied" : `Copy ${shown.length} emails`}
        </button>
        <button onClick={download} disabled={!shown.length} className="btn btn-ghost min-h-11 !px-5 disabled:opacity-40">
          Download CSV
        </button>
      </div>
      {error ? <p className="mb-4 text-[14px] text-[#c2412d]">{error}</p> : null}
      {demo ? <p className="mb-4 text-[13px] text-[var(--slate)]">Emails aren’t included in demo data.</p> : null}
      {rows === null && !error ? <p className="mb-4 text-[14px] text-[var(--slate)]">Loading…</p> : null}

      {/* Phones: one line each. */}
      <ul className="divide-y divide-[var(--line)] rounded-[20px] border border-[var(--line)] bg-white md:hidden">
        {shown.map((r) => (
          <li key={r.email} className="px-4 py-3">
            <span className="block break-all text-[15px] text-[var(--ink)]">{r.email}</span>
            <span className="block text-[13px] text-[var(--slate)]">
              {[r.name, way === "all" ? LABEL[r.source] : "", formatDate(r.first_seen)].filter(Boolean).join(" · ")}
            </span>
            {detail(r) ? <span className="block text-[13px] text-[var(--slate)]">{detail(r)}</span> : null}
          </li>
        ))}
        {rows && !shown.length ? <li className="px-5 py-10 text-center text-[14px] text-[var(--slate)]">{q ? "No matches." : "No one yet."}</li> : null}
      </ul>

      <div className="hidden overflow-x-auto rounded-[22px] border border-[var(--line)] bg-white md:block">
        <table className="w-full min-w-[720px] text-left text-[14px]">
          <thead>
            <tr className="border-b border-[var(--line)] text-[12px] uppercase tracking-[0.06em] text-[var(--slate)]">
              <th className="px-5 py-3 font-medium">Email</th>
              <th className="px-5 py-3 font-medium">Name</th>
              {way === "all" ? <th className="px-5 py-3 font-medium">How we got it</th> : null}
              <th className="px-5 py-3 font-medium">Event / also</th>
              <th className="px-5 py-3 font-medium">First seen</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.email} className="border-b border-[var(--line)] last:border-0">
                <td className="px-5 py-3 text-[var(--ink)]">{r.email}</td>
                <td className="px-5 py-3 text-[var(--slate)]">{r.name ?? ""}</td>
                {way === "all" ? <td className="px-5 py-3 text-[var(--slate)]">{LABEL[r.source] ?? r.source}</td> : null}
                <td className="px-5 py-3 text-[var(--slate)]">{detail(r)}</td>
                <td className="whitespace-nowrap px-5 py-3 text-[var(--slate)]">{formatDate(r.first_seen)}</td>
              </tr>
            ))}
            {rows && !shown.length ? (
              <tr>
                <td colSpan={way === "all" ? 5 : 4} className="px-5 py-10 text-center text-[var(--slate)]">
                  {q ? "No matches." : "No one yet."}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
