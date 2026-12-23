import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Gift, X } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { createTree, giveGift, myName, niceError, possessive, type Tree } from "./api";
import { DEFAULT_LOOK, RIBBONS, RIBBON_LABEL, SHAPES, SHAPE_LABEL, WRAPS, WRAP_LABEL, type Ribbon, type SceneGift, type Shape, type Wrap } from "./looks";
import { createGiftPreview } from "./scene";

// Leaving a gift: pick the box (it spins while you choose), sign it, write the message, and it goes
// under the tree. Then the big ask, because this person just saw how it works: make your own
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
  const [step, setStep] = useState<"box" | "write" | "done">("box");
  const [shape, setShape] = useState<Shape>(() => pick(SHAPES));
  const [wrap, setWrap] = useState<Wrap>(() => pick(WRAPS));
  const [ribbon, setRibbon] = useState<Ribbon>("gold");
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

  const send = async () => {
    setError(null);
    if (!from.trim()) return setError("Sign your gift with your name.");
    if (!message.trim()) return setError("Write a message to go inside the gift.");
    setBusy(true);
    try {
      const r = await giveGift(tree.code, { from, message, wrap, shape, ribbon });
      trackEvent("pamasko_give", { count: r.count });
      onGiven({ seq: r.seq, wrap, shape, ribbon }, r.count);
      setStep("done");
    } catch (e) {
      setError(niceError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pk-scrim" onClick={step === "done" ? onClose : undefined} role="presentation">
      <div className="pk-sheet" role="dialog" aria-modal="true" aria-label={`Leave a gift for ${tree.name}`} onClick={(e) => e.stopPropagation()}>
        <button className="pk-iconbtn pk-sheet-x" onClick={onClose} aria-label="Close">
          <X size={22} />
        </button>

        {step === "box" && (
          <>
            <h2>Wrap your gift</h2>
            <p className="pk-small" style={{ margin: 0 }}>It'll sit under {owner} tree until New Year's.</p>
            <div className="pk-giftview">
              <canvas ref={canvas} aria-label={`A ${SHAPE_LABEL[shape].toLowerCase()} gift in ${WRAP_LABEL[wrap].toLowerCase()} paper`} />
            </div>
            <span className="pk-label">Box</span>
            <div className="pk-chips">
              {SHAPES.map((s) => (
                <button key={s} className="pk-chip pk-chip-text" aria-pressed={shape === s} onClick={() => setShape(s)}>
                  {SHAPE_LABEL[s]}
                </button>
              ))}
            </div>
            <span className="pk-label">Paper</span>
            <div className="pk-chips">
              {WRAPS.map((w) => (
                <button key={w} className="pk-chip" aria-pressed={wrap === w} onClick={() => setWrap(w)}>
                  <i style={{ background: WRAP_SWATCH[w] }} />
                  {WRAP_LABEL[w]}
                </button>
              ))}
            </div>
            <span className="pk-label">Ribbon</span>
            <div className="pk-chips">
              {RIBBONS.map((r) => (
                <button key={r} className="pk-chip" aria-pressed={ribbon === r} onClick={() => setRibbon(r)}>
                  <i style={{ background: RIBBON_SWATCH[r] }} />
                  {RIBBON_LABEL[r]}
                </button>
              ))}
            </div>
            <div className="pk-actions">
              <button className="pk-btn pk-btn-gold pk-btn-wide" onClick={() => setStep("write")}>
                Next: write your message
              </button>
            </div>
          </>
        )}

        {step === "write" && (
          <>
            <button className="pk-link" style={{ padding: "4px 0", display: "inline-flex", alignItems: "center", gap: 6, textDecoration: "none" }} onClick={() => setStep("box")}>
              <ArrowLeft size={16} /> Box
            </button>
            <h2>Write your message</h2>
            <p className="pk-small" style={{ margin: 0 }}>
              Only {tree.name} can read it, at midnight on New Year's.
            </p>
            <label className="pk-label" htmlFor="pk-from">
              From
            </label>
            <input id="pk-from" className="pk-input" value={from} maxLength={40} placeholder="Your name" autoComplete="given-name" autoCapitalize="words" enterKeyHint="next" onChange={(e) => setFrom(e.target.value)} />
            <label className="pk-label" htmlFor="pk-msg">
              Message
            </label>
            <textarea id="pk-msg" className="pk-textarea" value={message} maxLength={600} placeholder={`Merry Christmas, ${tree.name}! …`} onChange={(e) => setMessage(e.target.value)} />
            <div className="pk-small" style={{ textAlign: "right", marginTop: 4 }}>
              {message.length}/600
            </div>
            {error && <p className="pk-err" role="alert">{error}</p>}
            <div className="pk-actions">
              <button className="pk-btn pk-btn-gold pk-btn-wide" onClick={() => void send()} disabled={busy}>
                <Gift size={20} /> {busy ? "Wrapping…" : "Put it under the tree"}
              </button>
            </div>
          </>
        )}

        {step === "done" && <Done tree={tree} from={from} onClose={onClose} />}
      </div>
    </div>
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
        {tree.name} opens it at midnight on New Year's.
      </p>
      <MakeYours name={from} onSkip={onClose} />
    </div>
  );
}

/** "Your turn": make your own tree with the name already in. One tap. */
export function MakeYours({ name: initial, onSkip, title }: { name: string; onSkip?: () => void; title?: string }) {
  const navigate = useNavigate();
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = initial.trim().split(/\s+/)[0];
  const make = async () => {
    if (!name.trim()) return setError("Type your name first.");
    setBusy(true);
    setError(null);
    try {
      const { code } = await createTree(name, DEFAULT_LOOK);
      trackEvent("pamasko_create", { from: "after_gift" });
      navigate(`/pamasko/${code}?new=1`);
    } catch (e) {
      setError(niceError(e));
      setBusy(false);
    }
  };
  return (
    <div className="pk-make" style={{ textAlign: "left" }}>
      <h3>{title ?? (first ? `Your turn, ${first}!` : "Your turn!")}</h3>
      <p>Make your own tree and post it on your story. Friends leave you gifts, and you open them all on New Year's. Free, 10 seconds.</p>
      <input className="pk-input" value={name} maxLength={40} placeholder="Your name" aria-label="Your name" autoCapitalize="words" onChange={(e) => setName(e.target.value)} />
      {error && <p className="pk-err" role="alert">{error}</p>}
      <div className="pk-actions" style={{ marginBottom: 0 }}>
        <button className="pk-btn pk-btn-gold pk-btn-wide" onClick={() => void make()} disabled={busy}>
          {busy ? "Making your tree…" : "Make my tree"}
        </button>
      </div>
      {onSkip && (
        <p className="pk-small" style={{ textAlign: "center", margin: "12px 0 0" }}>
          <button className="pk-link" style={{ fontWeight: 500, fontSize: 13 }} onClick={onSkip}>
            Back to the tree
          </button>
        </p>
      )}
    </div>
  );
}
