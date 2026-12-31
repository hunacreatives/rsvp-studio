import Fireworks from "./Fireworks";
import Snowfall from "./Snowfall";

// The holiday layer over the public pages: snow Dec 1–25, New Year fireworks Dec 26 – Jan 6,
// nothing the rest of the year.
export default function SeasonLayer() {
  const d = new Date();
  const month = d.getMonth();
  const day = d.getDate();
  if (month === 11) return day <= 25 ? <Snowfall /> : <Fireworks />;
  return month === 0 && day <= 6 ? <Fireworks /> : null;
}
