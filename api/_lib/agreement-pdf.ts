import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

// The signed contract as a PDF (/package/<token>): what they're getting, the price and
// how it's paid, the gift, the terms, the next steps, and their signature. Attached to
// the emails when they sign, and downloadable from their page (?op=agreement-pdf).
// Fonts: api/_lib/fonts (Inter for text and every ₱, Lora for headings), shipped with
// the function through vercel.json → functions → includeFiles.

export type PdfAgreement = {
  name_a: string;
  name_b: string | null;
  event_type: string;
  event_date: string | null;
  venue: string | null;
  city: string | null;
  items: { name: string; price: number; ready: string; includes: string[] }[];
  total_value: number;
  package_name: string | null;
  agreed_price: number | null;
  discount_pct: number;
  deposit_pct: number;
  gift: string | null;
  terms: { title: string; body: string }[];
  studio_signer: string | null;
  signer_name: string;
  signer2_name?: string | null;
  signed_at: string;
};

const INK = rgb(0, 7 / 255, 39 / 255);
const BODY = rgb(60 / 255, 61 / 255, 87 / 255);
const SLATE = rgb(107 / 255, 107 / 255, 124 / 255);
const LINE = rgb(231 / 255, 231 / 255, 224 / 255);
const W = 595.28;
const H = 841.89;
const M = 56;

const peso = (n: number) => `₱${Math.round(n).toLocaleString("en-PH")}`;
const longDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00+08:00`).toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "Asia/Manila" });
const signedWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });

function fontBytes(file: string) {
  const candidates = [
    join(process.cwd(), "api/_lib/fonts", file),
    new URL(`./fonts/${file}`, import.meta.url).pathname,
    new URL(`./_lib/fonts/${file}`, import.meta.url).pathname,
  ];
  for (const c of candidates) if (existsSync(c)) return readFileSync(c);
  throw new Error(`Font not found: ${file}`);
}

export async function agreementPdf(a: PdfAgreement, signaturePng: Buffer, signature2Png: Buffer | null = null) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const regular = await doc.embedFont(fontBytes("Inter-Regular.ttf"));
  const semi = await doc.embedFont(fontBytes("Inter-SemiBold.ttf"));
  const serif = await doc.embedFont(fontBytes("Lora-Medium.ttf"), { subset: true });
  const sig = await doc.embedPng(signaturePng);
  const sig2 = signature2Png ? await doc.embedPng(signature2Png) : null;
  const names = a.name_b ? `${a.name_a.trim()} & ${a.name_b.trim()}` : a.name_a.trim();
  doc.setTitle(`${names} — Package agreement — The RSVP Studio`);
  doc.setAuthor("The RSVP Studio (Huna Creatives)");

  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;
  const newPage = () => {
    page = doc.addPage([W, H]);
    y = H - M;
  };
  const need = (h: number) => {
    if (y - h < M + 20) newPage();
  };

  const wrap = (text: string, font: PDFFont, size: number, width: number) => {
    const out: string[] = [];
    for (const para of text.split("\n")) {
      let line = "";
      for (const word of para.split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(next, size) > width && line) {
          out.push(line);
          line = word;
        } else line = next;
      }
      out.push(line);
    }
    return out;
  };
  const text = (s: string, opts: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb>; x?: number; width?: number; gap?: number } = {}) => {
    const font = opts.font ?? regular;
    const size = opts.size ?? 10;
    const x = opts.x ?? M;
    const lh = size * 1.5;
    for (const l of wrap(s, font, size, opts.width ?? W - M - x)) {
      need(lh);
      page.drawText(l, { x, y: y - size, size, font, color: opts.color ?? BODY });
      y -= lh;
    }
    y -= opts.gap ?? 0;
  };
  const right = (s: string, font: PDFFont, size: number, yy: number, color = INK) =>
    page.drawText(s, { x: W - M - font.widthOfTextAtSize(s, size), y: yy - size, size, font, color });
  const rule = (gap = 10) => {
    need(gap * 2);
    y -= gap;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: LINE });
    y -= gap;
  };
  const row = (label: string, value: string, opts: { bold?: boolean; size?: number; color?: ReturnType<typeof rgb> } = {}) => {
    const size = opts.size ?? 10;
    need(size * 1.7);
    const f = opts.bold ? semi : regular;
    page.drawText(label, { x: M, y: y - size, size, font: f, color: opts.color ?? INK });
    right(value, f, size, y, opts.color ?? INK);
    y -= size * 1.7;
  };

  // Header
  page.drawText("THE RSVP STUDIO", { x: M, y: y - 11, size: 11, font: serif, color: INK });
  const label = "PACKAGE AGREEMENT";
  page.drawText(label, { x: W - M - semi.widthOfTextAtSize(label, 8), y: y - 10, size: 8, font: semi, color: SLATE });
  y -= 22;
  rule(8);
  y -= 8;
  text(names, { font: serif, size: 24, color: INK, gap: 4 });
  const where = [a.venue, a.city].filter(Boolean).join(", ");
  text(
    `Between ${names} and The RSVP Studio (Huna Creatives), Philippines${a.event_date ? `, for your ${a.event_type === "wedding" ? "wedding" : "celebration"} on ${longDate(a.event_date)}` : ""}${where ? `, at ${where}` : ""}.`,
    { size: 10, color: SLATE, gap: 10 },
  );

  // What they're getting
  text(a.package_name || "Your package", { font: semi, size: 11, color: INK, gap: 4 });
  for (const i of a.items) {
    rule(6);
    need(40);
    const top = y;
    text(i.name, { font: semi, size: 10.5, color: INK, width: W - 2 * M - 90 });
    right(peso(i.price), regular, 10.5, top);
    text(`${i.ready} · ${i.includes.join(" · ")}`, { size: 8.5, color: SLATE, width: W - 2 * M - 90 });
  }
  rule(6);
  row("Total value", peso(a.total_value), { bold: true });

  // Price and payment
  const agreed = a.agreed_price ?? a.total_value;
  const price = Math.round((agreed * (100 - (a.discount_pct ?? 0))) / 100);
  const deposit = Math.round((price * (a.deposit_pct ?? 0)) / 100);
  const balance = price - deposit;
  y -= 4;
  row(`${a.package_name || "Package"} price`, peso(agreed), { color: BODY });
  if (a.discount_pct) row(`Discount, ${a.discount_pct}% off`, `−${peso(agreed - price)}`, { color: BODY });
  row("Your price", peso(price), { bold: true, size: 11.5 });
  if (a.deposit_pct) {
    row(balance > 0 ? `Downpayment (${a.deposit_pct}%), to start, non-refundable` : "Paid in full, before we start, non-refundable", peso(deposit), { color: BODY });
    if (balance > 0) row("Balance, before your website goes live", peso(balance), { color: BODY });
  }

  if (a.gift?.trim()) {
    y -= 8;
    text(`A gift from us. ${a.gift.trim()} No charge.`, { size: 9.5, color: BODY, gap: 2 });
  }

  // Terms
  y -= 10;
  text("Terms", { font: semi, size: 11, color: INK, gap: 4 });
  a.terms.forEach((t, n) => {
    need(30);
    page.drawText(`${n + 1}.`, { x: M, y: y - 9.5, size: 9.5, font: regular, color: SLATE });
    text(`${t.title}. ${t.body}`, { size: 9.5, x: M + 18, gap: 4 });
  });

  // Next steps
  y -= 8;
  text("Next steps", { font: semi, size: 11, color: INK, gap: 4 });
  const steps = [
    "We create your Viber group chat.",
    a.deposit_pct && balance <= 0
      ? `You pay in full, ${peso(deposit)}. It starts the work.`
      : `You pay the ${a.deposit_pct || 0}% downpayment${a.deposit_pct ? ` of ${peso(deposit)}` : ""}. It starts the work.`,
    "You fill in your details form (sent to your email), section by section, with whatever you have so far. We make your save the date first, then your monogram, then your website, each approved before the next.",
    "If you’d like printed invitations, we send you a separate quotation.",
  ];
  if (balance > 0) steps.push(`You settle the balance of ${peso(balance)} before your website goes live.`);
  steps.forEach((s, n) => {
    need(30);
    page.drawText(`${n + 1}.`, { x: M, y: y - 9.5, size: 9.5, font: regular, color: SLATE });
    text(s, { size: 9.5, x: M + 18, gap: 3 });
  });

  // Signatures: one, or both partners side by side.
  need(150);
  y -= 18;
  const colW = sig2 ? (W - 2 * M - 30) / 2 : 230;
  const sigW = Math.min(200, colW);
  const block = (img: typeof sig, name: string, x: number) => {
    const h = (img.height / img.width) * sigW;
    page.drawImage(img, { x, y: y - h, width: sigW, height: h });
    const lineY = y - h - 4;
    page.drawLine({ start: { x, y: lineY }, end: { x: x + colW, y: lineY }, thickness: 0.6, color: SLATE });
    page.drawText(name, { x, y: lineY - 6 - 10.5, size: 10.5, font: semi, color: INK });
    return h;
  };
  const h1 = block(sig, a.signer_name, M);
  const h2 = sig2 ? block(sig2, a.signer2_name ?? "", M + colW + 30) : 0;
  y -= Math.max(h1, h2) + 4 + 6 + 10.5 * 1.5;
  text(`Signed ${signedWhen(a.signed_at)}`, { size: 9, color: SLATE });
  if (a.studio_signer) {
    y -= 10;
    text(`For The RSVP Studio (Huna Creatives): ${a.studio_signer}`, { size: 9.5, color: BODY });
  }
  y -= 6;
  text("Signed electronically, valid under R.A. 8792, the Electronic Commerce Act of the Philippines.", { size: 8, color: SLATE });

  // Footer on every page
  const pages = doc.getPages();
  pages.forEach((p, n) => {
    const f = `The RSVP Studio · Huna Creatives · Philippines · thersvpstudio.com · Page ${n + 1} of ${pages.length}`;
    p.drawText(f, { x: (W - regular.widthOfTextAtSize(f, 7.5)) / 2, y: 30, size: 7.5, font: regular, color: SLATE });
  });

  return Buffer.from(await doc.save());
}
