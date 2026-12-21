import { useCallback, useEffect, useRef, useState } from "react";

// Sign with a finger or Apple Pencil. The signature is kept as one SVG path in a
// 600×200 box (smoothed with midpoint curves), which the server checks, stores and
// turns into the picture in the emailed copy (api/_lib/package-agreement.ts).

const W = 600;
const H = 200;
type Pt = [number, number];

const r1 = (n: number) => Math.round(n * 10) / 10;

function strokesToPath(strokes: Pt[][]) {
  return strokes
    .filter((s) => s.length)
    .map((s) => {
      if (s.length === 1) return `M ${r1(s[0][0])} ${r1(s[0][1])} L ${r1(s[0][0] + 0.5)} ${r1(s[0][1] + 0.5)}`;
      let d = `M ${r1(s[0][0])} ${r1(s[0][1])}`;
      for (let i = 1; i < s.length - 1; i++) {
        const mx = (s[i][0] + s[i + 1][0]) / 2;
        const my = (s[i][1] + s[i + 1][1]) / 2;
        d += ` Q ${r1(s[i][0])} ${r1(s[i][1])} ${r1(mx)} ${r1(my)}`;
      }
      const last = s[s.length - 1];
      return `${d} L ${r1(last[0])} ${r1(last[1])}`;
    })
    .join(" ");
}

export default function SignaturePad({
  onChange,
  ink = "#000727",
  disabled = false,
  line = true,
  hint = "Sign here",
}: {
  onChange: (path: string) => void;
  ink?: string;
  disabled?: boolean;
  /** Its own signature line; off when a name field below is the line. */
  line?: boolean;
  hint?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Pt[][]>([]);
  const drawing = useRef(false);
  const [empty, setEmpty] = useState(true);

  const redraw = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const scale = c.width / W;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink;
    ctx.stroke(new Path2D(strokesToPath(strokes.current) || "M 0 0"));
  }, [ink]);

  // Sharp on Retina: the canvas is drawn at the device's pixel density.
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const fit = () => {
      const w = c.clientWidth;
      c.width = Math.round(w * (window.devicePixelRatio || 1));
      c.height = Math.round((w * H) / W * (window.devicePixelRatio || 1));
      redraw();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    return () => ro.disconnect();
  }, [redraw]);

  const at = (e: React.PointerEvent<HTMLCanvasElement>): Pt => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.preventDefault();
    // Nothing else should be taking handwriting while they sign (iPad Scribble).
    (document.activeElement as HTMLElement | null)?.blur?.();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    strokes.current.push([at(e)]);
    redraw();
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    e.preventDefault();
    const s = strokes.current[strokes.current.length - 1];
    // Pencil sends many points between frames; keep them all for a smooth line.
    const events = typeof e.nativeEvent.getCoalescedEvents === "function" ? e.nativeEvent.getCoalescedEvents() : [e.nativeEvent];
    const r = e.currentTarget.getBoundingClientRect();
    for (const ev of events) {
      const p: Pt = [((ev.clientX - r.left) / r.width) * W, ((ev.clientY - r.top) / r.height) * H];
      const prev = s[s.length - 1];
      if (Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 1.2) s.push(p);
    }
    redraw();
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    const path = strokesToPath(strokes.current);
    setEmpty(!path);
    onChange(path);
  };
  const clear = () => {
    strokes.current = [];
    setEmpty(true);
    onChange("");
    redraw();
  };

  return (
    <div className="pk-sigpad">
      <canvas
        ref={canvas}
        className="pk-sigpad__canvas"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        aria-label="Sign here with your finger or Apple Pencil"
        role="img"
      />
      {line ? <div className="pk-sigpad__line" aria-hidden /> : null}
      {empty && hint ? (
        <p className="pk-sigpad__hint" aria-hidden>
          {hint}
        </p>
      ) : null}
      {!empty && !disabled ? (
        <button type="button" className="pk-sigpad__clear" onClick={clear}>
          Clear
        </button>
      ) : null}
    </div>
  );
}
