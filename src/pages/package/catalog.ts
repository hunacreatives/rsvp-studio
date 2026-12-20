// The bespoke package: what we offer, what each piece includes, and the terms.
//
// One source for Studio → Agreements (building a client's package) and the
// client's page (/package/<token>). Everything here is our published offer —
// the same prices, inclusions and turnaround as /pricing, the services pages and
// /faqs. Change a price there, change it here.
//
// When an agreement is saved, the chosen items and the terms are COPIED onto it
// (supabase/package-agreements.sql), so what a client saw and signed never moves.

export type ItemGroup = "monogram" | "std" | "website";

export type PackageItem = {
  id: string;
  group: ItemGroup;
  /** "Crest monogram" */
  name: string;
  /** Short heading on the client page: "Your Crest" */
  title: string;
  /** In a sentence: "a Crest monogram" */
  phrase: string;
  price: number;
  /** "From ₱8,000" on our price list. */
  from?: boolean;
  /** "7–10 business days" */
  ready: string;
  /** Longest turnaround, in business days, for the schedule. */
  days: number;
  summary: string;
  includes: string[];
};

export type ExtraItem = { id: string; name: string; price: number; pieces: string; includes: string[]; img: string };

export const CATALOG: Record<ItemGroup, PackageItem[]> = {
  monogram: [
    {
      id: "monogram-signature",
      group: "monogram",
      name: "Signature monogram",
      title: "Your monogram",
      phrase: "a Signature monogram",
      price: 2500,
      ready: "2–3 business days",
      days: 3,
      summary: "A refined monogram built from a single initial.",
      includes: ["2 rounds of changes", "Colour and print-ready files"],
    },
    {
      id: "monogram-duo",
      group: "monogram",
      name: "Duo monogram",
      title: "Your monogram",
      phrase: "a Duo monogram",
      price: 3500,
      ready: "3–5 business days",
      days: 5,
      summary: "Your initials thoughtfully combined into one balanced mark.",
      includes: ["2 rounds of changes", "Colour and print-ready files"],
    },
    {
      id: "monogram-crest",
      group: "monogram",
      name: "Crest monogram",
      title: "Your Crest",
      phrase: "a Crest monogram",
      price: 8500,
      ready: "7–10 business days",
      days: 10,
      summary: "An illustrated crest built from your flowers, the places that matter to you, and your date in the ribbon.",
      includes: [
        "A sketch to approve before we paint",
        "3 rounds of changes",
        "Colour, one-colour and vector files, for foil, wax seals and embroidery",
      ],
    },
  ],
  std: [
    {
      id: "std-still",
      group: "std",
      name: "Digital save the date",
      title: "Your save the date",
      phrase: "a digital save the date",
      price: 1500,
      ready: "3–5 business days",
      days: 5,
      summary: "A still save the date, made for sharing.",
      includes: ["A JPEG and a PDF", "Your own link to share in every group chat"],
    },
    {
      id: "std-animated",
      group: "std",
      name: "Animated save the date",
      title: "Your save the date",
      phrase: "an animated save the date",
      price: 2500,
      ready: "3–5 business days",
      days: 5,
      summary: "A short animated save the date, playing on your own link.",
      includes: ["A short video, playing on your link", "Your own link to share in every group chat"],
    },
  ],
  website: [
    {
      id: "website-semi",
      group: "website",
      name: "Semi-Custom event website",
      title: "Your website",
      phrase: "a Semi-Custom event website",
      price: 3000,
      ready: "5–7 business days",
      days: 7,
      summary: "One of our designs, set up by us with your details and photos.",
      includes: ["2 rounds of changes", "Your RSVP form and guest list", "One month of after-launch support"],
    },
    {
      id: "website-custom",
      group: "website",
      name: "Custom RSVP website",
      title: "Your website",
      phrase: "a Custom RSVP website",
      price: 8000,
      from: true,
      ready: "3–4 weeks",
      days: 20,
      summary: "Designed from scratch around your celebration, with your monogram on it.",
      includes: [
        "3 rounds of changes",
        "A free .com or .net for the first year",
        "Your RSVP form, with the questions you need: meals, dietary needs, song requests and more",
        "A guest list and invite list, with a personal link for every guest",
        "We follow up with guests who haven’t replied, and send you the headcount",
        "A confirmation email to every guest, in your names, and a reminder two days before",
        "Guests can find their table and share their photos",
        "One month of after-launch support",
      ],
    },
  ],
};

export const EXTRAS: ExtraItem[] = [
  {
    id: "suite-essential",
    name: "Essential suite",
    price: 8500,
    pieces: "Three pieces",
    includes: ["Main invitation", "Entourage card", "Details card", "3 custom illustrations"],
    img: "/services/stationery/suite-essential.jpg",
  },
  {
    id: "suite-signature",
    name: "Signature suite",
    price: 10000,
    pieces: "Five pieces",
    includes: ["Main invitation", "Entourage card", "Details card", "Directions / map", "RSVP card", "5 custom illustrations"],
    img: "/services/stationery/suite-signature.jpg",
  },
  {
    id: "suite-heirloom",
    name: "Heirloom suite",
    price: 22000,
    pieces: "Everything, before and after the day",
    includes: ["Invitation suite", "Day-of stationery: menus, place cards, table numbers, signage", "Thank you cards", "14 custom illustrations"],
    img: "/services/stationery/suite-heirloom.jpg",
  },
];

/** A gift from us, outside the package and its prices (Studio → Agreements, "Gift from us").
 *  The default: a real seal stamp of their monogram. */
export const DEFAULT_GIFT = "A seal stamp of your monogram, yours to keep, for your thank-you letters and anything else you send.";

/** Our most complete package: the top of each. */
export const BEST = ["monogram-crest", "std-animated", "website-custom"];

const ALL = [...CATALOG.monogram, ...CATALOG.std, ...CATALOG.website];
export const itemById = (id: string) => ALL.find((i) => i.id === id) ?? null;

export const peso = (n: number) => `₱${Math.round(n).toLocaleString("en-PH")}`;

/** The order we work in: the monogram comes first, because everything else carries it. */
const ORDER: ItemGroup[] = ["monogram", "std", "website"];
export const sortItems = (items: PackageItem[]) => [...items].sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group));

/** Add business days (Mon–Fri) to a date. */
export function addBusinessDays(from: Date, n: number) {
  const d = new Date(from);
  let left = n;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) left--;
  }
  return d;
}

export type Step = { item: PackageItem; start: Date; ready: Date };

/** When each piece is ready, one after the other, from the day we have their details and photos. */
export function schedule(items: PackageItem[], start: Date): Step[] {
  let at = start;
  return sortItems(items).map((item) => {
    const ready = addBusinessDays(at, item.days);
    const step = { item, start: at, ready };
    at = ready;
    return step;
  });
}

export type Term = { title: string; body: string };

/** The terms, from what we already tell every client on /faqs. Filled in for this package. */
export function buildTerms(opts: { items: PackageItem[]; paidInFull: boolean; showExtras: boolean }): Term[] {
  const has = (g: ItemGroup) => opts.items.find((i) => i.group === g);
  const mono = has("monogram");
  const site = has("website");
  const terms: Term[] = [];

  terms.push({
    title: "Your package",
    body:
      `Your package includes ${listOf(sortItems(opts.items).map((i) => i.phrase ?? i.name))}, as described above.` +
      (opts.paidInFull ? " It is paid in full." : "") +
      (opts.showExtras ? " Printed stationery is not included. If you’d like it, we’ll quote it separately, and printing is billed on top of the design." : ""),
  });

  terms.push({
    title: "Timing",
    body:
      "Each piece’s turnaround starts once we have your details and photos for it. We make your monogram first, so everything after it can carry it." +
      " If you need something sooner, rush delivery takes about half the time for a 30% rush fee, when we can fit it in.",
  });

  const rounds: string[] = [];
  if (mono) rounds.push(mono.id === "monogram-crest" ? "your Crest includes a sketch to approve and 3 rounds of changes" : `your monogram includes ${mono.includes[0]}`);
  if (site) rounds.push(`your website includes ${site.includes[0]}`);
  if (rounds.length)
    terms.push({
      title: "Changes",
      body: `${cap(listOf(rounds))}. Changes beyond those can be made for an additional fee.`,
    });

  if (site)
    terms.push({
      title: "Your website",
      body:
        "Your website and domain stay online for one year after your site goes live, and can be extended for another year for an additional fee." +
        (site.id === "website-custom" ? " A .com or .net is free for the first year, subject to availability; other endings just pay the difference." : "") +
        " After launch, we fix any technical issue and make light adjustments for one month.",
    });

  if (mono)
    terms.push({
      title: "Your monogram",
      body: "Once it’s final, you receive the files listed above to use on your website, invitations and anything else you make for your celebration.",
    });

  if (opts.showExtras)
    terms.push({
      title: "Printing",
      body: "If you add printed stationery, minor updates may still be possible before production begins. Once files are approved and sent to print, further changes may require reprinting costs.",
    });

  terms.push({
    title: "Our portfolio",
    body: "We may feature the designs we make for you in our portfolio and on social media. We’ll ask before using your photos.",
  });

  terms.push({
    title: "Signing",
    body: "By signing, you agree to this package and these terms. This electronic signature is valid under R.A. 8792, the Electronic Commerce Act of the Philippines.",
  });

  return terms;
}

function listOf(xs: string[]) {
  if (xs.length <= 1) return xs[0] ?? "";
  return `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Ana & Marco" */
export const couple = (a: string, b?: string | null) => (b?.trim() ? `${a.trim()} & ${b.trim()}` : a.trim());
/** "A", "M" — for the initials on their page. */
export const initialOf = (s?: string | null) => (s?.trim()?.[0] ?? "").toUpperCase();
