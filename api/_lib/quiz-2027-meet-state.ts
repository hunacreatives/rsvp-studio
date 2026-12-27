import { nextRound, ROUNDS, whyTwo, type Bio } from "./quiz-2027-meet.js";

// What the match page shows one person at this moment. Pure, so every moment can be tested
// (scripts/check-quiz-meet.ts). Two promises are kept here: nobody sees a match before the hour it
// opens, and nobody is ever told that the other person said no.

export type View = {
  me: string; kind: "date" | "friend"; reported: boolean; first: boolean;
  /** when they confirmed their place, in ms. null: not yet, and then own is the handle that was typed for them */
  confirmed: number | null;
  hope?: number;
  t?: number[];
  bio?: Bio | null;
  own?: { net: string; handle: string; letter?: string | null; letterOk?: boolean | null; photo?: boolean; country?: string } | null;
  group: { id: number; round: number; kind: "date" | "friend"; answer: "yes" | "no" | null; people: { ref: string; n: string; band: number; age?: number | null; country: string; hope: number; net: string | null; handle: string | null; t?: number[]; bio?: Bio | null; letter?: string | null; photo?: boolean }[] } | null;
};

/**
 * confirm: is this you? · in: waiting for the next match day · match: say yes or no · yes: waiting for the other person ·
 * both: you both said yes, handles are here · none: no match (next says if we look again) ·
 * no: you said no · closed: reported
 */
export function stateOf(v: View, now: number) {
  const day = (r: (typeof ROUNDS)[number] | null | undefined) => (r ? { day: r.day, open: r.open } : null), next = nextRound(now), base = { me: v.me, kind: v.kind, next: day(next), own: v.own ?? null };
  if (v.reported) return { ...base, next: null, state: "closed" as const };
  const confirmed = v.confirmed;
  // too late to confirm: the last matches are made, or being made
  if (confirmed === null) return next ? { ...base, state: "confirm" as const } : { ...base, state: "none" as const };
  const opened = [...ROUNDS].reverse().find((r) => now >= r.open), making = ROUNDS.find((r) => now >= r.close && now < r.open);
  // matches are made some hours before anyone may see them: until then the group does not exist for the page
  const g = v.group && opened && v.group.round <= opened.round ? v.group : null;
  // somebody who wanted a date and got a friend: what they look for in a date is not for this friend to read
  const about = (b: Bio | null | undefined) => (b ? { job: b.job, talk: b.talk, goal: b.kind === g?.kind ? b.goal : null } : null);
  const people = (g?.people ?? []).map(({ t, bio, ...p }) => ({ ...p, bio: about(bio), why: t && v.t ? whyTwo({ t: v.t, hope: v.hope ?? -1, bio: v.bio }, { t, hope: p.hope, bio }) : [] })), both = people.filter((p) => p.handle), hidden = people.map((p) => ({ ...p, net: null, handle: null, photo: false }));
  if (g && both.length) return { ...base, state: "both" as const, group: g.id, groupKind: g.kind, people: both };
  if (g && opened && g.round === opened.round && now < opened.until && people.length) {
    if (!g.answer) return { ...base, state: "match" as const, group: g.id, groupKind: g.kind, until: opened.until, more: opened.round < ROUNDS.length, people: hidden };
    if (g.answer === "yes") return { ...base, state: "yes" as const, until: opened.until, people: hidden };
  }
  // they wanted a date, got a friend and said no: we still look for a date
  const again = v.kind === "date" && g?.kind === "friend" && g.round < ROUNDS.length;
  if (g?.answer === "no" && !again) return { ...base, next: null, state: "no" as const };
  if (g && !g.answer && people.length) return { ...base, next: null, state: "none" as const, missed: true }; // did not answer in time
  if (making && confirmed < making.close) return { ...base, next: day(making), state: "in" as const };
  // they were part of the last round and it did not work out, or they came after it
  return { ...base, state: opened && confirmed < opened.close ? ("none" as const) : next ? ("in" as const) : ("none" as const) };
}
