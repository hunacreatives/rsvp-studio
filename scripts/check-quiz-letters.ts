// npx tsx scripts/check-quiz-letters.ts : what our own rules stop in a letter, and which photos may be shown (api/_lib/quiz-2027-check.ts)
import { letterProblem, outOfCredit, SAY_PHOTO, tidyLetter, verdictOf } from "../api/_lib/quiz-2027-check.js";
import { wordFrom } from "../api/_lib/quiz-2027-own.js";
let bad = 0;
const is = (want: string | null, t: string) => { const got = letterProblem(tidyLetter(t)); if (got !== want) { bad++; console.log(`FAIL wanted ${want}, got ${got}: ${t}`); } };
for (const t of [
  "In 2027 I want to learn how to cook one thing really well. You will like me if you eat a lot.",
  "I was born in 1998 and 2026 2027 feels like the year I finally rest. I like quiet cafes.",
  "Sa 2027 gusto kong matutong mag-surf sa Siargao. Magugustuhan mo ako kung mahilig ka sa aso.",
  "I deleted Instagram in March and I read 12 books. TikTok still wins most nights, sorry.",
  "Mahilig ako sa kape, sa ulan, at sa mga taong tumatawa sa sarili nilang jokes. Ikaw ba?",
  "One day I will move to Baguio. Two dogs, three plants, four neighbors who sing badly.",
  "I work at a bank and I load the dishwasher wrong. Ask me about my 5 failed sourdough breads.",
  "Hindi ako magaling sa ganito. Pero kung may 3 bagay akong alam: pancit, videoke, at maghintay.",
  "I met my best friend on Facebook in 2011. I still message her every morning at 7.",
  "Ask me about the time I ran 42 km on 3 hours of sleep. I cried at 30, 35, 38 and 41.",
]) is(null, t);
for (const t of [
  "I am fun and I like dogs, text me at 0917 123 4567 anytime you want okay",
  "I am fun and I like dogs, zero nine one seven one two three four five six seven",
  "Mahilig ako sa aso. Siyam isa pito dalawa tatlo apat lima, alam mo na yan ha",
  "Let us skip the line. My IG: ana.reyes and I answer very fast every single day",
  "Add me on telegram because I do not like waiting for this kind of thing at all",
  "ig ko ana underscore reyes, hanapin mo na lang ako doon kasi mas mabilis ako",
  "You can write to me at ana dot reyes (at) gmail.com whenever you feel like it",
  "Follow @anareyes for more of my photos, I post every day and I like comments",
  "See my page at linktr.ee or anareyes.com, everything about me is written there",
  "I like walks. ０９１７-１２３-４５６７ is where you can find me most of the evenings",
  "Call 0.9.1.7.1.2.3.4.5.6.7 if you want to hear a very good joke about penguins",
]) is("contact", t);
for (const t of ["I am a kind person but this month is hard, please send me money for the rent", "Mabait ako pero kailangan ko lang ng tulong, GCash na lang please kahit konti"]) is("money", t);
for (const t of ["", "hi", "...... ...... ...... ...... ...... ......", "😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀"]) is("empty", t);
const photo = (word: string | null, want: unknown) => { const v = verdictOf(word, SAY_PHOTO); if (v.ok !== want || (want === false && !(v as { why?: string }).why)) { bad++; console.log(`FAIL photo ${word}: ${v.ok}`); } };
photo("fine", true); for (const w of ["minor", "undressed", "unsafe", "contact", "noface", "many", "small"]) photo(w, false);
photo(null, "later"); photo("", "later"); photo("something else", "later"); // no clear answer is never a yes
const seen = { main: "a man", real_photo: true, face_clear: true, main_people: 1, youngest: 30, clothes: "everyday", danger: false, contact: false };
for (const [want, x] of [["fine", {}], ["minor", { youngest: 17 }], ["minor", { youngest: 9, main_people: 3 }], ["undressed", { clothes: "nude" }], ["noface", { real_photo: false, youngest: 0, main_people: 0, clothes: "nude" }], ["unsafe", { danger: true }], ["contact", { contact: true }], ["many", { main_people: 2 }], ["noface", { face_clear: false }], [null, { danger: undefined }], [null, { youngest: "30" }]] as const) { const v = wordFrom("photo", { ...seen, ...x }); if (v !== want) { bad++; console.log(`FAIL own photo ${want}: ${v}`); } }
for (const [want, x] of [["fine", { age: "adult", verdict: "fine" }], ["minor", { age: "under 18", verdict: "fine" }], ["hate", { age: "adult", verdict: "hate" }], [null, { verdict: "toString" }], [null, null]] as const) { const v = wordFrom("letter", x); if (v !== want) { bad++; console.log(`FAIL own letter ${want}: ${v}`); } }
for (const [m, want] of [['400 {"error":{"message":"Your credit balance is too low"}}', true], ["402 {}", true], ["401 {}", true], ["529 overloaded", false], ["429 {}", false], ['400 {"error":{"message":"image is broken"}}', false]] as const) if (outOfCredit(new Error(`2027 match check: ${m}`)) !== want) { bad++; console.log(`FAIL out of credit: ${m}`); }
console.log(bad ? `${bad} failed` : "all good"); process.exit(bad ? 1 : 0);
