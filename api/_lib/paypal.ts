// PayPal Orders API v2 — "Card or PayPal" on our checkout page (src/pages/pay/PayPage.tsx).
// The browser shows PayPal's buttons; this file creates the order and captures it, so the
// amount is always ours and a payment is only marked paid after PayPal says COMPLETED.
// No webhook needed: nothing is charged until we call capture, and /pay retries the
// capture on reload if we crashed in between.
//
// Vercel env: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET (PayPal Developer → Apps & Credentials),
// PAYPAL_ENV = "live" | "sandbox" (default sandbox, so a forgotten env never takes real money).

const base = () => (process.env.PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");
export const paypalConfigured = () => !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
export const paypalPublicConfig = () => ({ clientId: process.env.PAYPAL_CLIENT_ID ?? null, env: process.env.PAYPAL_ENV === "live" ? "live" : "sandbox" });

let cached: { token: string; until: number } | null = null;
async function token() {
  if (cached && cached.until > Date.now()) return cached.token;
  const res = await fetch(`${base()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(10_000),
  });
  const json = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error_description?: string };
  if (!res.ok || !json.access_token) throw new Error(`PayPal auth: ${json.error_description ?? res.status}`);
  cached = { token: json.access_token, until: Date.now() + Math.max(60, (json.expires_in ?? 300) - 60) * 1000 };
  return cached.token;
}

async function call<T>(path: string, init: { method: "GET" | "POST"; body?: unknown; requestId?: string }): Promise<{ status: number; json: T }> {
  const res = await fetch(`${base()}${path}`, {
    method: init.method,
    headers: {
      Authorization: `Bearer ${await token()}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(init.requestId ? { "PayPal-Request-Id": init.requestId } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(20_000),
  });
  return { status: res.status, json: (await res.json().catch(() => ({}))) as T };
}

export type PaypalOrder = {
  id: string;
  status: "CREATED" | "SAVED" | "APPROVED" | "VOIDED" | "COMPLETED" | "PAYER_ACTION_REQUIRED";
  payment_source?: Record<string, unknown>;
  purchase_units?: {
    custom_id?: string;
    payments?: { captures?: { id: string; status: string; amount: { currency_code: string; value: string } }[] };
  }[];
  details?: { issue?: string; description?: string }[];
  message?: string;
};

const peso = (centavos: number) => (centavos / 100).toFixed(2);

export async function createPaypalOrder(o: { paymentId: string; amountCentavos: number; description: string }) {
  const { status, json } = await call<PaypalOrder>("/v2/checkout/orders", {
    method: "POST",
    body: {
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: o.paymentId,
          custom_id: o.paymentId,
          description: o.description.slice(0, 127),
          amount: { currency_code: "PHP", value: peso(o.amountCentavos) },
        },
      ],
      application_context: { brand_name: "The RSVP Studio", shipping_preference: "NO_SHIPPING", user_action: "PAY_NOW" },
    },
  });
  if (status >= 300 || !json.id) throw new Error(`PayPal create order: ${json.details?.[0]?.issue ?? json.message ?? status}`);
  return json.id;
}

export async function getPaypalOrder(orderId: string) {
  const { status, json } = await call<PaypalOrder>(`/v2/checkout/orders/${encodeURIComponent(orderId)}`, { method: "GET" });
  if (status >= 300) throw new Error(`PayPal get order: ${json.details?.[0]?.issue ?? json.message ?? status}`);
  return json;
}

/** Capture an approved order. Safe to call twice: an already-captured order is just read back. */
export async function capturePaypalOrder(orderId: string) {
  const { status, json } = await call<PaypalOrder>(`/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: "POST",
    body: {},
    requestId: `capture-${orderId}`,
  });
  if (status < 300) return json;
  if (json.details?.[0]?.issue === "ORDER_ALREADY_CAPTURED") return getPaypalOrder(orderId);
  const err = new Error(`PayPal capture: ${json.details?.[0]?.issue ?? json.message ?? status}`) as Error & { issue?: string };
  err.issue = json.details?.[0]?.issue;
  throw err;
}

/**
 * Did this order really pay this payment, in full? Returns the capture, or why not.
 * `pending`: PayPal took it but is holding it for review — the studio confirms it later.
 */
export function checkPaypalCapture(order: PaypalOrder, paymentId: string, amountCentavos: number) {
  const unit = order.purchase_units?.[0];
  const cap = unit?.payments?.captures?.[0];
  if (unit?.custom_id !== paymentId) return { ok: false as const, why: "order belongs to another payment" };
  if (!cap) return { ok: false as const, why: `order is ${order.status}, not captured` };
  if (cap.amount.currency_code !== "PHP" || cap.amount.value !== peso(amountCentavos)) return { ok: false as const, why: `amount ${cap.amount.currency_code} ${cap.amount.value} ≠ PHP ${peso(amountCentavos)}` };
  const method = order.payment_source && "card" in order.payment_source ? "card" : "paypal";
  if (cap.status === "COMPLETED") return { ok: true as const, pending: false, captureId: cap.id, method };
  if (cap.status === "PENDING") return { ok: true as const, pending: true, captureId: cap.id, method };
  return { ok: false as const, why: `capture ${cap.status}` };
}
