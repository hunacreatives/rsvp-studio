import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  BEST,
  DEFAULT_GIFT,
  EXTRAS,
  STATUS_LABEL,
  couple,
  fieldsFor,
  itemById,
  peso,
  priceOf,
  sortItems,
  stagesFor,
  usualDates,
  type FormField,
  type PackageItem,
  type Progress,
  type Stage,
  type StageId,
  type StageStatus,
} from "./catalog";
import "./package.css";

// A signed client's next steps (/package/<token>/next): their signed contract, the
// Viber group, the downpayment, one details form at a time (each opens once the piece
// before it is approved, Studio → Agreements), and the balance.
// Data: api/wedding-rsvp.ts ?op=agreement · agreement-details · agreement-upload.

type Answers = Record<string, string | string[]>;
type Row = {
  status: "draft" | "signed";
  name_a: string;
  name_b: string | null;
  event_date: string | null;
  venue: string | null;
  city: string | null;
  colours: string[];
  items: PackageItem[];
  extras: unknown[];
  gift: string | null;
  total_value: number;
  agreed_price: number | null;
  discount_pct: number;
  deposit_pct: number;
  progress: Progress;
  details: Record<string, Answers>;
  signed_at: string | null;
};

const dateOf = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`);
const fmt = (d: Date) => d.toLocaleDateString("en-PH", { month: "long", day: "numeric", year: "numeric" });
const iso = (d: Date) => d.toLocaleDateString("en-CA");

export default function NextPage() {
  const { token = "" } = useParams<{ token: string }>();
  const [a, setA] = useState<Row | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Your next steps — The RSVP Studio";
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    document.head.appendChild(robots);
    return () => robots.remove();
  }, []);

  useEffect(() => {
    if (token === "preview") return setA(sample());
    fetch(`/api/wedding-rsvp?op=agreement&token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error ?? "We couldn’t find this page.");
        setA(body as Row);
      })
      .catch((e: Error) => {
        setError(e.message);
        setA(null);
      });
  }, [token]);

  if (a === undefined) return <div className="pk pk-loading" aria-busy="true" />;
  if (!a)
    return (
      <div className="pk pk-missing">
        <img src="/brand/logotype-dark.webp" alt="The RSVP Studio" width={150} />
        <p>{error}</p>
      </div>
    );
  if (a.status !== "signed")
    return (
      <div className="pk pk-missing">
        <img src="/brand/logotype-dark.webp" alt="The RSVP Studio" width={150} />
        <p>Your next steps open once your agreement is signed.</p>
        <Link className="pk-sign" to={`/package/${token}`}>
          Your package
        </Link>
      </div>
    );
  return <Steps a={a} token={token} onChange={setA} />;
}

function Steps({ a, token, onChange }: { a: Row; token: string; onChange: (a: Row) => void }) {
  const items = useMemo(() => sortItems(a.items), [a.items]);
  const stages = stagesFor(items, { print: a.extras.length > 0, gift: !!a.gift?.trim() });
  const p = priceOf({ agreed: a.agreed_price ?? a.total_value, discountPct: a.discount_pct ?? 0, depositPct: a.deposit_pct ?? 50 });
  const prog = a.progress ?? {};
  const statusOf = (id: StageId): StageStatus => prog.stages?.[id]?.status ?? "locked";
  const filled = (id: StageId) => Object.values(a.details?.[id] ?? {}).some((v) => (Array.isArray(v) ? v.length > 0 : !!String(v).trim()));
  const [openForm, setOpenForm] = useState<StageId | null>(() => stages.find((s) => !filled(s.id))?.id ?? null);
  const accent = a.colours?.[0] || "#25265e";
  const wedding = a.event_date ? dateOf(a.event_date) : null;

  return (
    <div className="pk" style={{ "--pk-accent": accent } as React.CSSProperties}>
      <section className="pk-section pk-nx">
        <img className="pk-logo pk-nx__logo" src="/brand/logotype-dark.webp" alt="The RSVP Studio" width={120} />
        <h1 className="pk-h2">Your next steps</h1>
        <p className="pk-body pk-nx__intro">
          <span>{a.name_b ? `${a.name_a.trim()} and ${a.name_b.trim()}` : a.name_a.trim()}, here’s where everything is.</span>
          <span>Fill in your details below, whatever you have so far.</span>
        </p>
        <p className="pk-small pk-nx__keep">Everything saves as you type. Bookmark this page, or use the button in your email, to come back anytime.</p>

        <ol className="pk-nx__list">
          <Check
            done
            title="Your signed agreement"
            body={a.signed_at ? `Signed ${fmt(new Date(a.signed_at))}. A copy is in your email.` : ""}
            action={
              token !== "preview" ? (
                <a className="pk-ghost" href={`/api/wedding-rsvp?op=agreement-pdf&token=${encodeURIComponent(token)}`}>
                  <i className="ri-download-line" aria-hidden /> PDF
                </a>
              ) : null
            }
          />
          <li className="pk-nx__group">
            <p className="pk-nx__title">Your details</p>
            <p className="pk-nx__body">One section for each piece we’re making. Save what you have, and come back anytime to add more.</p>
          </li>
          {stages.map((st) => {
            // Printing isn't part of the package: no step number, a lighter card, its own wording.
            const optional = st.id === "print";
            const n = stages.filter((x) => x.id !== "print").indexOf(st);
            const status = statusOf(st.id);
            const canEdit = status !== "approved";
            const saved = filled(st.id);
            const note =
              status === "approved"
                ? "Approved"
                : status === "review"
                  ? "Ready for your approval. Check your Viber group."
                  : status === "designing"
                    ? "We’re designing it. You can still add details."
                    : saved
                      ? "Saved. Add more anytime."
                      : st.blurb;
            return (
              <li key={st.id} className={`pk-nx__item ${status === "approved" || saved ? "is-done" : ""} ${optional ? "is-optional" : ""}`}>
                <span className="pk-nx__mark">{status === "approved" || saved ? <i className="ri-check-line" /> : optional ? <i className="ri-add-line" /> : n + 1}</span>
                <div className="pk-nx__main">
                  <div className="pk-nx__head">
                    <div>
                      <p className="pk-nx__title">
                        {st.title}
                        {optional ? <span className="pk-tag">Optional</span> : null}
                      </p>
                      <p className="pk-nx__body">{note}</p>
                    </div>
                    {canEdit ? (
                      <button
                        type="button"
                        className={openForm === st.id || optional ? "pk-ghost" : "pk-sign pk-sign--small"}
                        onClick={() => setOpenForm(openForm === st.id ? null : st.id)}
                      >
                        {openForm === st.id ? "Close" : saved ? "Edit" : optional ? "Add if you’d like" : "Fill in"}
                      </button>
                    ) : null}
                  </div>
                  {canEdit && openForm === st.id ? (
                    <StageForm
                      a={a}
                      token={token}
                      stage={st}
                      fields={fieldsFor(st, items)}
                      wedding={wedding}
                      onSaved={(next, close) => {
                        onChange(next);
                        if (close) setOpenForm(null);
                      }}
                    />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>

        <div className="pk-usual">
          <p className="pk-usual__title">The usual timeline for a wedding</p>
          <p className="pk-usual__sub">You choose your own dates. This is what most couples go by.</p>
          <dl>
            {usualDates(new Date()).map((u) => (
              <div key={u.key}>
                <dt>{u.label}</dt>
                <dd>{u.note}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="pk-small">
          <Link to={`/package/${token}`}>See your package again</Link>
        </p>
      </section>
    </div>
  );
}

function Check({ done, title, body, action }: { done: boolean; title: string; body: string; action?: React.ReactNode }) {
  return (
    <li className={`pk-nx__item ${done ? "is-done" : ""}`}>
      <span className="pk-nx__mark">{done ? <i className="ri-check-line" /> : <i className="ri-time-line" />}</span>
      <div className="pk-nx__main">
        <div className="pk-nx__head">
          <div>
            <p className="pk-nx__title">{title}</p>
            <p className="pk-nx__body">{body}</p>
          </div>
          {action}
        </div>
      </div>
    </li>
  );
}

function StageForm({
  a,
  token,
  stage,
  fields,
  wedding,
  onSaved,
}: {
  a: Row;
  token: string;
  stage: Stage;
  fields: FormField[];
  wedding: Date | null;
  /** After each save; `close` when they tapped Done. */
  onSaved: (a: Row, close: boolean) => void;
}) {
  const usualNote: Record<string, string> = Object.fromEntries(usualDates(new Date()).map((u) => [u.key, u.note]));
  const saved = a.details?.[stage.id] ?? {};
  // A few answers we already know.
  const known: Answers = {
    ...(stage.id === "std" ? { names: couple(a.name_a, a.name_b), date: a.event_date ?? "", place: [a.venue, a.city].filter(Boolean).join(", ") } : {}),
    ...(stage.id === "monogram" && a.name_b ? { initials: `${a.name_a.trim()[0]} & ${a.name_b.trim()[0]}`.toUpperCase() } : {}),
    ...(stage.id === "monogram" && a.event_date ? { ribbon: a.event_date.slice(0, 10) } : {}),
    ...(stage.id === "website" && a.event_date ? { ceremony_date: a.event_date.slice(0, 10), reception_date: a.event_date.slice(0, 10) } : {}),
  };
  // A copy on their device too: if a save can't reach us, nothing they typed is lost, and it
  // goes up the next time they open the page.
  const draftKey = `pk-draft:${token}:${stage.id}`;
  const local = (() => {
    try {
      return JSON.parse(localStorage.getItem(draftKey) ?? "null") as Answers | null;
    } catch {
      return null;
    }
  })();
  const [v, setV] = useState<Answers>({ ...known, ...saved, ...(local ?? {}) });
  const dirty = useRef(!!local);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string, val: string | string[]) => {
    dirty.current = true;
    setV((x) => ({ ...x, [k]: val }));
  };

  const upload = async (f: FormField, files: FileList) => {
    const have = (Array.isArray(v[f.key]) ? (v[f.key] as string[]) : []).slice();
    const room = (f.max ?? 5) - have.length;
    const list = Array.from(files).slice(0, Math.max(0, room));
    if (!list.length) return setError(`Up to ${f.max} photos here.`);
    setUploading(f.key);
    setError(null);
    try {
      for (const file of list) {
        if (token === "preview") {
          have.push(URL.createObjectURL(file));
          continue;
        }
        const r = await fetch("/api/wedding-rsvp?op=agreement-upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, contentType: file.type, size: file.size }),
        });
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error ?? "Couldn’t upload that photo.");
        const put = await fetch(body.uploadUrl, { method: "PUT", headers: body.headers, body: file });
        if (!put.ok) throw new Error("Couldn’t upload that photo. Please try again.");
        have.push(body.publicUrl);
      }
      set(f.key, have);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t upload that photo.");
    }
    setUploading(null);
  };

  // Saves itself: a moment after they stop typing, when they leave the page, and on Done.
  const latest = useRef(v);
  latest.current = v;
  const persist = useCallback(
    async (opts: { close?: boolean; leaving?: boolean } = {}) => {
      const cur = latest.current;
      const values: Answers = {};
      let bad = "";
      for (const f of fields) {
        values[f.key] = cur[f.key] ?? (f.type === "photos" ? [] : "");
        if (f.type === "photos") {
          const link = String(cur[`${f.key}_link`] ?? "").trim();
          if (link && !/^https?:\/\//i.test(link)) bad = f.label;
          values[`${f.key}_link`] = bad === f.label ? "" : link;
        }
      }
      dirty.current = false;
      if (!opts.leaving) setState("saving");
      setError(bad ? `Please paste the full link for “${bad}”, starting with https://` : null);
      try {
        if (token === "preview") {
          const progress = { ...a.progress, stages: { ...(a.progress.stages ?? {}), [stage.id]: { status: "submitted" as StageStatus } } };
          onSaved({ ...a, details: { ...a.details, [stage.id]: values }, progress }, !!opts.close);
        } else {
          const r = await fetch("/api/wedding-rsvp?op=agreement-details", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token, stage: stage.id, values }),
            keepalive: !!opts.leaving,
          });
          const body = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(body.error ?? "Couldn’t save just now.");
          if (!opts.leaving) onSaved(body as Row, !!opts.close);
        }
        localStorage.removeItem(draftKey);
        if (!opts.leaving) setState("saved");
      } catch (e) {
        dirty.current = true;
        if (!opts.leaving) {
          setState("error");
          setError(e instanceof Error && !/fetch/i.test(e.message) ? e.message : null);
        }
      }
    },
    [a, draftKey, fields, onSaved, stage.id, token],
  );

  // a moment after the last change (and a backup on the device straight away)
  useEffect(() => {
    if (!dirty.current) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(v));
    } catch {
      /* private mode: the server copy still saves */
    }
    const t = window.setTimeout(() => persist(), 1200);
    return () => window.clearTimeout(t);
  }, [v, draftKey, persist]);

  // if a save failed, try again shortly
  useEffect(() => {
    if (state !== "error") return;
    const t = window.setTimeout(() => dirty.current && persist(), 6000);
    return () => window.clearTimeout(t);
  }, [state, persist]);

  // leaving the page or putting the iPad away: save what's there
  useEffect(() => {
    const away = () => {
      if (dirty.current) persist({ leaving: true });
    };
    const hide = () => document.visibilityState === "hidden" && away();
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", away);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", away);
    };
  }, [persist]);

  const done = async () => {
    setBusy(true);
    await persist({ close: true });
    setBusy(false);
  };

  return (
    <div className="pk-form">
      {fields.map((f) => {
        if (f.hideWhen && String(v[f.hideWhen.key] ?? "") === f.hideWhen.value) return null;
        const val = String(v[f.key] ?? "");
        const many = f.type === "choice" || f.type === "checks" || f.type === "options" || f.type === "photos";
        const Wrap = many ? "div" : "label";
        const picked = val ? val.split(", ").filter(Boolean) : [];
        return (
          <Wrap key={f.key} className={`pk-form__field ${f.half ? "is-half" : ""}`}>
            <span className="pk-form__label">{f.label}</span>
            {f.type === "textarea" ? (
              <textarea value={val} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} rows={f.rows ?? 3} />
            ) : f.type === "select" ? (
              <select value={val} onChange={(e) => set(f.key, e.target.value)}>
                <option value="">Choose one</option>
                {f.options?.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : f.type === "choice" ? (
              <div className="pk-pills" role="radiogroup" aria-label={f.label}>
                {f.options?.map((o) => (
                  <button key={o} type="button" role="radio" aria-checked={val === o} className={`pk-pill ${val === o ? "is-on" : ""}`} onClick={() => set(f.key, val === o ? "" : o)}>
                    {o}
                  </button>
                ))}
              </div>
            ) : f.type === "checks" ? (
              <div className="pk-pills" role="group" aria-label={f.label}>
                {f.options?.map((o) => {
                  const on = picked.includes(o);
                  return (
                    <button
                      key={o}
                      type="button"
                      aria-pressed={on}
                      className={`pk-pill ${on ? "is-on" : ""}`}
                      onClick={() => set(f.key, (on ? picked.filter((x) => x !== o) : [...picked, o]).join(", "))}
                    >
                      {on ? <i className="ri-check-line" aria-hidden /> : null}
                      {o}
                    </button>
                  );
                })}
              </div>
            ) : f.type === "options" ? (
              <div className="pk-options">
                {Array.from({ length: f.count ?? 3 }, (_, k) => {
                  const list = val.split("\n");
                  return (
                    <input
                      key={k}
                      type="text"
                      inputMode="url"
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      aria-label={`${f.label}, choice ${k + 1}`}
                      value={list[k] ?? ""}
                      placeholder={k === 0 ? f.placeholder : k === 1 ? "Second choice" : "Third choice"}
                      onChange={(e) => {
                        const next = Array.from({ length: f.count ?? 3 }, (_, j) => (j === k ? e.target.value : (list[j] ?? "")));
                        set(f.key, next.join("\n").replace(/\n+$/, ""));
                      }}
                    />
                  );
                })}
              </div>
            ) : f.type === "photos" ? (
              <>
                <input
                  type="url"
                  inputMode="url"
                  value={String(v[`${f.key}_link`] ?? "")}
                  placeholder="Paste a Google Drive link, if you have one"
                  onChange={(e) => set(`${f.key}_link`, e.target.value)}
                />
                <span className="pk-form__or">or upload them here</span>
                <div className="pk-form__photos">
                  {(Array.isArray(v[f.key]) ? (v[f.key] as string[]) : []).map((url) => (
                    <span key={url} className="pk-form__photo">
                      <img src={url} alt="" />
                      <button type="button" aria-label="Remove photo" onClick={() => set(f.key, (v[f.key] as string[]).filter((x) => x !== url))}>
                        <i className="ri-close-line" />
                      </button>
                    </span>
                  ))}
                  {(Array.isArray(v[f.key]) ? (v[f.key] as string[]).length : 0) < (f.max ?? 5) ? (
                    <label className="pk-form__add">
                      {uploading === f.key ? "Uploading…" : <i className="ri-add-line" />}
                      <input type="file" accept="image/*" multiple onChange={(e) => e.target.files && upload(f, e.target.files)} />
                    </label>
                  ) : null}
                </div>
              </>
            ) : (
              <input
                type={f.type === "date" || f.type === "time" || f.type === "number" || f.type === "tel" ? f.type : "text"}
                inputMode={f.type === "number" ? "numeric" : f.type === "tel" ? "tel" : undefined}
                min={f.type === "number" ? 0 : undefined}
                value={val}
                placeholder={f.placeholder}
                onChange={(e) => set(f.key, e.target.value)}
              />
            )}
            {f.usual && usualNote[f.usual] ? (
              <span className="pk-form__hint">Usually {usualNote[f.usual].toLowerCase()}.</span>
            ) : f.hint && f.type !== "photos" ? (
              <span className="pk-form__hint">{f.hint}</span>
            ) : f.type === "photos" ? (
              <span className="pk-form__hint">
                A Drive link, uploads, or both. Up to {f.max} photos here
                {Array.isArray(v[f.key]) && (v[f.key] as string[]).length ? ` (${(v[f.key] as string[]).length} added)` : ""}.
              </span>
            ) : null}
          </Wrap>
        );
      })}
      {stage.after ? <p className="pk-form__after">{stage.after}</p> : null}
      {error ? <p className="pk-error">{error}</p> : null}
      <div className="pk-form__foot">
        <button type="button" className="pk-sign" onClick={done} disabled={busy || !!uploading}>
          Done
        </button>
        <span className="pk-form__state" aria-live="polite">
          {uploading
            ? "Uploading…"
            : state === "saving"
              ? "Saving…"
              : state === "saved"
                ? "Saved"
                : state === "error"
                  ? "Couldn’t save just now. We’ll keep trying, and it’s kept on this device."
                  : "Saves as you type"}
        </span>
      </div>
    </div>
  );
}

/** /package/preview/next: a signed sample, downpayment in, the first form open. Nothing is saved. */
function sample(): Row {
  const items = BEST.map(itemById).filter((i): i is PackageItem => !!i);
  const d = new Date();
  d.setMonth(d.getMonth() + 9);
  return {
    status: "signed",
    name_a: "Bianca",
    name_b: "Rafael",
    event_date: null,
    venue: null,
    city: null,
    colours: ["#7a8b6f"],
    items,
    extras: EXTRAS,
    gift: DEFAULT_GIFT,
    total_value: items.reduce((t, i) => t + i.price, 0),
    agreed_price: 10000,
    discount_pct: 50,
    deposit_pct: 100,
    progress: { gc_at: new Date().toISOString(), deposit_at: new Date().toISOString(), stages: { std: { status: "open" } } },
    details: {},
    signed_at: new Date().toISOString(),
  };
}
