// Makes every piece of the story video ahead of time: node quiz-2027/make-story.mjs <test copy from build.mjs> <work folder> [music.wav]
// A phone only joins three pieces and the music (join_ in quiz-2027/src/ink.js), so the video is ready in a moment and equally sharp on every phone.
//   a-<who they were>.bin          the first character, until the camera flies
//   t-<colour>-<colour>.bin        through the 0, from one colour to the other
//   b-<who they will be>-<colour>.bin   the second character and the last card
//   music.bin                      the sound, the same for everyone
// A piece: number of frames, the size of each frame, then the frames. Every piece is made with the same settings, so they fit together.
// Needs Google Chrome and ffmpeg. Run it again when a character, a title or drawStory changes, and give the folder a new number (V_ in ink.js).
import fs from "node:fs"; import path from "node:path"; import { spawn, execFileSync } from "node:child_process";
const [TEST, W, WAV] = process.argv.slice(2), at = (p) => new URL(p, import.meta.url).pathname, FPS = 30, JOBS = 8, ONLY = process.env.ONLY; // ONLY=text: just the pieces with that text in the name, to try something
const V = /const V_='([^']+)'/.exec(fs.readFileSync(at("src/ink.js"), "utf8"))[1], OUT = at("../public/2027/" + V); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(W, { recursive: true });
const pack = (frames) => { const n = Buffer.alloc(4 + 4 * frames.length); n.writeUInt32BE(frames.length, 0); frames.forEach((f, i) => n.writeUInt32BE(f.length, 4 + 4 * i)); return Buffer.concat([n, ...frames]); };
// the encoder's stream → one entry for each frame, each part with its length in front, and the header that goes in the page
function frames(buf) {
  const cut = []; for (let i = 0; i + 3 < buf.length; i++) if (buf[i] === 0 && buf[i + 1] === 0 && buf[i + 2] === 1) { cut.push([i, i + 3]); i += 2; }
  const F = [], head = {}; let cur = [];
  cut.forEach(([, s], k) => { let e = k + 1 < cut.length ? cut[k + 1][0] : buf.length; while (e > s && buf[e - 1] === 0) e--; const u = buf.subarray(s, e), t = u[0] & 31;
    if (t === 7) head.sps = u; else if (t === 8) head.pps = u; else if (t === 9 || t === 6) return; else { const l = Buffer.alloc(4); l.writeUInt32BE(u.length); if (u[1] & 128) { if (cur.length) F.push(Buffer.concat(cur)); cur = []; } cur.push(l, u); } });
  if (cur.length) F.push(Buffer.concat(cur)); return { F, head: Buffer.concat([Buffer.from([1, head.sps[1], head.sps[2], head.sps[3], 255, 225, head.sps.length >> 8, head.sps.length & 255]), head.sps, Buffer.from([1, head.pps.length >> 8, head.pps.length & 255]), head.pps]).toString("hex") };
}
async function chrome(i) {
  const dir = path.join(W, "chr" + i); fs.mkdirSync(dir, { recursive: true });
  const p = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--user-data-dir=" + dir, "--remote-debugging-port=0", "--allow-file-access-from-files", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const url = await new Promise((r) => { let s = ""; p.stderr.on("data", (d) => { s += d; const m = /ws:\/\/[^\s]+/.exec(s); if (m) r(m[0]); }); });
  const list = await (await fetch(`http://127.0.0.1:${new URL(url).port}/json`)).json(), ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const wait = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const call = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (e) => { const r = await call("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  await call("Page.navigate", { url: "file://" + path.resolve(TEST) + "?go=1" }); for (let k = 0; k < 100 && !(await ev("!!window.jump").catch(() => 0)); k++) await new Promise((r) => setTimeout(r, 100));
  await ev("Promise.all([500,600,700].map(w=>document.fonts.load(w+' 60px Lora'))).then(()=>1)");
  await ev("window.q_=document.createElement('canvas');q_.width=1080;q_.height=1920;window.x_=q_.getContext('2d',{alpha:false});window.fr_=t=>{jump.drawStory(x_,S_,t);return q_.toDataURL('image/jpeg',1).split(',')[1]};0");
  return { ev, kill: () => p.kill() };
}
const C = await Promise.all([...Array(JOBS)].map((_, i) => chrome(i))), all = JSON.parse(await C[0].ev("JSON.stringify(jump.pieces())")).filter((p) => !ONLY || new RegExp(ONLY).test(p.name)), heads = new Set(); let done = 0, bytes = 0;
await Promise.all(C.map(async (c) => {
  for (let j; (j = all.shift()); ) {
    const enc = spawn("ffmpeg", ["-v", "error", "-f", "image2pipe", "-framerate", FPS, "-c:v", "mjpeg", "-i", "-", "-vf", "format=gbrp,scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p", "-c:v", "libx264", "-preset", "slower", "-profile:v", "high", "-level", "4.0", "-crf", "18", "-threads", "2", "-x264-params", "bframes=0:keyint=60:scenecut=0:ref=3:stitchable=1:open-gop=0:slices=1", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-f", "h264", "-"], { stdio: ["pipe", "pipe", "inherit"] }), out = [];
    enc.stdout.on("data", (d) => out.push(d)); const end = new Promise((r) => enc.on("close", r));
    await c.ev(`window.S_=${JSON.stringify(j.S)};0`);
    for (let i = j.from; i < j.to; i++) { const b = Buffer.from(await c.ev(`fr_(${i}/${FPS})`), "base64"); if (!enc.stdin.write(b)) await new Promise((r) => enc.stdin.once("drain", r)); }
    enc.stdin.end(); await end; const r = frames(Buffer.concat(out)); if (r.F.length !== j.to - j.from) throw new Error(`${j.name}: ${r.F.length} frames, not ${j.to - j.from}`);
    heads.add(r.head); const b = pack(r.F); fs.writeFileSync(`${OUT}/${j.name}.bin`, b); bytes += b.length; done++;
  }
  c.kill();
}));
if (heads.size !== 1) throw new Error("the pieces do not fit together: " + heads.size + " different headers");
if (WAV) { // AAC, one entry for each frame, without the 7 bytes in front that only a loose file needs
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", WAV, "-c:a", "aac_at", "-b:a", "128k", "-ar", "48000", "-ac", "2", "-f", "adts", W + "/music.aac"]);
  const a = fs.readFileSync(W + "/music.aac"), F = []; for (let i = 0; i < a.length; ) { const n = ((a[i + 3] & 3) << 11) | (a[i + 4] << 3) | (a[i + 5] >> 5); F.push(a.subarray(i + (a[i + 1] & 1 ? 7 : 9), i + n)); i += n; } fs.writeFileSync(OUT + "/music.bin", pack(F));
}
console.log(done, "pieces,", (bytes / 1e6).toFixed(0), "MB. Header for H_ in ink.js:", [...heads][0]);
