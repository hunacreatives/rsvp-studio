import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { clean } from "./_lib/email.js";
import { emailProblem, inbox } from "./_lib/email-check.js";
import { nearHome, nearPart } from "./_lib/quiz-2027-near.js";
import { OPENS } from "./_lib/quiz-2027-meet.js";
import { QUIZ_ME, QUIZ_PARTS, QUIZ_PLACES, quizPlace, quizReport } from "./_lib/quiz-2027-report.js";
import { captureError } from "./_lib/sentry.js";
import { FROM, makeSendMail, STUDIO_INBOX } from "./_lib/support-mail.js";

// The 2027 quiz (thersvpstudio.com/2027, made from quiz-2027/) talks to this.
//   POST { op: "report", email, adult, a, b, topics } → emails that person their full report, once
//   POST { op: "crowd" }                             → the map as it is now. We never send how many people are on it
//   POST { op: "join", country, pool, a, b, topics }  → puts a country, a character and two answers on the map (now: they finished just now), gives back the map (supabase/quiz-2027-map.sql)
//   POST { op: "part", key, part }                    → somebody in the Philippines says which province. key: what their phone got when they joined (supabase/quiz-2027-provinces.sql)
//                                                       part "auto": our guess from their connection, only when nothing is there yet. part "": take it off
//   POST { op: "move", key, country }                 → they said which country they are in, and it is not the one their clock said
//   POST { op: "near" }                               → only our guess of the country and the province, for the two questions. Nothing is saved
//   POST { op: "off", key }                           → takes that person off the map (they told us they are under 18)
//   POST { op: "notify", email, adult }                → before December 28: one email when the quiz opens (supabase/quiz-2027-notify.sql)
//   POST { op: "count", event }                       → adds one to today's number for that page
//
// Only the answers are sent (which option, 0–4) and, for the typed question, the names of the topics the
// page recognised. The words they typed never leave the phone, so nobody can put their own text in our
// email. The report is written here from the answers. We keep a scrambled copy of the address (to stop
// repeats), never the address itself: supabase/quiz-2027.sql.

const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
const sendMail = makeSendMail(process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null);

const EVENTS = ["soon", "open", "open_friend", "start", "was", "finish", "report_page", "video", "photo", "match", "us", "send", "sent", "map", "meet", "meet_join", "meet_in", "meet_both", ...QUIZ_ME.map((who) => `is:${who}`)]; // is: who somebody got, counted when they finish
const KEY = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/; // what a phone got when it joined the map
const scramble = (v: string) => createHash("sha256").update(`quiz-2027:${v}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`).digest("hex").slice(0, 40);
const LIMIT: Record<string, string> = {
  email: "We already sent this report today. Please check your spam folder.",
  network: "Too many reports from this network right now. Please try again in an hour.",
  full: "So many people asked today that we have to pause. Please try again tomorrow.",
};
const plain = (html: string) =>
  html
    .replace(/<head>[\s\S]*?<\/head>/, "")
    .replace(/<div style="display:none[\s\S]*?<\/div>/, "")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (_, url: string, words: string) => { const w = words.replace(/<[^>]+>/g, "").trim(); return w ? `${w} (${url.replace(/&amp;/g, "&")}) ` : ""; })
    .replace(/<\/(p|div|tr|table)>/g, "\n").replace(/<br>/g, "\n").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();

// What the map says about a person: one answer about their 2026 and one about their 2027, picked by chance (the lines are in
// quiz-2027/src/said.js). The other answers are not kept
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
const twoAnswers = (a: unknown[], b: unknown[]) => {
  const codes = (v: unknown[], from: number, use: number[]) => use.filter((q) => typeof v[q - from] === "number").map((q) => `${q}.${v[q - from]}`);
  return `${pick(codes(a, 0, [1, 2, 3, 5]))},${pick(codes(b, 7, [7, 8, 9, 10, 11]))}`;
};

// what the page gets for each character: which one and where. Their answers stay with us
type Dot = { n: string; c: string; s?: string | null };
const shown = (people?: Dot[]) => (people ?? []).map(({ s: _s, ...dot }) => dot);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;

  if (body.op === "count") {
    if (EVENTS.includes(String(body.event))) {
      const { error } = await supabaseAdmin.rpc("quiz2027_count", { p_event: String(body.event) });
      if (error) console.error("quiz-2027 count", error.message);
    }
    return res.status(200).json({ ok: true });
  }
  if (body.op === "crowd" || body.op === "join") {
    // Who they are is worked out here from the answers, so nobody can invent a character. No pool: they only look, and nothing is added
    const joins = body.op === "join" && ["single", "friend", "none"].includes(String(body.pool));
    const place = joins ? quizPlace({ a: body.a, b: body.b, topics: body.topics, country: body.country ?? nearHome(req.headers) }) : null;
    if (joins && !place) return res.status(400).json({ error: "Something went wrong. Please try again." });
    const said = place ? twoAnswers(body.a as unknown[], body.b as unknown[]) : null;
    // the phone brings its own key. When we have that key already, the first try did arrive and only our answer got lost: nobody is added twice
    const own = place && KEY.test(String(body.key ?? "")) ? String(body.key) : null;
    const { data: here } = own ? await supabaseAdmin.from("quiz2027_people").select("said").eq("key", own).maybeSingle() : { data: null };
    let { data, error } = await supabaseAdmin.rpc("quiz2027_map", { p_add: joins && !here, p_country: place?.country ?? null, p_me: place?.me ?? null, p_said: said });
    // before supabase/quiz-2027-map.sql is run: the map without the answers
    if (error?.code === "PGRST202") ({ data, error } = await supabaseAdmin.rpc("quiz2027_join", { p_country: place?.country ?? "", p_me: place?.me ?? "", p_good: "", p_pool: joins ? "none" : null }));
    if (error) {
      await captureError(error, "quiz-2027 map");
      return res.status(500).json({ error: "The map is busy. Please try again." });
    }
    if (here) {
      // the map draws them itself, so they are not in the crowd as well
      const all = data as { people?: { n: string; c: string; s: string | null }[] };
      const me = all.people?.findIndex((p) => p.n === place!.me && p.c === place!.country && p.s === here.said) ?? -1;
      if (me >= 0) all.people!.splice(me, 1);
      return res.status(200).json({ ...all, people: shown(all.people), number: undefined, key: own, said: here.said, near: null, home: nearHome(req.headers) });
    }
    let key = (data as { key?: string } | null)?.key;
    if (own && key) {
      const { error: kept } = await supabaseAdmin.from("quiz2027_people").update({ key: own }).eq("key", key);
      if (!kept) key = own;
      else if (kept.code === "23505") { await supabaseAdmin.from("quiz2027_people").delete().eq("key", key); key = own; } // two tries at the same moment
      else await captureError(kept, "quiz-2027 key");
    }
    // they finished before everybody was added at the finish, so they may stand on the map already, without a place: now they have one
    if (place && body.now !== true) {
      const { data: old } = await supabaseAdmin.from("quiz2027_people").select("id").eq("country", "XX").eq("me", place.me).order("id").limit(1).maybeSingle();
      if (old) await supabaseAdmin.from("quiz2027_people").delete().eq("id", old.id);
    }
    // in the Philippines: a first guess of the province, which they can change on the map
    let near = key && place?.country === "PH" ? nearPart(req.headers, QUIZ_PARTS) : null;
    if (near) {
      const { error: lost } = await supabaseAdmin.rpc("quiz2027_part", { p_key: key, p_part: near });
      if (lost) { near = null; await captureError(lost, "quiz-2027 near"); }
    }
    return res.status(200).json({ ...(data as object), people: shown((data as { people?: Dot[] } | null)?.people), number: undefined, key, said, near, home: nearHome(req.headers) });
  }
  if (body.op === "part") {
    const key = String(body.key ?? ""), part = String(body.part ?? "");
    if (!KEY.test(key) || (part && part !== "auto" && !QUIZ_PARTS.has(part))) return res.status(400).json({ error: "Something went wrong. Please try again." });
    const near = part === "auto" ? nearPart(req.headers, QUIZ_PARTS) : null;
    if (part === "auto" && !near) return res.status(200).json({ ok: true, near });
    const { error } = near
      ? await supabaseAdmin.from("quiz2027_people").update({ part: near }).eq("key", key).eq("country", "PH").is("part", null)
      : await supabaseAdmin.rpc("quiz2027_part", { p_key: key, p_part: part || null });
    if (error) {
      await captureError(error, "quiz-2027 province");
      return res.status(500).json({ error: "The map is busy. Please try again." });
    }
    return res.status(200).json({ ok: true, near });
  }
  if (body.op === "near") return res.status(200).json({ home: nearHome(req.headers), near: nearPart(req.headers, QUIZ_PARTS) });
  if (body.op === "move") {
    const key = String(body.key ?? ""), country = String(body.country ?? "");
    if (!KEY.test(key) || !QUIZ_PLACES.has(country)) return res.status(400).json({ error: "Something went wrong. Please try again." });
    const { error } = await supabaseAdmin.from("quiz2027_people").update({ country, part: null }).eq("key", key);
    if (error) {
      await captureError(error, "quiz-2027 move");
      return res.status(500).json({ error: "The map is busy. Please try again." });
    }
    return res.status(200).json({ ok: true });
  }
  if (body.op === "off") {
    const key = String(body.key ?? "");
    if (!KEY.test(key)) return res.status(400).json({ error: "Something went wrong. Please try again." });
    const { error } = await supabaseAdmin.from("quiz2027_people").delete().eq("key", key);
    if (error) {
      await captureError(error, "quiz-2027 off");
      return res.status(500).json({ error: "The map is busy. Please try again." });
    }
    return res.status(200).json({ ok: true });
  }
  if (body.op === "notify") {
    if (clean(body.website, 200)) return res.status(200).json({ ok: true }); // only bots fill it in
    if (Date.now() >= OPENS) return res.status(200).json({ ok: true, open: true }); // it is open: the page just starts
    if (body.adult !== true) return res.status(400).json({ error: "Please tick that you’re 18 or older." });
    const email = clean(body.email, 300).toLowerCase(), problem = await emailProblem(email);
    if (problem) return res.status(400).json({ error: problem });
    const network = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim();
    const { data, error } = await supabaseAdmin.rpc("quiz2027_notify_add", { p_email: email, p_key: scramble(`mail:${inbox(email)}`), p_ip: network ? scramble(network) : null });
    if (error) {
      await captureError(error, "quiz-2027 notify");
      return res.status(500).json({ error: "We couldn’t save it. Please try again in a minute." });
    }
    if (data === "network" || data === "full") return res.status(429).json({ error: "Too many people right now. Please try again in an hour." });
    return res.status(200).json({ ok: true }); // the same answer for an address that is already on the list
  }
  if (body.op !== "report") return res.status(400).json({ error: "Something went wrong. Please try again." });

  // Hidden field a person never sees: only bots fill it in.
  if (clean(body.website, 200)) return res.status(200).json({ ok: true });
  if (body.adult !== true) return res.status(400).json({ error: "Please tick that you’re 18 or older." });
  const email = clean(body.email, 300).toLowerCase();
  const problem = await emailProblem(email);
  if (problem) return res.status(400).json({ error: problem });
  const report = quizReport({ a: body.a, b: body.b, topics: body.topics });
  if (!report) return res.status(400).json({ error: "Something went wrong. Please play again." });

  const ip = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim();
  const { data, error } = await supabaseAdmin.rpc("quiz2027_claim", { p_email: scramble(inbox(email)), p_ip: ip ? scramble(ip) : null, p_was: report.was, p_me: report.me });
  if (error) {
    await captureError(error, "quiz-2027 claim");
    return res.status(500).json({ error: "We couldn’t send it. Please try again in a minute." });
  }
  const claim = data as { id?: number; stop?: string };
  if (claim.stop) return res.status(429).json({ error: LIMIT[claim.stop] ?? LIMIT.full });
  try {
    await sendMail({ from: FROM, to: email, replyTo: STUDIO_INBOX, subject: report.subject, html: report.html, text: plain(report.html) });
    return res.status(200).json({ ok: true });
  } catch (err) {
    // not sent, so it does not count: they can try again
    await supabaseAdmin.rpc("quiz2027_release", { p_id: claim.id });
    await captureError(err, "quiz-2027 send");
    return res.status(502).json({ error: "We couldn’t send it. Please try again in a minute." });
  }
}
