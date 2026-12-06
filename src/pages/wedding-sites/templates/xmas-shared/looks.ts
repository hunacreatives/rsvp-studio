// Each Christmas invite's scene, colours and where the party's name sits in the scene's calm sky
// (percent of the hero from the top, and the block's width), on wide screens and on phones.
export interface ChristmasLook {
  id: string;
  /** bump when the renders change, so browsers fetch the new pictures */
  v: number;
  night0: string;
  night: string;
  night2: string;
  accent: string;
  button: string;
  /** the box the name, date and place sit in: from `top` to `bottom` (percent of the cover from its edges) */
  sky: { top: string; bottom: string; width: string; topPhone: string; bottomPhone: string; widthPhone: string };
}

export const LOOKS: Record<"desk" | "table" | "raffle", ChristmasLook> = {
  // the window onto the snowy city: the name between the garlands and the skyline
  desk: { id: "xmas-desk", v: 3, night0: "#14192f", night: "#141b38", night2: "#1b2550", accent: "#e2b04a", button: "#1f4d3d", sky: { top: "29%", bottom: "44%", width: "62%", topPhone: "31%", bottomPhone: "43%", widthPhone: "70%" } },
  // the green wall between the two parols, above the Noche Buena table
  table: { id: "xmas-table", v: 2, night0: "#14261f", night: "#17302a", night2: "#1d3a32", accent: "#e2b04a", button: "#a8262f", sky: { top: "19%", bottom: "45%", width: "56%", topPhone: "20%", bottomPhone: "37%", widthPhone: "70%" } },
  // the dark stage between the curtains, above the raffle drum
  raffle: { id: "xmas-raffle", v: 2, night0: "#13142e", night: "#171838", night2: "#211a44", accent: "#e8bf5a", button: "#7a1f3d", sky: { top: "19%", bottom: "42%", width: "52%", topPhone: "20%", bottomPhone: "44%", widthPhone: "60%" } },
};
