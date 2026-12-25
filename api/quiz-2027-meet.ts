import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { clean } from "./_lib/email.js";
import { emailProblem } from "./_lib/email-check.js";
import { bandOf, cleanHandle, makeMeets, nextRound, ROUNDS, WIPE, type Person } from "./_lib/quiz-2027-meet.js";
import { stateOf, type View } from "./_lib/quiz-2027-meet-state.js";
import { meetMail } from "./_lib/quiz-2027-meet-mail.js";
import { quizConfirm, quizPerson } from "./_lib/quiz-2027-report.js";
import { captureError } from "./_lib/sentry.js";
import { FROM, makeSendMail, STUDIO_INBOX } from "./_lib/support-mail.js";

// The 2027 quiz, "Meet your match on January 1" (supabase/quiz-2027-meet.sql).
//   POST { op: "join", … }                → saves a place and emails the confirm link with their report
//   POST { op: "me", key }                → what this person may see now (opening the link confirms the email)
//   POST { op: "answer", key, group, yes } → yes or no to a match
//   POST { op: "report", key, group, who } → hides that person at once, for everyone
//   POST { op: "leave", key }             → deletes this person
//   POST { op: "remove", net, handle }    → "this is my handle, take it off", no account needed
//   GET  (Vercel Cron, every minute)      → makes the matches when sign-ups close, sends what is due, deletes it all on Jan 31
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
const linkOf = (id: string) => `${SITE}?m=${id}.${sign(id)}`;
function idOf(key: unknown): string | null {
  const m = /^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.([0-9a-f]{32})$/.exec(typeof key === "string" ? key : "");
  return m && timingSafeEqual(Buffer.from(m[2]), Buffer.from(sign(m[1]))) ? m[1] : null;
}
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
      const ok = await rpc<boolean>("quiz2027_meet_takedown", { p_net: net, p_handle: handle, p_key: scramble(`${net}:${handle}`), p_ip: ip });
      return ok ? res.status(200).json({ ok: true }) : no(429, `Too many today. Email ${STUDIO_INBOX} and we will help.`);
    }
    const id = idOf(body.key);
    if (!id) return no(400, "This link does not work. Open the one in your email.");
    const group = Number.isInteger(body.group) ? body.group : -1;
    if (body.op === "answer") {
      const now = Date.now(), open = ROUNDS.some((r) => now >= r.open && now < r.until);
      if (open && typeof body.yes === "boolean" && (await rpc<boolean>("quiz2027_meet_answer", { p_id: id, p_group: group, p_yes: body.yes })) && body.yes) await sendDue(20, Date.now() + 8000).catch((e) => captureError(e, "quiz-2027 meet both"));
    } else if (body.op === "report") {
      const who = await rpc<{ net: string; handle: string } | null>("quiz2027_meet_report", { p_id: id, p_group: group, p_who: Number.isInteger(body.who) ? body.who : 0 });
      if (who) await supabaseAdmin.from("quiz2027_meet_blocked").upsert({ key: scramble(`${who.net}:${who.handle}`) });
    } else if (body.op === "leave") {
      const { error } = await supabaseAdmin.from("quiz2027_meet_people").delete().eq("id", id);
      if (error) throw error;
      return res.status(200).json({ state: "gone" });
    } else if (body.op !== "me") return no(400, SORRY);
    const view = await rpc<View | null>("quiz2027_meet_view", { p_id: id });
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
  const claim = await rpc<{ id?: number; stop?: string }>("quiz2027_claim", { p_email: scramble(email), p_ip: ip, p_was: "match", p_me: person.me });
  if (claim.stop) return no(429, claim.stop === "email" ? "We already emailed you today. Please check your spam folder." : "Too many people from this network right now. Please try again in an hour.");
  const release = () => supabaseAdmin.rpc("quiz2027_release", { p_id: claim.id });
  try {
    const seat = await rpc<{ id?: string; known?: boolean; stop?: string }>("quiz2027_meet_join", {
      p: { email, net, handle, kind, backup: kind === "date" && body.backup === true, band, iam: kind === "date" ? iam : null, want: kind === "date" ? want : null, hope: body.hope, country: person.country, me: person.me, t: person.t },
      p_key: scramble(`${net}:${handle}`), p_ip: ip,
    });
    if (!seat.id) {
      await release();
      if (seat.stop === "handle") return no(409, `That handle is already in. If it is yours and you did not add it, remove it at thersvpstudio.com/2027?remove=1`);
      if (seat.stop === "blocked") return no(409, `That handle cannot join. Email ${STUDIO_INBOX} if this is a mistake.`);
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
async function sendDue(limit: number, until: number) {
  type Due = { person_id: string; round: number; what: "match" | "none" | "both"; email: string; me: string; kind: "date" | "friend"; others: string[] };
  const list = (await rpc<Due[]>("quiz2027_meet_due", { p_limit: limit })) ?? [], done: Pick<Due, "person_id" | "round" | "what">[] = [], errors: string[] = [];
  let i = 0;
  const worker = async () => {
    while (i < list.length && Date.now() < until) {
      const d = list[i++];
      try {
        // the others left or were reported before this went out: nothing to announce, and the page says so
        if (d.what === "none" || d.others.length) {
          const m = meetMail(d.what, { round: d.round, kind: d.kind, me: d.me, others: d.others, link: linkOf(d.person_id) });
          await sendMail({ from: FROM, to: d.email, replyTo: STUDIO_INBOX, subject: m.subject, html: m.html, text: plain(m.html) }, `quiz-2027-meet-${d.what}-${d.round}-${d.person_id}`);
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

async function cron(req: VercelRequest, res: VercelResponse) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return res.status(500).json({ error: "CRON_SECRET is not set" });
  if (req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: "Unauthorized" });
  const now = Date.now();
  try {
    if (now >= WIPE) {
      await rpc("quiz2027_meet_wipe");
      return res.status(200).json({ wiped: true });
    }
    // sign-ups for a round have closed: make its matches, once
    const round = [...ROUNDS].reverse().find((r) => now >= r.close && now < r.until);
    let made: { meets: number; left: number } | null = null;
    if (round) {
      const { data, error } = await supabaseAdmin.from("quiz2027_meet_rounds").select("round").eq("round", round.round).maybeSingle();
      if (error) throw error;
      if (!data) {
        const pool = await rpc<{ people: Person[]; met: [string, string][] }>("quiz2027_meet_pool"), r = makeMeets(pool.people, pool.met);
        if (await rpc<boolean>("quiz2027_meet_save", { p_round: round.round, p_meets: r.meets, p_left: r.left, p_open: new Date(round.open).toISOString() })) made = { meets: r.meets.length, left: r.left.length };
      }
    }
    const mail = await sendDue(BATCH, now + SEND_UNTIL);
    if (mail.errors.length) await captureError(new Error(`${mail.errors.length} match emails failed: ${mail.errors[0]}`), "quiz-2027 meet mail");
    return res.status(200).json({ made, ...mail });
  } catch (err) {
    await captureError(err, "quiz-2027 meet cron");
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
