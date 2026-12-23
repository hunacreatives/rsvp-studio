import { supabase } from "@/lib/supabase";
import { asLook, type Look, type Ribbon, type SceneGift, type Shape, type Wrap } from "./looks";

// Pamasko's data (supabase/pamasko.sql). The database holds the opening time and the messages;
// before midnight on Christmas it only ever hands out each gift's box.
//
// This browser keeps: the owner keys of trees made here (KEYS), the gifts left from here with their
// undo tokens (GIVEN), and a random device id the database rate-limits by.

export const SITE = "thersvpstudio.com";
export const treePath = (code: string) => `/pamasko/${code}`;
export const treeUrl = (code: string) => `https://${SITE}${treePath(code)}`;
export const shortUrl = (code: string) => `${SITE}${treePath(code)}`;

export interface Tree {
  code: string;
  name: string;
  look: Look;
  opensAt: number;
  /** the database's clock minus this browser's, so countdowns don't trust the phone's clock */
  skew: number;
  open: boolean;
  count: number;
  gifts: SceneGift[];
  owner: boolean;
  saved: boolean;
  /** owner only: the midnight email will reach them (an email on the tree, or a saved account) */
  notify: boolean;
  opened: number | null;
}

export interface Letter {
  id: string;
  seq: number;
  from: string;
  message: string;
  wrap: Wrap;
  shape: Shape;
  ribbon: Ribbon;
  leftAt: string;
  openedAt: string | null;
}

const KEYS = "pamasko-keys";
const GIVEN = "pamasko-given";
const DEVICE = "pamasko-device";
const ME = "pamasko-me";

function readJson<T>(k: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(k) ?? "null");
    return (v ?? fallback) as T;
  } catch {
    return fallback;
  }
}
function writeJson(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    // storage blocked: the owner still has their key card and "Save my tree"
  }
}

// Keys are also kept in memory: with storage blocked (private modes, some in-app browsers) the
// maker still owns the tree for this visit, sees its key card and can save it to an account.
const keysNow = new Map<string, string>();
export const keyFor = (code: string): string | null => keysNow.get(code) ?? readJson<Record<string, string>>(KEYS, {})[code] ?? null;
export function rememberKey(code: string, key: string) {
  keysNow.set(code, key);
  writeJson(KEYS, { ...readJson<Record<string, string>>(KEYS, {}), [code]: key });
}
/** Trees made in this browser, newest first (this visit's too, when storage is blocked). */
export const localTrees = () => {
  const saved = Object.keys(readJson<Record<string, string>>(KEYS, {}));
  return [...new Set([...saved, ...keysNow.keys()])].reverse();
};

export interface Given {
  id: string;
  token: string;
  at: number;
  seq: number;
}
export const givenOn = (code: string): Given[] => readJson<Record<string, Given[]>>(GIVEN, {})[code] ?? [];
function rememberGift(code: string, g: Given) {
  const all = readJson<Record<string, Given[]>>(GIVEN, {});
  writeJson(GIVEN, { ...all, [code]: [...(all[code] ?? []), g] });
}
function forgetGift(code: string, id: string) {
  const all = readJson<Record<string, Given[]>>(GIVEN, {});
  writeJson(GIVEN, { ...all, [code]: (all[code] ?? []).filter((g) => g.id !== id) });
}

/** The name this person last signed a gift with or made a tree as: "Make your own, Lola". */
export const myName = (): string => readJson<string>(ME, "");
export const setMyName = (n: string) => writeJson(ME, n.trim().slice(0, 40));

function device(): string {
  let id = readJson<string>(DEVICE, "");
  if (!id) {
    id = crypto.randomUUID();
    writeJson(DEVICE, id);
  }
  return id;
}

const ERRORS: Record<string, string> = {
  PAMASKO_NAME: "Type your name first.",
  PAMASKO_CLOSED: "This year's trees have opened. Pamasko is back next Christmas!",
  PAMASKO_SLOW_DOWN: "That's a lot at once. Wait a few minutes and try again.",
  PAMASKO_NOT_FOUND: "We can't find this tree. Check the link.",
  PAMASKO_OPENED: "This tree has been opened, so it can't take gifts anymore.",
  PAMASKO_FROM: "Sign your gift with your name.",
  PAMASKO_MESSAGE: "Write a message to go inside the gift.",
  PAMASKO_FULL: "This tree is full! 500 gifts is as many as one tree takes.",
  PAMASKO_NOT_OWNER: "Only the tree's owner can do that.",
  PAMASKO_NOT_YET: "Not yet! The gifts open at midnight on Christmas.",
  PAMASKO_SIGN_IN: "Sign in first.",
  PAMASKO_EMAIL: "That email doesn't look right. Check it and try again.",
  PAMASKO_EMAIL_LIMIT: "That email already gets the midnight email for 3 trees. Use another one.",
  PAMASKO_TAKEN: "This tree is already saved to another account. Sign in with that one.",
};
export function niceError(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e ?? "");
  const code = Object.keys(ERRORS).find((k) => msg.includes(k));
  if (code) return ERRORS[code];
  if (/fetch|network|Failed/i.test(msg)) return "No connection. Check your internet and try again.";
  return "Something went wrong. Try again in a moment.";
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

type RawTree = {
  code: string;
  name: string;
  look: unknown;
  opens_at: string;
  now: string;
  open: boolean;
  count: number;
  gifts: SceneGift[];
  owner: boolean;
  saved: boolean;
  notify?: boolean | null;
  opened: number | null;
};

/** The link in the midnight email carries the tree's email key (?k=): it makes this browser the owner. */
function takeEmailKey(code: string): string | null {
  try {
    const u = new URL(location.href);
    const k = u.searchParams.get("k");
    if (!k || !isEmailKey(k)) return null;
    if (!keyFor(code)) rememberKey(code, k);
    u.searchParams.delete("k");
    history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    return k;
  } catch {
    return null; // no URL / history: the key just isn't kept
  }
}
/** The email link's key (32 hex), as opposed to the ABCD-EFGH key shown to the owner. */
export const isEmailKey = (k: string) => /^[0-9a-f]{32}$/i.test(k.trim());

/** `fromLink: false` for a tree that isn't the one in the address (a list of this browser's trees). */
export async function loadTree(code: string, { fromLink = true }: { fromLink?: boolean } = {}): Promise<Tree | null> {
  const emailKey = fromLink ? takeEmailKey(code) : null;
  const asked = Date.now();
  let raw = await rpc<RawTree | null>("pamasko_tree", { p_code: code, p_key: keyFor(code) });
  if (!raw) return null;
  // this browser had a key that isn't this tree's: the email link's key replaces it
  if (!raw.owner && emailKey && keyFor(code) !== emailKey) {
    const again = await rpc<RawTree | null>("pamasko_tree", { p_code: code, p_key: emailKey });
    if (again?.owner) {
      rememberKey(code, emailKey);
      raw = again;
    }
  }
  const now = Date.parse(raw.now);
  return {
    code: raw.code,
    name: raw.name,
    look: asLook(raw.look),
    opensAt: Date.parse(raw.opens_at),
    skew: now - (asked + Date.now()) / 2,
    open: raw.open,
    count: raw.count,
    gifts: raw.gifts ?? [],
    owner: raw.owner,
    saved: raw.saved,
    notify: !!raw.notify,
    opened: raw.opened,
  };
}

export interface MyTree {
  code: string;
  name: string;
  count: number;
}
/** The trees this person already has, still up: their account's (if signed in) and the ones made in this
 * browser (this browser's first, each newest first). Shown on /pamasko and after leaving a gift, so they open their tree again
 * instead of making another. */
export async function ownTrees(signedIn: boolean): Promise<MyTree[]> {
  const list = new Map<string, MyTree>();
  if (signedIn) for (const t of await myTrees().catch(() => [])) list.set(t.code, { code: t.code, name: t.name, count: t.count });
  const local = localTrees()
    .filter((c) => !list.has(c))
    .slice(0, 6);
  const loaded = await Promise.all(local.map((c) => loadTree(c, { fromLink: false }).catch(() => null)));
  const mine = local.flatMap((c, i) => {
    const t = loaded[i];
    return t?.owner ? [{ code: c, name: t.name, count: t.count }] : [];
  });
  return [...mine, ...list.values()];
}
const plainName = (n: string) => n.trim().replace(/\s+/g, " ").toLowerCase();
/** The newest of `trees` made under this name ("Arvin" and "arvin " are the same). */
export const treeNamed = (trees: MyTree[], name: string) => trees.find((t) => plainName(t.name) === plainName(name)) ?? null;

export async function createTree(name: string, look: Look): Promise<{ code: string; key: string }> {
  const tz = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Manila";
    } catch {
      return "Asia/Manila";
    }
  })();
  const made = await rpc<{ code: string; key: string }>("pamasko_create", { p_name: name.trim(), p_look: look, p_tz: tz, p_device: device() });
  rememberKey(made.code, made.key);
  setMyName(name);
  return made;
}

export async function giveGift(code: string, g: { from: string; message: string; wrap: Wrap; shape: Shape; ribbon: Ribbon }) {
  const r = await rpc<{ id: string; token: string; seq: number; count: number }>("pamasko_give", {
    p_code: code,
    p_from: g.from,
    p_message: g.message,
    p_wrap: g.wrap,
    p_shape: g.shape,
    p_ribbon: g.ribbon,
    p_device: device(),
  });
  rememberGift(code, { id: r.id, token: r.token, at: Date.now(), seq: r.seq });
  setMyName(g.from);
  return r;
}

export async function takeBack(code: string, g: Given) {
  const ok = await rpc<boolean>("pamasko_ungive", { p_id: g.id, p_token: g.token });
  forgetGift(code, g.id);
  return ok;
}

export async function loadLetters(code: string): Promise<Letter[]> {
  type Raw = { id: string; seq: number; from: string; message: string; wrap: Wrap; shape: Shape; ribbon: Ribbon; left_at: string; opened_at: string | null };
  const rows = await rpc<Raw[]>("pamasko_letters", { p_code: code, p_key: keyFor(code) });
  return (rows ?? []).map((r) => ({ ...r, leftAt: r.left_at, openedAt: r.opened_at }));
}

export const markOpened = (code: string, id: string) => rpc<void>("pamasko_mark_open", { p_code: code, p_key: keyFor(code), p_id: id });
export const hideGift = (code: string, id: string) => rpc<void>("pamasko_hide_gift", { p_code: code, p_key: keyFor(code), p_id: id });
export const setEmail = (code: string, email: string) => rpc<boolean>("pamasko_set_email", { p_code: code, p_key: keyFor(code), p_email: email });
export const setLook = (code: string, look: Look) => rpc<void>("pamasko_set_look", { p_code: code, p_key: keyFor(code), p_look: look });
export async function claimTree(code: string) {
  const key = keyFor(code);
  if (!key) return false;
  return rpc<boolean>("pamasko_claim", { p_code: code, p_key: key });
}
export async function myTrees(): Promise<{ code: string; name: string; look: Look; count: number }[]> {
  const rows = await rpc<{ code: string; name: string; look: unknown; count: number }[]>("pamasko_mine", {});
  return (rows ?? []).map((r) => ({ ...r, look: asLook(r.look) }));
}

/** "1 day 6 h", "5 h 12 min", "3 min" until the opening. */
export function untilText(ms: number): string {
  if (ms <= 0) return "0 min";
  const m = Math.floor(ms / 60000);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  if (d > 0) return `${d} ${d === 1 ? "day" : "days"} ${h} h`;
  if (h > 0) return `${h} h ${mm} min`;
  return `${Math.max(1, mm)} min`;
}

export const possessive = (name: string) => (/s$/i.test(name.trim()) ? `${name.trim()}'` : `${name.trim()}'s`);
export const giftsText = (n: number) => (n === 1 ? "1 gift" : `${n} gifts`);
