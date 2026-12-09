// Where each rendered layer sits in its group's frame (mm, centre and size; layers in % of the
// frame): written by ~/rsvp-renders/liham/scripts/layout_ts.py from post.py. Regenerate with the renders.
export type LayerName = "env_front" | "env_liner" | "env_flaps" | "env_top" | "env_open" | "seal" | "page1" | "env_sh" | "env_flaps_sh" | "env_top_sh" | "env_open_sh" | "seal_sh" | "page1_sh";

export const FRAMES = {
  env: { cx: 0, cy: 40, w: 204, h: 250 },
  seal: { cx: 0, cy: 0, w: 44, h: 44 },
  page1: { cx: 0, cy: 0, w: 196, h: 262 },
} as const;

export const LAYOUT: Record<LayerName, { left: number; top: number; width: number; height: number }> = {
  env_front: { left: 4.216, top: 38.8, width: 91.569, height: 54.4 },
  env_liner: { left: 6.667, top: 39.28, width: 86.667, height: 51.84 },
  env_flaps: { left: 4.216, top: 39.04, width: 91.569, height: 54.16 },
  env_top: { left: 4.216, top: 38.8, width: 91.569, height: 34.24 },
  env_open: { left: 4.216, top: 5.76, width: 91.569, height: 34.16 },
  seal: { left: 11.364, top: 11.591, width: 76.818, height: 75.909 },
  page1: { left: 6.037, top: 4.517, width: 87.925, height: 90.967 },
  env_sh: { left: 0.0, top: 0.0, width: 100.0, height: 100.0 },
  env_flaps_sh: { left: 0.0, top: 0.0, width: 100.0, height: 100.0 },
  env_top_sh: { left: 0.0, top: 0.0, width: 100.0, height: 100.0 },
  env_open_sh: { left: 0.0, top: 0.0, width: 100.0, height: 100.0 },
  seal_sh: { left: 0.0, top: 0.0, width: 100.0, height: 100.0 },
  page1_sh: { left: 0.0, top: 0.0, width: 100.0, height: 100.0 },
};
