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
        "Your own web address, like yournames.com, included for the first year",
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

/** The order we work in: the save the date first (it goes out early, without the monogram),
 *  then the monogram, then the website. */
const ORDER: ItemGroup[] = ["std", "monogram", "website"];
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

/** Their price: the agreed price less the discount, split into the downpayment and the balance. */
export type Pricing = { agreed: number; discountPct: number; depositPct: number };
export function priceOf(p: Pricing) {
  const price = Math.round((p.agreed * (100 - p.discountPct)) / 100);
  const deposit = Math.round((price * p.depositPct) / 100);
  return { agreed: p.agreed, discountPct: p.discountPct, discount: p.agreed - price, price, depositPct: p.depositPct, deposit, balance: price - deposit };
}

/** The terms, from what we already tell every client on /faqs, and how we run a bespoke
 *  package (Francis, Dec 21 2026). Filled in for this package. */
export function buildTerms(opts: { items: PackageItem[]; packageName: string; pricing: Pricing; showExtras: boolean }): Term[] {
  const has = (g: ItemGroup) => opts.items.find((i) => i.group === g);
  const mono = has("monogram");
  const site = has("website");
  const p = priceOf(opts.pricing);
  const terms: Term[] = [];

  terms.push({
    title: "Your package",
    body:
      `Your ${opts.packageName || "package"} includes ${listOf(sortItems(opts.items).map((i) => i.phrase ?? i.name))}, as described above.` +
      (opts.showExtras ? " Printed stationery is not included. If you’d like it, we’ll send you a separate quotation." : ""),
  });

  terms.push({
    title: "Price and payment",
    body:
      (p.discountPct ? `The agreed price is ${peso(p.agreed)}, less ${p.discountPct}%: ${peso(p.price)}.` : `The agreed price is ${peso(p.price)}.`) +
      (p.depositPct
        ? ` A ${p.depositPct}% downpayment of ${peso(p.deposit)} starts the work and is non-refundable.` +
          (p.balance > 0 ? ` The balance of ${peso(p.balance)} is settled before your website goes live.` : "")
        : site
          ? " It is settled before your website goes live."
          : ""),
  });

  const order = sortItems(opts.items).map((i) => i.group === "std" ? "your save the date" : i.group === "monogram" ? "your monogram" : "your website");
  terms.push({
    title: "Order and approvals",
    body: `We work in this order: ${listOf(order)}. You approve each piece before we move to the next.`,
  });

  terms.push({
    title: "Your details and dates",
    body:
      "Each piece’s turnaround starts once we have your details for it, through the forms on your page. You choose your dates, and we’ll suggest the usual timings." +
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
        (site.id === "website-custom"
          ? "Your own web address is included: a .com or .net, subject to availability (other endings just pay the difference)."
          : "") +
        " Your website and web address stay online for one year after your site goes live, and can be extended for another year for an additional fee." +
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
      body: "Printing is quoted separately. Once printing files are approved and sent to print, further changes may require reprinting costs.",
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

// ——— After signing: the usual timings, and the details forms ———

const monthsBefore = (d: Date, m: number) => {
  const x = new Date(d);
  x.setMonth(x.getMonth() - m);
  return x;
};
const weeksBefore = (d: Date, w: number) => new Date(d.getTime() - w * 7 * 86_400_000);

/** The usual timings for a wedding, counted back from the day. They choose their own. */
export function usualDates(wedding: Date) {
  return [
    { key: "std", label: "Save the date goes out", when: monthsBefore(wedding, 8), note: "6 to 8 months before" },
    { key: "site", label: "Website goes live", when: monthsBefore(wedding, 4), note: "With your save the date, or at least 3 months before" },
    { key: "print", label: "Printed invitations go out", when: weeksBefore(wedding, 8), note: "6 to 8 weeks before" },
    { key: "rsvp", label: "RSVP deadline", when: weeksBefore(wedding, 4), note: "3 to 4 weeks before" },
    { key: "count", label: "Final headcount to your coordinator", when: weeksBefore(wedding, 3), note: "2 to 3 weeks before" },
  ];
}

export type FieldType = "text" | "textarea" | "date" | "select" | "photos";
export type FormField = {
  key: string;
  label: string;
  type: FieldType;
  hint?: string;
  placeholder?: string;
  optional?: boolean;
  options?: string[];
  /** Photos: how many they can upload. Every photos field also takes a Google Drive link
   *  (saved as `<key>_link`), and either one is enough. */
  max?: number;
  /** Only for these items (e.g. the Crest's flowers). */
  only?: string[];
  /** A suggested date, from usualDates(). */
  usual?: string;
};

export type StageId = "std" | "monogram" | "website" | "print" | "seal";
export type Stage = { id: StageId; title: string; blurb: string; fields: FormField[]; after?: string };
export type StageStatus = "locked" | "open" | "submitted" | "designing" | "review" | "approved";

export const STAGES: Stage[] = [
  {
    id: "std",
    title: "Your save the date",
    blurb: "The first thing your guests see.",
    fields: [
      { key: "names", label: "Your names, as they should appear", type: "text", placeholder: "Bianca & Rafael" },
      { key: "date", label: "Your wedding date", type: "date" },
      { key: "place", label: "City or venue", type: "text", hint: "Or “Venue to follow”." },
      { key: "send_by", label: "When you’d like to send it", type: "date", usual: "std" },
      { key: "wording", label: "A line you’d like on it", type: "textarea", optional: true },
      { key: "photos", label: "A photo or two, if you’d like them in it", type: "photos", max: 3, optional: true },
      { key: "notes", label: "Colours, style, anything you love", type: "textarea", optional: true },
    ],
  },
  {
    id: "monogram",
    title: "Your monogram",
    blurb: "What you have in mind for your initials.",
    fields: [
      { key: "initials", label: "Your initials, in the order you’d like them", type: "text", placeholder: "B & R" },
      { key: "in_mind", label: "What you have in mind", type: "textarea", hint: "A feeling, a style, letters you love." },
      { key: "flowers", label: "Your favourite flowers", type: "text", only: ["monogram-crest"] },
      { key: "places", label: "Places that matter to you", type: "textarea", only: ["monogram-crest"], hint: "Where you met, your hometowns, your venue." },
      { key: "ribbon", label: "The date for the ribbon", type: "text", only: ["monogram-crest"], placeholder: "May 21, 2027" },
      { key: "refs", label: "Pictures of styles you love", type: "photos", max: 5, optional: true },
    ],
  },
  {
    id: "website",
    title: "Your website",
    blurb: "Everything your guests need, and your RSVPs.",
    fields: [
      { key: "domain", label: "Your web address", type: "textarea", hint: "Included in your package. Give us two or three options, one per line, in case one is taken.", placeholder: "biancaandrafael.com" },
      { key: "ceremony", label: "Ceremony: venue, address and time", type: "textarea" },
      { key: "reception", label: "Reception: venue, address and time", type: "textarea" },
      { key: "dress", label: "Dress code and motif", type: "textarea" },
      { key: "entourage", label: "Your entourage and principal sponsors", type: "textarea", hint: "One per line, with their role." },
      { key: "photos", label: "Your engagement photos", type: "photos", max: 30 },
      { key: "story", label: "Your story", type: "textarea", optional: true },
      { key: "rsvp_questions", label: "What to ask guests when they RSVP", type: "textarea", optional: true, hint: "Meals, dietary needs, song requests, plus-ones." },
      { key: "rsvp_by", label: "Your RSVP deadline", type: "date", usual: "rsvp" },
      { key: "live_by", label: "When you’d like it live", type: "date", usual: "site" },
      { key: "gifts", label: "Gifts", type: "textarea", optional: true, hint: "A registry link, or a note for your GCash or bank QR." },
      { key: "gift_qr", label: "Your GCash or bank QR", type: "photos", max: 2, optional: true },
      { key: "guests", label: "Your guest list", type: "textarea", optional: true, hint: "You can send this later. Names, with an email or mobile number." },
    ],
  },
  {
    id: "print",
    title: "Printed invitations",
    blurb: "Optional. We can print them and send them to your entourage for you.",
    after: "We’ll send you a separate quotation for printing.",
    fields: [
      { key: "want", label: "Would you like printed invitations?", type: "select", options: ["Yes, please", "Not sure yet", "No, digital only"] },
      { key: "pieces", label: "What you’d like printed", type: "textarea", optional: true, hint: "Invitations, entourage cards, menus, place cards." },
      { key: "quantity", label: "About how many", type: "text", optional: true },
      { key: "send_to", label: "Send them to your entourage", type: "textarea", optional: true, hint: "One per line: name, mobile and delivery address. We’ll send them for you." },
      { key: "out_by", label: "When they should arrive", type: "date", optional: true, usual: "print" },
    ],
  },
  {
    id: "seal",
    title: "Your seal",
    blurb: "Our gift: a seal stamp of your monogram.",
    fields: [
      { key: "colour", label: "Colours you’d love to seal with", type: "text", optional: true, placeholder: "Sage green, ivory, burgundy" },
      { key: "recipient", label: "Who receives it", type: "text" },
      { key: "mobile", label: "Their mobile number", type: "text" },
      { key: "address", label: "Delivery address", type: "textarea" },
    ],
  },
];

/** A stage's fields for this package (the Crest asks more than a Duo). */
export const fieldsFor = (stage: Stage, items: PackageItem[]) => stage.fields.filter((f) => !f.only || items.some((i) => f.only!.includes(i.id)));

/** The stages this package has, in order. */
export function stagesFor(items: PackageItem[], opts: { print: boolean; gift: boolean }) {
  const has = (g: ItemGroup) => items.some((i) => i.group === g);
  return STAGES.filter((s) =>
    s.id === "std" ? has("std") : s.id === "monogram" ? has("monogram") : s.id === "website" ? has("website") : s.id === "print" ? opts.print : opts.gift,
  );
}

export const STATUS_LABEL: Record<StageStatus, string> = {
  locked: "Not yet",
  open: "Your details, please",
  submitted: "We have your details",
  designing: "We’re designing it",
  review: "Ready for your approval",
  approved: "Approved",
};

export type Progress = {
  gc_at?: string | null;
  deposit_at?: string | null;
  balance_at?: string | null;
  stages?: Partial<Record<StageId, { status: StageStatus; at?: string }>>;
};

function listOf(xs: string[]) {
  if (xs.length <= 1) return xs[0] ?? "";
  return `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Ana & Marco" */
export const couple = (a: string, b?: string | null) => (b?.trim() ? `${a.trim()} & ${b.trim()}` : a.trim());
/** "A", "M" — for the initials on their page. */
export const initialOf = (s?: string | null) => (s?.trim()?.[0] ?? "").toUpperCase();
