// An iOS-style sheet: it slides up on the iOS spring, closes by sliding back down (the X, a tap on
// the dimmed page when `dismissable`, or dragging it down from the top or the grabber), and follows
// the finger while it's dragged (from the grab strip at the top, so the sheet itself still scrolls). The sheets' own buttons can still call onClose directly.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

export default function Sheet({
  label,
  onClose,
  dismissable = true,
  maxWidth,
  children,
}: {
  label: string;
  onClose: () => void;
  /** a tap on the dimmed page and a drag down close it */
  dismissable?: boolean;
  maxWidth?: number;
  children: ReactNode;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  // a second, impatient tap on the button that opened it lands on the dimmed page: not a close
  const openedAt = useRef(performance.now());
  const drag = useRef<{ y0: number; t0: number; dy: number; id: number } | null>(null);

  const close = () => {
    if (closing) return;
    // a message half written: the X and Escape ask first (tapping the page or dragging just don't close)
    if (!dismissable && !window.confirm("Close it? What you wrote won't be kept.")) return;
    setClosing(true);
    window.setTimeout(onClose, 300);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onDown = (e: React.PointerEvent) => {
    if (!dismissable || !sheet.current) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    drag.current = { y0: e.clientY, t0: performance.now(), dy: 0, id: e.pointerId };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = sheet.current;
    if (!d || !el || e.pointerId !== d.id) return;
    d.dy = Math.max(0, e.clientY - d.y0);
    if (d.dy > 4) {
      el.classList.add("is-dragging");
      el.style.transform = `translateY(${d.dy}px)`;
    }
  };
  const onUp = () => {
    const d = drag.current;
    const el = sheet.current;
    drag.current = null;
    if (!d || !el) return;
    el.classList.remove("is-dragging");
    const speed = d.dy / Math.max(1, performance.now() - d.t0);
    if (d.dy > 120 || (d.dy > 30 && speed > 0.6)) close();
    else el.style.transform = "";
  };

  return (
    <div className={`pk-scrim${closing ? " is-closing" : ""}`} onClick={dismissable ? () => performance.now() - openedAt.current > 600 && close() : undefined} role="presentation">
      <div
        ref={sheet}
        className="pk-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        style={maxWidth ? { maxWidth } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        {/* the grab strip along the top: drag it down to close */}
        <div className="pk-grab" aria-hidden="true" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
        <button className="pk-iconbtn pk-sheet-x" onClick={close} aria-label="Close">
          <X size={18} />
        </button>
        {children}
      </div>
    </div>
  );
}
