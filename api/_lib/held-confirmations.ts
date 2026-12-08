import type { SupabaseClient } from "@supabase/supabase-js";
import { guestConfirmation, hostSender, type GuestContent, type GuestPresentation } from "./guest-mail.js";
import { formatHostNames } from "./hosts.js";
import { isPremium, recordRsvpEmails } from "./rsvp-budget.js";

// Confirmations a free site held back (past its first 50 guests, rsvp-budget.ts), sent once the
// site is Premium: straight after the upgrade payment (fulfil-payment.ts), and by the daily job for
// sites that became Premium another way (a Premium design, or a studio project).
// Each email is built as api/wedding-rsvp.ts builds a first reply's, from what the reply saved.

type SendMail = (payload: Parameters<typeof import("./email.js").sendChecked>[1], idempotencyKey?: string) => Promise<unknown>;

const FROM = "The RSVP Studio <hello@thersvpstudio.com>";

type Held = { id: string; name: string; email: string; attending: boolean | null; guest_count: number | null; dietary: string | null; message: string | null; answers: Record<string, unknown> | null };

/** Send one event's held confirmations, if it's Premium now. */
export async function sendHeldConfirmations(db: SupabaseClient, sendMail: SendMail, eventId: string, opts: { deadline?: number } = {}) {
  const report = { sent: 0, errors: [] as string[] };
  if (!(await isPremium(db, eventId))) return report;
  const { data: rows, error } = await db
    .from("rsvps")
    .select("id, name, email, attending, guest_count, dietary, message, answers")
    .eq("event_id", eventId)
    .eq("confirmation", "held")
    .not("email", "is", null)
    .order("created_at")
    .limit(500);
  if (error) {
    report.errors.push(`held confirmations ${eventId}: ${error.message}`);
    return report;
  }
  const held = (rows ?? []) as Held[];
  if (!held.length) return report;

  const [{ data: site }, { data: event }] = await Promise.all([
    db.from("wedding_sites").select("slug, published_at, published_content, published_presentation, guest_reminders").eq("event_id", eventId).maybeSingle(),
    db.from("events").select("name, event_date, owner_id, deleted_at").eq("id", eventId).maybeSingle(),
  ]);
  // An offline site: nothing to send them to.
  if (!site?.published_at || !event || event.deleted_at) return report;
  const content = site.published_content as GuestContent;
  const { data: owner } = event.owner_id ? await db.from("profiles").select("email").eq("id", event.owner_id).maybeSingle() : { data: null };

  for (const r of held) {
    if (opts.deadline && Date.now() > opts.deadline) break;
    try {
      // Bunot: their paper link, as the form gave it.
      let exchange: { kind: string; url: string } | undefined;
      const { data: person } = await db.from("bunot_people").select("id, group_id").eq("rsvp_id", r.id).is("left_at", null).maybeSingle();
      if (person) {
        const [{ data: sec }, { data: grp }] = await Promise.all([
          db.from("bunot_secrets").select("token").eq("person_id", person.id).maybeSingle(),
          db.from("bunot_groups").select("kind").eq("id", person.group_id).maybeSingle(),
        ]);
        if (sec?.token) exchange = { kind: (grp?.kind as string) ?? "weekly", url: `https://thersvpstudio.com/bunot/p/${sec.token}` };
      }
      const team = typeof r.answers?.Team === "string" ? (r.answers.Team as string) : null;
      const mail = guestConfirmation({
        content,
        presentation: site.published_presentation as GuestPresentation | null,
        eventName: (event.name as string | null) ?? formatHostNames(content),
        eventDate: event.event_date as string | null,
        slug: site.slug as string,
        guestName: r.name,
        attending: r.attending,
        guestCount: r.guest_count,
        dietary: r.dietary ?? "",
        message: r.message ?? "",
        ...(team ? { dress: `Team ${team}. Wear ${team.toLowerCase()}.` } : {}),
        ...(exchange ? { exchange } : {}),
        premium: true,
        remindsLater: site.guest_reminders !== false,
      });
      // Claim it first, so a second run never sends it twice (Resend's key also drops repeats).
      const { data: claimed } = await db.from("rsvps").update({ confirmation: "sent" }).eq("id", r.id).eq("confirmation", "held").select("id");
      if (!claimed?.length) continue;
      try {
        await sendMail(
          { from: hostSender(content), ...(owner?.email ? { replyTo: owner.email as string } : {}), to: r.email, subject: mail.subject, html: mail.html },
          `held-confirmation-${r.id}`,
        );
      } catch (e) {
        await db.from("rsvps").update({ confirmation: "held" }).eq("id", r.id); // try again next run
        throw e;
      }
      await recordRsvpEmails(db, "guest", true, eventId, 1);
      report.sent++;
    } catch (e) {
      report.errors.push(`held confirmation ${r.id}: ${e instanceof Error ? e.message : e}`);
    }
  }
  return report;
}

/** The daily job: every event with held confirmations that's Premium now. */
export async function sweepHeldConfirmations(db: SupabaseClient, sendMail: SendMail, opts: { deadline: number }) {
  const report = { sent: 0, errors: [] as string[] };
  const { data, error } = await db.from("rsvps").select("event_id").eq("confirmation", "held").limit(5000);
  if (error) {
    // before supabase/free-confirmation-limit.sql has run: nothing to do yet
    if (!/confirmation/.test(error.message)) report.errors.push(`held confirmations: ${error.message}`);
    return report;
  }
  for (const eventId of new Set((data ?? []).map((r) => r.event_id as string))) {
    if (Date.now() > opts.deadline) break;
    const r = await sendHeldConfirmations(db, sendMail, eventId, opts);
    report.sent += r.sent;
    report.errors.push(...r.errors);
  }
  return report;
}
