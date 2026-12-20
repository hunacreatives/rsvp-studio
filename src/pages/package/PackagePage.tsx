import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Reveal } from "@/lib/Reveal";
import SignaturePad from "./SignaturePad";
import {
  BEST,
  DEFAULT_GIFT,
  EXTRAS,
  buildTerms,
  couple,
  fieldsFor,
  initialOf,
  itemById,
  peso,
  priceOf,
  schedule,
  sortItems,
  stagesFor,
  usualDates,
  type ExtraItem,
  type PackageItem,
  type Progress,
  type Stage,
  type Term,
} from "./catalog";
import "./package.css";

// A bespoke client's package (/package/<token>): what they're getting, shown on the
// iPad at our meeting, then signed on screen. Made from Studio → Agreements; the
// structure is the same for every client and the details are theirs.
// Data and signing: api/wedding-rsvp.ts ?op=agreement / ?op=agreement-sign.

type Agreement = {
  status: "draft" | "signed";
  name_a: string;
  name_b: string | null;
  event_type: string;
  event_date: string | null;
  venue: string | null;
  city: string | null;
  colours: string[];
  photo_url: string | null;
  note: string | null;
  note_from: string | null;
  start_date: string | null;
  items: PackageItem[];
  extras: ExtraItem[];
  total_value: number;
  package_name: string | null;
  agreed_price: number | null;
  discount_pct: number;
  deposit_pct: number;
  progress: Progress;
  details: Record<string, Record<string, string | string[]>>;
  terms: Term[];
  studio_signer: string | null;
  gift: string | null;
  signer_name: string | null;
  signature: string | null;
  signed_at: string | null;
  created_at: string;
};

const DESIGNS = [
  { slug: "opening-night", name: "Opening Night" },
  { slug: "special-delivery", name: "Special Delivery" },
  { slug: "by-the-sea", name: "By the Sea" },
];

const dateOf = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`);
const fmtLong = (d: Date) => d.toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const fmtShort = (d: Date) => d.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
const fmtSigned = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

export default function PackagePage() {
  const { token } = useParams<{ token: string }>();
  const [a, setA] = useState<Agreement | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Your package — The RSVP Studio";
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    document.head.appendChild(robots);
    return () => robots.remove();
  }, []);

  useEffect(() => {
    if (!token) return;
    // /package/preview: a sample couple, to see the page without a real agreement. Nothing is saved.
    if (token === "preview") return setA(sample());
    fetch(`/api/wedding-rsvp?op=agreement&token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error ?? "We couldn’t find this page.");
        setA(body as Agreement);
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
  return <Package a={a} token={token!} onSigned={setA} />;
}

function Package({ a, token, onSigned }: { a: Agreement; token: string; onSigned: (a: Agreement) => void }) {
  const names = couple(a.name_a, a.name_b);
  const accent = a.colours[0] || "#25265e";
  const items = useMemo(() => sortItems(a.items), [a.items]);
  const mono = items.find((i) => i.group === "monogram");
  const std = items.find((i) => i.group === "std");
  const site = items.find((i) => i.group === "website");
  const event = a.event_date ? dateOf(a.event_date) : null;
  const daysToGo = event ? Math.ceil((event.getTime() - Date.now()) / 86_400_000) : null;
  const start = a.signed_at ? new Date(a.signed_at) : a.start_date ? dateOf(a.start_date) : new Date();
  const steps = schedule(items, start);
  const stages = stagesFor(items, { print: a.extras.length > 0, gift: !!a.gift?.trim() });
  const place = [a.venue, a.city].filter(Boolean).join(", ");

  return (
    <div className="pk" style={{ "--pk-accent": accent } as React.CSSProperties}>
      {/* Cover */}
      <section className={`pk-cover ${a.photo_url ? "pk-cover--photo" : ""}`}>
        <div className="pk-cover__text">
          <img className="pk-logo" src="/brand/logotype-dark.webp" alt="The RSVP Studio" width={132} />
          <p className="pk-eyebrow">Prepared for</p>
          <h1 className="pk-names">
            {a.name_b ? (
              <>
                {a.name_a.trim()}
                <span className="pk-amp"> &amp; </span>
                {a.name_b.trim()}
              </>
            ) : (
              names
            )}
          </h1>
          {event ? <p className="pk-when">{fmtLong(event)}</p> : null}
          {place ? <p className="pk-where">{place}</p> : null}
          {daysToGo != null && daysToGo > 0 ? <p className="pk-count">{daysToGo} days to go</p> : null}
          {a.status === "signed" && a.signed_at ? <p className="pk-signed-pill">Signed {fmtShort(new Date(a.signed_at))}</p> : null}
        </div>
        {a.photo_url ? (
          <div className="pk-cover__photo">
            <img src={a.photo_url} alt={names} />
          </div>
        ) : (
          <div className="pk-cover__seal" aria-hidden>
            <Seal a={a.name_a} b={a.name_b} />
          </div>
        )}
        <p className="pk-scroll" aria-hidden>
          Your package <i className="ri-arrow-down-line" />
        </p>
      </section>

      {/* Thank you, and what this is */}
      <section className="pk-section pk-note">
        <Reveal as="p" className="pk-note__text">
          Hi {a.name_b ? `${a.name_a.trim()} and ${a.name_b.trim()}` : a.name_a.trim()}, thank you for partnering with The RSVP Studio for your {a.event_type === "wedding" ? "wedding" : "celebration"}.
        </Reveal>
        <p className="pk-note__lead">
          The package we’re giving you is our <strong>{a.package_name || "Bespoke Package"}</strong>. We’ll walk you through everything it includes, so you know exactly what to expect. Stop us anytime with questions.
        </p>
        {a.note?.trim() ? <p className="pk-note__extra">{a.note.trim()}</p> : null}
        {a.note_from?.trim() ? <p className="pk-note__from">{a.note_from.trim()}</p> : null}
      </section>

      {/* Everything, at a glance */}
      <section className="pk-section pk-overview">
        <p className="pk-eyebrow">{a.package_name || "Your package"}</p>
        <Reveal as="h2" className="pk-h2">
          Everything we’re making for you
        </Reveal>
        <ol className="pk-overview__list">
          {items.map((i, n) => (
            <li key={i.id}>
              <span className="pk-overview__n">{String(n + 1).padStart(2, "0")}</span>
              <div>
                <p className="pk-overview__name">{i.name}</p>
                <p className="pk-overview__sum">{i.summary}</p>
              </div>
              <span className="pk-overview__price">{peso(i.price)}</span>
            </li>
          ))}
        </ol>
        <div className="pk-overview__total">
          <span>Total value</span>
          <strong>{peso(a.total_value)}</strong>
        </div>
        <PriceBox a={a} />
      </section>

      {/* Save the date */}
      {std ? (
        <section className="pk-section pk-piece">
          <div className="pk-piece__art pk-std-art">
            <img src={std.id === "std-animated" ? "/services/monogram/phone-seal.png" : "/services/save-the-date/card-destiny.jpg"} alt="A save the date" />
          </div>
          <PieceText item={std} step={items.indexOf(std) + 1} accent={accent}>
            <p className="pk-body">The first thing your guests see, and the first thing we make. It goes out early, so everyone can save the date while we design the rest.</p>
          </PieceText>
        </section>
      ) : null}

      {/* Monogram */}
      {mono ? (
        <section className="pk-section pk-piece pk-piece--flip">
          <div className="pk-piece__art pk-mono-art">
            {mono.id === "monogram-crest" ? (
              <>
                <img className="pk-mono-art__main" src="/services/monogram/crest-m-floral-cut.webp" alt="An illustrated Crest monogram" />
                <img className="pk-mono-art__seal" src="/services/monogram/hero/seal-ao.webp" alt="A monogram pressed into a wax seal" />
              </>
            ) : (
              <>
                <img className="pk-mono-art__main" src={mono.id === "monogram-duo" ? "/services/monogram/mono-ra.png" : "/services/monogram/mono-m-black.png"} alt="A monogram" />
                <img className="pk-mono-art__seal" src="/services/monogram/hero/seal-ao.webp" alt="A monogram pressed into a wax seal" />
              </>
            )}
          </div>
          <PieceText item={mono} step={items.indexOf(mono) + 1} accent={accent}>
            <p className="pk-body">
              It’s your stamp. It seals your website and its link preview, and it’s ready for everything you print and send after.
            </p>
            {a.name_b ? (
              <div className="pk-initials">
                <Seal a={a.name_a} b={a.name_b} small />
                <p>
                  It starts with {initialOf(a.name_a)} and {initialOf(a.name_b)}.{" "}
                  {mono.id === "monogram-crest" ? "We draw the rest from your story." : "We shape the rest with you."}
                </p>
              </div>
            ) : null}
          </PieceText>
          <div className="pk-everywhere">
            <figure>
              <img src="/services/monogram/invitation-crest.png" alt="" />
              <figcaption>On your invitations</figcaption>
            </figure>
            <figure>
              <img src="/services/monogram/phone-seal.png" alt="" />
              <figcaption>On your website</figcaption>
            </figure>
            <figure>
              <img src="/services/monogram/seal-r-pair.png" alt="" />
              <figcaption>{a.gift && /stamp|seal/i.test(a.gift) ? "On your seal stamp, our gift to you" : "As a wax seal or stamp"}</figcaption>
            </figure>
          </div>
        </section>
      ) : null}

      {/* Website */}
      {site ? (
        <section className="pk-section pk-site">
          <PieceText item={site} step={items.indexOf(site) + 1} accent={accent} wide>
            <p className="pk-body">Where guests read everything and RSVP. Here are some we’ve designed from scratch. Tap one to see it live.</p>
          </PieceText>
          <div className="pk-designs">
            {DESIGNS.map((d) => (
              <a key={d.slug} href={`/collections/${d.slug}`} target="_blank" rel="noopener" className="pk-design">
                <img src={`/collections/watercolor/${d.slug}.webp`} alt={d.name} />
                <span>
                  {d.name} <i className="ri-arrow-right-up-line" aria-hidden />
                </span>
              </a>
            ))}
          </div>
          <p className="pk-small">Yours will be designed {a.name_b ? "for the two of you" : "for you"}, not picked from these.</p>
        </section>
      ) : null}

      {/* A gift from us: outside the package */}
      {a.gift?.trim() ? (
        <section className="pk-section pk-gift">
          <div className="pk-gift__art">
            <img src="/services/monogram/seal-r-pair.png" alt="" />
          </div>
          <div>
            <p className="pk-eyebrow">A gift from us</p>
            <Reveal as="h2" className="pk-h2">
              Something to keep
            </Reveal>
            <p className="pk-lead">{a.gift.trim()}</p>
          </div>
        </section>
      ) : null}

      {/* How it unfolds */}
      <section className="pk-section pk-timeline">
        <p className="pk-eyebrow">How it unfolds</p>
        <Reveal as="h2" className="pk-h2">
          One piece after another
        </Reveal>
        <ol className="pk-steps">
          {steps.map((s) => (
            <li key={s.item.id}>
              <span className="pk-steps__dot" />
              <p className="pk-steps__when">Ready around {fmtShort(s.ready)}</p>
              <p className="pk-steps__what">{s.item.name}</p>
              <p className="pk-steps__ready">{s.item.ready}</p>
            </li>
          ))}
          {event ? (
            <li className="pk-steps__day">
              <span className="pk-steps__dot" />
              <p className="pk-steps__when">{fmtLong(event)}</p>
              <p className="pk-steps__what">Your day</p>
            </li>
          ) : null}
        </ol>
        <p className="pk-small">Dates are estimates. Each one counts from the day we have your details for that piece, and you approve each piece before the next one starts.</p>
        {event ? (
          <div className="pk-usual">
            <p className="pk-usual__title">The usual timings for your wedding</p>
            <p className="pk-usual__sub">You choose your own dates. These are what most couples go by.</p>
            <dl>
              {usualDates(event).map((u) => (
                <div key={u.key}>
                  <dt>{u.label}</dt>
                  <dd>
                    {u.when.getTime() < Date.now() ? "As soon as it’s ready" : fmtShort(u.when)}
                    <span>{u.note}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </section>

      {/* What we'll ask for, in order */}
      <section className="pk-section pk-needs">
        <p className="pk-eyebrow">From you</p>
        <Reveal as="h2" className="pk-h2">
          What we’ll ask you for
        </Reveal>
        <p className="pk-body">One short form at a time, on your own page. Each one opens once the piece before it is approved.</p>
        <div className="pk-needs__grid">
          {stages.map((st, n) => (
            <div key={st.id}>
              <p className="pk-needs__title">
                {n + 1}. {st.title}
              </p>
              <ul>
                {fieldsFor(st, items)
                  .filter((f) => !f.optional && f.type !== "date")
                  .map((f) => (
                    <li key={f.key}>{f.label}</li>
                  ))}
              </ul>
              {st.after ? <p className="pk-needs__after">{st.after}</p> : null}
            </div>
          ))}
        </div>
      </section>

      {/* Printed stationery: optional, quoted separately */}
      {a.extras.length ? (
        <section className="pk-section pk-extras">
          <p className="pk-eyebrow">Optional</p>
          <Reveal as="h2" className="pk-h2">
            Printed invitations
          </Reveal>
          <p className="pk-body pk-extras__lead">
            Not part of your package. If you’d like paper to hold, we’ll take care of it: we design it to match, print it, and send it to everyone in your entourage. We’ll give you a separate quotation.
          </p>
          <div className="pk-extras__grid">
            {a.extras.map((x) => (
              <div key={x.id} className="pk-extra">
                <img src={x.img} alt={x.name} />
                <p className="pk-extra__name">{x.name}</p>
                <p className="pk-extra__meta">{x.pieces}</p>
                <p className="pk-extra__inc">{x.includes.join(" · ")}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* After you sign */}
      <section className="pk-section pk-after">
        <p className="pk-eyebrow">After you sign</p>
        <Reveal as="h2" className="pk-h2">
          Your next steps
        </Reveal>
        <NextSteps a={a} stages={stages} />
      </section>

      {/* Questions */}
      {a.status !== "signed" ? (
        <section className="pk-section pk-questions">
          <Reveal as="h2" className="pk-h2">
            Any questions?
          </Reveal>
          <p className="pk-body">Ask us anything before you sign. When you’re ready, your agreement is just below.</p>
        </section>
      ) : null}

      <AgreementSection a={a} token={token} names={names} items={items} onSigned={onSigned} />

      <footer className="pk-foot">
        <img src="/brand/brandmark-dark.png" alt="" width={28} />
        <p>The RSVP Studio · Huna Creatives · Philippines</p>
      </footer>
    </div>
  );
}

/** Their price, from the agreed price, discount and downpayment. */
const pricing = (a: Pick<Agreement, "agreed_price" | "total_value" | "discount_pct" | "deposit_pct">) =>
  priceOf({ agreed: a.agreed_price ?? a.total_value, discountPct: a.discount_pct ?? 0, depositPct: a.deposit_pct ?? 50 });

/** The agreed price, the discount, and how it's paid. */
function PriceBox({ a }: { a: Agreement }) {
  const p = pricing(a);
  return (
    <div className="pk-price">
      <dl>
        <div>
          <dt>{a.package_name || "Package"} price</dt>
          <dd>{peso(p.agreed)}</dd>
        </div>
        {p.discountPct ? (
          <div className="pk-price__off">
            <dt>Your discount, {p.discountPct}% off</dt>
            <dd>−{peso(p.discount)}</dd>
          </div>
        ) : null}
        <div className="pk-price__yours">
          <dt>Your price</dt>
          <dd>{peso(p.price)}</dd>
        </div>
      </dl>
      {p.depositPct ? (
        <div className="pk-price__split">
          <p>
            <strong>{peso(p.deposit)}</strong> downpayment ({p.depositPct}%) to start, non-refundable
          </p>
          {p.balance > 0 ? (
            <p>
              <strong>{peso(p.balance)}</strong> balance, settled before your website goes live
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** What happens after signing, in order. */
function NextSteps({ a, stages }: { a: Agreement; stages: Stage[] }) {
  const p = pricing(a);
  const order = stages.map((s) => s.title.replace(/^Your /, "").toLowerCase()).join(", then ");
  const steps: { title: string; body: string }[] = [
    { title: "Your signed contract", body: "A PDF of everything you agreed to, with your signature, sent to your email." },
    { title: "Your Viber group chat", body: "We’ll make a group with you, so you can reach us anytime and approve each piece there." },
    { title: `Your downpayment, ${peso(p.deposit)}`, body: "We’ll send your payment link: GCash, Maya, card or QR Ph. It starts the work." },
    { title: "Your details, one form at a time", body: `${order.charAt(0).toUpperCase()}${order.slice(1)}. Each one opens once the piece before it is approved.` },
  ];
  if (p.balance > 0) steps.push({ title: `Your balance, ${peso(p.balance)}`, body: "Settled before your website goes live." });
  return (
    <ol className="pk-next">
      {steps.map((s, n) => (
        <li key={s.title}>
          <span className="pk-next__n">{n + 1}</span>
          <div>
            <p className="pk-next__title">{s.title}</p>
            <p className="pk-next__body">{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function PieceText({ item, step, accent, wide = false, children }: { item: PackageItem; step: number; accent: string; wide?: boolean; children?: React.ReactNode }) {
  return (
    <div className={`pk-piece__text ${wide ? "pk-piece__text--wide" : ""}`}>
      <p className="pk-eyebrow" style={{ color: accent }}>
        {String(step).padStart(2, "0")} · {item.name}
      </p>
      <Reveal as="h2" className="pk-h2">
        {item.title}
      </Reveal>
      <p className="pk-lead">{item.summary}</p>
      {children}
      <ul className="pk-includes">
        {item.includes.map((x) => (
          <li key={x}>
            <i className="ri-check-line" aria-hidden />
            {x}
          </li>
        ))}
      </ul>
      <p className="pk-meta">
        Ready in {item.ready} · {peso(item.price)}
      </p>
    </div>
  );
}

/** Their initials, pressed into a seal in their colour. Not their monogram: that's drawn for them. */
function Seal({ a, b, small = false }: { a: string; b?: string | null; small?: boolean }) {
  return (
    <div className={`pk-seal ${small ? "pk-seal--small" : ""}`}>
      <span>
        {initialOf(a)}
        {b ? <em>&amp;</em> : null}
        {b ? initialOf(b) : null}
      </span>
    </div>
  );
}

function AgreementSection({ a, token, names, items, onSigned }: { a: Agreement; token: string; names: string; items: PackageItem[]; onSigned: (a: Agreement) => void }) {
  const [name, setName] = useState("");
  const [path, setPath] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signed = a.status === "signed";
  const thanks = useRef<HTMLDivElement>(null);
  const justSigned = useRef(false);
  useEffect(() => {
    if (signed && justSigned.current) thanks.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [signed]);

  const sign = async () => {
    setError(null);
    if (name.trim().length < 2) return setError("Please type your full name.");
    if (!path) return setError("Please sign in the box.");
    if (!agree) return setError("Please tick the box to agree.");
    setBusy(true);
    if (token === "preview") {
      justSigned.current = true;
      onSigned({ ...a, status: "signed", signer_name: name.trim(), signature: path, signed_at: new Date().toISOString() });
      return setBusy(false);
    }
    try {
      const r = await fetch("/api/wedding-rsvp?op=agreement-sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name: name.trim(), signature: path, agree: true }),
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.error ?? "Couldn’t save your signature. Please try again.");
      justSigned.current = true;
      onSigned(body as Agreement);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t save your signature. Please try again.");
    }
    setBusy(false);
  };

  return (
    <section className="pk-section pk-agreement" id="agreement">
      <div className="pk-doc invoice-print">
        <div className="pk-doc__head">
          <img src="/brand/logotype-dark.webp" alt="The RSVP Studio" width={120} />
          <p className="pk-eyebrow">Package agreement</p>
        </div>
        <h2 className="pk-h2 pk-doc__title">{names}</h2>
        <p className="pk-doc__between">
          Between {names} and The RSVP Studio (Huna Creatives), Philippines
          {a.event_date ? `, for your ${a.event_type === "wedding" ? "wedding" : "celebration"} on ${fmtLong(dateOf(a.event_date))}` : ""}.
        </p>

        <table className="pk-doc__items">
          <tbody>
            {items.map((i) => (
              <tr key={i.id}>
                <td>
                  <strong>{i.name}</strong>
                  <span>
                    {i.ready} · {i.includes.join(" · ")}
                  </span>
                </td>
                <td>{peso(i.price)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>Total value</td>
              <td>{peso(a.total_value)}</td>
            </tr>
            {(() => {
              const p = pricing(a);
              return (
                <>
                  <tr className="pk-doc__sub">
                    <td>{a.package_name || "Package"} price</td>
                    <td>{peso(p.agreed)}</td>
                  </tr>
                  {p.discountPct ? (
                    <tr className="pk-doc__sub">
                      <td>Discount, {p.discountPct}% off</td>
                      <td>−{peso(p.discount)}</td>
                    </tr>
                  ) : null}
                  <tr className="pk-doc__yours">
                    <td>Your price</td>
                    <td>{peso(p.price)}</td>
                  </tr>
                  {p.depositPct ? (
                    <tr className="pk-doc__sub">
                      <td>Downpayment ({p.depositPct}%), to start, non-refundable</td>
                      <td>{peso(p.deposit)}</td>
                    </tr>
                  ) : null}
                  {p.depositPct && p.balance > 0 ? (
                    <tr className="pk-doc__sub">
                      <td>Balance, before your website goes live</td>
                      <td>{peso(p.balance)}</td>
                    </tr>
                  ) : null}
                </>
              );
            })()}
          </tfoot>
        </table>

        {a.gift?.trim() ? (
          <p className="pk-doc__gift">
            <strong>A gift from us.</strong> {a.gift.trim()} No charge.
          </p>
        ) : null}

        <ol className="pk-doc__terms">
          {a.terms.map((t) => (
            <li key={t.title}>
              <strong>{t.title}.</strong> {t.body}
            </li>
          ))}
        </ol>

        {signed && a.signature && a.signed_at ? (
          <div className="pk-doc__signed">
            <div>
              <svg viewBox="0 0 600 200" className="pk-doc__sig" role="img" aria-label={`Signature of ${a.signer_name}`}>
                <path d={a.signature} fill="none" stroke="#000727" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p className="pk-doc__signer">{a.signer_name}</p>
              <p className="pk-doc__when">Signed {fmtSigned(a.signed_at)}</p>
            </div>
            {a.studio_signer ? (
              <div>
                <p className="pk-doc__studio">{a.studio_signer}</p>
                <p className="pk-doc__signer">For The RSVP Studio</p>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="pk-doc__sign">
            {/* Like a paper form: the name on the line, the signature above it. With Apple Pencil,
                iPad's Scribble turns the handwritten name into typed letters; a finger gets the keyboard. */}
            <p className="pk-signstep">{name.trim().length >= 2 ? "Now sign above your name." : "Write your full name on the line, then sign above it."}</p>
            <div className="pk-signcard">
              <SignaturePad onChange={setPath} disabled={busy} line={false} hint={name.trim().length >= 2 ? "Sign here" : ""} />
              <label className="pk-namefield">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="words"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="Write your full name"
                  aria-label="Your full name"
                />
                <span>Full name · with Apple Pencil, just write it and it turns into text</span>
              </label>
            </div>
            <label className="pk-check">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span>I agree to this package and these terms.</span>
            </label>
            {error ? <p className="pk-error">{error}</p> : null}
            <button type="button" className="pk-sign" onClick={sign} disabled={busy}>
              {busy ? "Signing…" : "Sign"}
            </button>
            {a.studio_signer ? <p className="pk-small">Prepared by {a.studio_signer}, The RSVP Studio.</p> : null}
          </div>
        )}
      </div>

      {signed ? (
        <div className="pk-thanks pk-noprint" ref={thanks}>
          <Reveal as="h2" className="pk-h2">
            Thank you. Let’s begin.
          </Reveal>
          <p className="pk-body">Your signed contract is on its way to your email as a PDF. Next, we’ll make your Viber group and send your downpayment link.</p>
          <div className="pk-thanks__actions">
            <a className="pk-sign" href={`/package/${token}/next`}>
              Your next steps
            </a>
            {token === "preview" ? (
              <button type="button" className="pk-ghost" onClick={() => window.print()}>
                <i className="ri-download-line" aria-hidden /> Save as PDF
              </button>
            ) : (
              <a className="pk-ghost" href={`/api/wedding-rsvp?op=agreement-pdf&token=${encodeURIComponent(token)}`}>
                <i className="ri-download-line" aria-hidden /> Your contract (PDF)
              </a>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function sample(): Agreement {
  const items = BEST.map(itemById).filter((i): i is PackageItem => !!i);
  const inMonths = new Date();
  inMonths.setMonth(inMonths.getMonth() + 5);
  return {
    status: "draft",
    name_a: "Bianca",
    name_b: "Rafael",
    event_type: "wedding",
    event_date: inMonths.toLocaleDateString("en-CA"),
    venue: "The Garden Chapel",
    city: "Cebu",
    colours: ["#7a8b6f", "#e9dcc9"],
    photo_url: null,
    note: null,
    note_from: null,
    start_date: null,
    items,
    extras: EXTRAS,
    total_value: items.reduce((t, i) => t + i.price, 0),
    package_name: "Bespoke Wedding Package",
    agreed_price: 10000,
    discount_pct: 50,
    deposit_pct: 50,
    progress: {},
    details: {},
    terms: buildTerms({ items, packageName: "Bespoke Wedding Package", pricing: { agreed: 10000, discountPct: 50, depositPct: 50 }, showExtras: true }),
    studio_signer: null,
    gift: DEFAULT_GIFT,
    signer_name: null,
    signature: null,
    signed_at: null,
    created_at: new Date().toISOString(),
  };
}
