# Pamasko — handoff (Dec 23 2026)

A Christmas tree page friends leave sealed gifts under, opened together at **midnight on New Year's**
(Jan 1 2027, in the owner's own time zone). Our answer to abeto.app (Spanish-language, Christmas Day
only, text only, no presence in the Philippines). Goal: live by **Dec 25**, gifts open New Year's.

## Decisions (Francis, Dec 23)
- Christmas only for now. Rush it live for Dec 25; trees take gifts until New Year's, then open.
- Visitors see the **count only** before opening (no names, no messages — enforced in SQL).
- **No account to start**; the owner gets a key, and "Save with Google or email" ties it to an account.
- Name: **Pamasko**. URL: `thersvpstudio.com/pamasko/<code>`.
- **Instagram/Facebook stories are the priority** (biggest revenue channel): the story picture must be
  beautiful, the link one tap to copy, and story viewers must be pushed to make their own.

## Look (ours, not Abeto's)
Night scene (navy → violet), tree of scalloped felt tiers, glowing **parol** topper, capiz ornaments,
warm twinkling lights, gifts on a woven **banig**. Palette in `src/pages/tools/pamasko/looks.ts` (NIGHT).

## Who does what (Dec 23)
- **Windows PC: all 3D work** (Francis's call): `src/pages/tools/pamasko/scene/`, Blender renders, `public/pamasko/og.jpg` and `tree-still.png`. **Don't edit those on the Mac** — `git pull` to get them.
- **MacBook: everything else** (pages, sheets, copy, server, testing, merging).

## Files
- `supabase/pamasko.sql` — tables + RPCs. **Already run on LIVE (Dec 23) and checked: lookup works, tables and helpers locked.** Tested end to end on
  PGlite (sealed until open, per-tz opening, undo, claim, rate limits, grants).
- `src/pages/tools/pamasko/`
  - `looks.ts` shared ids (tree colours, parols, wraps, shapes, ribbons) — SQL checks the same ids
  - `api.ts` RPC wrappers, local keys/undo tokens/device id, countdown text
  - `PamaskoPage.tsx` `/pamasko`: landing + one-field "Make my tree"
  - `TreePage.tsx` `/pamasko/:code`: owner (share to story, copy link, key card, look) / visitor (leave a gift, make yours) / New Year's (open)
  - `GiveSheet.tsx` wrap → write → "Your turn, <name>!" one-tap make-your-own
  - `ShareSheet.tsx` story picture + Instagram/Facebook story buttons (copy link + share sheet) + link-sticker steps
  - `story.ts` 1080×1920 story composer (tree story, and the New Year's letter story)
  - `share.ts` clipboard fallback, Web Share with files, in-app browser detection
  - `KeyCard.tsx` save your tree / enter your key · `OpenFlow.tsx` unwrap letters one by one
  - `scene/` the three.js scene (`createScene`, `renderStill`, `createGiftPreview`, `TreeCanvas`); dev preview at `/internal/pamasko-scene`
- `api/_lib/pamasko-copy.ts` words shared with the server · `api/_lib/pamasko-page.ts` HTML + link previews (via `api/invite-page.ts`, `vercel.json` rewrites — Hobby plan: no new function files)

## Still to do (in order)
1. Finish/verify the 3D scene on phones (Messenger/Instagram in-app browsers, low-end Android).
2. Make `public/pamasko/og.jpg` (1200×630 link preview) and `public/pamasko/tree-still.png` (story fallback) from the scene.
3. Real-phone test of the story flow: iOS Safari, Android Chrome, Instagram's browser (no file share → press-and-hold).
4. (SQL is done on live.) Merge to main — ask Francis first.
5. Link it from the homepage/Bunot; announce on the Studio's own story.
6. Before Jan 1: moderation pass over messages (they're sealed until then, so there's time).
Later: animated (video) story, photo/voice gifts, per-tree preview image with the count.
