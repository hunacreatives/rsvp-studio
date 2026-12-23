import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { trackEvent } from "@/lib/analytics";
import { useSignedIn } from "../seating/cloud";
import { createTree, giftsText, loadTree, localTrees, myName, myTrees, niceError, possessive } from "./api";
import { DEFAULT_LOOK, SKY, RIBBONS, SHAPES, WRAPS, type SceneGift } from "./looks";
import { PAMASKO_FAQ, PAMASKO_LEDE, PAMASKO_STEPS } from "../../../../api/_lib/pamasko-copy";
import { Footer, Header } from "./TreePage";
import { LITE, watchBackdrop } from "./share";
import "./pamasko.css";

const TreeCanvas = lazy(() => import("./scene/TreeCanvas"));

// /pamasko: what it is in one line, the tree itself, and one field: your name. Making a tree is
// one tap and needs no account. Then your trees (this browser's and your account's), how it works
// and questions. Words: api/_lib/pamasko-copy.ts (the server puts the same text in the HTML).

const SEASON_ENDS = new Date(2026, 11, 25).getTime(); // midnight on Christmas where the visitor is

function demoGifts(): SceneGift[] {
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 14 }, (_, i) => ({
    seq: i + 1,
    wrap: WRAPS[Math.floor(r() * WRAPS.length)],
    shape: SHAPES[Math.floor(r() * SHAPES.length)],
    ribbon: RIBBONS[Math.floor(r() * RIBBONS.length)],
  }));
}

export default function PamaskoPage() {
  const navigate = useNavigate();
  const { userId, ready } = useSignedIn();
  const [name, setName] = useState(myName());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mine, setMine] = useState<{ code: string; name: string; count: number }[]>([]);
  const gifts = useMemo(demoGifts, []);
  const closed = Date.now() > SEASON_ENDS;

  // from the homepage button (?start=1): straight to the name field
  useEffect(() => {
    if (closed || !new URLSearchParams(window.location.search).has("start")) return;
    const field = document.getElementById("pk-name") as HTMLInputElement | null;
    if (!field) return;
    field.scrollIntoView({ block: "center", behavior: "smooth" });
    field.focus({ preventScroll: true });
    window.history.replaceState(null, "", window.location.pathname);
  }, [closed]);

  useEffect(() => {
    document.title = "Pamasko: Your Christmas tree, friends leave gifts, open on Christmas Day — The RSVP Studio";
    const prev = document.body.style.background;
    document.body.style.background = SKY.bottom;
    const stop = watchBackdrop();
    return () => {
      document.body.style.background = prev;
      stop();
    };
  }, []);

  // your trees: the ones made in this browser, and the ones saved to your account
  useEffect(() => {
    if (!ready) return;
    let live = true;
    (async () => {
      const list = new Map<string, { code: string; name: string; count: number }>();
      if (userId) for (const t of await myTrees().catch(() => [])) list.set(t.code, t);
      for (const code of localTrees().slice(0, 6)) {
        if (list.has(code)) continue;
        const t = await loadTree(code).catch(() => null);
        if (t?.owner) list.set(code, { code, name: t.name, count: t.count });
      }
      if (live) setMine([...list.values()]);
    })();
    return () => {
      live = false;
    };
  }, [ready, userId]);

  const make = async () => {
    if (!name.trim()) return setError("Type your name first.");
    setBusy(true);
    setError(null);
    try {
      const { code } = await createTree(name, DEFAULT_LOOK);
      trackEvent("pamasko_create", { from: "landing" });
      navigate(`/pamasko/${code}?new=1`);
    } catch (e) {
      setError(niceError(e));
      setBusy(false);
    }
  };

  return (
    <div className={`pk${LITE ? " pk-lite" : ""}`}>
      <div className="pk-backdrop">
        <Suspense fallback={null}>
          <TreeCanvas className="pk-canvas" look={DEFAULT_LOOK} gifts={gifts} />
        </Suspense>
      </div>
      <Header />
      <div className="pk-wrap">
        <div className="pk-spacer pk-spacer-short" />
        <section className="pk-panel">
        <h1 className="pk-hero-h1">Pamasko</h1>
        <p className="pk-lede">{PAMASKO_LEDE}</p>

        {closed ? (
          <div className="pk-make">
            <h3>This year's trees have opened</h3>
            <p>Merry Christmas! Pamasko is back next year.</p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void make();
            }}
            style={{ marginTop: 22 }}
          >
            <label className="pk-label" htmlFor="pk-name">
              Your name
            </label>
            <input id="pk-name" className="pk-input" value={name} maxLength={40} placeholder="e.g. Arvin" autoComplete="given-name" autoCapitalize="words" enterKeyHint="go" onChange={(e) => setName(e.target.value)} />
            {name.trim() && <p className="pk-small" style={{ margin: "8px 0 0" }}>Your tree will say “{possessive(name.trim())} tree”.</p>}
            {error && <p className="pk-err" role="alert">{error}</p>}
            <div className="pk-actions">
              <button className="pk-btn pk-btn-gold pk-btn-wide" type="submit" disabled={busy}>
                {busy ? "Making your tree…" : "Make my tree"}
              </button>
            </div>
            <p className="pk-small" style={{ margin: 0 }}>Free. No account needed. Post it on your story in one tap.</p>
          </form>
        )}

        {mine.length > 0 && (
          <div className="pk-mine">
            <span className="pk-label">Your trees</span>
            {mine.map((t) => (
              <Link key={t.code} to={`/pamasko/${t.code}`}>
                {possessive(t.name)} tree <span>{t.count ? giftsText(t.count) : "No gifts yet"}</span>
              </Link>
            ))}
          </div>
        )}

        <ol className="pk-how">
          {PAMASKO_STEPS.map(([h, p]) => (
            <li key={h}>
              <b>{h}</b>
              <span>{p}</span>
            </li>
          ))}
        </ol>

        <section className="pk-faq" aria-label="Questions">
          {PAMASKO_FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
        <Footer />
        </section>
      </div>
    </div>
  );
}
