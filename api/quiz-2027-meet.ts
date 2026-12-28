import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import sharp from "sharp";
import { clean } from "./_lib/email.js";
import { emailProblem, inbox } from "./_lib/email-check.js";
import { bandOf, cleanBio, cleanHandle, makeMeets, nextRound, REMIND, remindNow, ROUNDS, TELL, WIPE, type Person } from "./_lib/quiz-2027-meet.js";
import { stateOf, type View } from "./_lib/quiz-2027-meet-state.js";
import { checkLetter, checkPhoto, LETTER_MAX, LETTER_MIN, outOfCredit, ownChecker, photosOn, SAY, SAY_PHOTO, tidyLetter, verdictOf } from "./_lib/quiz-2027-check.js";
import { JOB, wordFrom, type Job } from "./_lib/quiz-2027-own.js";
import { againMail, goneMail, meetMail, openMail, type MailKind } from "./_lib/quiz-2027-meet-mail.js";
import { quizConfirm, quizPerson } from "./_lib/quiz-2027-report.js";
import { captureError } from "./_lib/sentry.js";
import { FROM, makeSendMail, STUDIO_INBOX } from "./_lib/support-mail.js";

// The 2027 quiz, "Meet your match on January 1" (supabase/quiz-2027-meet.sql).
//   POST { op: "join", … }                → saves a place and emails the confirm link with their report
//   POST { op: "open" }                   → are photos on? Then nobody joins without one
//   POST { op: "me", key }                → what this person may see now. Opening the link changes nothing
//   POST { op: "confirm", key }           → "yes, this is me": now they are in
//   POST { op: "edit", key, net+handle | letter } → changes their own handle or letter, while they have no match to answer
//   POST { op: "photo", key, data }       → checks a new photo and keeps it. The first one comes with "join"
//   POST { op: "face", key, group, ref }  → the other person's photo, only when both said yes and both added one
//   POST { op: "answer", key, group, yes } → yes or no to a match
//   POST { op: "report", key, group, ref } → before both said yes: that letter is hidden. After: that person is out at once, for everyone
//   POST { op: "leave", key }             → deletes this person
//   POST { op: "remove", net, handle }    → "this is my handle, take it off", no account needed
//   POST { op: "work" | "verdict", secret } → only our own computers: takes letters and photos that wait for a check, and brings the answer
//   GET  (Vercel Cron, every minute)      → on December 28, tells everyone who asked that the quiz is open. Then makes the matches when sign-ups close, sends what is due, tells us how it went, deletes it all on Jan 31
//
// The key in an email is the person's id with our signature, so it cannot be guessed. A handle leaves
// this server only when both people said yes, and so does a photo: it is sent as a picture each time, never as
// a link, so there is nothing to pass on. Nobody checks anything by hand: letters and photos go through
// _lib/quiz-2027-check.ts, and what was not checked is not shown.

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
const BUCKET = "quiz-2027", files = () => supabaseAdmin.storage.from(BUCKET);
/** Takes photos off for good. One that stays because of an error is taken by the wipe on January 31. */
const dropPhotos = async (names: (string | null | undefined)[]) => {
  const l = names.filter((x): x is string => !!x);
  if (l.length) { const { error } = await files().remove(l); if (error) await captureError(error, "quiz-2027 meet photo off"); }
};
// a photo that was not checked yet has this in front of its file name. Until it is off, nobody but its owner knows the photo is there
const WAIT_ = "wait-", waits = (name: string | null | undefined) => !!name?.startsWith(WAIT_);
const may = (key: string, max: number, hours: number) => rpc<boolean>("quiz2027_meet_may", { p_key: key, p_max: max, p_hours: hours });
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
    if (body.op === "open") return res.status(200).json({ photos: photosOn() }); // may people add a photo?
    if (body.op === "join") return await join(body, ip, res);
    if (body.op === "remove") {
      const handle = cleanHandle(body.handle), net = body.net === "tiktok" ? "tiktok" : "instagram";
      if (!handle) return no(400, "Please check the handle.");
      if (Date.now() >= WIPE) return res.status(200).json({ ok: true }); // nobody is in the match any more, and we keep nothing
      const gone = await rpc<{ emails: string[]; photos: string[] } | null>("quiz2027_meet_takedown", { p_net: net, p_handle: handle, p_key: scramble(`${net}:${handle}`), p_ip: ip });
      if (!gone) return no(429, `Too many today. Email ${STUDIO_INBOX} and we’ll help.`);
      await dropPhotos(gone.photos);
      const m = goneMail(handle);
      for (const to of gone.emails) await sendMail({ from: FROM, to, replyTo: STUDIO_INBOX, subject: m.subject, html: m.html, text: plain(m.html) }).catch((e) => captureError(e, "quiz-2027 meet gone"));
      return res.status(200).json({ ok: true });
    }
    if (body.op === "work" || body.op === "verdict") {
      if (!ownChecker() || !same(body.secret, process.env.QUIZ_CHECKER_SECRET!)) return no(401, "Not allowed.");
      return res.status(200).json(body.op === "work" ? await work(body.who === "pc" ? "pc" : "mac") : await verdict(body));
    }
    const id = idOf(body.key);
    if (!id) return no(400, "This link doesn’t work. Open the one in your email.");
    const group = Number.isInteger(body.group) ? body.group : -1;
    if (body.op === "face") {
      const name = await rpc<string | null>("quiz2027_meet_photo", { p_id: id, p_group: group, p_ref: clean(body.ref, 12) });
      const { data, error } = name && !waits(name) ? await files().download(name) : { data: null, error: null };
      if (error) throw error;
      if (!data) return no(404, "There is no photo to show.");
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("Content-Type", "image/jpeg");
      return res.status(200).send(Buffer.from(await data.arrayBuffer()));
    }
    if (body.op === "edit" || body.op === "photo") {
      const was = await rpc<View | null>("quiz2027_meet_see", { p_id: id });
      if (!was) return res.status(200).json({ state: "gone" });
      const now = stateOf(was, Date.now());
      // the letter somebody said yes to must stay the letter they read. A photo may still come after both said yes
      const open = now.state === "in" || (now.state === "none" && !!now.next);
      if (!open && !(body.op === "photo" && (now.state === "both" || now.state === "match" || now.state === "yes"))) return no(409, "You can’t change this now.");
      const bad = body.op === "photo" ? await photo(id, body.data, ip) : await edit(id, body, ip);
      if (bad) return no(400, bad);
    } else if (body.op === "answer") {
      const now = Date.now(), open = ROUNDS.find((r) => now >= r.open && now < r.until);
      if (open && typeof body.yes === "boolean" && (await rpc<boolean>("quiz2027_meet_answer", { p_id: id, p_group: group, p_yes: body.yes, p_round: open.round })) && body.yes) await sendDue(3, Date.now() + 8000, group as number).catch((e) => captureError(e, "quiz-2027 meet both"));
    } else if (body.op === "report") {
      const who = await rpc<{ letter?: true; net: string; handle: string; email: string } | null>("quiz2027_meet_report", { p_id: id, p_group: group, p_ref: clean(body.ref, 12) });
      // the note never holds the letter itself: our inbox is not emptied on January 31
      if (who?.letter) await tell(`letter-${group}-${clean(body.ref, 12)}`, "2027 match: a letter was reported", "Somebody reported the letter they got. It’s hidden now, and the person who wrote it’s asked to write a new one. Nothing for you to do.");
      else if (who) { await block(scramble(`${who.net}:${who.handle}`)); await block(mailKey(who.email)); }
    } else if (body.op === "leave") {
      // after a match, the same person cannot come back under another handle and meet the same people again
      const left = await rpc<{ email: string | null; met: boolean; photo: string | null }>("quiz2027_meet_leave", { p_id: id });
      await dropPhotos([left.photo]);
      if (left.email && left.met) await block(mailKey(left.email));
      return res.status(200).json({ state: "gone" });
    } else if (body.op !== "me" && body.op !== "confirm") return no(400, SORRY);
    const view = await rpc<View | null>(body.op === "confirm" && nextRound(Date.now()) ? "quiz2027_meet_view" : "quiz2027_meet_see", { p_id: id });
    if (!view) return res.status(200).json({ state: "gone" });
    const state = stateOf(view, Date.now());
    if (view.first) await count("meet_in");
    // a photo that still waits for its check: for the other person it is not there yet
    if (state.state === "both") for (const p of state.people) if (p.photo && waits(await rpc<string | null>("quiz2027_meet_photo", { p_id: id, p_group: state.group, p_ref: p.ref }))) p.photo = false;
    // where they stand on the map at the end
    let own = state.own;
    if (own && state.state === "in") {
      const { data } = await supabaseAdmin.from("quiz2027_meet_people").select("country").eq("id", id).maybeSingle();
      own = { ...own, country: data?.country as string | undefined };
    }
    return res.status(200).json({ ...state, own, photos: photosOn() });
  } catch (err) {
    await captureError(err, "quiz-2027 meet");
    return no(500, "We couldn’t reach the match. Please try again in a minute.");
  }
}

const LETTER_LONG = `Your letter needs ${LETTER_MIN} to ${LETTER_MAX} characters.`, BUSY = "Too many tries right now. Please try again in an hour.";
/** Claude did not answer. When the reason is the bill or the key, waiting does not help, so we also email ourselves, once a day. */
async function checkFailed(e: unknown, what: "letter" | "photo") {
  console.error(`quiz-2027 ${what} check:`, e instanceof Error ? e.message : e); // the reason only: never the letter, the photo or a name
  await captureError(e, `quiz-2027 ${what} check`);
  if (outOfCredit(e)) await tell(`claude-${new Date(Date.now() + 8 * HOUR).toISOString().slice(0, 10)}`, "2027 match: Claude has stopped checking letters and photos",
    "The Claude account for the website has run out of credit, or its key doesn’t work. People can still join, and their letters and photos are kept, but nobody sees them until they are checked. Please add credit at platform.claude.com, under Billing. Everything that waits is checked by itself after that.");
}
/** The letter as we keep it, or what is wrong with it. ok: null means the check did not answer, so the timed job asks again. */
async function readLetter(raw: unknown, ip: string | null): Promise<{ text: string; ok: true | null } | { why: string }> {
  const text = tidyLetter(raw);
  if (text.length < LETTER_MIN || text.length > LETTER_MAX) return { why: LETTER_LONG };
  if (!(await may(`letter:${ip ?? "-"}`, 400, 1)) || !(await may("letter", 25_000, 24))) return { why: BUSY };
  const v = await checkLetter(text, (e) => checkFailed(e, "letter"));
  return v.ok === false ? { why: v.why } : { text, ok: v.ok === true ? true : null };
}

/** One change of their own. Gives back what is wrong, or null. */
async function edit(id: string, body: Record<string, unknown>, ip: string | null): Promise<string | null> {
  const p: Record<string, unknown> = {};
  let key = "";
  if (body.handle !== undefined) {
    const net = body.net === "tiktok" ? "tiktok" : "instagram", handle = cleanHandle(body.handle);
    if (!handle) return `Please check your ${net === "tiktok" ? "TikTok" : "Instagram"} handle.`;
    if (!(await may(`handle:${id}`, 10, 24))) return BUSY;
    Object.assign(p, { net, handle });
    key = scramble(`${net}:${handle}`);
  }
  if (body.letter !== undefined) {
    const l = await readLetter(body.letter, ip);
    if ("why" in l) return l.why;
    Object.assign(p, { letter: l.text, letter_ok: l.ok });
  }
  if (!Object.keys(p).length) return SORRY;
  const out = await rpc<{ stop?: string }>("quiz2027_meet_edit", { p_id: id, p, p_key: key });
  return out.stop === "blocked" ? `You can’t use this handle. Email ${STUDIO_INBOX} if this is a mistake.` : null;
}

/** Draws the photo again, so where it was taken and everything else hidden in the file is gone, and checks it. ok: false means nobody checked it yet. */
async function readPhoto(raw: unknown, who: string, ip: string | null): Promise<{ jpeg: Buffer; ok: boolean } | { why: string }> {
  if (typeof raw !== "string" || raw.length < 100) return { why: "Please add a photo of you." };
  if (raw.length > 4_000_000) return { why: "This photo is too big. Please choose another one." };
  if (!(await may(`photo:${who}`, 8, 24)) || !(await may(`photo-net:${ip ?? "-"}`, 400, 1)) || !(await may("photo", 8000, 24))) return { why: "Too many photos were tried today. Please try again tomorrow." };
  let jpeg: Buffer;
  try {
    const small = await sharp(Buffer.from(raw.replace(/^data:[^,]*,/, ""), "base64"), { limitInputPixels: 40_000_000 }).rotate().resize(1080, 1440, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }).jpeg({ quality: 84 }).toBuffer({ resolveWithObject: true });
    if (small.info.width < 300 || small.info.height < 300) return { why: "This photo is too small. Please choose a bigger one." };
    jpeg = small.data;
  } catch {
    return { why: "We couldn’t open this photo. Please choose another one." };
  }
  const v = await checkPhoto(jpeg, (e) => checkFailed(e, "photo"));
  return v.ok === false ? { why: v.why } : { jpeg, ok: v.ok === true }; // one that is not fine is never kept
}
async function keepPhoto(id: string, { jpeg, ok }: { jpeg: Buffer; ok: boolean }) {
  const name = `${ok ? "" : WAIT_}${randomUUID()}.jpg`, { error } = await files().upload(name, jpeg, { contentType: "image/jpeg", cacheControl: "0" });
  if (error) throw error;
  const out = await rpc<{ old?: string | null; stop?: string }>("quiz2027_meet_edit", { p_id: id, p: { photo: name }, p_key: "" });
  await dropPhotos([out.stop ? name : out.old]);
}
/** A new photo from their own page. There is no taking it away: everyone in the match has one, and whoever does not want that can leave. */
async function photo(id: string, raw: unknown, ip: string | null): Promise<string | null> {
  if (!photosOn()) return "Photos aren’t open right now.";
  const p = await readPhoto(raw, id, ip);
  if ("why" in p) return p.why;
  await keepPhoto(id, p);
  return null;
}
/** The photos of people who never confirmed. */
async function unconfirmedPhotos(): Promise<string[]> {
  const all: string[] = [];
  for (let i = 0; i < 50; i++) {
    const { data, error } = await supabaseAdmin.from("quiz2027_meet_people").select("photo").is("confirmed_at", null).not("photo", "is", null).order("id").range(i * 1000, i * 1000 + 999);
    if (error) throw error;
    all.push(...(data ?? []).map((x) => x.photo as string));
    if ((data?.length ?? 0) < 1000) break;
  }
  return all;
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
  if (!iam || !want || !Number.isInteger(body.hope) || (body.hope as number) < 0 || (body.hope as number) > 4) return no(400, SORRY);
  // null: a page that was opened before we asked. Their letter still goes, without these lines
  const bio = cleanBio(body.bio, kind);
  const net = body.net === "tiktok" ? "tiktok" : "instagram", handle = cleanHandle(body.handle);
  if (!handle) return no(400, `Please check your ${net === "tiktok" ? "TikTok" : "Instagram"} handle.`);
  const email = clean(body.email, 300).toLowerCase(), problem = await emailProblem(email);
  if (problem) return no(400, problem);

  // two emails a day for each address, so nobody can use us to flood somebody else's inbox
  const claim = await rpc<{ id?: number; stop?: string }>("quiz2027_claim", { p_email: scramble(inbox(email)), p_ip: ip, p_was: "match", p_me: person.me });
  if (claim.stop) return no(429, claim.stop === "email" ? "We already emailed you today. Please check your spam folder." : "Too many people from this network right now. Please try again in an hour.");
  const release = () => supabaseAdmin.rpc("quiz2027_release", { p_id: claim.id });
  try {
    // after the claim, so nobody can use the letter check for free
    const letter = await readLetter(body.letter, ip);
    if ("why" in letter) { await release(); return res.status(400).json({ error: letter.why, at: "letter" }); }
    const pic = photosOn() ? await readPhoto(body.photo, mailKey(email), ip) : null;
    if (pic && "why" in pic) { await release(); return res.status(400).json({ error: pic.why, at: "photo" }); }
    // signing up again before confirming starts over: the photo of the first try goes too
    const { data: first, error: lost } = await supabaseAdmin.from("quiz2027_meet_people").select("photo").eq("email", email).is("confirmed_at", null).maybeSingle();
    if (lost) throw lost;
    const seat = await rpc<{ id?: string; known?: boolean; stop?: string }>("quiz2027_meet_join", {
      p: { email, net, handle, kind, backup: kind === "date" && body.backup === true, band, born: body.year, iam, want, letter: letter.text, letter_ok: letter.ok, hope: body.hope, bio, country: person.country, me: person.me, t: person.t, mail_key: mailKey(email) },
      p_key: scramble(`${net}:${handle}`), p_ip: ip,
    });
    if (!seat.id) {
      // this try counts, so nobody can go through a list of people. A handle that is already in is never mentioned at all
      if (seat.stop === "blocked") return no(409, `You can’t join the match with these details. Email ${STUDIO_INBOX} if this is a mistake.`);
      await release();
      return no(429, seat.stop === "email" ? "We just emailed you. Please check your spam folder." : "Too many people from this network right now. Please try again in an hour.");
    }
    // somebody who is already in keeps the photo they have: anyone could have typed their email here
    if (!seat.known) await dropPhotos([first?.photo]);
    if (pic && !seat.known) await keepPhoto(seat.id, pic);
    const mail = quizConfirm(answers, linkOf(seat.id), round.day, seat.known === true);
    if (!mail) throw new Error("no report for these answers");
    // someone who is already in gets their own link again. The page says the same thing either way; only the email, which is theirs, tells them
    await sendMail({ from: FROM, to: email, replyTo: STUDIO_INBOX, subject: mail.subject, html: mail.html, text: plain(mail.html) });
    await count("meet_join");
    return res.status(200).json({ ok: true, day: round.day });
  } catch (err) {
    await release();
    throw err;
  }
}

const same = (a: unknown, b: string) => typeof a === "string" && timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
type Wait = { id: string; letter: string | null; photo: string | null; email: string; me: string; confirmed_at: string | null };
/** What still waits for a check. People who confirmed go first. */
async function waiting(what: "letter" | "photo", limit: number): Promise<Wait[]> {
  const q = supabaseAdmin.from("quiz2027_meet_people").select("id,letter,photo,email,me,confirmed_at").is("reported_at", null);
  const { data, error } = await (what === "letter" ? q.not("letter", "is", null).is("letter_ok", null) : q.like("photo", `${WAIT_}%`)).order("confirmed_at", { ascending: true, nullsFirst: false }).order("id").limit(limit);
  if (error) throw error;
  return (data ?? []) as Wait[];
}
/** The answer for one letter or photo. Nothing happens when it was changed or taken away meanwhile, or when the other computer was first. */
async function settle(what: "letter" | "photo", w: Wait, word: string) {
  const v = verdictOf(word, what === "letter" ? SAY : SAY_PHOTO);
  if (v.ok === "later") return;
  const q = supabaseAdmin.from("quiz2027_meet_people"), good = v.ok === true;
  let done: boolean;
  if (what === "letter") {
    const { data, error } = await q.update({ letter_ok: good }).eq("id", w.id).eq("letter", w.letter!).is("letter_ok", null).select("id");
    if (error) throw error;
    done = !!data?.length;
  } else {
    const name = good ? w.photo!.slice(WAIT_.length) : null;
    if (name) { const { error } = await files().copy(w.photo!, name); if (error && !/exist|duplicate/i.test(error.message)) throw error; }
    const { data, error } = await q.update({ photo: name }).eq("id", w.id).eq("photo", w.photo!).select("id");
    if (error) throw error;
    done = !!data?.length;
    if (done) await dropPhotos([w.photo]);
  }
  // the check comes after they left the page, so the reason goes by email, also to people who did not confirm yet: most are refused before they do
  if (done && !v.ok) {
    const m = againMail(what, v.why, w.me, linkOf(w.id), !!w.confirmed_at);
    await sendMail({ from: FROM, to: w.email, replyTo: STUDIO_INBOX, subject: m.subject, html: m.html, text: plain(m.html) }, `quiz-2027-meet-again-${scramble(`${w.id}:${what === "letter" ? w.letter : w.photo}`)}`).catch((e) => captureError(e, "quiz-2027 meet again"));
  }
}
/**
 * Work for one of our computers: some letters or some photos, never both, because changing models takes time. The Mac takes
 * letters first and the PC photos first, from different ends of the line, so they rarely read the same thing.
 */
async function work(who: "mac" | "pc") {
  await beat(who);
  const [letters, photos] = await Promise.all([waiting("letter", 40), waiting("photo", 20)]), pick = <T,>(l: T[], n: number) => (who === "pc" ? [...l].reverse() : l).slice(0, n);
  const jobs: (Job & { what: "letter" | "photo"; id: string; of: string; ask: string; image?: string })[] = [];
  if (letters.length && (who === "mac" || !photos.length)) for (const l of pick(letters, 12)) jobs.push({ ...JOB.letter, what: "letter", id: l.id, of: scramble(l.letter!), ask: `<letter>\n${l.letter!.replace(/<\/?letter>/gi, "")}\n</letter>` });
  else for (const p of pick(photos, 4)) {
    const { data, error } = await files().download(p.photo!);
    if (error || !data) { await captureError(error ?? new Error("no file"), "quiz-2027 meet work photo"); continue; }
    const small = await sharp(Buffer.from(await data.arrayBuffer())).resize(896, 896, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer();
    jobs.push({ ...JOB.photo, what: "photo", id: p.id, of: p.photo!, ask: "Report on this photo.", image: small.toString("base64") });
  }
  return { jobs };
}
async function verdict(body: Record<string, unknown>) {
  const what = body.what === "photo" ? "photo" : "letter", id = clean(body.id, 36), word = wordFrom(what, body.answer);
  if (!/^[0-9a-f-]{36}$/.test(id) || !word) return { ok: false };
  const { data, error } = await supabaseAdmin.from("quiz2027_meet_people").select("id,letter,photo,email,me,confirmed_at").eq("id", id).maybeSingle();
  if (error) throw error;
  const w = data as Wait | null;
  if (!w || (what === "letter" ? !w.letter || scramble(w.letter) !== body.of : !waits(w.photo) || w.photo !== body.of)) return { ok: false }; // gone, or changed meanwhile
  await settle(what, w, word);
  return { ok: true };
}
/** When our computers last asked for work, noted at most once a minute. */
async function lastBeat(who?: string): Promise<number> {
  const { data, error } = await supabaseAdmin.from("quiz2027_meet_checks").select("created_at").in("key", who ? [`beat:${who}`] : ["beat:mac", "beat:pc"]).order("created_at", { ascending: false }).limit(1);
  if (error) throw error;
  return data?.[0] ? Date.parse(data[0].created_at as string) : 0;
}
async function beat(who: string) {
  if (Date.now() - (await lastBeat(who)) < 60_000) return;
  const { error } = await supabaseAdmin.from("quiz2027_meet_checks").insert({ key: `beat:${who}`, created_at: new Date().toISOString() });
  if (error) throw error;
}
/** Every minute: letters and photos that still wait. With our own computers we only look if they are awake. */
async function readLate() {
  if (ownChecker()) {
    const [l, p] = await Promise.all([waiting("letter", 1), waiting("photo", 1)]), last = await lastBeat();
    if ((l.length || p.length) && Date.now() - last > 10 * 60_000) await tell(`asleep-${Math.floor(Date.now() / (6 * HOUR))}`, "2027 match: both computers have stopped checking",
      "Letters and photos are waiting, but neither the Mac nor the PC has asked for work in the last 10 minutes. Please wake one of them and open the checker. Nothing is lost: people can still join, and everything that waits is checked as soon as one computer is back.");
    return;
  }
  const [l, p] = await Promise.all([waiting("letter", 20), waiting("photo", 5)]);
  await Promise.all([
    ...l.map(async (w) => { const v = await checkLetter(w.letter!, (e) => checkFailed(e, "letter")); if (v.ok !== "later") await settle("letter", w, v.ok ? "fine" : wordOf(SAY, v.why)); }),
    ...p.map(async (w) => { const { data } = await files().download(w.photo!); if (!data) return; const v = await checkPhoto(Buffer.from(await data.arrayBuffer()), (e) => checkFailed(e, "photo")); if (v.ok !== "later") await settle("photo", w, v.ok ? "fine" : wordOf(SAY_PHOTO, v.why)); }),
  ]);
}
const wordOf = (say: Record<string, string>, why: string) => Object.keys(say).find((k) => say[k] === why) ?? "";

/** Sends the emails that are due. A failed one is taken again after 3 minutes; Resend drops a repeat with the same key. */
async function sendDue(limit: number, until: number, group: number | null = null) {
  type Due = { person_id: string; round: number; what: MailKind; email: string; me: string; kind: "date" | "friend"; others: string[] };
  const list = (await rpc<Due[]>("quiz2027_meet_due", { p_limit: limit, p_group: group })) ?? [], done: Pick<Due, "person_id" | "round" | "what">[] = [], errors: string[] = [];
  let i = 0;
  const worker = async () => {
    while (i < list.length && Date.now() < until) {
      const d = list[i++];
      try {
        // their match left before this went out: they still hear from us. With nobody left who said yes, there is nothing to say
        const what = d.what === "match" && !d.others.length ? "none" : d.what;
        if (what === "none" || what === "wait" || d.others.length) {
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
const NOTE = 30 * 60_000, HOUR = 3_600_000, WAIT = 23 * HOUR, NUDGE = 28 * HOUR; // 1 PM the day before, 8 PM the day before

/** 24 hours after somebody signed up and did not confirm: one reminder. Lined up here, sent by sendDue, which drops it when they confirm first. */
async function remindDay(now: number) {
  // three days back is enough: older ones had theirs, or get the one on the day before the match
  const { data, error } = await supabaseAdmin.from("quiz2027_meet_people").select("id,created_at,quiz2027_meet_mail(what)").is("confirmed_at", null).is("reported_at", null)
    .lte("created_at", new Date(now - REMIND).toISOString()).gt("created_at", new Date(now - 3 * REMIND).toISOString()).order("created_at", { ascending: false }).limit(1000);
  if (error) throw error;
  const due = remindNow((data ?? []).map((p) => ({ id: p.id as string, created: Date.parse(p.created_at as string), had: ((p.quiz2027_meet_mail ?? []) as { what: string }[]).map((m) => m.what) })), now);
  if (!due) return;
  const { error: stuck } = await supabaseAdmin.from("quiz2027_meet_mail").upsert(due.ids.map((person_id) => ({ person_id, round: due.round, what: "wait" })), { onConflict: "person_id,round,what", ignoreDuplicates: true });
  if (stuck) throw stuck;
}

async function cron(req: VercelRequest, res: VercelResponse) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return res.status(500).json({ error: "CRON_SECRET isn’t set" });
  if (req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: "Unauthorized" });
  const now = Date.now();
  try {
    if (now >= WIPE) {
      // the photos first: when that fails, the job stops here and tries again in a minute
      for (let i = 0; i < 200; i++) {
        const { data, error } = await files().list("", { limit: 1000 });
        if (error) throw error;
        if (!data?.length) break;
        const { error: stuck } = await files().remove(data.map((f) => f.name));
        if (stuck) throw stuck;
      }
      await rpc("quiz2027_meet_wipe");
      await rpc("quiz2027_notify_wipe");
      return res.status(200).json({ wiped: true });
    }
    const told = now >= TELL && now < ROUNDS[0].close ? await sendOpen(BATCH, now + SEND_UNTIL) : 0;
    await readLate().catch((e) => captureError(e, "quiz-2027 late letters"));
    await remindDay(now).catch((e) => captureError(e, "quiz-2027 day reminder"));
    // reminders: a day before each match, to people who never confirmed and had none for this round; a day before the answers close, to people who did not answer
    for (const r of ROUNDS) {
      if (now >= r.close - WAIT && now < r.close - HOUR) await rpc("quiz2027_meet_remind", { p_round: r.round, p_what: "wait" });
      if (now >= r.until - NUDGE && now < r.until - HOUR) await rpc("quiz2027_meet_remind", { p_round: r.round, p_what: "nudge" });
    }
    // sign-ups for a round have closed: make its matches, once
    const round = [...ROUNDS].reverse().find((r) => now >= r.close && now < r.until);
    let made: { meets: number; left: number } | null = null;
    if (round) {
      const { data, error } = await supabaseAdmin.from("quiz2027_meet_rounds").select("round").eq("round", round.round).maybeSingle();
      if (error) throw error;
      if (!data) {
        if (now > round.close + 10 * 60_000) await tell(`late-${round.round}`, `2027 match: ${round.day} isn’t ready yet`, `The matches for ${round.day} should have been made at noon, Manila time, and they aren’t there yet. The job tries again every minute. If no second email says they are ready, ask Claude to look at it.`);
        const pool = await rpc<{ people: Person[]; twice: string[]; met: [string, string][] }>("quiz2027_meet_pool"), r = makeMeets(pool.people, pool.met);
        r.left.push(...pool.twice);
        const loose = round.round === ROUNDS.length ? await unconfirmedPhotos() : []; // their places are deleted in the next line
        if (await rpc<boolean>("quiz2027_meet_save", { p_round: round.round, p_meets: r.meets, p_left: r.left, p_open: new Date(round.open).toISOString() })) {
          await dropPhotos(loose);
          made = { meets: r.meets.length, left: r.left.length };
          await tell(`made-${round.round}`, `2027 match: ${round.day} is ready`, `${made.meets} matches are made, and ${made.left} people have nobody this time. Everyone gets their email at 8 PM, Manila time.`);
        }
      }
    }
    const mail = await sendDue(BATCH, now + SEND_UNTIL);
    if (round && now >= round.open + NOTE && now < round.open + NOTE + 5 * 60_000) {
      const { count: waiting, error } = await supabaseAdmin.from("quiz2027_meet_mail").select("person_id", { count: "exact", head: true }).eq("round", round.round).is("sent_at", null);
      if (error) throw error;
      await tell(`sent-${round.round}`, `2027 match: ${waiting ? `${waiting} emails still waiting` : "all emails are out"}`, waiting ? `It’s 8:30 PM and ${waiting} emails for ${round.day} haven’t gone out yet. The job keeps trying for about 3 hours.` : `It’s 8:30 PM and every email for ${round.day} has gone out.`);
    }
    if (mail.errors.length) await captureError(new Error(`${mail.errors.length} match emails failed: ${mail.errors[0]}`), "quiz-2027 meet mail");
    return res.status(200).json({ told, made, ...mail });
  } catch (err) {
    await captureError(err, "quiz-2027 meet cron");
    const why = err instanceof Error ? err.message : String(err);
    await tell(`error-${Math.floor(now / 3_600_000)}`, "2027 match: something failed", `The match job stopped with this error: ${why.replace(/[<>&]/g, " ")}. It tries again every minute. You get this email at most once an hour.`);
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
