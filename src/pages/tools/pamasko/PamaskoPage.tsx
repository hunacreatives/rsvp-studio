import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { trackEvent } from "@/lib/analytics";
import { useSignedIn } from "../seating/cloud";
import { createTree, giftsText, myName, niceError, ownTrees, possessive, treeNamed, type MyTree } from "./api";
import { DEFAULT_LOOK, SKY, RIBBONS, SHAPES, WRAPS, type SceneGift } from "./looks";
import { PAMASKO_FAQ, PAMASKO_LEDE, PAMASKO_STEPS } from "../../../../api/_lib/pamasko-copy";
import { Footer, Header } from "./TreePage";
import { LITE, useFirstScreen, watchBackdrop } from "./share";
import "./pamasko.css";

const TreeCanvas = lazy(() => import("./scene/TreeCanvas"));

// /pamasko: what it is in one line, the tree itself, and one field: your name. Making a tree is
// one tap and needs no account. Then your trees (this browser's and your account's), how it works
// and questions. Someone who types the name of a tree they already have gets that tree back, not a
// new one ("Make a new one" if they really want another). Words: api/_lib/pamasko-copy.ts (the server puts the same text in the HTML).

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
  // null until loaded
  const [mine, setMine] = useState<MyTree[] | null>(null);
  const [another, setAnother] = useState(false);
  const making = useRef(false);
  // the tree takes the first screen down to "Make my tree"
  const page = useRef<HTMLDivElement>(null);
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
    void ownTrees(!!userId)
      .then((t) => live && setMine(t))
      .catch(() => live && setMine([]));
    return () => {
      live = false;
    };
  }, [ready, userId]);

  // a tree this person already made under the name in the field
  const already = !another && mine ? treeNamed(mine, name) : null;
  useFirstScreen(page, [closed, !!already, mine === null]);

  const make = async () => {
    if (!name.trim()) return setError("Type your name first.");
    if (making.current) return; // a second tap (or Enter) while the first is still on its way
    making.current = true;
    setBusy(true);
    setError(null);
    try {
      // the same name as a tree they already have: open that one (their list may still be loading)
      const same = another ? null : treeNamed(mine ?? (await ownTrees(!!userId).catch(() => [])), name);
      if (same) {
        trackEvent("pamasko_reopen", { from: "landing" });
        navigate(`/pamasko/${same.code}`);
        return;
      }
      const { code } = await createTree(name, DEFAULT_LOOK);
      trackEvent("pamasko_create", { from: "landing" });
      navigate(`/pamasko/${code}?new=1`);
    } catch (e) {
      setError(niceError(e));
      setBusy(false);
      making.current = false;
    }
  };

  return (
    <div ref={page} className={`pk pk-tall${LITE ? " pk-lite" : ""}`}>
      <div className="pk-backdrop">
        <Suspense fallback={null}>
          <TreeCanvas className="pk-canvas" interactive padBottom={60} look={DEFAULT_LOOK} gifts={gifts} />
        </Suspense>
      </div>
      <Header />
      <div className="pk-wrap">
        <div className="pk-spacer" />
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
            style={{ marginTop: 14 }}
          >
            <label className="pk-label pk-hide" htmlFor="pk-name">
              Your name
            </label>
            <input id="pk-name" className="pk-input" value={name} maxLength={40} placeholder="Your name" autoComplete="given-name" autoCapitalize="words" enterKeyHint="go" onChange={(e) => {
                setName(e.target.value);
                setAnother(false);
              }} />
            {!name.trim() ? (
              <p className="pk-small" style={{ margin: "6px 0 0", visibility: "hidden" }} aria-hidden>
                Your tree will say your name.
              </p>
            ) : (already ? (
                <p className="pk-small" style={{ margin: "8px 0 0" }}>
                  You already made “{possessive(already.name)} tree”.{" "}
                  <button type="button" className="pk-link" style={{ fontSize: "inherit", fontWeight: 500, padding: 0 }} onClick={() => setAnother(true)}>
                    Make a new one
                  </button>
                </p>
              ) : (
                <p className="pk-small" style={{ margin: "8px 0 0" }}>Your tree will say “{possessive(name.trim())} tree”.</p>
              ))}
            {error && <p className="pk-err" role="alert">{error}</p>}
            <div className="pk-actions" style={{ marginTop: 12 }}>
              <button className="pk-btn pk-btn-gold pk-btn-wide" type="submit" disabled={busy}>
                {busy ? (already ? "Opening your tree…" : "Making your tree…") : already ? "Open my tree" : "Make my tree"}
              </button>
            </div>
            <p className="pk-small" style={{ margin: 0 }}>Free. No account needed. Post it on your story in one tap.</p>
          </form>
        )}

        {!!mine?.length && (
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
