import type { Wish } from "@/pages/tools/bunot/api";
import type { SaveTheDate } from "@/pages/wedding-sites/content/saveTheDate";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { notify } from "@/pages/account/portal/api";
import type { InvoiceStatus, PersonLite, Project } from "@/pages/account/portal/types";

// Staff-only writes. RLS lets these through only when profiles.is_staff
// is true (see supabase/client-dashboard-schema.sql).

const must = <T,>(r: { data: T; error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};

export type ProjectPatch = Partial<
  Pick<Project, "name" | "event_date" | "event_type" | "project_status" | "services" | "progress" | "next_step" | "next_step_due" | "next_step_owner" | "cover_image_url" | "site_url">
>;

export async function updateProject(id: string, patch: ProjectPatch, announce?: string) {
  must(await supabase.from("events").update(patch).eq("id", id));
  if (announce) {
    must(await supabase.from("project_activity").insert({ event_id: id, kind: "status", title: announce }));
    notify({ kind: "project_update", eventId: id, title: announce });
  }
}

export async function createProject(input: { name: string; event_type: string; event_date: string | null; services: string[]; partner_code?: string | null; client_name?: string | null; client_email?: string | null }) {
  const row = must(
    await supabase
      .from("events")
      .insert({ ...input, owner_id: null, table_name: null, project_status: "in_progress", progress: 0, managed_by_studio: true })
      .select("id")
      .single(),
  );
  return (row as { id: string }).id;
}

export async function postUpdate(eventId: string, title: string, detail: string | null) {
  must(await supabase.from("project_activity").insert({ event_id: eventId, kind: "update", title, detail }));
  must(await supabase.from("events").update({ updated_at: new Date().toISOString() }).eq("id", eventId));
  notify({ kind: "project_update", eventId, title, detail });
}

export async function addTask(eventId: string, title: string, due: string | null) {
  must(await supabase.from("project_tasks").insert({ event_id: eventId, title, due_date: due }));
  // "Due October 30", not the raw date.
  const dueWords = due ? new Date(`${due}T12:00:00+08:00`).toLocaleDateString("en-PH", { month: "long", day: "numeric", timeZone: "Asia/Manila" }) : null;
  notify({ kind: "project_update", eventId, title: `New task: ${title}`, detail: dueWords ? `Due ${dueWords}` : null });
}

/** Design proofs (supabase/design-proofs.sql) come in Studio only. Put a proof on the client's project (or take it back to Studio only). No email. */
export async function showProof(id: string, show: boolean) {
  must(await supabase.from("project_proofs").update({ shared_at: show ? new Date().toISOString() : null }).eq("id", id));
}

/** Fix a proof's title, link or note (where it is, Studio only or shown, doesn't change). */
export async function updateProof(id: string, patch: { title: string; url: string; note: string | null }) {
  must(await supabase.from("project_proofs").update(patch).eq("id", id));
}

/** Let the client know about a proof they can see: Recent Activity + the project-update email. */
export async function tellProof(p: { event_id: string; title: string; note: string | null }) {
  must(await supabase.from("project_activity").insert({ event_id: p.event_id, kind: "file", title: "New design proof", detail: p.title }));
  must(await supabase.from("events").update({ updated_at: new Date().toISOString() }).eq("id", p.event_id));
  notify({ kind: "project_update", eventId: p.event_id, title: `New design proof: ${p.title}`, detail: p.note ?? "Open your event to see it." });
}

export async function deleteProof(id: string) {
  must(await supabase.from("project_proofs").delete().eq("id", id));
}

export async function setTask(id: string, patch: { done_at?: string | null; title?: string; due_date?: string | null }) {
  must(await supabase.from("project_tasks").update(patch).eq("id", id));
}

export async function deleteTask(id: string) {
  must(await supabase.from("project_tasks").delete().eq("id", id));
}

export async function createInvoice(input: {
  event_id: string;
  description: string;
  amount: number;
  due_date: string | null;
  payment_url: string | null;
  notes: string | null;
}) {
  const row = must(await supabase.from("invoices").insert(input).select("id").single()) as { id: string };
  notify({ kind: "invoice", invoiceId: row.id });
}

export async function setInvoiceStatus(id: string, status: InvoiceStatus) {
  must(await supabase.from("invoices").update({ status, paid_at: status === "paid" ? new Date().toISOString() : null }).eq("id", id));
  if (status === "paid") notify({ kind: "payment", invoiceId: id });
}

/** A payment made outside PayMongo (bank transfer, cash…): the date it arrived, how, and an optional receipt email. */
export async function recordPayment(id: string, p: { paidOn: string; method: string; reference: string; sendReceipt: boolean }) {
  must(
    await supabase
      .from("invoices")
      .update({ status: "paid", paid_at: p.paidOn ? `${p.paidOn}T12:00:00+08:00` : new Date().toISOString(), paid_method: p.method || null, paid_reference: p.reference.trim() || null })
      .eq("id", id),
  );
  if (p.sendReceipt) notify({ kind: "payment", invoiceId: id });
}

/** Undo "paid" (it was a mistake). Optionally tell the client, with a note. */
export async function markInvoiceUnpaid(id: string, tell: boolean, note: string) {
  must(await supabase.from("invoices").update({ status: "open", paid_at: null, paid_method: null, paid_reference: null }).eq("id", id));
  if (tell) notify({ kind: "invoice_unpaid", invoiceId: id, note });
}

/** Cancel an invoice. Optionally tell the client, with a note. */
export async function voidInvoice(id: string, tell: boolean, note: string) {
  must(await supabase.from("invoices").update({ status: "void" }).eq("id", id));
  if (tell) notify({ kind: "invoice_void", invoiceId: id, note });
}

/** Fix an unpaid invoice (typo in the amount, new due date…). The client sees the change on their invoice. */
export async function updateInvoice(id: string, patch: { description: string; amount: number; due_date: string | null; notes: string | null }) {
  must(await supabase.from("invoices").update(patch).eq("id", id).eq("status", "open"));
}

/** Email the client a reminder (also records when, for "Last reminded"). */
export async function sendInvoiceReminder(id: string) {
  await notify({ kind: "invoice_reminder", invoiceId: id });
}

export async function setInvoicePaymentUrl(id: string, url: string | null) {
  must(await supabase.from("invoices").update({ payment_url: url }).eq("id", id));
}

/** Who a studio project is for (before they have an account). */
export async function setProjectClient(eventId: string, client: { client_name: string | null; client_email: string | null }) {
  must(await supabase.from("events").update(client).eq("id", eventId));
}

/** "Send their invite": makes the client's account if needed, makes them the owner, and emails a
 *  link that signs them in (api/notify.ts, kind client_invite). Resolves to what happened. */
export async function sendClientInvite(eventId: string) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify({ kind: "client_invite", eventId }),
  });
  const out = (await res.json().catch(() => ({}))) as { error?: string; created?: boolean };
  if (!res.ok) throw new Error(out.error ?? "Couldn’t send the invite.");
  return { created: !!out.created };
}

/** Put a studio project's site on a design (hidden bespoke ones included): the draft only. */
export async function setSiteDesign(eventId: string, templateId: string, defaults: Record<string, unknown>) {
  const { data, error } = await supabase.from("wedding_sites").select("draft_presentation").eq("event_id", eventId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Open the builder once first, so the site exists.");
  const pres = (data.draft_presentation ?? {}) as { activeTemplateId?: string; byTemplate?: Record<string, unknown> };
  const byTemplate = { ...(pres.byTemplate ?? {}) };
  if (!byTemplate[templateId]) byTemplate[templateId] = defaults;
  must(await supabase.from("wedding_sites").update({ draft_presentation: { ...pres, activeTemplateId: templateId, byTemplate }, updated_at: new Date().toISOString() }).eq("event_id", eventId));
}

/** Email a client their invite code with step-by-step instructions. */
export async function emailInviteCode(eventId: string, code: string, email: string) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify({ kind: "invite_code", eventId, code, email }),
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Couldn’t send the email.");
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export type CodeRole = "owner" | "cohost" | "coordinator";
export type InviteCode = { code: string; used_at: string | null; role?: CodeRole | null };

/** A one-time code. `role` (coordinator-mode.sql) says who it's for: the couple (owner), a
 *  co-host, or a coordinator, who never becomes the owner. */
export async function createInviteCode(eventId: string, role: CodeRole = "owner") {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const code = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
  must(await supabase.from("invite_codes").insert({ code, event_id: eventId, role }));
  return code;
}

export async function loadInviteCodes(eventId: string) {
  const r = await supabase.from("invite_codes").select("code, used_at, role").eq("event_id", eventId);
  return (r.data ?? []) as InviteCode[];
}

export async function loadClients(projects: Project[]) {
  const ids = projects.map((p) => p.id);
  if (!ids.length) return { owners: {} as Record<string, PersonLite>, members: {} as Record<string, PersonLite[]> };
  const ownerIds = [...new Set(projects.map((p) => p.owner_id).filter(Boolean))] as string[];
  const [{ data: owners }, { data: members }] = await Promise.all([
    ownerIds.length ? supabase.from("profiles").select("id, full_name, email, avatar_url, is_staff").in("id", ownerIds) : { data: [] },
    supabase.from("event_members").select("event_id, role, profiles(id, full_name, email, avatar_url, is_staff)").in("event_id", ids),
  ]);
  const ownerMap: Record<string, PersonLite> = {};
  for (const o of owners ?? []) ownerMap[o.id] = o as PersonLite;
  const byProject: Record<string, PersonLite> = {};
  for (const p of projects) if (p.owner_id && ownerMap[p.owner_id]) byProject[p.id] = ownerMap[p.owner_id];
  const memberMap: Record<string, PersonLite[]> = {};
  for (const m of members ?? []) {
    const person = m.profiles as unknown as PersonLite | null;
    if (person) (memberMap[m.event_id as string] ??= []).push({ ...person, role: m.role as string });
  }
  return { owners: byProject, members: memberMap };
}

export async function uploadCover(eventId: string, file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${eventId}/cover-${Date.now()}.${ext}`;
  must(await supabase.storage.from("project-covers").upload(path, file, { contentType: file.type, upsert: true }));
  return supabase.storage.from("project-covers").getPublicUrl(path).data.publicUrl;
}

/** Every row of a query, 1,000 at a time (Supabase returns at most 1,000 per request,
 *  which would otherwise cut lists off silently once there are more). */
async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>, max = 20_000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < max; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error || !data) break;
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out;
}

/** Every client account (non-staff), newest first. */
export async function loadClientDirectory() {
  const data = await allRows((from, to) =>
    supabase
      .from("profiles")
      .select("id, full_name, email, phone, location, avatar_url, created_at")
      .eq("is_staff", false)
      .order("created_at", { ascending: false })
      .range(from, to),
  );
  return (data ?? []) as {
    id: string;
    full_name: string | null;
    email: string | null;
    phone: string | null;
    location: string | null;
    avatar_url: string | null;
    created_at: string;
  }[];
}

// ---------------------------------------------------------------------------
// Team & roles (supabase/team-roles.sql). Role changes only happen through
// the database's team functions, which check that the owner is asking.

export type StaffRole = "owner" | "admin";
export type TeamMember = { id: string; full_name: string | null; email: string | null; avatar_url: string | null; staff_role: StaffRole; created_at: string };
export type StaffInvite = { id: string; email: string; role: "admin"; created_at: string; last_sent_at: string };
export type TeamEvent = { id: string; email: string | null; action: string; from_role: string | null; to_role: string | null; actor_id: string | null; created_at: string };

/** The team, pending invites and recent changes. `ready: false` = team-roles.sql hasn't been run. */
export async function loadTeam(myId: string) {
  const [members, invites, events] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, avatar_url, staff_role, created_at").not("staff_role", "is", null),
    supabase.from("staff_invites").select("id, email, role, created_at, last_sent_at").is("accepted_at", null).is("cancelled_at", null).order("created_at", { ascending: false }),
    supabase.from("staff_role_events").select("id, email, action, from_role, to_role, actor_id, created_at").order("created_at", { ascending: false }).limit(20),
  ]);
  if (members.error) return { ready: false as const, error: members.error.message };
  const team = ((members.data ?? []) as TeamMember[]).sort((a, b) => (a.staff_role === b.staff_role ? (a.full_name ?? a.email ?? "").localeCompare(b.full_name ?? b.email ?? "") : a.staff_role === "owner" ? -1 : 1));
  return {
    ready: true as const,
    team,
    myRole: team.find((m) => m.id === myId)?.staff_role ?? null,
    invites: (invites.data ?? []) as StaffInvite[],
    events: (events.data ?? []) as TeamEvent[],
  };
}

/** Add an admin by email: added now if they have an account, otherwise invited (and emailed). */
export async function inviteAdmin(email: string) {
  const out = must(await supabase.rpc("invite_admin", { p_email: email })) as { status: "added" | "invited"; profile_id?: string; invite_id?: string; resent?: boolean };
  notify(out.status === "added" ? { kind: "staff_added", profileId: out.profile_id } : { kind: "staff_invite", inviteId: out.invite_id });
  return out;
}

export async function resendStaffInvite(email: string) {
  return inviteAdmin(email);
}

export async function cancelStaffInvite(id: string) {
  must(await supabase.rpc("cancel_staff_invite", { p_invite: id }));
}

export async function removeAdmin(profileId: string) {
  must(await supabase.rpc("remove_admin", { p_profile: profileId }));
}

export async function transferOwnership(profileId: string) {
  must(await supabase.rpc("transfer_ownership", { p_profile: profileId }));
}

// ---------------------------------------------------------------------------
// Support saved replies (supabase/support-team-tools.sql). Staff only.

export type SavedReply = { id: string; title: string; body: string; updated_at: string };

export async function loadSavedReplies() {
  const { data, error } = await supabase.from("support_saved_replies").select("id, title, body, updated_at").order("title");
  if (error) return [] as SavedReply[];
  return (data ?? []) as SavedReply[];
}

export async function saveSavedReply(reply: { id?: string; title: string; body: string }) {
  const row = { title: reply.title.trim(), body: reply.body.trim(), updated_at: new Date().toISOString() };
  if (reply.id) must(await supabase.from("support_saved_replies").update(row).eq("id", reply.id));
  else {
    const { data } = await supabase.auth.getUser();
    must(await supabase.from("support_saved_replies").insert({ ...row, created_by: data.user?.id ?? null }));
  }
}

export async function deleteSavedReply(id: string) {
  must(await supabase.from("support_saved_replies").delete().eq("id", id));
}

// ---------------------------------------------------------------------------
// Support: holidays (business-hours clock) and the daily job's heartbeat
// (supabase/support-lifecycle.sql).

export type Holiday = { day: string; name: string };

let holidayCache: Holiday[] | null = null;
const holidayListeners = new Set<(h: Holiday[]) => void>();

export async function loadHolidays(force = false) {
  if (holidayCache && !force) return holidayCache;
  const { data, error } = await supabase.from("support_holidays").select("day, name").order("day");
  holidayCache = error ? [] : ((data ?? []) as Holiday[]);
  holidayListeners.forEach((fn) => fn(holidayCache!));
  return holidayCache;
}

/** Holiday days as a Set, for the reply clock. Shared by every Studio page; reloads after edits. */
export function useHolidays() {
  const [list, setList] = useState<Holiday[]>(holidayCache ?? []);
  useEffect(() => {
    holidayListeners.add(setList);
    loadHolidays().then(setList);
    return () => void holidayListeners.delete(setList);
  }, []);
  const days = useMemo(() => new Set(list.map((h) => h.day)), [list]);
  return { list, days };
}

export async function saveHoliday(h: Holiday) {
  must(await supabase.from("support_holidays").upsert({ day: h.day, name: h.name.trim() }));
  await loadHolidays(true);
}

export async function deleteHoliday(day: string) {
  must(await supabase.from("support_holidays").delete().eq("day", day));
  await loadHolidays(true);
}

export type JobRun = { job: string; last_run_at: string; details: { reminders?: number; closed?: number; digest?: boolean; followups?: number; errors?: string[] } | null };

// ---------------------------------------------------------------------------
// Payments to confirm (supabase/paypal-manual-payments.sql): a customer paid by QR
// (GCash / Maya / bank) and sent the reference, or PayPal is holding one for review.

export type PaymentToConfirm = {
  id: string;
  amount_centavos: number;
  description: string | null;
  method: string | null;
  provider: string | null;
  provider_ref: string | null;
  claimed_at: string | null;
  payer: { full_name: string | null; email: string | null } | null;
};

export async function loadPaymentsToConfirm() {
  const { data } = await supabase
    .from("payments")
    .select("id, amount_centavos, description, method, provider, provider_ref, claimed_at, payer:profiles!payments_profile_id_fkey(full_name, email)")
    .eq("status", "reviewing")
    .order("claimed_at", { ascending: true });
  return (data ?? []) as unknown as PaymentToConfirm[];
}

/** The money arrived (confirm → receipt + delivery) or it didn't (reject → "we couldn't find it" email). */
export async function decidePayment(paymentId: string, decision: "confirm" | "reject") {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(`/api/pay-checkout?op=manual-${decision}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify({ paymentId }),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(json.error ?? "That didn’t work. Try again.");
}

export async function loadJobRun(job = "support-daily") {
  const { data } = await supabase.from("support_job_runs").select("job, last_run_at, details").eq("job", job).maybeSingle();
  return (data ?? null) as JobRun | null;
}

// ---------------------------------------------------------------------------
// Support: email replies (supabase/support-email-replies.sql)

export type InboundEmail = {
  email_id: string;
  received_at: string | null;
  created_at: string;
  from_address: string | null;
  subject: string | null;
  outcome: "processing" | "posted" | "new_request" | "note" | "unmatched" | "ignored" | "error" | "lead_reply";
  reason: string | null;
  thread_id: string | null;
};

export async function loadInboundEmails(limit = 15) {
  const { data, error } = await supabase
    .from("support_inbound_emails")
    .select("email_id, received_at, created_at, from_address, subject, outcome, reason, thread_id")
    .order("created_at", { ascending: false })
    .limit(limit);
  return error ? null : ((data ?? []) as InboundEmail[]);
}

/** Move one customer message into a new request; returns the new request's id. */
export async function splitSupportMessage(messageId: string) {
  return must(await supabase.rpc("support_split_message", { p_message: messageId })) as string;
}

/** A new email reply address for a request — the old one stops working. */
export async function rotateReplyKey(threadId: string) {
  return must(await supabase.rpc("support_rotate_reply_key", { p_thread: threadId })) as string;
}

// ---------------------------------------------------------------------------
// DIY website prices (supabase/payments.sql). 0 = free to publish.

export type SitePrices = { free: number; premium: number };

export async function loadSitePrices(): Promise<SitePrices | null> {
  const { data, error } = await supabase.from("site_prices").select("tier, amount");
  if (error) return null;
  const by = Object.fromEntries((data ?? []).map((r) => [r.tier, Number(r.amount)]));
  return { free: by.free ?? 0, premium: by.premium ?? 0 };
}

export async function saveSitePrices(p: SitePrices) {
  const now = new Date().toISOString();
  must(await supabase.from("site_prices").upsert([{ tier: "free", amount: p.free, updated_at: now }, { tier: "premium", amount: p.premium, updated_at: now }]));
}

// ---------------------------------------------------------------------------
// Leads: every inquiry-form submission (supabase/hardening.sql → enquiries).

export type LeadStatus = "new" | "contacted" | "converted" | "archived" | "spam";
export type Lead = {
  id: string;
  form: "project-inquiry" | "partner-inquiry" | "faq-question" | string;
  name: string | null;
  email: string | null;
  phone: string | null;
  values: Record<string, string | string[]>;
  attachments: string[];
  /** links to the attached files on R2 (supabase/lead-files.sql); older leads have none */
  files?: string[];
  status: LeadStatus;
  event_id: string | null;
  created_at: string;
  // follow-ups (supabase/lead-followups.sql; when: api/_lib/lead-followup-plan.ts)
  replies_tracked?: boolean;
  replied_at?: string | null;
  followups_stopped?: string | null;
  enquiry_followups?: { step: number; sent_at: string }[];
};

const LEAD_COLS = "id, form, name, email, phone, values, attachments, status, event_id, created_at";
export async function loadLeads() {
  const q = (cols: string) => supabase.from("enquiries").select(cols).order("created_at", { ascending: false }).limit(300);
  const full = `${LEAD_COLS}, replies_tracked, replied_at, followups_stopped, enquiry_followups(step, sent_at)`;
  let { data, error } = await q(`${full}, files`);
  if (error) ({ data, error } = await q(full)); // before lead-files.sql
  if (error) ({ data, error } = await q(LEAD_COLS)); // before lead-followups.sql
  return error ? null : ((data ?? []) as unknown as Lead[]);
}

/** They wrote back some other way (phone, Instagram): no more follow-ups. */
export async function markLeadReplied(id: string) {
  must(await supabase.from("enquiries").update({ replied_at: new Date().toISOString() }).eq("id", id));
  await supabase.from("enquiries").update({ followups_stopped: "replied" }).eq("id", id).is("followups_stopped", null);
}
export async function stopLeadFollowups(id: string) {
  must(await supabase.from("enquiries").update({ followups_stopped: "stopped" }).eq("id", id));
}

/** For partner applications: whether each applicant already has an account, uses the
 *  Coordinator desk, and how many client events they've set up (lowercased email → what we know). */
export type Applicant = { account: boolean; coordinator: boolean; clients: number };
export async function applicantAccounts(emails: string[]): Promise<Record<string, Applicant>> {
  const list = [...new Set(emails.filter(Boolean).map((e) => e.toLowerCase()))];
  if (!list.length) return {};
  const { data: people } = await supabase.from("profiles").select("id, email, is_coordinator").in("email", list);
  const rows = (people ?? []) as { id: string; email: string; is_coordinator: boolean | null }[];
  const ids = rows.map((r) => r.id);
  // Their clients: events they set up for a client, and events a couple brought them onto as coordinator.
  const [{ data: evs }, { data: helping }] = rows.length
    ? await Promise.all([
        supabase.from("events").select("id, client_of").in("client_of", ids).is("deleted_at", null),
        supabase.from("event_members").select("event_id, profile_id").in("profile_id", ids).eq("role", "coordinator"),
      ])
    : [{ data: [] }, { data: [] }];
  const per = new Map<string, Set<string>>();
  const add = (who: string, ev: string) => per.set(who, (per.get(who) ?? new Set()).add(ev));
  for (const e of (evs ?? []) as { id: string; client_of: string }[]) add(e.client_of, e.id);
  for (const m of (helping ?? []) as { event_id: string; profile_id: string }[]) add(m.profile_id, m.event_id);
  const clients = new Map([...per].map(([k, v]) => [k, v.size]));
  const out: Record<string, Applicant> = {};
  for (const e of list) out[e] = { account: false, coordinator: false, clients: 0 };
  for (const r of rows) {
    const n = clients.get(r.id) ?? 0;
    out[r.email.toLowerCase()] = { account: true, coordinator: n > 0, clients: n };
  }
  return out;
}

export async function countNewLeads() {
  const { count } = await supabase.from("enquiries").select("id", { count: "exact", head: true }).eq("status", "new");
  return count ?? 0;
}

/** Free sites as advertising: signups their "Make your own" links brought in (last 30 days),
 *  and RSVP emails sent in the last 24 hours (rsvp_email_log, a count only: nothing is capped). */
export type FreeSiteStats = { signups: number; viaSite: number; viaEmail: number; topSites: { slug: string; count: number }[]; rsvpEmails24h: number };
export async function loadFreeSiteStats(): Promise<FreeSiteStats | null> {
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [refs, emails] = await Promise.all([
    supabase.from("profiles").select("referred_by, referred_via").not("referred_by", "is", null).gte("created_at", since).limit(5000),
    supabase.from("rsvp_email_log").select("recipients").gte("sent_at", new Date(Date.now() - 86_400_000).toISOString()).limit(10000),
  ]);
  if (refs.error || emails.error) return null; // free-premium.sql not run yet
  const rows = (refs.data ?? []) as { referred_by: string; referred_via: string | null }[];
  const bySite = new Map<string, number>();
  for (const r of rows) bySite.set(r.referred_by, (bySite.get(r.referred_by) ?? 0) + 1);
  return {
    signups: rows.length,
    viaSite: rows.filter((r) => r.referred_via !== "email").length,
    viaEmail: rows.filter((r) => r.referred_via === "email").length,
    topSites: [...bySite].map(([slug, count]) => ({ slug, count })).sort((a, b) => b.count - a.count).slice(0, 5),
    rsvpEmails24h: (emails.data ?? []).reduce((n, e) => n + (e.recipients as number), 0),
  };
}

/** Projects deleted in the last 30 days (after that the daily job removes them for good). */
export type DeletedProject = { id: string; name: string; deleted_at: string; managed_by_studio: boolean };
export async function loadDeletedProjects(): Promise<DeletedProject[]> {
  const { data } = await supabase.from("events").select("id, name, deleted_at, managed_by_studio").not("deleted_at", "is", null).order("deleted_at", { ascending: false });
  return (data ?? []) as DeletedProject[];
}
export async function restoreProject(id: string) {
  const { error } = await supabase.rpc("restore_project", { p_event: id });
  if (error) throw new Error(/RESTORE_WINDOW_PASSED/.test(error.message) ? "It’s been more than 30 days since this project was deleted, so it can’t be restored." : "Couldn’t restore the project — please try again.");
}

export type LeadReply = { id: string; enquiry_id: string; sender_name: string | null; subject: string; body: string; created_at: string; tracked?: boolean };

/** A chat message we sent a lead from our own app (Viber, SMS, Instagram), logged in Studio
 *  (supabase/lead-messages.sql). */
export type LeadChannel = "viber" | "sms" | "instagram";
export type LeadMessage = { id: string; enquiry_id: string; channel: LeadChannel; body: string; sender_name: string | null; created_at: string };
/** Per lead. Empty until lead-messages.sql is run. */
export async function loadLeadMessages(): Promise<Record<string, LeadMessage[]>> {
  const { data, error } = await supabase.from("enquiry_messages").select("id, enquiry_id, channel, body, sender_name, created_at").order("created_at").limit(1000);
  const out: Record<string, LeadMessage[]> = {};
  for (const m of error ? [] : ((data ?? []) as LeadMessage[])) (out[m.enquiry_id] ??= []).push(m);
  return out;
}
/** Log a chat message as sent; a New lead becomes Contacted. */
export async function logLeadMessage(lead: Pick<Lead, "id" | "status">, m: { channel: LeadChannel; body: string; sender_name: string }) {
  must(await supabase.from("enquiry_messages").insert({ enquiry_id: lead.id, ...m }));
  if (lead.status === "new") await setLeadStatus(lead.id, "contacted");
}

/** Replies sent from Studio, per lead (supabase/lead-replies.sql). Empty until that's run. */
export async function loadLeadReplies(): Promise<Record<string, LeadReply[]>> {
  const q = (cols: string) => supabase.from("enquiry_replies").select(cols).order("created_at").limit(1000);
  let { data, error } = await q("id, enquiry_id, sender_name, subject, body, created_at, tracked");
  if (error) ({ data, error } = await q("id, enquiry_id, sender_name, subject, body, created_at")); // before lead-followups.sql
  const out: Record<string, LeadReply[]> = {};
  for (const r of error ? [] : ((data ?? []) as unknown as LeadReply[])) (out[r.enquiry_id] ??= []).push(r);
  return out;
}

/** The branded reply (api/notify.ts → lead_reply). `preview` returns the email's HTML instead of sending. */
export async function sendLeadReply(o: { enquiryId: string; subject: string; message: string; preview?: boolean }): Promise<{ html?: string }> {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify({ kind: "lead_reply", ...o }),
  }).catch(() => null);
  const out = (await res?.json().catch(() => ({}))) as { html?: string; error?: string } | undefined;
  if (!res?.ok) throw new Error(out?.error ?? "Couldn’t reach us. Check your connection and try again.");
  return out ?? {};
}

export async function setLeadStatus(id: string, status: LeadStatus, eventId?: string) {
  must(await supabase.from("enquiries").update({ status, ...(eventId ? { event_id: eventId } : {}) }).eq("id", id));
}

// ---------------------------------------------------------------------------
// DIY websites (events customers made themselves — managed_by_studio = false)

export type DiySite = { slug: string | null; template: string | null; published_at: string | null; rsvps: number; paid: number };

export async function loadDiySites(eventIds: string[]) {
  const out: Record<string, DiySite> = {};
  if (!eventIds.length) return out;
  // Long id lists are split: one request with hundreds of ids is too long a URL.
  if (eventIds.length > 150) {
    for (let i = 0; i < eventIds.length; i += 150) Object.assign(out, await loadDiySites(eventIds.slice(i, i + 150)));
    return out;
  }
  const [{ data: sites }, { data: rsvps }, { data: pays }] = await Promise.all([
    supabase.from("wedding_sites").select("event_id, slug, published_at, draft_presentation").in("event_id", eventIds),
    allRows<{ event_id: string }>((from, to) => supabase.from("rsvps").select("event_id").in("event_id", eventIds).order("id").range(from, to)).then((data) => ({ data })),
    supabase.from("payments").select("event_id, amount_centavos").eq("kind", "site_publish").eq("status", "paid").in("event_id", eventIds),
  ]);
  for (const id of eventIds) out[id] = { slug: null, template: null, published_at: null, rsvps: 0, paid: 0 };
  for (const s of sites ?? []) Object.assign(out[s.event_id], { slug: s.slug, published_at: s.published_at, template: (s.draft_presentation as { activeTemplateId?: string } | null)?.activeTemplateId ?? null });
  for (const r of rsvps ?? []) out[r.event_id].rsvps++;
  for (const p of pays ?? []) out[p.event_id].paid += p.amount_centavos / 100;
  return out;
}

// ---------------------------------------------------------------------------
// Free tools: Bunot exchanges and Mesa seating plans (supabase/studio-tool-usage.sql)

type ToolOwner = { owner_id: string; email: string | null; owner_name: string | null; created_at: string; updated_at: string };
export type BunotUse = ToolOwner & { id: string; name: string; kind: "weekly" | "once" | "numbers" | "steal"; join_mode: "list" | "rsvp"; people: number; opened: number; drawn: boolean; party_date: string | null; draw_on: string | null; invite_slug: string | null };
export type MesaUse = ToolOwner & { id: string; title: string; kind: string | null; guests: number; seated: number; tables: number; shared: boolean; site_slug: string | null };
export type ToolUsage = { bunot: BunotUse[]; mesa: MesaUse[] };

/** null = the SQL hasn't been run yet. */
export async function loadToolUsage(): Promise<ToolUsage | null> {
  const { data, error } = await supabase.rpc("studio_tool_usage");
  if (error) return null;
  return data as ToolUsage;
}

// Pamasko: Christmas trees and the gifts left under them (supabase/studio-pamasko.sql). Counts only.
export type PamaskoTotals = { trees: number; makers: number; gifts: number; givers: number; trees_with_gifts: number; saved: number; notify_on: number; emailed: number; opened_trees: number; gifts_opened: number };
export type PamaskoTree = { id: string; code: string; name: string; tz: string; owner_id: string | null; email: string | null; owner_name: string | null; gifts: number; opened: number; notify: boolean; emailed: boolean; opens_at: string; created_at: string };
export type PamaskoUsage = { totals: PamaskoTotals; days: { day: string; trees: number; gifts: number }[]; trees: PamaskoTree[] };

/** null = the SQL hasn't been run yet. */
export async function loadPamaskoUsage(): Promise<PamaskoUsage | null> {
  const { data, error } = await supabase.rpc("studio_pamasko_usage");
  if (error) return null;
  return data as PamaskoUsage;
}

// Our own characters that the page draws on the 2027 map (freeSpots in quiz-2027/src/globe.js). Not people: only in the number of characters
export const QUIZ_OURS = 10000;
// The country each of them stands in, counted from the map (Natural Earth borders). Count again when the scatter changes
export const QUIZ_OURS_BY: Record<string, number> = { RU: 1046, US: 785, CN: 749, BR: 595, CA: 491, AU: 471, KZ: 266, IN: 257, DZ: 243, CD: 231, AR: 210, IR: 162, MN: 160, MX: 157, SA: 129, SD: 129, PE: 125, ZA: 122, LY: 119, ID: 117, ML: 113, CO: 110, AO: 103, TD: 100, ET: 98, MR: 92, TZ: 92, ZM: 89, EG: 84, PK: 82, NE: 79, NG: 76, GL: 76, AF: 72, VE: 71, BO: 69, MZ: 64, MM: 63, NA: 61, TM: 59, MA: 57, UA: 57, BW: 54, TR: 54, MG: 50, CL: 50, FR: 46, UZ: 44, ZW: 42, SS: 42, ES: 42, KE: 40, SO: 39, CF: 39, PG: 38, TH: 38, YE: 35, PY: 33, EC: 32, IQ: 32, CG: 31, DE: 28, CM: 27, JP: 27, IT: 26, MY: 24, SE: 23, PL: 22, RO: 21, UY: 20, GB: 19, VN: 19, UG: 19, BF: 19, OM: 19, GN: 19, GY: 19, GH: 18, BG: 18, KP: 17, NZ: 16, LA: 16, BY: 15, CI: 15, PH: 14, GA: 14, TJ: 14, AZ: 14, NP: 14, BJ: 13, KH: 13, NI: 13, ER: 12, KG: 12, SR: 12, MW: 12, TN: 11, SY: 11, BD: 11, SN: 10, CR: 10, RS: 8, GE: 8, GT: 8, NO: 7, PT: 7, FI: 7, HN: 7, GR: 7, LR: 7, CU: 6, LT: 6, KR: 6, JO: 6, TG: 6, HU: 5, AE: 5, LV: 5, BA: 5, EH: 5, HR: 4, DJ: 4, LK: 4, LS: 4, MD: 4, AT: 4, SI: 3, SK: 3, PA: 3, SL: 3, CZ: 3, CH: 3, HT: 3, IE: 3, BE: 3, BT: 3, IS: 2, NL: 2, DK: 2, PS: 2, GQ: 2, BI: 2, DO: 2, RW: 2, AM: 2, TW: 2, TL: 1, SV: 1, TT: 1, LB: 1, MK: 1, BN: 1, FJ: 1, AL: 1, TF: 1, SZ: 1, NC: 1, CY: 1, BZ: 1, XK: 1, IL: 1, SB: 1, FK: 1 };
// The 2027 quiz at /2027 (supabase/studio-quiz-2027.sql). Counts only.
export type QuizUsage = { totals: Record<string, number>; emails: number; on_map: number; days: { day: string; opened: number; finished: number }[]; countries: { country: string; n: number }[]; characters: { name: string; n: number }[] };

/** null = the SQL hasn't been run yet. */
export async function loadQuizUsage(): Promise<QuizUsage | null> {
  const { data, error } = await supabase.rpc("studio_quiz2027_usage");
  if (error) return null;
  return data as QuizUsage;
}

// Who left their email before the quiz opened (api/_lib/quiz-waiting-handler.ts). people is null for anyone but the owner.
export type QuizWaiting = { count: number; people: { email: string; created_at: string }[] | null };
/** null = couldn't load. */
export async function loadQuizWaiting(): Promise<QuizWaiting | null> {
  const { data } = await supabase.auth.getSession();
  try {
    const res = await fetch("/api/pay-checkout?op=quiz-waiting", { headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
    return res.ok ? ((await res.json()) as QuizWaiting) : null;
  } catch {
    return null;
  }
}

// The match on January 1 (supabase/quiz-2027-meet.sql). Numbers only: no names, emails or handles ever come here.
export type QuizMeet = { joined: number; waiting: number; date: number; friend: number; women: number; men: number; nonbinary: number; bands: number[]; meets: number; both_yes: number; left_over: number; reported: number; unsent: number; failed?: number };

/** null = the SQL hasn't been run yet. */
export async function loadQuizMeet(): Promise<QuizMeet | null> {
  const { data, error } = await supabase.rpc("studio_quiz2027_meet");
  if (error) return null;
  return data as QuizMeet;
}

export type BunotDetail = {
  code: string; open_link: boolean; venue: string | null; budget: number | null; weekly_budget: number | null; note: string | null;
  themes: { date?: string; theme?: string }[]; revealed_at: string | null; drawn_at: string | null;
  people: { name: string; pair: boolean; by_rsvp: boolean; left: boolean; email: string | null; joined_at: string; opened_at: string | null; flagged: boolean; wishlist: boolean; wishes?: Wish[]; drew?: string | null }[];
};
export async function loadBunotDetail(id: string): Promise<BunotDetail | null> {
  const { data, error } = await supabase.rpc("studio_bunot_detail", { p_group: id });
  return error ? null : (data as BunotDetail | null);
}

export type MesaDetail = {
  tables: { id: string; label: string; seats: number; shape: string }[];
  groups: { id: string; name: string }[];
  guests: { id: string; name: string; groupId: string | null; tableId: string | null; seat: number | null; tags?: string[]; meal?: string; reply?: "yes" | "no" | "pending" }[];
  share_token: string | null;
};
export async function loadMesaDetail(id: string): Promise<MesaDetail | null> {
  const { data, error } = await supabase.rpc("studio_mesa_detail", { p_id: id });
  return error ? null : (data as MesaDetail | null);
}

/** What a DIY customer put on their website, for the Studio's project page (the live version, else the draft). */
export type DiyFacts = { hosts: string; time: string; venue: string };
export async function loadDiyFacts(eventId: string): Promise<DiyFacts | null> {
  const { data } = await supabase.from("wedding_sites").select("published_content, draft_content").eq("event_id", eventId).maybeSingle();
  type C = { hosts?: { name?: string }[]; schedule?: { label?: string; startTime?: string }[]; primaryLocation?: { name?: string; addressLine?: string } };
  const c = (data?.published_content ?? data?.draft_content) as C | null;
  if (!c) return null;
  const venue = c.primaryLocation;
  return {
    hosts: (c.hosts ?? []).map((h) => h.name?.trim()).filter(Boolean).join(", "),
    time: (c.schedule ?? []).map((x) => x.label?.trim() || x.startTime?.trim()).filter(Boolean).join(" · "),
    venue: [venue?.name?.trim(), venue?.addressLine?.trim()].filter(Boolean).join(", "),
  };
}

// ---------------------------------------------------------------------------
// Custom domains (supabase/custom-domains.sql, api/_lib/domains.ts)

export type DomainContact = {
  firstName: string;
  lastName: string;
  companyName: string;
  email: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
};
export type DomainSettingsRow = { enabled: boolean; fx_rate: number; multiplier: number; min_price: number; contact: Partial<DomainContact> | null };

export async function loadDomainSettings(): Promise<DomainSettingsRow | null> {
  const { data, error } = await supabase.from("domain_settings").select("enabled, fx_rate, multiplier, min_price, contact").eq("id", 1).maybeSingle();
  if (error || !data) return null; // custom-domains.sql not run yet
  return { ...data, fx_rate: Number(data.fx_rate), multiplier: Number(data.multiplier), min_price: Number(data.min_price) };
}
export async function saveDomainSettings(s: DomainSettingsRow) {
  must(await supabase.from("domain_settings").update({ ...s, updated_at: new Date().toISOString() }).eq("id", 1));
}

export type DomainRow = { id: string; domain: string; status: string; price_php: number; expires_at: string | null; last_error: string | null; created_at: string; event_id: string | null; events: { name: string } | null };
export async function loadDomains(): Promise<DomainRow[]> {
  const { data } = await supabase.from("site_domains").select("id, domain, status, price_php, expires_at, last_error, created_at, event_id, events(name)").order("created_at", { ascending: false }).limit(200);
  return (data ?? []) as unknown as DomainRow[];
}
export async function retryDomain(id: string) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/domain-status", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify({ id, retry: true }),
  });
  const json = (await res.json().catch(() => ({}))) as { status?: string; error?: string };
  if (!res.ok) throw new Error(json.error ?? "Retry failed.");
  return json.status ?? "";
}

// ── Website banner (site_banner, supabase/site-banner.sql) ─────────────────
export type BannerRow = { enabled: boolean; text: string; link: string | null; color: string; text_color: string };
export async function loadSiteBanner(): Promise<BannerRow | null> {
  const { data, error } = await supabase.from("site_banner").select("*").eq("id", 1).maybeSingle();
  if (error || !data) return null; // site-banner.sql not run yet
  return { enabled: data.enabled, text: data.text, link: data.link, color: data.color ?? "#3fb6dc", text_color: data.text_color ?? "#ffffff" };
}
export async function saveSiteBanner(b: BannerRow) {
  must(await supabase.from("site_banner").update({ ...b, updated_at: new Date().toISOString() }).eq("id", 1));
}

// ── Partner program (supabase/revenue.sql) ─────────────────────────────────
export type PartnerKind = "planner" | "influencer" | "other";
export type PartnerRow = {
  id: string;
  code: string;
  kind: PartnerKind;
  name: string;
  business: string | null;
  email: string | null;
  phone: string | null;
  handle: string | null;
  payout_details: string | null;
  rate: number;
  discount: number;
  active: boolean;
  notes: string | null;
  created_at: string;
  rate_mode: "tiered" | "custom";
  welcomed_at: string | null;
  tier: "starter" | "silver" | "gold" | "custom";
  tier_rate: number;
  next_tier: string | null;
  next_at: number | null;
  clicks: number;
  enquiries: number;
  signups: number;
  paying: number;
  revenue: number;
  commission: number;
  paid_out: number;
  owed: number;
};
export type PartnerInput = Pick<PartnerRow, "code" | "kind" | "name" | "business" | "email" | "phone" | "handle" | "payout_details" | "rate" | "discount" | "active" | "notes" | "rate_mode">;
export type PartnerPersonRow = { kind: "enquiry" | "signup" | "project"; person: string; email: string | null; project: string | null; status: string; revenue: number; commission: number; created_at: string };

const NUM_KEYS = ["rate", "discount", "tier_rate", "clicks", "enquiries", "signups", "paying", "revenue", "commission", "paid_out", "owed"] as const;

/** null = revenue.sql not run yet. */
export async function loadPartners(): Promise<PartnerRow[] | null> {
  const { data, error } = await supabase.rpc("partner_report");
  if (error) return null;
  return ((data ?? []) as PartnerRow[]).map((r) => ({ ...r, ...Object.fromEntries(NUM_KEYS.map((k) => [k, Number(r[k] ?? 0)])) }));
}
export async function savePartner(id: string | null, p: PartnerInput): Promise<string> {
  const row = {
    code: p.code.trim().toUpperCase(),
    kind: p.kind,
    name: p.name.trim(),
    business: p.business?.trim() || null,
    email: p.email?.trim().toLowerCase() || null,
    phone: p.phone?.trim() || null,
    handle: p.handle?.trim() || null,
    payout_details: p.payout_details?.trim() || null,
    rate: p.rate,
    rate_mode: p.rate_mode ?? "tiered",
    discount: p.discount,
    active: p.active,
    notes: p.notes?.trim() || null,
  };
  const { data, error } = id ? await supabase.from("partners").update(row).eq("id", id).select("id").single() : await supabase.from("partners").insert(row).select("id").single();
  if (error) throw new Error(/duplicate|unique/i.test(error.message) ? "That code is taken — pick another." : /code/i.test(error.message) ? "Codes are 3–20 letters or numbers." : "Couldn’t save the partner.");
  return (data as { id: string }).id;
}
/** The branded welcome email (api/notify.ts → partner_welcome): code, link, tiers, how to log in. */
export async function sendPartnerWelcome(partnerId: string) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify({ kind: "partner_welcome", partnerId }),
  }).catch(() => null);
  const out = (await res?.json().catch(() => ({}))) as { sent?: number; error?: string } | undefined;
  if (!res?.ok || !out?.sent) throw new Error(out?.error ?? "Couldn’t send the welcome email — please try again.");
}
export async function loadPartnerPeople(partnerId: string): Promise<PartnerPersonRow[]> {
  const { data } = await supabase.rpc("partner_referrals", { p_partner: partnerId });
  return ((data ?? []) as PartnerPersonRow[]).map((p) => ({ ...p, revenue: Number(p.revenue), commission: Number(p.commission) }));
}
export async function addPartnerPayout(partnerId: string, amount: number, note: string) {
  must(await supabase.from("partner_payouts").insert({ partner_id: partnerId, amount, note: note.trim() || null }));
}

export type SourceRow = { source: string; signups: number; enquiries: number; paying_customers: number; revenue: number };
/** null = revenue.sql not run yet. */
export async function loadSourceReport(days = 90): Promise<SourceRow[] | null> {
  const { data, error } = await supabase.rpc("source_report", { p_days: days });
  if (error) return null;
  return ((data ?? []) as SourceRow[]).map((r) => ({ ...r, signups: Number(r.signups), enquiries: Number(r.enquiries), paying_customers: Number(r.paying_customers), revenue: Number(r.revenue) }));
}

/** Which partner a project is credited to (their commission; supabase/revenue.sql). undefined = not set up yet. */
export async function loadProjectPartner(id: string): Promise<string | null | undefined> {
  const { data, error } = await supabase.from("events").select("partner_code").eq("id", id).maybeSingle();
  if (error) return undefined;
  return (data?.partner_code as string | null) ?? null;
}
export async function setProjectPartner(id: string, code: string | null) {
  if (code) {
    const { data } = await supabase.rpc("partner_code_valid", { p_code: code });
    if (!(Array.isArray(data) ? data[0] : data)) throw new Error("No active partner has that code.");
  }
  must(await supabase.from("events").update({ partner_code: code ? code.toUpperCase() : null }).eq("id", id));
}

/** For the invoice form: does this project's client get 10% off, and why? null = not set up yet. */
export async function loadBookingDiscount(eventId: string): Promise<{ pct: number; reason: "first" | "partner" | null; partnerCode: string | null } | null> {
  const { data, error } = await supabase.rpc("booking_discount", { p_event: eventId });
  if (error) return null;
  const row = Array.isArray(data) ? data[0] : data;
  return row ? { pct: Number(row.pct ?? 0), reason: row.reason ?? null, partnerCode: row.partner_code ?? null } : { pct: 0, reason: null, partnerCode: null };
}

// ── Revenue (owner only, supabase/revenue-report.sql) ───────────────────────
export type RevenueItem = { paid_at: string; source: "package" | "premium" | "domain" | "renewal"; amount: number; cost: number; commission: number; event_id: string | null; label: string | null; method: string | null };
/** null = not allowed (not the owner) or the report isn't set up yet. */
export async function loadRevenue(from: Date, to: Date): Promise<RevenueItem[] | null> {
  const { data, error } = await supabase.rpc("revenue_items", { p_from: from.toISOString(), p_to: to.toISOString() });
  if (error) return null;
  return ((data ?? []) as RevenueItem[]).map((r) => ({ ...r, amount: Number(r.amount), cost: Number(r.cost), commission: Number(r.commission) }));
}
export async function loadPayouts(from: Date, to: Date): Promise<{ paid_at: string; amount: number; partner: string; note: string | null }[]> {
  const d = (x: Date) => x.toISOString().slice(0, 10);
  const { data } = await supabase.rpc("revenue_payouts", { p_from: d(from), p_to: d(to) });
  return ((data ?? []) as { paid_at: string; amount: number; partner: string; note: string | null }[]).map((r) => ({ ...r, amount: Number(r.amount) }));
}

// ── Costs (owner + the shared hello@ login; supabase/studio-costs.sql) ────────
export type CostCategory = "ads" | "software" | "domain" | "other";
export type Cost = {
  id: string;
  spent_on: string;
  vendor: string;
  category: CostCategory;
  note: string | null;
  amount: number;
  currency: "PHP" | "USD";
  monthly: boolean;
  paid_by: string | null;
  settled_on: string | null;
  /** The settle-up that closed this cost (supabase/cost-settlements.sql). */
  settlement_id: string | null;
  /** What it cost in pesos: the amount for PHP; for USD, the dollars at that day's rate
   *  (or the card statement's peso figure). Totals and the 50/50 split use this. */
  php_amount: number;
  /** Pesos per dollar used for a USD cost; null for PHP. */
  fx_rate: number | null;
  receipts: CostReceipt[];
};
export type CostReceipt = { name: string; path: string; size: number; type: string };
export type CostInput = Omit<Cost, "id" | "settled_on" | "settlement_id">;

let costsCheck: Promise<boolean> | null = null;
/** Can the signed-in account see Studio → Costs? Cached per page load. */
export function canSeeCosts(): Promise<boolean> {
  costsCheck ??= Promise.resolve(supabase.rpc("can_see_costs")).then(({ data }) => data === true);
  return costsCheck;
}
/** null = the costs table isn't on this database yet. */
export async function loadCosts(): Promise<Cost[] | null> {
  const { data, error } = await supabase.from("studio_costs").select("id, spent_on, vendor, category, note, amount, currency, monthly, paid_by, settled_on, settlement_id, php_amount, fx_rate, receipts").order("spent_on", { ascending: false }).order("created_at", { ascending: false });
  if (error) return null;
  return ((data ?? []) as Cost[]).map((c) => ({
    ...c,
    amount: Number(c.amount),
    php_amount: Number(c.php_amount ?? c.amount),
    fx_rate: c.fx_rate == null ? null : Number(c.fx_rate),
    receipts: Array.isArray(c.receipts) ? c.receipts : [],
  }));
}
export async function saveCost(input: CostInput, id?: string) {
  const { error } = id ? await supabase.from("studio_costs").update(input).eq("id", id) : await supabase.from("studio_costs").insert(input);
  if (error) throw error;
}
export async function deleteCost(id: string) {
  const { error } = await supabase.from("studio_costs").delete().eq("id", id);
  if (error) throw error;
}
/** Pesos per US dollar on a date (the latest rate on or before it; ECB reference rate via
 *  Frankfurter). Cached per date. Throws if the rate can't be fetched. */
const fxCache = new Map<string, Promise<number>>();
export function usdToPhpRate(date: string): Promise<number> {
  const day = date > new Date().toLocaleDateString("en-CA") ? "latest" : date;
  let p = fxCache.get(day);
  if (!p) {
    p = fetch(`https://api.frankfurter.dev/v1/${day}?base=USD&symbols=PHP`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`rate ${r.status}`))))
      .then((j: { rates?: { PHP?: number } }) => {
        const rate = Number(j.rates?.PHP);
        if (!(rate > 0)) throw new Error("no rate");
        return rate;
      });
    p.catch(() => fxCache.delete(day));
    fxCache.set(day, p);
  }
  return p;
}

// Receipts live in the private "cost-receipts" bucket (supabase/cost-receipts-fx.sql).
export const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;
export async function uploadCostReceipt(file: File): Promise<CostReceipt> {
  const safe = file.name.replace(/[^\w.\- ]+/g, "_") || "receipt";
  const path = `${crypto.randomUUID()}/${safe}`;
  const { error } = await supabase.storage.from("cost-receipts").upload(path, file, { contentType: file.type || "application/octet-stream" });
  if (error) throw new Error(error.message);
  return { name: file.name, path, size: file.size, type: file.type };
}
export async function costReceiptUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from("cost-receipts").createSignedUrl(path, 60 * 30);
  return data?.signedUrl ?? null;
}
/** Best effort: a leftover file is harmless, so failures are ignored. */
export async function removeCostReceipts(paths: string[]) {
  if (paths.length) await supabase.storage.from("cost-receipts").remove(paths);
}

/** A settle-up: the payment that evened out the 50/50 split, with screenshots of the transfer. */
export type CostSettlement = {
  id: string;
  paid_on: string;
  /** null when it was even and nothing was sent. */
  from_name: string | null;
  to_name: string | null;
  amount: number;
  note: string | null;
  receipts: CostReceipt[];
  /** How many costs it closed. */
  costs: number;
};
export async function loadSettlements(): Promise<CostSettlement[]> {
  const { data, error } = await supabase.from("cost_settlements").select("id, paid_on, from_name, to_name, amount, note, receipts, studio_costs(count)").order("paid_on", { ascending: false }).order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(({ studio_costs, ...s }) => ({
    ...(s as Omit<CostSettlement, "costs">),
    amount: Number(s.amount),
    receipts: Array.isArray(s.receipts) ? (s.receipts as CostReceipt[]) : [],
    costs: (studio_costs as { count: number }[] | null)?.[0]?.count ?? 0,
  }));
}
/** Settle up: records the payment and marks these open costs settled on its date. */
export async function recordSettlement(costIds: string[], s: { paid_on: string; from_name: string | null; to_name: string | null; amount: number; note: string | null; receipts: CostReceipt[] }) {
  const { error } = await supabase.rpc("record_cost_settlement", { p_cost_ids: costIds, p_paid_on: s.paid_on, p_from: s.from_name, p_to: s.to_name, p_amount: s.amount, p_note: s.note, p_receipts: s.receipts });
  if (error) throw error;
}
export async function updateSettlement(id: string, patch: { note: string | null; receipts: CostReceipt[] }) {
  const { error } = await supabase.from("cost_settlements").update(patch).eq("id", id);
  if (error) throw error;
}
/** Undo a settle-up: its costs are open again and the record is gone. */
export async function undoSettlement(id: string) {
  const { error } = await supabase.rpc("undo_cost_settlement", { p_id: id });
  if (error) throw error;
}

let ownerCheck: Promise<boolean> | null = null;
/** Is the signed-in staff member the owner? (Revenue is owner-only.) Cached per page load. */
export function isOwner(): Promise<boolean> {
  ownerCheck ??= Promise.resolve(supabase.rpc("is_owner")).then(({ data }) => data === true);
  return ownerCheck;
}

// ── Site health (Sentry errors + UptimeRobot; api/_lib/health-handler.ts) ──────
export type HealthIssue = { id: string; shortId: string; title: string; culprit: string; count: number; users: number; firstSeen: string; lastSeen: string; level: string; url: string };
export type HealthMonitor = { name: string; url: string; status: "up" | "down" | "paused" | "pending"; uptime30: number | null };
export type SiteHealth = {
  sentry: { configured: false } | { configured: true; issues: HealthIssue[]; allUrl?: string; error?: string };
  uptime: { configured: false } | { configured: true; monitors: HealthMonitor[]; dashboardUrl?: string; error?: string };
};
/** null = couldn't load (offline, or the API isn't deployed yet). */
export async function loadSiteHealth(): Promise<SiteHealth | null> {
  const { data } = await supabase.auth.getSession();
  try {
    const res = await fetch("/api/site-health", { headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
    if (!res.ok) return null;
    return (await res.json()) as SiteHealth;
  } catch {
    return null;
  }
}

// ── Promo codes (supabase/guest-features.sql) ─────────────────────────────────
export type PromoCode = { code: string; percent_off: number; note: string | null; active: boolean; starts_on: string | null; ends_on: string | null; max_uses: number | null; uses: number; created_at: string };
/** null = guest-features.sql not run yet. */
export async function loadPromoCodes(): Promise<PromoCode[] | null> {
  const { data, error } = await supabase.rpc("promo_code_stats");
  if (error) return null;
  return ((data ?? []) as PromoCode[]).map((r) => ({ ...r, percent_off: Number(r.percent_off), uses: Number(r.uses), max_uses: r.max_uses === null ? null : Number(r.max_uses) }));
}
export async function savePromoCode(p: { code: string; percent_off: number; note: string | null; starts_on: string | null; ends_on: string | null; max_uses: number | null }) {
  const { error } = await supabase.from("promo_codes").insert({ ...p, code: p.code.toUpperCase() });
  if (error) throw new Error(/duplicate|unique/i.test(error.message) ? "That code already exists." : /check/i.test(error.message) ? "Codes are 3–20 letters or numbers, 1–90% off." : error.message);
}
export async function setPromoActive(code: string, active: boolean) {
  const { error } = await supabase.from("promo_codes").update({ active }).eq("code", code);
  if (error) throw new Error(error.message);
}

// ---------------------------------------------------------------------------
// Save the Date links (supabase/save-the-date.sql)

/** Create or update a project's Save the Date; `live` decides whether its link shows it. Returns the slug. */
export async function saveSaveTheDate(eventId: string, std: SaveTheDate, live: boolean, baseSlug: string, draft: unknown) {
  const { data, error } = await supabase.rpc("studio_save_the_date", { p_event: eventId, p_std: std, p_live: live, p_base_slug: baseSlug, p_draft: draft });
  if (error) {
    if (error.code === "PGRST202") throw new Error("Run supabase/save-the-date.sql on the database first.");
    if (/STD_IMAGE/.test(error.message)) throw new Error("Upload the card image before going live.");
    throw new Error(error.message);
  }
  return data as string;
}

// ── Instagram (supabase/instagram.sql, api/_lib/instagram.ts) ─────────────────
export type InstagramStatus = {
  configured: boolean;
  connected: boolean;
  username: string | null;
  connectedAt: string | null;
  expiresAt: string | null;
  lastError: string | null;
  lastErrorAt: string | null;
};
async function instagramCall(method: "GET" | "POST" | "DELETE") {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/instagram/connect", { method, headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error ?? "Couldn’t reach the server.");
  return json;
}
/** null = not deployed yet / offline. */
export async function loadInstagramStatus(): Promise<InstagramStatus | null> {
  try {
    return (await instagramCall("GET")) as InstagramStatus;
  } catch {
    return null;
  }
}
/** Instagram's login page, to send the browser to. */
export const startInstagramConnect = async () => ((await instagramCall("POST")) as { url: string }).url;
export const disconnectInstagram = async () => void (await instagramCall("DELETE"));
