// Every place card and table flag, printed in Lora onto one canvas texture: ink on card, and the
// couple's flag on Mesa yellow (the model's only colour). Cell 0 stays blank card.
import * as THREE from "three";
import { coupleTable } from "./build";
import type { Chart } from "../model";

const CARD = "#ece9e3", YELLOW = "#ffc800", INK = "#0b0f22";
const WIDTH = 4096;

export type Atlas = { tex: THREE.CanvasTexture; index: Record<string, number>; cols: number; rows: number };

export async function loadFonts() {
  await Promise.all([document.fonts.load("118px Lora"), document.fonts.load("500 13px Inter")]).catch(() => undefined);
}

export function buildAtlas(chart: Chart, maxAniso: number, prev?: Atlas, blankNames = false): Atlas {
  const list: { key: string; text: string; kind: "name" | "flag" | "yflag" }[] = [{ key: "_blank", text: "", kind: "name" }];
  const tables = new Set(chart.tables.map((t) => t.id));
  for (const g of chart.guests) if (g.tableId && g.seat != null && tables.has(g.tableId)) list.push({ key: `g:${g.tableId}:${g.seat}`, text: blankNames ? "" : g.name, kind: "name" });
  const couple = coupleTable(chart);
  for (const t of chart.tables) if (t.id !== couple?.id && t.label) list.push({ key: `flag:${t.id}`, text: t.label, kind: "flag" });
  if (couple) list.push({ key: "flag:couple", text: chart.names || couple.label, kind: "yflag" });

  // big cells while they fit, smaller ones for long guest lists (desktop GPUs take 8192)
  const big = list.length <= 8 * 32;
  const [W, H] = big ? [512, 256] : [256, 128];
  const cols = WIDTH / W;
  const rows = Math.max(1, Math.ceil(list.length / cols));
  const cv = (prev?.tex.image as HTMLCanvasElement | undefined) ?? document.createElement("canvas");
  cv.width = WIDTH;
  cv.height = rows * H;
  const g = cv.getContext("2d")!;
  g.fillStyle = CARD;
  g.fillRect(0, 0, cv.width, cv.height);
  const index: Record<string, number> = {};
  const k = W / 512;
  list.forEach((e, i) => {
    index[e.key] = i;
    const x0 = (i % cols) * W, y0 = Math.floor(i / cols) * H;
    if (e.kind === "yflag") { g.fillStyle = YELLOW; g.fillRect(x0, y0, W, H); }
    if (!e.text) return;
    let size = (e.kind === "name" ? 118 : e.kind === "flag" ? 150 : 92) * k;
    for (;;) { g.font = `${size}px Lora`; if (g.measureText(e.text).width <= W * 0.84 || size < 30 * k) break; size -= 4 * k; }
    const cap = g.measureText("H").actualBoundingBoxAscent;
    g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.fillText(e.text, x0 + W / 2, y0 + (H + cap) / 2);
  });
  prev?.tex.dispose();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex, index, cols, rows };
}

/** uv rect of a cell, three's bottom-left uv space, inset a hair. */
export function cellUV(a: Pick<Atlas, "cols" | "rows">, i: number) {
  const cw = 1 / a.cols, ch = 1 / a.rows, pu = cw * 0.03, pv = ch * 0.03;
  const c = i % a.cols, r = Math.floor(i / a.cols);
  const u0 = c * cw, v0 = 1 - (r + 1) * ch;
  return { u0: u0 + pu, u1: u0 + cw - pu, v0: v0 + pv, v1: v0 + ch - pv };
}

/** The brass plate's engraving: paint-filled Lora on transparent, 20 px per model mm. */
export function plateText(wMM: number, hMM: number, lines: [string, string], maxAniso: number) {
  const k = 20;
  const cv = document.createElement("canvas");
  cv.width = Math.round(wMM * k); cv.height = Math.round(hMM * k);
  const g = cv.getContext("2d")! as CanvasRenderingContext2D & { letterSpacing: string };
  g.fillStyle = g.strokeStyle = "#0f0d0b";
  g.lineJoin = "round";
  const spec: [string, number, number, number, number][] = [[lines[0], 8.0, 19.0, 0.09, 0.12], [lines[1], 4.0, 7.6, 0.05, 0]];
  for (const [txt, size0, yy, weight, spacing] of spec) {
    let size = size0;
    for (;;) {
      g.font = `${size * k}px Lora`;
      g.letterSpacing = `${spacing * size * k}px`;
      if (g.measureText(txt).width <= (wMM - 16) * k || size < 2.5) break;
      size *= 0.94;
    }
    const x = 8 * k, base = (hMM - (yy - size0 * 0.35)) * k;
    g.lineWidth = weight * 2 * k;
    g.strokeText(txt, x, base);
    g.fillText(txt, x, base);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}
