import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";

/** One photo in the viewer: the whole picture (never cropped), its caption and its description. */
export interface ViewerItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  text?: string;
  /** the samples' painting, set on the design's own ground rather than filling the card */
  art?: boolean;
}

/**
 * A photo opened from its ring, over the invitation, which blurs behind it. A native modal dialog, so
 * it fills the window (not the phone it's shown in on a computer), keeps the focus, and gives it back
 * to the ring. Closes on the cross, a tap outside or Esc; the arrows, the arrow keys or a swipe go on
 * to the next photo. `style` is the design's look: --pv-veil (over the blurred page), --pv-paper,
 * --pv-art (behind a sample's painting), --pv-accent, --pv-text, --pv-title and --pv-body (font shorthands).
 */
export default function PhotoViewer({ items, index, onIndex, onClose, scroller, style }: { items: ViewerItem[]; index: number; onIndex: (i: number) => void; onClose: () => void; scroller: RefObject<HTMLElement | null>; style: CSSProperties }) {
  const ref = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const item = items[index];
  const go = (d: number) => onIndex((index + d + items.length) % items.length);

  useLayoutEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  // the page behind stays where it is
  useEffect(() => {
    const box = scroller.current && getComputedStyle(scroller.current).overflowY === "auto" ? scroller.current : document.documentElement;
    const prev = box.style.overflow;
    box.style.overflow = "hidden";
    return () => {
      box.style.overflow = prev;
    };
  }, [scroller]);

  if (!item) return null;
  return (
    <dialog
      ref={ref}
      className="pv"
      style={style}
      aria-label={item.title || "Photo"}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (!ref.current?.open) onClose();
      }}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest(".pv__card,.pv__nav")) onClose();
      }}
      onKeyDown={(e) => {
        if (items.length < 2) return;
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      onTouchStart={(e) => {
        touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
      }}
      onTouchEnd={(e) => {
        const from = touch.current;
        touch.current = null;
        if (!from || items.length < 2) return;
        const dx = e.changedTouches[0].clientX - from.x;
        const dy = e.changedTouches[0].clientY - from.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) go(dx < 0 ? 1 : -1);
      }}
    >
      <style>{CSS}</style>
      <div className="pv__in">
        <button type="button" className="pv__btn pv__x" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <figure className="pv__card">
          <div key={item.id} className={`pv__pic${item.art ? " pv__pic--art" : ""}`}>
            <img src={item.src} alt={item.alt} decoding="async" />
          </div>
          {item.title || item.text ? <figcaption aria-live="polite">
            {item.title ? <p className="pv__title">{item.title}</p> : null}
            {item.text ? <p className="pv__text">{item.text}</p> : null}
          </figcaption> : null}
        </figure>
        {items.length > 1 ? (
          <div className="pv__nav">
            <button type="button" className="pv__btn" aria-label="Previous photo" onClick={() => go(-1)}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M14.5 5.5L8 12l6.5 6.5" />
              </svg>
            </button>
            <span>
              {index + 1} of {items.length}
            </span>
            <button type="button" className="pv__btn" aria-label="Next photo" onClick={() => go(1)}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M9.5 5.5L16 12l-6.5 6.5" />
              </svg>
            </button>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}

// Its own sheet: sizes go by the window, not by the invitation's column (styles.ts).
const CSS = `
.pv{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden;color:var(--pv-text);
  background:var(--pv-veil);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);animation:pv-in .28s ease both;}
.pv::backdrop{background:none;}
.pv:focus{outline:none;}
.pv__in{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:calc(68px + env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));}
.pv__card{position:relative;margin:0;min-height:0;max-width:min(100%,680px);min-width:min(100%,300px);display:flex;flex-direction:column;padding:12px;border-radius:24px;background:var(--pv-paper);box-shadow:0 30px 80px -24px rgba(20,20,28,.6);animation:pv-up .36s cubic-bezier(.2,.8,.2,1) both;}
.pv__pic{min-height:0;display:flex;justify-content:center;border-radius:14px;overflow:hidden;animation:pv-in .3s ease both;}
.pv__pic img{display:block;max-width:100%;width:auto;height:auto;max-height:calc(100vh - 348px);max-height:calc(100dvh - 348px);min-height:0;object-fit:contain;border-radius:14px;}
.pv__pic--art{width:min(76vw,440px,calc(100vh - 348px));aspect-ratio:1;align-items:center;margin:0 auto;background:var(--pv-art);}
.pv__pic--art img{width:66%;height:66%;border-radius:0;}
.pv figcaption{flex:none;width:0;min-width:100%;max-height:180px;overflow-y:auto;padding:16px 12px 8px;text-align:center;}
.pv__title{margin:0;font:var(--pv-title);color:var(--pv-accent);text-wrap:balance;overflow-wrap:anywhere;}
.pv__text{margin:7px auto 0;max-width:32em;font:var(--pv-body);text-wrap:balance;white-space:pre-line;overflow-wrap:anywhere;}
.pv__nav{flex:none;display:flex;align-items:center;gap:14px;font:var(--pv-body);line-height:1;color:#fff;font-variant-numeric:tabular-nums;}
.pv__nav span{min-width:4.6em;text-align:center;}
.pv__btn{flex:none;display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:var(--pv-paper);color:var(--pv-accent);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color .2s ease;}
.pv__btn svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}
.pv__btn:focus-visible{outline:3px solid #fff;outline-offset:2px;}
.pv__x{position:absolute;right:16px;top:calc(12px + env(safe-area-inset-top));z-index:1;box-shadow:0 4px 14px -4px rgba(20,20,28,.45);}
@media (hover:hover){.pv__btn:hover{background:color-mix(in srgb,var(--pv-paper) 86%,var(--pv-accent));}}
@keyframes pv-in{from{opacity:0;}}
@keyframes pv-up{from{opacity:0;transform:translateY(14px) scale(.96);}}
@media (prefers-reduced-motion:reduce){.pv,.pv *{animation:none !important;}}
`;
