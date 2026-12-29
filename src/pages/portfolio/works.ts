import type { FeatureIconName } from "@/pages/home/components/FeatureIcon";
export type Category =
  | "Watercolor Collection"
  | "Milestone Events Website"
  | "Monogram"
  | "Digital Save the Date"
  | "Stationery";

export type Work = {
  slug: string;
  title: string;
  category: Category;
  meta: string;
  tags: string[];
  seed: number;
  /** When the project started, or when the piece was added (ISO date): the page shows the newest first. */
  added: string;
  /** Present only for real, delivered projects with a live site to embed. */
  liveUrl?: string;
  /** A live demo that opens as it is (the Watercolor Collection pages), instead of a case study. */
  demoUrl?: string;
  thumbnail?: string;
  /**
   * Monogram presentation instead of a 3:4 screenshot:
   * "cover" fills the tile with the artwork (it's already a finished card),
   * "contain" sits cut-out art on a soft tile,
   * "foil" / "press" draw the mark (`mark`, a stroke mask) large, in gold foil on
   * navy or letterpress ink on cream — the way it would actually be printed.
   */
  art?: "cover" | "contain" | "foil" | "press";
  mark?: string;
  /** "contain" only: a picture behind the art instead of the plain cream tile. */
  backdrop?: string;
  description?: string;
  /**
   * The live site plays music once it's opened: the case study asks visitors before it starts. The
   * question's music note takes the site's own colours: the note, then its three sparkles.
   */
  music?: {
    note: string;
    dots: [string, string, string];
    /** "Not now": the same site already past its cover, so its music never starts. Without one, the
     *  site opens at its cover, and tapping that starts the music as it does for guests. */
    quietUrl?: string;
  };
  /**
   * The case study's highlights: what was built, a Remix icon, a short title and one line. Only what
   * the description already says.
   */
  highlights?: { icon: FeatureIconName; title: string; text: string }[];
};

export const WORKS: Work[] = [
  // Client work only: the Collections designs (the Watercolor Collection, Little Prince, Circus) live on
  // /collections, where clients choose from them.
  {
    slug: "claudy-at-30",
    added: "2026-06-21",
    title: "Claudy at 30",
    category: "Milestone Events Website",
    meta: "Custom Milestone Website · Adult Birthday",
    tags: ["Custom", "Adult Birthday"],
    liveUrl: "https://claudyat30.com",
    // the opening screen as guests see it on a phone
    thumbnail: "/portfolio/claudy-at-30-cover.webp",
    description:
      "A pickleball-pink website for Claudy’s 30th. Every detail, the RSVP and a page guests can come back to, all in one place.",
    highlights: [
      {
        icon: "calendar",
        title: "Every detail",
        text: "The when, the where and what to wear, all on one page.",
      },
      {
        icon: "rsvp",
        title: "RSVP built in",
        text: "Guests reply right on the site.",
      },
      {
        icon: "link",
        title: "Theirs to revisit",
        text: "A landing page guests can come back to after the party.",
      },
    ],
    seed: 1,
  },
  {
    slug: "tercel-at-41",
    added: "2026-07-22",
    title: "Tercel at 41",
    category: "Milestone Events Website",
    meta: "Custom Milestone Website · Adult Birthday",
    tags: ["Custom", "Adult Birthday"],
    liveUrl: "https://tercelat41.com",
    thumbnail: "/portfolio/tercel-at-41-cover.webp", // cropped in on the 41
    description:
      "Tercel’s 41st, beautifully handled. Live RSVPs, the venue in a tap and a confirmation in every guest’s inbox.",
    highlights: [
      {
        icon: "rsvp",
        title: "Live RSVPs",
        text: "Replies come in the moment guests send them.",
      },
      {
        icon: "pin",
        title: "Calendar and map",
        text: "The party saved to a calendar and the venue found in a tap.",
      },
      {
        icon: "plane",
        title: "Confirmation emails",
        text: "Every guest gets an email confirming their reply.",
      },
    ],
    seed: 2,
  },
  {
    slug: "gel-at-30",
    added: "2026-05-05",
    title: "Gel at 30",
    category: "Milestone Events Website",
    meta: "Custom Milestone Website · Adult Birthday",
    tags: ["Custom", "Adult Birthday"],
    liveUrl: "https://gelat30.com",
    thumbnail: "/portfolio/gel-at-30-cover.webp?v=2", // its opening screen: the title and florals, no photos
    description:
      "Gel’s 30th starts here. A website guests open in one tap, straight from a message or an Instagram bio.",
    highlights: [
      {
        icon: "link",
        title: "One link to share",
        text: "Sent in a message or set in an Instagram bio.",
      },
      {
        icon: "phone",
        title: "Opens on any phone",
        text: "Straight from the chat it was sent in.",
      },
    ],
    seed: 3,
  },
  {
    slug: "frances-jash",
    added: "2026-08-30",
    title: "Frances Jash",
    category: "Milestone Events Website",
    meta: "Custom Milestone Website · 1st Birthday",
    tags: ["Custom", "1st Birthday"],
    liveUrl: "https://francesjash.vercel.app",
    music: { note: "#e58bb2", dots: ["#f2c45a", "#8fb3e8", "#c3a2e3"], quietUrl: "https://francesjash.vercel.app/?skipintro" }, // watercolor pink; crown gold, butterfly blue, lilac
    thumbnail: "/portfolio/frances-jash-cover.webp?v=3", // its opening screen on a phone: the whole banner, castle and princesses (enlarged 1.5×)
    description:
      "Princesses, a castle and butterflies, painted in watercolor for Frances Jash’s 1st birthday, with everything guests need.",
    highlights: [
      {
        icon: "palette",
        title: "A watercolor world",
        text: "Princesses, a castle and butterflies, painted for her first birthday.",
      },
      {
        icon: "calendar",
        title: "Every detail in one place",
        text: "Guests find the whole celebration on one site.",
      },
    ],
    seed: 4,
  },
  {
    slug: "carlo-and-trixia",
    added: "2026-06-26",
    title: "Carlo & Trixia",
    category: "Milestone Events Website",
    meta: "Custom Milestone Website · Wedding",
    tags: ["Custom", "Wedding"],
    liveUrl: "https://carloandtrixia.com",
    music: { note: "#9c8668", dots: ["#d2b98c", "#bba78a", "#c9b08a"] }, // sepia; champagne and pearl, as its wax seal
    thumbnail: "/portfolio/carlo-and-trixia.webp",
    description:
      "Carlo and Trixia’s wedding, made entirely their own. The day, the entourage and the RSVP, together on one site.",
    highlights: [
      {
        icon: "calendar",
        title: "The day, in full",
        text: "Every event detail in one place for their guests.",
      },
      {
        icon: "guests",
        title: "The entourage",
        text: "Their wedding party, introduced.",
      },
      {
        icon: "rsvp",
        title: "RSVP built in",
        text: "Guests reply right on the site.",
      },
    ],
    seed: 5,
  },
  {
    slug: "jci-zugbuana-36th-induction",
    added: "2026-12-26T21:00",
    title: "JCI Zugbuana’s 36th Induction",
    category: "Milestone Events Website",
    meta: "Custom Milestone Website · Corporate Event",
    tags: ["Custom", "Corporate Event"],
    // a copy of the real invite whose RSVP only pretends (CollectionDemoPage): the live one,
    // /invite/jci36, is taking the client's replies
    liveUrl: "/collections/jci36",
    music: { note: "#c8106c", dots: ["#e58bb2", "#5f9a57", "#f0a04b"], quietUrl: "/collections/jci36#open" }, // its magenta; petal pink, palm green, heliconia orange
    thumbnail: "/portfolio/jci-zugbuana-36th-cover.webp", // its opening screen on a phone: the envelope and its seal
    description:
      "An evening of leadership and legacy for JCI Zugbuana. A sealed envelope opens to tropical florals and every detail.",
    highlights: [
      {
        icon: "email",
        title: "A seal to open",
        text: "Guests tap the wax seal and the envelope opens.",
      },
      {
        icon: "palette",
        title: "The dress code",
        text: "Tropical hues for the ladies, neutral suits for the gentlemen.",
      },
      {
        icon: "rsvp",
        title: "RSVP for chapters",
        text: "Chapter, position, travel dates and hotel, in one reply.",
      },
    ],
    seed: 17,
  },
  {
    slug: "francis-last-save-before-thirty",
    added: "2026-12-27",
    title: "Francis’ Last Save Before Thirty",
    category: "Milestone Events Website",
    meta: "Custom Milestone Website · Adult Birthday",
    tags: ["Custom", "Adult Birthday"],
    // a copy whose RSVP only pretends, and stays open though the party is over (CollectionDemoPage)
    liveUrl: "/collections/lastsave",
    thumbnail: "/portfolio/francis-last-save-cover.webp", // its first screen on a phone, past the start screen
    description:
      "Francis’ 29th, played like a game. Press start, load the save file and let the wheel pick your team.",
    highlights: [
      {
        icon: "gamepad",
        title: "Press start",
        text: "It opens like a console, and file 29 loads into the night.",
      },
      {
        icon: "guests",
        title: "A wheel picks your team",
        text: "Guests RSVP, then spin for Red or Blue.",
      },
      {
        icon: "trophy",
        title: "Prizes to play for",
        text: "What the winning team and the MVP take home.",
      },
    ],
    seed: 18,
  },
  {
    slug: "j-and-l-crest",
    added: "2026-09-14",
    title: "J & L Crest",
    category: "Monogram",
    meta: "Monogram // Crest",
    tags: ["Crest"],
    thumbnail: "/services/monogram/crest-jl.webp",
    art: "contain",
    seed: 9,
  },
  {
    slug: "c-and-m",
    added: "2026-09-14",
    title: "C & M",
    category: "Monogram",
    meta: "Monogram // Duo",
    tags: ["Duo"],
    thumbnail: "/services/monogram/mono-am-cover.webp",
    art: "cover",
    seed: 10,
  },
  {
    slug: "d-and-d-crest",
    added: "2026-12-26T20:26",
    title: "D & D Crest",
    category: "Monogram",
    meta: "Monogram // Crest",
    tags: ["Crest"],
    thumbnail: "/services/monogram/crest-dd-rose-cover.webp",
    art: "cover",
    seed: 11,
  },
  {
    slug: "m-and-n-crest",
    added: "2026-12-26T17:41",
    title: "M & N Crest",
    category: "Monogram",
    meta: "Monogram // Crest",
    tags: ["Crest"],
    thumbnail: "/services/monogram/crest-mn-citrus.webp",
    art: "contain",
    backdrop: "/services/monogram/crest-mn-citrus-bg.webp",
    seed: 12,
  },
  {
    slug: "monogram-u",
    added: "2026-12-26T20:20",
    title: "Monogram U",
    category: "Monogram",
    meta: "Monogram // Signature",
    tags: ["Signature"],
    thumbnail: "/services/monogram/mono-u-cover.webp",
    art: "cover",
    seed: 14,
  },
  {
    slug: "p-and-k-crest",
    added: "2026-12-26T18:22",
    title: "P & K Crest",
    category: "Monogram",
    meta: "Monogram // Crest",
    tags: ["Crest"],
    thumbnail: "/services/monogram/crest-pk-cover.webp",
    art: "cover",
    seed: 15,
  },
  {
    slug: "b-and-c-crest",
    added: "2026-09-14",
    title: "B & C Crest",
    category: "Monogram",
    meta: "Monogram // Crest",
    tags: ["Crest"],
    thumbnail: "/services/monogram/crest-b.webp",
    art: "contain",
    seed: 16,
  },
];
