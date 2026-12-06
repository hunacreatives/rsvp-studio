import type { CSSProperties } from "react";

// A time as a dropdown of 15-minute slots ("7:30 PM"), not <input type="time">. Safari's time box
// shows faded placeholder digits for every part not typed yet, and the browser keeps the value empty
// until all parts are filled, so "08:30 PM" on screen could be nothing at all. A select always holds
// exactly what it shows, opens the phone's own picker wheel, and jumps as you type ("7" → 7:00).
// A saved time that isn't on the 15-minute grid stays in the list.
// Value: "HH:mm" (24-hour) or "" for none.

export function clockLabel(hhmm: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

const SLOTS = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`);

export default function TimeSelect({
  value,
  onChange,
  emptyLabel = "Pick a time",
  style,
  className,
  disabled,
  id,
  "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (hhmm: string) => void;
  /** The first option, for no time ("No end time", "No start time"). */
  emptyLabel?: string;
  style?: CSSProperties;
  className?: string;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
}) {
  const slots = value && !SLOTS.includes(value) ? [...SLOTS, value].sort() : SLOTS;
  return (
    <select id={id} aria-label={ariaLabel} className={className} style={{ ...style, color: value ? undefined : "rgba(0,7,39,0.45)" }} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{emptyLabel}</option>
      {slots.map((s) => (
        <option key={s} value={s} style={{ color: "#000727" }}>
          {clockLabel(s)}
        </option>
      ))}
    </select>
  );
}
