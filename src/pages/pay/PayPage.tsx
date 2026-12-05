import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { CONFIRM_WINDOW, PAY_ACCOUNTS, type PayAccount } from "./payDetails";

// Our checkout (api/pay-checkout.ts sends people here instead of PayMongo). Two ways to pay:
//   • GCash, Maya or a bank app — one QR Ph code, then the reference number. The studio
//     confirms it (Studio → Overview) and the receipt + whatever they bought follows.
//   • Card or PayPal — PayPal's buttons; captured on our server, unlocked straight away.
// Server side: api/_lib/pay-handlers.ts.

type Payment = {
  id: string;
  status: "pending" | "reviewing" | "paid" | "failed" | "expired";
  amount_centavos: number;
  description: string | null;
  provider: string | null;
  provider_ref: string | null;
  return_urls: { success?: string; cancel?: string; back?: string } | null;
};
type PaypalConfig = { clientId: string; env: "live" | "sandbox" } | null;
type Method = "qr" | "paypal";

const peso = (c: number) => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(c / 100);

async function post(op: string, body: Record<string, unknown>) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(`/api/pay-checkout?op=${op}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: string; orderId?: string; status?: string; next?: string };
  return { ok: res.ok, status: res.status, json };
}

export default function PayPage() {
  const { paymentId = "" } = useParams();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "signin" | "missing">("loading");
  const [paypal, setPaypal] = useState<PaypalConfig>(null);
  const [method, setMethod] = useState<Method>("qr");

  useEffect(() => {
    document.title = "Checkout · The RSVP Studio";
    (async () => {
      // Dev-only look at the page without a real checkout: /pay/preview (?paypal=1, ?state=reviewing).
      if (import.meta.env.DEV && paymentId === "preview") {
        const q = new URLSearchParams(window.location.search);
        setPayment({ id: "preview", status: (q.get("state") as Payment["status"]) ?? "pending", amount_centavos: 44900, description: "Jouji & Aj: Event Website (Premium Template)", provider: null, provider_ref: null, return_urls: { back: "/", cancel: "/", success: "/" } });
        if (q.get("paypal")) setPaypal({ clientId: "sb", env: "sandbox" });
        if (q.get("paypal") === "open") setMethod("paypal");
        return setState("ready");
      }
      const { data } = await supabase.auth.getSession();
      if (!data.session) return setState("signin");
      const [{ data: p }, cfg] = await Promise.all([
        supabase.from("payments").select("id, status, amount_centavos, description, provider, provider_ref, return_urls").eq("id", paymentId).maybeSingle(),
        fetch("/api/pay-checkout?op=pay-config").then((r) => r.json()).catch(() => ({ paypal: null })),
      ]);
      if (!p) return setState("missing");
      setPaypal(cfg.paypal ?? null);
      // Back after a PayPal approval we never captured (closed tab, network)? Finish it now.
      if (p.status === "pending" && p.provider === "paypal" && p.provider_ref) {
        const r = await post("paypal-capture", { paymentId: p.id, orderId: p.provider_ref });
        if (r.ok && r.json.status === "paid" && r.json.next) return window.location.replace(r.json.next);
        if (r.ok && r.json.status === "reviewing") p.status = "reviewing";
      }
      setPayment(p as Payment);
      setState("ready");
    })();
  }, [paymentId]);

  return (
    <div className="min-h-screen bg-[var(--paper)] px-4 pb-16 pt-6 font-[var(--font-body)] text-[var(--ink)] sm:pt-10">
      <div className="mx-auto w-full max-w-[920px]">
        <div className="mb-6 flex items-center justify-between sm:mb-8">
          <Link to="/" aria-label="The RSVP Studio">
            <img src="/brand/logotype-dark.png" alt="The RSVP Studio" width={118} className="h-auto w-[118px]" />
          </Link>
          <span className="inline-flex items-center gap-1.5 text-[13px] text-[var(--slate)]">
            <i className="ri-lock-line" aria-hidden /> Secure checkout
          </span>
        </div>

        {state === "loading" ? (
          <Card>
            <p className="py-10 text-center text-[15px] text-[var(--slate)]">Getting your checkout ready…</p>
          </Card>
        ) : state === "signin" ? (
          <Notice title="Sign in to pay" body="Your checkout is saved to your account." cta={{ label: "Sign in", to: "/account" }} />
        ) : state === "missing" || !payment ? (
          <Notice title="We couldn’t find this checkout" body="It may belong to another account. Start again from your website." cta={{ label: "Go to your account", to: "/account" }} />
        ) : payment.status === "paid" ? (
          <Notice title="This is paid" body="Thank you. Everything you paid for is on." cta={{ label: "Continue", href: payment.return_urls?.success ?? "/account" }} />
        ) : payment.status === "reviewing" ? (
          <Reviewing payment={payment} />
        ) : payment.status !== "pending" ? (
          <Notice title="This checkout has ended" body="Nothing was charged. Start again from your website whenever you’re ready." cta={{ label: "Back", href: payment.return_urls?.back ?? "/account" }} />
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <Summary payment={payment} />
            <Card>
              <h1 className="font-display text-[1.45rem] font-semibold leading-tight">How would you like to pay?</h1>
              <div className="mt-4 grid gap-2.5" role="radiogroup" aria-label="Payment method">
                <MethodOption on={method === "qr"} onPick={() => setMethod("qr")} icon="ri-qr-code-line" title="GCash, Maya or bank app" sub="Scan a QR. No fees from us." />
                {paypal ? <MethodOption on={method === "paypal"} onPick={() => setMethod("paypal")} icon="ri-bank-card-line" title="Card or PayPal" sub="Visa, Mastercard or your PayPal. Unlocks right away." /> : null}
              </div>
              <div className="mt-5 border-t border-[var(--line)] pt-5">
                {method === "qr" || !paypal ? <QrPay payment={payment} onDone={() => setPayment({ ...payment, status: "reviewing" })} /> : <PaypalPay payment={payment} config={paypal} />}
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <section className="rounded-[22px] border border-[var(--line)] bg-white p-5 sm:p-7">{children}</section>;
}

function Notice({ title, body, cta }: { title: string; body: string; cta: { label: string; to?: string; href?: string } }) {
  const cls = "mt-6 inline-flex h-12 items-center justify-center rounded-full bg-[var(--ink)] px-7 text-[15px] font-semibold text-white";
  return (
    <div className="mx-auto max-w-[480px]">
      <Card>
        <div className="py-4 text-center">
          <h1 className="font-display text-[1.6rem] font-semibold leading-tight">{title}</h1>
          <p className="mt-2 text-balance text-[15px] text-[var(--slate)]">{body}</p>
          {cta.to ? (
            <Link to={cta.to} className={cls}>
              {cta.label}
            </Link>
          ) : (
            <a href={cta.href} className={cls}>
              {cta.label}
            </a>
          )}
        </div>
      </Card>
    </div>
  );
}

function Summary({ payment }: { payment: Payment }) {
  const [what, item] = splitDescription(payment.description);
  return (
    <section className="rounded-[22px] border border-[var(--line)] bg-white p-5 sm:p-7">
      <p className="text-[13px] font-medium uppercase tracking-[0.08em] text-[var(--slate)]">You’re paying for</p>
      <p className="mt-2 font-display text-[1.3rem] font-semibold leading-snug">{what}</p>
      {item ? <p className="mt-1 text-[14.5px] text-[var(--slate)]">{item}</p> : null}
      <div className="mt-6 flex items-baseline justify-between border-t border-[var(--line)] pt-4">
        <span className="text-[15px] text-[var(--slate)]">Total</span>
        <span className="font-display text-[1.7rem] font-semibold">{peso(payment.amount_centavos)}</span>
      </div>
      <p className="mt-1 text-right text-[12.5px] text-[var(--slate)]">One time. No subscription.</p>
      {payment.return_urls?.cancel ? (
        <a href={payment.return_urls.cancel} className="mt-5 inline-flex items-center gap-1 text-[14px] text-[var(--slate)] underline-offset-2 hover:underline">
          <i className="ri-arrow-left-line" aria-hidden /> Back without paying
        </a>
      ) : null}
    </section>
  );
}

/** "Jouji & Aj: Event Website (Premium Template)" → ["Jouji & Aj", "Event Website (Premium Template)"]. */
function splitDescription(d: string | null): [string, string | null] {
  if (!d) return ["Your order", null];
  const i = d.indexOf(": ");
  return i > 0 ? [d.slice(0, i).replace(/\s+/g, " "), d.slice(i + 2)] : [d, null];
}

function MethodOption({ on, onPick, icon, title, sub }: { on: boolean; onPick: () => void; icon: string; title: string; sub: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={`flex w-full items-center gap-3.5 rounded-[16px] border px-4 py-3.5 text-left transition-colors ${on ? "border-[var(--ink)] bg-[var(--warm-white)] shadow-[0_0_0_1px_var(--ink)]" : "border-[var(--line)] bg-white hover:border-[#c9c9c0]"}`}
    >
      <i className={`${icon} grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--paper)] text-[20px]`} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-[15.5px] font-semibold">{title}</span>
        <span className="block text-[13.5px] text-[var(--slate)]">{sub}</span>
      </span>
      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-[var(--ink)]" : "border-[#c9c9c0]"}`} aria-hidden>
        {on ? <span className="h-2.5 w-2.5 rounded-full bg-[var(--ink)]" /> : null}
      </span>
    </button>
  );
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text).catch(() => {});
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
      className="shrink-0 rounded-full border border-[var(--line)] px-3 py-1 text-[13px] font-medium hover:border-[#c9c9c0]"
    >
      {done ? "Copied" : label}
    </button>
  );
}

function QrPay({ payment, onDone }: { payment: Payment; onDone: () => void }) {
  const [account, setAccount] = useState<PayAccount>(PAY_ACCOUNTS[0]);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amount = peso(payment.amount_centavos);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (reference.replace(/\s/g, "").length < 4) return setError("Add the reference number from your receipt.");
    setBusy(true);
    const r = await post("manual-claim", { paymentId: payment.id, method: account.id, reference });
    setBusy(false);
    if (!r.ok) return setError(r.json.error ?? "That didn’t go through. Try again.");
    onDone();
  };

  return (
    <div>
      <ol className="m-0 grid list-none gap-5 p-0">
        <Step n={1} title={`Pay ${amount} with the QR`}>
          <div className="mt-3 rounded-[18px] bg-[var(--paper)] p-4">
            <div className="flex gap-1 rounded-full bg-white p-1" role="tablist" aria-label="Pay to">
              {PAY_ACCOUNTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="tab"
                  aria-selected={account.id === a.id}
                  onClick={() => setAccount(a)}
                  className={`h-9 flex-1 rounded-full text-[14px] font-semibold transition-colors ${account.id === a.id ? "bg-[var(--ink)] text-white" : "text-[var(--slate)] hover:text-[var(--ink)]"}`}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-center text-[12.5px] text-[var(--slate)]">Any app can pay any of these. Same bank or wallet is free.</p>
            <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row sm:items-start">
              <img key={account.id} src={account.qr} alt={`QR code to pay ${account.shownAs} by ${account.label}`} width={180} height={180} className="h-[180px] w-[180px] shrink-0 rounded-[12px] bg-white object-contain p-2" />
              <div className="w-full min-w-0 text-[14px]">
                <p className="text-[var(--slate)]">
                  Scan it in your app and enter <strong className="text-[var(--ink)]">{amount}</strong>. On your phone, save it first and use <strong className="text-[var(--ink)]">Upload QR</strong>.
                </p>
                <a href={account.qrSave} download={`the-rsvp-studio-${account.id}-qr.png`} className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-4 text-[14px] font-medium">
                  <i className="ri-download-2-line" aria-hidden /> Save QR
                </a>
                <dl className="mt-4 grid gap-2">
                  <Row label="Amount" value={amount} copy={(payment.amount_centavos / 100).toFixed(2)} />
                  <Row label="Shows as" value={account.shownAs} />
                </dl>
              </div>
            </div>
          </div>
        </Step>
        <Step n={2} title="Tell us it’s done">
          <form onSubmit={submit} className="mt-3 grid gap-3">
            <label className="grid gap-1.5 text-[14px]">
              <span className="font-medium">Reference number from your {account.label} receipt</span>
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                inputMode="numeric"
                autoComplete="off"
                placeholder="e.g. 1234 567 891011"
                className="h-12 rounded-[14px] border border-[var(--line)] bg-white px-4 text-[16px] outline-none focus:border-[var(--ink)]"
              />
            </label>
            {error ? <p className="text-[14px] text-[#b4311b]">{error}</p> : null}
            <button type="submit" disabled={busy} className="h-12 rounded-full bg-[var(--ink)] text-[15.5px] font-semibold text-white disabled:opacity-60">
              {busy ? "Sending…" : `I’ve paid ${amount}`}
            </button>
            <p className="text-center text-[13px] text-[var(--slate)]">We’ll confirm it {CONFIRM_WINDOW} and email you.</p>
          </form>
        </Step>
      </ol>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="min-w-0 list-none">
      <p className="flex items-center gap-2.5 text-[15.5px] font-semibold">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--ink)] text-[12.5px] text-white">{n}</span>
        {title}
      </p>
      {children}
    </li>
  );
}

function Row({ label, value, copy }: { label: string; value: string; copy?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="shrink-0 text-[var(--slate)]">{label}</dt>
      <dd className="flex min-w-0 items-center gap-2 font-medium">
        <span className="truncate">{value}</span>
        {copy ? <CopyButton text={copy} /> : null}
      </dd>
    </div>
  );
}

function Reviewing({ payment }: { payment: Payment }) {
  return (
    <div className="mx-auto max-w-[520px]">
      <Card>
        <div className="py-4 text-center">
          <i className="ri-time-line text-[34px] text-[var(--ink)]" aria-hidden />
          <h1 className="mt-2 font-display text-[1.6rem] font-semibold leading-tight">We’re confirming your payment</h1>
          <p className="mt-2 text-balance text-[15px] text-[var(--slate)]">
            Thank you. We’ll check your {peso(payment.amount_centavos)} {CONFIRM_WINDOW} and email you the moment it’s done. You don’t need to do anything else.
          </p>
          <a href={payment.return_urls?.back ?? "/account"} className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-[var(--ink)] px-7 text-[15px] font-semibold text-white">
            Back to your website
          </a>
          <p className="mt-4 text-[13px] text-[var(--slate)]">
            Paid the wrong amount? Reply to any of our emails or{" "}
            <Link to="/account/help/contact" className="underline underline-offset-2">
              message us
            </Link>
            .
          </p>
        </div>
      </Card>
    </div>
  );
}

// ---- Card or PayPal ----------------------------------------------------------

type PaypalButtons = { render: (el: HTMLElement) => Promise<void>; close?: () => Promise<void>; isEligible?: () => boolean };
declare global {
  interface Window {
    paypal?: {
      Buttons: (o: {
        style?: Record<string, unknown>;
        createOrder: () => Promise<string>;
        onApprove: (d: { orderID: string }, actions: { restart: () => Promise<void> }) => Promise<void>;
        onCancel?: () => void;
        onError?: (e: unknown) => void;
      }) => PaypalButtons;
    };
  }
}

let sdk: Promise<void> | null = null;
function loadPaypal(clientId: string) {
  sdk ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=PHP&intent=capture&components=buttons&enable-funding=card&disable-funding=paylater,venmo,credit`;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      sdk = null;
      reject(new Error("PayPal didn’t load"));
    };
    document.head.appendChild(s);
  });
  return sdk;
}

function PaypalPay({ payment, config }: { payment: Payment; config: NonNullable<PaypalConfig> }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "working" | "failed">("loading");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let buttons: PaypalButtons | null = null;
    let live = true;
    loadPaypal(config.clientId)
      .then(() => {
        if (!live || !box.current || !window.paypal) return;
        buttons = window.paypal.Buttons({
          style: { layout: "vertical", shape: "pill", label: "pay", height: 48 },
          createOrder: async () => {
            setMessage(null);
            const r = await post("paypal-order", { paymentId: payment.id });
            if (!r.ok || !r.json.orderId) {
              setMessage(r.json.error ?? "PayPal didn’t answer. Try again.");
              throw new Error("order failed");
            }
            return r.json.orderId;
          },
          onApprove: async (d, actions) => {
            setState("working");
            const r = await post("paypal-capture", { paymentId: payment.id, orderId: d.orderID });
            if (r.status === 402) {
              setState("ready");
              setMessage("Your card was declined. Try another card, or pay by GCash, Maya or bank.");
              return actions.restart();
            }
            if (r.ok && r.json.status === "paid") return window.location.assign(r.json.next ?? payment.return_urls?.success ?? "/account");
            if (r.ok && r.json.status === "reviewing") return window.location.reload();
            setState("ready");
            setMessage(r.json.error ?? "We couldn’t confirm the payment. Reload this page in a minute — you won’t be charged twice.");
          },
          onCancel: () => setMessage("Payment cancelled. Nothing was charged."),
          onError: () => setMessage((m) => m ?? "PayPal ran into a problem. Try again, or pay by GCash, Maya or bank."),
        });
        return buttons.render(box.current).then(() => live && setState("ready"));
      })
      .catch(() => live && setState("failed"));
    return () => {
      live = false;
      buttons?.close?.().catch(() => {});
    };
  }, [config.clientId, payment.id, payment.return_urls?.success]);

  return (
    <div>
      {config.env === "sandbox" ? <p className="mb-3 rounded-[12px] bg-[#fdf6e3] px-3 py-2 text-[13px] text-[#6b4d00]">Test mode: PayPal sandbox. No real money moves.</p> : null}
      {state === "failed" ? (
        <p className="text-[14.5px] text-[var(--slate)]">PayPal didn’t load. Check your connection and reload, or pay by GCash, Maya or bank.</p>
      ) : (
        <>
          {state === "loading" ? <p className="py-6 text-center text-[14px] text-[var(--slate)]">Loading PayPal…</p> : null}
          {state === "working" ? <p className="py-2 text-center text-[14.5px] font-medium">Confirming your payment…</p> : null}
          <div ref={box} className={state === "working" ? "pointer-events-none opacity-50" : ""} />
          <p className="mt-2 text-center text-[13px] text-[var(--slate)]">Use a debit or credit card, or log in to PayPal.</p>
        </>
      )}
      {message ? <p className="mt-3 text-center text-[14px] text-[#b4311b]">{message}</p> : null}
    </div>
  );
}
