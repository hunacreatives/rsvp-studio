// node shoot.mjs <outdir> <name>=<query> ...   screenshots /internal/pamasko-scene at 390x844 @2x
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [out, ...jobs] = process.argv.slice(2);
const port = 9377;
const profile = mkdtempSync(join(tmpdir(), "pamasko-"));
const browser = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--hide-scrollbars", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "about:blank"], { stdio: "ignore" });
let wsUrl;
for (let i = 0; i < 80 && !wsUrl; i++) {
  await sleep(250);
  try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page")?.webSocketDebuggerUrl; } catch {}
}
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) (pending.get(m.id)(m), pending.delete(m.id));
  if (m.method === "Runtime.exceptionThrown") logs.push("EXC " + m.params.exceptionDetails.exception?.description?.split("\n")[0]);
  if (m.method === "Runtime.consoleAPICalled" && (m.params.type === "error" || m.params.type === "warning")) logs.push(m.params.type + " " + m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Runtime.enable"); await send("Page.enable");
for (const job of jobs) {
  const [name, q, vw = "390", vh = "844"] = job.split("|");
  await send("Emulation.setDeviceMetricsOverride", { width: +vw, height: +vh, deviceScaleFactor: 2, mobile: true });
  await send("Page.navigate", { url: `http://localhost:5199/internal/pamasko-scene?${q}` });
  await sleep(q.includes("still=1") ? 9000 : 6500);
  if (q.includes("still=1")) {
    const dbg = await send("Runtime.evaluate", { expression: "(() => { try { [...document.querySelectorAll('button')].find(b => b.textContent === 'Story still')?.click(); return 'clicked ' + document.querySelectorAll('canvas').length } catch (e) { return String(e) } })()", returnByValue: true }); logs.push(JSON.stringify(dbg.result)); await sleep(2500);
    const r = await send("Runtime.evaluate", { expression: "document.getElementById('story-still')?.src || ''", returnByValue: true });
    const src = r.result?.result?.value || "";
    if (src) writeFileSync(join(out, `${name}.png`), Buffer.from(src.split(",")[1], "base64"));
    else logs.push(`no still for ${name}`);
  } else {
    const shot = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(out, `${name}.png`), Buffer.from(shot.result.data, "base64"));
  }
}
console.log(logs.join("\n") || "no errors");
ws.close(); browser.kill();
process.exit(0);
