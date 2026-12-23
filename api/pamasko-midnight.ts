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
// Each run takes up to 120 due trees (pamasko_due_claim: two runs never take the same tree), sends,
// and marks them done (notify_sent_at). A failed send is tried again 3 minutes later, 6 tries at most;
// a run that dies mid-way leaves its trees to the next run, and Resend drops a repeat with the same
// idempotency key, so nobody gets two. Trees without gifts get no email.
// The link carries the tree's email key (supabase/pamasko-midnight.sql): it opens as the owner on any phone.

const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
const resendClient = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const sendMail = makeSendMail(resendClient);
const SITE = "https://thersvpstudio.com";
const BATCH = 120;
const SEND_UNTIL = 35_000; // no new sends after 35 s of the 60 s the function gets
const SEND_TIMEOUT = 12_000;

type Due = { id: string; code: string; name: string; email: string | null; email_key: string | null; gifts: number; friends: number };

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
  const done: string[] = []; // sent, or nothing to send: never again
  const giveBack: string[] = []; // not tried this run (out of time): the next run takes them straight away
  let trees: Due[] = [];
  try {
    // takes the next due trees and counts their gifts in the database (supabase/pamasko-midnight-2.sql)
    const { data, error } = await supabaseAdmin.rpc("pamasko_due_claim", { p_limit: BATCH });
    if (error) throw error;
    trees = (data ?? []) as Due[];
    report.due = trees.length;

    let i = 0;
    const worker = async () => {
      while (i < trees.length) {
        const t = trees[i++];
        if (Date.now() - started > SEND_UNTIL) {
          giveBack.push(t.id);
          continue;
        }
        if (!t.gifts) {
          report.noGifts++;
          done.push(t.id);
          continue;
        }
        if (!t.email) {
          report.noEmail++;
          done.push(t.id);
          continue;
        }
        const link = `${SITE}/pamasko/${t.code}${t.email_key ? `?k=${t.email_key}` : ""}`;
        try {
          await withTimeout(
            sendMail(
              {
                from: FROM,
                to: t.email,
                subject: `🎁 ${t.name.split(/\s+/)[0]}, your Christmas gifts are ready`,
                html: giftEmail({ name: t.name, count: t.gifts, friends: t.friends || t.gifts, link }),
              },
              `pamasko-midnight-${t.id}`,
            ),
            SEND_TIMEOUT,
          );
          report.sent++;
          done.push(t.id);
        } catch (e) {
          // left taken: the next run after 3 minutes tries again, up to 6 times in all
          report.retryLater++;
          report.errors.push(`${t.code}: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  } catch (e) {
    report.errors.push(e instanceof Error ? e.message : String(e));
    await captureError(e, "pamasko-midnight").catch(() => undefined);
  }
  // a tree marked here is finished; one we couldn't mark is simply taken again in 3 minutes (no double
  // email: Resend drops a repeat with the same idempotency key)
  const mark = async (ids: string[], patch: Record<string, unknown>, what: string) => {
    if (!ids.length) return;
    const { error } = await supabaseAdmin.from("pamasko_trees").update(patch).in("id", ids);
    if (error) {
      report.errors.push(`${what}: ${error.message}`);
      await captureError(error, `pamasko-midnight ${what}`).catch(() => undefined);
    }
  };
  await mark(done, { notify_sent_at: new Date().toISOString() }, "mark sent");
  report.retryLater += giveBack.length;
  await mark(giveBack, { notified_at: null }, "give back");
  return res.status(report.errors.length ? 207 : 200).json(report);
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out after ${ms / 1000} s`)), ms);
    p.then(
      (v) => (clearTimeout(timer), resolve(v)),
      (e) => (clearTimeout(timer), reject(e)),
    );
  });
}
