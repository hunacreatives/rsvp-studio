// Bunot wishlists: a photo for a wish ("this exact mug"). Runs inside api/wedding-rsvp.ts
// (?op=wish-photo-url) — the Hobby plan allows 12 functions.
//   POST ?op=wish-photo-url { code, person, token, pin, contentType, size }
//        → { uploadUrl, headers, url }   a 5-minute signed R2 PUT under bunot/<group>/<person>/
// The person proves who they are with their PIN (bunot_me, never claiming a paper), so only
// they can add photos to their own wishlist; bunot_me only keeps photo addresses under their
// own folder. The phone redraws every photo as a WebP (a JPEG on a browser that can't make WebP),
// 1200px at most, so a photo is a few hundred KB; 1.5 MB at most here, 30 uploads per person.
import type { VercelRequest, VercelResponse } from "@vercel/node";
import type { SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { presign, r2List, r2PublicUrl, r2Ready } from "./r2.js";

const TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg" };
const MAX_BYTES = 1.5 * 1024 * 1024;
const PER_PERSON = 30;

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const UUID = /^[0-9a-f-]{36}$/i;

export async function wishPhotoHandler(db: SupabaseClient, req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!r2Ready()) return res.status(503).json({ error: "Photos aren’t available right now. Add a link instead." });
  const body = (req.body ?? {}) as Record<string, unknown>;

  const contentType = clean(body.contentType, 40);
  const size = Number(body.size);
  if (!TYPES[contentType]) return res.status(400).json({ error: "Please choose a photo." });
  if (!Number.isInteger(size) || size <= 0 || size > MAX_BYTES) return res.status(400).json({ error: "That photo is too big. Please choose a smaller one." });

  const person = clean(body.person, 40);
  const token = clean(body.token, 200);
  const { data: me } = await db.rpc("bunot_me", {
    p_code: clean(body.code, 40) || null,
    p_person: UUID.test(person) ? person : null,
    p_token: token || null,
    p_pin: clean(body.pin, 4),
    p_wishes: null,
    p_claim: false,
  });
  const id = (me as { me?: { id?: string } } | null)?.me?.id;
  if (!id) return res.status(403).json({ error: "Open your link again, then add the photo." });
  const { data: row } = await db.from("bunot_people").select("group_id").eq("id", id).maybeSingle();
  if (!row?.group_id) return res.status(404).json({ error: "This exchange has ended." });

  const folder = `bunot/${row.group_id}/${id}/`;
  const already = await r2List(folder).catch(() => [] as string[]);
  if (already.length >= PER_PERSON) return res.status(429).json({ error: "That’s a lot of photos. Add a link for this one instead." });

  const key = `${folder}${randomUUID()}.${TYPES[contentType]}`;
  const headers = { "Content-Type": contentType, "Cache-Control": "public, max-age=31536000, immutable" };
  return res.status(200).json({
    uploadUrl: presign("PUT", key, { ...headers, "Content-Length": String(size) }, 300),
    headers,
    url: r2PublicUrl(key),
  });
}
