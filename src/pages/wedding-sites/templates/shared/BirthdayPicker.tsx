import type { CSSProperties } from "react";
import { MAX_AGE } from "./birthday";

/**
 * "First birthday" or "Older birthday" (and how old), under a children's design's photos, where the
 * difference shows: for the host in the builder, and to try on the sample. A design never renders it
 * on a client's page.
 *  - `edit`: in the builder, the fields each choice sets (data-site-set).
 *  - `onTry`: on the sample, the age being tried (nothing is saved).
 *  - `other`: also offer "Other", for a party that isn't a birthday (age 0: photos without ages).
 *  - `style`: the design's look, as --bp-paper, --bp-ink, --bp-accent, --bp-line and --bp-font.
 */
export default function BirthdayPicker({ age, edit, onTry, other = false, style }: { age: number; edit?: (age: number) => string; onTry?: (age: number) => void; other?: boolean; style: CSSProperties }) {
  const pick = (n: number) => (edit ? { "data-site-set": edit(n) } : { onClick: () => onTry?.(n) });
  return (
    <div className="bday" role="group" aria-label="Which birthday is it?" style={style}>
      <style>{CSS}</style>
      <p className="bday__q">Which birthday is it?</p>
      <div className="bday__row">
        <button type="button" aria-pressed={age === 1} {...pick(1)}>
          First birthday
        </button>
        <button type="button" aria-pressed={age > 1} {...pick(age > 1 ? age : 6)}>
          Older birthday
        </button>
        {other ? (
          <button type="button" aria-pressed={age === 0} title="Not a birthday: photos without ages" {...pick(0)}>
            Other
          </button>
        ) : null}
      </div>
      {age > 1 ? (
        <div className="bday__age">
          <button type="button" aria-label="One year younger" disabled={age <= 2} {...pick(Math.max(2, age - 1))}>
            −
          </button>
          <span aria-live="polite">Turning {age}</span>
          <button type="button" aria-label="One year older" disabled={age >= MAX_AGE} {...pick(Math.min(MAX_AGE, age + 1))}>
            +
          </button>
        </div>
      ) : null}
    </div>
  );
}

const CSS = `
.bday{margin:28px auto 0;text-align:center;}
.bday__q{margin:0 0 7px;font:500 12.5px/1.3 var(--bp-font);color:var(--bp-ink);}
.bday__row{display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:var(--bp-paper);box-shadow:inset 0 0 0 1px var(--bp-line);}
.bday button{position:relative;min-height:28px;padding:0 12px;border:0;border-radius:999px;background:none;color:var(--bp-accent);font:500 12.5px/1 var(--bp-font);white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color .2s ease,color .2s ease;}
/* small to look at, still a full finger to tap */
.bday button::after{content:"";position:absolute;inset:-8px 0;}
.bday button[aria-pressed="true"]{background:var(--bp-accent);color:#fff;}
.bday button:focus-visible{outline:2px solid var(--bp-ink);outline-offset:2px;}
.bday__age{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:9px;font:600 13.5px/1 var(--bp-font);color:var(--bp-ink);}
.bday__age span{min-width:6em;}
.bday__age button{width:28px;padding:0;background:var(--bp-paper);font-size:16px;box-shadow:inset 0 0 0 1px var(--bp-line);}
.bday__age button::after{inset:-3px -8px -13px;}
.bday__age button:disabled{opacity:.4;cursor:default;}
`;
