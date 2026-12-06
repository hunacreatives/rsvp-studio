import type { SupabaseClient } from "@supabase/supabase-js";
import { esc } from "./email.js";
import { drawDayGuest, hostSender, type GuestContent, type GuestPresentation } from "./guest-mail.js";
import { claimRsvpEmails, isPremium } from "./rsvp-budget.js";
import { FROM, layout } from "./support-mail.js";

// Bunot draw day (supabase/bunot-draw-day.sql), from the daily job (~9 AM Manila).
// For each monito monita exchange whose draw date is today (or yesterday, if that run missed it):
//   1. Draw the names if the organizer hasn't (bunot_maybe_draw: needs 3 people).
//   2. Everyone who joined by RSVP and left an email: "Names are drawn", with their own paper link.
//   3. The organizer: "Today's the draw", with a message to paste in the group chat
//      (or, if it couldn't be drawn, how many more people it needs).
// Once per exchange and date: draw_day_mailed_at is claimed before sending (a new draw date clears it),
// and Resend drops repeats with the same idempotency key.

type SendMail = (payload: Parameters<typeof import("./email.js").sendChecked>[1], idempotencyKey?: string) => Promise<unknown>;
type Group = { id: string; owner_id: string; name: string; join_mode: string; code: string; event_id: string | null; party_date: string | null; draw_on: string; drawn_at: string | null };

const manilaDay = (offsetDays = 0) => new Date(Date.now() + 8 * 3_600_000 + offsetDays * 86_400_000).toISOString().slice(0, 10);

export async function sendBunotDrawDay(db: SupabaseClient, sendMail: SendMail, site: string, opts: { deadline: number }) {
  const report = { exchanges: 0, drawn: 0, guestEmails: 0, ownerEmails: 0, errors: [] as string[] };
  const today = manilaDay();
  const { data, error } = await db
    .from("bunot_groups")
    .select("id, owner_id, name, join_mode, code, event_id, party_date, draw_on, drawn_at")
    .in("kind", ["weekly", "once"])
    .gte("draw_on", manilaDay(-1))
    .lte("draw_on", today)
    .is("draw_day_mailed_at", null)
    .limit(200);
  if (error) {
    // before supabase/bunot-draw-day.sql has run: nothing to do yet
    if (!/draw_day_mailed_at/.test(error.message)) report.errors.push(`bunot draw day: ${error.message}`);
    return report;
  }

  for (const found of (data ?? []) as Group[]) {
    if (Date.now() > opts.deadline) break;
    try {
      let g = found;
      if (!g.drawn_at) {
        await db.rpc("bunot_maybe_draw", { p_group: g.id });
        const { data: again } = await db.from("bunot_groups").select("drawn_at").eq("id", g.id).maybeSingle();
        g = { ...g, drawn_at: (again?.drawn_at as string | null) ?? null };
        if (g.drawn_at) report.drawn++;
      }
      // claim it (a second run finds nothing to claim)
      const { data: claimed } = await db.from("bunot_groups").update({ draw_day_mailed_at: new Date().toISOString() }).eq("id", g.id).is("draw_day_mailed_at", null).select("id");
      if (!claimed?.length) continue;
      report.exchanges++;

      const { data: people } = await db.from("bunot_people").select("id, name, rsvp_id, left_at").eq("group_id", g.id);
      const everyone = ((people ?? []) as { id: string; name: string; rsvp_id: string | null; left_at: string | null }[]).filter((x) => !x.left_at);

      // the party invite (RSVP exchanges): its words and look for the guests' email, its link for the group chat
      let invite: { slug: string; content: GuestContent; presentation: GuestPresentation | null; eventName: string; eventDate: string | null } | null = null;
      if (g.event_id) {
        const [{ data: ws }, { data: ev }] = await Promise.all([
          db.from("wedding_sites").select("slug, published_at, published_content, published_presentation").eq("event_id", g.event_id).maybeSingle(),
          db.from("events").select("name, event_date").eq("id", g.event_id).maybeSingle(),
        ]);
        if (ws?.slug && ws.published_at)
          invite = { slug: ws.slug as string, content: (ws.published_content ?? {}) as GuestContent, presentation: (ws.published_presentation ?? null) as GuestPresentation | null, eventName: (ev?.name as string) || g.name, eventDate: (ev?.event_date as string | null) ?? null };
      }

      // 2. the guests who joined by RSVP, have a paper, and left an email
      let emailed = 0;
      if (g.drawn_at && invite && g.event_id) {
        const byRsvp = everyone.filter((x) => x.rsvp_id);
        const [{ data: rsvps }, { data: secrets }] = await Promise.all([
          byRsvp.length ? db.from("rsvps").select("id, email, attending").in("id", byRsvp.map((x) => x.rsvp_id as string)) : Promise.resolve({ data: [] }),
          byRsvp.length ? db.from("bunot_secrets").select("person_id, token, receiver_id").in("person_id", byRsvp.map((x) => x.id)) : Promise.resolve({ data: [] }),
        ]);
        const email = new Map(((rsvps ?? []) as { id: string; email: string | null; attending: boolean | null }[]).filter((r) => r.email && r.attending !== false).map((r) => [r.id, r.email as string]));
        const paper = new Map(((secrets ?? []) as { person_id: string; token: string; receiver_id: string | null }[]).filter((s) => s.receiver_id).map((s) => [s.person_id, s.token]));
        const list = byRsvp.filter((x) => email.has(x.rsvp_id as string) && paper.has(x.id));
        const premium = list.length ? await isPremium(db, g.event_id) : false;
        if (list.length && !(await claimRsvpEmails(db, "guest", premium, g.event_id, list.length))) {
          // over today's email budget: give it back, tomorrow's run (still in the window) sends it
          await db.from("bunot_groups").update({ draw_day_mailed_at: null }).eq("id", g.id);
          report.exchanges--;
          continue;
        }
        const { data: owner } = await db.from("profiles").select("email").eq("id", g.owner_id).maybeSingle();
        for (let i = 0; i < list.length && Date.now() < opts.deadline + 10_000; i += 5) {
          const results = await Promise.allSettled(
            list.slice(i, i + 5).map((x) => {
              const mail = drawDayGuest({ content: invite!.content, presentation: invite!.presentation, eventName: invite!.eventName, eventDate: invite!.eventDate, slug: invite!.slug, guestName: x.name, premium, paperUrl: `${site}/bunot/p/${paper.get(x.id)}`, exchangeName: g.name });
              return sendMail(
                { from: premium ? hostSender(invite!.content) : FROM, to: email.get(x.rsvp_id as string)!, subject: mail.subject, html: mail.html, ...(premium && owner?.email ? { replyTo: owner.email as string } : {}) },
                `bunot-draw-day-${x.id}-${g.draw_on}`,
              );
            }),
          );
          emailed += results.filter((r) => r.status === "fulfilled").length;
          for (const r of results) if (r.status === "rejected") report.errors.push(`bunot draw day guest ${g.id}: ${r.reason instanceof Error ? r.reason.message : r.reason}`);
        }
        report.guestEmails += emailed;
      }

      // 3. the organizer
      const { data: owner } = await db.from("profiles").select("email").eq("id", g.owner_id).maybeSingle();
      if (!owner?.email) continue;
      const n = everyone.length;
      const dash = `${site}/tools/bunot/${g.id}`;
      const frozen = !!g.party_date && today >= new Date(Date.parse(`${g.party_date}T00:00:00Z`) - 3 * 86_400_000).toISOString().slice(0, 10);
      const inviteUrl = invite ? `${site}/invite/${invite.slug}` : null;
      const message = [
        `Names are drawn for ${g.name} 🎄`,
        g.join_mode === "list"
          ? `Tap your name and set a PIN to see who you got. Keep it to yourself:\n${site}/bunot/${g.code}`
          : `Check your email for the link to your paper, and keep who you got to yourself.${inviteUrl && !frozen ? `\nHaven’t RSVP’d yet? You can still join:\n${inviteUrl}` : ""}`,
      ].join("\n");
      const box = `<div style="margin:6px 0 4px;padding:16px 18px;background:#f6f1e7;border-radius:14px;font-size:15px;line-height:1.6;color:#000727;white-space:pre-wrap;">${esc(message)}</div>`;
      const mail = g.drawn_at
        ? {
            subject: `Today’s the draw for ${g.name}`,
            heading: `Names are drawn for ${esc(g.name)}`,
            body: `<p style="margin:0 0 14px;">${n} ${n === 1 ? "person" : "people"} can open their paper now${emailed ? `, and we emailed the ${emailed} who RSVP’d with an email address` : ""}.</p><p style="margin:0 0 8px;">Post this in the group chat so nobody misses it:</p>${box}`,
          }
        : {
            subject: `Names aren’t drawn yet for ${g.name}`,
            heading: `Today’s the draw, but names aren’t drawn yet`,
            body: `<p style="margin:0 0 14px;">Only ${n} ${n === 1 ? "person is" : "people are"} in ${esc(g.name)}, and a draw needs 3.</p><p style="margin:0;">Share the invite or add names, then tap Draw names now on your dashboard.</p>`,
          };
      await sendMail(
        { from: FROM, to: owner.email as string, subject: mail.subject, html: layout(mail.heading, mail.body, { label: "Open your exchange", url: dash }, `You’re receiving this because you organize ${esc(g.name)} on Bunot.`, { promo: false, preheader: g.drawn_at ? "Post the reminder in the group chat." : "It needs 3 people to draw." }) },
        `bunot-draw-day-owner-${g.id}-${g.draw_on}`,
      );
      report.ownerEmails++;
    } catch (e) {
      report.errors.push(`bunot draw day ${found.id}: ${e instanceof Error ? e.message : e}`);
    }
  }
  return report;
}
