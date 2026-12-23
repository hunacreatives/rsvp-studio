import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import { esc } from "./_lib/email.js";
import { fixOrdinals } from "./_lib/ordinals.js";
import { instagramCallbackHandler, instagramConnectHandler, instagramFeedHandler, instagramPhotoHandler } from "./_lib/instagram.js";
import { sitemap } from "./_lib/sitemap.js";
import { qrHandler } from "./_lib/qr.js";
import { FACEBOOK_REVIEWS_URL, readReviewToken } from "./_lib/support-mail.js";
import { blogPage } from "./_lib/blog-page.js";
import { META, metaFor } from "./_lib/page-meta.js";
import { BRAND_LINE, HOME_H1, HOME_SUB, SITE_URL, brandLd } from "./_lib/brand.js";
import { LANDINGS, PRICING, type Faq } from "./_lib/landing-copy.js";
import { tagInvitePage } from "./_lib/link-preview.js";
import { pamaskoPage } from "./_lib/pamasko-page.js";
import { artPreview, type ArtCard } from "./_lib/og-art.js";
import { BUNOT_CLOSE, BUNOT_DESCRIPTION, BUNOT_FACTS, BUNOT_FAQ, BUNOT_GUIDE, BUNOT_H1, BUNOT_IMAGE, BUNOT_IMAGE_ALT, BUNOT_KINDS, BUNOT_KINDS_HEAD, BUNOT_NAME, BUNOT_PATH, BUNOT_PRIVACY, BUNOT_STEPS, BUNOT_SUB, BUNOT_THEMES, BUNOT_TITLE } from "./_lib/bunot-copy.js";
import { SEATING_NAME, SEATING_DESCRIPTION, SEATING_FACTS, SEATING_FAQ, SEATING_H1, SEATING_LAYOUT, SEATING_PATH, SEATING_STEPS, SEATING_SUB, SEATING_TITLE } from "./_lib/seating-copy.js";

// /invite/:slug, served with the event's own title, description and photo in the
// page head — so a link shared on Messenger / Viber / Facebook shows "Mia & Noah",
// the date and the cover photo instead of the generic site preview. The page itself
// is the normal app (same index.html); only the <head> tags differ.
// vercel.json rewrites /invite/:slug here — and every page of a customer's own domain
// (?domain=1), where the site is found from the host (get_site_by_domain).

const db = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_ANON_KEY!);
let shell: { html: string; at: number } | null = null;

type Img = { masterUrl?: string; width?: number; height?: number; alt?: string; focalPoint?: { x: number; y: number } };
type Content = {
  hosts?: { name?: string }[];
  eventDate?: string;
  occasion?: string;
  primaryLocation?: { name?: string; addressLine?: string };
  galleries?: { items?: { order?: number; image?: Img }[] }[];
  custom?: Record<string, string>;
};

const KIND: Record<string, string> = { wedding: "Wedding", birthday: "Birthday", anniversary: "Anniversary", engagement: "Engagement" };
// Baby sites say which day it is themselves (custom "babyEvent": christening, first birthday…).
const BABY: Record<string, string> = { christening: "Christening", birthday: "First birthday", both: "Christening & first birthday", dedication: "Dedication" };

/** "Ana & Ben", or "Ana, Ben & Cy". */
const joinNames = (n: string[]) => (n.length > 2 ? `${n.slice(0, -1).join(", ")} & ${n[n.length - 1]}` : n.join(" & "));

/** "Saturday, December 4, 2027" from the event's date (no time zone games: the date as written). */
function longDate(iso?: string) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return "";
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

// The preview card: names in the title; the description is the facts a guest looks for
// (what, when, where) and kept under ~110 characters, where Messenger and Facebook cut it.
function describe(c: Content, ended: boolean) {
  const names = joinNames((c.hosts ?? []).map((h) => h.name?.trim() ?? "").filter(Boolean)) || c.custom?.title?.trim() || "";
  const title = names ? `${names} — You’re Invited` : "You’re Invited";
  const loc = c.primaryLocation;
  // The town from the address: "Tagaytay, Cavite" → Tagaytay; "32nd Street, BGC, Taguig" → Taguig.
  const parts = (loc?.addressLine ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  const town = parts.length >= 3 ? parts[parts.length - 1] : parts[0] ?? "";
  const where = loc?.name?.trim() ? (town && !loc.name.includes(town) ? `${loc.name.trim()}, ${town}` : loc.name.trim()) : loc?.addressLine?.trim() ?? "";
  const kind = c.occasion === "baby" ? BABY[c.custom?.babyEvent ?? ""] ?? "Christening" : c.occasion ? KIND[c.occasion] ?? "" : "";
  const facts = [kind, [longDate(c.eventDate), timeOf(c.eventDate)].filter(Boolean).join(", "), where].filter(Boolean).join(" · ");
  const ask = ended ? "Thank you for celebrating with us." : "Tap for the details and to RSVP.";
  // what the host typed, with "21th" as "21st" (as on the site itself)
  return { title: fixOrdinals(title), description: fixOrdinals(facts ? `${facts}. ${ask}` : ask) };
}

/** "6:00 PM" from "2026-12-19T18:00"; "" without a time. */
function timeOf(iso?: string) {
  const m = /T(\d{2}):(\d{2})/.exec(iso ?? "");
  if (!m) return "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

/** An invite with no photo: its design's art, with the party's name, date and place on it (og-art.ts). */
function artCardOf(c: Content, pres: Presentation | undefined): ArtCard | null {
  const templateId = pres?.activeTemplateId ?? "";
  if (!/^[a-z0-9-]{1,40}$/.test(templateId)) return null;
  const title = joinNames((c.hosts ?? []).map((h) => h.name?.trim() ?? "").filter(Boolean)) || c.custom?.title?.trim() || "You’re invited";
  const day = /^\d{4}-\d{2}-\d{2}/.test(c.eventDate ?? "")
    ? new Date(`${c.eventDate!.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" })
    : "";
  return { templateId, title: fixOrdinals(title), when: [day, timeOf(c.eventDate)].filter(Boolean).join(" · "), where: fixOrdinals(c.primaryLocation?.name?.trim() ?? "") };
}

/** The photo guests see first: the design's cover photo, else the first photo in the couple's order. */
/** A short, stable fingerprint of a URL (for cache-busting the preview photo). */
function shortHash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/**
 * /og/<slug>.jpg: the site's preview photo (its cover, or the live Save the Date card),
 * fetched from wherever it's stored and passed on with headers link previews accept.
 */
async function ogImage(req: VercelRequest, res: VercelResponse) {
  const slug = String(req.query.slug ?? "").toLowerCase().replace(/\.(jpg|gif)$/, "");
  // /og/<slug>.gif: a Save the Date's preview GIF (Viber plays it in the chat).
  if (req.query.gif === "1") {
    const gif = await stdGif(slug).catch(() => null);
    if (!gif) {
      res.setHeader("Cache-Control", "public, max-age=300");
      return res.status(302).setHeader("Location", `https://thersvpstudio.com/og/${slug}.jpg`).end();
    }
    res.setHeader("Content-Type", "image/gif");
    res.setHeader("Content-Length", String(gif.length));
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
    return res.status(200).send(gif);
  }
  const fail = () => {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.status(302).setHeader("Location", "https://thersvpstudio.com/og-default.jpg?v=2").end();
  };
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return fail();
  const { data } = await db.rpc("get_public_site", { p_slug: slug });
  const row = (Array.isArray(data) ? data[0] : data) as { state?: string; published_content?: Content; published_presentation?: Presentation; std?: Std | null; std_live?: boolean } | null;
  if (!row || row.state === "ended") return fail();
  const card = row.std_live && row.std?.image?.url ? row.std.image.url : undefined;
  const cover = card || !row.published_content ? undefined : coverOf(row.published_content, row.published_presentation);
  const url = card ?? cover?.masterUrl;
  if (!url || !/^https:\/\//.test(url)) {
    const art = row.published_content ? artCardOf(row.published_content, row.published_presentation) : null;
    const made = art ? await artPreview(art).catch(() => null) : null;
    if (!made) return fail();
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Content-Length", String(made.length));
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
    return res.status(200).send(made);
  }
  const r = await fetch(url).catch(() => null);
  const type = r?.headers.get("content-type") ?? "";
  if (!r?.ok || !type.startsWith("image/")) return fail();
  const original = Buffer.from(await r.arrayBuffer());
  if (original.length > 8_000_000) return fail(); // Facebook's limit
  // One shape and a light file for every app (iMessage showed tall covers full height; WhatsApp,
  // Viber and some Messenger views skip heavy photos). The original still goes out if this fails.
  const small = await previewImage(original, card ? "whole" : cover?.focalPoint).catch(() => null);
  const body = small ?? original;
  res.setHeader("Content-Type", small ? "image/jpeg" : type);
  res.setHeader("Content-Length", String(body.length));
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
  res.status(200).send(body);
}

/**
 * The preview photo: 1200×630 (the shape Facebook, Messenger, iMessage and WhatsApp all show
 * whole), as a ~100KB JPEG. A cover is cropped around the focal point the host set; a Save the
 * Date card is shown whole on a blurred copy of itself, so none of its words are cut off.
 */
const OG_W = 1200;
const OG_H = 630;
async function previewImage(img: Buffer, fit: "whole" | { x: number; y: number } | undefined) {
  // Loaded here, not at the top: invite pages share this function and don't need it.
  const sharp = (await import("sharp")).default;
  const jpeg = { quality: 80, mozjpeg: true };
  if (fit === "whole") {
    // A card made in the preview's own shape (1200×630) fills it, with no blurred border.
    const meta = await sharp(img).rotate().metadata();
    const w = meta.autoOrient?.width ?? meta.width ?? 0;
    const h = meta.autoOrient?.height ?? meta.height ?? 1;
    if (Math.abs(w / h - OG_W / OG_H) < 0.04) return sharp(img).rotate().resize(OG_W, OG_H, { fit: "cover" }).jpeg(jpeg).toBuffer();
    const back = await sharp(img).rotate().resize(OG_W, OG_H, { fit: "cover" }).blur(40).modulate({ brightness: 0.85 }).toBuffer();
    const front = await sharp(img).rotate().resize(OG_W - 80, OG_H - 60, { fit: "inside" }).toBuffer();
    return sharp(back).composite([{ input: front, gravity: "center" }]).jpeg(jpeg).toBuffer();
  }
  const { data, info } = await sharp(img).rotate().toBuffer({ resolveWithObject: true });
  const cw = Math.min(info.width, Math.round((info.height * OG_W) / OG_H));
  const ch = Math.min(info.height, Math.round((info.width * OG_H) / OG_W));
  const at = (f: number | undefined, size: number, crop: number) => Math.max(0, Math.min(size - crop, Math.round((f ?? 0.5) * size - crop / 2)));
  return sharp(data)
    .extract({ left: at(fit?.x, info.width, cw), top: at(fit?.y, info.height, ch), width: cw, height: ch })
    .resize(OG_W, OG_H)
    .jpeg(jpeg)
    .toBuffer();
}

function coverOf(c: Content, pres: Presentation | undefined): Img | undefined {
  const hero = pres?.byTemplate?.[pres.activeTemplateId ?? ""]?.heroImage;
  if (hero?.masterUrl) return hero;
  return (c.galleries ?? []).flatMap((g) => [...(g.items ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))).find((i) => i.image?.masterUrl)?.image;
}
type Presentation = { activeTemplateId?: string; byTemplate?: Record<string, { heroImage?: Img }> };

type Std = {
  names?: string[];
  occasion?: string;
  eventDate?: string;
  venue?: string;
  image?: { url?: string; width?: number; height?: number };
  video?: { url?: string } | null;
  gif?: { url?: string; width?: number; height?: number } | null;
};

/** A live Save the Date's link-preview GIF, if it has one. */
async function stdGif(slug: string) {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const { data } = await db.rpc("get_public_site", { p_slug: slug });
  const row = (Array.isArray(data) ? data[0] : data) as { state?: string; std?: Std | null; std_live?: boolean } | null;
  const url = row && row.state !== "ended" && row.std_live && row.std?.image?.url ? row.std.gif?.url : undefined;
  if (!url || !/^https:\/\//.test(url)) return null;
  const r = await fetch(url).catch(() => null);
  if (!r?.ok || !(r.headers.get("content-type") ?? "").startsWith("image/gif")) return null;
  const body = Buffer.from(await r.arrayBuffer());
  return body.length <= 4_400_000 ? body : null; // what a function can send
}

/** Link-preview readers get the GIF itself (vercel.json sends Facebook's, Messenger's, Instagram's
 *  and iMessage's here with bot=1): iMessage plays it full width. A person tapping the link never
 *  comes here, and this answer is never cached, so nobody gets a bare GIF instead of the page. */
async function botGif(slug: string, res: VercelResponse) {
  const gif = await stdGif(slug).catch(() => null);
  if (!gif) return false;
  res.setHeader("Content-Type", "image/gif");
  res.setHeader("Content-Length", String(gif.length));
  res.setHeader("Cache-Control", "private, no-store");
  res.status(200).send(gif);
  return true;
}

function describeStd(s: Std) {
  const names = joinNames((s.names ?? []).map((x) => x?.trim()).filter(Boolean) as string[]);
  const title = names ? `${names} — Save the Date` : "Save the Date";
  const facts = [s.occasion ? KIND[s.occasion] ?? "" : "", longDate(s.eventDate), s.venue?.trim() ?? ""].filter(Boolean).join(" · ");
  return { title, description: `${facts ? `${facts}. ` : ""}Tap to add it to your calendar.` };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // /sitemap.xml shares this function (vercel.json): the Hobby plan allows 12.
  if (req.query.op === "sitemap") return sitemap(db, res);
  // /qr/<slug>.png: the photo page's QR code for the hosts' emails.
  if (req.query.op === "qr") return qrHandler(req, res);
  // The after-event emails' "Recommend us on Facebook" (/go/review/<token>, vercel.json): note the
  // click once (followup_log review_click: no day-10 reminder then), then on to Facebook. A bad or
  // old link still lands on Facebook.
  if (req.query.op === "review") {
    const eventId = readReviewToken(String(req.query.t ?? ""));
    if (eventId && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const admin = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY);
      await admin.from("followup_log").insert({ event_id: eventId, kind: "review_click" }).then(() => undefined, () => undefined);
    }
    res.setHeader("Cache-Control", "no-store");
    return res.redirect(302, FACEBOOK_REVIEWS_URL);
  }
  // /og/<slug>.jpg: the link preview's photo, from our own domain (see ogImage).
  if (req.query.op === "og") return ogImage(req, res);
  // /api/instagram…: the homepage's Instagram strip and its Studio connection (_lib/instagram.ts).
  if (req.query.op === "instagram") return instagramFeedHandler(req, res);
  if (req.query.op === "instagram-photo") return instagramPhotoHandler(req, res);
  if (req.query.op === "instagram-connect") return instagramConnectHandler(req, res);
  if (req.query.op === "instagram-callback") return instagramCallbackHandler(req, res);
  const host = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? "");
  const origin = `https://${host}`;
  let slug = String(req.query.slug ?? "").toLowerCase();
  if (req.query.bot === "1" && (await botGif(slug, res))) return;
  if (req.query.domain === "1") {
    const { data } = await db.rpc("get_site_by_domain", { p_host: host });
    slug = typeof data === "string" ? data : "";
    // Event sites stay out of search engines, on their own domain too.
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
  }

  // The app's own index.html (kept a minute per instance). Only one whose app script really
  // exists: around a deploy the old index.html can point at files that are already gone, and
  // guests then get a blank page.
  if (!shell || Date.now() - shell.at > 60_000) {
    // app.html: the build renames Vite's index.html (package.json "build"), so "/" can come here.
    const r = await fetch(`${origin}/app.html?at=${Date.now()}`, { cache: "no-store" }).catch(() => null);
    const text = r?.ok ? await r.text() : "";
    const entry = /src="(\/assets\/index-[^"]+\.js)"/.exec(text)?.[1];
    const js = entry ? await fetch(`${origin}${entry}`, { method: "HEAD" }).catch(() => null) : null;
    if (text.includes("<div id=\"root\">") && js?.ok && /javascript/.test(js.headers.get("content-type") ?? "")) shell = { html: text, at: Date.now() };
    else shell = null;
  }
  if (!shell) {
    // Couldn't fetch the app shell: send people to the plain page instead (no preview tags).
    res.setHeader("Cache-Control", "no-store");
    return res.status(503).send(`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="2"><p style="font-family:sans-serif">${req.query.op === "meta" ? "Loading…" : "Loading the invitation…"}</p>`);
  }
  let html = shell.html;

  // Our own tool pages (?op=page): their title, description and text in the HTML itself.
  // Pamasko (/pamasko, /pamasko/<code>): its own words, and each tree's own link preview.
  if (req.query.op === "page" && String(req.query.path ?? "").startsWith("pamasko")) return pamaskoPage(db, req, res, html);
  if (req.query.op === "page") return toolPage(req, res, html, origin);
  // The site's main pages (?op=meta&p=/build): their own title and description in the preview.
  if (req.query.op === "meta") return metaPage(req, res, html);
  // Blog articles (?op=blog): their own title, description, preview and text in the HTML.
  if (req.query.op === "blog") return blogPage(db, req.query.slug, res, html);

  // an invitation that doesn't exist answers 404 (the page still shows "This invitation isn't available")
  let missing = false;
  if (/^[a-z0-9-]{1,80}$/.test(slug)) {
    const { data } = await db.rpc("get_public_site", { p_slug: slug });
    const row = (Array.isArray(data) ? data[0] : data) as { state?: string; published_content?: Content; published_presentation?: Presentation; std?: Std | null; std_live?: boolean } | null;
    // A studio Save the Date (supabase/save-the-date.sql): the card itself is the preview.
    const std = row?.std_live && row.std?.image?.url ? row.std : null;
    missing = !row && req.query.domain !== "1";
    if (std || row?.published_content) {
      const c = row?.published_content ?? {};
      const ended = row?.state === "ended";
      const { title, description } = std ? describeStd(std) : describe(c, ended);
      const cover: Img | undefined = std ? { masterUrl: std.image!.url!, width: std.image!.width, height: std.image!.height } : coverOf(c, row?.published_presentation);
      // Ended sites' photos are removed later, so their previews don't use them.
      const photo = !ended && cover?.masterUrl && /^https:\/\//.test(cover.masterUrl) ? cover : null;
      // no photo: the design's art with the party's name (/og/<slug>.jpg makes it); ?v= follows the words
      const art = !photo && !ended && !std ? artCardOf(c, row?.published_presentation) : null;
      const image: Img | null = photo ?? (art ? { masterUrl: `art:${JSON.stringify(art)}|art1`, alt: art.title } : null);
      // A Save the Date with a preview GIF: the GIF is the preview image (Viber plays it), and no
      // video (Viber shows a play button for a video instead of playing the GIF). Without a GIF,
      // its video (if any) plays in iMessage.
      const gif = std?.gif?.url && /^https:\/\//.test(std.gif.url) ? std.gif : null;
      const video = !gif && std?.video?.url && /^https:\/\//.test(std.video.url) ? std.video.url : null;
      const tags = [
        `<title>${esc(title)}</title>`,
        `<meta name="description" content="${esc(description)}" />`,
        `<meta property="og:title" content="${esc(title)}" />`,
        `<meta property="og:description" content="${esc(description)}" />`,
        `<meta property="og:type" content="${video ? "video.other" : "website"}" />`,
        `<meta property="og:site_name" content="The RSVP Studio" />`,
        `<meta property="og:url" content="${esc(req.query.domain === "1" ? origin : `${origin}/invite/${slug}`)}" />`,
        // Served from thersvpstudio.com (/og/<slug>.jpg), not the storage host: Supabase storage
        // answers "x-robots-tag: none, private" and Messenger skips images like that. ?v= changes
        // with the photo, so a new cover gets a new preview instead of Facebook's cached one.
        gif
          ? [
              `<meta property="og:image" content="${esc(`https://thersvpstudio.com/og/${slug}.gif?v=${shortHash(gif.url!)}`)}" />`,
              `<meta property="og:image:type" content="image/gif" />`,
              `<meta property="og:image:width" content="${gif.width ?? OG_W}" />`,
              `<meta property="og:image:height" content="${gif.height ?? OG_H}" />`,
            ].join("\n    ")
          : "",
        !gif && image ? `<meta property="og:image" content="${esc(`https://thersvpstudio.com/og/${slug}.jpg?v=${shortHash(`${image.masterUrl}|${OG_W}x${OG_H}`)}`)}" />` : "",
        !gif && image ? `<meta property="og:image:type" content="image/jpeg" />` : "",
        // Its size, so Messenger and Facebook show the photo the first time a link is shared.
        !gif && image ? `<meta property="og:image:width" content="${OG_W}" />` : "",
        !gif && image ? `<meta property="og:image:height" content="${OG_H}" />` : "",
        video
          ? [
              `<meta property="og:video" content="${esc(video)}" />`,
              `<meta property="og:video:secure_url" content="${esc(video)}" />`,
              `<meta property="og:video:type" content="video/mp4" />`,
            ].join("\n    ")
          : "",
        image?.alt ? `<meta property="og:image:alt" content="${esc(image.alt)}" />` : "",
        image || gif ? `<meta name="twitter:card" content="summary_large_image" />` : "",
      ].join("\n    ");
      html = html
        .replace(/<title>[\s\S]*?<\/title>/, "")
        .replace(/<meta\s+name="description"[\s\S]*?\/>/, "")
        .replace(/<meta\s+property="og:(title|description|type|url|site_name)"[\s\S]*?\/>/g, "")
        .replace(image || gif ? /<meta\s+(property="og:image(:\w+)?"|name="twitter:card")[\s\S]*?\/>/g : /$^/, "")
        .replace("</head>", `    ${tags}\n  </head>`);
    }
  }

  // Publishing drops this cached page (api/_lib/link-preview.ts), so a re-read sees the new one.
  await tagInvitePage(slug);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", missing ? "public, s-maxage=60" : "public, s-maxage=300, stale-while-revalidate=3600");
  return res.status(missing ? 404 : 200).send(html);
}

/** /tools/seating-chart-maker: the Seat Planner's head tags, structured data and its guide and
 *  FAQ as plain HTML inside #root (the app replaces it on load with the same words).
 *  Shared plans (/view/<token>) get the plain app, kept out of search results. */
function toolPage(req: VercelRequest, res: VercelResponse, shellHtml: string, origin: string) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  if (req.query.path === "creators") return creatorsPage(req, res, shellHtml, origin);
  if (req.query.path === "bunot") return bunotPage(res, shellHtml);
  if (req.query.path === "view") {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
    return res.status(200).send(shellHtml);
  }
  const url = `${SITE_URL}${SEATING_PATH}`;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebApplication", name: `${SEATING_NAME} by The RSVP Studio`, alternateName: "Free seating chart maker", url, applicationCategory: "LifestyleApplication", operatingSystem: "Any (web browser)", description: SEATING_DESCRIPTION, offers: { "@type": "Offer", price: "0", priceCurrency: "PHP" } },
      { "@type": "FAQPage", mainEntity: SEATING_FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    ],
  };
  const tags = [
    `<title>${esc(SEATING_TITLE)}</title>`,
    `<meta name="description" content="${esc(SEATING_DESCRIPTION)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:title" content="${esc(SEATING_TITLE)}" />`,
    `<meta property="og:description" content="${esc(SEATING_DESCRIPTION)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="The RSVP Studio" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`,
  ].join("\n    ");
  const body = [
    `<main>`,
    `<h1>${esc(SEATING_H1)}</h1>`,
    `<p>${esc(SEATING_SUB)}</p>`,
    `<p>${esc(SEATING_FACTS)}</p>`,
    `<h2>How it works</h2><ol>${SEATING_STEPS.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("")}</ol>`,
    `<h2>How a Filipino reception is usually seated</h2><dl>${SEATING_LAYOUT.map(([h, p]) => `<dt>${esc(h)}</dt><dd>${esc(p)}</dd>`).join("")}</dl>`,
    `<h2>Questions</h2>${SEATING_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}`,
    `<p><a href="/build">Make your event website</a> · <a href="/enquire?service=stationery">Printed seating boards and stationery</a></p>`,
    `</main>`,
  ].join("");
  const html = shellHtml
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, "")
    .replace(/<meta\s+property="og:(title|description|type|url|site_name)"[\s\S]*?\/>/g, "")
    .replace("</head>", `    ${tags}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
  return res.status(200).send(html);
}

/** /tools/bunot: Bunot's head tags, structured data, and its words as plain HTML in #root
 *  (the app replaces it on load with the same words, api/_lib/bunot-copy.ts). */
function bunotPage(res: VercelResponse, shellHtml: string) {
  const url = `${SITE_URL}${BUNOT_PATH}`;
  const image = `${SITE_URL}${BUNOT_IMAGE}`;
  const line = (t: string) => t.replace(/\n/g, " ");
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": `${url}#app`,
        name: `${BUNOT_NAME} by The RSVP Studio`,
        alternateName: ["Bunot", "Monito monita name draw", "Kris Kringle name draw", "Online bunutan"],
        url,
        image,
        description: BUNOT_DESCRIPTION,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Any (web browser)",
        browserRequirements: "Any modern browser, including Messenger's",
        inLanguage: "en-PH",
        isAccessibleForFree: true,
        featureList: [
          "Draw names for monito monita, Kris Kringle, a number draw or white elephant",
          "Couples on one line never draw each other",
          "Each person sees only their own name, with a PIN",
          "Wishlists for whoever drew you",
          "Weekly theme reminders for the group chat",
          "A party screen for the reveal on the TV",
          "Up to 300 people per exchange",
        ],
        offers: { "@type": "Offer", price: "0", priceCurrency: "PHP" },
        publisher: { "@type": "Organization", name: "The RSVP Studio", url: SITE_URL },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "The RSVP Studio", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Bunot", item: url },
        ],
      },
      { "@type": "FAQPage", mainEntity: BUNOT_FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    ],
  };
  const tags = [
    `<title>${esc(BUNOT_TITLE)}</title>`,
    `<meta name="description" content="${esc(BUNOT_DESCRIPTION)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:title" content="${esc(BUNOT_TITLE)}" />`,
    `<meta property="og:description" content="${esc(BUNOT_DESCRIPTION)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="The RSVP Studio" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:locale" content="en_PH" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(BUNOT_IMAGE_ALT)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`,
  ].join("\n    ");
  // the page's words, in the order the page shows them
  const body = [
    `<main>`,
    `<h1>${esc(BUNOT_H1)}</h1>`,
    `<p>${esc(line(BUNOT_SUB))}</p>`,
    `<img src="${esc(BUNOT_IMAGE)}" alt="${esc(BUNOT_IMAGE_ALT)}" width="1200" height="630" />`,
    `<p>${esc(BUNOT_FACTS)}</p>`,
    `<h2>How it works</h2><ol>${BUNOT_STEPS.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(line(p))}</p></li>`).join("")}</ol>`,
    `<h2>${esc(BUNOT_KINDS_HEAD[0])}</h2><p>${esc(line(BUNOT_KINDS_HEAD[1]))}</p><dl>${BUNOT_KINDS.map(([h, p]) => `<dt>${esc(h)}</dt><dd>${esc(p)}</dd>`).join("")}</dl>`,
    `<h2>${esc(BUNOT_PRIVACY[0])}</h2><p>${esc(line(BUNOT_PRIVACY[1]))}</p>`,
    `<h2>Kris Kringle week themes</h2><dl>${BUNOT_THEMES.map(([h, p]) => `<dt>${esc(h)}</dt><dd>${esc(p)}</dd>`).join("")}</dl>`,
    `<p><a href="${esc(BUNOT_GUIDE.href)}">${esc(BUNOT_GUIDE.label)}</a></p>`,
    `<h2>Questions</h2>${BUNOT_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}`,
    `<h2>${esc(BUNOT_CLOSE[0])}</h2><p>${esc(line(BUNOT_CLOSE[1]))}</p>`,
    `<p><a href="/tools/bunot/new">Start your exchange</a> · <a href="/build">Make your party invite</a> · <a href="/tools/seating-chart-maker">Mesa seating chart maker</a> · <a href="/blog">The Journal</a></p>`,
    `</main>`,
  ].join("");
  const html = shellHtml
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, "")
    .replace(/<meta\s+property="og:[a-z:_]+"[\s\S]*?\/>/g, "")
    .replace(/<meta\s+name="twitter:image"[\s\S]*?\/>/g, "")
    .replace("</head>", `    ${tags}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
  return res.status(200).send(html);
}

// The visible heading of each main page (the page itself shows the same words), for the HTML.
const H1S: [RegExp, string][] = [
  [/^\/$/, HOME_H1],
  [/^\/services$/, "Designed for Celebrations Worth Remembering"],
  [/^\/services\/milestone$/, "Milestone Event Websites"],
  [/^\/services\/monogram$/, "Monograms"],
  [/^\/services\/save-the-date$/, "Digital Save the Date"],
  [/^\/services\/stationery$/, "Stationery Design"],
  [/^\/services\/rsvp$/, "RSVP Management"],
  [/^\/collections$/, "Semi-Custom Website Collections"],
  [/^\/portfolio$/, "Featured Work"],
  [/^\/faqs$/, "Frequently Asked Questions"],
  [/^\/contact$/, "Talk to us."],
  [/^\/enquire$/, "Let’s bring your celebration to life."],
  [/^\/blog$/, "Inspiration for meaningful celebrations"],
];
const NAV: [string, string][] = [
  ["/services/milestone", "Event websites"],
  ["/collections", "Designs"],
  ["/build", "Make your own, free"],
  ["/tools/seating-chart-maker", "Mesa seating chart maker"],
  ["/tools/bunot", "Bunot monito monita draw"],
  ["/portfolio", "Our work"],
  ["/faqs", "FAQ"],
  ["/blog", "The Journal"],
  ["/enquire", "Get a quote"],
];

/** Pages whose whole text goes in the HTML: the occasion pages and /pricing (api/_lib/landing-copy.ts). */
function fullPage(path: string): { faq: Faq[]; html: string } | null {
  const faqHtml = (faq: Faq[]) => `<h2>Questions</h2>${faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}`;
  const wrap = (inner: string) => `<main style="max-width:44rem;margin:12vh auto 0;padding:0 16px;color:#1b1b2f">${inner}<p>${esc(BRAND_LINE)}</p><nav>${NAV.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join(" · ")}</nav></main>`;
  const page = LANDINGS[path];
  if (page)
    return {
      faq: page.faq,
      html: wrap(
        [
          `<h1>${esc(page.h1)}</h1>`,
          `<p>${esc(page.answer)}</p>`,
          `<p>${esc(page.priceLine)}</p>`,
          `<h2>What goes on the site</h2><ul>${page.features.map(([t, d]) => `<li><strong>${esc(t)}</strong>: ${esc(d)}</li>`).join("")}</ul>`,
          `<h2>Designs</h2><ul>${page.designs.map((d) => `<li><a href="/build/preview/${d.id}">${esc(d.label)}</a>: ${esc(d.note)}</li>`).join("")}</ul>`,
          faqHtml(page.faq),
          `<p><a href="/pricing">All prices</a> · <a href="/enquire">Get a quote</a> · <a href="/build">Make it yourself, free</a></p>`,
        ].join(""),
      ),
    };
  if (path === PRICING.path)
    return {
      faq: PRICING.faq,
      html: wrap(
        [
          `<h1>${esc(PRICING.h1)}</h1>`,
          `<p>${esc(PRICING.answer)}</p>`,
          ...PRICING.groups.map((g) => `<h2>${esc(g.heading)}</h2><table><tbody>${g.rows.map((r) => `<tr><th><a href="${r.href}">${esc(r.name)}</a></th><td>${esc(r.price)}</td><td>${esc(r.detail)}</td></tr>`).join("")}</tbody></table>`),
          faqHtml(PRICING.faq),
        ].join(""),
      ),
    };
  return null;
}
const faqLd = (faq: Faq[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
});

/** The site's own pages (vercel.json sends the main ones here, "/" included): the same title and
 *  description the app sets (api/_lib/page-meta.ts), a canonical on our one domain, and the page's
 *  heading and a few lines of text inside #root (the app replaces them on load), so search and AI
 *  crawlers that don't run the app still see what the page is and who we are. The homepage also
 *  carries who we are as structured data (api/_lib/brand.ts). A /services/<x> we don't have is a 404. */
function metaPage(req: VercelRequest, res: VercelResponse, shellHtml: string) {
  const raw = typeof req.query.p === "string" ? req.query.p : "/";
  const path = /^\/[a-z0-9/-]{0,120}$/.test(raw) ? raw.replace(/(.)\/$/, "$1") : "/";
  const known = META.some(([re]) => re.test(path));
  const { title, description } = metaFor(path);
  const url = path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    ...(known ? [`<link rel="canonical" href="${esc(url)}" />`] : [`<meta name="robots" content="noindex" />`]),
    ...(path === "/" ? [`<script type="application/ld+json">${JSON.stringify(brandLd(description)).replace(/</g, "\\u003c")}</script>`] : []),
    ...(fullPage(path) ? [`<script type="application/ld+json">${JSON.stringify(faqLd(fullPage(path)!.faq)).replace(/</g, "\\u003c")}</script>`] : []),
  ].join("\n    ");
  const h1 = H1S.find(([re]) => re.test(path))?.[1];
  const full = fullPage(path);
  // A design preview (/build/preview/<id>) keeps /build's tags but no visible text: the design
  // loads straight over the blank page instead of flashing the /build blurb first.
  const body = req.query.bare === "1"
    ? ""
    : full
    ? full.html
    : known
    ? [
        `<main style="max-width:40rem;margin:18vh auto 0;padding:0 16px;text-align:center;color:#1b1b2f">`,
        h1 ? `<h1>${esc(h1)}</h1>` : "",
        path === "/" ? `<p>${esc(HOME_SUB)}</p>` : `<p>${esc(description)}</p>`,
        `<p>${esc(BRAND_LINE)}</p>`,
        `<nav>${NAV.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join(" · ")}</nav>`,
        `</main>`,
      ].join("")
    : "";
  const html = shellHtml
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, "")
    .replace(/<meta\s+property="og:(title|description|url)"[\s\S]*?\/>/g, "")
    .replace(/<link\s+rel="canonical"[^>]*>/, "")
    .replace("</head>", `    ${tags}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
  return res.status(known ? 200 : 404).send(html);
}

/** /creators: the creator invitation. ?to=Maria puts their name in the link's preview (the page
 *  greets them too: src/pages/enquire/partner.tsx, same name rule). Kept out of search results:
 *  it's a link we send, and /partners?type=creator is the program's own page. */
function creatorsPage(req: VercelRequest, res: VercelResponse, shellHtml: string, origin: string) {
  const raw = typeof req.query.to === "string" ? req.query.to : "";
  const to = raw.replace(/[^\p{L}\p{M}\s.'’-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40);
  const title = to ? `${to}, you’re invited to be an RSVP Studio creator` : "You’re invited to be an RSVP Studio creator";
  const description = "Share your code with the couples and families you work with. They get 10% off their event website, and you earn up to 20%.";
  const url = `${origin}/creators${to ? `?to=${encodeURIComponent(to)}` : ""}`;
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<meta name="robots" content="noindex" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="The RSVP Studio" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="https://thersvpstudio.com/brand/og-creators.jpg?v=1" />`,
    `<meta property="og:image:type" content="image/jpeg" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="The RSVP Studio: be one of our first creators" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n    ");
  const html = shellHtml
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, "")
    .replace(/<meta\s+(property="og:[\w:]+"|name="twitter:[\w:]+")[\s\S]*?\/>/g, "")
    .replace("</head>", `    ${tags}\n  </head>`);
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
  return res.status(200).send(html);
}
