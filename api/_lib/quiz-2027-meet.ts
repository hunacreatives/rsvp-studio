// The 2027 quiz, "Meet your match on January 1": the dates, and who meets whom.
// No database and no email in here, so it can be tested on its own (scripts/check-quiz-meet.ts).

const at = (s: string) => Date.parse(s);
/** Manila time in the comments. Sign-ups close, the matches are made, and everyone sees theirs at the same moment. */
export const ROUNDS = [
  { round: 1, close: at("2027-01-01T04:00:00Z"), open: at("2027-01-01T12:00:00Z"), until: at("2027-01-04T16:00:00Z"), day: "January 1", last: "January 4" }, // noon, 8 PM, end of Jan 4
  { round: 2, close: at("2027-01-05T04:00:00Z"), open: at("2027-01-05T12:00:00Z"), until: at("2027-01-08T16:00:00Z"), day: "January 5", last: "January 8" },
] as const;
/** The quiz opens at midnight on December 28, Manila time. People who asked to be told get their email at 8 AM. */
export const OPENS = at("2026-12-27T16:00:00Z"), TELL = at("2026-12-28T00:00:00Z");
export const WIPE = at("2027-01-31T04:00:00Z"); // noon on January 31: everything goes
/** The round a person who confirms now will be in. null: it is over. */
export const nextRound = (now: number) => ROUNDS.find((r) => now < r.close) ?? null;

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
  /** the seven 2027 traits, from the 13 answers */
  t: number[];
};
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
/** Higher is better. Country first, then age, what each hoped for, and the 13 answers: same values, balancing energy. */
export function fit(a: Person, b: Person): number {
  const s = a.t, t = b.t;
  const hopes = clamp(HOPE[a.hope]?.(t) ?? 0) + clamp(HOPE[b.hope]?.(s) ?? 0);
  const apart = (s[0] - t[0]) ** 2 + (s[3] - t[3]) ** 2 + 0.5 * (s[1] - t[1]) ** 2 + 0.8 * ((s[2] + t[2]) * 0.6) ** 2;
  return (a.country === b.country ? 100 : 0) - gap(a, b) * 2 + hopes * 2.5 - Math.min(20, apart);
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
const BOTH = [["happier with what you know", "curious"], ["fine without a plan", "good at finishing things"], ["quiet at first", "at your best around people"], ["honest, even when it is not easy", "soft with people"], ["people who feel things deeply", "calm when others are not"], ["taking 2027 slowly", "working hard on something"], ["protecting your own time", "happiest with your own people"]];
const HOPED = ["someone calm", "someone who makes them laugh", "someone brave", "someone kind", "someone with big plans"], MINE = ["someone calm", "someone who makes you laugh", "someone brave", "someone kind", "someone with big plans"];
/** Why these two, in at most two true sentences. Nothing is said when the answers do not show it. */
export function whyTwo(me: { t: number[]; hope: number }, them: { t: number[]; hope: number }): string[] {
  const out: string[] = [], shows = (h: number, t: number[]) => (HOPE[h]?.(t) ?? 0) >= 0.5;
  if (shows(them.hope, me.t)) out.push(`They hope for ${HOPED[them.hope]}. Your answers say that is you.`);
  if (shows(me.hope, them.t)) out.push(`You hope for ${MINE[me.hope]}. Their answers say that is them.`);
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
