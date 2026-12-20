import type { VercelRequest, VercelResponse } from "@vercel/node";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { Resend } from "resend";
import { clean, esc, isEmail, sendChecked } from "./email.js";
import { FROM, STUDIO_INBOX, layout } from "./support-mail.js";
import { captureError } from "./sentry.js";

// The client's package page (/package/<token>, supabase/package-agreements.sql).
//   GET  ?op=agreement&token=…        → what the page shows (never the internal fields)
//   POST ?op=agreement-sign            { token, name, signature, agree: true }
// The token in the link is the only key: the table itself is staff-only.
// Signing happens once (the update only matches a draft), then the signed copy is
// emailed to the client and to the studio, with the signature as an inline image.

const SITE = "https://thersvpstudio.com";
const TOKEN = /^[0-9a-f]{32}$/;
// The signature pad sends one SVG path in a 600×200 box: moves, lines and curves, numbers only.
const PATH = /^[MLQ0-9 .,-]+$/;
const MAX_PATH = 120_000;

const PUBLIC_FIELDS =
  "status, name_a, name_b, event_type, event_date, venue, city, colours, photo_url, note, note_from, start_date, items, extras, total_value, paid_in_full, amount_paid, show_amount_paid, terms, terms_version, studio_signer, gift, signer_name, signature, signed_at, created_at";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

type Item = { name: string; price: number; ready: string; includes: string[] };
type Term = { title: string; body: string };

export async function agreementHandler(db: SupabaseClient, req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");

  if (req.query.op === "agreement") {
    const token = String(req.query.token ?? "");
    if (!TOKEN.test(token)) return res.status(404).json({ error: "We couldn’t find this page." });
    const { data, error } = await db.from("package_agreements").select(PUBLIC_FIELDS).eq("token", token).neq("status", "void").maybeSingle();
    if (error) return res.status(500).json({ error: "Couldn’t load this page. Please try again." });
    if (!data) return res.status(404).json({ error: "We couldn’t find this page." });
    // amount_paid stays private unless the studio chose to show it.
    return res.status(200).json({ ...data, amount_paid: data.show_amount_paid ? data.amount_paid : null });
  }

  // op === "agreement-sign"
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
  const token = clean(body.token, 64);
  const name = clean(body.name, 160);
  const signature = typeof body.signature === "string" ? body.signature.trim() : "";
  if (!TOKEN.test(token)) return res.status(404).json({ error: "We couldn’t find this page." });
  if (body.agree !== true) return res.status(400).json({ error: "Please tick the box to agree." });
  if (name.length < 2) return res.status(400).json({ error: "Please type your full name." });
  if (signature.length < 20 || signature.length > MAX_PATH || !PATH.test(signature)) return res.status(400).json({ error: "Please sign in the box." });

  const ip = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || req.socket?.remoteAddress || "";
  const ipHash = ip ? createHash("sha256").update(`agreement:${ip}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`).digest("hex").slice(0, 32) : null;

  // Only a draft can be signed, and only once: the filter on status makes this atomic.
  const { data: signed, error } = await db
    .from("package_agreements")
    .update({
      status: "signed",
      signer_name: name,
      signature,
      signed_at: new Date().toISOString(),
      signer_ip_hash: ipHash,
      signer_agent: clean(req.headers["user-agent"], 300) || null,
    })
    .eq("token", token)
    .eq("status", "draft")
    .select(`id, email, token, ${PUBLIC_FIELDS}`)
    .maybeSingle();
  if (error) {
    captureError(error, "agreement-sign");
    return res.status(500).json({ error: "Couldn’t save your signature. Please try again." });
  }
  if (!signed) {
    const { data: row } = await db.from("package_agreements").select("status").eq("token", token).maybeSingle();
    if (row?.status === "signed") return res.status(409).json({ error: "This agreement has already been signed." });
    return res.status(404).json({ error: "We couldn’t find this page." });
  }

  // The copies. A failed email never undoes a signature: Studio shows whether they went out.
  try {
    await emailCopies(signed as unknown as SignedRow);
    await db.from("package_agreements").update({ emailed_at: new Date().toISOString() }).eq("id", (signed as { id: string }).id);
  } catch (e) {
    captureError(e, "agreement-sign email");
  }

  const { id: _id, email: _email, token: _token, ...out } = signed as Record<string, unknown>;
  return res.status(200).json({ ...out, amount_paid: out.show_amount_paid ? out.amount_paid : null });
}

type SignedRow = {
  email: string | null;
  token?: string;
  name_a: string;
  name_b: string | null;
  event_date: string | null;
  venue: string | null;
  items: Item[];
  total_value: number;
  paid_in_full: boolean;
  amount_paid: number | null;
  show_amount_paid: boolean;
  terms: Term[];
  studio_signer: string | null;
  gift: string | null;
  signer_name: string;
  signature: string;
  signed_at: string;
};

const peso = (n: number) => `₱${Math.round(n).toLocaleString("en-PH")}`;
const longDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00+08:00`).toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "Asia/Manila" });
const signedWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });

async function signaturePng(path: string) {
  const sharp = (await import("sharp")).default;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 200" width="1200" height="400"><path d="${path}" fill="none" stroke="#000727" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function emailCopies(a: SignedRow) {
  if (!resend) return console.warn("RESEND_API_KEY not set — skipped agreement emails");
  const names = esc(a.name_b ? `${a.name_a} & ${a.name_b}` : a.name_a);
  const png = await signaturePng(a.signature);
  const attachments = [{ filename: "signature.png", content: png, contentId: "signature" }];

  const items = a.items
    .map(
      (i) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid #e7e7e0;font-size:15px;color:#000727;"><strong>${esc(i.name)}</strong><br><span style="font-size:13px;color:#6b6b7c;">${esc(i.ready)} · ${i.includes.map(esc).join(" · ")}</span></td><td align="right" style="padding:10px 0 10px 12px;border-bottom:1px solid #e7e7e0;font-size:15px;color:#000727;white-space:nowrap;vertical-align:top;">${peso(i.price)}</td></tr>`,
    )
    .join("");
  const paidLine = a.paid_in_full
    ? `<tr><td style="padding:12px 0 0;font-size:15px;color:#000727;">${a.show_amount_paid && a.amount_paid != null ? `Paid in full: ${peso(a.amount_paid)}` : "Paid in full"}</td><td></td></tr>`
    : "";
  const terms = a.terms.map((t) => `<p style="margin:0 0 12px;"><strong>${esc(t.title)}.</strong> ${esc(t.body)}</p>`).join("");
  const sig = `<p style="margin:22px 0 0;font-size:13px;color:#6b6b7c;">Signed by</p>
<img src="cid:signature" width="240" alt="Signature of ${esc(a.signer_name)}" style="display:block;width:240px;height:auto;border:0;margin:4px 0;" />
<p style="margin:0;font-size:15px;color:#000727;"><strong>${esc(a.signer_name)}</strong>, ${esc(signedWhen(a.signed_at))}</p>
${a.studio_signer ? `<p style="margin:14px 0 0;font-size:15px;color:#000727;">For The RSVP Studio (Huna Creatives): <strong>${esc(a.studio_signer)}</strong></p>` : ""}`;

  const when = [a.event_date ? longDate(a.event_date) : "", a.venue ?? ""].filter(Boolean).map(esc).join(" · ");
  const document = `${when ? `<p style="margin:0 0 14px;color:#6b6b7c;">${when}</p>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}
<tr><td style="padding:12px 0 0;font-size:15px;color:#000727;">Total value</td><td align="right" style="padding:12px 0 0 12px;font-size:15px;color:#000727;"><strong>${peso(a.total_value)}</strong></td></tr>${paidLine}</table>
${a.gift?.trim() ? `<p style="margin:20px 0 0;padding:12px 14px;background:#f5f5f2;border-radius:10px;font-size:14px;line-height:1.6;color:#3c3d57;"><strong style="color:#000727;">A gift from us.</strong> ${esc(a.gift.trim())} No charge.</p>` : ""}
<div style="margin-top:22px;font-size:14px;line-height:1.6;color:#3c3d57;">${terms}</div>${sig}`;

  const sends: Promise<unknown>[] = [];
  if (a.email && isEmail(a.email))
    sends.push(
      sendChecked(resend, {
        from: FROM,
        to: a.email,
        replyTo: STUDIO_INBOX,
        subject: `Your package with The RSVP Studio, signed`,
        html: layout(
          `Thank you, ${esc(a.signer_name.split(" ")[0])}.`,
          `<p style="margin:0 0 18px;">Here’s a copy of your package and the agreement you signed. Keep it for your records. We’ll start with your monogram.</p>${document}`,
          a.token ? { label: "View your package", url: `${SITE}/package/${a.token}` } : null,
          "You’re receiving this because you signed your package with The RSVP Studio. Questions? Just reply to this email.",
          { ad: false, letter: true, promo: false },
        ),
        attachments,
      }),
    );
  sends.push(
    sendChecked(resend, {
      from: FROM,
      to: STUDIO_INBOX,
      subject: `Signed: ${a.name_b ? `${a.name_a} & ${a.name_b}` : a.name_a}’s package`,
      html: layout(`${names} signed their package.`, document, { label: "Open Agreements", url: `${SITE}/studio/agreements` }, undefined, { ad: false, letter: true }),
      attachments,
    }),
  );
  await Promise.all(sends);
}
