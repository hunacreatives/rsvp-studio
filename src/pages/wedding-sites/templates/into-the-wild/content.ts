import type { EventContent } from "../../content/types";
import { ageWord, birthdayWord, chosenAge } from "../shared/birthday";

/** Which birthday it is: the first until the host says otherwise. */
export const ageOf = (content: EventContent) => chosenAge(content) || 1;

/** The opening's title, a line each: it plays on the age where there's a good one. */
export const titleFor = (age: number): string[] => (({ 1: ["Wild", "One"], 2: ["Two", "Wild"], 3: ["Young,", "Wild", "& Three"], 4: ["Fierce", "& Four"] }) as Record<number, string[]>)[age] ?? ["Into", "the Wild"];
/** A title the host typed, on two lines of about the same length. */
export function twoLines(title: string): string[] {
  const words = title.trim().split(/\s+/);
  if (words.length < 2) return words;
  const cut = words.map((_, i) => [i, Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length)]).slice(1).sort((a, b) => a[1] - b[1])[0][0];
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

export const letterFor = (age: number): string[] =>
  age === 1
    ? [
        "One year ago, the littlest explorer arrived and turned our quiet home into a jungle. Since then there have been tiny roars at sunrise, wild hair at breakfast and the very best cuddles at bedtime.",
        "Now our wild one is turning one, and an adventure this big needs the whole pack. Come roam with us, and help us make this first birthday a roaring good time.",
      ]
    : [
        "Life with our little explorer is never quiet. There are bugs in pockets, big questions at bedtime and a brand-new adventure every single day.",
        `Now our wild one is turning ${ageWord(age)}, and an adventure this big needs the whole pack. Come roam with us, and help us make this ${birthdayWord(age)} birthday a roaring good time.`,
      ];

// the samples' descriptions, for the photos opened large (never on a client's page)
export const MONTH_NOTES = [
  "Small as a cub and twice as sleepy.",
  "The very first smile, and we were captured.",
  "Found those little paws. They are delicious.",
  "Giggles! Lolo’s monkey face did it.",
  "Rolled over and surprised everyone.",
  "Sitting up tall like a little giraffe.",
  "Bath time, or as we call it, hippo time.",
  "On the move! Nothing on the floor is safe.",
  "Said “mama” and followed it with a roar.",
  "Standing up, with a little help from Daddy.",
  "First wobbly steps across the wild living room.",
];
export const YEAR_NOTES = [
  "Ten tiny fingers, ten tiny toes and one mighty roar.",
  "One candle, two hands full of cake.",
  "Met a real giraffe. Offered it a biscuit.",
  "Asked “why do lions roar?” four hundred times.",
  "Wore the explorer hat to bed for a whole month.",
  "First day of school, and not a single tear (except ours).",
  "Lost a front tooth and gained a brand-new grin.",
  "Climbed the big tree, all by themselves.",
  "Read the whole bedtime story to us.",
  "First night in a tent. Nobody slept.",
  "Double digits, and suddenly so tall.",
  "Made a map of the garden. Got us lost.",
  "Reached the top of the trail before we did.",
  "Officially a teenager, still our little cub.",
  "Learned to pitch the tent without the manual.",
  "Big dreams, bigger playlists.",
  "Sweet sixteen, with the whole pack.",
  "Almost grown, and still first on the trail.",
];
