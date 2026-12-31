import { useEffect, useRef } from "react";

// New Year fireworks on the public pages; SeasonLayer picks the dates and Navbar picks the pages.
// Fixed layer, never clickable, under the sticky top bar (z-50). The page is warm white, so the
// sparks are mid-tone brand colours rather than glows. On wide screens most bursts open in the side
// margins, clear of the text. Off for reduced motion; stops while the tab is hidden.

// Six kinds take turns. In local dev, ?fireworks=willow (or any name in STYLES) shows only that one.

const COLORS = ["#2f5fd8", "#a884d6", "#eeb02f", "#ee7d6b", "#4fb58a"];
const STYLES = ["classic", "willow", "ring", "heart", "sparkle", "year"] as const;
type Style = (typeof STYLES)[number];

const RISE = 0.9; // seconds from the bottom of the screen to the burst
const DRAG = 2.2;

type Spark = { vx: number; vy: number; color: string; life: number; phase: number };
type Look = { life: number; gravity: number; trail: number; dot: number; twinkle?: boolean };
type Rocket = { born: number; x: number; y: number; drift: number; color: string; look: Look; sparks: Spark[] };

// trail: seconds of streak behind each spark. dot: spark radius in px, 0 draws a streak instead.
const LOOKS: Record<Style, Look> = {
  classic: { life: 2.1, gravity: 34, trail: 0.16, dot: 0 },
  willow: { life: 3, gravity: 62, trail: 0.5, dot: 0 },
  ring: { life: 2.1, gravity: 20, trail: 0.1, dot: 0 },
  heart: { life: 2.6, gravity: 12, trail: 0, dot: 2.3 },
  sparkle: { life: 2.8, gravity: 26, trail: 0, dot: 2, twinkle: true },
  year: { life: 3, gravity: 8, trail: 0, dot: 1.9 },
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];

type Point = [number, number];

const HEART: Point[] = Array.from({ length: 40 }, (_, i) => {
  const t = (i / 40) * Math.PI * 2;
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [(16 * Math.sin(t) ** 3) / 17, -y / 17];
});

// 3 x 5 dot digits for the new year ("2027" on both sides of midnight).
const DIGITS = [
  "111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001",
  "111100111001111", "111100111101111", "111001001001001", "111101111101111", "111101111001111",
];
function yearPoints(): Point[] {
  const now = new Date();
  const year = String(now.getFullYear() + (now.getMonth() === 11 ? 1 : 0));
  return [...year].flatMap((digit, d) =>
    [...DIGITS[Number(digit)]].flatMap((on, i): Point[] =>
      on === "1" ? [[(d * 4 + (i % 3) - 7) / 7, (Math.floor(i / 3) - 2) / 7]] : [],
    ),
  );
}

function shape(style: Style, main: string, second: string): { x: number; y: number; color: string }[] {
  const round = (count: number, radius: (i: number) => number, color: (i: number) => string) =>
    Array.from({ length: count }, (_, i) => {
      const t = (i / count) * Math.PI * 2 + rand(-0.06, 0.06);
      const r = radius(i);
      return { x: Math.cos(t) * r, y: Math.sin(t) * r, color: color(i) };
    });
  const outline = (points: Point[], color: (i: number) => string) =>
    points.map(([x, y], i) => ({ x, y, color: color(i) }));
  switch (style) {
    case "willow":
      return round(34, () => rand(0.45, 1), (i) => (i % 5 ? "#eeb02f" : main));
    case "ring": {
      // a tilted ring around a small round core
      const tilt = rand(-0.6, 0.6);
      const ring = Array.from({ length: 36 }, (_, i) => {
        const t = (i / 36) * Math.PI * 2;
        const x = Math.cos(t) * 1.1;
        const y = Math.sin(t) * 0.4;
        return {
          x: x * Math.cos(tilt) - y * Math.sin(tilt),
          y: x * Math.sin(tilt) + y * Math.cos(tilt),
          color: main,
        };
      });
      return [...ring, ...round(18, () => rand(0.4, 0.5), () => second)];
    }
    case "heart":
      return outline(HEART, () => "#ee7d6b");
    case "sparkle":
      return round(60, () => Math.sqrt(rand(0.03, 1)), () => pick());
    case "year":
      return outline(yearPoints(), () => main);
    default:
      return round(42, (i) => (i % 3 ? rand(0.88, 1.05) : rand(0.4, 0.6)), (i) => (i % 3 ? main : second));
  }
}

function launch(style: Style, now: number, w: number, h: number): Rocket {
  const wide = w >= 1100;
  const radius = (wide ? rand(90, 140) : rand(60, 90)) * (style === "heart" ? 0.75 : 1);
  let x = rand(0.12, 0.88) * w;
  if (wide && Math.random() < 0.75) x = Math.random() < 0.5 ? rand(0.03, 0.12) * w : rand(0.88, 0.97) * w;
  // pictures and numbers only read when they are whole
  if (style === "heart" || style === "year") {
    x = Math.min(Math.max(x, radius + 16), w - radius - 16);
  }
  const look = LOOKS[style];
  const main = pick();
  const steady = look.dot > 0 && !look.twinkle;
  const sparks = shape(style, main, pick()).map((s) => ({
    vx: s.x * radius * DRAG,
    vy: s.y * radius * DRAG,
    color: s.color,
    life: look.life * (steady ? 1 : rand(0.75, 1)),
    phase: rand(0, Math.PI * 2),
  }));
  return { born: now, x, y: rand(0.2, 0.55) * h, drift: rand(-30, 30), color: main, look, sparks };
}

function draw(ctx: CanvasRenderingContext2D, r: Rocket, now: number, h: number) {
  const age = now - r.born;
  if (age < RISE) {
    const at = (t: number) => {
      const left = (1 - Math.max(0, t) / RISE) ** 2;
      return [r.x + r.drift * left, r.y + (h - r.y) * left] as const;
    };
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(...at(age - 0.09));
    ctx.lineTo(...at(age));
    ctx.stroke();
    return;
  }
  const t = age - RISE;
  const { gravity, trail, dot, twinkle } = r.look;
  for (const s of r.sparks) {
    if (t >= s.life) continue;
    const at = (q: number) => {
      const k = (1 - Math.exp(-DRAG * q)) / DRAG;
      return [r.x + s.vx * k, r.y + s.vy * k + (gravity * q * q) / 2] as const;
    };
    const fade = 1 - t / s.life;
    ctx.globalAlpha = 0.85 * Math.min(1, fade * 1.6) * (twinkle ? 0.55 + 0.45 * Math.sin(t * 9 + s.phase) : 1);
    ctx.beginPath();
    if (dot) {
      ctx.fillStyle = s.color;
      ctx.arc(...at(t), dot * (0.6 + 0.4 * fade), 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 1 + 1.4 * fade;
    // a few steps, so long trails bend as they fall
    const steps = trail > 0.2 ? 5 : 1;
    ctx.moveTo(...at(Math.max(0, t - trail)));
    for (let i = 1; i <= steps; i++) ctx.lineTo(...at(Math.max(0, t - trail * (1 - i / steps))));
    ctx.stroke();
  }
}

// Every kind once in random order, then again, so none is missed and repeats stay apart.
function styleQueue() {
  const wanted = import.meta.env.DEV ? new URLSearchParams(window.location.search).get("fireworks") : null;
  const only = STYLES.find((s) => s === wanted);
  let bag: Style[] = [];
  return () => {
    if (only) return only;
    if (!bag.length) bag = [...STYLES].sort(() => Math.random() - 0.5);
    return bag.pop() as Style;
  };
}

export default function Fireworks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0;
    let h = 0;
    let frame = 0;
    let clock = 0; // seconds of running time, so a hidden tab doesn't pile up rockets
    let last = 0;
    let next = 0.3;
    let rockets: Rocket[] = [];
    const nextStyle = styleQueue();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round";
    };
    const tick = (ms: number) => {
      clock += last ? Math.min((ms - last) / 1000, 0.05) : 0;
      last = ms;
      if (clock >= next) {
        rockets.push(launch(nextStyle(), clock, w, h));
        // now and then two go up close together
        next = clock + (Math.random() < 0.3 ? 0.3 : rand(1.1, 2));
      }
      rockets = rockets.filter((r) => clock - r.born < RISE + r.look.life);
      ctx.clearRect(0, 0, w, h);
      for (const r of rockets) draw(ctx, r, clock, h);
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (reduced.matches) ctx.clearRect(0, 0, w, h);
      else if (!document.hidden) frame = requestAnimationFrame(tick);
    };

    resize();
    sync();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-40 h-full w-full" />;
}
