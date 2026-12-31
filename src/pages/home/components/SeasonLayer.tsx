import Fireworks from "./Fireworks";
import Snowfall from "./Snowfall";

// The holiday layer over the public pages, by the visitor's own clock: New Year fireworks this once,
// up to and including January 4, 2027, and Christmas snow every December 1–25.
const FIREWORKS_FROM = new Date(2026, 11, 26);
const FIREWORKS_END = new Date(2027, 0, 5); // midnight as January 4 ends

export default function SeasonLayer() {
  const now = new Date();
  if (now >= FIREWORKS_FROM && now < FIREWORKS_END) return <Fireworks />;
  return now.getMonth() === 11 && now.getDate() <= 25 ? <Snowfall /> : null;
}
