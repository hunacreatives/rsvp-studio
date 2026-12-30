import { quizOpen } from "@/lib/quiz2027";

export type NavLink = { label: string; to: string; /** A small tag beside the label, e.g. "New". */ badge?: string; /** Extra space above: starts a new group within the column. */ gapBefore?: boolean };

/** A featured collection in a menu's left column: real thumbnails, a title and where it goes. */
export type NavFeature = { eyebrow: string; title: string; to: string; images: { src: string; alt: string }[] };

export type MegaGroup = { title: string; /** A small tag beside the heading, e.g. "Free" for the whole group. */ badge?: string; links: NavLink[]; /** Desktop: sits under the previous group, in its column, instead of starting a new one. */ below?: boolean };

export type NavItem = {
  label: string;
  to: string;
  /** Extra path prefixes that should also count as "current" for this
   *  item, beyond `to` itself — for nav items whose `to` is a pure
   *  redirector (like /build) that never stays on-screen, so it can
   *  never sustain an active state on its own. */
  activePrefixes?: string[];
  /** A small tag beside the label, e.g. "Free". */
  badge?: string;
  mega?: {
    exploreEyebrow: string;
    exploreCta: NavLink;
    groups: MegaGroup[];
    feature?: NavFeature;
  };
};

// The Watercolor Collection (Dec 8 2026): Francis — "so deep inside the nav bar people don't see it".
// It is featured, with its three invitations, in Services.
const WATERCOLOR_FEATURE: NavFeature = {
  eyebrow: "New · For weddings",
  title: "The Watercolor Collection",
  to: "/collections#watercolor",
  images: [
    { src: "/collections/watercolor/opening-night.webp", alt: "Opening Night" },
    { src: "/collections/watercolor/special-delivery.webp", alt: "Special Delivery" },
    { src: "/collections/watercolor/by-the-sea.webp", alt: "By the Sea" },
  ],
};

// Our work features a real client's site instead: Carlo & Trixia's wedding website, its opening
// (the two of them on the lake, their names over it), leading to its case study.
const CARLO_TRIXIA_FEATURE: NavFeature = {
  eyebrow: "Featured · Wedding website",
  title: "Carlo & Trixia",
  to: "/portfolio/carlo-and-trixia",
  images: [{ src: "/portfolio/carlo-and-trixia-menu.webp", alt: "Carlo & Trixia's wedding website: the two of them on a boat on the lake, their names over it" }],
};

// Pamasko trees close at midnight on Christmas (the visitor's own): its links go then.
const PAMASKO_OPEN = Date.now() < new Date(2026, 11, 25).getTime();

// Five items (Oct 25 2026): the logo already goes home and "Get a quote" covers Inquire.
// Collections sit inside Services; Contact, FAQ and the Journal share one Help menu. The
// coordinators' page is a quiet "Coordinators" link beside Log in (Navbar), and "For creators"
// is in the footer: audience links stay out of the main menu.
export const NAV_ITEMS: NavItem[] = [
  {
    label: "Build Your Website",
    to: "/build",
    mega: {
      exploreEyebrow: "Make it yourself",
      exploreCta: { label: "Start your free website", to: "/build" },
      groups: [
        {
          title: "Build your own",
          links: [
            { label: "Start building", to: "/build" },
            { label: "Free vs Premium", to: "/faqs#faq-what-does-premium-include" },
            { label: "Your own web address", to: "/faqs#faq-can-i-have-my-own-web-address" },
            { label: "RSVPs & guest list", to: "/services/rsvp" },
          ],
        },
        {
          title: "Rather we make it?",
          links: [
            { label: "Have us design it", to: "/enquire?service=website&design=custom#start" },
            { label: "See websites we’ve made", to: "/portfolio#milestone" },
          ],
        },
        {
          // Same heading, name and tag as in Services; only Mesa, the tool that goes with a website.
          title: "On the House",
          badge: "Free",
          links: [{ label: "Mesa: Seating Chart", to: "/tools/seating-chart-maker" }],
        },
      ],
    },
  },
  // Christmas: Pamasko until midnight on Christmas (the visitor's own; trees close then), and Bunot
  // takes Mesa's place in the menu (Mesa stays under Build Your Website).
  ...(PAMASKO_OPEN ? [{ label: "Pamasko", to: "/pamasko", badge: "New" }] : []),
  // From Dec 28 the 2027 quiz has Bunot's place (Bunot stays under On the House, in the footer and the search).
  quizOpen() ? { label: "New Year Quiz", to: "/2027", badge: "Free" } : { label: "Bunot", to: "/tools/bunot", badge: "Free" },
  {
    label: "Services",
    to: "/services",
    activePrefixes: ["/services", "/collections"],
    mega: {
      exploreEyebrow: "Explore Services",
      exploreCta: { label: "Explore All Services", to: "/services" },
      groups: [
        {
          title: "Services",
          links: [
            // Websites first: the two ways to get one, then the RSVP tools every website comes with.
            { label: "Milestone Events Website", to: "/services/milestone" },
            { label: "Build Your Own Website", to: "/build", badge: "Free" },
            { label: "RSVP Management", to: "/services/rsvp" },
            // Then design work, in the order a couple needs it.
            { label: "Digital Save the Date", to: "/services/save-the-date", gapBefore: true },
            { label: "Monogram Design", to: "/services/monogram" },
            { label: "Stationery Design", to: "/services/stationery" },
            { label: "All services", to: "/services", gapBefore: true },
          ],
        },
        {
          title: "Occasions",
          links: [
            // in life order
            { label: "Engagement", to: "/collections#engagement" },
            { label: "Wedding", to: "/collections#wedding" },
            { label: "Baby Shower", to: "/collections#baby-shower" },
            { label: "Birthday", to: "/collections#birthday" },
            { label: "All occasions", to: "/collections", gapBefore: true },
          ],
        },
        {
          title: "Collections",
          links: [
            { label: "Watercolor Collection", to: "/collections#watercolor", badge: "New" },
            { label: "All collections", to: "/collections", gapBefore: true },
          ],
        },
        {
          // The studio's free tools, seasonal ones included: they come and go, the heading stays.
          title: "On the House",
          badge: "Free",
          links: [
            { label: "Mesa: Seating Chart", to: "/tools/seating-chart-maker" },
            ...(quizOpen() ? [{ label: "New Year Quiz", to: "/2027", badge: "New" }] : []),
            { label: "Bunot", to: "/tools/bunot" },
            ...(PAMASKO_OPEN ? [{ label: "Pamasko", to: "/pamasko", badge: "New" }] : []),
          ],
        },
      ],
      feature: WATERCOLOR_FEATURE,
    },
  },
  {
    label: "Our work",
    to: "/portfolio",
    mega: {
      exploreEyebrow: "Explore Our Work",
      exploreCta: { label: "View all our work", to: "/portfolio" },
      groups: [
        {
          title: "Our work",
          links: [
            { label: "Milestone Events Website", to: "/portfolio#milestone" },
            { label: "Monogram", to: "/portfolio#monogram" },
            { label: "Digital Save the Date", to: "/portfolio#save-the-date" },
            { label: "Stationery", to: "/portfolio#stationery" },
            { label: "View all our work", to: "/portfolio", gapBefore: true },
          ],
        },
      ],
      // client work: one of the sites we've made (the Watercolor designs are featured in Services)
      feature: CARLO_TRIXIA_FEATURE,
    },
  },
  {
    label: "Help",
    to: "/contact",
    activePrefixes: ["/contact", "/faqs", "/blog", "/enquire"],
    mega: {
      exploreEyebrow: "Help",
      exploreCta: { label: "Contact us", to: "/contact" },
      groups: [
        {
          title: "FAQs",
          links: [
            { label: "Booking & Process", to: "/faqs#booking" },
            { label: "Build Your Own Website", to: "/faqs#build" },
            { label: "RSVP & Guest Management", to: "/faqs#rsvp" },
            { label: "Stationery Design", to: "/faqs#stationery-design" },
            { label: "Print Stationery", to: "/faqs#stationery" },
            { label: "All FAQs", to: "/faqs", gapBefore: true },
          ],
        },
        {
          title: "The Journal",
          links: [
            { label: "Weddings", to: "/blog?topic=Wedding" },
            { label: "Planning", to: "/blog?topic=Planning" },
            { label: "Debuts", to: "/blog?topic=Debut" },
            { label: "All articles", to: "/blog", gapBefore: true },
          ],
        },
      ],
    },
  },
];
