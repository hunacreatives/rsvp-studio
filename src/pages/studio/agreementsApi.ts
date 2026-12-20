import { supabase } from "@/lib/supabase";
import { compressImage } from "@/lib/compressImage";
import { BEST, DEFAULT_GIFT, EXTRAS, buildTerms, itemById, sortItems, type ExtraItem, type PackageItem, type Term } from "@/pages/package/catalog";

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
  paid_in_full: boolean;
  amount_paid: number | null;
  show_amount_paid: boolean;
  terms: Term[];
  studio_signer: string | null;
  gift: string | null;
  event_id: string | null;
  signer_name: string | null;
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
  paid_in_full: boolean;
  amount_paid: string;
  show_amount_paid: boolean;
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
  paid_in_full: true,
  amount_paid: "",
  show_amount_paid: false,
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
  paid_in_full: r.paid_in_full,
  amount_paid: r.amount_paid != null ? String(r.amount_paid) : "",
  show_amount_paid: r.show_amount_paid,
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
  const paid = p.amount_paid.trim() ? Math.round(Number(p.amount_paid.replace(/[^\d.]/g, ""))) : null;
  if (paid != null && !(paid >= 0)) throw new Error("Enter the amount they paid as a number.");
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
    total_value: items.reduce((t, i) => t + i.price, 0),
    paid_in_full: p.paid_in_full,
    amount_paid: paid,
    show_amount_paid: paid != null && p.show_amount_paid,
    terms: buildTerms({ items, paidInFull: p.paid_in_full, showExtras: p.showExtras }),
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

export const packageLink = (token: string) => `${window.location.origin}/package/${token}`;
