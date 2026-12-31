import type { EventContent } from "../../content/types";
import { chosenAge } from "../shared/birthday";

/** Which birthday it is: the first until the host says otherwise. */
export const ageOf = (content: EventContent) => chosenAge(content) || 1;

// the samples' descriptions, for the photos opened large (never on a client's page)
export const MONTH_NOTES = [
  "Tiny as a shrimp and twice as wiggly.",
  "The very first smile, and we were hooked.",
  "Found those little hands. They are delicious.",
  "Giggles! Lola’s fish face did it.",
  "Rolled over, just like a wave.",
  "Sitting up tall and trying the first solids.",
  "Bath time is now the best time of the day.",
  "On the move! Nothing on the floor is safe.",
  "Said “mama” and made the biggest splash.",
  "Standing up, with a little help from Daddy.",
  "First wobbly steps, just like a sailor on deck.",
];
export const YEAR_NOTES = [
  "Ten tiny fingers, ten tiny toes and our whole wide ocean.",
  "One candle, two hands full of cake.",
  "First time at the beach. Ate some of it.",
  "Asked “why is the sea salty?” four hundred times.",
  "Wore goggles to breakfast for a whole month.",
  "First day of school, and not a single tear (except ours).",
  "Lost a front tooth and gained a brand-new grin.",
  "Swam a whole lap without the floaties.",
  "Read the whole bedtime story to us.",
  "Collected every shell on the shore. We carried them.",
  "Double digits, and suddenly so tall.",
  "Built a sandcastle with a working drawbridge.",
  "Joined the swim team and never missed a practice.",
  "Officially a teenager, still our little fish.",
  "Learned to snorkel and waved at every turtle.",
  "Big dreams, bigger playlists.",
  "Sweet sixteen, with all the favorite people.",
  "Almost grown, and still first in the water.",
];
