import { supabase } from "@/lib/supabase";
import { demoChains, demoGroup, demoMine, demoOpened, demoStatus, previewing } from "./demo";

// Bunot's data (supabase/bunot.sql). The draw happens in the database, so nobody, the
// organizer included, ever holds who drew who. Before the organizer signs up, the setup is
// kept in this browser (DRAFT_KEY) and carries on after sign-up.

export interface Theme {
  date: string; // yyyy-mm-dd, or "" when not set yet
  theme: string;
}

/** weekly = monito monita with weekly themes · once = one-time name draw ·
 *  numbers = bring a gift, draw a number · steal = white elephant. */
export type Kind = "weekly" | "once" | "numbers" | "steal";
export type JoinMode = "list" | "rsvp";
export const isDraw = (k: Kind) => k === "weekly" || k === "once";

export interface Draft {
  kind: Kind | null;
  name: string;
  partyDate: string;
  venue: string;
  budget: string;
  weeklyBudget: string;
  note: string;
  themes: Theme[];
  stealsMax: number;
  joinMode: JoinMode;
  names: string;
  /** monito kinds: "now" draws as soon as it's made; "date" draws on drawOn */
  drawWhen: "now" | "date";
  drawOn: string;
}

export const emptyDraft = (): Draft => ({
  kind: null,
  name: "",
  partyDate: "",
  venue: "",
  budget: "",
  weeklyBudget: "",
  note: "",
  themes: [],
  stealsMax: 3,
  joinMode: "rsvp",
  names: "",
  drawWhen: "date",
  drawOn: "",
});

const DRAFT_KEY = "bunot:draft:v2";

export function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? { ...emptyDraft(), ...(JSON.parse(raw) as Partial<Draft>) } : null;
  } catch {
    return null;
  }
}
export function saveDraft(d: Draft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  } catch {
    /* kept in memory only */
  }
}
export function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* nothing kept */
  }
}

export interface Person {
  name: string;
  pair?: string;
}

/** Reads a pasted list: one person per line (or comma-separated), numbering and bullets
 *  dropped. Names joined on one line, "Ana & Ben", "Inah & AJ & JB", "Teo/Fen", "Ana at Ben",
 *  are a household (a couple, a family): separate people who never draw each other. Commas
 *  still separate, so "Ana & Ben, Cris" is a couple and one more. Repeated names are kept once
 *  and reported. `households` lists every group of 2+ (in order) for the name preview. */
export function parseNames(text: string): { people: Person[]; repeats: string[]; households: string[][] } {
  const people: Person[] = [];
  const seen = new Set<string>();
  const repeats: string[] = [];
  let pairN = 0;
  const clean = (s: string) =>
    s
      .replace(/^\s*(?:[-*•·–—]+|\(?\d{1,3}[.)\]:-]?)\s+/u, "")
      .replace(/\p{Extended_Pictographic}|️/gu, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60);
  const add = (raw: string, pair?: string) => {
    const name = clean(raw);
    if (!name || !/\p{L}/u.test(name)) return;
    const key = name.toLowerCase();
    if (seen.has(key)) {
      if (!repeats.includes(name)) repeats.push(name);
      return;
    }
    seen.add(key);
    people.push(pair ? { name, pair } : { name });
  };
  for (const line of text.split(/\r?\n/)) {
    for (const part of line.split(/[,;\t]/)) {
      const names = splitHousehold(part).filter((s) => clean(s));
      if (names.length < 2) {
        add(names[0] ?? part); // "Ana &" is just Ana
        continue;
      }
      pairN += 1;
      names.forEach((n) => add(n, `p${pairN}`));
    }
  }
  const byPair = new Map<string, string[]>();
  for (const p of people) if (p.pair) byPair.set(p.pair, [...(byPair.get(p.pair) ?? []), p.name]);
  // a household whose other names were repeats is just one person again
  for (const p of people) if (p.pair && byPair.get(p.pair)!.length < 2) delete p.pair;
  return { people, repeats, households: [...byPair.values()].filter((h) => h.length > 1) };
}

/** "Inah & AJ & JB" → its names. Joiners: &, and, at, +, / (spaces around the words). */
export const splitHousehold = (s: string) => s.split(/\s*&\s*|\s+(?:and|at)\s+|\s*\+\s*|\s*\/\s*/i).map((x) => x.trim());

/** A household so big the circle can't keep it apart (more than half the list): its names. */
export function tooTight(people: Person[]): string[] | null {
  const by = new Map<string, string[]>();
  for (const p of people) if (p.pair) by.set(p.pair, [...(by.get(p.pair) ?? []), p.name]);
  const big = [...by.values()].sort((a, b) => b.length - a.length)[0];
  return big && big.length * 2 > people.length ? big : null;
}

/** Weekly theme dates counted back from the party: one row per week, the last a week before. */
export function suggestThemes(partyDate: string, picks: string[]): Theme[] {
  const rows = picks.map((theme) => ({ date: "", theme }));
  if (!partyDate) return rows;
  const party = new Date(`${partyDate}T00:00:00`);
  return rows.map((r, i) => {
    const d = new Date(party);
    d.setDate(d.getDate() - 7 * (rows.length - i));
    return { ...r, date: iso(d) };
  });
}

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function niceDate(s: string | null | undefined, withDay = false): string {
  if (!s) return "";
  const d = new Date(`${s}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-PH", { ...(withDay ? { weekday: "short" } : {}), month: "short", day: "numeric" });
}

export const peso = (n: number | null | undefined) => (n == null ? "" : `₱${n.toLocaleString("en-PH")}`);

// ── Organizer ──────────────────────────────────────────────────────────

export interface Group {
  id: string;
  code: string;
  kind: Kind;
  join_mode: JoinMode;
  event_id: string | null;
  name: string;
  party_date: string | null;
  venue: string | null;
  budget: number | null;
  weekly_budget: number | null;
  note: string | null;
  themes: Theme[];
  steals_max: number;
  draw_on: string | null;
  open_link: boolean;
  drawn_at: string | null;
  revealed_at: string | null;
  created_at?: string;
  updated_at: string;
}

export interface Member {
  id: string;
  name: string;
  pair: string | null;
  by_rsvp: boolean;
  left: boolean;
  /** has set a PIN (can be before the draw) */
  looked: boolean;
  /** has been handed their name: the organizer's "Opened" */
  seen: boolean;
  flagged: boolean;
  wished: boolean;
  in_draw: boolean;
  /** their personal link (it still needs their PIN) */
  token: string | null;
}

export interface Status {
  id: string;
  code: string;
  kind: Kind;
  join_mode: JoinMode;
  event_id: string | null;
  open_link: boolean;
  drawn: boolean;
  revealed: boolean;
  draw_on: string | null;
  people: Member[];
}

const ERRORS: Record<string, string> = {
  BUNOT_SIGN_IN: "Sign in first.",
  BUNOT_LIMIT: "You already have 20 exchanges. Delete an old one to start another.",
  BUNOT_TOO_FEW: "A draw needs at least 3 people.",
  BUNOT_TOO_MANY: "Bunot takes up to 300 people per exchange.",
  BUNOT_NO_DRAW: "These names can’t be drawn: too many people are kept apart. Put one couple on two lines and try again.",
  BUNOT_NEEDS_REDRAW: "Removing them leaves a couple drawing each other. Redraw everyone instead.",
  BUNOT_NOT_YOURS: "This exchange belongs to another account.",
  BUNOT_NOT_A_DRAW: "This exchange doesn’t draw names ahead.",
  BUNOT_TOO_EARLY: "Who drew who stays hidden until the party. The reveal opens on the party date.",
  BUNOT_NO_PARTY_DATE: "Add the party date first. The reveal opens that day.",
  BUNOT_EVENT_TAKEN: "That invite already has an exchange. Open it from the invite’s page in your account.",
  BUNOT_SPLIT_NEEDS_TWO: "Type at least two names to split them.",
};
export function errorText(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
  const code = Object.keys(ERRORS).find((k) => msg.includes(k));
  return code ? ERRORS[code] : "Something went wrong. Check your connection and try again.";
}

const toInt = (s: string) => {
  const n = Number(s.replace(/[^\d]/g, ""));
  return s.trim() && Number.isFinite(n) ? n : null;
};

export async function createGroup(d: Draft): Promise<{ id: string; code: string }> {
  const kind = d.kind ?? "weekly";
  const draw = isDraw(kind);
  const people = d.joinMode === "list" ? parseNames(d.names).people : [];
  const { data, error } = await supabase.rpc("bunot_create", {
    p: {
      name: d.name.trim() || "Christmas party",
      kind,
      join_mode: d.joinMode,
      party_date: d.partyDate || null,
      venue: d.venue.trim() || null,
      budget: toInt(d.budget),
      weekly_budget: kind === "weekly" ? toInt(d.weeklyBudget) : null,
      note: d.note.trim() || null,
      themes: kind === "weekly" ? d.themes.filter((t) => t.theme.trim()).map((t) => ({ date: t.date, theme: t.theme.trim().slice(0, 80) })) : [],
      steals_max: d.stealsMax,
      draw_on: draw && d.drawWhen === "date" ? d.drawOn || null : null,
      draw_now: draw && d.drawWhen === "now",
      people,
    },
  });
  if (error) throw error;
  return data as { id: string; code: string };
}

export async function listGroups(): Promise<Group[]> {
  if (previewing()) return [demoGroup()];
  const { data } = await supabase.from("bunot_groups").select("*").order("updated_at", { ascending: false }).limit(20);
  return (data ?? []) as Group[];
}

export async function getGroup(id: string): Promise<Group | null> {
  if (previewing()) return demoGroup();
  const { data } = await supabase.from("bunot_groups").select("*").eq("id", id).maybeSingle();
  return (data as Group | null) ?? null;
}

export async function updateGroup(id: string, patch: Partial<Pick<Group, "name" | "party_date" | "venue" | "budget" | "weekly_budget" | "note" | "themes" | "steals_max" | "draw_on" | "open_link">>) {
  const { error } = await supabase.from("bunot_groups").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

export async function deleteGroup(id: string) {
  const { error } = await supabase.from("bunot_groups").delete().eq("id", id);
  if (error) throw error;
}

async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return data as T;
}
export const status = (group: string) => (previewing() ? Promise.resolve(demoStatus()) : call<Status>("bunot_status", { p_group: group }));
export const draw = (group: string) => call<null>("bunot_draw", { p_group: group });
export const addPerson = (group: string, name: string, pair?: string | null) => call<{ id: string; giver_had_looked: boolean }>("bunot_add", { p_group: group, p_name: name, p_pair: pair ?? null });
export const putIn = (person: string) => call<{ giver_had_looked: boolean }>("bunot_put_in", { p_person: person });
export const removePerson = (person: string) => call<null>("bunot_remove", { p_person: person });
export const renamePerson = (person: string, name: string) => call<null>("bunot_rename", { p_person: person, p_name: name });
export const resetPerson = (person: string, swap = false) => call<{ swapped: boolean; other_changed: boolean; changed?: number }>("bunot_reset", { p_person: person, p_swap: swap });
export const clearFlag = (person: string) => call<null>("bunot_clear_flag", { p_person: person });
/** move: an invite another of your exchanges uses comes over to this one (that one loses it). */
export const setEvent = (group: string, event: string | null, move = false) => call<null>("bunot_set_event", { p_group: group, p_event: event, p_move: move });
/** "Inah & AJ & JB" typed as one person → those people, kept apart (slotted in after a draw). */
export const splitPerson = (person: string, names: string[]) => call<{ added: number; changed: number }>("bunot_split", { p_person: person, p_names: names });
export const setJoinMode = (group: string, mode: JoinMode) => call<null>("bunot_set_join_mode", { p_group: group, p_mode: mode });

/** The Christmas designs: the only invites that show an exchange and ask "Count me in". */
export const isChristmasDesign = (templateId: string | null | undefined) => !!templateId && templateId.startsWith("xmas-");

/** A Christmas invite the signed-in host owns, and the exchange already linked to it (if any). */
export interface MyInvite {
  eventId: string;
  name: string;
  date: string | null;
  venue: string | null;
  slug: string;
  live: boolean;
  templateId: string;
  groupId: string | null;
  /** the exchange that uses it (when groupId is set) */
  groupName: string | null;
}
/** The host's own invites on a Christmas design (the one guests see once it's live), newest first,
 *  so an exchange can be linked to an invite they made before they found Bunot. */
export async function myChristmasInvites(): Promise<MyInvite[]> {
  const { data: auth } = await supabase.auth.getUser();
  const me = auth.user?.id;
  if (!me) return [];
  const { data: events } = await supabase.from("events").select("id, name, event_date, updated_at").eq("owner_id", me).is("deleted_at", null).order("updated_at", { ascending: false });
  const evs = (events ?? []) as { id: string; name: string; event_date: string | null }[];
  if (!evs.length) return [];
  const ids = evs.map((e) => e.id);
  const [{ data: sites }, { data: groups }] = await Promise.all([
    supabase.from("wedding_sites").select("event_id, slug, published_at, live:published_presentation->>activeTemplateId, draft:draft_presentation->>activeTemplateId, venue:draft_content->primaryLocation->>name").in("event_id", ids),
    supabase.from("bunot_groups").select("id, event_id, name").in("event_id", ids),
  ]);
  type Site = { event_id: string; slug: string; published_at: string | null; live: string | null; draft: string | null; venue: string | null };
  const byEvent = new Map(((sites ?? []) as Site[]).map((s) => [s.event_id, s]));
  const linked = new Map(((groups ?? []) as { id: string; event_id: string; name: string }[]).map((g) => [g.event_id, g]));
  return evs.flatMap((e) => {
    const s = byEvent.get(e.id);
    const templateId = s ? (s.published_at ? s.live : s.draft) : null;
    if (!s || !isChristmasDesign(templateId)) return [];
    return [{ eventId: e.id, name: e.name, date: e.event_date, venue: s.venue?.trim() || null, slug: s.slug, live: !!s.published_at, templateId: templateId!, groupId: linked.get(e.id)?.id ?? null, groupName: linked.get(e.id)?.name ?? null }];
  });
}

/** The exchange linked to this event, for the event's page in the account (only the host's own). */
export async function exchangeForEvent(eventId: string): Promise<{ id: string; kind: Kind } | null> {
  const { data } = await supabase.from("bunot_groups").select("id, kind").eq("event_id", eventId).limit(1).maybeSingle();
  return (data as { id: string; kind: Kind } | null) ?? null;
}

export interface ChainLink {
  giver: string;
  receiver: string;
  wishes: Wish[];
}
export const reveal = (group: string) => (previewing() ? Promise.resolve(demoChains()) : call<ChainLink[][]>("bunot_reveal", { p_group: group }));

export const groupLink = (code: string) => `${window.location.origin}/bunot/${code}`;
export const personalLink = (token: string) => `${window.location.origin}/bunot/p/${token}`;

/** What a party invite shows about its exchange (no names). */
export interface ExchangeInfo {
  name: string;
  kind: Kind;
  join_mode: JoinMode;
  party_date: string | null;
  venue: string | null;
  budget: number | null;
  weekly_budget: number | null;
  note: string | null;
  themes: Theme[];
  steals_max: number;
  draw_on: string | null;
  drawn: boolean;
  code: string;
}
export async function exchangeForInvite(slug: string): Promise<ExchangeInfo | null> {
  const { data, error } = await supabase.rpc("bunot_for_invite", { p_slug: slug });
  if (error) return null;
  return (data as ExchangeInfo | null) ?? null;
}

// ── The people in the exchange (no account) ───────────────────────────

export interface Opened extends ExchangeInfo {
  people: { id: string; name: string; taken: boolean }[];
  personal?: boolean;
  closed?: boolean;
  /** RSVP exchanges: the paper link lists only people with a PIN, to reopen with it */
  pin_only?: boolean;
}

export interface Mine extends Omit<Opened, "people" | "personal" | "closed"> {
  me: { id: string; name: string; wishes: Wish[]; first_time: boolean; pick_changed_at: string | null };
  pick: { name: string; wishes: Wish[] } | null;
}

export type MeResult = Mine | { error: "wrong_pin"; left: number } | { error: "locked"; minutes: number } | { error: "not_found" | "pin_format" | "unclaimed" | "locked_out" };

export async function openGroup(code: string | null, token: string | null): Promise<Opened | null> {
  if (previewing()) return demoOpened();
  const { data, error } = await supabase.rpc("bunot_open", { p_code: code, p_token: token });
  if (error) throw error;
  return (data as Opened | null) ?? null;
}

/** `claim: false` (a PIN saved on this phone): reopen a paper, never claim one that has no PIN
 *  (it was reset, maybe because whoever saved this PIN had opened someone else's name). */
export async function openMine(args: { code: string | null; person: string | null; token: string | null; pin: string; wishes?: Wish[]; claim?: boolean }): Promise<MeResult> {
  if (previewing()) return args.pin === "0000" ? { error: "wrong_pin", left: 3 } : demoMine(!args.wishes);
  const { data, error } = await supabase.rpc("bunot_me", {
    p_code: args.code,
    p_person: args.person,
    p_token: args.token,
    p_pin: args.pin,
    p_wishes: args.wishes ?? null,
    ...(args.claim === false ? { p_claim: false } : {}),
  });
  if (error) throw error;
  return data as MeResult;
}

// ── Wishes ────────────────────────────────────────────────────────────
// Plain text, or {t, u, p} when it has a link (u) or a photo (p). bunot-wish-extras.sql checks them.
export type Wish = string | { t?: string; u?: string; p?: string };
export interface WishParts {
  text: string;
  link: string;
  photo: string;
}
export const wishParts = (w: Wish): WishParts => (typeof w === "string" ? { text: w, link: "", photo: "" } : { text: w.t ?? "", link: w.u ?? "", photo: w.p ?? "" });
/** "shopee.ph" for https://shopee.ph/…, to show instead of the whole address. */
export const linkHost = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};
/** Typed without https:// ("shopee.ph/…"): add it. Null when it isn't a web address. */
export const fixLink = (raw: string): string | null => {
  const v = raw.trim();
  if (!v) return "";
  const url = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(url);
    return u.hostname.includes(".") && url.length <= 500 ? url : null;
  } catch {
    return null;
  }
};
export function toWish(p: WishParts): Wish | null {
  const text = p.text.trim();
  if (!text && !p.link && !p.photo) return null;
  return p.link || p.photo ? { ...(text ? { t: text } : {}), ...(p.link ? { u: p.link } : {}), ...(p.photo ? { p: p.photo } : {}) } : text;
}

/** Every wish photo is redrawn as a WebP, at most 1200px on its long side (screenshots and camera
 *  shots alike; a few hundred KB at most). Redrawing also drops where the photo was taken. A browser
 *  that can't make WebP gets a JPEG instead, never a big PNG. White behind see-through PNGs. */
async function wishPhotoFile(original: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(original, { imageOrientation: "from-image" });
  } catch {
    throw new Error("That photo didn’t open. Try a screenshot of it instead.");
  }
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Couldn’t add the photo. Try again.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const encode = (type: string, quality: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));
  let blob = await encode("image/webp", 0.8);
  if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg", 0.8);
  if (!blob) throw new Error("Couldn’t add the photo. Try again.");
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], `wish.${ext}`, { type: blob.type });
}

/** A photo for one of your wishes: redrawn small on the phone, then straight to storage. Returns its address. */
export async function uploadWishPhoto(args: { code: string | null; person: string | null; token: string | null; pin: string }, original: File): Promise<string> {
  const file = await wishPhotoFile(original);
  if (previewing()) return URL.createObjectURL(file);
  const r = await fetch("/api/wedding-rsvp?op=wish-photo-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...args, contentType: file.type, size: file.size }),
  });
  const data = (await r.json().catch(() => ({}))) as { uploadUrl?: string; headers?: Record<string, string>; url?: string; error?: string };
  if (!r.ok || !data.uploadUrl || !data.url) throw new Error(data.error ?? "Couldn’t add the photo. Try again.");
  const put = await fetch(data.uploadUrl, { method: "PUT", headers: data.headers, body: file });
  if (!put.ok) throw new Error("The photo didn’t finish uploading. Check your connection and try again.");
  return data.url;
}

/** "That wasn't me": the name was already opened by someone else. */
export async function flagName(args: { code: string | null; person: string | null; token: string | null }) {
  await supabase.rpc("bunot_flag", { p_code: args.code, p_person: args.person, p_token: args.token });
}

// Remembered on this phone so coming back opens straight to your paper.
const pinKey = (where: string) => `bunot:me:${where}`;
export function rememberMe(where: string, person: string, pin: string) {
  try {
    localStorage.setItem(pinKey(where), JSON.stringify({ person, pin }));
  } catch {
    /* they'll type it again */
  }
}
export function recallMe(where: string): { person: string; pin: string } | null {
  try {
    const raw = localStorage.getItem(pinKey(where));
    return raw ? (JSON.parse(raw) as { person: string; pin: string }) : null;
  } catch {
    return null;
  }
}
export function forgetMe(where: string) {
  try {
    localStorage.removeItem(pinKey(where));
  } catch {
    /* nothing kept */
  }
}

/** The theme for this week: the latest one whose date has come, else the next one. */
export function currentTheme(themes: Theme[], today = iso(new Date())): number {
  const dated = themes.map((t, i) => ({ ...t, i })).filter((t) => t.date);
  const past = dated.filter((t) => t.date <= today);
  if (past.length) return past[past.length - 1].i;
  return dated[0]?.i ?? -1;
}
