import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

// A "⋯" button that opens a short list of less-used actions (Guests: Export CSV, Message your
// guests, Seating plan), so a toolbar keeps one primary button. Closes on a pick, a click outside,
// or Escape.

export type MoreItem = { label: string; icon: string; note?: ReactNode } & ({ onClick: () => void } | { to: string });

export default function MoreMenu({ items, label = "More actions" }: { items: MoreItem[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  if (!items.length) return null;
  const row = "flex w-full items-start gap-3 px-4 py-3 text-left text-[14.5px] text-[var(--ink)] hover:bg-[rgba(0,7,39,0.04)]";
  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full border border-[var(--ink)] bg-white text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-white md:h-[38px] md:w-[38px]"
      >
        <i className="ri-more-fill text-[18px]" aria-hidden />
      </button>
      {open ? (
        <div id={id} role="menu" className="absolute right-0 top-[calc(100%+8px)] z-30 w-[260px] overflow-hidden rounded-2xl bg-white py-1 shadow-[0_12px_40px_rgba(0,7,39,0.16)]" style={{ border: "1px solid var(--line)" }}>
          {items.map((it) => {
            const inner = (
              <>
                <i className={`${it.icon} mt-[2px] text-[16px] text-[var(--slate)]`} aria-hidden />
                <span className="min-w-0">
                  {it.label}
                  {it.note ? <span className="block text-[12.5px] text-[var(--slate)]">{it.note}</span> : null}
                </span>
              </>
            );
            return "to" in it ? (
              <Link key={it.label} role="menuitem" to={it.to} className={row} onClick={() => setOpen(false)}>
                {inner}
              </Link>
            ) : (
              <button
                key={it.label}
                type="button"
                role="menuitem"
                className={row}
                onClick={() => {
                  setOpen(false);
                  it.onClick();
                }}
              >
                {inner}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
