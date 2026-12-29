import { useEffect, useRef, useState } from "react";
import FilterTabs from "./FilterTabs";

export type Sort = "newest" | "oldest" | "az" | "za";
const SORTS: { value: Sort; label: string }[] = [
  { value: "newest", label: "Newest" }, // by the date each was added
  { value: "oldest", label: "Oldest" },
  { value: "az", label: "Name A–Z" },
  { value: "za", label: "Name Z–A" },
];

/**
 * The toolbar shared by /portfolio, /collections and /build: tabs, search and sort in one row, as
 * apple.com's store pages. On wide screens the tabs are on the left and search and sort on the right;
 * narrower, the tabs are centred with search and sort under them. A hairline closes it off from the
 * cards. Phones: the search across, sort under it.
 */
export default function Toolbar<T extends string, M extends string = Sort>({
  options,
  value,
  onChange,
  label,
  query,
  onQuery,
  sort,
  onSort,
  menu,
  compact = false,
  count,
  noun,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  query: string;
  onQuery: (q: string) => void;
  sort?: Sort;
  onSort?: (s: Sort) => void;
  /** another choice in the sort control's place, in the same look ("Show All") */
  menu?: { label: string; aria: string; options: { value: M; label: string }[]; value: M; onChange: (v: M) => void };
  /** many tabs: closer together, with a shorter search, so it all stays on one row */
  compact?: boolean;
  /** how many are shown, for screen readers */
  count: number;
  /** what the list holds, singular ("project") */
  noun: string;
}) {
  return (
    <div className="border-b border-[var(--line)] pb-6 sm:pb-8 xl:flex xl:items-center xl:justify-between xl:gap-8 xl:pb-6">
    <FilterTabs
      options={options}
      value={value}
      onChange={onChange}
      label={label}
      className="xl:min-w-0"
      rowClassName={compact ? "sm:gap-x-7 lg:gap-x-8 xl:justify-start xl:gap-x-6" : "xl:justify-start xl:gap-x-9"}
    />

    <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 sm:mt-8 sm:flex-nowrap sm:justify-center xl:mt-0 xl:shrink-0">
      {/* the count is for screen readers only, announced as a search narrows the list */}
      <p className="sr-only" aria-live="polite">
        {count} {count === 1 ? noun : `${noun}s`}
      </p>
      <label className={`group/search relative order-1 w-full sm:order-2 sm:w-[260px] ${compact ? "xl:w-[180px]" : ""}`}>
        <span className="sr-only">{`Search ${noun}s`}</span>
        <i className="ri-search-line pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-[var(--slate)]" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onQuery("")}
          placeholder={`Search ${noun}s`}
          enterKeyHint="search"
          className="own-focus-ring h-10 w-full rounded-full border border-transparent bg-[#efefe8] pl-10 pr-10 text-[16px] tracking-small text-[var(--ink)] outline-none transition-[background-color,border-color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] placeholder:text-[var(--slate)] [@media(hover:hover)]:hover:bg-[#e9e9e1] focus:border-[#dcdcd3] focus:bg-white sm:h-9 sm:text-[13px] [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={() => onQuery("")}
            aria-label="Clear search"
            className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-[#a1a1aa] transition-colors [@media(hover:hover)]:hover:text-[var(--slate)]"
          >
            <i className="ri-close-circle-fill text-[17px]" aria-hidden />
          </button>
        ) : null}
      </label>
      {sort && onSort ? <PickMenu label="Sort by" aria={`Sort ${noun}s`} options={SORTS} value={sort} onChange={onSort} /> : null}
      {menu ? <PickMenu {...menu} /> : null}
    </div>
    </div>
  );
}

/**
 * apple.com's sort control: quiet text ("Sort by Newest") with a chevron that opens a small
 * rounded menu, the current choice ticked. Closes on a choice, Esc or a click outside; opens and
 * closes on Apple's ease.
 */
function PickMenu<V extends string>({ label, aria, options, value, onChange }: { label: string; aria: string; options: { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const current = options.find((o) => o.value === value)!;
  return (
    <div ref={box} className="relative order-3 mx-auto shrink-0 sm:mx-0">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-10 items-center gap-1 rounded-full px-2 text-[13px] leading-none tracking-small text-[var(--ink)] transition-colors sm:h-9 [@media(hover:hover)]:hover:text-[var(--acc-blue)]"
      >
        <span className="text-[var(--slate)]">{label}</span> {current.label}
        <i className={`ri-arrow-down-s-line text-[16px] text-[var(--slate)] transition-transform duration-300 ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      <div
        role="menu"
        aria-label={aria}
        className={`absolute right-0 top-full z-30 mt-2 w-48 origin-top-right rounded-[14px] bg-white/95 p-1.5 shadow-[0_18px_50px_-18px_rgba(0,7,39,0.35)] ring-1 ring-black/[0.06] backdrop-blur-xl transition-[opacity,transform,visibility] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
          open ? "visible scale-100 opacity-100" : "invisible scale-[0.96] opacity-0"
        }`}
      >
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="menuitemradio"
            aria-checked={o.value === value}
            tabIndex={open ? 0 : -1}
            onClick={() => { onChange(o.value); setOpen(false); button.current?.focus(); }}
            className="flex w-full items-center justify-between rounded-[9px] min-h-9 px-3 py-2 text-left text-[12px] leading-caption tracking-caption text-[var(--ink)] transition-colors [@media(hover:hover)]:hover:bg-[#f1f1ec]"
          >
            {o.label}
            {o.value === value ? <i className="ri-check-line text-[14px] text-[var(--acc-blue)]" aria-hidden /> : null}
          </button>
        ))}
      </div>
    </div>
  );
}
