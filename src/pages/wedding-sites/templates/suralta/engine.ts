/* eslint-disable */
// @ts-nocheck
// The Suralta year-end invite's moving parts, from the approved draft (~/rsvp-renders/yearend/draft):
//  - the gold (confetti.ts): falls once and lands as "Jaime"; after a yes it falls again as "See you!"
//  - the flight: a Blender camera move over Palompon as numbered pictures (public/event-templates/suralta),
//    played by the scroll: half the flight a swipe, and it always rests on a clean, sharp picture
//  - the stops: the shared one-swipe engine (shared/stopSnap.ts), three screens
import { createStopSnap } from "../shared/stopSnap";
import { confetti } from "./confetti";

export const DIR = "/event-templates/suralta/";
export const V = "?v=1";
const END = { tall: 112, wide: 86 };
export const shapeNow = () => (window.innerWidth / window.innerHeight > 0.8 ? "wide" : "tall");

async function fonts() {
  // the stylesheet is added when this design loads: wait for its faces (3 s at most), then for the font itself
  const t0 = performance.now();
  while (performance.now() - t0 < 3000 && ![...document.fonts].some((f) => /Young Serif/.test(f.family))) await new Promise((r) => setTimeout(r, 40));
  await Promise.race([Promise.all([document.fonts.load('100px "Young Serif"'), document.fonts.load('17px "Instrument Sans"')]), new Promise((r) => setTimeout(r, 3000))]).catch(() => {});
}

export function start(root, { animate }) {
  const $ = (s) => root.querySelector(s), cl = root.classList, offs = [];
  const calm = !animate;
  let dead = false, raf = 0, C = null, F = null, sent = "";
  const on = (t, e, f, o) => { t.addEventListener(e, f, o); offs.push(() => t.removeEventListener(e, f, o)); };
  const later = (f, ms) => { const t = setTimeout(() => !dead && f(), ms); offs.push(() => clearTimeout(t)); };
  const canvas = (into) => { const c = document.createElement("canvas"); $(into).appendChild(c); offs.push(() => c.remove()); return c; };
  const y = () => -root.getBoundingClientRect().top;
  const make = (into, count) => { try { return confetti(canvas(into), { count }); } catch { return null; } };
  const still = (g) => { g.step(1 / 60); g.draw(); };

  // ---- the flight
  const cvs = canvas(".ye-lit"), cx = cvs.getContext("2d", { alpha: false });
  let kind = shapeNow(), pics = [], cur = 0, vel = 0, goal = 0, shown = -1, job = 0;
  const end = () => END[kind], pad = (i) => String(i).padStart(3, "0");
  const get = (f) => new Promise((r) => { const m = new Image(); m.onload = () => (m.decode ? m.decode().catch(() => {}) : Promise.resolve()).then(() => r(m)); m.onerror = () => r(null); m.src = `${DIR}${f}.webp${V}`; });
  async function load() {
    const me = ++job, k = (kind = shapeNow()), E = end();
    const put = async (i, f) => { const m = await get(f); if (me === job && m && !dead) { pics[i] = m; if (Math.abs(i - cur * E) < 9) shown = -1; } };
    pics = []; shown = -1; want();
    await put(0, `${k}-s0`);
    if (me !== job || dead) return;
    paint(true);
    const mid = E / 2, q = [[mid, `${k}-s1`], [E, `${k}-s2`]];
    if (!calm) for (const [step, off] of [[16, 0], [16, 8], [8, 4], [4, 2], [2, 1]]) for (let i = off; i < E; i += step) if (i && i !== mid) q.push([i, `${k}-${pad(i)}`]);
    await Promise.all(Array.from({ length: 6 }, async () => { while (q.length && me === job && !dead) await put(...q.shift()); }));
  }
  const near = (i) => { for (let d = 0; d <= end(); d++) { if (pics[i - d]) return i - d; if (pics[i + d]) return i + d; } return -1; };
  const cover = (m, a) => { const W = cvs.width, H = cvs.height, s = Math.max(W / m.width, H / m.height); cx.globalAlpha = a; cx.drawImage(m, (W - m.width * s) / 2, (H - m.height * s) / 2, m.width * s, m.height * s); };
  function paint(force) {
    const x = cur * end(), i = Math.floor(x + 1e-6), t = x - i;
    if (!force && Math.abs(x - shown) < 0.01) return;
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cvs.clientWidth * d), h = Math.round(cvs.clientHeight * d);
    if (!w || !h) return;
    if (cvs.width !== w || cvs.height !== h) { cvs.width = w; cvs.height = h; }
    const A = near(i);
    if (A < 0) return;
    cover(pics[A], 1);
    if (t > 0.02 && pics[i + 1] && A === i) cover(pics[i + 1], t);
    cx.globalAlpha = 1; shown = x;
  }
  function want() {
    const top = $(".ye-top").offsetTop, b = $(".ye-rsvp").offsetTop - top, m = $(".ye-info").offsetTop - top, at = y(), h = window.innerHeight * 0.4;
    goal = Math.round(Math.max(0, Math.min(1, at / b)) * end()) / end();
    cl.toggle("mid", calm || Math.abs(at - m) < h);
    cl.toggle("at", at > b - h);
    if (at > 8) cl.add("lights", "lit");        // scrolled before the lights were all on: they're on
    C?.pause(at > window.innerHeight * 0.12);   // the gold holds still while the camera flies
  }
  on(document, "scroll", want, { passive: true, capture: true });
  let was = performance.now();
  const tick = (n) => {
    if (dead) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (n - was) / 1000)), W = 5.8;
    was = n;
    if (calm) cur = goal;
    else if (cur !== goal || vel) {             // a critically damped camera: eases away, eases in
      const d = cur - goal, e = Math.exp(-W * dt), k = vel + W * d;
      cur = goal + (d + k * dt) * e; vel = (vel - k * W * dt) * e;
      if (Math.abs(cur - goal) * end() < 0.3 && Math.abs(vel) * end() < 3) { cur = goal; vel = 0; }
    }
    paint();
  };
  raf = requestAnimationFrame(tick);
  load();
  on(window, "resize", () => { if (shapeNow() !== kind) load(); shown = -1; want(); });

  // ---- one swipe, one screen
  const snap = createStopSnap(root, animate, { gentle: true });
  const stops = () => snap.update([".ye-top", ".ye-info", ".ye-rsvp"].map((q) => { const e = $(q); return { from: e.offsetTop, to: e.offsetTop + Math.max(0, e.offsetHeight - window.innerHeight) }; }), window.innerHeight);
  stops();
  const ro = new ResizeObserver(() => { stops(); want(); });
  ro.observe(root);
  offs.push(() => ro.disconnect(), () => snap.dispose());
  on(window, "resize", stops);

  // ---- the gold
  const measure = (word, wide, tall) => {
    const x = document.createElement("canvas").getContext("2d");
    x.font = '200px "Young Serif"';
    let m = x.measureText(word);
    const z = 200 * Math.min(wide / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), tall / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
    x.font = `${z}px "Young Serif"`; m = x.measureText(word);
    return { z, a: m.actualBoundingBoxAscent, b: m.actualBoundingBoxDescent, l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight };
  };
  function name(how) {
    const W = $(".ye-top").clientWidth, H = $(".ye-top").clientHeight, s = W < 700, { z, a, b, l, r } = measure("Jaime", Math.min(W - (s ? 40 : 120), 700), H * (s ? 0.4 : 0.165));
    // on a short window the name moves down so the title above it is never cut off
    const above = $(".ye-a").offsetHeight + 26 + 18, ny = Math.max(s ? 27 : W > H * 0.8 ? 28.5 : 30, ((above + (a + b) / 2) / H) * 100);
    root.style.setProperty("--ny", ny); root.style.setProperty("--nh", `${a + b}px`);
    if (!C) return;
    const draw = (c) => { c.font = `${z}px "Young Serif"`; c.fillText("Jaime", W / 2 - (r - l) / 2, (H * ny) / 100 + (a - b) / 2); };
    draw.height = H; C.to({ draw, spare: how === "set" ? 0 : 0.02 }, how);
    if (calm) still(C);
  }
  function yes(how) {
    const R = $(".ye-rsvp"), W = R.clientWidth, H = R.clientHeight, vh = Math.min(window.innerHeight, H), big = W > window.innerHeight * 0.8, cy = H - vh + vh * (big ? 0.19 : 0.29);
    const { z, a, b, l, r } = measure("See you!", Math.min(W - 44, big ? vh * 0.68 : 820), 1e4);
    root.style.setProperty("--ey", `${cy + (a + b) / 2 + 30}px`);
    if (!F) return;
    const draw = (c) => { c.font = `${z}px "Young Serif"`; c.fillText("See you!", W / 2 - (r - l) / 2, cy + (a - b) / 2); };
    draw.height = H; F.to({ draw, spare: how === "set" ? 0 : 0.012 }, how);
    if (calm) still(F);
  }
  let iw = window.innerWidth;
  on(window, "resize", () => {
    if (window.innerWidth === iw) return;
    iw = window.innerWidth;
    if (C) C.resize();
    name("set");
    if (sent === "yes") { F?.resize(); yes("set"); }
  });
  fonts().then(() => {
    if (dead) return;
    C = make(".ye-gold", window.innerWidth < 700 ? 4300 : 7600);
    if (!C) cl.add("nogl");                     // no WebGL: the name in plain type
    name(calm ? "set" : "rain");
    if (calm) { cl.add("lights", "lit", "on"); return; }
    C?.start(); want();
    later(() => { cl.add("lights"); later(() => cl.add("lit"), 2700); }, 1500);
    later(() => cl.add("on"), 1900);
  });
  want();

  return {
    /** The reply went through: the gold falls again for a yes. */
    replied(kind_) {
      sent = kind_;
      cl.add("sent");
      if (kind_ === "yes") {
        F = F || make(".ye-gold2", window.innerWidth < 700 ? 5200 : 9000);
        if (!F) cl.add("nogl");
        F?.resize(); F?.pause(false);
        yes(calm ? "set" : "rain");
        if (!calm && F && !F.on) { F.on = true; F.start(); }
      } else root.style.setProperty("--ey", "16%");
      later(() => cl.add("ended"), kind_ === "yes" && !calm ? 2600 : 500);
    },
    again() { sent = ""; cl.remove("sent", "ended"); F?.pause(true); },
    dispose() { dead = true; cancelAnimationFrame(raf); C?.stop(); F?.stop(); offs.reverse().forEach((f) => f()); cl.remove("lights", "lit", "on", "mid", "at", "sent", "ended", "nogl"); },
  };
}
