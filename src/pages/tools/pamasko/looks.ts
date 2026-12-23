// Pamasko (Dec 2026): a Christmas tree page friends leave sealed gifts under, opened together at
// midnight on New Year's. This file is the one list of looks the page, the 3D scene (./scene) and
// the database (supabase/pamasko.sql checks the same ids) share.
//
// Our own look, not anyone else's: a night scene, a tree of scalloped felt tiers, a glowing parol
// for the star, capiz ornaments, warm lights, and the gifts on a woven banig instead of a skirt.

export const TREE_COLORS = ["pine", "frost", "champagne", "midnight"] as const;
export type TreeColor = (typeof TREE_COLORS)[number];
export const TREE_LABEL: Record<TreeColor, string> = { pine: "Pine", frost: "Frost", champagne: "Champagne", midnight: "Midnight" };

export const PAROLS = ["gold", "ruby", "capiz"] as const;
export type Parol = (typeof PAROLS)[number];
export const PAROL_LABEL: Record<Parol, string> = { gold: "Gold parol", ruby: "Ruby parol", capiz: "Capiz parol" };

export interface Look {
  tree: TreeColor;
  parol: Parol;
}
export const DEFAULT_LOOK: Look = { tree: "pine", parol: "gold" };

export const WRAPS = ["ruby", "gold", "kraft", "tartan", "pearl", "starry", "capiz", "sampaguita"] as const;
export type Wrap = (typeof WRAPS)[number];
export const WRAP_LABEL: Record<Wrap, string> = {
  ruby: "Ruby",
  gold: "Gold foil",
  kraft: "Kraft & twine",
  tartan: "Tartan",
  pearl: "Pearl dots",
  starry: "Starry night",
  capiz: "Capiz",
  sampaguita: "Sampaguita",
};

export const SHAPES = ["cube", "tall", "flat", "round"] as const;
export type Shape = (typeof SHAPES)[number];
export const SHAPE_LABEL: Record<Shape, string> = { cube: "Box", tall: "Tall", flat: "Flat", round: "Hatbox" };

export const RIBBONS = ["gold", "red", "white", "green"] as const;
export type Ribbon = (typeof RIBBONS)[number];
export const RIBBON_LABEL: Record<Ribbon, string> = { gold: "Gold", red: "Red", white: "White", green: "Green" };

/** A gift as everyone sees it before opening: the box only. */
export interface SceneGift {
  /** 1, 2, 3… in the order they were left: where it sits under the tree. */
  seq: number;
  wrap: Wrap;
  shape: Shape;
  ribbon: Ribbon;
}

export const isLook = (x: unknown): x is Look =>
  !!x && typeof x === "object" && TREE_COLORS.includes((x as Look).tree) && PAROLS.includes((x as Look).parol);
export const asLook = (x: unknown): Look => (isLook(x) ? x : DEFAULT_LOOK);

/** The night the page, the scene and the stories share. */
export const NIGHT = { top: "#0e1430", bottom: "#23204a", glow: "rgba(232, 194, 122, 0.22)" };
