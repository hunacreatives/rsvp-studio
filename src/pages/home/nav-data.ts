import { quizOpen } from "@/lib/quiz2027";

export type NavLink = { label: string; to: string; /** A small tag beside the label, e.g. "New". */ badge?: string };

/** A featured collection in a menu's left column: real thumbnails, a title and where it goes. */
export type NavFeature = { eyebrow: string; title: string; to: string; images: { src: string; alt: string }[] };

export type MegaGroup = { title: string; links: NavLink[] };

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
// It is featured, with its three invitations, in both Services and Our work.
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
            { label: "Free vs Premium", to: "/faqs#build" },
            { label: "Your own web address", to: "/faqs#build" },
            { label: "RSVPs & guest list", to: "/services/rsvp" },
            { label: "Mesa: free seating charts", to: "/tools/seating-chart-maker" },
          ],
        },
        {
          title: "Rather we make it?",
          links: [
            { label: "Have us design it", to: "/enquire?service=website&design=custom#start" },
            { label: "See websites we’ve made", to: "/portfolio#milestone" },
          ],
        },
      ],
    },
  },
  // Christmas: Pamasko until midnight on Christmas (the visitor's own; trees close then), and Bunot
  // takes Mesa's place in the menu (Mesa stays under Build Your Website).
  ...(Date.now() < new Date(2026, 11, 25).getTime() ? [{ label: "Pamasko", to: "/pamasko", badge: "New" }] : []),
  // From Dec 28 the 2027 quiz has Bunot's place (Bunot stays in the footer and the search).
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
            { label: "Milestone Events Website", to: "/services/milestone" },
            { label: "Monogram Design", to: "/services/monogram" },
            { label: "Digital Save the Date", to: "/services/save-the-date" },
            { label: "Stationery Design", to: "/services/stationery" },
            { label: "RSVP Management", to: "/services/rsvp" },
          ],
        },
        {
          title: "Collections",
          links: [
            { label: "Watercolor Collection", to: "/collections#watercolor", badge: "New" },
            { label: "Wedding", to: "/collections#wedding" },
            { label: "Baby Shower", to: "/collections#baby-shower" },
            { label: "Birthday", to: "/collections#birthday" },
            { label: "Engagement", to: "/collections#engagement" },
            { label: "All collections", to: "/collections" },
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
            { label: "Watercolor Collection", to: "/portfolio#watercolor", badge: "New" },
            { label: "Milestone Events Website", to: "/portfolio#milestone" },
            { label: "Monogram", to: "/portfolio#monogram" },
            { label: "Digital Save the Date", to: "/portfolio#save-the-date" },
            { label: "Stationery", to: "/portfolio#stationery" },
          ],
        },
      ],
      feature: { ...WATERCOLOR_FEATURE, to: "/portfolio#watercolor" },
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
            { label: "Print Stationery", to: "/faqs#stationery" },
          ],
        },
        {
          title: "The Journal",
          links: [
            { label: "Latest articles", to: "/blog" },
            { label: "Weddings", to: "/blog?topic=Wedding" },
            { label: "Planning", to: "/blog?topic=Planning" },
            { label: "Debuts", to: "/blog?topic=Debut" },
          ],
        },
      ],
    },
  },
];
