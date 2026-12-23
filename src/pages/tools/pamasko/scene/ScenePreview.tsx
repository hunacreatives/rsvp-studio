// /internal/pamasko-scene (dev only): the tree on its night sky, with switches for the looks,
// buttons to add gifts, and the Instagram-story still. ?gifts=8 starts with that many gifts,
// ?still=1 opens the story still straight away (for screenshots).
import { useEffect, useMemo, useRef, useState } from "react";
import { PAROLS, RIBBONS, SHAPES, TREE_COLORS, WRAPS, type Look, type SceneGift } from "../looks";
import { SKY } from "./palette";
import TreeCanvas from "./TreeCanvas";
import type { PamaskoScene } from "./engine";
import { createGiftPreview } from "./preview";
import { STORY_TREE_H, STORY_TREE_PAD, STORY_TREE_PAD_BOTTOM, STORY_TREE_W, treeStory } from "../story";
import { drawRecap, prepareRecap, recapPhoto, recapVideo, RECAP_H, RECAP_W } from "../recap";
import type { Letter } from "../api";

// sample letters for ?recap= (frames, photo, video)
const SAMPLE: [string, string][] = [
  ["Ana", "Merry Christmas, bestie! Thank you for always showing up for me this year. Love you!"],
  ["Migs", "Salamat sa lahat ng kwentuhan at kape. Next year, Siargao na talaga tayo."],
  ["Tita Joy", "God bless you always, anak. Proud of you."],
  ["Carlo", "You're the reason the office is fun. Merry Christmas!"],
  ["Bea", "Thank you for the late-night calls when I needed them most. Love you so much!"],
  ["Ana", "One more gift because you deserve two."],
  ["Paolo", "Happy holidays!"],
  ["Rina", "To more food trips in 2027!"],
  ["Lance", "Merry Christmas, idol."],
];
const sampleLetters = (n: number): Letter[] =>
  Array.from({ length: n }, (_, i) => {
    const g = giftFor(i + 1);
    const [from, message] = SAMPLE[i % SAMPLE.length];
    return { id: String(i), seq: i + 1, from, message, wrap: g.wrap, shape: g.shape, ribbon: g.ribbon, leftAt: "2026-12-20T10:00:00Z", openedAt: null };
  });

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
  const bg = useMemo(() => `radial-gradient(120% 70% at 50% 38%, ${SKY.glow}, transparent 60%), linear-gradient(${SKY.top}, ${SKY.bottom})`, []);

  // the real story, as ShareSheet makes it (a demo name, the gifts on screen, Christmas Day)
  const makeStill = async () => {
    if (!scene) return;
    // ?recap=sheet (12 frames), ?recap=frame&t=5, ?recap=photo, ?recap=video (window.__recap = base64 mp4)
    const rc = params.get("recap");
    if (rc) {
      const r = await prepareRecap({
        name: params.get("name") || "Francis",
        letters: sampleLetters(Number(params.get("letters") ?? 9)),
        quotes: params.get("quotes") !== "0",
        still: scene.renderStill(STORY_TREE_W, STORY_TREE_H, "story", STORY_TREE_PAD, STORY_TREE_PAD_BOTTOM),
      });
      if (rc === "photo") {
        const b = await recapPhoto(r);
        const fr = new FileReader();
        fr.onload = () => setStill(String(fr.result));
        fr.readAsDataURL(b);
        return;
      }
      if (rc === "video") {
        const t0 = performance.now();
        const f = await recapVideo(r, () => undefined);
        const bytes = new Uint8Array(await f.arrayBuffer());
        let bin = "";
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        (window as unknown as Record<string, unknown>).__recap = { b64: btoa(bin), ms: Math.round(performance.now() - t0), type: f.type };
        return;
      }
      const c = document.createElement("canvas");
      if (rc === "frame") {
        c.width = RECAP_W;
        c.height = RECAP_H;
        drawRecap(c.getContext("2d")!, r, Number(params.get("t") ?? 0));
      } else {
        const times = (params.get("times") ?? "1.5,4.5,7.2,9.5,12,15.5,18.5,20,21.5,22.6,23.6,24.8").split(",").map(Number);
        const cols = 4, w = 270, h = 480;
        c.width = cols * w;
        c.height = Math.ceil(times.length / cols) * h;
        const f = document.createElement("canvas");
        f.width = RECAP_W;
        f.height = RECAP_H;
        const fx = f.getContext("2d")!;
        const g = c.getContext("2d")!;
        times.forEach((t, i) => {
          drawRecap(fx, r, t);
          g.drawImage(f, (i % cols) * w, Math.floor(i / cols) * h, w, h);
          g.fillStyle = "#000";
          g.font = "600 18px Inter";
          g.fillText(`${t}s`, (i % cols) * w + 8, Math.floor(i / cols) * h + 22);
        });
      }
      setStill(c.toDataURL("image/png"));
      return;
    }
    // ?export=still: public/pamasko/tree-still.png (the story's tree when a phone has no WebGL)
    // ?export=og: public/pamasko/og.jpg (the 1200×630 link preview)
    const exp = params.get("export");
    if (exp === "still") {
      setStill(scene.renderStill(STORY_TREE_W, STORY_TREE_H, "story", STORY_TREE_PAD, STORY_TREE_PAD_BOTTOM).toDataURL("image/png"));
      return;
    }
    if (exp === "og") {
      const W = 1200, H = 630;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const g = c.getContext("2d")!;
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, SKY.top);
      sky.addColorStop(1, SKY.bottom);
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);
      const glow = g.createRadialGradient(840, 300, 20, 840, 300, 420);
      glow.addColorStop(0, SKY.glow);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = glow;
      g.fillRect(0, 0, W, H);
      const tree = scene.renderStill(700, 600, "square", 0);
      g.drawImage(tree, 1200 - 700 - 20, 18, 700, 600);
      await document.fonts.load('italic 500 112px "Lora"');
      await document.fonts.load('500 34px "Inter"');
      g.fillStyle = "#25265e";
      g.font = 'italic 500 112px "Lora", Georgia, serif';
      g.fillText("Pamasko", 72, 300);
      g.fillStyle = "#6b6b7c";
      g.font = '500 34px "Inter", system-ui, sans-serif';
      g.fillText("Leave a gift under my tree.", 78, 370);
      g.fillText("It opens at midnight on Christmas.", 78, 418);
      setStill(c.toDataURL("image/jpeg", 0.9));
      return;
    }
    const tree = scene.renderStill(STORY_TREE_W, STORY_TREE_H, "story", STORY_TREE_PAD, STORY_TREE_PAD_BOTTOM);
    const blob = await treeStory(tree, { code: "demo", name: params.get("name") || "Francis", count: gifts.length, opensAt: Date.parse("2026-12-25T00:00:00+08:00"), skew: 0 }, SKY);
    const reader = new FileReader();
    reader.onload = () => setStill(String(reader.result));
    reader.readAsDataURL(blob);
  };
  useEffect(() => {
    if (scene && params.get("still") === "1") setTimeout(() => void makeStill(), 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  const btn: React.CSSProperties = { padding: "6px 10px", borderRadius: 999, border: "1px solid rgba(0,0,0,0.15)", background: "rgba(255,255,255,0.7)", color: "#1d1d1f", font: "500 12px Inter, sans-serif" };
  return (
    <div style={{ minHeight: "100vh", background: bg, color: "#1d1d1f" }}>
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
        <button style={btn} onClick={() => void makeStill()}>Story still</button>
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
