import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

// Bunot's own confirm / rename sheet, in place of window.confirm and window.prompt: the in-app
// browsers of Messenger and Facebook (where organizers open their links) often don't show those,
// so "Remove" or "Rename" did nothing there. `ask` returns true / the typed text, or null.

type Q = {
  title: string;
  body?: string;
  ok: string;
  /** the other button (default "Cancel"); it answers null, like tapping outside */
  cancel?: string;
  danger?: boolean;
  input?: string;
  /** read-only text to copy by hand (the clipboard was refused) */
  text?: string;
  /** something to look over before answering (the names about to be drawn); scrolls when long */
  node?: ReactNode;
};

export function useAsk() {
  const [q, setQ] = useState<Q | null>(null);
  const done = useRef<(v: string | true | null) => void>(() => {});
  const ask = useCallback(
    (question: Q) =>
      new Promise<string | true | null>((resolve) => {
        done.current = resolve;
        setQ(question);
      }),
    [],
  );
  const close = (v: string | true | null) => {
    setQ(null);
    done.current(v);
  };
  return { ask, sheet: q ? <Sheet q={q} close={close} /> : null };
}

function Sheet({ q, close }: { q: Q; close: (v: string | true | null) => void }) {
  const [text, setText] = useState(q.input ?? "");
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    box.current?.focus();
    box.current?.select();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close(null);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const ok = () => (q.input !== undefined ? text.trim() && close(text.trim()) : close(true));
  return (
    <div className="fixed inset-0 z-[60] grid items-end bg-[rgba(0,7,39,.4)] p-4 sm:place-items-center" onClick={() => close(null)}>
      <form
        role="dialog"
        aria-modal
        aria-label={q.title}
        className="w-full max-w-[420px] justify-self-center rounded-3xl bg-[var(--white,#fffff9)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          ok();
        }}
      >
        <h2 className="font-display text-[20px] font-semibold text-[var(--ink)]">{q.title}</h2>
        {q.body ? <p className="mt-2 text-[15px] leading-relaxed text-[var(--slate)]">{q.body}</p> : null}
        {q.node ? <div className="mt-4 max-h-[46vh] overflow-y-auto">{q.node}</div> : null}
        {q.text !== undefined ? <textarea className="bn-textarea mt-4 w-full" rows={5} readOnly value={q.text} onFocus={(e) => e.currentTarget.select()} autoFocus aria-label="Text to copy" /> : null}
        {q.input !== undefined ? <input ref={box} className="bn-input mt-4 w-full" value={text} maxLength={60} onChange={(e) => setText(e.target.value)} aria-label={q.title} /> : null}
        <div className="mt-5 flex justify-end gap-2">
          {q.text === undefined ? (
            <button type="button" className="min-h-11 rounded-full border border-[var(--line)] px-5 text-[15px] font-medium text-[var(--ink)]" onClick={() => close(null)}>
              {q.cancel ?? "Cancel"}
            </button>
          ) : null}
          <button type="submit" className={`min-h-11 rounded-full px-5 text-[15px] font-medium text-white ${q.danger ? "bg-[#c2412d]" : "bg-[var(--ink)]"}`} disabled={q.input !== undefined && !text.trim()}>
            {q.ok}
          </button>
        </div>
      </form>
    </div>
  );
}
