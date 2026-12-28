// The 2027 quiz, "Meet your match on January 1": the dates, and who meets whom.
// No database and no email in here, so it can be tested on its own (scripts/check-quiz-meet.ts).

const at = (s: string) => Date.parse(s);
/** Manila time in the comments. Sign-ups close, the matches are made, and everyone sees theirs at the same moment. */
export const ROUNDS = [
  { round: 1, close: at("2027-01-01T04:00:00Z"), open: at("2027-01-01T12:00:00Z"), until: at("2027-01-04T16:00:00Z"), day: "January 1", last: "January 4" }, // noon, 8 PM, end of Jan 4
  { round: 2, close: at("2027-01-05T04:00:00Z"), open: at("2027-01-05T12:00:00Z"), until: at("2027-01-08T16:00:00Z"), day: "January 5", last: "January 8" },
] as const;
/** The quiz opened on December 27 at 10:10 PM, Manila time, two hours early. People who asked to be told get their email that same night. */
export const OPENS = at("2026-12-27T14:10:00Z"), TELL = OPENS;
export const WIPE = at("2027-01-31T04:00:00Z"); // noon on January 31: everything goes
/** The round a person who confirms now will be in. null: it is over. */
export const nextRound = (now: number) => ROUNDS.find((r) => now < r.close) ?? null;
/** Who gets "you have not confirmed yet" now: 24 hours after they signed up, once. had: the emails that were already lined up for
 *  them. Nobody in the last hour before a round closes: then it is about the next round, once that one is the next. */
export const REMIND = 24 * 3_600_000;
export function remindNow(people: { id: string; created: number; had: string[] }[], now: number): { round: number; ids: string[] } | null {
  const r = nextRound(now);
  if (!r || now >= r.close - 3_600_000) return null;
  const ids = people.filter((p) => now - p.created >= REMIND && !p.had.includes("wait")).map((p) => p.id);
  return ids.length ? { round: r.round, ids } : null;
}

export type Gender = "w" | "m" | "n";
export type Want = Gender | "any";
export type Person = {
  id: string;
  kind: "date" | "friend";
  /** wants a friend match when there is no date */
  backup: boolean;
  /** 0: 18–24, 1: 25–34, 2: 35–44, 3: 45 or older */
  band: number;
  /** null: joined before we kept the year */
  born?: number | null;
  /** friends may leave these two empty: then anyone is fine */
  iam: Gender | null;
  want: Want | null;
  hope: number;
  country: string;
  /** the seven 2027 traits, from the 12 answers */
  t: number[];
  /** null: joined before we asked */
  bio?: Bio | null;
};
/** What they do, what they look for (the choices differ for a date and a friend, so kind says which), and what they can talk about for hours.
 *  Numbers only: the words are in quiz-2027/src/meet.js, in the same order. New choices go at the end. */
export type Bio = { job: number; goal: number; talk: number[]; kind: "date" | "friend"; /** false: look in my country first. true: anywhere */ far: boolean };
const JOBS = 16, GOALS = 3, TALKS = ["food", "coffee", "music", "movies", "K-dramas", "anime", "games", "sports", "fitness", "travel", "the beach", "books", "art", "photography", "business", "tech", "family", "pets"];
export function cleanBio(raw: unknown, kind: "date" | "friend"): Bio | null {
  const b = (raw ?? {}) as Record<string, unknown>, pick = (v: unknown, n: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;
  if (!pick(b.job, JOBS) || !pick(b.goal, GOALS) || !Array.isArray(b.talk) || b.talk.length > 5 || typeof b.far !== "boolean") return null;
  const talk = [...new Set(b.talk)].filter((v): v is number => pick(v, TALKS.length));
  return talk.length && talk.length === b.talk.length ? { job: b.job, goal: b.goal, talk, kind, far: b.far } : null;
}
const shared = (a?: Bio | null, b?: Bio | null) => (a && b ? a.talk.filter((x) => b.talk.includes(x)) : []);
export type Meet = { kind: "date" | "friend"; people: string[] };

/** The oldest birth year that is surely 18 is counted, not the youngest: some people born in 2008 are still 17. */
export const LAST_YEAR = 2007;
export function bandOf(year: unknown): number | null {
  if (!Number.isInteger(year) || (year as number) > LAST_YEAR || (year as number) < 1920) return null;
  const age = 2026 - (year as number);
  return age < 25 ? 0 : age < 35 ? 1 : age < 45 ? 2 : 3;
}

/** Nobody is matched with somebody more than this many years older or younger. */
export const YEARS = 10;
const gap = (a: Person, b: Person) => (a.born && b.born ? Math.abs(a.born - b.born) : Math.abs(a.band - b.band) * 6);
const close = (a: Person, b: Person) => (a.born && b.born ? gap(a, b) <= YEARS : Math.abs(a.band - b.band) <= 1);
const wants = (a: Person, b: Person) => a.want === "any" || (a.want !== null && a.want === b.iam);
/** The rules that never bend: both must want to meet the other, and be close in age. */
export const canDate = (a: Person, b: Person) => wants(a, b) && wants(b, a) && close(a, b);
/** Somebody who came for a friend may say who. Somebody who came for a date and takes a friend instead did not. */
const okFriend = (a: Person, b: Person) => a.kind === "date" || a.want === null || wants(a, b);
export const canBefriend = (a: Person, b: Person) => close(a, b) && okFriend(a, b) && okFriend(b, a);

// what each hope looks for in the other person: calm, makes me laugh, brave, kind, big plans
const HOPE: ((t: number[]) => number)[] = [(t) => t[4], (t) => t[2], (t) => t[0], (t) => t[3], (t) => (t[1] + t[5]) / 2];
const clamp = (v: number) => Math.max(-2, Math.min(2, v || 0));
/** A little: the same thing in mind (for a date, something serious and good company pull apart), and things to talk about. */
const little = (a?: Bio | null, b?: Bio | null) => (!a || !b ? 0 : Math.min(3, shared(a, b).length) * 2 + (a.kind !== b.kind ? 0 : a.goal === b.goal ? 5 : a.kind === "date" && Math.abs(a.goal - b.goal) === 2 ? -5 : 0));
/** Higher is better. Country first, then age, what each hoped for, what they told us about themselves, and the 12 answers: same values, balancing energy. */
export function fit(a: Person, b: Person): number {
  const s = a.t, t = b.t;
  const hopes = clamp(HOPE[a.hope]?.(t) ?? 0) + clamp(HOPE[b.hope]?.(s) ?? 0);
  const apart = (s[0] - t[0]) ** 2 + (s[3] - t[3]) ** 2 + 0.5 * (s[1] - t[1]) ** 2 + 0.8 * ((s[2] + t[2]) * 0.6) ** 2;
  // near is a wish, never a wall: nobody is left alone because of a border. When both said anywhere, only the fit decides
  return (a.country !== b.country || (a.bio?.far && b.bio?.far) ? 0 : 100) - gap(a, b) * 2 + hopes * 2.5 + little(a.bio, b.bio) - Math.min(20, apart);
}

const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Pairs people one to one. Whoever has the fewest possible matches chooses first, so fewer people are left over. */
function pairUp(pool: Person[], ok: (a: Person, b: Person) => boolean): { pairs: [Person, Person][]; left: Person[] } {
  // dead: matched people whose partner has nobody else to go to. Without it a lopsided crowd takes minutes
  const n = pool.length, options = new Array<number>(n).fill(0), mate = new Array<number>(n).fill(-1), dead = new Uint8Array(n);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (ok(pool[i], pool[j])) { options[i]++; options[j]++; }
  const order = pool.map((_, i) => i).sort((a, b) => options[a] - options[b] || (pool[a].id < pool[b].id ? -1 : 1));
  const best = (i: number, free: (j: number) => boolean) => {
    let top = -1, score = -Infinity;
    for (let j = 0; j < n; j++) {
      if (j === i || !free(j) || !ok(pool[i], pool[j])) continue;
      const v = fit(pool[i], pool[j]);
      if (v > score) { score = v; top = j; }
    }
    return top;
  };
  const join = (a: number, b: number) => { mate[a] = b; mate[b] = a; };
  for (const i of order) if (mate[i] < 0) { const j = best(i, (k) => mate[k] < 0); if (j >= 0) join(i, j); }
  // somebody left over: take a person whose match can be matched with another free person instead
  for (const i of order) {
    if (mate[i] >= 0) continue;
    for (const j of order) {
      if (mate[j] < 0 || !ok(pool[i], pool[j])) continue;
      const old = mate[j];
      if (dead[old]) continue;
      const other = best(old, (k) => mate[k] < 0 && k !== i);
      if (other >= 0) { join(i, j); join(old, other); break; }
      if (!ok(pool[old], pool[i])) dead[old] = 1;
    }
  }
  // two pairs trade partners when that is better for the four of them together. A very large crowd stops after a while
  const end = Date.now() + 15_000, two = mate.flatMap((m, i) => (i < m ? [[i, m] as [number, number]] : [])), v = (a: number, b: number) => fit(pool[a], pool[b]);
  for (let turn = 0, again = true; again && turn < 6; turn++) {
    again = false;
    for (let x = 0; x < two.length && Date.now() < end; x++) for (let y = x + 1; y < two.length; y++) {
      const [a, b] = two[x], [c, d] = two[y], now = v(a, b) + v(c, d);
      for (const [p, q, s, t] of [[a, c, b, d], [a, d, b, c]]) if (ok(pool[p], pool[q]) && ok(pool[s], pool[t]) && v(p, q) + v(s, t) > now + 1e-6) { join(p, q); join(s, t); two[x] = [p, q]; two[y] = [s, t]; again = true; break; }
    }
  }
  const pairs: [Person, Person][] = [], left: Person[] = [];
  mate.forEach((m, i) => { if (m < 0) left.push(pool[i]); else if (i < m) pairs.push([pool[i], pool[m]]); });
  return { pairs, left };
}

/** Everyone in one round. met: pairs of ids that already met, who never meet twice. */
export function makeMeets(people: Person[], met: [string, string][] = []): { meets: Meet[]; left: string[] } {
  const before = new Set(met.map(([a, b]) => key(a, b)));
  const fresh = (a: Person, b: Person) => !before.has(key(a.id, b.id));
  const dates = pairUp(people.filter((p) => p.kind === "date"), (a, b) => fresh(a, b) && canDate(a, b));
  const friends = pairUp([...people.filter((p) => p.kind === "friend"), ...dates.left.filter((p) => p.backup)], (a, b) => fresh(a, b) && canBefriend(a, b));
  const meets: Meet[] = [
    ...dates.pairs.map((p) => ({ kind: "date" as const, people: p.map((x) => x.id) })),
    ...friends.pairs.map((p) => ({ kind: "friend" as const, people: p.map((x) => x.id) })),
  ];
  const left = dates.left.filter((p) => !p.backup).map((p) => p.id);
  // one friend left over joins the pair that fits best, so nobody is alone
  const byId = new Map(people.map((p) => [p.id, p]));
  for (const p of friends.left) {
    const spot = meets
      .filter((m) => m.kind === "friend" && m.people.length === 2 && m.people.every((id) => fresh(p, byId.get(id)!) && canBefriend(p, byId.get(id)!)))
      .map((m) => ({ m, v: m.people.reduce((x, id) => x + fit(p, byId.get(id)!), 0) }))
      .sort((a, b) => b.v - a.v)[0];
    if (spot) spot.m.people.push(p.id); else left.push(p.id);
  }
  return { meets, left };
}

// The seven traits, in words that finish "You are both …" (low, high), and what each hope looks for, as they said it.
const BOTH = [["happier with what you already know", "curious"], ["fine without a plan", "good at finishing things"], ["quiet at first", "at your best around people"], ["honest, even when it is not easy", "gentle with people"], ["people who feel things deeply", "calm when others are not"], ["taking 2027 slowly", "working hard on something"], ["protecting your own time", "happiest with your own people"]];
const HOPED = ["someone calm", "someone who makes them laugh", "someone brave", "someone kind", "someone with big plans"], MINE = ["someone calm", "someone who makes you laugh", "someone brave", "someone kind", "someone with big plans"];
/** Why these two, in at most two true sentences. Nothing is said when the answers do not show it. */
export function whyTwo(me: { t: number[]; hope: number; bio?: Bio | null }, them: { t: number[]; hope: number; bio?: Bio | null }): string[] {
  const out: string[] = [], both = shared(me.bio, them.bio).slice(0, 2).map((x) => TALKS[x]), shows = (h: number, t: number[]) => (HOPE[h]?.(t) ?? 0) >= 0.5;
  if (both.length) out.push(`You can both talk for hours about ${both.join(" and ")}.`);
  if (shows(them.hope, me.t)) out.push(`They want ${HOPED[them.hope]}, and that sounds like you.`);
  if (shows(me.hope, them.t)) out.push(`You want ${MINE[me.hope]}, and that sounds like them.`);
  const same = me.t.map((v, i) => ({ i, v: v * them.t[i] > 0 ? Math.min(Math.abs(v), Math.abs(them.t[i])) : 0, up: v > 0 })).sort((a, b) => b.v - a.v)[0];
  if (out.length < 2 && same && same.v >= 0.5) out.push(`You are both ${BOTH[same.i][same.up ? 1 : 0]}.`);
  return out.slice(0, 2);
}

/** "@Ana.Reyes " or a pasted profile link → "ana.reyes". null when it cannot be a handle. */
export function cleanHandle(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const h = raw.trim().replace(/^(https?:\/\/)?(www\.)?(instagram\.com|tiktok\.com)\//i, "").replace(/[/?].*$/, "").replace(/^@/, "").toLowerCase();
  return /^(?=.*[a-z0-9])[a-z0-9._]{2,30}$/.test(h) && !h.endsWith(".") ? h : null;
}
