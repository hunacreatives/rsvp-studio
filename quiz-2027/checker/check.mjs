// The 2027 match checker: runs on our own Mac and PC (Node 20+, nothing to install but Ollama).
//   node check.mjs            settings come from settings.json next to this file: { "who": "mac" | "pc", "secret": "…" }
// Every few seconds it asks the site for letters and photos that wait, lets the model on this computer
// read them, and sends one word back. Nothing is written to this computer: no letter, no photo, no name.
import { readFileSync } from "node:fs";

const S = { site: "https://thersvpstudio.com", ollama: "http://127.0.0.1:11434", ...JSON.parse(readFileSync(new URL("./settings.json", import.meta.url), "utf8")) };
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)), clock = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const site = async (body) => {
  const r = await fetch(`${S.site}/api/quiz-2027-meet`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, secret: S.secret, who: S.who }), signal: AbortSignal.timeout(40_000) });
  if (r.status === 401) throw new Error("The site does not know this computer. The secret in settings.json is wrong.");
  if (!r.ok) throw new Error(`The site answered ${r.status}.`);
  return r.json();
};

// A model of several GB can take minutes to load the first time. Ollama stops loading when we hang up, so this waits long enough
let ready = "", quiet = "";
async function load(model) {
  if (ready === model) return;
  say(`Opening the model for ${model.startsWith("gemma") ? "letters" : "photos"}. This can take a few minutes.`);
  const r = await fetch(`${S.ollama}/api/generate`, { method: "POST", signal: AbortSignal.timeout(280_000), body: JSON.stringify({ model, stream: false, keep_alive: "15m", options: { num_ctx: 4096 } }) });
  if (!r.ok) throw new Error(`Ollama answered ${r.status}. Is the model there? (ollama pull ${model})`);
  await r.arrayBuffer(); ready = model;
}

/** The model's answer, or null when the model gave no clear answer. Then it is tried again later. */
async function read(job) {
  await load(job.model);
  const r = await fetch(`${S.ollama}/api/chat`, {
    method: "POST", signal: AbortSignal.timeout(120_000),
    body: JSON.stringify({ model: job.model, stream: false, think: false, keep_alive: "15m", options: { temperature: 0, num_ctx: 4096, num_predict: 500 }, format: job.format, messages: [{ role: "system", content: job.system }, { role: "user", content: job.ask, ...(job.image ? { images: [job.image] } : {}) }] }),
  });
  if (!r.ok) throw new Error(`Ollama answered ${r.status}. Is the model there? (ollama pull ${job.model})`);
  try { return JSON.parse((await r.json()).message.content); } catch { return null; }
}

let done = 0, stop = false;
const say = (t) => { if (t !== quiet) console.log(`${clock()}  ${t}`); quiet = t; };
process.on("SIGINT", () => { stop = true; console.log("\nStopping after this one."); setTimeout(() => process.exit(0), 3000); });
console.log(`2027 match checker on the ${S.who === "pc" ? "PC" : "Mac"}. Keep this window open.`);
let wait = 5000, used = 0;
while (!stop) {
  try {
    const { jobs } = await site({ op: "work" });
    if (!jobs.length) say(`Awake. Nothing is waiting. Checked so far: ${done}`);
    let stuck = 0;
    for (const job of jobs) {
      if (stop) break;
      const answer = await read(job); used = Date.now();
      if (!answer) { stuck++; say("The model gave no clear answer. Trying that one again later."); continue; }
      if ((await site({ op: "verdict", what: job.what, id: job.id, of: job.of, answer })).ok) { done++; say(`Checked ${done}`); }
    }
    wait = jobs.length && stuck < jobs.length ? 300 : 5000;
  } catch (e) {
    ready = "";
    const why = e?.cause?.code === "ECONNREFUSED" ? "Ollama is not running on this computer. Open it." : e?.name === "TimeoutError" ? "That took too long." : e?.message === "fetch failed" ? "No internet." : e.message;
    say(`${why} Trying again.`); wait = 15_000;
  }
  if (Date.now() - used > 14 * 60_000) ready = ""; // Ollama closes a model that was not used for 15 minutes
  await sleep(wait);
}
