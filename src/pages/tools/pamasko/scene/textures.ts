// Every picture the scene paints on: felt, wraps, the banig, the parol's panels, glows. Drawn once
// per page on 2D canvases (kept here, shared by every scene and gift preview); each scene wraps
// them in its own THREE textures, so disposing one scene never breaks another.
import type { TreeColor, Wrap, Parol } from "../looks";
import { FELT, PAROL_COLORS } from "./palette";

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cache = new Map<string, HTMLCanvasElement>();
function paint(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  let c = cache.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);
    cache.set(key, c);
  }
  return c;
}

function speckle(g: CanvasRenderingContext2D, w: number, h: number, n: number, seed: number, light: string, dark: string, alpha = 0.07, len = 3) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * (0.4 + r());
    g.strokeStyle = r() < 0.5 ? light : dark;
    g.lineWidth = 0.6 + r() * 0.8;
    const x = r() * w, y = r() * h, a = r() * Math.PI, l = len * (0.4 + r());
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  g.globalAlpha = 1;
}

function star5(g: CanvasRenderingContext2D, x: number, y: number, R: number, r: number, rot = -Math.PI / 2) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r : R;
    const a = rot + (i * Math.PI) / 5;
    g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  g.closePath();
}

/** One scallop of felt, top (v=0) to edge (v=1): soft gradient, fibres, a row of stitches. */
export function feltCanvas(color: TreeColor) {
  return paint(`felt:${color}`, 256, 256, (g, w, h) => {
    const f = FELT[color];
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, f.light);
    grad.addColorStop(0.45, f.base);
    grad.addColorStop(0.9, f.base);
    grad.addColorStop(1, f.dark);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 2600, 7, "#ffffff", "#000000", 0.09, 4);
    // stitches following the scalloped edge
    const y = h * 0.84;
    for (let x = 4; x < w; x += 19) {
      g.strokeStyle = "rgba(0,0,0,0.25)";
      g.lineWidth = 3.4;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x, y + 1.2);
      g.lineTo(x + 10, y + 1.2);
      g.stroke();
      g.strokeStyle = f.stitch;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 10, y);
      g.stroke();
    }
  });
}

/** A wrap's paper, one tile ≈ 0.3 scene units square. */
export function wrapCanvas(wrap: Wrap) {
  return paint(`wrap:${wrap}`, 256, 256, (g, w, h) => {
    const fill = (c: string) => {
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
    };
    const r = rng(wrap.length * 977 + wrap.charCodeAt(0));
    switch (wrap) {
      case "ruby": {
        fill("#9a1a2a");
        g.strokeStyle = "rgba(255,190,190,0.12)";
        g.lineWidth = 5;
        for (let i = -h; i < w; i += 22) {
          g.beginPath();
          g.moveTo(i, h);
          g.lineTo(i + h, 0);
          g.stroke();
        }
        speckle(g, w, h, 500, 3, "#ffffff", "#000000", 0.05);
        break;
      }
      case "gold": {
        fill("#caa24c");
        for (let i = 0; i < 260; i++) {
          g.fillStyle = r() < 0.5 ? "rgba(255,240,190,0.16)" : "rgba(90,60,10,0.14)";
          g.beginPath();
          const x = r() * w, y = r() * h;
          g.moveTo(x, y);
          for (let k = 0; k < 3; k++) g.lineTo(x + (r() - 0.5) * 46, y + (r() - 0.5) * 46);
          g.fill();
        }
        break;
      }
      case "kraft": {
        fill("#b5895a");
        speckle(g, w, h, 2200, 11, "#e8c99c", "#5d3d1e", 0.16, 6);
        g.strokeStyle = "rgba(255,248,235,0.75)";
        g.lineWidth = 2;
        for (const [x, y] of [[64, 64], [192, 192], [192, 64], [64, 192]]) {
          for (let k = 0; k < 3; k++) {
            const a = (k * Math.PI) / 3;
            g.beginPath();
            g.moveTo(x - Math.cos(a) * 11, y - Math.sin(a) * 11);
            g.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11);
            g.stroke();
          }
        }
        break;
      }
      case "tartan": {
        fill("#1d4a36");
        const band = (pos: number, size: number, color: string, alpha: number) => {
          g.globalAlpha = alpha;
          g.fillStyle = color;
          g.fillRect(pos, 0, size, h);
          g.fillRect(0, pos, w, size);
          g.globalAlpha = 1;
        };
        band(0, 64, "#0f2a22", 0.6);
        band(96, 64, "#a31d2b", 0.75);
        band(124, 8, "#e9c46a", 0.9);
        band(200, 4, "#e9c46a", 0.7);
        band(30, 3, "#f3efe6", 0.5);
        speckle(g, w, h, 900, 5, "#ffffff", "#000000", 0.06);
        break;
      }
      case "pearl": {
        fill("#f3ede3");
        g.fillStyle = "#d4b170";
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
          g.beginPath();
          g.arc(x * 32 + (y % 2) * 16 + 8, y * 32 + 16, 4.2, 0, Math.PI * 2);
          g.fill();
        }
        break;
      }
      case "starry": {
        fill("#1a2452");
        for (let i = 0; i < 46; i++) {
          g.fillStyle = `rgba(255,246,220,${0.35 + r() * 0.5})`;
          g.beginPath();
          g.arc(r() * w, r() * h, 0.8 + r() * 1.2, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#e7c26a";
        for (let i = 0; i < 16; i++) {
          const x = (i % 4) * 64 + 20 + r() * 26, y = Math.floor(i / 4) * 64 + 20 + r() * 26;
          star5(g, x, y, 7 + r() * 4, 3, -Math.PI / 2 + r());
          g.fill();
        }
        break;
      }
      case "capiz": {
        fill("#ede4d6");
        for (let row = 0; row < 9; row++) for (let col = 0; col < 7; col++) {
          const x = col * 40 + (row % 2) * 20, y = row * 30;
          const tint = ["rgba(255,200,215,0.18)", "rgba(190,215,255,0.18)", "rgba(255,240,200,0.2)"][(row + col) % 3];
          g.fillStyle = tint;
          g.beginPath();
          g.arc(x, y, 24, 0, Math.PI);
          g.fill();
          g.strokeStyle = "rgba(255,255,255,0.8)";
          g.lineWidth = 1.6;
          g.beginPath();
          g.arc(x, y, 24, 0, Math.PI);
          g.stroke();
          g.strokeStyle = "rgba(150,130,100,0.18)";
          g.lineWidth = 1;
          g.beginPath();
          g.arc(x, y + 1.5, 24, 0.2, Math.PI - 0.2);
          g.stroke();
        }
        break;
      }
      case "sampaguita": {
        fill("#2d5c44");
        for (let i = 0; i < 18; i++) {
          const x = (i % 4) * 64 + 14 + r() * 36, y = Math.floor(i / 4) * 56 + 10 + r() * 30, rot = r() * Math.PI;
          g.fillStyle = "rgba(120,170,110,0.55)";
          g.beginPath();
          g.ellipse(x + 10, y + 8, 7, 3, rot + 0.6, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#fbf8ef";
          for (let p = 0; p < 5; p++) {
            const a = rot + (p * Math.PI * 2) / 5;
            g.beginPath();
            g.ellipse(x + Math.cos(a) * 4.5, y + Math.sin(a) * 4.5, 4.4, 2.6, a, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = "#f0cf6b";
          g.beginPath();
          g.arc(x, y, 1.9, 0, Math.PI * 2);
          g.fill();
        }
        break;
      }
    }
  });
}

/** The round banig: a fine diagonal pandan weave, a woven band of red diamonds with green
 *  hearts between dark rules, a dark rim, and the tree's soft shadow at the centre. Mapped flat on
 *  the mat's circle. */
export function banigCanvas() {
  return paint("banig", 1024, 1024, (g, w, h) => {
    const cx = w / 2, cy = h / 2, R = w / 2;
    g.fillStyle = "#cfae74";
    g.fillRect(0, 0, w, h);
    const cell = 12;
    const r = rng(42);
    g.save();
    g.translate(cx, cy);
    g.rotate(Math.PI / 4);
    const n = Math.ceil((R * 1.45) / cell);
    const frac = (x: number) => x - Math.floor(x);
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
      const x = i * cell, y = j * cell;
      // where this cell lands on the mat
      const wx = (x + cell / 2) * Math.SQRT1_2 - (y + cell / 2) * Math.SQRT1_2;
      const wy = (x + cell / 2) * Math.SQRT1_2 + (y + cell / 2) * Math.SQRT1_2;
      const d = Math.hypot(wx, wy) / R;
      if (d > 1.01) continue;
      const over = (i + j) % 2 === 0;
      const straw = r();
      let c = over ? (straw < 0.5 ? "#dcbd84" : "#d6b47a") : straw < 0.5 ? "#c39b5f" : "#bd955a";
      const ring = (a: number, b: number) => d > a && d < b;
      if (ring(0.6, 0.62) || ring(0.8, 0.82)) c = over ? "#6e4a28" : "#5e3f22";
      else if (ring(0.62, 0.8)) {
        const t = (d - 0.62) / 0.18;
        const f = frac((Math.atan2(wy, wx) / (Math.PI * 2)) * 22);
        const dia = Math.abs(f - 0.5) * 2 * 0.95 + Math.abs(t - 0.5) * 2;
        const gap = Math.abs(f) * 2 * 0.95 + Math.abs(t - 0.5) * 2;
        if (dia < 0.78) c = dia < 0.34 ? (over ? "#f1d9a6" : "#e4c88f") : over ? "#b4232f" : "#951a26";
        else if (Math.min(gap, Math.abs(1 - f) * 2 * 0.95 + Math.abs(t - 0.5) * 2) < 0.42) c = over ? "#2f6b4a" : "#24573c";
      } else if (ring(0.9, 0.935)) c = over ? "#7a5530" : "#6a4626";
      else if (ring(0.34, 0.36)) c = over ? "#a8202c" : "#8c1a25";
      g.fillStyle = c;
      g.fillRect(x, y, cell, cell);
      const lg = over ? g.createLinearGradient(x, y, x + cell, y) : g.createLinearGradient(x, y, x, y + cell);
      lg.addColorStop(0, "rgba(0,0,0,0.2)");
      lg.addColorStop(0.5, "rgba(255,244,215,0.16)");
      lg.addColorStop(1, "rgba(0,0,0,0.2)");
      g.fillStyle = lg;
      g.fillRect(x, y, cell, cell);
    }
    g.restore();
    speckle(g, w, h, 7000, 9, "#fff2d0", "#4a2e12", 0.07, 4);
    const sh = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.62);
    sh.addColorStop(0, "rgba(20,10,0,0.66)");
    sh.addColorStop(0.55, "rgba(20,10,0,0.32)");
    sh.addColorStop(1, "rgba(20,10,0,0)");
    g.fillStyle = sh;
    g.fillRect(0, 0, w, h);
    const rim = g.createRadialGradient(cx, cy, R * 0.85, cx, cy, R);
    rim.addColorStop(0, "rgba(40,20,0,0)");
    rim.addColorStop(1, "rgba(40,20,0,0.32)");
    g.fillStyle = rim;
    g.fillRect(0, 0, w, h);
  });
}

/** A capiz shell disc: pearly, with faint growth rings and a blush of pink and blue. */
export function capizCanvas() {
  return paint("capiz", 128, 128, (g, w) => {
    const c = w / 2;
    const grad = g.createRadialGradient(c * 0.8, c * 0.8, 2, c, c, c);
    grad.addColorStop(0, "#fffaf2");
    grad.addColorStop(0.6, "#f1e6d8");
    grad.addColorStop(1, "#e3d3c0");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, w);
    for (let i = 1; i < 9; i++) {
      g.strokeStyle = i % 2 ? "rgba(255,190,205,0.25)" : "rgba(180,205,255,0.25)";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(c, c * 1.3, i * 9, 0, Math.PI * 2);
      g.stroke();
    }
  });
}

/** The parol's panels, in the star's own coordinates (the caller maps ±radius to 0…1). */
export function parolCanvas(parol: Parol) {
  return paint(`parol:${parol}`, 512, 512, (g, w) => {
    const c = PAROL_COLORS[parol];
    const cx = w / 2, R = w / 2, ri = R * 0.43;
    const grad = g.createRadialGradient(cx, cx, 0, cx, cx, R);
    grad.addColorStop(0, c.core);
    grad.addColorStop(0.35, c.core);
    grad.addColorStop(1, c.face);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, w);
    // capiz panels: faint scales
    g.strokeStyle = "rgba(255,255,255,0.35)";
    g.lineWidth = 2;
    for (let y = 0; y < w; y += 34) for (let x = 0; x < w; x += 40) {
      g.beginPath();
      g.arc(x + ((y / 34) % 2) * 20, y, 18, 0, Math.PI);
      g.stroke();
    }
    // the frame's bamboo ribs: centre to every point and notch, and an inner star
    g.strokeStyle = c.frame;
    g.lineCap = "round";
    g.lineWidth = 9;
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 ? ri : R * 0.98;
      g.beginPath();
      g.moveTo(cx, cx);
      g.lineTo(cx + Math.cos(a) * rad, cx + Math.sin(a) * rad);
      g.stroke();
    }
    g.lineWidth = 7;
    star5(g, cx, cx, R * 0.56, ri * 0.56);
    g.stroke();
    g.fillStyle = c.frame;
    g.beginPath();
    g.arc(cx, cx, 16, 0, Math.PI * 2);
    g.fill();
  });
}

/** A parol tail's paper (alpha): a solid strip, cut into fringe for its last third. */
export function tailCanvas() {
  return paint("tail", 64, 256, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff";
    g.fillRect(0, 0, w, h * 0.66);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const x0 = (i / n) * w + 2, x1 = ((i + 1) / n) * w - 2;
      g.beginPath();
      g.moveTo(x0, h * 0.64);
      g.lineTo(x1, h * 0.64);
      g.lineTo((x0 + x1) / 2 + 1, h * (0.97 - (i % 2) * 0.06));
      g.lineTo((x0 + x1) / 2 - 1, h * (0.97 - (i % 2) * 0.06));
      g.closePath();
      g.fill();
    }
  });
}

export function glowCanvas() {
  return paint("glow", 128, 128, (g, w) => {
    const grad = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.18, "rgba(255,255,255,0.55)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.14)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, w);
  });
}

/** A four-point twinkle for the drifting sparkles. */
export function sparkleCanvas() {
  return paint("sparkle", 64, 64, (g, w) => {
    const c = w / 2;
    const grad = g.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.25, "rgba(255,255,255,0.35)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, w);
    g.fillStyle = "rgba(255,255,255,0.9)";
    g.beginPath();
    g.moveTo(c, 2);
    g.quadraticCurveTo(c, c, w - 2, c);
    g.quadraticCurveTo(c, c, c, w - 2);
    g.quadraticCurveTo(c, c, 2, c);
    g.quadraticCurveTo(c, c, c, 2);
    g.fill();
  });
}

export function blobCanvas() {
  return paint("blob", 128, 128, (g, w) => {
    const grad = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grad.addColorStop(0, "rgba(0,0,0,0.75)");
    grad.addColorStop(0.5, "rgba(0,0,0,0.35)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, w);
  });
}
