import { useEffect, useState } from "react";
import { Share2 } from "lucide-react";
import Sheet from "./Sheet";
import RecapPanel from "./RecapPanel";
import { trackEvent } from "@/lib/analytics";
import { hideGift, loadLetters, markOpened, niceError, type Letter, type Tree } from "./api";
import { WRAP_SWATCH } from "./GiveSheet";
import { letterStory, type Palette } from "./story";
import { copyText, download, shareImage } from "./share";

// Midnight on Christmas: the owner opens the gifts one at a time (tap the box, the letter comes out), and any
// letter can go on their story as a card (the name on it only if they want).

function long(iso: string) {
  return new Date(iso).toLocaleDateString("en-PH", { month: "long", day: "numeric" });
}

export default function OpenFlow({ tree, getStill, palette, onClose, recap = false }: { tree: Tree; getStill: () => HTMLCanvasElement | null; palette: Palette; onClose: () => void; recap?: boolean }) {
  const [letters, setLetters] = useState<Letter[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const [unwrapped, setUnwrapped] = useState(false);
  const [going, setGoing] = useState(false);
  const [showName, setShowName] = useState(true);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    loadLetters(tree.code)
      .then((ls) => {
        setLetters(ls);
        // start at the first one not opened yet
        const first = ls.findIndex((l) => !l.openedAt);
        // "My Christmas recap" goes straight to the end
        if (recap && ls.length) return setAt(ls.length);
        setAt(first < 0 ? 0 : first);
        setUnwrapped(first < 0 && ls.length > 0);
      })
      .catch((e) => setError(niceError(e)));
  }, [tree.code, recap]);

  const l = letters?.[at];
  const unwrap = () => {
    if (!l) return;
    setGoing(true);
    setTimeout(() => {
      setUnwrapped(true);
      setGoing(false);
      if (!l.openedAt) {
        void markOpened(tree.code, l.id).catch(() => undefined);
        setLetters((ls) => ls?.map((x) => (x.id === l.id ? { ...x, openedAt: new Date().toISOString() } : x)) ?? ls);
      }
      trackEvent("pamasko_open_gift", { n: at + 1 });
    }, 450);
  };
  const next = () => {
    if (!letters) return;
    const n = at + 1;
    if (n >= letters.length) return setAt(letters.length); // the end
    setAt(n);
    setUnwrapped(!!letters[n].openedAt);
  };

  const share = async () => {
    if (!l) return;
    trackEvent("pamasko_letter_story", { name: showName ? 1 : 0 });
    try {
      const blob = await letterStory(getStill(), { from: showName ? l.from : null, message: l.message, name: tree.name, code: tree.code }, palette);
      const file = new File([blob], "pamasko-letter.png", { type: "image/png" });
      void copyText("https://thersvpstudio.com/pamasko");
      const r = await shareImage(file);
      if (r === "unsupported") download(blob, "pamasko-letter.png");
    } catch {
      setNote("Couldn't make the picture. Try again.");
    }
  };

  const hide = async () => {
    if (!l || !letters) return;
    if (!window.confirm(`Put away the gift from ${l.from}? It won't show here anymore.`)) return;
    await hideGift(tree.code, l.id).catch(() => undefined);
    const rest = letters.filter((x) => x.id !== l.id);
    setLetters(rest);
    setAt(Math.min(at, rest.length));
    setUnwrapped(!!rest[Math.min(at, rest.length - 1)]?.openedAt);
  };

  return (
    <Sheet label="Open your gifts" onClose={onClose} dismissable={false} maxWidth={560}>
        {error && <p className="pk-err">{error}</p>}
        {!letters && !error && <p className="pk-small">Getting your gifts…</p>}
        {letters && letters.length === 0 && (
          <>
            <h2>No gifts this year</h2>
            <p className="pk-small">Next Christmas, post your tree on your story early so friends have time to leave one.</p>
          </>
        )}
        {letters && l && (
          <>
            <p className="pk-small" style={{ margin: "2px 0 0" }}>
              Gift {at + 1} of {letters.length}
            </p>
            <h2>{unwrapped ? `From ${l.from}` : "Tap to open"}</h2>
            {!unwrapped ? (
              <button className={`pk-unwrap${going ? " is-going" : ""}`} onClick={unwrap} aria-label={`Open gift ${at + 1}`}>
                {/* the box and lid are plain boxes, so the wrap's own pattern shows; only the bow is drawn.
                    (It used to be HTML inside the SVG, which Safari on iPhone puts in the wrong place and
                    size: the lid came out small and off to the left.) */}
                <span className="pk-present" aria-hidden="true">
                  <i className="pk-present-box" style={{ background: WRAP_SWATCH[l.wrap] }} />
                  <i className="pk-present-lid" style={{ background: WRAP_SWATCH[l.wrap] }} />
                  <i className="pk-present-band" />
                  <svg viewBox="0 0 100 100" width="180" height="180">
                    <path d="M50 30 C 36 12, 22 24, 48 30 M50 30 C 64 12, 78 24, 52 30" stroke="#e8c27a" strokeWidth="5" fill="none" strokeLinecap="round" />
                  </svg>
                </span>
              </button>
            ) : (
              <div className="pk-letter">
                <p>{l.message}</p>
                <div className="pk-from">— {l.from}</div>
                <small>Left on {long(l.leftAt)}</small>
              </div>
            )}
            {unwrapped && (
              <>
                <label className="pk-small" style={{ display: "flex", alignItems: "center", gap: 8, margin: "16px 0 0" }}>
                  <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} /> Show who it's from on my story
                </label>
                <div className="pk-actions">
                  <button className="pk-btn pk-btn-line" onClick={() => void share()} aria-label="Share this letter to your story">
                    <Share2 size={18} /> Story
                  </button>
                  <button className="pk-btn pk-btn-gold pk-btn-wide" onClick={next}>
                    {at + 1 < letters.length ? "Open the next one" : "Done"}
                  </button>
                </div>
                <p className="pk-small" style={{ textAlign: "center", margin: 0 }}>
                  <button className="pk-link" style={{ fontWeight: 500, fontSize: 13 }} onClick={() => void hide()}>
                    Put this one away
                  </button>
                </p>
              </>
            )}
            {note && <p className="pk-err">{note}</p>}
          </>
        )}
        {letters && letters.length > 0 && at >= letters.length && (
          <>
            <RecapPanel name={tree.name} letters={letters} getStill={getStill} />
            <div className="pk-actions" style={{ marginBottom: 0 }}>
              <button className="pk-btn pk-btn-line pk-btn-wide" onClick={() => (setAt(0), setUnwrapped(true))}>
                Read the letters again
              </button>
            </div>
          </>
        )}
    </Sheet>
  );
}
