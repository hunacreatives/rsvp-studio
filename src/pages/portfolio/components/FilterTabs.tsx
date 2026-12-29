import { useEffect, useRef } from "react";

/**
 * Category tabs shared by /collections and /portfolio.
 * Phones: one sideways-scrolling row of 44px pills (with an edge fade hinting
 * there's more). sm and up: centred text tabs, the chosen one in dark ink, the rest grey.
 */
export default function FilterTabs<T extends string>({
  options,
  value,
  onChange,
  label,
  className = "",
  rowClassName = "",
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  /** extra classes for the outer wrapper, and for the row of tabs (e.g. a left-aligned toolbar) */
  className?: string;
  rowClassName?: string;
}) {
  const rowRef = useRef<HTMLDivElement | null>(null);

  // Keep the active pill visible on phones (e.g. arriving via /portfolio#stationery).
  useEffect(() => {
    const row = rowRef.current;
    const active = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !active || row.scrollWidth <= row.clientWidth) return;
    const target = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
  }, [value]);

  return (
    <div className={`relative -mx-6 sm:mx-0 ${className}`}>
      <div
        ref={rowRef}
        role="group"
        aria-label={label}
        className={`flex snap-x gap-2 overflow-x-auto scroll-px-6 px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:justify-center sm:gap-x-11 sm:gap-y-3 lg:gap-x-14 sm:overflow-visible sm:px-0 ${rowClassName}`}
      >
        {options.map((o) => {
          const active = value === o;
          return (
            <button
              key={o}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(o)}
              className={`min-h-[44px] shrink-0 snap-start whitespace-nowrap rounded-full border px-4 text-[14px] font-normal tracking-small transition-colors sm:min-h-0 sm:rounded-none sm:border-0 sm:px-0 sm:text-[14px] ${
                active
                  ? "border-[var(--ink)] bg-[var(--ink)] text-white sm:bg-transparent sm:text-[var(--ink)]"
                  : "border-[var(--line)] bg-white text-[var(--slate)] hover:text-[var(--ink)] sm:border-transparent sm:bg-transparent"
              }`}
            >
              {o}
            </button>
          );
        })}
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[var(--tab-fade,var(--warm-white))] sm:hidden"
      />
    </div>
  );
}
