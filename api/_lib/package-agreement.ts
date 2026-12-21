import type { VercelRequest, VercelResponse } from "@vercel/node";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createHash, randomUUID } from "node:crypto";
import { Resend } from "resend";
import { clean, esc, isEmail, sendChecked } from "./email.js";
import { FROM, STUDIO_INBOX, layout } from "./support-mail.js";
import { captureError } from "./sentry.js";
import { presign, r2PublicUrl, r2Ready } from "./r2.js";
import { agreementPdf, type PdfAgreement } from "./agreement-pdf.js";

// A bespoke client's package (supabase/package-agreements.sql + -v2.sql).
//   GET  ?op=agreement&token=…      → what their pages show (never the internal fields)
//   POST ?op=agreement-sign          { token, name, signature, agree: true } → signed once, PDF emailed
//   GET  ?op=agreement-pdf&token=…   → the signed contract as a PDF
//   POST ?op=agreement-details       { token, stage, values } → a details form (signed, stage open)
//   POST ?op=agreement-upload        { token, contentType, size } → a presigned R2 upload for a photo
// The token in the link is the only key: the table itself is staff-only.

const SITE = "https://thersvpstudio.com";
const TOKEN = /^[0-9a-f]{32}$/;
// The signature pad sends one SVG path in a 600×200 box: moves, lines and curves, numbers only.
const PATH = /^[MLQ0-9 .,-]+$/;
const MAX_PATH = 120_000;
const STAGES = ["std", "monogram", "website", "print", "seal"] as const;
const STAGE_NAME: Record<string, string> = { std: "save the date", monogram: "monogram", website: "website", print: "printed invitations", seal: "seal" };
const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" };
const MAX_UPLOAD = 15 * 1024 * 1024;
const MAX_UPLOADS = 120; // photos per agreement, across every form

const PUBLIC_FIELDS =
  "status, name_a, name_b, event_type, event_date, venue, city, colours, photo_url, note, note_from, start_date, items, extras, total_value, package_name, agreed_price, discount_pct, deposit_pct, progress, details, terms, terms_version, studio_signer, gift, signer_name, signature, signer2_name, signature2, signed_at, created_at";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const notFound = (res: VercelResponse) => res.status(404).json({ error: "We couldn’t find this page." });

type Row = PdfAgreement & {
  id: string;
  email: string | null;
  token: string;
  status: string;
  signature: string;
  signature2: string | null;
  progress: { stages?: Record<string, { status: string; at?: string }> } & Record<string, unknown>;
  details: Record<string, unknown>;
  uploads: number;
};

const strip = (r: Record<string, unknown>) => {
  const { id: _id, email: _email, token: _token, uploads: _uploads, ...out } = r;
  return out;
};

export async function agreementHandler(db: SupabaseClient, req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  const op = String(req.query.op);

  if (op === "agreement" || op === "agreement-pdf") {
    const token = String(req.query.token ?? "");
    if (!TOKEN.test(token)) return notFound(res);
    const { data, error } = await db.from("package_agreements").select(`id, email, token, uploads, ${PUBLIC_FIELDS}`).eq("token", token).neq("status", "void").maybeSingle();
    if (error) return res.status(500).json({ error: "Couldn’t load this page. Please try again." });
    if (!data) return notFound(res);
    if (op === "agreement") return res.status(200).json(strip(data));
    const row = data as unknown as Row;
    if (row.status !== "signed") return res.status(409).json({ error: "This agreement hasn’t been signed yet." });
    const pdf = await agreementPdf(row, await signaturePng(row.signature), row.signature2 ? await signaturePng(row.signature2) : null);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fileName(row)}"`);
    return res.status(200).send(pdf);
  }

  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
  const token = clean(body.token, 64);
  if (!TOKEN.test(token)) return notFound(res);

  if (op === "agreement-details") return details(db, token, body, res);
  if (op === "agreement-upload") return upload(db, token, body, res);

  // op === "agreement-sign": one signer, or both partners when the agreement has two names.
  //   body.signers: [{ name, signature }, …]   (older pages send name + signature)
  const raw = Array.isArray(body.signers) ? (body.signers as Record<string, unknown>[]).slice(0, 2) : [{ name: body.name, signature: body.signature }];
  const capitalWords = (v: string) => v.replace(/(^|[\s-])(\p{L})/gu, (_, pre: string, c: string) => pre + c.toUpperCase());
  const signers = raw.map((x) => ({ name: capitalWords(clean(x?.name, 160)), signature: typeof x?.signature === "string" ? x.signature.trim() : "" }));
  if (body.agree !== true) return res.status(400).json({ error: "Please tick the box to agree." });
  const { data: who } = await db.from("package_agreements").select("status, name_a, name_b").eq("token", token).maybeSingle();
  if (!who) return notFound(res);
  if (who.status === "signed") return res.status(409).json({ error: "This agreement has already been signed." });
  const needed = who.name_b?.trim() ? 2 : 1;
  if (signers.length < needed) return res.status(400).json({ error: "You both need to sign." });
  for (const [k, x] of signers.entries()) {
    const label = needed > 1 ? (k === 0 ? who.name_a : who.name_b) : "";
    if (x.name.length < 2) return res.status(400).json({ error: label ? `${label}, please write your full name.` : "Please write your full name." });
    if (x.signature.length < 20 || x.signature.length > MAX_PATH || !PATH.test(x.signature))
      return res.status(400).json({ error: label ? `${label}, please sign above your name.` : "Please sign above your name." });
  }
  const [first, second] = signers;

  const ip = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || req.socket?.remoteAddress || "";
  const ipHash = ip ? createHash("sha256").update(`agreement:${ip}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`).digest("hex").slice(0, 32) : null;

  // Only a draft can be signed, and only once: the filter on status makes this atomic.
  const { data: signed, error } = await db
    .from("package_agreements")
    .update({
      status: "signed",
      signer_name: first.name,
      signature: first.signature,
      signer2_name: needed > 1 ? second.name : null,
      signature2: needed > 1 ? second.signature : null,
      signed_at: new Date().toISOString(),
      signer_ip_hash: ipHash,
      signer_agent: clean(req.headers["user-agent"], 300) || null,
    })
    .eq("token", token)
    .eq("status", "draft")
    .select(`id, email, token, uploads, ${PUBLIC_FIELDS}`)
    .maybeSingle();
  if (error) {
    captureError(error, "agreement-sign");
    return res.status(500).json({ error: "Couldn’t save your signature. Please try again." });
  }
  if (!signed) {
    const { data: row } = await db.from("package_agreements").select("status").eq("token", token).maybeSingle();
    if (row?.status === "signed") return res.status(409).json({ error: "This agreement has already been signed." });
    return notFound(res);
  }

  // The copies. A failed email never undoes a signature: Studio shows whether they went out.
  try {
    await emailSigned(signed as unknown as Row);
    await db.from("package_agreements").update({ emailed_at: new Date().toISOString() }).eq("id", (signed as { id: string }).id);
  } catch (e) {
    captureError(e, "agreement-sign email");
  }
  return res.status(200).json(strip(signed));
}

/** One details form. Only after signing, and only while that stage is open (or sent and not started). */
async function details(db: SupabaseClient, token: string, body: Record<string, unknown>, res: VercelResponse) {
  const stage = String(body.stage ?? "");
  if (!(STAGES as readonly string[]).includes(stage)) return res.status(400).json({ error: "That form doesn’t exist." });
  const { data, error } = await db.from("package_agreements").select("id, status, progress, details, name_a, name_b").eq("token", token).maybeSingle();
  if (error) return res.status(500).json({ error: "Couldn’t send your details. Please try again." });
  if (!data || data.status !== "signed") return notFound(res);
  const status = (data.progress as Row["progress"])?.stages?.[stage]?.status;
  if (status !== "open" && status !== "submitted") return res.status(409).json({ error: "This form isn’t open right now. Message us in your Viber group." });

  // Only short text, and photos we stored for this agreement.
  const raw = body.values && typeof body.values === "object" ? (body.values as Record<string, unknown>) : {};
  const mine = `${process.env.R2_PUBLIC_BASE_URL?.replace(/\/$/, "") ?? ""}/packages/${data.id}/`;
  const values: Record<string, string | string[]> = {};
  for (const [k, v] of Object.entries(raw).slice(0, 40)) {
    if (!/^[a-z_]{1,32}$/.test(k)) continue;
    if (typeof v === "string") values[k] = v.trim().slice(0, 8000);
    else if (Array.isArray(v)) values[k] = v.filter((u): u is string => typeof u === "string" && u.startsWith(mine) && u.length < 400).slice(0, 30);
  }
  for (const [k, v] of Object.entries(values))
    if (k.endsWith("_link") && typeof v === "string" && v && !/^https?:\/\//i.test(v)) return res.status(400).json({ error: "Please paste the full link, starting with https://" });
  if (JSON.stringify(values).length > 100_000) return res.status(400).json({ error: "That’s a lot of text. Please shorten it a little." });

  const now = new Date().toISOString();
  const progress = { ...(data.progress as Row["progress"]) };
  progress.stages = { ...(progress.stages ?? {}), [stage]: { status: "submitted", at: now } };
  const { data: saved, error: e2 } = await db
    .from("package_agreements")
    .update({ details: { ...(data.details as Record<string, unknown>), [stage]: values }, progress })
    .eq("id", data.id)
    .eq("status", "signed")
    .select(`id, email, token, uploads, ${PUBLIC_FIELDS}`)
    .single();
  if (e2) {
    captureError(e2, "agreement-details");
    return res.status(500).json({ error: "Couldn’t send your details. Please try again." });
  }

  if (resend) {
    const names = data.name_b ? `${data.name_a} & ${data.name_b}` : data.name_a;
    await sendChecked(resend, {
      from: FROM,
      to: STUDIO_INBOX,
      subject: `${names} sent their ${STAGE_NAME[stage]} details`,
      html: layout(
        `${esc(names)} sent their ${STAGE_NAME[stage]} details.`,
        `<p style="margin:0;">${status === "submitted" ? "They updated what they sent before." : "Their form is in."} Open Agreements → Next steps to see it and move the stage along.</p>`,
        { label: "Open Agreements", url: `${SITE}/studio/agreements` },
        undefined,
        { ad: false, letter: true },
      ),
    }).catch((e) => captureError(e, "agreement-details email"));
  }
  return res.status(200).json(strip(saved));
}

/** A presigned upload for one photo in a details form. */
async function upload(db: SupabaseClient, token: string, body: Record<string, unknown>, res: VercelResponse) {
  if (!r2Ready()) return res.status(503).json({ error: "Uploads aren’t available right now. Please paste a Google Drive link instead." });
  const contentType = String(body.contentType ?? "");
  const size = Number(body.size);
  if (!IMAGE_TYPES[contentType]) return res.status(400).json({ error: "Please choose a photo (JPEG, PNG, WebP or HEIC)." });
  if (!Number.isInteger(size) || size <= 0) return res.status(400).json({ error: "That file looks empty." });
  if (size > MAX_UPLOAD) return res.status(400).json({ error: "That photo is over 15 MB. Please choose a smaller one, or share a Google Drive link." });
  const { data } = await db.from("package_agreements").select("id, status, uploads").eq("token", token).maybeSingle();
  if (!data || data.status !== "signed") return notFound(res);
  if ((data.uploads ?? 0) >= MAX_UPLOADS) return res.status(429).json({ error: "You’ve uploaded a lot of photos. Please share the rest as a Google Drive link." });
  await db.from("package_agreements").update({ uploads: (data.uploads ?? 0) + 1 }).eq("id", data.id);

  const key = `packages/${data.id}/${randomUUID()}.${IMAGE_TYPES[contentType]}`;
  const headers = { "Content-Type": contentType, "Cache-Control": "public, max-age=31536000, immutable" };
  return res.status(200).json({
    uploadUrl: presign("PUT", key, { ...headers, "Content-Length": String(size) }, 300),
    headers,
    publicUrl: r2PublicUrl(key),
  });
}

const peso = (n: number) => `₱${Math.round(n).toLocaleString("en-PH")}`;
const fileName = (a: Row) => `RSVP-Studio-Agreement-${(a.name_b ? `${a.name_a}-${a.name_b}` : a.name_a).replace(/[^A-Za-z0-9]+/g, "-")}.pdf`;

async function signaturePng(path: string) {
  const sharp = (await import("sharp")).default;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 200" width="1200" height="400"><path d="${path}" fill="none" stroke="#000727" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/** The signed contract (PDF) to the client and to us, with what happens next. */
async function emailSigned(a: Row) {
  if (!resend) return console.warn("RESEND_API_KEY not set — skipped agreement emails");
  const names = a.name_b ? `${a.name_a} & ${a.name_b}` : a.name_a;
  const pdf = await agreementPdf(a, await signaturePng(a.signature), a.signature2 ? await signaturePng(a.signature2) : null);
  const attachments = [{ filename: fileName(a), content: pdf }];
  const agreed = a.agreed_price ?? a.total_value;
  const price = Math.round((agreed * (100 - (a.discount_pct ?? 0))) / 100);
  const deposit = Math.round((price * (a.deposit_pct ?? 0)) / 100);

  const next = [
    "We’ll make your Viber group chat.",
    a.deposit_pct ? `We’ll send your downpayment link (${peso(deposit)}): GCash, Maya, card or QR Ph.` : "",
    "Once it’s in, your first form opens on your page: your save the date. Then your monogram, then your website, each after the one before is approved.",
  ].filter(Boolean);
  const list = `<ol style="margin:14px 0 0;padding-left:20px;">${next.map((s) => `<li style="margin:0 0 8px;">${esc(s)}</li>`).join("")}</ol>`;

  const sends: Promise<unknown>[] = [];
  if (a.email && isEmail(a.email))
    sends.push(
      sendChecked(resend, {
        from: FROM,
        to: a.email,
        replyTo: STUDIO_INBOX,
        subject: "Your signed contract with The RSVP Studio",
        html: layout(
          `Thank you, ${esc(a.signer2_name ? `${a.signer_name.split(" ")[0]} and ${a.signer2_name.split(" ")[0]}` : a.signer_name.split(" ")[0])}.`,
          `<p style="margin:0;">Your signed contract is attached as a PDF: everything you agreed to, with your signature. Keep it for your records.</p><p style="margin:18px 0 0;"><strong>What happens next</strong></p>${list}`,
          { label: "Your next steps", url: `${SITE}/package/${a.token}/next` },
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
      subject: `Signed: ${names}’s package`,
      html: layout(
        `${esc(names)} signed their package.`,
        `<p style="margin:0;">Their signed contract is attached. Next: make their Viber group and send the downpayment link (${peso(deposit)}). Mark both in Agreements → Next steps; the downpayment opens their first form.</p>`,
        { label: "Open Agreements", url: `${SITE}/studio/agreements` },
        undefined,
        { ad: false, letter: true },
      ),
      attachments,
    }),
  );
  await Promise.all(sends);
}
