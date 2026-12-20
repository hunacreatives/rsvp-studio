import { useEffect, useMemo, useState } from "react";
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
  const [openForm, setOpenForm] = useState<StageId | null>(() => stages.find((s) => statusOf(s.id) === "open")?.id ?? null);
  const accent = a.colours?.[0] || "#25265e";
  const wedding = a.event_date ? dateOf(a.event_date) : null;

  return (
    <div className="pk" style={{ "--pk-accent": accent } as React.CSSProperties}>
      <section className="pk-section pk-nx">
        <img className="pk-logo pk-nx__logo" src="/brand/logotype-dark.webp" alt="The RSVP Studio" width={120} />
        <p className="pk-eyebrow">{couple(a.name_a, a.name_b)}</p>
        <h1 className="pk-h2">Your next steps</h1>
        <p className="pk-body">Here’s where everything is. We’ll message you in your Viber group whenever something needs you.</p>

        <ol className="pk-nx__list">
          <Check
            done
            title="Your signed contract"
            body={a.signed_at ? `Signed ${fmt(new Date(a.signed_at))}. A copy is in your email.` : ""}
            action={
              token !== "preview" ? (
                <a className="pk-ghost" href={`/api/wedding-rsvp?op=agreement-pdf&token=${encodeURIComponent(token)}`}>
                  <i className="ri-download-line" aria-hidden /> PDF
                </a>
              ) : null
            }
          />
          <Check done={!!prog.gc_at} title="Your Viber group chat" body={prog.gc_at ? "You’re in. Message us there anytime." : "We’re setting it up."} />
          <Check
            done={!!prog.deposit_at}
            title={`Your downpayment, ${peso(p.deposit)}`}
            body={prog.deposit_at ? "Received. Thank you!" : "We’ll send your payment link in Viber: GCash, Maya, card or QR Ph. Your first form opens once it’s in."}
          />
          {stages.map((st, n) => {
            const status = statusOf(st.id);
            const canEdit = status === "open" || status === "submitted";
            return (
              <li key={st.id} className={`pk-nx__item ${status === "approved" ? "is-done" : ""} ${status === "locked" ? "is-locked" : ""}`}>
                <span className="pk-nx__mark">{status === "approved" ? <i className="ri-check-line" /> : n + 1}</span>
                <div className="pk-nx__main">
                  <div className="pk-nx__head">
                    <div>
                      <p className="pk-nx__title">{st.title}</p>
                      <p className="pk-nx__body">
                        {status === "locked" ? (n === 0 ? "Opens once your downpayment is in." : "Opens once the step before is approved.") : STATUS_LABEL[status]}
                        {status === "review" ? ". Check your Viber group." : ""}
                      </p>
                    </div>
                    {canEdit ? (
                      <button type="button" className={openForm === st.id ? "pk-ghost" : "pk-sign pk-sign--small"} onClick={() => setOpenForm(openForm === st.id ? null : st.id)}>
                        {openForm === st.id ? "Close" : status === "submitted" ? "Edit your details" : "Fill in"}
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
                      onSaved={(next) => {
                        onChange(next);
                        setOpenForm(null);
                      }}
                    />
                  ) : null}
                </div>
              </li>
            );
          })}
          {p.balance > 0 ? (
            <Check done={!!prog.balance_at} title={`Your balance, ${peso(p.balance)}`} body={prog.balance_at ? "Received. Thank you!" : "Settled before your website goes live."} />
          ) : null}
        </ol>

        {wedding ? (
          <div className="pk-usual">
            <p className="pk-usual__title">The usual timings for your wedding</p>
            <p className="pk-usual__sub">You choose your own dates. These are what most couples go by.</p>
            <dl>
              {usualDates(wedding).map((u) => (
                <div key={u.key}>
                  <dt>{u.label}</dt>
                  <dd>
                    {u.when.getTime() < Date.now() ? "As soon as it’s ready" : fmt(u.when)}
                    <span>{u.note}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}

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
  onSaved: (a: Row) => void;
}) {
  const usual = wedding ? Object.fromEntries(usualDates(wedding).map((u) => [u.key, u.when])) : {};
  const saved = a.details?.[stage.id] ?? {};
  // A few answers we already know.
  const known: Answers = {
    ...(stage.id === "std" ? { names: couple(a.name_a, a.name_b), date: a.event_date ?? "", place: [a.venue, a.city].filter(Boolean).join(", ") } : {}),
    ...(stage.id === "monogram" && a.name_b ? { initials: `${a.name_a.trim()[0]} & ${a.name_b.trim()[0]}`.toUpperCase() } : {}),
    ...(stage.id === "monogram" && wedding ? { ribbon: fmt(wedding) } : {}),
  };
  const [v, setV] = useState<Answers>({ ...known, ...saved });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string, val: string | string[]) => setV((x) => ({ ...x, [k]: val }));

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

  const send = async () => {
    const missing = fields.find((f) => {
      if (f.optional) return false;
      if (f.type === "photos") return !(Array.isArray(v[f.key]) && (v[f.key] as string[]).length) && !String(v[`${f.key}_link`] ?? "").trim();
      return !String(v[f.key] ?? "").trim();
    });
    const badLink = fields.find((f) => f.type === "photos" && String(v[`${f.key}_link`] ?? "").trim() && !/^https?:\/\//i.test(String(v[`${f.key}_link`]).trim()));
    if (badLink) return setError(`Please paste the full link for “${badLink.label}”, starting with https://`);
    if (missing) return setError(`Please fill in “${missing.label}”.`);
    setBusy(true);
    setError(null);
    try {
      const values: Answers = {};
      for (const f of fields) {
        values[f.key] = v[f.key] ?? (f.type === "photos" ? [] : "");
        if (f.type === "photos") values[`${f.key}_link`] = String(v[`${f.key}_link`] ?? "").trim();
      }
      if (token === "preview") {
        const progress = { ...a.progress, stages: { ...(a.progress.stages ?? {}), [stage.id]: { status: "submitted" as StageStatus } } };
        onSaved({ ...a, details: { ...a.details, [stage.id]: values }, progress });
      } else {
        const r = await fetch("/api/wedding-rsvp?op=agreement-details", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, stage: stage.id, values }),
        });
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error ?? "Couldn’t send your details. Please try again.");
        onSaved(body as Row);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t send your details. Please try again.");
    }
    setBusy(false);
  };

  return (
    <div className="pk-form">
      <p className="pk-form__blurb">{stage.blurb}</p>
      {fields.map((f) => (
        <label key={f.key} className="pk-form__field">
          <span className="pk-form__label">
            {f.label}
            {f.optional ? <em> · optional</em> : null}
          </span>
          {f.type === "textarea" ? (
            <textarea value={String(v[f.key] ?? "")} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} rows={4} />
          ) : f.type === "select" ? (
            <select value={String(v[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)}>
              <option value="">Choose one</option>
              {f.options?.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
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
                <span className="pk-form__add">
                  {uploading === f.key ? "Uploading…" : <i className="ri-add-line" />}
                  <input type="file" accept="image/*" multiple onChange={(e) => e.target.files && upload(f, e.target.files)} />
                </span>
              ) : null}
            </div>
            </>
          ) : (
            <input
              type={f.type === "date" ? "date" : "text"}
              value={String(v[f.key] ?? "")}
              placeholder={f.placeholder}
              onChange={(e) => set(f.key, e.target.value)}
            />
          )}
          {f.usual && usual[f.usual] ? (
            <span className="pk-form__hint">
              Usually around {fmt(usual[f.usual] as Date)}.{" "}
              {!v[f.key] && (usual[f.usual] as Date).getTime() > Date.now() ? (
                <button type="button" onClick={() => set(f.key, iso(usual[f.usual!] as Date))}>
                  Use this date
                </button>
              ) : null}
            </span>
          ) : f.hint && f.type !== "photos" ? (
            <span className="pk-form__hint">{f.hint}</span>
          ) : f.type === "photos" ? (
            <span className="pk-form__hint">
              A Drive link, uploads, or both. Up to {f.max} photos here
              {Array.isArray(v[f.key]) && (v[f.key] as string[]).length ? ` (${(v[f.key] as string[]).length} added)` : ""}.
            </span>
          ) : null}
        </label>
      ))}
      {stage.after ? <p className="pk-form__after">{stage.after}</p> : null}
      {error ? <p className="pk-error">{error}</p> : null}
      <button type="button" className="pk-sign" onClick={send} disabled={busy || !!uploading}>
        {busy ? "Sending…" : "Send"}
      </button>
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
    event_date: iso(d),
    venue: "The Garden Chapel",
    city: "Cebu",
    colours: ["#7a8b6f"],
    items,
    extras: EXTRAS,
    gift: DEFAULT_GIFT,
    total_value: items.reduce((t, i) => t + i.price, 0),
    agreed_price: 10000,
    discount_pct: 50,
    deposit_pct: 50,
    progress: { gc_at: new Date().toISOString(), deposit_at: new Date().toISOString(), stages: { std: { status: "open" } } },
    details: {},
    signed_at: new Date().toISOString(),
  };
}
