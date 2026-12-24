import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Check, Copy, Film, Gift, Share2, Volume2, VolumeX } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { useSignedIn } from "../seating/cloud";
import { claimTree, givenOn, giftsText, loadTree, myName, niceError, possessive, setLook, shortUrl, takeBack, treeUrl, untilText, type Given, type Tree } from "./api";
import { SKY, PAROLS, PAROL_LABEL, TREE_COLORS, TREE_LABEL, type Look, type SceneGift } from "./looks";
import type { PamaskoScene } from "./scene";
import { MakeYours, TreeWaiting, useMyTree } from "./GiveSheet";
import { EnterKey, KeyCard, NotifyCard } from "./KeyCard";
import { copyText, LITE, useFirstScreen, watchBackdrop } from "./share";
import { musicPage, toggleMusic, useMusic } from "./music";
import { STORY_TREE_H, STORY_TREE_PAD, STORY_TREE_PAD_BOTTOM, STORY_TREE_W } from "./story";
import "./pamasko.css";

const TreeCanvas = lazy(() => import("./scene/TreeCanvas"));
const GiveSheet = lazy(() => import("./GiveSheet"));
const ShareSheet = lazy(() => import("./ShareSheet"));
const OpenFlow = lazy(() => import("./OpenFlow"));

// /pamasko/<code>: someone's tree. Everyone sees the tree, the gifts under it and the countdown.
// Visitors leave a gift (then: make your own). The owner shares it to their story, keeps it safe,
// and at midnight on Christmas opens the gifts.

const TREE_SWATCH: Record<Look["tree"], string> = { pine: "#1f4d3a", frost: "#dfe8e3", champagne: "#d9c39a", midnight: "#16324a" };
const PAROL_SWATCH: Record<Look["parol"], string> = { gold: "#e8c27a", ruby: "#c0392b", capiz: "#f3efe6" };

export default function TreePage() {
  const { code = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const { userId, ready } = useSignedIn();
  const [tree, setTree] = useState<Tree | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"give" | "share" | "open" | "recap" | null>(null);
  const [given, setGiven] = useState<Given[]>(() => givenOn(code));
  const [now, setNow] = useState(Date.now());
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const getStillRef = useRef<() => HTMLCanvasElement | null>(() => null);
  const scene = useRef<PamaskoScene | null>(null);
  const page = useRef<HTMLDivElement>(null);
  useFirstScreen(page, [tree?.name, tree?.owner, tree?.open, tree === undefined]);
  const isNew = params.get("new") === "1";
  // a visitor who already has a tree of their own: one row back to it, not another "make yours"
  const { tree: myTree } = useMyTree(myName(), tree?.owner === false);
  // another tree in the same page ("Make yours" after a gift): nothing of the last one carries over
  const [shownCode, setShownCode] = useState(code);
  if (shownCode !== code) {
    setShownCode(code);
    setSheet(null);
    setGiven(givenOn(code));
  }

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

  // the page's paper all the way down (no other colour when a phone over-scrolls), and the tree
  // easing back as the panel slides over it
  useEffect(() => {
    const prev = document.body.style.background;
    document.body.style.background = SKY.bottom;
    const stop = watchBackdrop();
    return () => {
      document.body.style.background = prev;
      stop();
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
  // (the timer lives in a ref: taking ?new off the address re-runs this effect, and a cleanup
  // that cleared the timer meant the sheet never opened)
  const openShare = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!isNew || !tree?.owner || openShare.current) return;
    openShare.current = window.setTimeout(() => setSheet("share"), 1400);
    params.delete("new");
    setParams(params, { replace: true });
    // once, when the new tree has loaded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, tree?.owner]);
  useEffect(() => () => window.clearTimeout(openShare.current), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // the owner's story picture, made ahead once the tree has drawn and the page is idle (and the share
  // sheet's code fetched), so "Share to my story" opens ready and its first tap works
  // (and again at midnight, when its "Opens at midnight" becomes "Opened on Christmas")
  const passed = !!tree && (tree.open || tree.opensAt - (now + tree.skew) <= 0);
  const storyKey = tree ? `${tree.code}|${tree.count}|${tree.look.tree}|${tree.look.parol}|${passed ? "open" : "shut"}` : "";
  const ownerCanShare = !!tree?.owner && !tree.open;
  useEffect(() => {
    if (!ownerCanShare || !sceneReady || !tree) return;
    const t = tree;
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    let gone = false;
    const make = () => {
      if (gone) return;
      void import("./ShareSheet")
        .then((m) => m.storyPicture(storyKey, { code: t.code, name: t.name, count: t.count, opensAt: t.opensAt, skew: t.skew }, getStillRef.current, SKY))
        .catch(() => undefined);
    };
    const wait = window.setTimeout(() => (idle ? idle(make, { timeout: 2500 }) : make()), 900);
    return () => {
      gone = true;
      window.clearTimeout(wait);
    };
    // made again only when what's in the picture changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyKey, ownerCanShare, sceneReady]);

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
      return scene.current?.renderStill(STORY_TREE_W, STORY_TREE_H, "story", STORY_TREE_PAD, STORY_TREE_PAD_BOTTOM) ?? null;
    } catch {
      return null;
    }
  };
  getStillRef.current = getStill;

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
    const before = tree.look;
    setTree({ ...tree, look });
    void setLook(tree.code, look).catch(() => {
      setTree((t) => (t && t.look === look ? { ...t, look: before } : t));
      setToast("Couldn't save that. Try again.");
    });
  };

  return (
    <div ref={page} className={`pk pk-tall${LITE ? " pk-lite" : ""}`}>
      {/* the tree stays put and fills the first screen; the panel scrolls up over it */}
      <div className="pk-backdrop">
        <Suspense fallback={null}>
          <TreeCanvas className="pk-canvas" interactive padBottom={60} look={tree.look} gifts={tree.gifts} onReady={(s) => {
            scene.current = s;
            setSceneReady(!!s);
          }} />
        </Suspense>
      </div>
      <Header />
      <div className="pk-wrap">
        <div className="pk-spacer" />
        <section className="pk-panel">
        <h1 className="pk-title">{possessive(tree.name)} tree</h1>
        {/* before Christmas the countdown says when it opens, so no line saying it again */}
        {open && <p className="pk-sub">Opened on Christmas Day</p>}
        {!open ? (
          <Facts count={tree.count} opensAt={tree.opensAt} skew={tree.skew} owner={tree.owner} onZero={() => setNow(Date.now())} />        ) : (
          <p className="pk-count">{tree.owner ? (tree.count === 0 ? "Merry Christmas! No gifts came this year." : tree.opened ? `You've opened ${tree.opened} of ${tree.count}.` : "Merry Christmas! Your gifts are ready.") : `It's Christmas! ${tree.name} can open the gifts now.`}</p>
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
            <NotifyCard code={tree.code} notify={tree.notify} onSet={() => setTree((t) => (t ? { ...t, notify: true } : t))} />
            {!tree.saved && <KeyCard code={tree.code} />}
            <span className="pk-label" style={{ marginTop: 26 }}>
              Your tree
            </span>
            <div className="pk-chips pk-swatches">
              {TREE_COLORS.map((c) => (
                <button key={c} className="pk-chip" aria-pressed={tree.look.tree === c} onClick={() => changeLook({ ...tree.look, tree: c })}>
                  <i style={{ background: TREE_SWATCH[c] }} />
                  {TREE_LABEL[c]}
                </button>
              ))}
            </div>
            <span className="pk-label">Your parol</span>
            <div className="pk-chips pk-swatches">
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
              {/* once every gift is open, the recap leads: it's what gets posted */}
              {tree.count > 0 && tree.opened === tree.count ? (
                <button className="pk-btn pk-btn-gold pk-btn-wide" onClick={() => setSheet("recap")}>
                  <Film size={20} /> My Christmas recap
                </button>
              ) : (
                <button className="pk-btn pk-btn-gold pk-btn-wide" onClick={() => setSheet("open")} disabled={tree.count === 0}>
                  <Gift size={20} /> {tree.opened ? "Open the rest" : "Open your gifts"}
                </button>
              )}
            </div>
            {!!tree.opened && tree.count > 0 && (
              <div className="pk-actions">
                {tree.opened === tree.count ? (
                  <button className="pk-btn pk-btn-line pk-btn-wide" onClick={() => setSheet("open")}>
                    <Gift size={18} /> Read your letters
                  </button>
                ) : (
                  <button className="pk-btn pk-btn-line pk-btn-wide" onClick={() => setSheet("recap")}>
                    <Film size={18} /> My Christmas recap
                  </button>
                )}
              </div>
            )}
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
                <Gift size={20} /> {recent.length ? "Leave another" : "Leave a gift"}
              </button>
            </div>
            {/* one big button; everything else is a quiet line or row under it */}
            {recent.length === 0 && myTree === null && (
              <p className="pk-small pk-under">
                <Link className="pk-link" style={{ fontSize: "inherit", fontWeight: 500, padding: 0 }} to="/pamasko" onClick={() => trackEvent("pamasko_make_yours", { from: "tree" })}>
                  Make your own tree
                </Link>
              </p>
            )}
            {recent.length > 0 && (
              <p className="pk-small pk-under">
                You left {recent.length === 1 ? "a gift" : `${recent.length} gifts`} ·{" "}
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
                  {recent.length === 1 ? "Take it back" : "Take the last one back"}
                </button>
              </p>
            )}
            {myTree ? <TreeWaiting tree={myTree} name={myName()} from="tree" /> : myTree === null && recent.length > 0 && <MakeYours name={myName()} />}
          </>
        )}
        {!tree.owner && open && (
          <div className="pk-make">
            <h3>Pamasko is back next Christmas</h3>
            <p>Make your own tree then, and open your friends' gifts on Christmas Day.</p>
            <div className="pk-actions" style={{ marginBottom: 0 }}>
              <Link className="pk-btn pk-btn-line pk-btn-wide" to="/" onClick={() => trackEvent("pamasko_after_xmas_home", {})}>
                See what else we make
              </Link>
            </div>
          </div>
        )}

        {!tree.owner && (
          <div className="pk-yours">
            <EnterKey
              code={tree.code}
              onDone={async () => {
                const t = await load();
                setToast(t?.owner ? "Welcome back! This is your tree." : "That key doesn't open this tree.");
              }}
            />
          </div>
        )}

        <Footer />
        </section>
      </div>

      <Suspense fallback={null}>
        {sheet === "give" && <GiveSheet tree={tree} onClose={() => setSheet(null)} onGiven={onGiven} />}
        {sheet === "share" && <ShareSheet tree={storyTree} storyKey={storyKey} getStill={getStill} palette={SKY} onClose={() => setSheet(null)} />}
        {(sheet === "open" || sheet === "recap") && (
          <OpenFlow
            tree={tree}
            recap={sheet === "recap"}
            getStill={getStill}
            palette={SKY}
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

/** How many gifts, and the time left, ticking. */
function Facts({ count, opensAt, skew, owner, onZero }: { count: number; opensAt: number; skew: number; owner: boolean; onZero: () => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, opensAt - (now + skew));
  // midnight: the page turns to Christmas now, not at its next 30-second check
  const zero = left === 0;
  useEffect(() => {
    if (zero) onZero();
  }, [zero, onZero]);
  const time = left >= 24 * 3600_000 ? untilText(left) : clock(left);
  // one quiet line under the name: "7 gifts · 6:14:08 left"
  return (
    <p className="pk-sub pk-facts-line">
      {count === 0 ? "No gifts yet" : <b>{giftsText(count)}</b>}
      <span aria-hidden="true"> · </span>
      {owner ? (
        <>
          Opens in <b className="pk-clock">{time}</b>
        </>
      ) : (
        <>
          <b className="pk-clock">{time}</b> left
        </>
      )}
    </p>
  );
}

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
};

export function Header() {
  const playing = useMusic();
  useEffect(() => musicPage(), []);
  return (
    <header className="pk-head">
      <Link className="pk-mark" to="/pamasko">
        Pamasko
      </Link>
      <span className="pk-head-end">
        <a className="pk-by" href="/" target="_blank" rel="noopener">
          by The RSVP Studio
        </a>
        <button
          className="pk-iconbtn"
          data-music
          aria-label="Music"
          aria-pressed={playing}
          onClick={() => {
            toggleMusic();
            if (!playing) trackEvent("pamasko_music", {});
          }}
        >
          {playing ? <Volume2 size={21} strokeWidth={1.8} /> : <VolumeX size={21} strokeWidth={1.8} />}
        </button>
      </span>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="pk-foot">
      Made by <a href="/">The RSVP Studio</a> · <a href="/privacy">Privacy</a>
    </footer>
  );
}
