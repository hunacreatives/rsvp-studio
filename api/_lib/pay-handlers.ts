import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { capturePaypalOrder, checkPaypalCapture, createPaypalOrder, getPaypalOrder, paypalConfigured, paypalPublicConfig } from "./paypal.js";
import { fulfilPayment } from "./fulfil-payment.js";
import { methodLabel } from "./billing-mail.js";
import { esc } from "./email.js";
import { FROM, layout, makeSendMail, STUDIO_INBOX } from "./support-mail.js";
import { captureError } from "./sentry.js";

// Our checkout page (/pay/:id, src/pages/pay/PayPage.tsx) talks to these, through
// api/pay-checkout.ts?op=… (the Hobby plan's 12-function limit):
//   pay-config      GET   public PayPal client id, for the buttons
//   paypal-order    POST  { paymentId }            → { orderId }
//   paypal-capture  POST  { paymentId, orderId }   → { status: "paid" | "reviewing", next }
//   manual-claim    POST  { paymentId, method, reference }  "I've paid" by GCash / Maya / bank
//   manual-confirm  POST  { paymentId }            staff: the money arrived → deliver
//   manual-reject   POST  { paymentId }            staff: couldn't find it → tell the customer

const SITE = "https://thersvpstudio.com";
const db = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
const sendMail = makeSendMail(process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null);
const peso = (c: number) => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(c / 100);
const MANUAL_METHODS = ["gcash", "bdo", "bpi"] as const; // which of our QR codes they paid (src/pages/pay/payDetails.ts)

async function signedIn(req: VercelRequest) {
  const token = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await db.auth.getUser(token);
  return data?.user ?? null;
}

/** The payment, if it's this person's own (they started the checkout). */
async function ownPayment(id: unknown, userId: string) {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db.from("payments").select("*").eq("id", id).maybeSingle();
  return data && data.profile_id === userId ? data : null;
}

const nextUrl = (p: Record<string, any>, which: "success" | "back") => (p.return_urls?.[which] as string | undefined) ?? `${SITE}/account`;

export async function payHandler(req: VercelRequest, res: VercelResponse) {
  const op = String(req.query.op);
  res.setHeader("Cache-Control", "private, no-store");
  if (op === "pay-config") return res.status(200).json({ paypal: paypalConfigured() ? paypalPublicConfig() : null });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const user = await signedIn(req);
  if (!user) return res.status(401).json({ error: "Please sign in again to pay." });
  const body = (req.body ?? {}) as { paymentId?: string; orderId?: string; method?: string; reference?: string };

  if (op === "manual-confirm" || op === "manual-reject") {
    const { data: me } = await db.from("profiles").select("is_staff").eq("id", user.id).maybeSingle();
    if (!me?.is_staff) return res.status(403).json({ error: "Staff only." });
    const { data: p } = await db.from("payments").select("*").eq("id", String(body.paymentId ?? "")).maybeSingle();
    if (!p) return res.status(404).json({ error: "Payment not found." });
    if (p.status === "paid") return res.status(200).json({ status: "paid" });
    if (p.status !== "reviewing") return res.status(409).json({ error: "This payment isn’t waiting for a check." });
    if (op === "manual-reject") {
      await db.from("payments").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", p.id).eq("status", "reviewing");
      await tellCustomerNotFound(p).catch((e) => console.error("not-found email failed", e));
      return res.status(200).json({ status: "failed" });
    }
    try {
      const via = p.provider === "paypal" ? "PayPal held this payment for review; confirmed in the Studio." : "Paid by QR; confirmed in the Studio.";
      await fulfilPayment(db, sendMail, p, { method: p.method, reference: p.provider_ref, via });
      return res.status(200).json({ status: "paid" });
    } catch (e) {
      await captureError(e, "pay:manual-confirm", { payment: p.id });
      return res.status(500).json({ error: "Couldn’t finish this one. Try again in a minute." });
    }
  }

  const p = await ownPayment(body.paymentId, user.id);
  if (!p) return res.status(404).json({ error: "We couldn’t find that payment." });
  if (p.status === "paid") return res.status(200).json({ status: "paid", next: nextUrl(p, "success") });

  if (op === "paypal-order") {
    if (!paypalConfigured()) return res.status(503).json({ error: "Card and PayPal aren’t available right now. Pay by GCash, Maya or bank instead." });
    if (p.status !== "pending") return res.status(409).json({ error: p.status === "reviewing" ? "We’re already checking a payment for this." : "This checkout has ended. Go back and start again." });
    try {
      const orderId = await createPaypalOrder({ paymentId: p.id, amountCentavos: p.amount_centavos, description: p.description ?? "The RSVP Studio" });
      await db.from("payments").update({ provider: "paypal", provider_ref: orderId, updated_at: new Date().toISOString() }).eq("id", p.id);
      return res.status(200).json({ orderId });
    } catch (e) {
      await captureError(e, "pay:paypal-order", { payment: p.id });
      return res.status(502).json({ error: "PayPal didn’t answer. Try again, or pay by GCash, Maya or bank." });
    }
  }

  if (op === "paypal-capture") {
    const orderId = String(body.orderId ?? "");
    if (!orderId || orderId !== p.provider_ref) return res.status(400).json({ error: "That PayPal payment doesn’t match this checkout." });
    try {
      const current = await getPaypalOrder(orderId);
      const order = current.status === "COMPLETED" ? current : current.status === "APPROVED" ? await capturePaypalOrder(orderId) : current;
      const check = checkPaypalCapture(order, p.id, p.amount_centavos);
      if (!check.ok) {
        if (order.status === "CREATED" || order.status === "PAYER_ACTION_REQUIRED") return res.status(409).json({ error: "PayPal hasn’t finished this payment. Try again." });
        await captureError(new Error(`PayPal capture check failed: ${check.why}`), "pay:paypal-capture", { payment: p.id, order: orderId });
        return res.status(502).json({ error: "PayPal didn’t confirm the payment. Nothing was taken — try again or pay another way." });
      }
      if (check.pending) {
        // PayPal took it but is reviewing it: the studio confirms once PayPal releases it.
        await db.from("payments").update({ status: "reviewing", method: check.method, provider_ref: check.captureId, claimed_at: new Date().toISOString(), raw: order, updated_at: new Date().toISOString() }).eq("id", p.id).eq("status", "pending");
        await tellStudioToCheck({ ...p, method: check.method, provider: "paypal", provider_ref: check.captureId }, "PayPal is holding this payment for review. Confirm it once it shows as completed in PayPal.");
        return res.status(200).json({ status: "reviewing" });
      }
      await fulfilPayment(db, sendMail, p, { method: check.method, reference: check.captureId, raw: order, via: "From PayPal checkout.", extra: { provider: "paypal" } });
      return res.status(200).json({ status: "paid", next: nextUrl(p, "success") });
    } catch (e) {
      const issue = (e as { issue?: string }).issue;
      if (issue === "INSTRUMENT_DECLINED") return res.status(402).json({ error: "declined" });
      await captureError(e, "pay:paypal-capture", { payment: p.id, order: orderId });
      return res.status(502).json({ error: "We couldn’t confirm the payment with PayPal. Reload this page in a minute — you won’t be charged twice." });
    }
  }

  if (op === "manual-claim") {
    const method = MANUAL_METHODS.find((m) => m === body.method);
    const reference = String(body.reference ?? "").trim().slice(0, 64);
    if (!method) return res.status(400).json({ error: "Pick which QR you paid." });
    if (reference.replace(/\s/g, "").length < 4) return res.status(400).json({ error: "Add the reference number from your receipt." });
    if (p.status === "reviewing") return res.status(200).json({ status: "reviewing" });
    if (p.status !== "pending") return res.status(409).json({ error: "This checkout has ended. Go back and start again." });
    const nowIso = new Date().toISOString();
    const { data: upd } = await db
      .from("payments")
      .update({ status: "reviewing", provider: "manual", provider_ref: reference, method, claimed_at: nowIso, updated_at: nowIso })
      .eq("id", p.id)
      .eq("status", "pending")
      .select("id");
    if (upd?.length) await tellStudioToCheck({ ...p, method, provider: "manual", provider_ref: reference }, `Check ${methodLabel(method)} for ${peso(p.amount_centavos)} with reference ${esc(reference)}.`);
    return res.status(200).json({ status: "reviewing" });
  }

  return res.status(400).json({ error: "Unknown request." });
}

async function tellStudioToCheck(p: Record<string, any>, line: string) {
  const { data: who } = await db.from("profiles").select("email, full_name").eq("id", p.profile_id).maybeSingle();
  await sendMail({
    from: FROM,
    to: STUDIO_INBOX,
    subject: `🔎 Check a payment: ${peso(p.amount_centavos)} by ${methodLabel(p.method) || "QR"}`,
    html: layout(
      "A payment to confirm",
      `${esc(p.description ?? "")}<br>${esc(who?.full_name ?? "")}${who?.email ? ` · ${esc(who.email)}` : ""}<br><br>${line}<br><br>Then tap Confirm on the Studio overview. They get their receipt and whatever they paid for straight away.`,
      { label: "Open the Studio", url: `${SITE}/studio` },
      "From the checkout page.",
      { ad: false },
    ),
  }).catch((e) => console.error("check-payment alert failed", e));
}

async function tellCustomerNotFound(p: Record<string, any>) {
  const { data: who } = await db.from("profiles").select("email, full_name").eq("id", p.profile_id).maybeSingle();
  if (!who?.email) return;
  const first = esc(((who.full_name as string | null) ?? "").trim().split(/\s+/)[0] || "there");
  await sendMail(
    {
      from: FROM,
      to: who.email,
      replyTo: STUDIO_INBOX,
      subject: "We couldn’t find your payment yet",
      html: layout(
        "We couldn’t find your payment yet",
        `Hi ${first}. We looked for ${peso(p.amount_centavos)} by ${esc(methodLabel(p.method) || "transfer")} with reference <strong>${esc(p.provider_ref ?? "")}</strong> and couldn’t match it.<br><br>Reply with a screenshot of your receipt and we’ll sort it out. If it didn’t go through, you can pay again from your account.`,
        { label: "Open your account", url: `${SITE}/account` },
        "You’re receiving this because you started a payment on The RSVP Studio.",
        { promo: false },
      ),
    },
    `payment-not-found-${p.id}`,
  );
}
