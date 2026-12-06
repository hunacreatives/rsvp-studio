import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSignedIn } from "../seating/cloud";
import { errorText, getGroup, isDraw, niceDate, reveal, status as loadStatus, type ChainLink, type Group, type Member } from "./api";
import { useAsk } from "./Ask";
const AuthModal = lazy(() => import("@/pages/home/components/AuthModal"));
import { previewing } from "./demo";
import { NightBand } from "./BunotScene";
import "./bunot.css";

// /tools/monito-monita/:id/party — on the TV at the party, run by the organizer.
//   Monito monita: the reveal walks the circle. "Up next: Ana. Describe your monito." → Reveal →
//     the name, big → that person goes next. Starting it is the moment the pairs become visible.
//   Bring a gift, draw a number: one person at a time draws a gift number.
//   White elephant: the turn order, then open-or-steal with each gift's steal count (locked at the
//     limit; no stealing straight back). The last word goes to player one.
// Progress is kept in this browser, so a refresh mid-party carries on.

const keep = <T,>(key: string, init: T): [T, (v: T) => void] => {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : init;
    } catch {
      return init;
    }
  });
  const set = (next: T) => {
    setV(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* this screen only */
    }
  };
  return [v, set];
};

const shuffle = <T,>(a: T[]) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

export default function PartyScreen() {
  const { id = "" } = useParams();
  const signed = useSignedIn();
  const { userId, ready } = previewing() ? { userId: "preview", ready: true } : signed;
  const [group, setGroup] = useState<Group | null | undefined>(undefined);
  const [people, setPeople] = useState<Member[]>([]);
  const [authOpen, setAuthOpen] = useState(false);
  useEffect(() => {
    if (!ready) return;
    if (!userId) return setGroup(null);
    void Promise.all([getGroup(id), loadStatus(id)])
      .then(([g, s]) => {
        setGroup(g);
        setPeople(s.people.filter((p) => !p.left));
      })
      .catch(() => setGroup(null));
  }, [id, ready, userId]);
  useEffect(() => {
    document.title = "Party screen · Bunot";
  }, []);

  if (group === undefined) return <div className="bn-party" />;
  if (!group)
    return (
      <div className="bn-party">
        <div />
        <div className="bn-party-stage">
          <p className="bn-party-mid">{ready && !userId ? "Sign in with the organizer’s account to open the party screen." : "We couldn’t open this exchange. It belongs to another account, or it was deleted."}</p>
          {ready && !userId ? (
            <button type="button" className="bn-btn primary" style={{ marginTop: 18 }} onClick={() => setAuthOpen(true)}>
              Sign in
            </button>
          ) : null}
        </div>
        <div />
        {authOpen ? (
          <Suspense fallback={null}>
            <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} initialMode="signin" next={`/tools/monito-monita/${id}/party`} />
          </Suspense>
        ) : null}
      </div>
    );
  return isDraw(group.kind) ? <Reveal group={group} /> : group.kind === "numbers" ? <Numbers group={group} people={people} /> : <Steal group={group} people={people} />;
}

function Frame({ group, children, foot }: { group: Group; children: React.ReactNode; foot: React.ReactNode }) {
  return (
    <div className="bn-party">
      <NightBand className="bn-party-bg" flakes={46} />
      <div className="bn-party-top">
        <Link to={`/tools/monito-monita/${group.id}`}>← {group.name}</Link>
        <span>Bunot</span>
      </div>
      <div className="bn-party-stage">
        <div>
          {children}
          {foot ? <div className="bn-party-foot">{foot}</div> : null}
        </div>
      </div>
    </div>
  );
}

// ── monito monita ─────────────────────────────────────────────────────────

function Reveal({ group }: { group: Group }) {
  const [chains, setChains] = keep<ChainLink[][] | null>(`bunot:party:${group.id}:chains`, null);
  const [pos, setPos] = keep<{ c: number; i: number; shown: boolean }>(`bunot:party:${group.id}:pos`, { c: 0, i: 0, shown: false });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { ask, sheet } = useAsk();
  // who drew who opens on the party date (Philippine time), for the organizer too (bunot_reveal)
  const today = new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);
  const early = !previewing() && (!group.party_date || today < group.party_date);
  if (!group.drawn_at)
    return (
      <Frame group={group} foot={null}>
        <p className="bn-party-mid">Names haven’t been drawn yet. Draw them from your dashboard first.</p>
      </Frame>
    );
  if (!chains)
    return (
      <Frame
        group={group}
        foot={
          <button
            className="bn-btn primary"
            disabled={busy || early}
            onClick={async () => {
              if (!(await ask({ title: "Start the reveal?", body: "This screen shows who drew who, one at a time.", ok: "Start" }))) return;
              setBusy(true);
              try {
                setChains(await reveal(group.id));
                setPos({ c: 0, i: 0, shown: false });
              } catch (e) {
                setError(errorText(e));
              }
              setBusy(false);
            }}
          >
            Start the reveal
          </button>
        }
      >
        <p className="bn-party-k">Monito monita</p>
        <p className="bn-party-big">Reveal time</p>
        <p className="bn-party-mid">
          {early
            ? group.party_date
              ? `Who drew who stays hidden until the party. The reveal opens on ${niceDate(group.party_date, true)}.`
              : "Who drew who stays hidden until the party. Add the party date on your dashboard to open the reveal that day."
            : "One by one: describe your monito, the room guesses, then they come up and go next."}
        </p>
        {error ? <p className="bn-party-mid">{error}</p> : null}
        {sheet}
      </Frame>
    );
  const chain = chains[pos.c];
  const link = chain?.[pos.i];
  const total = chains.reduce((n, ch) => n + ch.length, 0);
  const done = chains.slice(0, pos.c).reduce((n, ch) => n + ch.length, 0) + pos.i + (pos.shown ? 1 : 0);
  if (!link)
    return (
      <Frame group={group} foot={<button className="bn-btn" onClick={() => setPos({ c: 0, i: 0, shown: false })}>Start over</button>}>
        <p className="bn-party-k">That’s everyone</p>
        <p className="bn-party-big">Merry Christmas</p>
      </Frame>
    );
  const next = () => {
    if (pos.i + 1 < chain.length) setPos({ c: pos.c, i: pos.i + 1, shown: false });
    else setPos({ c: pos.c + 1, i: 0, shown: false });
  };
  const back = () => {
    if (pos.shown) return setPos({ ...pos, shown: false });
    if (pos.i > 0) return setPos({ c: pos.c, i: pos.i - 1, shown: true });
    if (pos.c > 0) setPos({ c: pos.c - 1, i: chains[pos.c - 1].length - 1, shown: true });
  };
  const newLoop = pos.i === 0 && pos.c > 0;
  return (
    <Frame
      group={group}
      foot={
        <>
          <button className="bn-btn" onClick={back} disabled={pos.c === 0 && pos.i === 0 && !pos.shown}>
            Back
          </button>
          {pos.shown ? (
            <button className="bn-btn primary" onClick={next}>
              {pos.i + 1 < chain.length ? `${link.receiver.split(" ")[0]}’s turn` : pos.c + 1 < chains.length ? "Next circle" : "Finish"}
            </button>
          ) : (
            <button className="bn-btn primary" onClick={() => setPos({ ...pos, shown: true })}>
              Reveal
            </button>
          )}
        </>
      }
    >
      <p className="bn-party-k">
        {done} of {total}
        {newLoop && !pos.shown ? " · a new circle starts" : ""}
      </p>
      {pos.shown ? (
        <>
          <p className="bn-party-mid">{link.giver} drew</p>
          <p className="bn-party-big">{link.receiver}</p>
          <p className="bn-party-mid">{pos.i + 1 < chain.length ? "Come up for your gift. You’re next." : pos.c + 1 < chains.length ? "Come up for your gift. Next, a new circle starts." : "Come up for your gift. That’s the last one."}</p>
        </>
      ) : (
        <>
          <p className="bn-party-mid">Up next</p>
          <p className="bn-party-big">{link.giver}</p>
          <p className="bn-party-mid">Describe your monito or monita. Everyone else, guess.</p>
        </>
      )}
    </Frame>
  );
}

// ── bring a gift, draw a number ──────────────────────────────────────────

function Numbers({ group, people }: { group: Group; people: Member[] }) {
  const [order, setOrder] = keep<string[] | null>(`bunot:party:${group.id}:order`, null);
  const [results, setResults] = keep<{ name: string; n: number }[]>(`bunot:party:${group.id}:nums`, []);
  const { ask, sheet } = useAsk();
  const [rolling, setRolling] = useState<number | null>(null);
  const names = people.map((p) => p.name);
  const count = order?.length ?? names.length;
  const left = useMemo(() => {
    const used = new Set(results.map((r) => r.n));
    return Array.from({ length: count }, (_, i) => i + 1).filter((n) => !used.has(n));
  }, [results, count]);
  if (!order)
    return (
      <Frame group={group} foot={<button className="bn-btn primary" disabled={names.length < 2} onClick={() => setOrder(shuffle(names))}>Start</button>}>
        <p className="bn-party-k">Exchange gift</p>
        <p className="bn-party-big">Number the gifts</p>
        <p className="bn-party-mid">Put a number from 1 to {names.length} on each wrapped gift. Then everyone draws, in a random order.</p>
      </Frame>
    );
  const who = order[results.length];
  const last = results[results.length - 1];
  return (
    <Frame
      group={group}
      foot={
        who ? (
          <button
            className="bn-btn primary"
            disabled={rolling !== null}
            onClick={() => {
              const pick = left[Math.floor(Math.random() * left.length)];
              let k = 0;
              const t = window.setInterval(() => {
                setRolling(left[Math.floor(Math.random() * left.length)]);
                if (++k > 14) {
                  window.clearInterval(t);
                  setRolling(null);
                  setResults([...results, { name: who, n: pick }]);
                }
              }, 70);
            }}
          >
            {`Draw for ${who.split(" ")[0]}`}
          </button>
        ) : (
          <>
            <button className="bn-btn" onClick={async () => (await ask({ title: "Start over?", body: "Everyone’s numbers are cleared.", ok: "Start over", danger: true })) && (setOrder(null), setResults([]))}>
              Start over
            </button>
            {sheet}
          </>
        )
      }
    >
      {rolling !== null ? (
        <>
          <p className="bn-party-mid">{who}</p>
          <p className="bn-party-big bn-num-roll">#{rolling}</p>
        </>
      ) : last && (!who || results.length) ? (
        <>
          <p className="bn-party-mid">{last.name} gets gift</p>
          <p className="bn-party-big">#{last.n}</p>
          <p className="bn-party-mid">{who ? `Next: ${who}` : "Everyone has a gift. Merry Christmas."}</p>
        </>
      ) : (
        <>
          <p className="bn-party-mid">First up</p>
          <p className="bn-party-big">{who}</p>
        </>
      )}
      {results.length ? (
        <div className="bn-party-list">
          {results.map((r) => (
            <div key={r.name}>
              {r.name}
              <b>#{r.n}</b>
            </div>
          ))}
        </div>
      ) : null}
    </Frame>
  );
}

// ── white elephant ───────────────────────────────────────────────────────

interface Gift {
  n: number;
  holder: string;
  steals: number;
  lastFrom?: string; // who it was just stolen from (they can't steal it straight back)
}
interface StealState {
  order: string[];
  turn: number; // index into order
  current: string; // who is choosing now (a robbed player chooses before the turn moves on)
  gifts: Gift[];
  finalDone: boolean;
}

function Steal({ group, people }: { group: Group; people: Member[] }) {
  const [s, setS] = keep<StealState | null>(`bunot:party:${group.id}:steal`, null);
  const { ask, sheet } = useAsk();
  const max = group.steals_max;
  const names = people.map((p) => p.name);
  if (!s)
    return (
      <Frame
        group={group}
        foot={
          <button
            className="bn-btn primary"
            disabled={names.length < 2}
            onClick={() => {
              const order = shuffle(names);
              setS({ order, turn: 0, current: order[0], gifts: [], finalDone: false });
            }}
          >
            Draw the turn order
          </button>
        }
      >
        <p className="bn-party-k">White elephant</p>
        <p className="bn-party-big">Open or steal</p>
        <p className="bn-party-mid">On your turn, open a new gift or steal one already opened. A gift stolen {max} {max === 1 ? "time" : "times"} is safe. No stealing straight back.</p>
      </Frame>
    );
  const holding = s.gifts.find((g) => g.holder === s.current);
  const finalRound = s.turn >= s.order.length;
  const over = finalRound && s.finalDone;
  const canSteal = s.gifts.filter((g) => g.holder !== s.current && g.steals < max && g.lastFrom !== s.current);
  const advance = (gifts: Gift[]) => {
    const turn = s.turn + 1;
    if (turn >= s.order.length) setS({ ...s, gifts, turn, current: s.order[0], finalDone: false });
    else setS({ ...s, gifts, turn, current: s.order[turn] });
  };
  const open = () => advance([...s.gifts, { n: s.gifts.length + 1, holder: s.current, steals: 0 }]);
  const steal = (g: Gift) => {
    const robbed = g.holder;
    const mine = s.gifts.find((x) => x.holder === s.current); // only in the final round
    const gifts = s.gifts.map((x) => (x.n === g.n ? { ...x, holder: s.current, steals: x.steals + 1, lastFrom: robbed } : mine && x.n === mine.n ? { ...x, holder: robbed } : { ...x, lastFrom: undefined }));
    if (finalRound) return setS({ ...s, gifts, finalDone: true });
    // the robbed player chooses next (open a new one or steal another), then the turn moves on
    setS({ ...s, gifts, current: robbed });
  };
  return (
    <Frame
      group={group}
      foot={
        over ? (
          <>
            <button className="bn-btn" onClick={async () => (await ask({ title: "Start over?", body: "Who has which gift is cleared.", ok: "Start over", danger: true })) && setS(null)}>
              Start over
            </button>
            {sheet}
          </>
        ) : finalRound ? (
          <button className="bn-btn primary" onClick={() => setS({ ...s, finalDone: true })}>
            {s.order[0].split(" ")[0]} keeps their gift
          </button>
        ) : (
          <button className="bn-btn primary" onClick={open} disabled={!!holding}>
            {s.current.split(" ")[0]} opens a new gift
          </button>
        )
      }
    >
      {over ? (
        <>
          <p className="bn-party-k">Done</p>
          <p className="bn-party-big">Merry Christmas</p>
        </>
      ) : (
        <>
          <p className="bn-party-k">{finalRound ? "Last word: swap with anyone" : s.current !== s.order[s.turn] ? "Stolen from. Your pick again" : `Turn ${s.turn + 1} of ${s.order.length}`}</p>
          <p className="bn-party-big">{s.current}</p>
          <p className="bn-party-mid">{canSteal.length ? "Open a new gift, or tap a gift below to steal it." : "Open a new gift."}</p>
        </>
      )}
      <div className="bn-party-list">
        {s.gifts.map((g) => {
          const ok = !over && canSteal.includes(g);
          return (
            <div key={g.n} className={g.steals >= max ? "locked" : undefined} role={ok ? "button" : undefined} onClick={ok ? () => steal(g) : undefined} style={{ cursor: ok ? "pointer" : "default" }}>
              <span>
                Gift {g.n} · {g.holder}
              </span>
              <b>{g.steals >= max ? "safe" : `${g.steals}/${max}`}</b>
            </div>
          );
        })}
      </div>
    </Frame>
  );
}
