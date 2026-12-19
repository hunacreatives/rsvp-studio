import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";
import { SITE_URL } from "./brand.js";
import { captureError } from "./sentry.js";

// The homepage's "Follow Along on Instagram" strip, straight from @rsvpstudioo
// (Instagram API with Instagram Login — the account must be Business or Creator).
//
//   Studio → Website → Connect Instagram   /api/instagram/connect  (staff) → Instagram's login
//   Instagram sends them back              /api/instagram/callback → token saved (supabase/instagram.sql)
//   The homepage                           /api/instagram           → the latest posts, cached an hour
//   Each photo                             /api/instagram/photo/<id>.jpg → from our own domain, cached a week
//
// No cron: the token (good for 60 days) is renewed by the feed itself, once a week, whenever the
// homepage asks after the hour's cache runs out. Photos go through our domain because Instagram's
// own photo links expire after a few days and won't always load on other sites.
//
// Vercel env: INSTAGRAM_APP_ID and INSTAGRAM_APP_SECRET (Meta app → Instagram → API setup with
// Instagram login), with https://thersvpstudio.com/api/instagram/callback as its redirect URL.

const APP_ID = process.env.INSTAGRAM_APP_ID ?? "";
const APP_SECRET = process.env.INSTAGRAM_APP_SECRET ?? "";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const REDIRECT_URI = `${SITE_URL}/api/instagram/callback`;
const STUDIO_PAGE = `${SITE_URL}/studio/website`;
const GRAPH = "https://graph.instagram.com";
const RENEW_AFTER_MS = 7 * 86_400_000;
const STATE_TTL_MS = 15 * 60_000;

const configured = () => !!(APP_ID && APP_SECRET && SERVICE_KEY);
const admin = () => createClient(process.env.VITE_SUPABASE_URL!, SERVICE_KEY);

type Connection = {
  ig_user_id: string;
  username: string;
  access_token: string;
  expires_at: string;
  refreshed_at: string;
  connected_at: string;
  last_error: string | null;
  last_error_at: string | null;
};

class InstagramError extends Error {}

/** Instagram's answer as JSON, or an InstagramError with its own message. */
async function ig<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(8000) });
  const json = (await r.json().catch(() => ({}))) as T & { error?: { message?: string } | string; error_message?: string };
  if (!r.ok || json.error) {
    const msg = typeof json.error === "string" ? json.error_message ?? json.error : json.error?.message ?? json.error_message;
    throw new InstagramError(msg || `Instagram answered ${r.status}.`);
  }
  return json;
}

async function loadConnection(): Promise<Connection | null> {
  const { data } = await admin().from("instagram_connection").select("*").eq("id", 1).maybeSingle();
  return (data as Connection | null) ?? null;
}

async function noteError(message: string | null) {
  await admin()
    .from("instagram_connection")
    .update({ last_error: message, last_error_at: message ? new Date().toISOString() : null })
    .eq("id", 1)
    .then(() => undefined, () => undefined);
}

/** The saved token, renewed first when it's a week old. null: not connected, or it ran out. */
async function liveToken(): Promise<string | null> {
  const c = await loadConnection();
  if (!c || new Date(c.expires_at).getTime() <= Date.now()) return null;
  if (Date.now() - new Date(c.refreshed_at).getTime() < RENEW_AFTER_MS) return c.access_token;
  try {
    const t = await ig<{ access_token: string; expires_in: number }>(
      `${GRAPH}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(c.access_token)}`,
    );
    const now = Date.now();
    await admin()
      .from("instagram_connection")
      .update({ access_token: t.access_token, expires_at: new Date(now + t.expires_in * 1000).toISOString(), refreshed_at: new Date(now).toISOString(), last_error: null, last_error_at: null })
      .eq("id", 1);
    return t.access_token;
  } catch (e) {
    // The old token still works until it expires: carry on with it and try again next time.
    await noteError(`Couldn’t renew the connection: ${e instanceof Error ? e.message : "no answer"}`);
    return c.access_token;
  }
}

// ── The homepage ─────────────────────────────────────────────────────────────

type Media = { id: string; caption?: string; media_type: string; media_url?: string; thumbnail_url?: string; permalink: string };
export type FeedPost = { id: string; img: string; url: string; caption: string };

/** The first line of a caption, short enough for alt text. */
const shortCaption = (c = "") => {
  const line = c.split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  return line.length > 100 ? `${line.slice(0, 99).trimEnd()}…` : line;
};

/** GET /api/instagram → { connected, username, posts } (connected: false → the homepage keeps its own photos). */
export async function instagramFeedHandler(_req: VercelRequest, res: VercelResponse) {
  const none = (maxAge: number) => {
    res.setHeader("Cache-Control", `public, max-age=0, s-maxage=${maxAge}`);
    return res.status(200).json({ connected: false, posts: [] });
  };
  if (!configured()) return none(3600);
  try {
    const token = await liveToken();
    if (!token) return none(300);
    const [me, media] = await Promise.all([
      ig<{ username: string }>(`${GRAPH}/me?fields=username&access_token=${encodeURIComponent(token)}`),
      ig<{ data: Media[] }>(`${GRAPH}/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink&limit=12&access_token=${encodeURIComponent(token)}`),
    ]);
    const posts: FeedPost[] = media.data
      .filter((m) => /^\d+$/.test(m.id) && (m.media_type === "VIDEO" ? m.thumbnail_url : m.media_url))
      .map((m) => ({ id: m.id, img: `/api/instagram/photo/${m.id}.jpg`, url: m.permalink, caption: shortCaption(m.caption) }));
    // A new post shows within the hour; if Instagram is down, the last good answer stays up for a day.
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400");
    return res.status(200).json({ connected: true, username: me.username, posts });
  } catch (e) {
    await noteError(e instanceof Error ? e.message : "Instagram didn’t answer.");
    if (!(e instanceof InstagramError)) await captureError(e, "instagram-feed");
    return none(300);
  }
}

/** GET /api/instagram/photo/<id>.jpg → that post's photo (a video's cover), from our domain. */
export async function instagramPhotoHandler(req: VercelRequest, res: VercelResponse) {
  const id = String(req.query.id ?? "").replace(/\.jpg$/, "");
  const fail = (status: number) => (res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300"), res.status(status).end());
  if (!/^\d{1,30}$/.test(id) || !configured()) return fail(404);
  try {
    const token = await liveToken();
    if (!token) return fail(404);
    // Only our own posts: the token can't see anyone else's.
    const m = await ig<Media>(`${GRAPH}/${id}?fields=media_type,media_url,thumbnail_url&access_token=${encodeURIComponent(token)}`);
    const src = m.media_type === "VIDEO" ? m.thumbnail_url : m.media_url;
    if (!src) return fail(404);
    const r = await fetch(src, { signal: AbortSignal.timeout(8000) });
    const type = r.headers.get("content-type") ?? "";
    if (!r.ok || !type.startsWith("image/")) return fail(502);
    res.setHeader("Content-Type", type);
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400");
    return res.status(200).send(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    if (!(e instanceof InstagramError)) await captureError(e, "instagram-photo", { id });
    return fail(502);
  }
}

// ── Studio: connect, see, disconnect ────────────────────────────────────────

/** The signed-in staff member's id, or null (and the answer already sent). */
async function staffOnly(req: VercelRequest, res: VercelResponse): Promise<string | null> {
  res.setHeader("Cache-Control", "private, no-store");
  if (!SERVICE_KEY) return res.status(503).json({ error: "SUPABASE_SERVICE_ROLE_KEY isn’t set in Vercel." }), null;
  const token = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  const db = admin();
  const { data: auth } = await db.auth.getUser(token);
  if (!auth?.user) return res.status(401).json({ error: "Please sign in again." }), null;
  const { data: me } = await db.from("profiles").select("is_staff").eq("id", auth.user.id).maybeSingle();
  if (!me?.is_staff) return res.status(403).json({ error: "Staff only." }), null;
  return auth.user.id;
}

// The round trip through Instagram's login carries who started it, signed, so the callback
// can't be replayed by someone else or long after.
const sign = (payload: string) => createHmac("sha256", APP_SECRET).update(`instagram-connect:${payload}`).digest("base64url");
const makeState = (userId: string) => {
  const payload = `${userId}.${Date.now()}`;
  return `${payload}.${sign(payload)}`;
};
function readState(state: string): string | null {
  const m = /^([0-9a-f-]{36})\.(\d{10,16})\.([\w-]+)$/.exec(state);
  if (!m) return null;
  const want = Buffer.from(sign(`${m[1]}.${m[2]}`));
  const got = Buffer.from(m[3]);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return Date.now() - Number(m[2]) <= STATE_TTL_MS ? m[1] : null;
}

/**
 * /api/instagram/connect (staff):
 *   GET    → { configured, connected, username, connectedAt, expiresAt, lastError, lastErrorAt }
 *   POST   → { url }: Instagram's login page, to send the browser to
 *   DELETE → disconnect (the homepage goes back to its own photos)
 */
export async function instagramConnectHandler(req: VercelRequest, res: VercelResponse) {
  const userId = await staffOnly(req, res);
  if (!userId) return;
  if (req.method === "POST") {
    if (!configured()) return res.status(503).json({ error: "Add INSTAGRAM_APP_ID and INSTAGRAM_APP_SECRET in Vercel first." });
    const url = new URL("https://www.instagram.com/oauth/authorize");
    url.search = new URLSearchParams({
      client_id: APP_ID,
      redirect_uri: REDIRECT_URI,
      response_type: "code",
      scope: "instagram_business_basic",
      state: makeState(userId),
    }).toString();
    return res.status(200).json({ url: url.toString() });
  }
  if (req.method === "DELETE") {
    await admin().from("instagram_connection").delete().eq("id", 1);
    return res.status(200).json({ ok: true });
  }
  const c = configured() ? await loadConnection() : null;
  return res.status(200).json({
    configured: configured(),
    connected: !!c && new Date(c.expires_at).getTime() > Date.now(),
    username: c?.username ?? null,
    connectedAt: c?.connected_at ?? null,
    expiresAt: c?.expires_at ?? null,
    lastError: c?.last_error ?? null,
    lastErrorAt: c?.last_error_at ?? null,
  });
}

/** /api/instagram/callback: Instagram sends the browser back here with a code (or an error). */
export async function instagramCallbackHandler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  const back = (result: string) => res.redirect(302, `${STUDIO_PAGE}?instagram=${result}`);
  if (req.query.error) return back("cancelled");
  const userId = readState(String(req.query.state ?? ""));
  // Instagram adds "#_" to the code.
  const code = String(req.query.code ?? "").replace(/#_$/, "");
  if (!configured() || !userId || !code) return back("expired");
  try {
    const form = new URLSearchParams({ client_id: APP_ID, client_secret: APP_SECRET, grant_type: "authorization_code", redirect_uri: REDIRECT_URI, code });
    type Short = { access_token: string; user_id: string | number };
    const shortRes = await ig<Short & { data?: Short[] }>("https://api.instagram.com/oauth/access_token", { method: "POST", body: form });
    const short = shortRes.data?.[0] ?? shortRes;
    const long = await ig<{ access_token: string; expires_in: number }>(
      `${GRAPH}/access_token?grant_type=ig_exchange_token&client_secret=${encodeURIComponent(APP_SECRET)}&access_token=${encodeURIComponent(short.access_token)}`,
    );
    const me = await ig<{ username: string }>(`${GRAPH}/me?fields=username&access_token=${encodeURIComponent(long.access_token)}`);
    const now = Date.now();
    const { error } = await admin()
      .from("instagram_connection")
      .upsert({
        id: 1,
        ig_user_id: String(short.user_id),
        username: me.username,
        access_token: long.access_token,
        expires_at: new Date(now + long.expires_in * 1000).toISOString(),
        refreshed_at: new Date(now).toISOString(),
        connected_by: userId,
        connected_at: new Date(now).toISOString(),
        last_error: null,
        last_error_at: null,
      });
    if (error) throw error;
    return back("connected");
  } catch (e) {
    await captureError(e, "instagram-callback");
    return back("error");
  }
}
