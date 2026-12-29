import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { FaqTable } from "@/pages/faqs/faq-data";

const ANSWER = "[font-family:var(--font-body)] text-[15px] font-light leading-relaxed text-[var(--slate)]";

/** Answer text with its `strong` words bolder and its `links` words linked. */
export function RichText({ text, strong = [], links = {} }: { text: string; strong?: string | string[]; links?: Record<string, string> }) {
  const marks = [...(Array.isArray(strong) ? strong : [strong]), ...Object.keys(links)];
  const hit = marks
    .map((m) => ({ m, at: text.indexOf(m) }))
    .filter((h) => h.at >= 0)
    .sort((a, b) => a.at - b.at)[0];
  if (!hit) return <>{text}</>;
  const { m, at } = hit;
  return (
    <>
      {text.slice(0, at)}
      {links[m] ? (
        <Link to={links[m]} className="font-normal text-[var(--acc-blue)]">
          {m}
        </Link>
      ) : (
        <strong className="font-medium text-[var(--ink)]">{m}</strong>
      )}
      <RichText text={text.slice(at + m.length)} strong={strong} links={links} />
    </>
  );
}

/** Plain answers. Lines that start with "• " become a bulleted list. */
function AnswerText({ a, strong, links }: Pick<FaqEntry, "a" | "strong" | "links">) {
  return (
    <div className={`space-y-3 pb-5 ${ANSWER}`}>
      {a.split("\n\n").map((block) => {
        const lines = block.split("\n");
        return lines.every((l) => l.startsWith("• ")) ? (
          <ul key={block} className="list-disc space-y-1.5 pl-5">
            {lines.map((l) => (
              <li key={l}><RichText text={l.slice(2)} strong={strong} links={links} /></li>
            ))}
          </ul>
        ) : (
          <p key={block} className="whitespace-pre-line">
            <RichText text={block} strong={strong} links={links} />
          </p>
        );
      })}
    </div>
  );
}

function AnswerTable({ t, links }: { t: FaqTable; links?: Record<string, string> }) {
  return (
    <div className={`pb-5 ${ANSWER}`}>
      <p>{t.intro}</p>
      <div className="mt-3 overflow-hidden rounded-[14px] border border-[var(--line)] bg-white">
        <table className={`w-full border-collapse text-left text-[14px] leading-small tracking-small ${t.prices ? "sm:table-fixed" : ""}`}>
          <thead>
            <tr className="bg-[#f4f6fd] text-[13px] text-[var(--ink)]">
              {t.head.map((h, i) => (
                <th key={h} scope="col" className={`py-2.5 font-medium ${t.prices ? "px-4 max-sm:px-3" : "px-4"} ${i === 2 && !t.prices ? "max-sm:hidden" : ""}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((r) => (
              <tr key={r.what} className="border-t border-[var(--line)] align-top">
                <th scope="row" className={`py-2.5 font-normal text-[var(--ink)] ${t.prices ? "px-4 max-sm:px-3" : "px-4"}`}>
                  {r.what}
                  {r.note ? <span className="block text-[12px] font-light leading-caption text-[var(--slate)]">{r.note}</span> : null}
                </th>
                <td className={`whitespace-nowrap py-2.5 ${t.prices ? "px-4 max-sm:px-3" : "px-4"}`}>
                  {r.value}
                  {/* Phones: the third column tucks under the second. */}
                  {r.extra && !t.prices ? <span className="block text-[12px] leading-caption sm:hidden">{r.extra} of changes</span> : null}
                </td>
                {r.extra ? <td className={`whitespace-nowrap py-2.5 ${t.prices ? "px-4 max-sm:px-3" : "px-4 max-sm:hidden"}`}>{r.extra}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {t.outro ? <p className="mt-3"><RichText text={t.outro} links={links} /></p> : null}
    </div>
  );
}

/**
 * The site's one question-and-answer list: Inter 16px Medium questions between hairlines, a plus
 * that turns into a cross, light 15px answers. Every FAQ on the studio's pages uses it, so they
 * stay the same. (Guests' invitation designs have their own.)
 */
export interface FaqEntry {
  q: string;
  a: string;
  /** Words in `a` to show bolder. */
  strong?: string | string[];
  /** Words in `a` that link somewhere: { words: address }. */
  links?: Record<string, string>;
  /** Shown in place of `a` when the answer reads better as a table. */
  table?: FaqTable;
  /** A small picture above the answer. */
  art?: ReactNode;
  /** Lets a link land on this question (/faqs#faq-…). */
  id?: string;
  /** Starts open. */
  open?: boolean;
}

export default function FaqList({ items, className = "", itemClassName = "" }: { items: FaqEntry[]; className?: string; itemClassName?: string }) {
  return (
    <div className={`divide-y divide-[var(--line)] border-y border-[var(--line)] text-left ${className}`}>
      {items.map((f) => (
        <details key={f.q} id={f.id} open={f.open} className={`group ${itemClassName}`}>
          <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-4 [font-family:var(--font-body)] text-[16px] font-medium leading-body text-[var(--ink)] [&::-webkit-details-marker]:hidden">
            {f.q}
            <i className="ri-add-line shrink-0 text-[20px] text-[var(--slate)] transition-transform group-open:rotate-45 motion-reduce:transition-none" aria-hidden />
          </summary>
          {f.art}
          {f.table ? <AnswerTable t={f.table} links={f.links} /> : <AnswerText a={f.a} strong={f.strong} links={f.links} />}
        </details>
      ))}
    </div>
  );
}
