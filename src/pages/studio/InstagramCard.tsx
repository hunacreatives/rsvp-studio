import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ErrorText, PillButton } from "@/pages/account/portal/ui";
import * as studio from "./studioApi";

// Studio → Website → Instagram: which account the homepage's "Follow Along on Instagram"
// strip shows. Connect once; new posts show on the homepage within the hour, and the
// connection renews itself (api/_lib/instagram.ts). Not connected: the homepage shows the
// photos saved in the code (instagram-data.ts).

// What Instagram's login sent us back with (?instagram=… on this page).
const RETURNED: Record<string, { tone: "good" | "bad"; text: string }> = {
  connected: { tone: "good", text: "Connected. Your latest posts are on the homepage now." },
  cancelled: { tone: "bad", text: "Instagram wasn’t connected: the login was cancelled." },
  expired: { tone: "bad", text: "That took too long. Press Connect Instagram again." },
  error: { tone: "bad", text: "Instagram didn’t connect. Check that the account is a Business or Creator account, then try again." },
};

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function InstagramCard({ demo = false }: { demo?: boolean }) {
  const [s, setS] = useState<studio.InstagramStatus | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const returned = RETURNED[params.get("instagram") ?? ""];
  const ref = useRef<HTMLElement>(null);
  // Back from Instagram: bring this card into view (it sits at the bottom of the page).
  useEffect(() => {
    if (returned && s !== undefined) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [returned, s]);

  useEffect(() => {
    if (demo) return setS({ configured: true, connected: true, username: "rsvpstudioo", connectedAt: new Date().toISOString(), expiresAt: null, lastError: null, lastErrorAt: null });
    studio.loadInstagramStatus().then(setS);
  }, [demo]);
  if (s === null) return null; // not deployed yet / offline

  const connect = async () => {
    setError(null);
    setBusy(true);
    try {
      window.location.href = await studio.startInstagramConnect();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t start the connection.");
      setBusy(false);
    }
  };
  const disconnect = async () => {
    if (!window.confirm("Disconnect Instagram? The homepage goes back to the saved photos until you connect again.")) return;
    setError(null);
    setBusy(true);
    try {
      await studio.disconnectInstagram();
      setS(await studio.loadInstagramStatus());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t disconnect.");
    }
    setBusy(false);
  };
  const dismiss = () => {
    params.delete("instagram");
    setParams(params, { replace: true });
  };

  return (
    <section ref={ref} className="mt-8 rounded-[22px] border border-[var(--line)] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-[var(--ink)]">Instagram</h2>
          <p className="text-[13px] text-[var(--slate)]">The “Follow Along on Instagram” photos on the homepage. New posts show within the hour.</p>
        </div>
        {s?.connected ? (
          <span className="inline-flex min-h-[32px] items-center gap-2 rounded-full bg-[#eef6e6] px-3 text-[13px] font-medium text-[#3d5a12]">
            <span className="h-2 w-2 rounded-full bg-[#4f8a1c]" aria-hidden />
            Connected
          </span>
        ) : null}
      </div>

      {returned ? (
        <p className={`mt-4 flex items-start justify-between gap-3 rounded-xl px-4 py-3 text-[14px] md:text-[13px] ${returned.tone === "good" ? "bg-[#eef6e6] text-[#3d5a12]" : "bg-[#fdf3e0] text-[#8a5a00]"}`} role="status">
          <span>{returned.text}</span>
          <button onClick={dismiss} className="shrink-0 font-medium underline underline-offset-2">
            OK
          </button>
        </p>
      ) : null}

      {s === undefined ? (
        <p className="mt-4 text-[14px] text-[var(--slate)]">Loading…</p>
      ) : !s.configured ? (
        <p className="mt-4 text-[14px] text-[var(--slate)]">Add INSTAGRAM_APP_ID and INSTAGRAM_APP_SECRET in Vercel, then connect here.</p>
      ) : s.connected ? (
        <>
          <p className="mt-4 text-[14px] text-[var(--ink)]">
            Showing{" "}
            <a href={`https://www.instagram.com/${s.username}/`} target="_blank" rel="noreferrer" className="font-medium text-[var(--acc-blue)] hover:underline">
              @{s.username}
            </a>
            {s.connectedAt ? <span className="text-[var(--slate)]"> · connected {day(s.connectedAt)}</span> : null}
          </p>
          {s.lastError ? <p className="mt-2 text-[13px] text-[#8a5a00]">Instagram said: {s.lastError}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <PillButton onClick={connect} disabled={busy}>
              Reconnect
            </PillButton>
            <PillButton tone="danger" onClick={disconnect} disabled={busy}>
              Disconnect
            </PillButton>
          </div>
        </>
      ) : (
        <>
          <p className="mt-4 text-[14px] text-[var(--slate)]">
            {s.username ? `The connection to @${s.username} ran out. Connect again to show new posts.` : "Not connected. The homepage is showing the photos saved on the site."}
          </p>
          <div className="mt-4">
            <PillButton tone="dark" onClick={connect} disabled={busy}>
              {busy ? "Opening Instagram…" : "Connect Instagram"}
            </PillButton>
          </div>
        </>
      )}
      <ErrorText>{error}</ErrorText>
    </section>
  );
}
