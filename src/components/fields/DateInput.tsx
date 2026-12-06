import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

// <input type="date"> that says "Pick a date" until a date is really set. An empty date box in
// Safari shows today's date, faded, which reads as already chosen; and a half-typed date counts as
// empty. So while empty (and not being edited) the box hides the browser's ghost digits and shows our
// own label instead; the calendar picker and typing work as usual.
export default function DateInput({
  value,
  onChange,
  placeholder = "Pick a date",
  style,
  className,
  ...rest
}: {
  value: string;
  onChange: (iso: string) => void;
  placeholder?: string;
  style?: CSSProperties;
  className?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [look, setLook] = useState({ inset: 12, font: "inherit" });
  useLayoutEffect(() => {
    if (!ref.current) return;
    const cs = getComputedStyle(ref.current);
    setLook({ inset: (parseFloat(cs.paddingLeft) || 12) + (parseFloat(cs.borderLeftWidth) || 0), font: `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}` });
  }, []);
  const empty = !value;
  return (
    <span style={{ position: "relative", display: "block", width: style?.width ?? "100%", marginTop: style?.marginTop }}>
      <input
        ref={ref}
        type="date"
        className={`${className ?? ""}${empty && !focused ? " rs-date-empty" : ""}`}
        style={{ ...style, marginTop: undefined }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...rest}
      />
      {empty && !focused ? (
        <span aria-hidden style={{ position: "absolute", top: 0, bottom: 0, left: look.inset, display: "flex", alignItems: "center", pointerEvents: "none", color: "rgba(0,7,39,0.45)", font: look.font }}>
          {placeholder}
        </span>
      ) : null}
    </span>
  );
}
