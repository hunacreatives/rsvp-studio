import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { esc } from "./_lib/email.js";
import { brandFooter, emailHead, FROM, makeSendMail, preheaderHtml } from "./_lib/support-mail.js";
import { captureError } from "./_lib/sentry.js";

// Pamasko, midnight on Christmas: "Your gifts are ready" to every tree owner we can reach (the email
// they typed on their tree page, or the account they saved it to), as their own midnight passes.
// Vercel Cron, every minute on Dec 24–25 UTC (vercel.json): midnight in Manila is 16:00 UTC on the 24th,
// and the last time zones reach Christmas at 12:00 UTC on the 25th.
//
// Each run claims up to 120 due trees (notified_at, in one UPDATE, so two runs can't take the same
// tree), sends, and gives back the ones it couldn't send so the next run tries again. Resend also
// drops a repeat with the same idempotency key. Trees without gifts get no email.
// The link carries the tree's email key (supabase/pamasko-midnight.sql): it opens as the owner on any phone.

const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
const resendClient = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const sendMail = makeSendMail(resendClient);
const SITE = "https://thersvpstudio.com";
const BATCH = 120;

type Due = { id: string; code: string; name: string; notify_email: string | null; owner_id: string | null; email_key: string | null };

const INK = "#000727", RUBY = "#c8343f", PAPER = "#fffdf8";

export function giftEmail(t: { name: string; count: number; friends: number; link: string }) {
  const first = esc(t.name.split(/\s+/)[0] || t.name);
  const gifts = t.count === 1 ? "1 gift is" : `${t.count} gifts are`;
  const who = t.friends === 1 ? "a friend" : `${t.friends} friends`;
  const bulbs = ["#e5484d", "#f5b83d", "#3fae6a", "#5b8def", "#f28cb1", "#e5484d", "#f5b83d", "#3fae6a", "#5b8def"]
    .map((c) => `<span style="display:inline-block;width:12px;height:16px;margin:0 7px;border-radius:50%;background:${c};"></span>`)
    .join("");
  const button = `<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td align="center" bgcolor="${INK}" style="border-radius:999px;background:${INK};"><a href="${t.link}" style="display:inline-block;padding:16px 34px;font-size:16px;font-weight:700;color:#ffffff !important;text-decoration:none;border-radius:999px;">Open my gifts</a></td></tr></table>`;
  return `<!doctype html><html><head>${emailHead()}</head>
<body style="margin:0;padding:0;background:#f6f3ec;" bgcolor="#f6f3ec">
${preheaderHtml(`It's Christmas! ${who[0].toUpperCase()}${who.slice(1)} left you ${t.count === 1 ? "a gift" : "gifts"}. Open them now.`)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f6f3ec" style="background:#f6f3ec;"><tr><td align="center" style="padding:24px 12px 32px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
<tr><td align="center" style="padding:6px 0 18px;"><a href="${SITE}"><img src="${SITE}/brand/logotype-dark.png" width="120" alt="The RSVP Studio" style="display:block;width:120px;height:auto;border:0;" /></a></td></tr>
<tr><td bgcolor="${PAPER}" style="background:${PAPER};border-radius:28px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding:22px 10px 0;font-size:0;line-height:0;">${bulbs}</td></tr>
<tr><td align="center" style="padding:26px 30px 0;">
<p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:18px;color:#25265e !important;">Pamasko</p>
<p style="margin:8px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:32px;line-height:1.2;color:${INK} !important;">Merry Christmas, ${first}!</p>
<p style="margin:14px 0 0;font-size:16px;line-height:1.6;color:#3c3d57 !important;">It's midnight. ${gifts} waiting under your tree, from ${who}.</p>
</td></tr>
<tr><td align="center" style="padding:22px 30px 0;font-size:56px;line-height:1;">🎁</td></tr>
<tr><td align="center" style="padding:22px 30px 6px;">${button}</td></tr>
<tr><td align="center" style="padding:14px 36px 28px;">
<p style="margin:0;font-size:14px;line-height:1.6;color:#6b6b7c !important;">Then make your <b style="color:${INK} !important;">Christmas recap</b>, a little video of everyone who left you a&nbsp;gift, for your&nbsp;story.</p>
</td></tr>
${brandFooter("You're getting this because you made a Pamasko tree.", { tagline: `Merry Christmas from all of us<br />at The&nbsp;RSVP&nbsp;Studio <span style="color:${RUBY} !important;">♥</span>` })}
</table></td></tr></table>
</td></tr></table></body></html>`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return res.status(500).json({ error: "CRON_SECRET is not set" });
  if (req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: "Unauthorized" });
  const started = Date.now();
  const report = { due: 0, sent: 0, noGifts: 0, noEmail: 0, retryLater: 0, errors: [] as string[] };
  try {
    const now = new Date().toISOString();
    // the next due trees, then claim them (only those still unclaimed: a run alongside can't double up)
    const { data: next, error: e1 } = await supabaseAdmin
      .from("pamasko_trees")
      .select("id")
      .is("notified_at", null)
      .lte("opens_at", now)
      .eq("hidden", false)
      .or("notify_email.not.is.null,owner_id.not.is.null")
      .order("opens_at")
      .limit(BATCH);
    if (e1) throw e1;
    if (!next?.length) return res.status(200).json(report);
    const { data: claimed, error: e2 } = await supabaseAdmin
      .from("pamasko_trees")
      .update({ notified_at: now })
      .in("id", next.map((r) => r.id))
      .is("notified_at", null)
      .select("id, code, name, notify_email, owner_id, email_key");
    if (e2) throw e2;
    const trees = (claimed ?? []) as Due[];
    report.due = trees.length;

    const ids = trees.map((t) => t.id);
    const { data: gifts } = await supabaseAdmin.from("pamasko_gifts").select("tree_id, from_name").in("tree_id", ids).eq("hidden", false);
    const count = new Map<string, number>();
    const friends = new Map<string, Set<string>>();
    for (const g of gifts ?? []) {
      count.set(g.tree_id, (count.get(g.tree_id) ?? 0) + 1);
      if (!friends.has(g.tree_id)) friends.set(g.tree_id, new Set());
      friends.get(g.tree_id)!.add(String(g.from_name).trim().toLowerCase());
    }
    const owners = [...new Set(trees.filter((t) => !t.notify_email && t.owner_id).map((t) => t.owner_id!))];
    const ownerEmail = new Map<string, string>();
    if (owners.length) {
      const { data: people } = await supabaseAdmin.from("profiles").select("id, email").in("id", owners);
      for (const p of people ?? []) if (p.email) ownerEmail.set(p.id, p.email);
    }

    const unsent: string[] = [];
    let i = 0;
    const worker = async () => {
      while (i < trees.length) {
        const t = trees[i++];
        if (Date.now() - started > 50_000) {
          unsent.push(t.id);
          continue;
        }
        const n = count.get(t.id) ?? 0;
        if (!n) {
          report.noGifts++;
          continue;
        }
        const to = t.notify_email ?? (t.owner_id ? ownerEmail.get(t.owner_id) : undefined);
        if (!to) {
          report.noEmail++;
          continue;
        }
        const link = `${SITE}/pamasko/${t.code}${t.email_key ? `?k=${t.email_key}` : ""}`;
        try {
          await sendMail(
            {
              from: FROM,
              to,
              subject: `🎁 ${t.name.split(/\s+/)[0]}, your Christmas gifts are ready`,
              html: giftEmail({ name: t.name, count: n, friends: friends.get(t.id)?.size ?? n, link }),
            },
            `pamasko-midnight-${t.id}`,
          );
          report.sent++;
        } catch (e) {
          unsent.push(t.id);
          report.errors.push(`${t.code}: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if (unsent.length) {
      report.retryLater = unsent.length;
      await supabaseAdmin.from("pamasko_trees").update({ notified_at: null }).in("id", unsent);
    }
  } catch (e) {
    report.errors.push(e instanceof Error ? e.message : String(e));
    await captureError(e, "pamasko-midnight").catch(() => undefined);
  }
  return res.status(report.errors.length ? 207 : 200).json(report);
}
