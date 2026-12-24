// The live tree for the page: lazy-load this file (it brings three.js). It makes the scene on
// mount, follows `look` and `gifts` (one new gift drops in; anything else is a plain update),
// and falls back to the flat drawing if there's no WebGL or the context is lost.
import { useEffect, useRef, useState } from "react";
import type { Look, SceneGift } from "../looks";
import { createScene, webglAvailable, type PamaskoScene } from "./engine";
import FallbackTree from "./FallbackTree";

export default function TreeCanvas({
  look,
  gifts,
  onReady,
  onLost,
  className,
  interactive = false,
  padBottom = 0,
}: {
  look: Look;
  gifts: SceneGift[];
  /** The scene, once it's made (for renderStill); null when it goes away. */
  onReady?: (scene: PamaskoScene | null) => void;
  onLost?: () => void;
  className?: string;
  /** The page's own tree: tilt, pinch to zoom and pan as well as turn (the page scrolls from elsewhere). */
  interactive?: boolean;
  /** px at the foot kept clear of the tree (under the page's panel). */
  padBottom?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<PamaskoScene | null>(null);
  const prev = useRef<SceneGift[]>(gifts);
  const latest = useRef({ look, gifts, onReady, onLost });
  latest.current = { look, gifts, onReady, onLost };
  const [failed, setFailed] = useState(() => !webglAvailable());

  useEffect(() => {
    if (failed || !ref.current) return;
    const canvas = ref.current;
    let scene: PamaskoScene | null = null;
    let gone = false;
    // the page first (words, buttons): the 3D tree is built once the browser has painted and is idle
    const build = () => {
      if (gone) return;
      try {
        scene = createScene(canvas, {
        look: latest.current.look,
        gifts: latest.current.gifts,
        interactive,
        padBottom,
        onLost: () => {
          setFailed(true);
          latest.current.onLost?.();
        },
      });
      } catch {
        setFailed(true);
        latest.current.onLost?.();
        return;
      }
      sceneRef.current = scene;
      prev.current = latest.current.gifts;
      latest.current.onReady?.(scene);
    };
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    let waitId = 0;
    const paint = requestAnimationFrame(() => {
      waitId = idle ? idle(build, { timeout: 700 }) : window.setTimeout(build, 60);
    });
    return () => {
      gone = true;
      cancelAnimationFrame(paint);
      if (idle) (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(waitId);
      else window.clearTimeout(waitId);
      if (scene) {
        sceneRef.current = null;
        latest.current.onReady?.(null);
        scene.dispose();
      }
    };
  }, [failed, interactive, padBottom]);

  useEffect(() => {
    sceneRef.current?.setLook({ tree: look.tree, parol: look.parol });
  }, [look.tree, look.parol]);

  useEffect(() => {
    const s = sceneRef.current;
    const before = prev.current;
    prev.current = gifts;
    if (!s || before === gifts) return;
    const had = new Set(before.map((g) => g.seq));
    const added = gifts.filter((g) => !had.has(g.seq));
    if (added.length === 1 && gifts.length === before.length + 1) s.dropGift(added[0]);
    else s.setGifts(gifts);
  }, [gifts]);

  if (failed) return <FallbackTree look={look} gifts={gifts} className={className} />;
  return <canvas ref={ref} className={className} style={{ display: "block", width: "100%", height: "100%", touchAction: interactive ? "none" : "pan-y" }} />;
}
