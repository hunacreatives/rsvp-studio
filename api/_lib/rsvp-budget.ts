import type { SupabaseClient } from "@supabase/supabase-js";

// RSVP emails are not rationed across sites (Dec 8 2026). We're on Resend Pro, and a daily budget of
// 75 (50 for free sites' guests) had silently dropped confirmations after one big host message.
// Every RSVP email is still written to rsvp_email_log, which only feeds the count in the studio
// console. claim_rsvp_emails (supabase/free-premium.sql) does the insert and prunes rows older
// than 30 days; the limits passed here are high enough that it never says no.
const NO_LIMIT = 2_147_483_647;

/** Note RSVP emails in the log. Never blocks a send, and a logging failure is only reported. */
export async function recordRsvpEmails(
  db: SupabaseClient,
  kind: "guest" | "host" | "digest",
  premium: boolean,
  eventId: string,
  recipients: number,
): Promise<void> {
  const { error } = await db.rpc("claim_rsvp_emails", {
    p_kind: kind,
    p_premium: premium,
    p_event: eventId,
    p_recipients: recipients,
    p_limit: NO_LIMIT,
    p_free_limit: NO_LIMIT,
  });
  if (error) console.error("rsvp_email_log write failed", error);
}

// Free sites: guest confirmation emails for the first FREE_CONFIRMATIONS guests (Dec 9 2026, Francis).
// Past that the reply still saves and the confirmation is held; the host is told (dashboard + daily
// summary), and going Premium sends every held one (held-confirmations.ts). Per site, never shared.
// Keep the "50" in src/pages/wedding-sites/builder/SitePlan.tsx and the FAQ in step.
export const FREE_CONFIRMATIONS = 50;

/** Send this guest's confirmation now ('sent'), or hold it (a free site past its 50)? Marks the reply.
 *  If the check itself fails (e.g. supabase/free-confirmation-limit.sql not run yet), send. */
export async function claimGuestConfirmation(db: SupabaseClient, eventId: string, rsvpId: string, premium: boolean): Promise<boolean> {
  const { data, error } = await db.rpc("claim_guest_confirmation", { p_event: eventId, p_rsvp: rsvpId, p_premium: premium, p_free_limit: FREE_CONFIRMATIONS });
  if (error) {
    console.error("claim_guest_confirmation failed — sending anyway", error);
    return true;
  }
  if (data !== true) console.warn("Free site confirmation held", { eventId, rsvpId });
  return data === true;
}

/** Premium sites and studio projects. If the check fails, behave as Premium (instant emails, as before plans existed). */
export async function isPremium(db: SupabaseClient, eventId: string): Promise<boolean> {
  const { data, error } = await db.rpc("event_is_premium", { p_event: eventId });
  if (error) console.error("event_is_premium failed", error);
  return error ? true : data === true;
}
