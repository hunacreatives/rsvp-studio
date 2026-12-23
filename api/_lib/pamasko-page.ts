import type { VercelRequest, VercelResponse } from "@vercel/node";
import type { SupabaseClient } from "@supabase/supabase-js";
import { esc } from "./email.js";
import { SITE_URL } from "./brand.js";
import { PAMASKO_DESCRIPTION, PAMASKO_FAQ, PAMASKO_IMAGE, PAMASKO_LEDE, PAMASKO_NAME, PAMASKO_PATH, PAMASKO_STEPS, PAMASKO_TITLE } from "./pamasko-copy.js";

// Pamasko's HTML (vercel.json sends /pamasko and /pamasko/<code> here, via api/invite-page.ts):
//   /pamasko        its title, description, structured data and words, for Google and link previews.
//   /pamasko/<code> the tree's own preview, so a link in Messenger or Viber says whose tree it is and
//                   how many gifts are under it. Kept out of search results. Never any message.

const possessive = (n: string) => (/s$/i.test(n.trim()) ? `${n.trim()}'` : `${n.trim()}'s`);

function withHead(shellHtml: string, tags: string[], body: string) {
  return shellHtml
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, "")
    .replace(/<meta\s+property="og:[a-z:_]+"[\s\S]*?\/>/g, "")
    .replace(/<meta\s+name="twitter:[a-z:_]+"[\s\S]*?\/>/g, "")
    .replace("</head>", `    ${tags.join("\n    ")}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
}

function imageTags(alt: string) {
  return [
    `<meta property="og:image" content="${esc(`${SITE_URL}${PAMASKO_IMAGE}`)}" />`,
    `<meta property="og:image:type" content="image/jpeg" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(alt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:image" content="${esc(`${SITE_URL}${PAMASKO_IMAGE}`)}" />`,
  ];
}

export async function pamaskoPage(db: SupabaseClient, req: VercelRequest, res: VercelResponse, shellHtml: string) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  const code = String(req.query.code ?? "").toLowerCase();

  if (req.query.path === "pamasko-tree") {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    type Row = { name: string; count: number; open: boolean } | null;
    const { data } = /^[a-z0-9]{4,12}$/.test(code) ? await db.rpc("pamasko_tree", { p_code: code }) : { data: null };
    const t = data as Row;
    if (!t) {
      res.setHeader("Cache-Control", "public, s-maxage=60");
      return res.status(404).send(shellHtml);
    }
    const url = `${SITE_URL}${PAMASKO_PATH}/${code}`;
    const title = t.open ? `${possessive(t.name)} Pamasko tree` : `Leave ${t.name} a gift under the tree 🎁`;
    const n = t.count === 1 ? "1 gift is" : `${t.count} gifts are`;
    const description = t.open
      ? `${t.name} opened their gifts on Christmas Day. Make your own Pamasko tree next Christmas.`
      : t.count
        ? `${n} already under ${possessive(t.name)} tree. Add yours: they all open at midnight on Christmas.`
        : `Be the first to leave a gift under ${possessive(t.name)} tree. It opens at midnight on Christmas.`;
    const tags = [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(description)}" />`,
      `<meta property="og:title" content="${esc(title)}" />`,
      `<meta property="og:description" content="${esc(description)}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:site_name" content="Pamasko by The RSVP Studio" />`,
      `<meta property="og:url" content="${esc(url)}" />`,
      `<meta property="og:locale" content="en_PH" />`,
      ...imageTags(`${possessive(t.name)} Christmas tree with gifts under it`),
    ];
    // a minute: the count in the preview keeps up with the gifts
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=600");
    return res.status(200).send(withHead(shellHtml, tags, `<main><h1>${esc(possessive(t.name))} tree</h1><p>${esc(description)}</p></main>`));
  }

  const url = `${SITE_URL}${PAMASKO_PATH}`;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: `${PAMASKO_NAME} by The RSVP Studio`,
        url,
        image: `${SITE_URL}${PAMASKO_IMAGE}`,
        description: PAMASKO_DESCRIPTION,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Any (web browser)",
        inLanguage: "en-PH",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "PHP" },
        publisher: { "@type": "Organization", name: "The RSVP Studio", url: SITE_URL },
      },
      { "@type": "FAQPage", mainEntity: PAMASKO_FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    ],
  };
  const tags = [
    `<title>${esc(PAMASKO_TITLE)}</title>`,
    `<meta name="description" content="${esc(PAMASKO_DESCRIPTION)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:title" content="${esc(PAMASKO_TITLE)}" />`,
    `<meta property="og:description" content="${esc(PAMASKO_DESCRIPTION)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="The RSVP Studio" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:locale" content="en_PH" />`,
    ...imageTags("A Christmas tree with a glowing parol and gifts under it"),
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`,
  ];
  const body = [
    `<main>`,
    `<h1>${esc(PAMASKO_NAME)}</h1>`,
    `<p>${esc(PAMASKO_LEDE)}</p>`,
    `<h2>How it works</h2><ol>${PAMASKO_STEPS.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("")}</ol>`,
    `<h2>Questions</h2>${PAMASKO_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}`,
    `<p><a href="/build">Make your event website</a> · <a href="/tools/bunot">Bunot monito monita draw</a></p>`,
    `</main>`,
  ].join("");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
  return res.status(200).send(withHead(shellHtml, tags, body));
}
