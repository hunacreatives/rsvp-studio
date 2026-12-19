import type {
  Accommodation,
  EventContent,
  FAQ,
  Gallery,
  GalleryItem,
  ImageAsset,
  Location,
  Person,
  RegistryLink,
  CashGift,
  ScheduleItem,
  TravelInformation,
} from "./types";
import { fixOrdinals } from "./ordinals";

// Defensive runtime normalization for EventContent.
//
// No schema-validation library (zod/yup) is used here on purpose — see
// docs/template-builder-decisions.md. This is a hand-written boundary
// function used only where untrusted/partial data crosses into the render
// path: loading fixture JSON and reading a row back from Supabase. Every
// field gets a safe default so a template component never has to guard
// against `undefined` arrays itself.

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

// What a host wrote, as guests read it: "21th Birthday" shows as "21st Birthday" (ordinals.ts).
// Only for words on the page, never ids, links, account numbers or dates.
function asText(value: unknown, fallback = ""): string {
  return fixOrdinals(asString(value, fallback));
}

function asOptionalText(value: unknown): string | undefined {
  const s = asOptionalString(value);
  return s === undefined ? undefined : fixOrdinals(s);
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asArray<T>(value: unknown): unknown[] {
  return Array.isArray(value) ? (value as unknown[]) : ([] as T[]);
}

/** Template-only answers: plain strings, capped, nothing else. */
function normalizeCustom(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (/^[a-zA-Z0-9_-]{1,40}$/.test(k) && typeof v === "string") out[k] = fixOrdinals(v.slice(0, 2000));
  }
  return Object.keys(out).length ? out : undefined;
}

function normalizeImageAsset(raw: unknown): ImageAsset | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const focal = (r.focalPoint as Record<string, unknown>) ?? {};
  return {
    id: asString(r.id),
    masterUrl: asString(r.masterUrl),
    width: asNumber(r.width),
    height: asNumber(r.height),
    alt: asText(r.alt),
    focalPoint: { x: asNumber(focal.x, 0.5), y: asNumber(focal.y, 0.5) },
    ...(typeof r.zoom === "number" && r.zoom > 1 ? { zoom: Math.min(3, r.zoom) } : {}),
    createdAt: asString(r.createdAt, new Date(0).toISOString()),
  };
}

function normalizePerson(raw: unknown): Person {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: asString(r.id),
    name: asText(r.name),
    role: asOptionalText(r.role),
    photo: normalizeImageAsset(r.photo),
    note: asOptionalText(r.note),
  };
}

function normalizeLocation(raw: unknown): Location {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: asString(r.id),
    name: asText(r.name),
    addressLine: asText(r.addressLine),
    mapUrl: asOptionalString(r.mapUrl),
    photo: normalizeImageAsset(r.photo),
  };
}

function normalizeScheduleItem(raw: unknown): ScheduleItem {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: asString(r.id),
    startTime: asString(r.startTime),
    endTime: asOptionalString(r.endTime),
    label: asText(r.label),
    location: r.location ? normalizeLocation(r.location) : undefined,
    description: asOptionalText(r.description),
  };
}

function normalizeAccommodation(raw: unknown): Accommodation {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: asString(r.id),
    name: asText(r.name),
    addressLine: asText(r.addressLine),
    mapUrl: asOptionalString(r.mapUrl),
    bookingUrl: asOptionalString(r.bookingUrl),
    notes: asOptionalText(r.notes),
  };
}

function normalizeTravelInformation(raw: unknown): TravelInformation {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: asString(r.id),
    title: asText(r.title),
    body: asText(r.body),
  };
}

function normalizeCashGift(raw: unknown): CashGift {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: asString(r.id),
    label: asText(r.label),
    accountName: asString(r.accountName),
    accountNumber: asString(r.accountNumber),
    qrUrl: asOptionalString(r.qrUrl),
  };
}

function normalizeRegistryLink(raw: unknown): RegistryLink {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: asString(r.id),
    storeName: asString(r.storeName),
    url: asString(r.url),
    logoUrl: asOptionalString(r.logoUrl),
  };
}

function normalizeFAQ(raw: unknown, index: number): FAQ {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: asString(r.id),
    question: asText(r.question),
    answer: asText(r.answer),
    order: asNumber(r.order, index),
  };
}

function normalizeGalleryItem(raw: unknown, index: number): GalleryItem | undefined {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const image = normalizeImageAsset(r.image);
  if (!image) return undefined;
  const layoutHint = r.layoutHint;
  return {
    id: asString(r.id),
    image,
    caption: asOptionalText(r.caption),
    back: asOptionalText(r.back),
    order: asNumber(r.order, index),
    layoutHint:
      layoutHint === "wide" || layoutHint === "portrait" || layoutHint === "standard"
        ? layoutHint
        : undefined,
  };
}

function normalizeGallery(raw: unknown): Gallery {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const items = asArray<unknown>(r.items)
    .map((item, index) => normalizeGalleryItem(item, index))
    .filter((item): item is GalleryItem => Boolean(item))
    .sort((a, b) => a.order - b.order);
  return {
    id: asString(r.id),
    title: asOptionalText(r.title),
    items,
  };
}

/**
 * Normalize an arbitrary, possibly-partial value into a fully-defaulted
 * EventContent. Never throws — a template component can always safely map
 * over every array field without an existence check.
 */
export function normalizeEventContent(raw: unknown): EventContent {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  const schedule = asArray<unknown>(r.schedule)
    .map(normalizeScheduleItem)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const faqs = asArray<unknown>(r.faqs)
    .map((item, index) => normalizeFAQ(item, index))
    .sort((a, b) => a.order - b.order);

  return {
    id: asString(r.id),
    slug: asString(r.slug),
    hosts: asArray<unknown>(r.hosts).map(normalizePerson),
    eventDate: asString(r.eventDate),
    story: asOptionalText(r.story),
    primaryLocation: normalizeLocation(r.primaryLocation),
    schedule,
    accommodations: asArray<unknown>(r.accommodations).map(normalizeAccommodation),
    travelInformation: asArray<unknown>(r.travelInformation).map(normalizeTravelInformation),
    galleries: asArray<unknown>(r.galleries).map(normalizeGallery),
    registryLinks: asArray<unknown>(r.registryLinks).map(normalizeRegistryLink),
    cashGifts: asArray<unknown>(r.cashGifts).map(normalizeCashGift),
    cashGiftNote: asOptionalText(r.cashGiftNote),
    rsvpDeadline: /^\d{4}-\d{2}-\d{2}$/.test(asString(r.rsvpDeadline)) ? asString(r.rsvpDeadline) : undefined,
    rsvpQuestions: (asArray(r.rsvpQuestions) as Record<string, unknown>[])
      .filter((q) => q && typeof q === "object" && asString(q.label).trim())
      .slice(0, 5)
      .map((q) => ({
        id: asString(q.id) || asString(q.label).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30),
        label: asText(q.label).slice(0, 120),
        type: (["choice", "yesno", "text"] as const).find((t) => t === q.type) ?? "text",
        options: asArray<unknown>(q.options).map((x) => asText(x)).filter(Boolean).slice(0, 8),
        required: q.required === true,
      })),
    askPartyNames: r.askPartyNames === true || undefined,
    entourage: (asArray(r.entourage) as Record<string, unknown>[])
      .filter((g) => g && typeof g === "object")
      .slice(0, 20)
      .map((g, i) => ({ id: asString(g.id) || `group-${i}`, title: asText(g.title).slice(0, 60), people: asArray<unknown>(g.people).map((x) => asText(x)).filter(Boolean).slice(0, 60) }))
      .filter((g) => g.title || g.people.length),
    motifColors: asArray(r.motifColors).map((x) => asString(x)).filter((c) => /^#[0-9a-f]{6}$/i.test(c)).slice(0, 6),
    faqs,
    keyPeople: asArray<unknown>(r.keyPeople).map(normalizePerson),
    rsvpTableName: asText(r.rsvpTableName),
    occasion: (["wedding", "birthday", "anniversary", "baby", "engagement", "other"] as const).find((o) => o === r.occasion),
    custom: normalizeCustom(r.custom),
  };
}
