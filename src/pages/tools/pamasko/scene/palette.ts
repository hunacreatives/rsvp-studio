// Pamasko's colours, with no three.js in this file: the page CSS, the story composer and the
// fallback drawing import these without pulling the 3D code into their chunk.
import type { Parol, Ribbon, TreeColor, Wrap } from "../looks";
import { NIGHT } from "../looks";

/** The night sky behind the tree: one definition, in ../looks. */
export { NIGHT };

/** Felt for each tree colour: the tier's lit top, its body, its shadowed edge, and the stitching. */
export const FELT: Record<TreeColor, { light: string; base: string; dark: string; stitch: string }> = {
  pine: { light: "#2f7a55", base: "#175a40", dark: "#0a3324", stitch: "#e8c477" },
  frost: { light: "#f4f7f2", base: "#d5e2da", dark: "#9db4a8", stitch: "#c9a35a" },
  champagne: { light: "#f3e2bf", base: "#d9bf8e", dark: "#a2814f", stitch: "#fff3d6" },
  midnight: { light: "#3a7d93", base: "#1f5266", dark: "#0c2a38", stitch: "#e6c67e" },
};

/** The parol: its lit panels (core → edge), its frame and its glow. */
export const PAROL_COLORS: Record<Parol, { core: string; face: string; frame: string; glow: string; tail: string }> = {
  gold: { core: "#fff7dc", face: "#ffc957", frame: "#b9852e", glow: "#ffc45e", tail: "#ffd36e" },
  ruby: { core: "#ffe6d8", face: "#ff5b57", frame: "#9c1f31", glow: "#ff7a62", tail: "#ff6a5c" },
  capiz: { core: "#ffffff", face: "#fbefdd", frame: "#d9c8ad", glow: "#ffeccb", tail: "#f6e6cf" },
};

/** One flat colour per wrap (the fallback drawing and the picker's swatches). */
export const WRAP_SWATCH: Record<Wrap, string> = {
  ruby: "#9a1a2a",
  gold: "#c9a14a",
  kraft: "#b58b5b",
  tartan: "#1d4a36",
  pearl: "#f2ece2",
  starry: "#1a2452",
  capiz: "#ece3d6",
  sampaguita: "#2d5c44",
};

export const RIBBON_COLORS: Record<Ribbon, string> = { gold: "#d6aa4e", red: "#b3192c", white: "#f4efe6", green: "#1f6a45" };
