import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Check, Copy, Gift, Share2 } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { useSignedIn } from "../seating/cloud";
import { claimTree, givenOn, giftsText, loadTree, myName, niceError, possessive, setLook, shortUrl, takeBack, treeUrl, untilText, type Given, type Tree } from "./api";
import { NIGHT, PAROLS, PAROL_LABEL, TREE_COLORS, TREE_LABEL, type Look, type SceneGift } from "./looks";
import type { PamaskoScene } from "./scene";
import { MakeYours } from "./GiveSheet";
import { EnterKey, KeyCard } from "./KeyCard";
import { copyText } from "./share";
import "./pamasko.css";

const TreeCanvas = lazy(() => import("./scene/TreeCanvas"));
const GiveSheet = lazy(() => import("./GiveSheet"));
const ShareSheet = lazy(() => import("./ShareSheet"));
const OpenFlow = lazy(() => import("./OpenFlow"));

// /pamasko/<code>: someone's tree. Everyone sees the tree, the gifts under it and the countdown.
// Visitors leave a gift (then: make your own). The owner shares it to their story, keeps it safe,
// and at midnight on New Year's opens the gifts.

const TREE_SWATCH: Record<Look["tree"], string> = { pine: "#1f4d3a", frost: "#dfe8e3", champagne: "#d9c39a", midnight: "#16324a" };
const PAROL_SWATCH: Record<Look["parol"], string> = { gold: "#e8c27a", ruby: "#c0392b", capiz: "#f3efe6" };

export default function TreePage() {
  const { code = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const { userId, ready } = useSignedIn();
  const [tree, setTree] = useState<Tree | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"give" | "share" | "open" | null>(null);
  const [given, setGiven] = useState<Given[]>(() => givenOn(code));
  const [now, setNow] = useState(Date.now());
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const scene = useRef<PamaskoScene | null>(null);
  const isNew = params.get("new") === "1";

  const load = useCallback(async () => {
    try {
      const t = await loadTree(code);
      setTree(t);
      setError(null);
      return t;
    } catch (e) {
      setError(niceError(e));
      return null;
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load, userId]);

  // the page is night all the way down (no white when a phone over-scrolls)
  useEffect(() => {
    const prev = document.body.style.background;
    document.body.style.background = NIGHT.bottom;
    return () => {
      document.body.style.background = prev;
    };
  }, []);

  useEffect(() => {
    if (tree) document.title = `${possessive(tree.name)} Pamasko tree — leave a gift`;
  }, [tree]);

  // the countdown, and the owner watching gifts arrive
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!tree?.owner || tree.open) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && !sheet) void load();
    }, 20_000);
    return () => clearInterval(t);
  }, [tree?.owner, tree?.open, sheet, load]);

  // signed in with this browser's key and not saved yet: save it to the account
  useEffect(() => {
    if (!ready || !userId || !tree?.owner || tree.saved) return;
    void claimTree(code)
      .then((ok) => {
        if (ok) {
          setToast("Saved to your account ✓");
          trackEvent("pamasko_saved", {});
          void load();
        }
      })
      .catch(() => undefined);
  }, [ready, userId, tree?.owner, tree?.saved, code, load]);

  // just made: straight to "share to your story" once the tree has drawn
  useEffect(() => {
    if (!isNew || !tree?.owner) return;
    const t = setTimeout(() => setSheet("share"), 1400);
    params.delete("new");
    setParams(params, { replace: true });
    return () => clearTimeout(t);
    // once, when the new tree has loaded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, tree?.owner]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  if (tree === undefined && !error) return <div className="pk" />;
  if (!tree)
    return (
      <div className="pk">
        <div className="pk-wrap">
          <Header />
          <h1 className="pk-title" style={{ marginTop: 40 }}>
            {error ?? "We can't find this tree."}
          </h1>
          <p className="pk-sub">Check the link, or make your own.</p>
          <div className="pk-actions">
            <Link className="pk-btn pk-btn-gold" to="/pamasko">
              Make my tree
            </Link>
          </div>
        </div>
      </div>
    );

  const left = tree.opensAt - (now + tree.skew);
  const open = tree.open || left <= 0;
  const recent = given.filter((g) => Date.now() - g.at < 24 * 3600_000);
  const storyTree = { code: tree.code, name: tree.name, count: tree.count, opensAt: tree.opensAt, skew: tree.skew };
  const getStill = () => {
    try {
      return scene.current?.renderStill(1080, 1080 * (800 / 1080) * 1.35, "story") ?? null;
    } catch {
      return null;
    }
  };

  const onGiven = (g: SceneGift, count: number) => {
    scene.current?.dropGift(g);
    setTree((t) => (t ? { ...t, count, gifts: [...t.gifts, g] } : t));
    setGiven(givenOn(code));
  };

  const copy = async () => {
    const ok = await copyText(treeUrl(tree.code));
    setCopied(ok);
    trackEvent("pamasko_copy_link", { where: "page" });
    if (ok) setTimeout(() => setCopied(false), 2500);
  };

  const changeLook = (look: Look) => {
    setTree({ ...tree, look });
    void setLook(tree.code, look).catch(() => setToast("Couldn't save that. Try again."));
  };

  return (
    <div className="pk">
      <div className="pk-wrap">
        <Header />
        <div className="pk-stage">
          <Suspense fallback={null}>
            <TreeCanvas className="pk-canvas" look={tree.look} gifts={tree.gifts} onReady={(s) => (scene.current = s)} />
          </Suspense>
        </div>

        <h1 className="pk-title">{possessive(tree.name)} tree</h1>
        <p className="pk-sub">{open ? "Opened on New Year's" : `Opens at midnight on New Year's`}</p>
        <hr className="pk-rule" />
        <p className="pk-stat">{tree.count === 0 ? "No gifts yet" : `${giftsText(tree.count)} under the tree`}</p>
        {!open ? (
          <p className="pk-count">
            <b>{untilText(left)}</b> left to leave a gift before it's opened.
          </p>
        ) : (
          <p className="pk-count">{tree.owner ? (tree.opened ? `You've opened ${tree.opened} of ${tree.count}.` : "Happy New Year! Your gifts are ready.") : `${tree.name} has opened the gifts. Happy New Year!`}</p>
        )}

        {/* the owner */}
        {tree.owner && !open && (
          <>
            <div className="pk-actions">
              <button className="pk-btn pk-btn-gold pk-btn-wide" onClick={() => setSheet("share")}>
                <Share2 size={20} /> Share to my story
              </button>
            </div>
            <button className={`pk-copy${copied ? " is-done" : ""}`} onClick={() => void copy()} aria-label="Copy your tree's link">
              <span>{shortUrl(tree.code)}</span>
              <em>{copied ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy link</>}</em>
            </button>
            {!tree.saved && <KeyCard code={tree.code} />}
            <span className="pk-label" style={{ marginTop: 26 }}>
              Your tree
            </span>
            <div className="pk-chips">
              {TREE_COLORS.map((c) => (
                <button key={c} className="pk-chip" aria-pressed={tree.look.tree === c} onClick={() => changeLook({ ...tree.look, tree: c })}>
                  <i style={{ background: TREE_SWATCH[c] }} />
                  {TREE_LABEL[c]}
                </button>
              ))}
            </div>
            <span className="pk-label">Your parol</span>
            <div className="pk-chips">
              {PAROLS.map((p) => (
                <button key={p} className="pk-chip" aria-pressed={tree.look.parol === p} onClick={() => changeLook({ ...tree.look, parol: p })}>
                  <i style={{ background: PAROL_SWATCH[p] }} />
                  {PAROL_LABEL[p]}
                </button>
              ))}
            </div>
          </>
        )}
        {tree.owner && open && (
          <>
            <div className="pk-actions">
              <button className="pk-btn pk-btn-gold pk-btn-wide" onClick={() => setSheet("open")} disabled={tree.count === 0}>
                <Gift size={20} /> {tree.opened ? "Read your letters" : "Open your gifts"}
              </button>
            </div>
            {!tree.saved && <KeyCard code={tree.code} />}
          </>
        )}

        {/* everyone else */}
        {!tree.owner && !open && (
          <>
            <div className="pk-actions">
              <button
                className="pk-btn pk-btn-gold pk-btn-wide"
                onClick={() => {
                  trackEvent("pamasko_give_start", {});
                  setSheet("give");
                }}
              >
                <Gift size={20} /> {recent.length ? "Leave another gift" : "Leave a gift"}
              </button>
              <Link className="pk-link" to="/pamasko" onClick={() => trackEvent("pamasko_make_yours", { from: "tree" })}>
                Make yours
              </Link>
            </div>
            {recent.length > 0 && (
              <p className="pk-small" style={{ margin: "4px 0 0" }}>
                You left {recent.length === 1 ? "a gift" : `${recent.length} gifts`} here ✓{" "}
                <button
                  className="pk-link"
                  style={{ fontSize: "inherit", fontWeight: 500, padding: 0 }}
                  onClick={async () => {
                    const g = recent[recent.length - 1];
                    if (!window.confirm("Take your last gift back?")) return;
                    const ok = await takeBack(code, g).catch(() => false);
                    setGiven(givenOn(code));
                    setToast(ok ? "Taken back." : "Couldn't take it back.");
                    void load();
                  }}
                >
                  Take it back
                </button>
              </p>
            )}
            {recent.length > 0 && <MakeYours name={myName()} />}
          </>
        )}
        {!tree.owner && open && (
          <div className="pk-make">
            <h3>Pamasko is back next Christmas</h3>
            <p>Make your own tree then, and open your friends' gifts on New Year's.</p>
          </div>
        )}

        {!tree.owner && (
          <p style={{ margin: "26px 0 0" }}>
            <EnterKey
              code={tree.code}
              onDone={async () => {
                const t = await load();
                setToast(t?.owner ? "Welcome back! This is your tree." : "That key doesn't open this tree.");
              }}
            />
          </p>
        )}

        <Footer />
      </div>

      <Suspense fallback={null}>
        {sheet === "give" && <GiveSheet tree={tree} onClose={() => setSheet(null)} onGiven={onGiven} />}
        {sheet === "share" && <ShareSheet tree={storyTree} getStill={getStill} palette={NIGHT} onClose={() => setSheet(null)} />}
        {sheet === "open" && (
          <OpenFlow
            tree={tree}
            getStill={getStill}
            palette={NIGHT}
            onClose={() => {
              setSheet(null);
              void load();
            }}
          />
        )}
      </Suspense>
      {toast && <div className="pk-toast" role="status">{toast}</div>}
    </div>
  );
}

export function Header() {
  return (
    <header className="pk-head">
      <Link className="pk-mark" to="/pamasko">
        Pamasko
      </Link>
      <a className="pk-by" href="/" target="_blank" rel="noopener">
        by The RSVP Studio
      </a>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="pk-foot">
      Pamasko is made by <a href="/">The RSVP Studio</a>: invitation websites and RSVPs for weddings, debuts, birthdays and christenings in the Philippines.{" "}
      <a href="/build">Make your event website</a> · <a href="/privacy">Privacy</a>
    </footer>
  );
}
