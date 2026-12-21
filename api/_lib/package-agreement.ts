import type { VercelRequest, VercelResponse } from "@vercel/node";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createHash, randomUUID } from "node:crypto";
import { Resend } from "resend";
import { clean, esc, isEmail, sendChecked } from "./email.js";
import { FROM, STUDIO_INBOX, ctaBox, layout } from "./support-mail.js";
import { captureError } from "./sentry.js";
import { emailProblem } from "./email-check.js";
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

  // GET ?op=agreement-check: is the live setup ready (PDF fonts bundled, email, photo uploads)?
  if (op === "agreement-check") {
    let pdf: number | string = 0;
    try {
      const sample = await signaturePng("M 10 100 Q 60 20 120 100 L 200 90");
      pdf = (
        await agreementPdf(
          { name_a: "Test", name_b: "Check", event_type: "wedding", event_date: null, venue: null, city: null, items: [], total_value: 0, package_name: "Check", agreed_price: 0, discount_pct: 0, deposit_pct: 0, gift: null, terms: [], studio_signer: null, signer_name: "Test", signer2_name: "Check", signed_at: new Date().toISOString() },
          sample,
          sample,
        )
      ).length;
    } catch (e) {
      pdf = e instanceof Error ? e.message : "failed";
    }
    return res.status(200).json({ pdf, email: !!resend, uploads: r2Ready() });
  }

  if (op === "agreement" || op === "agreement-pdf") {
    const token = String(req.query.token ?? "");
    if (!TOKEN.test(token)) return notFound(res);
    const { data, error } = await db.from("package_agreements").select(`id, email, token, uploads, ${PUBLIC_FIELDS}`).eq("token", token).neq("status", "void").maybeSingle();
    if (error) return res.status(500).json({ error: "Couldn’t load this page. Please try again." });
    if (!data) return notFound(res);
    if (op === "agreement") return res.status(200).json({ ...strip(data), has_email: !!(data as { email?: string | null }).email });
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
  const { data: who } = await db.from("package_agreements").select("status, name_a, name_b, email").eq("token", token).maybeSingle();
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
  // Where their signed copy and details form go: asked for on the page when we don't have it.
  const newEmail = clean(body.email, 254).toLowerCase();
  if (!who.email) {
    if (!isEmail(newEmail)) return res.status(400).json({ error: "Please add your email, for your copy and your details form." });
    // A typo here means their signed copy and details form never arrive (and a bounce counts against us).
    const problem = await emailProblem(newEmail);
    if (problem) return res.status(400).json({ error: problem });
  }

  const ip = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || req.socket?.remoteAddress || "";
  const ipHash = ip ? createHash("sha256").update(`agreement:${ip}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`).digest("hex").slice(0, 32) : null;

  // Only a draft can be signed, and only once: the filter on status makes this atomic.
  const { data: signed, error } = await db
    .from("package_agreements")
    .update({
      status: "signed",
      signer_name: first.name,
      signature: first.signature,
      ...(who.email ? {} : { email: newEmail }),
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
  return res.status(200).json({ ...strip(signed), has_email: !!(signed as { email?: string | null }).email });
}

/** One details form. Only after signing, and only while that stage is open (or sent and not started). */
async function details(db: SupabaseClient, token: string, body: Record<string, unknown>, res: VercelResponse) {
  const stage = String(body.stage ?? "");
  if (!(STAGES as readonly string[]).includes(stage)) return res.status(400).json({ error: "That form doesn’t exist." });
  const { data, error } = await db.from("package_agreements").select("id, status, progress, details, name_a, name_b").eq("token", token).maybeSingle();
  if (error) return res.status(500).json({ error: "Couldn’t send your details. Please try again." });
  if (!data || data.status !== "signed") return notFound(res);
  const status = (data.progress as Row["progress"])?.stages?.[stage]?.status;
  // Their form is open from the day they sign; a section locks once that piece is approved.
  if (status === "approved") return res.status(409).json({ error: "This part is already approved. Message us in your Viber group to change it." });

  // Only short text, and photos we stored for this agreement.
  const raw = body.values && typeof body.values === "object" ? (body.values as Record<string, unknown>) : {};
  const mine = `${process.env.R2_PUBLIC_BASE_URL?.replace(/\/$/, "") ?? ""}/packages/${data.id}/`;
  const values: Record<string, string | string[]> = {};
  for (const [k, v] of Object.entries(raw).slice(0, 40)) {
    if (!/^[a-z_]{1,32}$/.test(k)) continue;
    if (typeof v === "string") values[k] = v.trim().slice(0, 30000);
    else if (Array.isArray(v)) values[k] = v.filter((u): u is string => typeof u === "string" && u.startsWith(mine) && u.length < 400).slice(0, 30);
  }
  for (const [k, v] of Object.entries(values))
    if (k.endsWith("_link") && typeof v === "string" && v && !/^https?:\/\//i.test(v)) return res.status(400).json({ error: "Please paste the full link, starting with https://" });
  if (JSON.stringify(values).length > 150_000) return res.status(400).json({ error: "That’s a lot of text. Please send the rest in Viber." });

  const now = new Date().toISOString();
  const progress = { ...(data.progress as Row["progress"]) };
  // A first save marks it "details in"; while we're designing or awaiting approval it stays there.
  const keep = status === "designing" || status === "review";
  // The form saves itself as they type; we email the studio about a section at most every 3 hours.
  const prev = (progress.stages?.[stage] ?? {}) as { status?: string; at?: string; notified_at?: string };
  const notify = !prev.notified_at || Date.now() - new Date(prev.notified_at).getTime() > 3 * 3600_000;
  const filledAny = Object.values(values).some((v) => (Array.isArray(v) ? v.length : String(v).trim()));
  const nextStage = { ...(keep ? prev : { status: "submitted", at: now }), notified_at: notify && filledAny ? now : prev.notified_at };
  progress.stages = { ...(progress.stages ?? {}), [stage]: nextStage as { status: string; at?: string } };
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

  if (resend && notify && filledAny) {
    const names = data.name_b ? `${data.name_a} & ${data.name_b}` : data.name_a;
    // What they've filled in so far, so it can be read straight from the email.
    const nice = (k: string) => k.replace(/_link$/, " (Drive link)").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
    const rows = Object.entries(values)
      .filter(([, v]) => (Array.isArray(v) ? v.length : String(v).trim()))
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 12px 8px 0;border-top:1px solid #e7e7e0;font-size:13px;color:#6b6b7c;vertical-align:top;white-space:nowrap;">${esc(nice(k))}</td><td style="padding:8px 0;border-top:1px solid #e7e7e0;font-size:14px;color:#000727;white-space:pre-line;">${
            Array.isArray(v) ? photoStrip(v) : esc(String(v).slice(0, 600))
          }</td></tr>`,
      )
      .join("");
    await sendChecked(resend, {
      from: FROM,
      to: STUDIO_INBOX,
      subject: `${names}: ${STAGE_NAME[stage]} details ${prev.notified_at ? "updated" : "started"}`,
      html: layout(
        `${esc(names)} ${prev.notified_at ? "updated" : "started"} their ${STAGE_NAME[stage]} details.`,
        `<p style="margin:0 0 12px;">Their form saves as they type, so there may be more to come. Here’s what’s in so far:</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>`,
        { label: "Open Agreements", url: `${SITE}/studio/agreements` },
        undefined,
        { ad: false, letter: true },
      ),
    }).catch((e) => captureError(e, "agreement-details email"));
  }
  return res.status(200).json(strip(saved));
}

/** Their photos in the studio email: small thumbnails, each linking to the full photo. Most email
 *  apps can't show HEIC, so those are plain links. The rest past 12 are in Studio. */
function photoStrip(urls: string[]) {
  const shown = urls.slice(0, 12).map((u, n) =>
    /\.hei[cf]$/i.test(u)
      ? `<a href="${esc(u)}" style="display:inline-block;margin:0 10px 6px 0;font-size:13px;line-height:20px;color:#000727;">Photo ${n + 1} (HEIC)</a>`
      : `<a href="${esc(u)}" style="display:inline-block;margin:0 6px 6px 0;"><img src="${esc(u)}" width="72" alt="Photo ${n + 1}" style="display:block;width:72px;height:auto;border:0;border-radius:6px;" /></a>`,
  );
  const more = urls.length > 12 ? `<div style="font-size:13px;color:#6b6b7c;">and ${urls.length - 12} more in Studio</div>` : "";
  return `<div style="white-space:normal;line-height:0;">${shown.join("")}</div>${more}`;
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

/** The email they get when they sign: a thank-you, the PDF attached, one button to their next steps.
 *  Centred, with our RSVP envelope on top and our next-steps card (the same pieces as our RSVP emails). */
export function welcomeEmail(a: Pick<Row, "token" | "signer_name" | "signer2_name" | "name_a" | "name_b" | "items" | "gift">) {
  const first = a.signer2_name ? `${a.signer_name.split(" ")[0]} and ${a.signer2_name.split(" ")[0]}` : a.signer_name.split(" ")[0];
  const names = a.name_b ? `${a.name_a} & ${a.name_b}` : a.name_a;
  const groups: string[] = (a.items as unknown as { group: string; id: string }[]).map((i) =>
    i.group === "std" ? "Save the date" : i.group === "monogram" ? (i.id === "monogram-crest" ? "Crest" : "Monogram") : "Website",
  );
  if (a.gift?.trim()) groups.push("Seal");
  const p = (t: string, top = 14) => `<p style="margin:${top}px 0 0;text-align:center;">${t}</p>`;
  const body = `<img src="${SITE}/email/confirm-envelope.png" width="150" alt="" style="display:block;width:150px;height:auto;border:0;margin:0 auto 18px;" />
${p("We’re so glad you signed with us. Thank you for trusting The RSVP Studio with your wedding; we can’t wait to start.", 0)}
${p("Your signed agreement is attached as a PDF, for your records.")}
<div style="margin-top:24px;">${ctaBox({
    label: "Your next steps",
    title: esc(names),
    meta: esc(groups.join(" · ")),
    cta: { label: "See your next steps", url: `${SITE}/package/${a.token}/next` },
    note: "Fill in whatever you have so far, and add the rest anytime.",
  })}</div>
${p(`With love,<br><span style="font-family:Georgia,'Times New Roman',serif;font-size:17px;color:#000727;">The RSVP Studio</span>`, 26)}`;
  return {
    subject: "Your next steps with The RSVP Studio",
    html: layout(
      `Welcome, ${esc(first)}.`,
      body,
      null,
      '<span style="white-space:nowrap;">You’re receiving this because you signed your package with The RSVP Studio.</span><br /><span style="white-space:nowrap;">Questions? Just reply to this email.</span>',
      { ad: false, promo: false },
    ),
  };
}

/** The signed contract (PDF) to the client and to us, with what happens next. */
async function emailSigned(a: Row) {
  if (!resend) return console.warn("RESEND_API_KEY not set — skipped agreement emails");
  const names = a.name_b ? `${a.name_a} & ${a.name_b}` : a.name_a;
  // The PDF rides along when it builds; if it ever doesn't, the email still goes out (their next
  // steps never depend on it) and the error is logged.
  let attachments: { filename: string; content: Buffer }[] = [];
  try {
    const pdf = await agreementPdf(a, await signaturePng(a.signature), a.signature2 ? await signaturePng(a.signature2) : null);
    attachments = [{ filename: fileName(a), content: pdf }];
  } catch (e) {
    captureError(e, "agreement-sign pdf");
  }
  const agreed = a.agreed_price ?? a.total_value;
  const price = Math.round((agreed * (100 - (a.discount_pct ?? 0))) / 100);
  const deposit = Math.round((price * (a.deposit_pct ?? 0)) / 100);
  const sends: Promise<unknown>[] = [];
  if (a.email && isEmail(a.email))
    sends.push(
      sendChecked(resend, {
        from: FROM,
        to: a.email,
        replyTo: STUDIO_INBOX,
        ...welcomeEmail(a),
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
        `<p style="margin:0;">Their signed agreement is attached, and their details form has been sent to them. Next: make their Viber group and send the downpayment link (${peso(deposit)}), then mark both in Agreements → Next steps.</p>`,
        { label: "Open Agreements", url: `${SITE}/studio/agreements` },
        undefined,
        { ad: false, letter: true },
      ),
      attachments,
    }),
  );
  await Promise.all(sends);
}
