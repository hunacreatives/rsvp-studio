import type { SupabaseClient } from "@supabase/supabase-js";
import { esc } from "./email.js";
import { drawDayGuest, hostSender, type GuestContent, type GuestPresentation } from "./guest-mail.js";
import { isPremium, recordRsvpEmails } from "./rsvp-budget.js";
import { brandFooter, emailHead, FROM, preheaderHtml } from "./support-mail.js";
import { SITE_URL } from "./brand.js";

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

// ── Bunot's own email look: night-navy page, the white logo, a cream card ──────────────
const NAVY = "#1e2045", RED = "#c23a32", CREAM = "#fbf7ee", INK = "#1e2045";
const SLIP_TINTS = ["#f6c9d6", "#c9e3ef", "#f7e3a6", "#cfe8d4", "#ddd2f3", "#f7d2c4"]; // the dashboard's paper colours

/** The message to post, drawn as a group-chat bubble. */
const chatBox = (message: string) =>
  `<p style="margin:18px 0 8px;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#8a8170 !important;">Post this in the group chat</p>` +
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="right">` +
  `<div style="display:inline-block;max-width:92%;text-align:left;padding:14px 16px;background:#2f61d5;border-radius:20px 20px 6px 20px;font-size:15px;line-height:1.55;color:#ffffff !important;white-space:pre-wrap;">${esc(message)}</div>` +
  `</td></tr></table>`;

/** Names as folded paper slips, in the dashboard's colours. */
const slips = (names: string[]) =>
  `<div style="margin:4px 0 2px;">${names
    .map((n, i) => `<span style="display:inline-block;margin:0 6px 8px 0;padding:7px 13px;background:${SLIP_TINTS[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % SLIP_TINTS.length] ?? SLIP_TINTS[i % 6]};border-radius:4px;font-size:14px;font-weight:600;color:${INK} !important;">${esc(n)}</span>`)
    .join("")}</div>`;

const redButton = (label: string, url: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td align="center" bgcolor="${RED}" style="border-radius:999px;background:${RED};"><a href="${url}" style="display:inline-block;padding:14px 30px;font-size:15px;font-weight:700;color:#ffffff !important;text-decoration:none;border-radius:999px;">${label}</a></td></tr></table>`;

function bunotLayout(o: { heading: string; body: string; cta: { label: string; url: string }; footer: string; preheader: string }) {
  return `<!doctype html><html><head>${emailHead()}</head>
<body style="margin:0;padding:0;background:${NAVY};" bgcolor="${NAVY}">
${preheaderHtml(o.preheader)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${NAVY}" style="background:${NAVY};"><tr><td align="center" style="padding:24px 12px 32px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
<tr><td align="center" style="padding:10px 0 24px;"><a href="${SITE_URL}"><img src="${SITE_URL}/brand/logotype-white.png" width="146" alt="The RSVP Studio" style="display:block;width:146px;height:auto;border:0;" /></a></td></tr>
<tr><td bgcolor="${CREAM}" style="background:${CREAM};border-radius:22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="padding:30px 34px 4px;">
<p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.22;color:${INK} !important;">${o.heading}</p>
<div style="padding-top:14px;font-size:15px;line-height:1.65;color:#3c3d57 !important;">${o.body}</div>
</td></tr>
<tr><td align="center" style="padding:26px 34px 8px;">${redButton(o.cta.label, o.cta.url)}</td></tr>
${brandFooter(o.footer, { tagline: true })}
</table></td></tr></table>
</td></tr></table></body></html>`;
}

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
        if (list.length) await recordRsvpEmails(db, "guest", premium, g.event_id, list.length);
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
          : `Tap your name and enter your PIN to see who you got. Keep it to yourself:\n${site}/bunot/${g.code}\nNo PIN yet? Open the link we sent when you RSVP’d.${inviteUrl && !frozen ? `\nHaven’t RSVP’d yet? You can still join:\n${inviteUrl}` : ""}`,
      ].join("\n");
      const box = chatBox(message);
      const { data: opened } = g.drawn_at ? await db.from("bunot_secrets").select("person_id").in("person_id", everyone.map((x) => x.id)).not("seen_at", "is", null).not("claimed_at", "is", null) : { data: [] };
      const openedN = (opened ?? []).length;
      const mail = g.drawn_at
        ? {
            subject: `Today’s the draw for ${g.name}`,
            heading: `Names are drawn for ${esc(g.name)}`,
            body: `<p style="margin:0 0 14px;">${n} ${n === 1 ? "person" : "people"} can open their paper now${emailed ? `, and we emailed the ${emailed} who RSVP’d with an email address` : ""}.${openedN ? ` ${openedN} already ${openedN === 1 ? "has" : "have"}.` : ""}</p>${box}<p style="margin:14px 0 0;color:#5b5f73;font-size:14px;">We’ll check tomorrow and tell you who still hasn’t opened theirs.</p>`,
          }
        : {
            subject: `Names aren’t drawn yet for ${g.name}`,
            heading: `Today’s the draw, but names aren’t drawn yet`,
            body: `<p style="margin:0 0 14px;">Only ${n} ${n === 1 ? "person is" : "people are"} in ${esc(g.name)}, and a draw needs 3.</p><p style="margin:0;">Share the invite or add names, then tap Draw names now on your dashboard.</p>`,
          };
      await sendMail(
        { from: FROM, to: owner.email as string, subject: mail.subject, html: bunotLayout({ heading: mail.heading, body: mail.body, cta: { label: "Open your exchange", url: dash }, footer: `You’re receiving this because you organize ${esc(g.name)} on Bunot.`, preheader: g.drawn_at ? "Post the reminder in the group chat." : "It needs 3 people to draw." }) },
        `bunot-draw-day-owner-${g.id}-${g.draw_on}`,
      );
      report.ownerEmails++;
    } catch (e) {
      report.errors.push(`bunot draw day ${found.id}: ${e instanceof Error ? e.message : e}`);
    }
  }
  return report;
}

// Bunot follow-ups (supabase/bunot-nudges.sql): the day after the draw, and three days after, the organizer
// hears who still hasn't opened their paper, with a fresh message for the group chat. Skipped when everyone
// has opened, once the party has started (or passed), or once the reveal has begun. Two at most.
// The draw day is the draw date, or the Manila day it was drawn by hand.
const NUDGE_AFTER = [1, 3]; // days after the draw day
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const manilaDate = (iso: string) => new Date(Date.parse(iso) + 8 * 3_600_000).toISOString().slice(0, 10);

type NudgeGroup = { id: string; owner_id: string; name: string; join_mode: string; code: string; party_date: string | null; draw_on: string | null; drawn_at: string; nudges_sent: number; last_nudged_on: string | null };

export async function sendBunotNudges(db: SupabaseClient, sendMail: SendMail, site: string, opts: { deadline: number }) {
  const report = { nudges: 0, errors: [] as string[] };
  const today = manilaDay();
  const { data, error } = await db
    .from("bunot_groups")
    .select("id, owner_id, name, join_mode, code, party_date, draw_on, drawn_at, nudges_sent, last_nudged_on")
    .in("kind", ["weekly", "once"])
    .not("drawn_at", "is", null)
    .is("revealed_at", null)
    .lt("nudges_sent", NUDGE_AFTER.length)
    .or(`party_date.is.null,party_date.gt.${today}`)
    .limit(300);
  if (error) {
    if (!/nudges_sent/.test(error.message)) report.errors.push(`bunot nudges: ${error.message}`);
    return report;
  }
  for (const g of (data ?? []) as NudgeGroup[]) {
    if (Date.now() > opts.deadline) break;
    try {
      const drawDay = g.draw_on && g.draw_on <= manilaDate(g.drawn_at) ? g.draw_on : manilaDate(g.drawn_at);
      if (today < addDays(drawDay, NUDGE_AFTER[g.nudges_sent])) continue;
      if (g.last_nudged_on && today < addDays(g.last_nudged_on, 2)) continue; // at least two days apart

      const { data: people } = await db.from("bunot_people").select("id, name, left_at").eq("group_id", g.id).is("left_at", null);
      const ids = ((people ?? []) as { id: string; name: string }[]).map((p) => p.id);
      if (!ids.length) continue;
      const { data: secrets } = await db.from("bunot_secrets").select("person_id, receiver_id, claimed_at, seen_at").in("person_id", ids);
      const inDraw = ((secrets ?? []) as { person_id: string; receiver_id: string | null; claimed_at: string | null; seen_at: string | null }[]).filter((x) => x.receiver_id);
      const waiting = inDraw.filter((x) => !(x.claimed_at && x.seen_at)).map((x) => (people as { id: string; name: string }[]).find((p) => p.id === x.person_id)!.name);
      if (!waiting.length) continue; // everyone has opened: nothing to say (a latecomer can still bring it back)

      // claim this nudge (a second run finds nothing to claim)
      const { data: claimed } = await db
        .from("bunot_groups")
        .update({ nudges_sent: g.nudges_sent + 1, last_nudged_on: today })
        .eq("id", g.id)
        .eq("nudges_sent", g.nudges_sent)
        .select("id");
      if (!claimed?.length) continue;

      const { data: owner } = await db.from("profiles").select("email").eq("id", g.owner_id).maybeSingle();
      if (!owner?.email) continue;

      const mail = bunotNudgeMail({ site, name: g.name, code: g.code, joinMode: g.join_mode, groupId: g.id, waiting, last: g.nudges_sent + 1 === NUDGE_AFTER.length });
      await sendMail(
        { from: FROM, to: owner.email as string, subject: mail.subject, html: mail.html },
        `bunot-nudge-${g.id}-${g.nudges_sent + 1}`,
      );
      report.nudges++;
    } catch (e) {
      report.errors.push(`bunot nudge ${g.id}: ${e instanceof Error ? e.message : e}`);
    }
  }
  return report;
}

/** The follow-up email: who still hasn't opened their paper, and a message for the group chat. */
export function bunotNudgeMail(o: { site: string; name: string; code: string; joinMode: string; groupId: string; waiting: string[]; last: boolean }) {
  const w = o.waiting.length;
  const names = w <= 12 ? o.waiting : [...o.waiting.slice(0, 11), `+${w - 11} more`];
  const message = [
    `Reminder for ${o.name} 🎄`,
    o.joinMode === "list"
      ? `Haven’t opened your paper yet? Tap your name and set a PIN:\n${o.site}/bunot/${o.code}`
      : `Haven’t opened your paper yet? Tap your name and enter your PIN:\n${o.site}/bunot/${o.code}\nNo PIN yet? Open the link we sent when you RSVP’d.`,
  ].join("\n");
  const subject = w === 1 ? `1 person hasn’t opened their paper for ${o.name}` : `${w} people haven’t opened their paper for ${o.name}`;
  const body = `<p style="margin:0 0 10px;">Still waiting on ${w === 1 ? "this one" : "these"} in ${esc(o.name)}:</p>${slips(names)}${chatBox(message)}${
    o.last
      ? `<p style="margin:18px 0 0;color:#6b6457;font-size:14px;">That’s our last reminder. Your dashboard shows who has opened theirs.</p>`
      : `<p style="margin:18px 0 0;color:#6b6457;font-size:14px;">We’ll check once more in two days.</p>`
  }${o.joinMode === "list" ? "" : `<p style="margin:8px 0 0;color:#6b6457;font-size:14px;">Need to send someone their own link? Tap Copy link next to their name on your dashboard.</p>`}`;
  const html = bunotLayout({ heading: w === 1 ? "One paper still folded" : `${w} papers still folded`, body, cta: { label: "Open your exchange", url: `${o.site}/tools/bunot/${o.groupId}` }, footer: `You’re receiving this because you organize ${esc(o.name)} on Bunot.`, preheader: "Post one more reminder in the group chat." });
  return { subject, html };
}
