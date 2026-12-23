import { usePortal } from "../PortalContext";
import { formatDate, proofName, proofVersion } from "../format";
import type { Project } from "../types";
import { Panel, SectionTitle } from "../ui";

// Drafts the studio shared for this project (supabase/design-proofs.sql), newest first: each round
// is a link to its review page. Shows only once there's at least one. The studio adds them in
// Studio → the project → Design proofs.
export default function DesignProofs({ project }: { project: Project }) {
  const { proofs } = usePortal();
  // Only what the studio has shown them (RLS hides the rest from clients; staff see drafts in Studio).
  const mine = proofs.filter((p) => p.event_id === project.id && p.shared_at);
  if (!mine.length) return null;
  return (
    <section className="min-w-0">
      <SectionTitle sub="Drafts from the studio. Open one to look closer, then message us what you think.">
        Design Proofs
      </SectionTitle>
      <Panel className="px-4 py-2 sm:px-6">
        <ul>
          {mine.map((p, i) => (
            <li
              key={p.id}
              className={`flex items-start gap-3 py-3 sm:items-center sm:gap-4 sm:py-4 ${i ? "border-t border-[#dcdce0]" : ""}`}
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-[14px] font-semibold text-[var(--ink)]">
                {proofVersion(p.title, mine.length - i)}
              </span>
              {/* phone: Open goes under the text; wider: on the right */}
              <div className="flex min-w-0 flex-1 flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-semibold text-[var(--ink)]">
                    <span className="break-words">{proofName(p.title)}</span>
                    {i === 0 && mine.length > 1 ? (
                      <span className="rounded-full bg-[#ecfbcc] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#3d5a12]">
                        Latest
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[14px] text-[var(--slate)]">
                    {[p.note, `Shared ${formatDate(p.shared_at)}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[var(--ink)] bg-white px-4 py-2 text-[14px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-white md:min-h-0 md:py-1.5 md:text-[13px]"
                >
                  Open <i className="ri-external-link-line" />
                </a>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </section>
  );
}
