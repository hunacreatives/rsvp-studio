import type { CSSProperties } from "react";

/** How the wind takes a leaf standing at `turn` degrees (0 up): pushed to the right, so one hanging down turns the other
 *  way, and one lying across it mostly bobs. `x`: 0 the left edge, 1 the right; the gust gets there later. */
export const wind = (turn: number, x: number, flex = 1, over = false): CSSProperties => {
  const c = Math.cos((turn * Math.PI) / 180);
  return { ["--k" as string]: +((over ? -1 : 1) * flex * (c < 0 ? -1 : 1) * Math.max(0.4, Math.abs(c))).toFixed(2), animationDelay: `${(x * 1.3 - 14).toFixed(2)}s` };
};
