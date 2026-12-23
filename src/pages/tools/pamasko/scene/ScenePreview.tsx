// /internal/pamasko-scene (dev only): the tree on its night sky, with switches for the looks,
// buttons to add gifts, and the Instagram-story still. ?gifts=8 starts with that many gifts,
// ?still=1 opens the story still straight away (for screenshots).
import { useEffect, useMemo, useRef, useState } from "react";
import { PAROLS, RIBBONS, SHAPES, TREE_COLORS, WRAPS, type Look, type SceneGift } from "../looks";
import { NIGHT } from "./palette";
import TreeCanvas from "./TreeCanvas";
import type { PamaskoScene } from "./engine";
import { createGiftPreview } from "./preview";

const pick = <T,>(xs: readonly T[], n: number) => xs[Math.abs(Math.floor(n)) % xs.length];
const giftFor = (seq: number): SceneGift => ({
  seq,
  wrap: pick(WRAPS, seq * 7 + 3),
  shape: pick(SHAPES, seq * 5 + (seq >> 2)),
  ribbon: pick(RIBBONS, seq * 3 + 1),
});

function GiftPreviewBox({ seq }: { seq: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const g = giftFor(seq);
    const p = createGiftPreview(ref.current, { wrap: g.wrap, shape: g.shape, ribbon: g.ribbon });
    return () => p.dispose();
  }, [seq]);
  return <canvas ref={ref} style={{ width: 96, height: 96, display: "block" }} />;
}

export default function ScenePreview() {
  const params = new URLSearchParams(location.search);
  const [look, setLook] = useState<Look>({ tree: (params.get("tree") as Look["tree"]) || "pine", parol: (params.get("parol") as Look["parol"]) || "gold" });
  const [gifts, setGifts] = useState<SceneGift[]>(() => Array.from({ length: Number(params.get("gifts") ?? 0) }, (_, i) => giftFor(i + 1)));
  const [scene, setScene] = useState<PamaskoScene | null>(null);
  const [still, setStill] = useState<string | null>(null);
  const add = (n: number) => setGifts((gs) => [...gs, ...Array.from({ length: n }, (_, i) => giftFor(gs.length + i + 1))]);
  const bg = useMemo(() => `radial-gradient(120% 70% at 50% 38%, ${NIGHT.glow}, transparent 60%), linear-gradient(${NIGHT.top}, ${NIGHT.bottom})`, []);

  const makeStill = () => {
    if (!scene) return;
    const tree = scene.renderStill(1080, 1920, "story");
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1920;
    const g = c.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, 0, 1920);
    grad.addColorStop(0, NIGHT.top);
    grad.addColorStop(1, NIGHT.bottom);
    g.fillStyle = grad;
    g.fillRect(0, 0, 1080, 1920);
    const glow = g.createRadialGradient(540, 900, 0, 540, 900, 900);
    glow.addColorStop(0, NIGHT.glow);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, 1080, 1920);
    g.drawImage(tree, 0, 0);
    setStill(c.toDataURL("image/png"));
  };
  useEffect(() => {
    if (scene && params.get("still") === "1") setTimeout(makeStill, 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  const btn: React.CSSProperties = { padding: "6px 10px", borderRadius: 999, border: "1px solid rgba(255,255,255,0.25)", background: "rgba(255,255,255,0.08)", color: "#fff", font: "500 12px Inter, sans-serif" };
  return (
    <div style={{ minHeight: "100vh", background: bg, color: "#fff" }}>
      <div style={{ height: "62vh" }}>
        <TreeCanvas look={look} gifts={gifts} onReady={setScene} />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, padding: 12 }}>
        {TREE_COLORS.map((t) => (
          <button key={t} style={{ ...btn, outline: look.tree === t ? "2px solid #f6c978" : "none" }} onClick={() => setLook((l) => ({ ...l, tree: t }))}>
            {t}
          </button>
        ))}
        {PAROLS.map((p) => (
          <button key={p} style={{ ...btn, outline: look.parol === p ? "2px solid #f6c978" : "none" }} onClick={() => setLook((l) => ({ ...l, parol: p }))}>
            {p}
          </button>
        ))}
        <button style={btn} onClick={() => add(1)}>+1 gift</button>
        <button style={btn} onClick={() => add(30)}>+30 gifts</button>
        <button style={btn} onClick={() => setGifts([])}>clear</button>
        <button style={btn} onClick={makeStill}>Story still</button>
        <span style={{ font: "12px Inter", opacity: 0.7, alignSelf: "center" }}>{gifts.length} gifts</span>
      </div>
      <div style={{ display: "flex", gap: 8, padding: "0 12px 12px" }}>
        {[1, 2, 3, 4].map((s) => (
          <GiftPreviewBox key={s} seq={s} />
        ))}
      </div>
      {still && (
        <div onClick={() => setStill(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", display: "grid", placeItems: "center", zIndex: 10 }}>
          <img id="story-still" src={still} alt="Story still" style={{ maxHeight: "96vh", maxWidth: "96vw" }} />
        </div>
      )}
    </div>
  );
}
