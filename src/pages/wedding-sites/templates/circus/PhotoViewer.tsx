import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { SKY_DOTS } from "./styles";

/** One photo in the viewer: the whole picture (never cropped), its caption and its description. */
export interface ViewerItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  text?: string;
  /** the samples' painting, set on the sky rather than filling the card */
  art?: boolean;
}

/**
 * A photo opened from its ring, over the invitation, which blurs behind it. A native modal dialog, so
 * it fills the window (not the phone it's shown in on a computer), keeps the focus, and gives it back
 * to the ring. Closes on the cross, a tap outside or Esc; the arrows, the arrow keys or a swipe go on
 * to the next month.
 */
export default function PhotoViewer({ items, index, onIndex, onClose, scroller }: { items: ViewerItem[]; index: number; onIndex: (i: number) => void; onClose: () => void; scroller: RefObject<HTMLElement | null> }) {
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
      className="ck-view"
      aria-label={item.title || "Photo"}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (!ref.current?.open) onClose();
      }}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest(".ck-view__card,.ck-view__nav")) onClose();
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
      <div className="ck-view__in">
        <button type="button" className="ck-view__btn ck-view__x" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <figure className="ck-view__card">
          <div key={item.id} className={`ck-view__pic${item.art ? " ck-view__pic--art" : ""}`}>
            <img src={item.src} alt={item.alt} decoding="async" />
          </div>
          <figcaption aria-live="polite">
            {item.title ? <p className="ck-view__title">{item.title}</p> : null}
            {item.text ? <p className="ck-view__text">{item.text}</p> : null}
          </figcaption>
        </figure>
        {items.length > 1 ? (
          <div className="ck-view__nav">
            <button type="button" className="ck-view__btn" aria-label="Previous photo" onClick={() => go(-1)}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M14.5 5.5L8 12l6.5 6.5" />
              </svg>
            </button>
            <span>
              {index + 1} of {items.length}
            </span>
            <button type="button" className="ck-view__btn" aria-label="Next photo" onClick={() => go(1)}>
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
.ck-view{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden;color:var(--ck-text);
  background:rgba(58,34,28,.5);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);animation:ck-view-in .28s ease both;}
.ck-view::backdrop{background:none;}
.ck-view:focus{outline:none;}
.ck-view__in{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:calc(68px + env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));}
.ck-view__card{position:relative;margin:0;min-height:0;max-width:min(100%,680px);min-width:min(100%,300px);display:flex;flex-direction:column;padding:12px;border-radius:24px;background:#fcf8ef;box-shadow:0 30px 80px -24px rgba(40,18,12,.65);animation:ck-view-up .36s cubic-bezier(.2,.8,.2,1) both;}
.ck-view__pic{min-height:0;display:flex;justify-content:center;border-radius:14px;overflow:hidden;animation:ck-view-in .3s ease both;}
.ck-view__pic img{display:block;max-width:100%;width:auto;height:auto;max-height:calc(100vh - 348px);max-height:calc(100dvh - 348px);min-height:0;object-fit:contain;border-radius:14px;}
.ck-view__pic--art{width:min(76vw,440px,calc(100vh - 348px));aspect-ratio:1;align-items:center;margin:0 auto;background:url("${SKY_DOTS}") 0 0/40px 40px,linear-gradient(#c3d9e8,#e0edf1);}
.ck-view__pic--art img{width:66%;height:66%;border-radius:0;}
.ck-view figcaption{flex:none;width:0;min-width:100%;max-height:180px;overflow-y:auto;padding:16px 12px 8px;text-align:center;}
.ck-view__title{margin:0;font:400 25px/1.15 var(--ck-hand);color:var(--ck-red-dp);text-wrap:balance;overflow-wrap:anywhere;}
.ck-view__text{margin:7px auto 0;max-width:32em;font:400 16px/1.45 var(--ck-body);text-wrap:balance;white-space:pre-line;overflow-wrap:anywhere;}
.ck-view__nav{flex:none;display:flex;align-items:center;gap:14px;font:500 15px/1 var(--ck-body);color:#fff;font-variant-numeric:tabular-nums;}
.ck-view__nav span{min-width:4.6em;text-align:center;}
.ck-view__btn{flex:none;display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:#fcf8ef;color:var(--ck-red-dp);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color .2s ease;}
.ck-view__btn svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}
.ck-view__btn:focus-visible{outline:3px solid #f0c76c;outline-offset:2px;}
.ck-view__x{position:absolute;right:16px;top:calc(12px + env(safe-area-inset-top));z-index:1;box-shadow:0 4px 14px -4px rgba(60,30,20,.5);}
@media (hover:hover){.ck-view__btn:hover{background:#f5e7cd;}}
@keyframes ck-view-in{from{opacity:0;}}
@keyframes ck-view-up{from{opacity:0;transform:translateY(14px) scale(.96);}}
@media (prefers-reduced-motion:reduce){.ck-view,.ck-view *{animation:none !important;}}
`;
