import type { SupabaseClient } from "@supabase/supabase-js";

// RSVP emails are no longer rationed (Dec 8 2026). We're on Resend Pro, and a daily budget of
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

/** Premium sites and studio projects. If the check fails, behave as Premium (instant emails, as before plans existed). */
export async function isPremium(db: SupabaseClient, eventId: string): Promise<boolean> {
  const { data, error } = await db.rpc("event_is_premium", { p_event: eventId });
  if (error) console.error("event_is_premium failed", error);
  return error ? true : data === true;
}
