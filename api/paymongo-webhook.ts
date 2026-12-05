import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { verifyPaymongoSignature } from "./_lib/paymongo.js";
import { makeSendMail } from "./_lib/support-mail.js";
import { captureError } from "./_lib/sentry.js";
import { fulfilPayment } from "./_lib/fulfil-payment.js";

// PayMongo → us, on checkout events. Checkout no longer uses PayMongo (Individual accounts
// lost live keys, Dec 2026: see api/_lib/paypal.ts); this stays for any old sessions and in
// case the account is upgraded later. Register once in the PayMongo dashboard:
//   https://thersvpstudio.com/api/paymongo-webhook
//   events: checkout_session.payment.paid, payment.paid, payment.failed
// then put its signing secret in Vercel as PAYMONGO_WEBHOOK_SECRET.
// Web-standard handler: the signature check needs the raw body byte for byte.
//
// A paid invoice is marked paid (+ receipt email); a paid DIY website lets the
// builder publish it (the publish guard in supabase/payments.sql checks payments).
// PayMongo sends BOTH checkout_session.payment.paid and payment.paid, possibly at
// once — the `fulfilled` compare-and-swap makes sure only one does the work.

const ok = () => Response.json({ ok: true });

export async function POST(request: Request) {
  const raw = await request.text();
  // The secret was saved in Vercel as PAYMONGO_WEBOOK_SECRET (missing "H"): accept either name.
  const secret = process.env.PAYMONGO_WEBHOOK_SECRET || process.env.PAYMONGO_WEBOOK_SECRET || "";
  if (!secret) await captureError(new Error("PAYMONGO_WEBHOOK_SECRET is not set: payments can't be confirmed"), "paymongo-webhook");
  if (!verifyPaymongoSignature(raw, request.headers.get("paymongo-signature"), secret)) {
    await captureError(new Error("PayMongo webhook signature rejected"), "paymongo-webhook");
    return new Response("bad signature", { status: 401 });
  }
  let evt: { data?: { attributes?: { type?: string; data?: { id?: string; attributes?: Record<string, any> } } } };
  try {
    evt = JSON.parse(raw);
  } catch {
    return new Response("bad json", { status: 400 });
  }

  const db = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const sendMail = makeSendMail(process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null);

  const type = evt.data?.attributes?.type ?? "";
  const resource = evt.data?.attributes?.data ?? {};
  const attrs = resource.attributes ?? {};
  const paymentId: string | undefined = attrs.metadata?.payment_id;
  const sessionId = type.startsWith("checkout_session") ? resource.id : undefined;

  let payment: Record<string, any> | null = null;
  if (paymentId) payment = (await db.from("payments").select("*").eq("id", paymentId).maybeSingle()).data;
  if (!payment && sessionId) payment = (await db.from("payments").select("*").eq("checkout_session_id", sessionId).maybeSingle()).data;
  if (!payment) {
    console.warn("paymongo-webhook: no matching payment", { type, paymentId, sessionId });
    return ok(); // acknowledge so PayMongo stops retrying
  }

  if (type === "payment.failed") {
    if (payment.status === "pending") await db.from("payments").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", payment.id);
    return ok();
  }
  if (type !== "checkout_session.payment.paid" && type !== "payment.paid") return ok();

  const pm = attrs.payments?.[0] ?? (type === "payment.paid" ? resource : null);
  const method: string | null = attrs.payment_method_used ?? pm?.attributes?.source?.type ?? null;
  const pmId: string | null = pm?.id ?? null;

  try {
    await fulfilPayment(db, sendMail, payment, { method, reference: pmId, raw: evt, via: "From the PayMongo payment system.", extra: { paymongo_payment_id: pmId } });
    return ok();
  } catch (e) {
    console.error("paymongo-webhook: fulfilment failed — released for retry", e);
    await captureError(e, "paymongo-webhook", { payment: payment.id });
    return new Response("retry", { status: 500 });
  }
}
