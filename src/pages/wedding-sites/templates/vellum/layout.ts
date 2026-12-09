// Where each rendered layer sits on the stage (168 x 232 mm), in % of it: written by
// ~/rsvp-renders/vellum/scripts/layout_ts.py from post.py's crops. Regenerate with the renders.
export type LayerName = "card" | "vellum" | "band_l" | "band_r" | "bow" | "card_sh" | "vellum_sh" | "band_l_sh" | "band_r_sh" | "bow_sh";

export const LAYOUT: Record<LayerName, { left: number; top: number; width: number; height: number }> = {
  card: { left: 11.692, top: 11.309, width: 76.385, height: 77.214 },
  vellum: { left: 13.385, top: 12.479, width: 73.231, height: 75.042 },
  band_l: { left: 12.0, top: 58.719, width: 36.769, height: 6.24 },
  band_r: { left: 51.231, top: 58.719, width: 36.769, height: 6.24 },
  bow: { left: 31.385, top: 53.092, width: 36.308, height: 29.861 },
  card_sh: { left: 0.0, top: 0.0, width: 100.0, height: 100.0 },
  vellum_sh: { left: 0.0, top: 0.0, width: 100.0, height: 100.0 },
  band_l_sh: { left: 0.0, top: 0.0, width: 100.0, height: 100.0 },
  band_r_sh: { left: 0.0, top: 0.0, width: 100.0, height: 100.0 },
  bow_sh: { left: 0.0, top: 0.0, width: 100.0, height: 100.0 },
};
