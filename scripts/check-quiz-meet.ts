// npx tsx scripts/check-quiz-meet.ts : who meets whom on January 1 (api/_lib/quiz-2027-meet.ts)
import { bandOf, canDate, cleanHandle, makeMeets, nextRound, type Person } from "../api/_lib/quiz-2027-meet.js";
import { stateOf, type View } from "../api/_lib/quiz-2027-meet-state.js";
let bad = 0;
const is = (what: string, ok: boolean) => { if (!ok) { bad++; console.log("FAIL", what); } };
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), pick = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];
const crowd = (n: number, men = 0.5): Person[] => Array.from({ length: n }, (_, i): Person => {
  const kind = rnd() < 0.7 ? "date" as const : "friend" as const, iam = rnd() < 0.03 ? "n" as const : rnd() < men ? "m" as const : "w" as const;
  return { id: `p${String(i).padStart(5, "0")}`, kind, backup: rnd() < 0.8, ...(() => { const born = pick([2007, 2005, 2003, 2001, 1998, 1996, 1993, 1990, 1985, 1975]) - Math.floor(rnd() * 3); return { born, band: bandOf(born)! }; })(), iam, want: kind === "date" ? (rnd() < 0.85 ? (iam === "m" ? "w" : "m") : pick(["w", "m", "any", "n"] as const)) : rnd() < 0.7 ? "any" : pick(["w", "m", "n"] as const), hope: pick([0, 1, 2, 3, 4]), country: pick(["PH", "PH", "PH", "US", "GB", "AU"]), t: Array.from({ length: 7 }, () => rnd() * 4 - 2) };
});
const check = (name: string, P: Person[], met: [string, string][] = []) => {
  const t0 = Date.now(), { meets, left } = makeMeets(P, met), by = new Map(P.map((p) => [p.id, p])), seen = new Map<string, number>(), old = new Set(met.flatMap(([a, b]) => [a + b, b + a]));
  for (const m of meets) {
    const g = m.people.map((i) => by.get(i)!);
    g.forEach((p) => seen.set(p.id, (seen.get(p.id) ?? 0) + 1));
    if (m.kind === "date") { is(`${name}: a date is two people`, g.length === 2); is(`${name}: both want to meet each other, at most 10 years apart`, canDate(g[0], g[1]) && Math.abs(g[0].born! - g[1].born!) <= 10 && g.every((p) => p.kind === "date")); }
    else { is(`${name}: friends are 2 or 3`, g.length === 2 || g.length === 3); is(`${name}: nobody gets a friend without asking`, g.every((p) => p.kind === "friend" || p.backup)); is(`${name}: friends are at most 10 years apart, and each is who the other hopes to meet`, g.every((a) => g.every((b) => a === b || (Math.abs(a.born! - b.born!) <= 10 && (a.kind === "date" || a.want === "any" || a.want === b.iam))))); }
    g.forEach((a) => g.forEach((b) => is(`${name}: nobody meets twice`, a === b || !old.has(a.id + b.id))));
  }
  left.forEach((i) => seen.set(i, (seen.get(i) ?? 0) + 1));
  is(`${name}: everyone is counted once`, P.every((p) => seen.get(p.id) === 1) && seen.size === P.length);
  const dated = meets.filter((m) => m.kind === "date").length * 2, wanted = P.filter((p) => p.kind === "date").length;
  console.log(`${name}: ${P.length} people, ${dated} of ${wanted} got a date, ${P.length - left.length} of ${P.length} got someone, ${Date.now() - t0} ms`);
  return { meets, left };
};
check("empty", []); check("one", crowd(1)); check("two", crowd(2)); check("three", crowd(3)); check("30", crowd(30)); check("300", crowd(300)); check("300, 75% men", crowd(300, 0.75));
check("5000, 75% women", crowd(5000, 0.25));
const P = crowd(3000), r = check("3000", P);
check("second round", P.slice(0, 900), r.meets.flatMap((m) => m.people.flatMap((a, i) => m.people.slice(i + 1).map((b) => [a, b] as [string, string]))));
const f = (id: string): Person => ({ id, kind: "friend", backup: false, born: 2000, band: 0, iam: "w", want: "any", hope: 0, country: "PH", t: [0, 0, 0, 0, 0, 0, 0] });
is("three friends make one group", makeMeets([f("a"), f("b"), f("c")]).meets[0]?.people.length === 3);
is("a trio never seats two people who met", makeMeets([f("a"), f("b"), f("c")], [["a", "c"], ["b", "c"]]).left.join() === "c");
is("2007 is in, 2008 is out", bandOf(2007) === 0 && bandOf(2008) === null && bandOf("1990") === null && bandOf(1919) === null && bandOf(1996) === 1 && bandOf(1980) === 3);
is("handles", cleanHandle(" @Ana.Reyes ") === "ana.reyes" && cleanHandle("https://www.instagram.com/ana_r/?hl=en") === "ana_r" && cleanHandle("https://tiktok.com/@ana") === "ana" && cleanHandle("ana reyes") === null && cleanHandle("<b>") === null && cleanHandle("...") === null);
is("rounds", nextRound(Date.parse("2026-12-28T00:00:00Z"))?.round === 1 && nextRound(Date.parse("2027-01-01T04:00:00Z"))?.round === 2 && nextRound(Date.parse("2027-01-06T00:00:00Z")) === null);
// every moment of one person's page
const old20 = { ...f("a"), born: 2006 }, old50 = { ...f("b"), born: 1976, band: 3 };
is("10 years apart is fine, 11 is not", makeMeets([{ ...f("a"), born: 2000 }, { ...f("b"), born: 1990 }]).meets.length === 1 && makeMeets([{ ...f("a"), born: 2000 }, { ...f("b"), born: 1989 }]).left.length === 2);
is("a friend who hopes to meet women does not get a man", makeMeets([{ ...f("a"), want: "w" }, { ...f("b"), iam: "m" }]).left.length === 2);
is("20 and 50 are not made friends", makeMeets([old20, old50]).left.length === 2);
const at = (d: string) => Date.parse(d + ":00Z"), other = { ref: "x", n: "Brave One", band: 1, country: "PH", hope: 0, net: null, handle: null, letter: "hello", photo: true };
const v = (x: Partial<View> = {}): View => ({ me: "Calm One", kind: "date", reported: false, first: false, confirmed: at("2026-12-29T00:00"), group: null, ...x });
const g = (round: number, answer: "yes" | "no" | null, people: NonNullable<View["group"]>["people"] = [other]): View["group"] => ({ id: 5, round, kind: "date", answer, people });
const see = (what: string, x: View, when: string, want: string, next: string | null) => { const s = stateOf(x, at(when)); is(`${what}: ${s.state}/${s.next?.day ?? null}, expected ${want}/${next}`, s.state === want && (s.next?.day ?? null) === next); if (s.state === "match" || s.state === "yes") { is(`${what}: no handle, no photo`, !JSON.stringify(s).includes("ben") && !JSON.stringify(s).includes('"photo":true')); is(`${what}: the letter is there`, JSON.stringify(s).includes("hello")); } };
see("not confirmed yet", v({ confirmed: null }), "2026-12-30T00:00", "confirm", "January 1");
see("not confirmed at noon", v({ confirmed: null }), "2027-01-01T05:00", "confirm", "January 5");
see("never confirmed", v({ confirmed: null }), "2027-01-06T00:00", "none", null);
see("before", v(), "2026-12-30T00:00", "in", "January 1");
see("made, not open yet", v({ group: g(1, null) }), "2027-01-01T11:59", "in", "January 1");
see("open", v({ group: g(1, null) }), "2027-01-01T12:00", "match", "January 5");
see("said yes", v({ group: g(1, "yes") }), "2027-01-02T12:00", "yes", "January 5");
see("both", v({ group: g(1, "yes", [{ ...other, net: "instagram", handle: "ben" }]) }), "2027-01-20T12:00", "both", null);
see("said no", v({ group: g(1, "no") }), "2027-01-02T12:00", "no", null);
see("wanted a date, said no to a friend", v({ group: { ...g(1, "no")!, kind: "friend" } }), "2027-01-02T12:00", "none", "January 5");
see("and again on January 5", v({ group: { ...g(2, "no")!, kind: "friend" } }), "2027-01-05T13:00", "no", null);
is("too late says so", (stateOf(v({ group: g(1, null) }), at("2027-01-04T17:00")) as { missed?: boolean }).missed === true);
see("no answer in time", v({ group: g(1, null) }), "2027-01-04T17:00", "none", null);
see("yes, and nothing back", v({ group: g(1, "yes") }), "2027-01-04T17:00", "none", "January 5");
see("no match in round 1", v(), "2027-01-01T12:00", "none", "January 5");
see("their match left", v({ group: g(1, null, []) }), "2027-01-02T12:00", "none", "January 5");
see("came after the first round", v({ confirmed: at("2027-01-02T00:00") }), "2027-01-02T01:00", "in", "January 5");
see("confirmed while round 1 was being made", v({ confirmed: at("2027-01-01T06:00") }), "2027-01-01T07:00", "in", "January 5");
see("round 2 being made", v({ group: g(1, "yes") }), "2027-01-05T06:00", "in", "January 5");
see("round 2 open", v({ group: g(2, null) }), "2027-01-05T12:00", "match", null);
see("round 2 made, first group hidden until then", v({ group: g(2, null) }), "2027-01-05T06:00", "in", "January 5");
see("over", v(), "2027-01-10T00:00", "none", null);
see("reported", v({ reported: true, group: g(1, "yes") }), "2027-01-02T00:00", "closed", null);
console.log(bad ? `${bad} failed` : "all good"); process.exit(bad ? 1 : 0);
