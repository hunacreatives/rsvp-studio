/** The design's two colours for its buttons and small headings (styles.ts: .us-rose is the pink). */
const COLORS = [
  ["", "Red", "#b8443c"],
  ["rose", "Pink", "#c2376b"],
] as const;

/**
 * "Red" or "Pink", for the host in the builder and to try on the sample; never on a client's page.
 *  - `edit`: in the builder, each button sets the field (data-site-set).
 *  - `onTry`: on the sample, the colour being tried (nothing is saved).
 */
export default function ColorPicker({ value, edit = false, onTry, className = "" }: { value: string; edit?: boolean; onTry?: (value: string) => void; className?: string }) {
  return (
    <div className={`us-pick ${className}`} role="group" aria-label="Color" data-no-swim>
      {COLORS.map(([v, label, color]) => (
        <button key={label} type="button" aria-pressed={value === v} {...(edit ? { "data-site-set": `custom.color=${v}` } : { onClick: () => onTry?.(v) })}>
          <i style={{ background: color }} aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}
