import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { clean } from "./_lib/email.js";
import { emailProblem, inbox } from "./_lib/email-check.js";
import { bandOf, cleanHandle, makeMeets, nextRound, ROUNDS, TELL, WIPE, type Person } from "./_lib/quiz-2027-meet.js";
import { stateOf, type View } from "./_lib/quiz-2027-meet-state.js";
import { goneMail, meetMail, openMail } from "./_lib/quiz-2027-meet-mail.js";
import { quizConfirm, quizPerson } from "./_lib/quiz-2027-report.js";
import { captureError } from "./_lib/sentry.js";
import { FROM, makeSendMail, STUDIO_INBOX } from "./_lib/support-mail.js";

// The 2027 quiz, "Meet your match on January 1" (supabase/quiz-2027-meet.sql).
//   POST { op: "join", … }                → saves a place and emails the confirm link with their report
//   POST { op: "me", key }                → what this person may see now. Opening the link changes nothing
//   POST { op: "confirm", key }           → "yes, this is me": now they are in
//   POST { op: "answer", key, group, yes } → yes or no to a match
//   POST { op: "report", key, group, ref } → after both said yes: that person is out at once, for everyone
//   POST { op: "leave", key }             → deletes this person
//   POST { op: "remove", net, handle }    → "this is my handle, take it off", no account needed
//   GET  (Vercel Cron, every minute)      → on December 28, tells everyone who asked that the quiz is open. Then makes the matches when sign-ups close, sends what is due, tells us how it went, deletes it all on Jan 31
//
// The key in an email is the person's id with our signature, so it cannot be guessed. A handle leaves
// this server only when both people said yes. Nobody checks anything by hand.

const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
const sendMail = makeSendMail(process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null);
const SITE = "https://thersvpstudio.com/2027", SORRY = "Something went wrong. Please try again.";
const BATCH = 400, SEND_UNTIL = 45_000;

// the same scramble as api/quiz-2027.ts, so one address has one daily limit across both
const scramble = (v: string) => createHash("sha256").update(`quiz-2027:${v}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`).digest("hex").slice(0, 40);
const sign = (id: string) => createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").update(`quiz-2027-meet:${id}`).digest("hex").slice(0, 32);
const mailKey = (email: string) => scramble(`mail:${inbox(email)}`);
const linkOf = (id: string) => `${SITE}?m=${id}.${sign(id)}`;
function idOf(key: unknown): string | null {
  const m = /^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.([0-9a-f]{32})$/.exec(typeof key === "string" ? key : "");
  return m && timingSafeEqual(Buffer.from(m[2]), Buffer.from(sign(m[1]))) ? m[1] : null;
}
const block = async (key: string) => { const { error } = await supabaseAdmin.from("quiz2027_meet_blocked").upsert({ key }); if (error) throw error; };
const count = (event: string) => supabaseAdmin.rpc("quiz2027_count", { p_event: event }).then(() => undefined, () => undefined);
async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabaseAdmin.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
}
const plain = (html: string) =>
  html.replace(/<head>[\s\S]*?<\/head>/, "").replace(/<div style="display:none[\s\S]*?<\/div>/, "")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (_, url: string, words: string) => { const w = words.replace(/<[^>]+>/g, "").trim(); return w ? `${w} (${url.replace(/&amp;/g, "&")}) ` : ""; })
    .replace(/<\/(p|div|tr|table)>/g, "\n").replace(/<br>/g, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return cron(req, res);
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
  const network = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim(), ip = network ? scramble(network) : null;
  const no = (code: number, error: string) => res.status(code).json({ error });
  try {
    if (body.op === "join") return await join(body, ip, res);
    if (body.op === "remove") {
      const handle = cleanHandle(body.handle), net = body.net === "tiktok" ? "tiktok" : "instagram";
      if (!handle) return no(400, "Please check the handle.");
      if (Date.now() >= WIPE) return res.status(200).json({ ok: true }); // nobody is in the match any more, and we keep nothing
      const gone = await rpc<{ emails: string[] } | null>("quiz2027_meet_takedown", { p_net: net, p_handle: handle, p_key: scramble(`${net}:${handle}`), p_ip: ip });
      if (!gone) return no(429, `Too many today. Email ${STUDIO_INBOX} and we will help.`);
      const m = goneMail(handle);
      for (const to of gone.emails) await sendMail({ from: FROM, to, replyTo: STUDIO_INBOX, subject: m.subject, html: m.html, text: plain(m.html) }).catch((e) => captureError(e, "quiz-2027 meet gone"));
      return res.status(200).json({ ok: true });
    }
    const id = idOf(body.key);
    if (!id) return no(400, "This link does not work. Open the one in your email.");
    const group = Number.isInteger(body.group) ? body.group : -1;
    if (body.op === "answer") {
      const now = Date.now(), open = ROUNDS.find((r) => now >= r.open && now < r.until);
      if (open && typeof body.yes === "boolean" && (await rpc<boolean>("quiz2027_meet_answer", { p_id: id, p_group: group, p_yes: body.yes, p_round: open.round })) && body.yes) await sendDue(3, Date.now() + 8000, group as number).catch((e) => captureError(e, "quiz-2027 meet both"));
    } else if (body.op === "report") {
      const who = await rpc<{ net: string; handle: string; email: string } | null>("quiz2027_meet_report", { p_id: id, p_group: group, p_ref: clean(body.ref, 12) });
      if (who) { await block(scramble(`${who.net}:${who.handle}`)); await block(mailKey(who.email)); }
    } else if (body.op === "leave") {
      // after a match, the same person cannot come back under another handle and meet the same people again
      const left = await rpc<{ email: string | null; met: boolean }>("quiz2027_meet_leave", { p_id: id });
      if (left.email && left.met) await block(mailKey(left.email));
      return res.status(200).json({ state: "gone" });
    } else if (body.op !== "me" && body.op !== "confirm") return no(400, SORRY);
    const view = await rpc<View | null>(body.op === "confirm" && nextRound(Date.now()) ? "quiz2027_meet_view" : "quiz2027_meet_see", { p_id: id });
    if (!view) return res.status(200).json({ state: "gone" });
    const state = stateOf(view, Date.now());
    if (view.first) await count("meet_in");
    return res.status(200).json(state);
  } catch (err) {
    await captureError(err, "quiz-2027 meet");
    return no(500, "We could not reach the match. Please try again in a minute.");
  }
}

async function join(body: Record<string, unknown>, ip: string | null, res: VercelResponse) {
  const no = (code: number, error: string) => res.status(code).json({ error });
  if (clean(body.website, 200)) return res.status(200).json({ ok: true }); // hidden field: only bots fill it in
  const round = nextRound(Date.now());
  if (!round) return no(400, "The match is over. Thank you for playing.");
  const answers = { a: body.a, b: body.b, topics: body.topics }, person = quizPerson({ ...answers, country: body.country }), band = bandOf(body.year);
  if (!person) return no(400, "Something went wrong. Please play again.");
  if (band === null || body.agree !== true) return no(400, "The match is for people who are 18 or older.");
  const kind = body.kind === "friend" ? "friend" : "date", iam = ["w", "m", "n"].includes(String(body.iam)) ? body.iam : null, want = ["w", "m", "n", "any"].includes(String(body.want)) ? body.want : null;
  if ((kind === "date" && (!iam || !want)) || !Number.isInteger(body.hope) || (body.hope as number) < 0 || (body.hope as number) > 4) return no(400, SORRY);
  const net = body.net === "tiktok" ? "tiktok" : "instagram", handle = cleanHandle(body.handle);
  if (!handle) return no(400, `Please check your ${net === "tiktok" ? "TikTok" : "Instagram"} handle.`);
  const email = clean(body.email, 300).toLowerCase(), problem = await emailProblem(email);
  if (problem) return no(400, problem);

  // two emails a day for each address, so nobody can use us to flood somebody else's inbox
  const claim = await rpc<{ id?: number; stop?: string }>("quiz2027_claim", { p_email: scramble(inbox(email)), p_ip: ip, p_was: "match", p_me: person.me });
  if (claim.stop) return no(429, claim.stop === "email" ? "We already emailed you today. Please check your spam folder." : "Too many people from this network right now. Please try again in an hour.");
  const release = () => supabaseAdmin.rpc("quiz2027_release", { p_id: claim.id });
  try {
    const seat = await rpc<{ id?: string; known?: boolean; stop?: string }>("quiz2027_meet_join", {
      p: { email, net, handle, kind, backup: kind === "date" && body.backup === true, band, iam: kind === "date" ? iam : null, want: kind === "date" ? want : null, hope: body.hope, country: person.country, me: person.me, t: person.t, mail_key: mailKey(email) },
      p_key: scramble(`${net}:${handle}`), p_ip: ip,
    });
    if (!seat.id) {
      // this try counts, so nobody can go through a list of people. A handle that is already in is never mentioned at all
      if (seat.stop === "blocked") return no(409, `You cannot join the match with these details. Email ${STUDIO_INBOX} if this is a mistake.`);
      await release();
      return no(429, seat.stop === "email" ? "We just emailed you. Please check your spam folder." : "Too many people from this network right now. Please try again in an hour.");
    }
    const mail = quizConfirm(answers, linkOf(seat.id), round.day);
    if (!mail) throw new Error("no report for these answers");
    // someone who is already in gets their own link again, and the page says the same thing either way
    await sendMail({ from: FROM, to: email, replyTo: STUDIO_INBOX, subject: mail.subject, html: mail.html, text: plain(mail.html) });
    await count("meet_join");
    return res.status(200).json({ ok: true, day: round.day });
  } catch (err) {
    await release();
    throw err;
  }
}

/** Sends the emails that are due. A failed one is taken again after 3 minutes; Resend drops a repeat with the same key. */
async function sendDue(limit: number, until: number, group: number | null = null) {
  type Due = { person_id: string; round: number; what: "match" | "none" | "both" | "third"; email: string; me: string; kind: "date" | "friend"; others: string[] };
  const list = (await rpc<Due[]>("quiz2027_meet_due", { p_limit: limit, p_group: group })) ?? [], done: Pick<Due, "person_id" | "round" | "what">[] = [], errors: string[] = [];
  let i = 0;
  const worker = async () => {
    while (i < list.length && Date.now() < until) {
      const d = list[i++];
      try {
        // their match left before this went out: they still hear from us. With nobody left who said yes, there is nothing to say
        const what = d.what === "match" && !d.others.length ? "none" : d.what;
        if (what === "none" || d.others.length) {
          const m = meetMail(what, { round: d.round, kind: d.kind, me: d.me, others: d.others, link: linkOf(d.person_id) });
          await sendMail({ from: FROM, to: d.email, replyTo: STUDIO_INBOX, subject: m.subject, html: m.html, text: plain(m.html) }, `quiz-2027-meet-${what}-${d.round}-${d.person_id}`);
          if (d.what === "both") await count("meet_both");
        }
        done.push({ person_id: d.person_id, round: d.round, what: d.what });
      } catch (e) {
        errors.push(e instanceof Error ? e.message : String(e));
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (done.length) await rpc("quiz2027_meet_sent", { p: done });
  return { due: list.length, sent: done.length, errors };
}

/** December 28, 8 AM: "the quiz is open", once to each person who asked. Their address is deleted when it is sent. */
async function sendOpen(limit: number, until: number) {
  const list = (await rpc<{ id: string; email: string }[]>("quiz2027_notify_due", { p_limit: limit })) ?? [], done: string[] = [], errors: string[] = [], m = openMail(), text = plain(m.html);
  let i = 0;
  const worker = async () => {
    while (i < list.length && Date.now() < until) {
      const d = list[i++];
      try {
        await sendMail({ from: FROM, to: d.email, replyTo: STUDIO_INBOX, subject: m.subject, html: m.html, text }, `quiz-2027-open-${d.id}`);
        done.push(d.id);
      } catch (e) {
        errors.push(e instanceof Error ? e.message : String(e));
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (done.length) await rpc("quiz2027_notify_sent", { p_ids: done });
  if (errors.length) await captureError(new Error(`${errors.length} "quiz is open" emails failed: ${errors[0]}`), "quiz-2027 open mail");
  return done.length;
}

/** A short note to our own inbox. The key sends each one once, even though the job runs every minute. */
const tell = (key: string, subject: string, text: string) =>
  sendMail({ from: FROM, to: STUDIO_INBOX, subject, html: `<p style="font:16px/1.5 Georgia,serif">${text}</p>`, text }, `quiz-2027-meet-note-${key}`).then(() => undefined, (e) => captureError(e, "quiz-2027 meet note"));
const NOTE = 30 * 60_000;

async function cron(req: VercelRequest, res: VercelResponse) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return res.status(500).json({ error: "CRON_SECRET is not set" });
  if (req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: "Unauthorized" });
  const now = Date.now();
  try {
    if (now >= WIPE) {
      await rpc("quiz2027_meet_wipe");
      await rpc("quiz2027_notify_wipe");
      return res.status(200).json({ wiped: true });
    }
    // before the first match there is nothing else to do
    if (now < ROUNDS[0].close) return res.status(200).json({ told: now >= TELL ? await sendOpen(BATCH, now + SEND_UNTIL) : 0 });
    // sign-ups for a round have closed: make its matches, once
    const round = [...ROUNDS].reverse().find((r) => now >= r.close && now < r.until);
    let made: { meets: number; left: number } | null = null;
    if (round) {
      const { data, error } = await supabaseAdmin.from("quiz2027_meet_rounds").select("round").eq("round", round.round).maybeSingle();
      if (error) throw error;
      if (!data) {
        if (now > round.close + 10 * 60_000) await tell(`late-${round.round}`, `2027 match: ${round.day} is not ready yet`, `The matches for ${round.day} should have been made at noon, Manila time, and they are not there yet. The job tries again every minute. If no second email says they are ready, ask Claude to look at it.`);
        const pool = await rpc<{ people: Person[]; twice: string[]; met: [string, string][] }>("quiz2027_meet_pool"), r = makeMeets(pool.people, pool.met);
        r.left.push(...pool.twice);
        if (await rpc<boolean>("quiz2027_meet_save", { p_round: round.round, p_meets: r.meets, p_left: r.left, p_open: new Date(round.open).toISOString() })) {
          made = { meets: r.meets.length, left: r.left.length };
          await tell(`made-${round.round}`, `2027 match: ${round.day} is ready`, `${made.meets} matches are made, and ${made.left} people have nobody this time. Everyone gets their email at 8 PM, Manila time.`);
        }
      }
    }
    const mail = await sendDue(BATCH, now + SEND_UNTIL);
    if (round && now >= round.open + NOTE && now < round.open + NOTE + 5 * 60_000) {
      const { count: waiting, error } = await supabaseAdmin.from("quiz2027_meet_mail").select("person_id", { count: "exact", head: true }).eq("round", round.round).is("sent_at", null);
      if (error) throw error;
      await tell(`sent-${round.round}`, `2027 match: ${waiting ? `${waiting} emails still waiting` : "all emails are out"}`, waiting ? `It is 8:30 PM and ${waiting} emails for ${round.day} have not gone out yet. The job keeps trying for about 3 hours.` : `It is 8:30 PM and every email for ${round.day} has gone out.`);
    }
    if (mail.errors.length) await captureError(new Error(`${mail.errors.length} match emails failed: ${mail.errors[0]}`), "quiz-2027 meet mail");
    return res.status(200).json({ made, ...mail });
  } catch (err) {
    await captureError(err, "quiz-2027 meet cron");
    const why = err instanceof Error ? err.message : String(err);
    await tell(`error-${Math.floor(now / 3_600_000)}`, "2027 match: something failed", `The match job stopped with this error: ${why.replace(/[<>&]/g, " ")}. It tries again every minute. You get this email at most once an hour.`);
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
