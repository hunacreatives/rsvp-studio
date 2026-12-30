import type { EventContent } from "../../content/types";
import { customValue } from "../../content/custom";

// Which birthday a children's design is for (Circus, Little Prince), and the photos that go with it.

export const MAX_AGE = 18;
const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen"];
const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth"];
/** "six" */
export const ageWord = (age: number) => NUMBERS[age - 1];
/** "sixth" */
export const birthdayWord = (age: number) => ORDINALS[age - 1];
/** "Sixth" */
export const birthdayTitle = (age: number) => birthdayWord(age)[0].toUpperCase() + birthdayWord(age).slice(1);

const inRange = (n: number) => (n >= 1 && n <= MAX_AGE ? n : 0);
/** The host's choice (custom.age), or 0 without one. */
export const chosenAge = (content: EventContent) => inRange(Math.round(Number(customValue(content, "age"))));
/** "SIX" or "6" → 6; anything else → 0. */
export const readAge = (word: string) => inRange(NUMBERS.indexOf(word.trim().toLowerCase()) + 1 || Math.round(Number(word)));

/** The most photos under the big one. */
export const MAX_STEPS = 11;
/** What each photo stands for: a first birthday goes by month (1 to 11), a later one by year (newborn,
 *  then every year before this one; the latest eleven). The big photo is the birthday itself. The
 *  notes are the samples' descriptions: one for each month, and one for each year from newborn. */
export function milestones(age: number, monthNotes: string[], yearNotes: string[]): { label: string; note: string }[] {
  if (age < 1) return [];
  if (age === 1) return monthNotes.slice(0, MAX_STEPS).map((note, i) => ({ label: i ? `${i + 1} months` : "1 month", note }));
  return yearNotes
    .slice(0, age)
    .map((note, i) => ({ label: i ? `${i} year${i > 1 ? "s" : ""}` : "Newborn", note }))
    .slice(-MAX_STEPS);
}
