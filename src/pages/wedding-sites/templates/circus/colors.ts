// Circus's own colours (the artwork's; the page's CSS keeps the same values in --ck-*), and two
// small helpers the drawings share. A storybook's soft pastels, as if coloured in with pencils:
// coral and cream stripes, mustard stars, a sage blue and an olive, outlined in soft sepia.

export const C = {
  paper: "#fcf8ef",
  cream: "#f5e7cd",
  red: "#e27a60",
  redDp: "#ad4d38",
  gold: "#f0c76c",
  goldDp: "#cf9f45",
  blue: "#a9c3c5",
  blueLt: "#e4edeb",
  blueDp: "#4f7073",
  teal: "#a3b78f",
  tealDp: "#5b7649",
  navy: "#7b6658",
  ink: "#7d6455",
  // the animals: a blue-grey elephant, a warm grey seal, pink inside the ears and on the cheeks
  elephant: "#c2cfd0",
  seal: "#bcaa9b",
  blush: "#f0a99a",
};

/** A little seeded random, so every drawing comes out the same each time. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A hex colour darkened (k < 1) or lightened toward white (k > 1). */
export function shade(hex: string, k: number): string {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1)));
  return `#${ch.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("")}`;
}
