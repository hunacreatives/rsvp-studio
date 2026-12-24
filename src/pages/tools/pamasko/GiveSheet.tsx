import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Gift } from "lucide-react";
import Sheet from "./Sheet";
import { trackEvent } from "@/lib/analytics";
import { useSignedIn } from "../seating/cloud";
import { createTree, giftsText, giveGift, myName, niceError, ownTrees, possessive, treeNamed, type MyTree, type Tree } from "./api";
import { DEFAULT_LOOK, RIBBONS, RIBBON_LABEL, SHAPES, SHAPE_LABEL, WRAPS, WRAP_LABEL, type Ribbon, type SceneGift, type Shape, type Wrap } from "./looks";
import { createGiftPreview } from "./scene";

// Leaving a gift, on one screen (most people arrive from an Instagram story and should be done in
// seconds without leaving the app): the box is already wrapped at random and spins at the top
// ("Change the wrapping" opens the choices), then their name, the message, and it goes under the tree. Then the big ask, because this person just saw how it works: make your own
// (their name is already in, one tap).

export const WRAP_SWATCH: Record<Wrap, string> = {
  ruby: "#b3242f",
  gold: "linear-gradient(135deg, #f3d58c, #b98a35)",
  kraft: "#c49a6c",
  tartan: "repeating-linear-gradient(45deg, #2f5d3a 0 6px, #9b2230 6px 9px, #2f5d3a 9px 15px, #e9d9a8 15px 16px)",
  pearl: "radial-gradient(circle, #d8cfbf 1.5px, #f4efe6 2px) 0 0 / 7px 7px",
  starry: "#1f2a5a",
  capiz: "linear-gradient(135deg, #f4f0fa, #d9e6ea, #efe1ee)",
  sampaguita: "#2d6a4a",
};
const RIBBON_SWATCH: Record<Ribbon, string> = { gold: "#d9b25f", red: "#c0392b", white: "#f6f1e7", green: "#2e7d4f" };

function pick<T>(list: readonly T[]) {
  return list[Math.floor(Math.random() * list.length)];
}

export default function GiveSheet({ tree, onClose, onGiven }: { tree: Tree; onClose: () => void; onGiven: (g: SceneGift, count: number) => void }) {
  const [step, setStep] = useState<"write" | "done">("write");
  const [styling, setStyling] = useState(false);
  const [shape, setShape] = useState<Shape>(() => pick(SHAPES));
  const [wrap, setWrap] = useState<Wrap>(() => pick(WRAPS));
  const [ribbon, setRibbon] = useState<Ribbon>(() => pick(RIBBONS));
  const [from, setFrom] = useState(myName());
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const preview = useRef<ReturnType<typeof createGiftPreview> | null>(null);
  const owner = possessive(tree.name);

  useEffect(() => {
    if (step === "done" || !canvas.current) return;
    try {
      preview.current = createGiftPreview(canvas.current, { shape, wrap, ribbon });
    } catch {
      preview.current = null;
    }
    return () => {
      preview.current?.dispose();
      preview.current = null;
    };
    // the preview follows the choices below; it's made once per step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step === "done"]);
  useEffect(() => preview.current?.set({ shape, wrap, ribbon }), [shape, wrap, ribbon]);

  const sending = useRef(false); // Enter twice, quickly: one gift (the state can lag a keypress)
  const send = async () => {
    if (sending.current) return;
    setError(null);
    if (!message.trim()) return setError("Write a message to go inside the gift.");
    if (!from.trim()) return setError("Sign your gift with your name.");
    sending.current = true;
    setBusy(true);
    try {
      const r = await giveGift(tree.code, { from, message, wrap, shape, ribbon });
      trackEvent("pamasko_give", { count: r.count });
      onGiven({ seq: r.seq, wrap, shape, ribbon }, r.count);
      setStep("done");
    } catch (e) {
      setError(niceError(e));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <Sheet label={`Leave a gift for ${tree.name}`} onClose={onClose} dismissable={step === "done" || !message.trim()}>

        {step === "write" && (
          <>
            <h2>Leave {tree.name} a gift</h2>
            <p className="pk-small" style={{ margin: 0 }}>
              Only {tree.name} can read it, at midnight on Christmas.
            </p>
            <div className="pk-giftview pk-giftview-sm">
              <canvas ref={canvas} aria-label={`A ${SHAPE_LABEL[shape].toLowerCase()} gift in ${WRAP_LABEL[wrap].toLowerCase()} paper`} />
            </div>
            <p style={{ textAlign: "center", margin: "-4px 0 0" }}>
              <button className="pk-btn pk-btn-line pk-btn-sm" onClick={() => setStyling((v) => !v)} aria-expanded={styling}>
                {styling ? "Done" : "Change the wrapping"}
              </button>
            </p>
            {styling && (
              <>
                <span className="pk-label">Shape</span>
                <div className="pk-seg" role="group" aria-label="Shape">
                  {SHAPES.map((sh) => (
                    <button key={sh} className="pk-chip pk-chip-text" aria-pressed={shape === sh} onClick={() => setShape(sh)}>
                      {SHAPE_LABEL[sh]}
                    </button>
                  ))}
                </div>
                <span className="pk-label">Paper</span>
                <div className="pk-chips pk-swatches">
                  {WRAPS.map((w) => (
                    <button key={w} className="pk-chip" aria-pressed={wrap === w} onClick={() => setWrap(w)}>
                      <i style={{ background: WRAP_SWATCH[w] }} />
                      {WRAP_LABEL[w]}
                    </button>
                  ))}
                </div>
                <span className="pk-label">Ribbon</span>
                <div className="pk-chips pk-swatches">
                  {RIBBONS.map((r) => (
                    <button key={r} className="pk-chip" aria-pressed={ribbon === r} onClick={() => setRibbon(r)}>
                      <i style={{ background: RIBBON_SWATCH[r] }} />
                      {RIBBON_LABEL[r]}
                    </button>
                  ))}
                </div>
              </>
            )}
            <label className="pk-label" htmlFor="pk-msg">
              Your message
            </label>
            <textarea id="pk-msg" className="pk-textarea" value={message} maxLength={600} placeholder={`Merry Christmas, ${tree.name}! …`} onChange={(e) => setMessage(e.target.value)} />
            {message.length > 450 && (
              <div className="pk-small" style={{ textAlign: "right", marginTop: 4 }}>
                {message.length}/600
              </div>
            )}
            <label className="pk-label" htmlFor="pk-from">
              From
            </label>
            <input id="pk-from" className="pk-input" value={from} maxLength={40} placeholder="Your name" autoComplete="given-name" autoCapitalize="words" enterKeyHint="send" onChange={(e) => setFrom(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void send()} />
            {error && <p className="pk-err" role="alert">{error}</p>}
            <div className="pk-actions">
              <button className="pk-btn pk-btn-gold pk-btn-wide" onClick={() => void send()} disabled={busy}>
                <Gift size={20} /> {busy ? "Wrapping…" : "Put it under the tree"}
              </button>
            </div>
          </>
        )}

        {step === "done" && <Done tree={tree} from={from} onClose={onClose} />}
    </Sheet>
  );
}

function Done({ tree, from, onClose }: { tree: Tree; from: string; onClose: () => void }) {
  return (
    <div className="pk-done">
      <div style={{ fontSize: 46, lineHeight: 1, margin: "10px 0 4px" }} aria-hidden="true">
        🎁
      </div>
      <h2>It's under the tree!</h2>
      <p className="pk-small" style={{ margin: "0 0 4px" }}>
        {tree.name} opens it at midnight on Christmas.
      </p>
      <MakeYours name={from} onSkip={onClose} />
    </div>
  );
}

/** The tree this person already has (this browser's or their account's), preferring one under
 * `name`; null when they have none, undefined while it's being checked (or when `enabled` is off). */
export function useMyTree(name: string, enabled = true): { tree: MyTree | null | undefined; all: MyTree[] | null } {
  const { userId, ready } = useSignedIn();
  const [all, setAll] = useState<MyTree[] | null>(null);
  useEffect(() => {
    if (!ready || !enabled) return;
    let live = true;
    void ownTrees(!!userId)
      .then((t) => live && setAll(t))
      .catch(() => live && setAll([]));
    return () => {
      live = false;
    };
  }, [ready, userId, enabled]);
  const tree = all === null ? undefined : all.length ? (treeNamed(all, name) ?? all[0]) : null;
  return { tree, all };
}

/** "Your tree is waiting": the way back to their own tree, one quiet button (the page's one big
 * button stays the friend's "Leave a gift"). */
export function TreeWaiting({ tree, name, from }: { tree: MyTree; name: string; from: string }) {
  const first = name.trim().split(/\s+/)[0];
  return (
    <div className="pk-make pk-waiting">
      <h3>{first ? `Your tree is waiting, ${first}!` : "Your tree is waiting!"}</h3>
      <p>{tree.count ? `“${possessive(tree.name)} tree” has ${giftsText(tree.count)} so far.` : `“${possessive(tree.name)} tree” is ready for its first gift.`}</p>
      <Link className="pk-btn pk-btn-line pk-btn-wide" to={`/pamasko/${tree.code}`} onClick={() => trackEvent("pamasko_reopen", { from })}>
        Open my tree
      </Link>
    </div>
  );
}

/** "Your turn": make your own tree with the name already in. One tap. Someone who already has a tree
 * gets the one row back to it instead (a second tree for another name is on /pamasko). */
export function MakeYours({ name: initial, onSkip, title }: { name: string; onSkip?: () => void; title?: string }) {
  const navigate = useNavigate();
  const { userId } = useSignedIn();
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const making = useRef(false);
  const first = initial.trim().split(/\s+/)[0];
  const { tree: have, all } = useMyTree(initial);

  const make = async () => {
    if (!name.trim()) return setError("Type your name first.");
    if (making.current) return; // a second tap while the first is still on its way
    making.current = true;
    setBusy(true);
    setError(null);
    try {
      // the same name as a tree this person already has: that tree, not another one
      const same = treeNamed(all ?? (await ownTrees(!!userId).catch(() => [])), name);
      if (same) {
        trackEvent("pamasko_reopen", { from: "after_gift" });
        navigate(`/pamasko/${same.code}`);
        return;
      }
      const { code } = await createTree(name, DEFAULT_LOOK);
      trackEvent("pamasko_create", { from: "after_gift" });
      navigate(`/pamasko/${code}?new=1`);
    } catch (e) {
      setError(niceError(e));
      setBusy(false);
      making.current = false;
    }
  };

  const skip = onSkip && (
    <p className="pk-small" style={{ textAlign: "center", margin: "12px 0 0" }}>
      <button className="pk-link" style={{ fontWeight: 500, fontSize: 13 }} onClick={onSkip}>
        Back to the tree
      </button>
    </p>
  );

  if (have)
    return (
      <div style={{ textAlign: "left" }}>
        <TreeWaiting tree={have} name={initial} from="after_gift" />
        {skip}
      </div>
    );

  return (
    <div className="pk-make" style={{ textAlign: "left" }}>
      <h3>{title ?? (first ? `Your turn, ${first}!` : "Your turn!")}</h3>
      <p>Make your own tree and post it on your story. Friends leave you gifts, and you open them all on Christmas Day. Free, 10 seconds.</p>
      <input className="pk-input" value={name} maxLength={40} placeholder="Your name" aria-label="Your name" autoCapitalize="words" onChange={(e) => setName(e.target.value)} />
      {error && <p className="pk-err" role="alert">{error}</p>}
      <div className="pk-actions" style={{ marginBottom: 0 }}>
        <button className="pk-btn pk-btn-gold pk-btn-wide" onClick={() => void make()} disabled={busy}>
          {busy ? "Making your tree…" : "Make my tree"}
        </button>
      </div>
      {skip}
    </div>
  );
}
