import { useEffect, useRef, useState } from "react";
import GuestTable from "@/pages/account/components/GuestTable";
import { loadGuests, type Guest } from "@/pages/account/portal/api";
import { DEMO_GUESTS } from "@/pages/account/portal/demo";
import type { ReactNode } from "react";
import { usePortal } from "@/pages/account/portal/PortalContext";
import { InvoicePill } from "@/pages/account/portal/components/blocks";
import InvoiceActions, { invoiceSummary } from "./InvoiceActions";
import { formatDate, formatMoney, proofName, proofVersion } from "@/pages/account/portal/format";
import type { PersonLite, Project, ProjectStatus } from "@/pages/account/portal/types";
import { Cover, ErrorText, Field, Input, OutlineCard, PillButton, Select, Textarea } from "@/pages/account/portal/ui";
import * as studio from "./studioApi";
import { deleteProject } from "@/pages/account/portal/api";
import SaveTheDateEditor from "./SaveTheDateEditor";
import { supabase } from "@/lib/supabase";
import { getTemplateDefinition, listAllDesigns } from "@/pages/wedding-sites/engine/registry";
import { useTemplateCatalog } from "@/pages/wedding-sites/engine/catalog";
import EmailHint from "@/components/EmailHint";

const SERVICE_PRESETS = ["Wedding Website", "Event Website", "Digital Invitations", "Digital Save the Date", "Monogram Design", "Stationery Design", "RSVP Management"];
const EVENT_TYPES = [
  { value: "wedding", label: "Wedding" },
  { value: "birthday", label: "Birthday" },
  { value: "anniversary", label: "Anniversary" },
  { value: "baby", label: "Christening or first birthday" },
  { value: "engagement", label: "Engagement & Tinghun" },
  { value: "other", label: "Other celebration" },
];

/** Runs a studio write, then reloads the portal snapshot. */
function useAction() {
  const { refresh, demo } = usePortal();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => {
    if (demo) return setError("Read-only in demo mode.");
    setBusy(true);
    setError(null);
    try {
      await fn();
      await refresh();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

function Card({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <OutlineCard className="p-5 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-[1.3rem] font-semibold text-[var(--ink)]">{title}</h3>
        {action}
      </div>
      {children}
    </OutlineCard>
  );
}

function ServicesPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (s: string) => onChange(value.includes(s) ? value.filter((x) => x !== s) : [...value, s]);
  return (
    <div className="flex flex-wrap gap-2">
      {SERVICE_PRESETS.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => toggle(s)}
          className="min-h-[40px] rounded-full border px-3.5 py-1.5 text-[14px] transition-colors md:min-h-0 md:px-3 md:py-1 md:text-[13px]"
          style={{ borderColor: "var(--ink)", background: value.includes(s) ? "var(--ink)" : "#fff", color: value.includes(s) ? "#fff" : "var(--ink)" }}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

export function NewProjectForm({
  onCreated,
  prefill,
  leadId,
}: {
  onCreated: (id: string) => void;
  /** From a lead ("Turn into project"): what they told us on the inquiry form. */
  prefill?: { name: string; type: string; date: string; services: string[]; partnerCode?: string };
  leadId?: string;
}) {
  const [name, setName] = useState(prefill?.name ?? "");
  const [type, setType] = useState(prefill?.type ?? "wedding");
  const [date, setDate] = useState(prefill?.date ?? "");
  const [services, setServices] = useState<string[]>(prefill?.services ?? []);
  const [partner, setPartner] = useState(prefill?.partnerCode ?? "");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const emailOk = !clientEmail.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clientEmail.trim());
  const { busy, error, run } = useAction();

  return (
    <Card title={leadId ? "New project from a lead" : "New project"}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Project name" hint="Shown to the client, e.g. “Nikki & Alan”">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Event type">
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            {EVENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
        </Field>
        <Field label="Event date">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Referred by (partner code)" hint="Their commission and the client’s discount">
          <Input value={partner} onChange={(e) => setPartner(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} placeholder="None" />
        </Field>
        <Field label="Client’s name" hint="Used in their invite email">
          <Input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Nikki Santos" />
        </Field>
        <Field label="Client’s email" hint={emailOk ? "Nothing is sent yet" : "That email doesn’t look right"}>
          <Input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="client@email.com" />
          <EmailHint value={clientEmail} onFix={(v) => setClientEmail(v)} />
        </Field>
      </div>
      <div className="mt-4">
        <p className="mb-2 text-[14px] font-medium text-[var(--ink)]">Services</p>
        <ServicesPicker value={services} onChange={setServices} />
      </div>
      <p className="mt-4 text-[13px] text-[var(--slate)]">Build their site first. When it’s done, press “Send their invite” under Client access: it makes their account if they don’t have one and emails them a link straight into it.</p>
      <ErrorText>{error}</ErrorText>
      <PillButton
        tone="primary"
        className="mt-5"
        disabled={busy || !name.trim() || !emailOk}
        onClick={async () => {
          let id = "";
          const ok = await run(async () => {
            id = await studio.createProject({ name: name.trim(), event_type: type, event_date: date || null, services, client_name: clientName.trim() || null, client_email: clientEmail.trim().toLowerCase() || null });
            if (partner) await studio.setProjectPartner(id, partner);
            if (leadId) await studio.setLeadStatus(leadId, "converted", id);
          });
          if (ok && id) onCreated(id);
        }}
      >
        Create project
      </PillButton>
    </Card>
  );
}

export default function ProjectEditor({
  project,
  owner,
  members,
  onOpenInbox,
  onDeleted,
}: {
  project: Project;
  owner?: PersonLite;
  members: PersonLite[];
  onOpenInbox: () => void;
  onDeleted: () => void;
}) {
  const { sites } = usePortal();
  // Save the Date projects (or one that already has a Save the Date link).
  const std = project.services.includes("Digital Save the Date") || Boolean(sites[project.id]?.std);
  return (
    <div className="space-y-5">
      <DetailsCard project={project} site={project.managed_by_studio ? undefined : sites[project.id]} />
      <RsvpsCard project={project} />
      {project.managed_by_studio !== false ? <StudioSiteCard project={project} site={sites[project.id]} /> : null}
      <ProgressCard project={project} />
      {std ? <SaveTheDateEditor project={project} /> : null}
      <ClientCard project={project} owner={owner} members={members} onOpenInbox={onOpenInbox} />
      <ProofsCard project={project} />
      <UpdateCard project={project} />
      <TasksCard project={project} />
      <InvoicesCard project={project} />
      <DeleteCard project={project} onDeleted={onDeleted} />
    </div>
  );
}

/** Every reply to the project's website, with their answers: the same table the client sees, read-only here. */
function RsvpsCard({ project }: { project: Project }) {
  const { demo } = usePortal();
  const [guests, setGuests] = useState<Guest[] | null>(null);
  const [groupBy, setGroupBy] = useState<string[]>([]);
  const exportRef = useRef<(() => void) | null>(null);
  const excelRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    let live = true;
    setGuests(null);
    if (demo) {
      setGuests(DEMO_GUESTS);
      return;
    }
    loadGuests(project).then((g) => live && setGuests(g));
    supabase
      .from("wedding_sites")
      .select("groupBy:published_content->guestGroupBy")
      .eq("event_id", project.id)
      .maybeSingle()
      .then(({ data }) => {
        const g = (data as { groupBy?: unknown } | null)?.groupBy;
        if (live) setGroupBy(Array.isArray(g) ? g.filter((q): q is string => typeof q === "string" && !!q.trim()).slice(0, 3) : []);
      });
    return () => {
      live = false;
    };
  }, [project, demo]);
  return (
    <OutlineCard className="p-5 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] font-semibold text-[var(--ink)]">RSVPs{guests?.length ? ` (${guests.length})` : ""}</p>
        {guests?.length ? (
          <div className="flex gap-2">
            <PillButton onClick={() => exportRef.current?.()}>
              <i className="ri-download-2-line" /> CSV
            </PillButton>
            {groupBy.length ? (
              <PillButton onClick={() => excelRef.current?.()}>
                <i className="ri-file-excel-2-line" /> Excel
              </PillButton>
            ) : null}
          </div>
        ) : null}
      </div>
      {guests === null ? (
        <p className="text-[13px] text-[var(--slate)]">Loading…</p>
      ) : guests.length ? (
        <GuestTable guests={guests} exportRef={exportRef} excelRef={excelRef} groupBy={groupBy} fileBase={`${project.name.replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "") || "rsvps"}-rsvps`} />
      ) : (
        <p className="text-[13px] text-[var(--slate)]">No replies yet.</p>
      )}
    </OutlineCard>
  );
}

/** Staff delete: hidden at once, restorable from Projects → Deleted for 30 days (supabase/project-lifecycle.sql). */
function DeleteCard({ project, onDeleted }: { project: Project; onDeleted: () => void }) {
  const { busy, error, run } = useAction();
  const [confirming, setConfirming] = useState(false);
  return (
    <OutlineCard className="p-5 md:p-6">
      {confirming ? (
        <>
          <p className="text-[15px] font-semibold text-[var(--ink)]">Delete {project.name}?</p>
          <p className="mt-1 max-w-[62ch] text-[13px] text-[var(--slate)]">
            Its website goes offline and it disappears from the client’s dashboard right away. You can restore it from Projects → Deleted for 30 days; after that it’s removed for good, with its guest RSVPs and photos. Payments and invoices are kept.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <PillButton tone="danger" disabled={busy} onClick={async () => (await run(() => deleteProject(project.id))) && onDeleted()}>
              {busy ? "Deleting…" : "Delete project"}
            </PillButton>
            <PillButton disabled={busy} onClick={() => setConfirming(false)}>Cancel</PillButton>
          </div>
          <ErrorText>{error}</ErrorText>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[15px] font-semibold text-[var(--ink)]">Delete project</p>
            <p className="text-[13px] text-[var(--slate)]">Restorable for 30 days from Projects → Deleted.</p>
          </div>
          <PillButton tone="danger" onClick={() => setConfirming(true)}>Delete project</PillButton>
        </div>
      )}
    </OutlineCard>
  );
}

/** "slug.thersvpstudio.com" → "https://slug.thersvpstudio.com": Messenger only makes a preview of links with https://. */
const withHttps = (u: string) => (u.trim() ? (/^https?:\/\//i.test(u.trim()) ? u.trim() : `https://${u.trim()}`) : null);

// A DIY website's cover, link and details come from what the customer built (their builder),
// so those show here read-only instead of the studio's own cover / site URL fields.
function DetailsCard({ project, site }: { project: Project; site?: { slug: string; publishedAt: string | null; heroUrl: string | null } }) {
  const [name, setName] = useState(project.name);
  const [type, setType] = useState(project.event_type ?? "other");
  const [date, setDate] = useState(project.event_date ?? "");
  const [services, setServices] = useState(project.services);
  const [siteUrl, setSiteUrl] = useState(project.site_url ?? "");
  const [cover, setCover] = useState(project.cover_image_url);
  const fileRef = useRef<HTMLInputElement>(null);
  const diy = !project.managed_by_studio;
  const [facts, setFacts] = useState<studio.DiyFacts | null>(null);
  useEffect(() => {
    if (diy) studio.loadDiyFacts(project.id).then(setFacts);
  }, [diy, project.id]);
  const { busy, error, run } = useAction();
  // undefined = revenue.sql not run yet (the field stays hidden)
  const [partner, setPartner] = useState<string | null | undefined>(undefined);
  const [savedPartner, setSavedPartner] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    studio.loadProjectPartner(project.id).then((c) => (setPartner(c), setSavedPartner(c)));
  }, [project.id]);

  return (
    <Card title="Details">
      <div className="grid gap-5 md:grid-cols-[1fr_220px]">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Project name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Event type">
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              {EVENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
          </Field>
          <Field label="Event date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          {diy ? (
            <div>
              <p className="mb-1.5 text-[14px] font-medium text-[var(--ink)]">Website</p>
              {site?.slug ? (
                <p className="py-2.5 text-[14px]">
                  <a href={`/invite/${site.slug}`} target="_blank" rel="noreferrer" className="break-all text-[var(--acc-blue)] hover:underline">https://thersvpstudio.com/invite/{site.slug}</a>
                  <span className="text-[var(--slate)]">{site.publishedAt ? " · live" : " · draft"}</span>
                </p>
              ) : (
                <p className="py-2.5 text-[14px] text-[var(--slate)]">Not started yet</p>
              )}
            </div>
          ) : (
            <Field label="Live site URL" hint="For studio-built sites (shown on the client’s Website tab)">
              <Input value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} placeholder="https://slug.thersvpstudio.com" />
            </Field>
          )}
          {diy && facts
            ? ([["Hosts", facts.hosts], ["Time", facts.time], ["Venue", facts.venue]] as const).map(([label, value]) => (
                <div key={label}>
                  <p className="mb-1.5 text-[14px] font-medium text-[var(--ink)]">{label}</p>
                  <p className={`py-2.5 text-[14px] ${value ? "text-[var(--ink)]" : "text-[var(--slate)]"}`}>{value || "Not filled in"}</p>
                </div>
              ))
            : null}
          {partner !== undefined ? (
            <Field label="Referred by (partner code)" hint="Their commission is counted on this project’s paid invoices">
              <Input value={partner ?? ""} onChange={(e) => setPartner(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") || null)} placeholder="None" />
            </Field>
          ) : null}
        </div>
        <div>
          <p className="mb-1.5 text-[14px] font-medium text-[var(--ink)]">Cover</p>
          <Cover url={diy ? site?.heroUrl ?? cover : cover} name={name} className="aspect-[4/3] rounded-2xl" />
          {diy ? (
            <p className="mt-2 text-[12px] text-[var(--slate)]">From their website</p>
          ) : (
            <PillButton className="mt-2 w-full" onClick={() => fileRef.current?.click()} disabled={busy}>Upload cover</PillButton>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              await run(async () => {
                const url = await studio.uploadCover(project.id, f);
                await studio.updateProject(project.id, { cover_image_url: url });
                setCover(url);
              });
            }}
          />
        </div>
      </div>
      <div className="mt-4">
        <p className="mb-2 text-[14px] font-medium text-[var(--ink)]">Services</p>
        <ServicesPicker value={services} onChange={setServices} />
      </div>
      <ErrorText>{error}</ErrorText>
      <PillButton
        tone="primary"
        className="mt-5"
        disabled={busy || !name.trim()}
        onClick={() =>
          run(async () => {
            await studio.updateProject(project.id, { name: name.trim(), event_type: type, event_date: date || null, services, ...(diy ? {} : { site_url: withHttps(siteUrl) }) });
            if (partner !== undefined && partner !== savedPartner) {
              await studio.setProjectPartner(project.id, partner);
              setSavedPartner(partner);
            }
          })
        }
      >
        Save details
      </PillButton>
    </Card>
  );
}

function ProgressCard({ project }: { project: Project }) {
  const [status, setStatus] = useState<ProjectStatus>(project.project_status);
  const [progress, setProgress] = useState(project.progress);
  const [nextStep, setNextStep] = useState(project.next_step ?? "");
  const [due, setDue] = useState(project.next_step_due ?? "");
  const [owner, setOwner] = useState<"" | "client" | "studio">(project.next_step_owner ?? "");
  const { busy, error, run } = useAction();

  const announcement = () => {
    if (status === "completed" && project.project_status !== "completed") return "All done";
    if (nextStep.trim() && nextStep.trim() !== (project.next_step ?? "")) return `${owner === "client" ? "Your turn" : owner === "studio" ? "We’re working on" : "Next step"}: ${nextStep.trim()}`;
    return undefined;
  };

  return (
    <Card title="Progress">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
          </Select>
        </Field>
        <Field label={`Progress — ${progress}%`}>
          <input type="range" min={0} max={100} step={5} value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="mt-3 w-full accent-[var(--ink)]" />
        </Field>
        <Field label="Next step" hint="Short and specific — the client sees this on their dashboard.">
          <Input value={nextStep} onChange={(e) => setNextStep(e.target.value)} placeholder={owner === "client" ? "e.g. Approve your invitation design" : "e.g. Your first design draft"} />
        </Field>
        <Field label="Whose turn is it?">
          <Select value={owner} onChange={(e) => setOwner(e.target.value as "" | "client" | "studio")}>
            <option value="studio">Ours — client sees “We’re working on”</option>
            <option value="client">The client’s — they see “Your turn”</option>
            <option value="">Not set — “Next step”</option>
          </Select>
        </Field>
        <Field label="Due">
          <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </Field>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="mt-5 flex flex-wrap gap-2">
        <PillButton
          tone="primary"
          disabled={busy}
          onClick={() =>
            run(() =>
              studio.updateProject(
                project.id,
                { project_status: status, progress: status === "completed" ? 100 : progress, next_step: nextStep.trim() || null, next_step_due: due || null, next_step_owner: owner || null },
                announcement(),
              ),
            )
          }
        >
          Save{announcement() ? " & notify client" : ""}
        </PillButton>
      </div>
    </Card>
  );
}

const ROLE_LABEL: Record<string, string> = { owner: "Couple", cohost: "Co-host", coordinator: "Coordinator", viewer: "Viewer" };

function ClientCard({ project, owner, members, onOpenInbox }: { project: Project; owner?: PersonLite; members: PersonLite[]; onOpenInbox: () => void }) {
  const [codes, setCodes] = useState<studio.InviteCode[]>([]);
  const [forRole, setForRole] = useState<studio.CodeRole>("owner");
  const { demo } = usePortal();
  const { busy, error, run } = useAction();
  const [toast, setToast] = useState<string | null>(null);
  const [sendTo, setSendTo] = useState("");
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2500);
  };
  const copy = (code: string) => {
    navigator.clipboard?.writeText(code);
    flash(`Copied ${code}`);
  };
  const unused = codes.find((c) => !c.used_at);

  useEffect(() => {
    if (!demo) studio.loadInviteCodes(project.id).then(setCodes);
  }, [project.id, demo]);

  return (
    <Card title="Client access" action={<PillButton onClick={onOpenInbox}><i className="ri-chat-3-line" /> Messages</PillButton>}>
      <div className="space-y-1 text-[14px]">
        {owner ? (
          <>
            <p className="break-words text-[var(--ink)] [overflow-wrap:anywhere]">
              <span className="text-[var(--slate)]">{project.client_of && !project.handed_over_at ? "Coordinator:" : "Owner:"}</span> {owner.full_name || "—"} · {owner.email}
            </p>
            {/* A coordinator's client event (coordinator-desk.sql): who added it, and whether the client has it yet. */}
            {project.client_of ? (
              <p className="text-[13px] text-[var(--slate)]">
                {project.handed_over_at ? `Set up by their coordinator, handed over ${formatDate(project.handed_over_at)}.` : "A coordinator’s client event, not handed over yet. It can’t go live free until the client takes it over."}
              </p>
            ) : null}
          </>
        ) : (
          <ClientInvite project={project} />
        )}
        {owner && project.client_invited_at ? (
          <p className="text-[13px] text-[var(--slate)]">
            Invite sent {formatDate(project.client_invited_at)}. <ResendInvite project={project} />
          </p>
        ) : null}
        {members.map((m) => (
          <p key={m.id} className="break-words text-[var(--ink)] [overflow-wrap:anywhere]"><span className="text-[var(--slate)]">{ROLE_LABEL[m.role ?? ""] ?? "Member"}:</span> {m.full_name || "—"} · {m.email}</p>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {codes.map((c) => (
          <button
            key={c.code}
            onClick={() => copy(c.code)}
            title={c.used_at ? `Used ${formatDate(c.used_at)}` : "Click to copy"}
            className={`min-h-[40px] rounded-full px-3.5 py-1.5 font-mono text-[14px] md:min-h-0 md:px-3 md:py-1 md:text-[13px] ${c.used_at ? "bg-[var(--paper)] text-[var(--slate)]" : "bg-[#ecfbcc] text-[#3d5a12]"}`}
          >
            <span className={c.used_at ? "line-through" : ""}>{c.code}</span>
            {c.role && c.role !== "owner" ? <span className="ml-1.5 font-sans text-[12px]">{ROLE_LABEL[c.role]}</span> : null}
            {c.used_at ? <span className="ml-1.5 font-sans text-[12px]">used {formatDate(c.used_at)}</span> : null}
          </button>
        ))}
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-[220px]">
          <Select value={forRole} onChange={(e) => setForRole(e.target.value as studio.CodeRole)} aria-label="Who the code is for">
            <option value="owner">For the couple</option>
            <option value="cohost">For a co-host</option>
            <option value="coordinator">For their coordinator</option>
          </Select>
        </div>
        <PillButton
          disabled={busy}
          onClick={() =>
            run(async () => {
              const code = await studio.createInviteCode(project.id, forRole);
              copy(code);
              setCodes(await studio.loadInviteCodes(project.id));
            })
          }
        >
          Generate invite code
        </PillButton>
      </div>
      {unused ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Input type="email" value={sendTo} onChange={(e) => setSendTo(e.target.value)} placeholder="client@email.com" className="sm:!w-[240px]" />
          <PillButton
            tone="dark"
            disabled={busy || !/^\S+@\S+\.\S+$/.test(sendTo.trim())}
            onClick={() =>
              window.confirm(`Email code ${unused.code} to ${sendTo.trim()}?`) &&
              run(async () => {
                await studio.emailInviteCode(project.id, unused.code, sendTo.trim());
                flash(`Code sent to ${sendTo.trim()}`);
                setSendTo("");
              })
            }
          >
            Email code to client
          </PillButton>
          <EmailHint value={sendTo} onFix={(v) => setSendTo(v)} className="sm:basis-full" />
        </div>
      ) : null}
      {toast ? <p className="mt-2 text-[13px] font-medium text-[#2f6b2f]">{toast}</p> : null}
      <p className="mt-2 text-[12px] text-[var(--slate)]">Each code works once. A couple’s code makes them the main client (or a co-host if there already is one). A coordinator can edit and publish, but can’t pay or see invoices.</p>
    </Card>
  );
}

/** A studio project's website: build it in the builder, and pick its design here, including
 *  hidden bespoke designs made for one event (never shown in the gallery). */
function StudioSiteCard({ project, site }: { project: Project; site?: { slug: string; publishedAt: string | null } }) {
  const { ready } = useTemplateCatalog();
  const [design, setDesign] = useState<string | null | undefined>(undefined);
  const [hasSite, setHasSite] = useState<boolean>(!!site);
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    let live = true;
    supabase
      .from("wedding_sites")
      .select("draft_presentation")
      .eq("event_id", project.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!live) return;
        setHasSite(!!data);
        setDesign(((data?.draft_presentation as { activeTemplateId?: string } | null)?.activeTemplateId as string | undefined) ?? null);
      });
    return () => {
      live = false;
    };
  }, [project.id]);
  const designs = ready ? listAllDesigns() : [];
  const builder = `/account/events/${project.id}/site-builder${hasSite ? "/edit" : ""}`;
  return (
    <Card title="Website">
      <div className="space-y-3 text-[14px]">
        {site?.slug ? (
          <p>
            <a href={`/invite/${site.slug}`} target="_blank" rel="noreferrer" className="break-all text-[var(--acc-blue)] hover:underline">
              thersvpstudio.com/invite/{site.slug}
            </a>
            <span className="text-[var(--slate)]">{site.publishedAt ? " · live" : " · draft"}</span>
          </p>
        ) : (
          <p className="text-[var(--slate)]">No site yet. Open the builder to start one.</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <a href={builder} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 text-[14px] font-medium text-white md:min-h-[38px]">
            <i className="ri-edit-2-line" aria-hidden /> {hasSite ? "Open the builder" : "Start the site"}
          </a>
        </div>
        {hasSite ? (
          <div className="grid gap-2 sm:max-w-[420px]">
            <span className="text-[14px] font-medium text-[var(--ink)]">Design</span>
            <Select
              aria-label="Design"
              value={design ?? ""}
              disabled={busy || !ready}
              onChange={(e) => {
                const id = e.target.value;
                const def = getTemplateDefinition(id);
                if (!id || !def) return;
                setSaved(false);
                void run(async () => {
                  await studio.setSiteDesign(project.id, id, def.defaultSettings as unknown as Record<string, unknown>);
                  setDesign(id);
                  setSaved(true);
                });
              }}
            >
              {design && !designs.some((d) => d.id === design) ? <option value={design}>{design}</option> : null}
              {!design ? <option value="">Pick a design</option> : null}
              {designs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.hidden ? `${d.label} · hidden` : d.label}
                </option>
              ))}
            </Select>
            <span className="text-[12.5px] text-[var(--slate)]">{saved ? "Saved to the draft. Publish from the builder." : "Hidden designs (bespoke ones) only appear here, never in the gallery."}</span>
            <ErrorText>{error}</ErrorText>
          </div>
        ) : null}
      </div>
    </Card>
  );
}

/** No account on the project yet: who it's for, and "Send their invite" once the site is done. */
function ClientInvite({ project }: { project: Project }) {
  const [name, setName] = useState(project.client_name ?? "");
  const [email, setEmail] = useState(project.client_email ?? "");
  const [saved, setSaved] = useState({ name: project.client_name ?? "", email: project.client_email ?? "" });
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const { busy, error, run } = useAction();
  const clean = email.trim().toLowerCase();
  const valid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean);
  const changed = name.trim() !== saved.name || clean !== saved.email;
  const save = () =>
    run(async () => {
      await studio.setProjectClient(project.id, { client_name: name.trim() || null, client_email: clean || null });
      setSaved({ name: name.trim(), email: clean });
    });
  if (done) return <p className="text-[14px] font-medium text-[#2f6b2f]">{done}</p>;
  return (
    <div className="space-y-3">
      <p className="text-[var(--slate)]">Who it’s for. Nothing is sent until you press “Send their invite”, so finish their site first.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Client’s name" aria-label="Client’s name" />
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="client@email.com" aria-label="Client’s email" />
      </div>
      <EmailHint value={email} onFix={(v) => setEmail(v)} />
      <ErrorText>{error}</ErrorText>
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] text-[var(--ink)]">Send the invite to {clean}?</span>
          <PillButton
            tone="dark"
            disabled={busy}
            onClick={() =>
              run(async () => {
                if (changed) {
                  await studio.setProjectClient(project.id, { client_name: name.trim() || null, client_email: clean });
                  setSaved({ name: name.trim(), email: clean });
                }
                const r = await studio.sendClientInvite(project.id);
                setDone(r.created ? `Invite sent to ${clean}. We made their account; the email signs them in.` : `Invite sent to ${clean}. They already had an account, so the project is in it now.`);
              })
            }
          >
            Yes, send it
          </PillButton>
          <PillButton disabled={busy} onClick={() => setConfirming(false)}>
            Not yet
          </PillButton>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <PillButton tone="dark" disabled={busy || !valid} onClick={() => setConfirming(true)}>
            <i className="ri-mail-send-line" /> Send their invite
          </PillButton>
          {changed ? (
            <PillButton disabled={busy || (!!clean && !valid)} onClick={save}>
              Save
            </PillButton>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** After the invite: send it again (it signs them in; a new account's first link works once). */
function ResendInvite({ project }: { project: Project }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  if (!project.client_email) return null;
  if (state === "sent") return <span className="font-medium text-[#2f6b2f]">Sent again.</span>;
  return (
    <button
      type="button"
      className="font-medium text-[var(--acc-blue)] hover:underline disabled:opacity-50"
      disabled={state === "sending"}
      onClick={async () => {
        setState("sending");
        try {
          await studio.sendClientInvite(project.id);
          setState("sent");
        } catch {
          setState("error");
        }
      }}
    >
      {state === "error" ? "Couldn’t send. Try again" : "Send it again"}
    </button>
  );
}

function UpdateCard({ project }: { project: Project }) {
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const { busy, error, run } = useAction();
  return (
    <Card title="Post an update">
      <div className="space-y-3">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Design draft uploaded" />
        <Textarea value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Optional detail" className="!min-h-[70px]" />
      </div>
      <ErrorText>{error}</ErrorText>
      <PillButton
        tone="primary"
        className="mt-4"
        disabled={busy || !title.trim()}
        onClick={async () => {
          const ok = await run(() => studio.postUpdate(project.id, title.trim(), detail.trim() || null));
          if (ok) {
            setTitle("");
            setDetail("");
          }
        }}
      >
        Post to Recent Activity
      </PillButton>
    </Card>
  );
}

/** Drafts for the client to look at (supabase/design-proofs.sql): a link per round, newest first.
 *  Proofs come in Studio only (added for the studio, no form here: Dec 23); "Show to client" puts one
 *  on their project, then the bell emails them. */
function ProofsCard({ project }: { project: Project }) {
  const { proofs } = usePortal();
  const mine = proofs.filter((p) => p.event_id === project.id);
  const { busy, error, run } = useAction();
  // The proof being edited, with its fields as typed so far.
  const [edit, setEdit] = useState<{ id: string; title: string; url: string; note: string } | null>(null);
  const editLinkOk = !!edit && /^https:\/\/\S+$/.test(edit.url.trim());
  const icon = "grid h-11 w-11 shrink-0 place-items-center rounded-full text-[18px] text-[var(--slate)] hover:bg-black/5 hover:text-[var(--ink)]";
  return (
    <Card title="Design Proofs">
      <ul className="divide-y divide-[var(--line)]">
        {mine.map((p, i) => {
          const shown = !!p.shared_at;
          if (edit?.id === p.id) {
            return (
              <li key={p.id} className="py-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Title">
                    <Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} maxLength={120} />
                  </Field>
                  <Field label="Link" hint={editLinkOk ? undefined : "Use a link that starts with https://"}>
                    <Input type="url" value={edit.url} onChange={(e) => setEdit({ ...edit, url: e.target.value })} placeholder="https://" />
                  </Field>
                </div>
                <div className="mt-3">
                  <Field label="Note (optional)">
                    <Input value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} maxLength={500} />
                  </Field>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <PillButton
                    tone="primary"
                    disabled={busy || !edit.title.trim() || !editLinkOk}
                    onClick={async () => {
                      const ok = await run(() => studio.updateProof(p.id, { title: edit.title.trim(), url: edit.url.trim(), note: edit.note.trim() || null }));
                      if (ok) setEdit(null);
                    }}
                  >
                    Save
                  </PillButton>
                  <PillButton disabled={busy} onClick={() => setEdit(null)}>
                    Cancel
                  </PillButton>
                </div>
              </li>
            );
          }
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-4">
              {/* version badge · title + status · the note · date and link; buttons on the right (under, on a phone) */}
              <span className="flex min-w-0 flex-1 basis-[260px] items-start gap-3">
                <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[13px] font-semibold ${shown ? "bg-[#ecfbcc] text-[#3d5a12]" : "bg-[var(--paper)] text-[var(--slate)]"}`}>
                  {proofVersion(p.title, mine.length - i)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="break-words text-[15px] font-semibold text-[var(--ink)]">{proofName(p.title)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${shown ? "bg-[#ecfbcc] text-[#3d5a12]" : "bg-[#ececec] text-[#55556a]"}`}>
                      {shown ? "Client can see" : "Studio only"}
                    </span>
                  </span>
                  {p.note ? <span className="mt-0.5 block break-words text-[14px] text-[var(--ink)]/80">{p.note}</span> : null}
                  <span className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[12px] text-[var(--slate)]">
                    <span>{shown ? `Shown ${formatDate(p.shared_at)}` : `Added ${formatDate(p.created_at)}`}</span>
                    <span aria-hidden>·</span>
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate hover:text-[var(--ink)] hover:underline">
                      {p.url.replace(/^https:\/\//, "")}
                    </a>
                  </span>
                </span>
              </span>
              <span className="flex shrink-0 items-center">
                <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${p.title}`} title="Open" className={icon}>
                  <i className="ri-external-link-line" />
                </a>
                <button
                  onClick={() => setEdit({ id: p.id, title: p.title, url: p.url, note: p.note ?? "" })}
                  aria-label={`Edit ${p.title}`}
                  title="Edit"
                  className={icon}
                >
                  <i className="ri-pencil-line" />
                </button>
                {shown ? (
                  <>
                    {/* Tell them: Recent Activity + the project-update email. */}
                    <button
                      onClick={() => window.confirm(`Email the client about “${p.title}” now?\n\nIt also goes in their Recent Activity.`) && run(() => studio.tellProof(p))}
                      aria-label={`Email the client about ${p.title}`}
                      title="Email the client about it"
                      className={icon}
                    >
                      <i className="ri-notification-3-line" />
                    </button>
                    <PillButton
                      className="ml-1"
                      disabled={busy}
                      onClick={() => window.confirm(`Hide “${p.title}” from the client?\n\nIt goes back to Studio only.`) && run(() => studio.showProof(p.id, false))}
                    >
                      Hide
                    </PillButton>
                  </>
                ) : (
                  <PillButton
                    tone="dark"
                    className="ml-1"
                    disabled={busy}
                    onClick={() => window.confirm(`Show “${p.title}” to the client?\n\nIt appears on their project. No email yet: use the bell when you want to tell them.`) && run(() => studio.showProof(p.id, true))}
                  >
                    Show to client
                  </PillButton>
                )}
                <button
                  onClick={() => window.confirm(`Delete the proof “${p.title}”?`) && run(() => studio.deleteProof(p.id))}
                  aria-label={`Delete ${p.title}`}
                  title="Delete"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[18px] text-[var(--slate)] hover:bg-black/5 hover:text-[#c2412d]"
                >
                  <i className="ri-delete-bin-line" />
                </button>
              </span>
            </li>
          );
        })}
        {!mine.length ? <li className="py-2 text-[14px] text-[var(--slate)]">No proofs yet.</li> : null}
      </ul>
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}

function TasksCard({ project }: { project: Project }) {
  const { tasks } = usePortal();
  const mine = tasks.filter((t) => t.event_id === project.id);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const { busy, error, run } = useAction();
  return (
    <Card title="Client tasks">
      <ul className="divide-y divide-[var(--line)]">
        {mine.map((t) => (
          <li key={t.id} className="flex items-center gap-1 py-1">
            <label className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={!!t.done_at}
                onChange={(e) => run(() => studio.setTask(t.id, { done_at: e.target.checked ? new Date().toISOString() : null }))}
                className="h-5 w-5 shrink-0 accent-[var(--acc-green)] md:h-4 md:w-4"
              />
              <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-3">
                <span className={`block break-words text-[15px] sm:flex-1 md:text-[14px] ${t.done_at ? "text-[var(--slate)] line-through" : "text-[var(--ink)]"}`}>{t.title}</span>
                {t.due_date ? <span className="block text-[13px] text-[var(--slate)] sm:shrink-0 md:text-[12px]">Due {formatDate(t.due_date)}</span> : null}
              </span>
            </label>
            <button onClick={() => window.confirm(`Delete the task “${t.title}”?`) && run(() => studio.deleteTask(t.id))} aria-label={`Delete ${t.title}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[18px] text-[var(--slate)] hover:bg-black/5 hover:text-[#c2412d]">
              <i className="ri-delete-bin-line" />
            </button>
          </li>
        ))}
        {!mine.length ? <li className="py-2 text-[14px] text-[var(--slate)]">No tasks yet.</li> : null}
      </ul>
      <div className="mt-4 grid gap-2 md:grid-cols-[1fr_170px_auto]">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Review guest list" />
        <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        <PillButton
          tone="dark"
          disabled={busy || !title.trim()}
          onClick={async () => {
            const ok = await run(() => studio.addTask(project.id, title.trim(), due || null));
            if (ok) {
              setTitle("");
              setDue("");
            }
          }}
        >
          Add task
        </PillButton>
      </div>
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}

function InvoicesCard({ project }: { project: Project }) {
  const { invoices } = usePortal();
  const mine = invoices.filter((i) => i.event_id === project.id);
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const [notes, setNotes] = useState("");
  const { busy, error, run } = useAction();
  // 10% off a client's first booking, or for a partner referral (supabase/discounts.sql) — never both.
  const [deal, setDeal] = useState<Awaited<ReturnType<typeof studio.loadBookingDiscount>>>(null);
  const [dealApplied, setDealApplied] = useState(false);
  useEffect(() => {
    studio.loadBookingDiscount(project.id).then(setDeal);
  }, [project.id, mine.length]);
  const dealLine = deal?.reason === "partner" ? `${deal.pct}% referral discount (${deal.partnerCode})` : `${deal?.pct ?? 0}% first-booking discount`;
  const takeDeal = () => {
    const n = Number(amount);
    if (!deal || !(n > 0)) return;
    const off = Math.round(n * deal.pct) / 100;
    setAmount(String(Math.round((n - off) * 100) / 100));
    setNotes((t) => `${t.trim() ? `${t.trim()}\n` : ""}Includes ${dealLine}: ${formatMoney(off)} off ${formatMoney(n)}.`);
    setDealApplied(true);
  };

  return (
    <Card title="Invoices">
      <ul className="divide-y divide-[var(--line)]">
        {mine.map((inv) => (
          <li key={inv.id} className="flex flex-wrap items-center gap-2 py-3 sm:gap-3">
            <span className="min-w-0 basis-full sm:basis-0 sm:flex-1">
              <span className="block break-words text-[15px] text-[var(--ink)] md:text-[14px]">{inv.description}</span>
              <span className="block text-[13px] text-[var(--slate)] md:text-[12px]">
                {inv.number} · {formatMoney(inv.amount)} · {invoiceSummary(inv)}
              </span>
            </span>
            <InvoicePill invoice={inv} />
            <InvoiceActions inv={inv} />
          </li>
        ))}
        {!mine.length ? <li className="py-2 text-[14px] text-[var(--slate)]">No invoices yet.</li> : null}
      </ul>

      <div className="mt-5 rounded-2xl bg-[var(--paper)] p-4">
        <p className="mb-3 text-[14px] font-semibold text-[var(--ink)]">New invoice</p>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Description"><Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="e.g. Wedding Website — 60% deposit" /></Field>
          <Field label="Amount (₱)"><Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label="Due date"><Input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        </div>
        {deal && deal.pct > 0 && deal.reason && !mine.some((i) => i.status === "paid") ? (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-3 text-[14px]">
            <p className="min-w-0 flex-1 text-[var(--ink)]">
              {deal.reason === "partner" ? `Referred by partner ${deal.partnerCode}: ` : "First booking: "}this client gets <strong>{deal.pct}% off</strong>. Take it off the package total once (e.g. on the first invoice).
            </p>
            <PillButton onClick={takeDeal} disabled={dealApplied || !(Number(amount) > 0)}>
              {dealApplied ? "Applied" : `Take ${deal.pct}% off`}
            </PillButton>
          </div>
        ) : null}
        <div className="mt-3">
          <Field label="Notes (optional, shown on the invoice)"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="!min-h-[60px]" /></Field>
        </div>
        <ErrorText>{error}</ErrorText>
        <PillButton
          tone="primary"
          className="mt-4"
          disabled={busy || !desc.trim() || !(Number(amount) > 0)}
          onClick={async () => {
            if (!window.confirm(`Send this invoice to the client?\n\n${desc.trim()} — ${formatMoney(Number(amount))}${due ? `, due ${formatDate(due)}` : ", due now"}\n\nThey’ll get an email with a Pay now button.`)) return;
            const ok = await run(() =>
              studio.createInvoice({ event_id: project.id, description: desc.trim(), amount: Number(amount), due_date: due || null, payment_url: null, notes: notes.trim() || null }),
            );
            if (ok) {
              setDesc("");
              setAmount("");
              setDue("");
              setNotes("");
              setDealApplied(false);
            }
          }}
        >
          Send invoice to client
        </PillButton>
      </div>
    </Card>
  );
}
