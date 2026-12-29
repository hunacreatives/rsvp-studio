import { supabase } from "@/lib/supabase";
import { compressImage } from "@/lib/compressImage";
import { BEST, DEFAULT_GIFT, EXTRAS, buildTerms, itemById, sortItems, type Progress, type StageId, type StageStatus, type ExtraItem, type PackageItem, type Term } from "@/pages/package/catalog";

// Studio → Agreements (supabase/package-agreements.sql). A draft is edited here;
// the client signs it on their page (/package/<token>), after which it's final.

export type AgreementRow = {
  id: string;
  token: string;
  status: "draft" | "signed" | "void";
  name_a: string;
  name_b: string | null;
  email: string | null;
  phone: string | null;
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
  event_id: string | null;
  signer_name: string | null;
  signer2_name?: string | null;
  signed_at: string | null;
  emailed_at: string | null;
  created_at: string;
};

/** What the editor works with: the choices, before they're turned into a snapshot. */
export type AgreementInput = {
  name_a: string;
  name_b: string;
  email: string;
  phone: string;
  event_type: string;
  event_date: string;
  venue: string;
  city: string;
  colours: string[];
  photo_url: string | null;
  note: string;
  note_from: string;
  start_date: string;
  itemIds: string[];
  showExtras: boolean;
  /** A gift from us, outside the package: empty for none. */
  gift: string;
  package_name: string;
  agreed_price: string;
  discount_pct: string;
  deposit_pct: string;
  studio_signer: string;
  event_id: string;
};

const today = () => new Date().toLocaleDateString("en-CA");

export const blankInput = (me: string): AgreementInput => ({
  name_a: "",
  name_b: "",
  email: "",
  phone: "",
  event_type: "wedding",
  event_date: "",
  venue: "",
  city: "",
  colours: [],
  photo_url: null,
  note: "",
  note_from: me ? `${me}, The RSVP Studio` : "The RSVP Studio",
  start_date: today(),
  itemIds: [...BEST],
  showExtras: true,
  gift: DEFAULT_GIFT,
  package_name: "Bespoke Wedding Package",
  agreed_price: "",
  discount_pct: "0",
  deposit_pct: "100",
  studio_signer: me,
  event_id: "",
});

export const inputFrom = (r: AgreementRow): AgreementInput => ({
  name_a: r.name_a,
  name_b: r.name_b ?? "",
  email: r.email ?? "",
  phone: r.phone ?? "",
  event_type: r.event_type,
  event_date: r.event_date ?? "",
  venue: r.venue ?? "",
  city: r.city ?? "",
  colours: r.colours ?? [],
  photo_url: r.photo_url,
  note: r.note ?? "",
  note_from: r.note_from ?? "",
  start_date: r.start_date ?? today(),
  itemIds: r.items.map((i) => i.id),
  showExtras: r.extras.length > 0,
  gift: r.gift ?? "",
  package_name: r.package_name ?? "",
  agreed_price: r.agreed_price != null ? String(r.agreed_price) : "",
  discount_pct: String(r.discount_pct ?? 0),
  deposit_pct: String(r.deposit_pct ?? 50),
  studio_signer: r.studio_signer ?? "",
  event_id: r.event_id ?? "",
});

export async function loadAgreements(): Promise<AgreementRow[] | null> {
  const { data, error } = await supabase.from("package_agreements").select("*").order("created_at", { ascending: false });
  if (error) return null;
  return data as AgreementRow[];
}

export async function saveAgreement(id: string | null, p: AgreementInput): Promise<AgreementRow> {
  const items = sortItems(p.itemIds.map(itemById).filter((i): i is PackageItem => !!i));
  if (!p.name_a.trim()) throw new Error("Add their name.");
  if (!items.length) throw new Error("Pick at least one piece for their package.");
  const num = (v: string) => Math.round(Number(v.replace(/[^\d.]/g, "")));
  const total = items.reduce((t, i) => t + i.price, 0);
  const agreed = p.agreed_price.trim() ? num(p.agreed_price) : total;
  const discountPct = p.discount_pct.trim() ? num(p.discount_pct) : 0;
  const depositPct = p.deposit_pct.trim() ? num(p.deposit_pct) : 100;
  if (!(agreed >= 0)) throw new Error("Enter the agreed price as a number.");
  if (!(discountPct >= 0 && discountPct <= 100) || !(depositPct >= 0 && depositPct <= 100)) throw new Error("Percentages go from 0 to 100.");
  const row = {
    name_a: p.name_a.trim(),
    name_b: p.name_b.trim() || null,
    email: p.email.trim().toLowerCase() || null,
    phone: p.phone.trim() || null,
    event_type: p.event_type,
    event_date: p.event_date || null,
    venue: p.venue.trim() || null,
    city: p.city.trim() || null,
    colours: p.colours.slice(0, 3),
    photo_url: p.photo_url,
    note: p.note.trim() || null,
    note_from: p.note_from.trim() || null,
    start_date: p.start_date || null,
    items,
    extras: p.showExtras ? EXTRAS : [],
    total_value: total,
    paid_in_full: false,
    amount_paid: null,
    show_amount_paid: false,
    package_name: p.package_name.trim() || null,
    agreed_price: agreed,
    discount_pct: discountPct,
    deposit_pct: depositPct,
    terms: buildTerms({ items, packageName: p.package_name.trim(), pricing: { agreed, discountPct, depositPct }, showExtras: p.showExtras }),
    terms_version: "v1",
    studio_signer: p.studio_signer.trim() || null,
    gift: p.gift.trim() || null,
    event_id: p.event_id || null,
  };
  const q = id
    ? supabase.from("package_agreements").update(row).eq("id", id).eq("status", "draft").select("*").single()
    : supabase.from("package_agreements").insert(row).select("*").single();
  const { data, error } = await q;
  if (error) throw new Error(/row-level|0 rows|no rows/i.test(error.message) ? "This agreement has been signed, so it can’t be changed." : error.message);
  return data as AgreementRow;
}

/** After signing: the group chat, payments and each stage's status (the rest is locked). */
export async function saveProgress(id: string, progress: Progress) {
  const { error } = await supabase.from("package_agreements").update({ progress }).eq("id", id).eq("status", "signed");
  if (error) throw new Error(error.message);
}

/** Setting a stage. Approving one opens the next that hasn't started. */
export function withStage(progress: Progress, order: StageId[], id: StageId, status: StageStatus): Progress {
  const now = new Date().toISOString();
  const stages = { ...(progress.stages ?? {}) };
  stages[id] = { status, at: now };
  if (status === "approved") {
    const next = order[order.indexOf(id) + 1];
    if (next && (!stages[next] || stages[next]!.status === "locked")) stages[next] = { status: "open", at: now };
  }
  return { ...progress, stages };
}

/** The downpayment opens the first form. */
export function withDeposit(progress: Progress, order: StageId[], paid: boolean): Progress {
  const now = new Date().toISOString();
  const stages = { ...(progress.stages ?? {}) };
  const first = order[0];
  if (paid && first && (!stages[first] || stages[first]!.status === "locked")) stages[first] = { status: "open", at: now };
  return { ...progress, deposit_at: paid ? now : null, stages };
}

export async function deleteAgreement(id: string) {
  const { error } = await supabase.from("package_agreements").delete().eq("id", id).eq("status", "draft");
  if (error) throw new Error(error.message);
}

export async function uploadAgreementPhoto(file: File): Promise<string> {
  const small = await compressImage(file, { maxEdge: 2000, quality: 0.85, stripLocation: true });
  const ext = small.type === "image/png" ? "png" : small.type === "image/webp" ? "webp" : "jpg";
  const path = `packages/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("project-covers").upload(path, small, { contentType: small.type, upsert: false });
  if (error) throw new Error("Couldn’t upload the photo.");
  return supabase.storage.from("project-covers").getPublicUrl(path).data.publicUrl;
}

/** A photo added from Studio (say, one they sent in Viber). It goes where their own uploads go,
 *  in their agreement's folder, so their form keeps it when they next save. */
export async function uploadDetailPhoto(token: string, file: File): Promise<string> {
  const small = await compressImage(file, { maxEdge: 2400, quality: 0.88, stripLocation: true });
  const r = await fetch("/api/wedding-rsvp?op=agreement-upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, contentType: small.type, size: small.size }),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error ?? "Couldn’t upload that photo.");
  const put = await fetch(body.uploadUrl, { method: "PUT", headers: body.headers, body: small });
  if (!put.ok) throw new Error("Couldn’t upload that photo. Please try again.");
  return body.publicUrl as string;
}

/** Sets one photo field on a signed agreement. Reads their latest details first, so anything
 *  they've saved since this page loaded is kept. */
export async function setDetailPhotos(id: string, stage: StageId, key: string, urls: string[]) {
  const { data, error } = await supabase.from("package_agreements").select("details").eq("id", id).single();
  if (error) throw new Error(error.message);
  const details = (data?.details ?? {}) as AgreementRow["details"];
  const next = { ...details, [stage]: { ...(details[stage] ?? {}), [key]: urls } };
  const { error: e2 } = await supabase.from("package_agreements").update({ details: next }).eq("id", id).eq("status", "signed");
  if (e2) throw new Error(e2.message);
  return next;
}

/** Links an agreement to its Studio project, or unlinks it. Works signed or not. */
export async function linkProject(id: string, eventId: string | null) {
  const { error } = await supabase.from("package_agreements").update({ event_id: eventId }).eq("id", id);
  if (error) throw new Error(error.message);
}

export const packageLink = (token: string) => `${window.location.origin}/package/${token}`;
