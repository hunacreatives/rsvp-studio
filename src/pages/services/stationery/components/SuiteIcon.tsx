import type { ReactNode } from "react";

// One small line icon for each thing in a suite: the envelope, a plain card, a lined card, the
// serif M of a monogram, a brush… all thin ink lines on the same 20px square.
const card = <rect x="4.5" y="2.5" width="11" height="15" />;
const ICONS: Record<string, ReactNode> = {
  envelope: (
    <>
      <rect x="2" y="4.5" width="16" height="11.5" />
      <path d="M2 4.5l8 6.5 8-6.5M2 16l5.9-6.7M18 16l-5.9-6.7" />
    </>
  ),
  card,
  lines: (
    <>
      {card}
      <path d="M7 6h6M7 8.7h6M7 11.3h6M7 14h6" />
    </>
  ),
  map: (
    <>
      <path d="M10 17.8c3.4-3.9 5.2-6.8 5.2-9.4a5.2 5.2 0 0 0-10.4 0c0 2.6 1.8 5.5 5.2 9.4z" />
      <circle cx="10" cy="8.3" r="1.9" />
    </>
  ),
  reply: (
    <>
      <rect x="2" y="4.5" width="16" height="11.5" />
      <path d="M6.6 10.4l2.4 2.4 4.6-5" />
    </>
  ),
  date: (
    <>
      <rect x="3" y="4.2" width="14" height="13" />
      <path d="M3 8.2h14M6.8 2.4v3.4M13.2 2.4v3.4" />
    </>
  ),
  menu: (
    <>
      <rect x="3.2" y="2.5" width="9.3" height="12.6" />
      <path d="M12.5 5h4.3v12.5H7.5v-2.4M5.8 6h4.1M5.8 8.7h4.1M5.8 11.4h4.1" />
    </>
  ),
  heart: (
    <>
      <rect x="2" y="4" width="16" height="12.5" />
      <path d="M10 13.4c-2.2-1.5-3.3-2.7-3.3-4a1.7 1.7 0 0 1 3.3-.7 1.7 1.7 0 0 1 3.3.7c0 1.3-1.1 2.5-3.3 4z" />
    </>
  ),
  brush: (
    <>
      <path d="M17.4 2.4c-3.3 1.9-6.5 4.9-8.7 8.3l1.9 1.8c3.2-2.6 5.6-6.2 6.8-10.1z" />
      <path d="M8.7 10.7c-1.9-.2-3.2.9-3.6 2.7-.3 1.500-1 2.600-2.500 3.400 3.400.8 7.300-.2 8-4.300" />
    </>
  ),
};

/** Which icon a line in "Includes" gets, from its words. */
const iconFor = (item: string) => {
  const t = item.toLowerCase();
  if (t.includes("save the date")) return "date";
  if (t.includes("rsvp")) return "reply";
  if (t.includes("thank")) return "heart";
  if (t.includes("map")) return "map";
  if (t.includes("illustration")) return "brush";
  if (t.includes("day-of")) return "menu";
  if (t.includes("details")) return "lines";
  if (t.includes("invitation")) return "envelope";
  return "card";
};

export default function SuiteIcon({ item }: { item: string }) {
  if (/monogram/i.test(item)) {
    return (
      <span aria-hidden className="grid h-[18px] w-[18px] shrink-0 place-items-center font-display text-[15.5px] font-normal leading-none">
        M
      </span>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="0.8" strokeLinejoin="round" strokeLinecap="round">
      {ICONS[iconFor(item)]}
    </svg>
  );
}
