import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { gsap } from "gsap";
import { Reveal } from "@/lib/Reveal";
import { inquiryLink } from "@/pages/enquire/prefill";
import { lenisRef } from "@/lib/lenis";
import SuiteIcon from "./SuiteIcon";
import SuiteUnboxing from "./SuiteUnboxing";

const SHARED_NOTES = [
  "One (1) format is included per project: either print-ready or website format.",
  "Posted rates apply to design and illustration services only.",
  "One (1) revision is included. Additional revisions will be charged accordingly.",
  "Printing and delivery costs are not included.",
  "Prices are subject to change without prior notice.",
];

const EXTEND_COPY =
  "Extend your collection with additional stationery pieces and/or custom illustrations, thoughtfully designed to complement your existing suite. Each addition is commissioned individually.";

type Group = { label: string; items: string[] };
type Suite = {
  id: string;
  tab: string;
  tagline: string;
  headline: string;
  includes: string[];
  img: string;
  price: string;
  summary: string;
  /** the words of the summary shown dark; the rest is grey */
  key: string;
  sub: string;
  groups: Group[];
  artwork: string[];
};

const SUITES: Suite[] = [
  {
    id: "essential",
    tab: "Essential",
    tagline: "Start small. Start personal.",
    headline: "For intimate celebrations seeking a refined artistic touch.",
    includes: [
      "Main Invitation",
      "Entourage Card",
      "Details Card",
      "Couple's Logo / Monogram",
      "3 Custom Illustrations",
    ],
    img: "/services/stationery/suite-essential.jpg",
    price: "₱8,500",
    summary: "A thoughtfully crafted (3) three-piece invitation suite.",
    key: "(3) three-piece invitation suite",
    sub: "Perfect for understated celebrations with a refined artistic touch.",
    groups: [
      { label: "The Wedding Day", items: ["Main Invitation", "Entourage Card", "Details Card"] },
    ],
    artwork: [
      "Couple's Logo / Monogram",
      "3 Custom Illustrations — integrated across the Main Invitation, Entourage Card, and Details Card.",
    ],
  },
  {
    id: "signature",
    tab: "Signature",
    tagline: "A more detailed story, beautifully illustrated.",
    headline: "Created for celebrations with thoughtful details and a story worth telling.",
    includes: [
      "Main Invitation",
      "Entourage Card",
      "Details Card",
      "Directions / Map",
      "RSVP Card",
      "Couple's Logo / Monogram",
      "5 Custom Illustrations",
    ],
    img: "/services/stationery/suite-signature.jpg",
    price: "₱10,000",
    summary: "A thoughtfully crafted (5) five-piece invitation suite.",
    key: "(5) five-piece invitation suite",
    sub: "Designed for couples who want a more elevated and expressive stationery experience — ideal for destination weddings, multi-day events, or couples who love thoughtful details.",
    groups: [
      {
        label: "The Wedding Day",
        items: ["Main Invitation", "Entourage", "Details Card", "Directions / Map", "RSVP Card"],
      },
    ],
    artwork: [
      "Couple's Logo / Monogram",
      "5 Custom Illustrations — integrated across the Main Invitation, Entourage, Details Card, Directions/Map, and RSVP Card.",
    ],
  },
  {
    id: "heirloom",
    tab: "Heirloom",
    tagline: "An illustrated world built entirely around your celebration.",
    headline: "Our most immersive stationery experience.",
    includes: [
      "Save the Date",
      "Invitation Suite",
      "Day-of Stationery",
      "Thank You Card",
      "Couple's Logo / Monogram",
      "14 Custom Illustrations",
    ],
    img: "/services/stationery/suite-heirloom.jpg",
    price: "₱22,000",
    summary:
      "A fully custom stationery experience with layered artwork, meaningful details, and a cohesive visual story carried across every touchpoint of your event.",
    key: "fully custom stationery experience",
    sub: "Perfect for couples who want heirloom-worthy pieces with a highly personalised feel.",
    groups: [
      { label: "The Pre Wedding", items: ["Save the Date"] },
      {
        label: "The Wedding Day — Invitation Suite",
        items: ["Main Invitation", "Entourage", "Details Card", "Directions / Map", "Timeline", "RSVP Card"],
      },
      {
        label: "The Wedding Day — Day-of Papers",
        items: [
          "Menu",
          "Bar / Cocktails",
          "Place Cards",
          "Table Numbers",
          "Favor Tags",
          "Welcome Signage",
          "Seating Chart",
        ],
      },
      { label: "The Post Wedding", items: ["Thank You Card"] },
    ],
    artwork: [
      "Couple's Logo / Monogram",
      "14 Custom Illustrations — integrated across the Pre Wedding, Wedding Day, and Post Wedding.",
    ],
  },
];

// The Additions tab: a drop-down menu of single pieces, by category. Everything in it scrolls to its place among the
// cards below; only the cards lead to other pages. at: the card or section it goes to, when that has another name.
type Piece = { label: string; at?: string };
type PieceGroup = { eyebrow?: string; title: string; at?: string; lists: Piece[][] };

const EVENT_STATIONERY: PieceGroup[] = [
  {
    eyebrow: "Before the event",
    title: "Invitation Suite",
    lists: [
      [
        { label: "Main Invitation" },
        { label: "Entourage Card" },
        { label: "Details Card (Ceremony/Program)", at: "Details Card" },
        { label: "RSVP Card" },
        { label: "Directions / Map Card", at: "Directions/Map Card" },
      ],
    ],
  },
  {
    title: "Digital Pieces",
    at: "Monograms",
    lists: [
      [
        { label: "Monogram", at: "Monograms" },
        { label: "Digital Save the Date", at: "Save the Date" },
      ],
    ],
  },
  {
    eyebrow: "Day-of",
    title: "Event Signage",
    lists: [[{ label: "Bar Menu Board" }, { label: "Directional Sign" }, { label: "Welcome Sign", at: "Welcome Signage" }, { label: "Seating Chart" }]],
  },
  {
    title: "Guest Table Essentials",
    lists: [[{ label: "Menu" }, { label: "Name Cards" }, { label: "Table Numbers" }, { label: "Thank You Cards" }]],
  },
];

const [INVITATIONS, DIGITAL, SIGNAGE, GUEST_TABLE] = EVENT_STATIONERY;

const FAVORS: PieceGroup[] = [
  { title: "Tags & Labels", lists: [[{ label: "Favor Tags" }, { label: "Gift Tags" }, { label: "Bottle Labels" }]] },
  { title: "Gift Stationery", lists: [[{ label: "Proposal Cards" }, { label: "Note Cards" }]] },
];

const GAMES: PieceGroup[] = [{ title: "Activity Cards", lists: [[{ label: "Bingo Cards" }, { label: "Playing Cards" }]] }];

/** columns: each one a stack of groups */
type Category = { name: string; explore: { eyebrow: string; label: string }; columns: PieceGroup[][] };

const CATEGORIES: Category[] = [
  {
    name: "All",
    explore: { eyebrow: "Explore additions", label: "Explore All Additions" },
    // a category to a column, its name on the first group
    columns: [
      [INVITATIONS, DIGITAL],
      [SIGNAGE, GUEST_TABLE],
      [{ ...FAVORS[0], eyebrow: "Favors & gifts" }, FAVORS[1]],
      [{ ...GAMES[0], eyebrow: "Games & interactive" }],
    ],
  },
  {
    name: "Event Stationery",
    explore: { eyebrow: "Explore event stationery", label: "Explore All Event Stationery" },
    // on its own, everything fits in one row: Day-of beside Digital Pieces
    columns: EVENT_STATIONERY.map((g) => [g]),
  },
  {
    name: "Favors & Gifts",
    explore: { eyebrow: "Explore favors & gifts", label: "Explore All Favors & Gifts" },
    columns: FAVORS.map((g) => [g]),
  },
  {
    name: "Games & Interactive",
    explore: { eyebrow: "Explore games & interactive", label: "Explore All Games & Interactive" },
    columns: GAMES.map((g) => [g]),
  },
];

// Under the menu: every piece as a card, before the event and on the day, each group with its starting price.
// Small on purpose, so many show at once. mark: a cut-out with no card edge, shown a little smaller. small: with mark, smaller still, for bold line monograms. landscape: a wide one, shown whole. whole: an object that would lose its point if cropped; the rest are zoomed in.
type Card = { title: string; sub?: string; copy: string; img: string; alt: string; to: string; mark?: boolean; small?: boolean; landscape?: boolean; whole?: boolean };
/** price: left out until it is set, and the "Starts at" line with it. */
type CardGroup = { title: string; price?: string; cards: Card[]; note?: string };

const stationery = (pkg: string) => inquiryLink({ service: "stationery", pkg });

const BEFORE_THE_EVENT: CardGroup[] = [
  {
    title: "Invitation Suite",
    price: "₱3,000",
    cards: [
      { title: "Main Invitation", copy: "The centerpiece of your event stationery.", img: "/services/stationery/piece-invitation.webp", alt: "Cream invitation with hand-drawn dahlias and an olive envelope lined with a swan lake", to: stationery("Main Invitation") },
      { title: "Entourage Card", copy: "Introduce the people celebrating with you.", img: "/services/stationery/piece-entourage.webp", alt: "Cream entourage card with hand-drawn flowers and hanging amaranth", to: stationery("Entourage Card") },
      { title: "Details Card", sub: "(Ceremony/Program)", copy: "Keep everyone informed of the celebration.", img: "/services/stationery/piece-details.webp", alt: "Olive details card with flowers in cream line", to: stationery("Details Card (Ceremony/Program)") },
      { title: "RSVP Card", copy: "Make guest responses simple and seamless.", img: "/services/stationery/piece-rsvp.webp", alt: "Cream RSVP card with hand-drawn flowers in the corners", to: stationery("RSVP Card"), landscape: true },
      { title: "Directions/Map Card", copy: "Help guests find their way with ease.", img: "/services/stationery/piece-map.webp", alt: "Hand-drawn island map on misty blue", to: stationery("Directions / Map Card") },
    ],
  },
  {
    title: "Monograms",
    price: "₱2,500",
    cards: [
      { title: "Signature", copy: "A refined monogram built from a single initial.", img: "/services/stationery/piece-mono-signature.webp", alt: "Single-initial M monogram", to: "/services/monogram", mark: true, small: true },
      { title: "Duo", copy: "Your initials thoughtfully combined into one balanced mark.", img: "/services/stationery/piece-mono-duo.webp", alt: "Two-initial R and A monogram", to: "/services/monogram", mark: true, small: true },
      { title: "Crest", copy: "An illustrated crest inspired by your story, your places, and your celebration.", img: "/services/monogram/crest-m-floral-cut.webp", alt: "Illustrated floral crest", to: "/services/monogram", mark: true },
    ],
    note: "Inclusions: 3 variations, 1 round of changes (2 for Crest), multiple file formats, black & white version.",
  },
  {
    title: "Save the Date",
    price: "₱1,500",
    cards: [
      { title: "Save the Date", copy: "Announce your celebration in a beautiful, shareable way.", img: "/services/stationery/piece-save-the-date.webp", alt: "Arched save the date with a desert sunset", to: "/services/save-the-date" },
    ],
  },
];

const DAY_OF: CardGroup[] = [
  {
    title: "Event Signage",
    price: "₱1,800",
    cards: [
      { title: "Bar Menu Board", copy: "Signature drinks beautifully displayed.", img: "/services/stationery/piece-bar.webp", alt: "Blush oval cocktail menu with a flowering vine and two drinks", to: stationery("Bar Menu Board") },
      { title: "Directional Sign", copy: "Guide guests with elegant wayfinding.", img: "/services/stationery/piece-directional-sign.webp", alt: "Signpost with five watercolor arrows and pink blossoms", to: stationery("Directional Sign") },
      { title: "Welcome Signage", copy: "A first impression worth remembering.", img: "/services/stationery/piece-welcome.webp", alt: "Blush arched welcome sign framed by a flowering vine", to: stationery("Welcome Sign") },
      { title: "Seating Chart", copy: "Help guests find their seats with ease.", img: "/services/stationery/piece-seating.webp", alt: "Blush seating chart with guest names beside numbered tables of eight", to: stationery("Seating Chart") },
    ],
  },
  {
    title: "Guest Table Essentials",
    price: "₱120",
    cards: [
      { title: "Menu", copy: "Showcase your menu with style.", img: "/services/stationery/piece-menu.webp", alt: "Round menu with a tiled border", to: stationery("Menu"), whole: true },
      { title: "Name Cards", copy: "Personalized seating for every guest.", img: "/services/stationery/piece-name-card.webp", alt: "Rosé coupe name card with a sage bow, pink blossoms and a guest’s name in script", to: stationery("Name Cards"), whole: true },
      { title: "Table Numbers", copy: "Elegant table markers for easy navigation.", img: "/services/stationery/piece-table-number.webp", alt: "White table numbers 1 and 2 with green ribbon frames and pink flowering vines", to: stationery("Table Numbers"), whole: true },
      { title: "Thank You Cards", copy: "A heartfelt note to your guests.", img: "/services/stationery/piece-thank-you.webp", alt: "Hand-painted thank you cards with a striped jug of flowers and a handwritten note", to: stationery("Thank You Cards"), whole: true },
    ],
  },
];

const FAVORS_AND_GIFTS: CardGroup[] = [
  {
    title: "Tags & Labels",
    cards: [
      { title: "Favor Tags", copy: "A thoughtful finishing touch for every favor.", img: "/services/stationery/piece-favor-tag.webp", alt: "Pair of pomegranate-shaped favor tags on twine, one split open on its seeds, one saying thank you", to: stationery("Favor Tags"), whole: true },
      { title: "Gift Tags", copy: "Add a personal touch to every gift.", img: "/services/stationery/piece-gift-tag.webp", alt: "Layered gift tag: a painted orchid, a striped name strip and a green tag, tied with an olive ribbon", to: stationery("Gift Tags"), whole: true },
      { title: "Bottle Labels", copy: "Customize every bottle for your celebration.", img: "/services/stationery/piece-bottle-label.webp", alt: "Wine bottle beside its shield label, painted with tropical birds, lilies and an MB monogram", to: stationery("Bottle Labels"), whole: true },
    ],
  },
  {
    title: "Gift Stationery",
    cards: [
      { title: "Proposal Cards", copy: "Make every question feel unforgettable.", img: "/services/stationery/piece-proposal.webp", alt: "Pink maid of honor proposal card with a tropical bouquet", to: stationery("Proposal Cards") },
      { title: "Note Cards", copy: "Share meaningful moments with a personal touch.", img: "/services/stationery/piece-greeting.webp", alt: "Pair of note cards: a stitched border with a painted dog in a red bandana, and a yellow patchwork back with tulips", to: stationery("Note Cards"), landscape: true },
    ],
  },
];

const GAMES_AND_INTERACTIVE: CardGroup[] = [
  {
    title: "Activity Cards",
    cards: [
      { title: "Bingo Cards", copy: "Add a playful touch to your celebration.", img: "/services/stationery/piece-bingo.webp", alt: "Pink wedding bingo card with hand-painted pictures and playful prompts for guests", to: stationery("Bingo Cards") },
      { title: "Playing Cards", copy: "Custom-designed cards made for meaningful moments.", img: "/services/stationery/piece-playing-cards.webp", alt: "Hand-painted wedding playing cards: a couple dancing, a flower arch by the sea, a dog in a crown and a blue floral back", to: stationery("Playing Cards"), landscape: true },
    ],
  },
];

// The cards follow the menu: the pressed category shows its own parts, and All shows every one.
const PARTS = [
  { category: "Event Stationery", title: "Before the Event", groups: BEFORE_THE_EVENT },
  { category: "Event Stationery", title: "Day-Of", groups: DAY_OF },
  { category: "Favors & Gifts", title: "Favors & Gifts", groups: FAVORS_AND_GIFTS },
  { category: "Games & Interactive", title: "Games & Interactive", groups: GAMES_AND_INTERACTIVE },
];

// The grey fades in from the white above and out to the white below, slow at both ends, so no line shows.
const MIX = (paper: number) => `color-mix(in srgb, var(--paper) ${paper}%, var(--warm-white))`;
const SOFT_EDGES = `linear-gradient(180deg, var(--warm-white) 0, ${MIX(15)} 50px, ${MIX(50)} 110px, ${MIX(85)} 170px, var(--paper) 220px, var(--paper) calc(100% - 320px), ${MIX(85)} calc(100% - 250px), ${MIX(50)} calc(100% - 160px), ${MIX(15)} calc(100% - 70px), var(--warm-white) 100%)`;

const TABS = [...SUITES.map((s) => s.tab), "Additions"];

function SuitePanel({ suite }: { suite: Suite }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [extend, setExtend] = useState(true);
  const details = useRef<HTMLDivElement | null>(null);
  const [before, after] = suite.summary.split(suite.key);
  const book = () => navigate(inquiryLink({ service: "stationery", pkg: `${suite.tab} Suite` }));

  // On phones the details render below the suite image, i.e. off-screen —
  // bring them into view when opened so the tap visibly does something.
  useEffect(() => {
    if (!open) return;
    const el = details.current;
    if (!el || el.getBoundingClientRect().top < window.innerHeight * 0.6) return;
    if (lenisRef.current) lenisRef.current.scrollTo(el, { offset: -90 });
    else el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [open]);

  return (
    <div>
      <div className="text-center">
        <h3
          className="font-display font-semibold leading-[1.15] tracking-[-0.01em] text-[var(--ink)] text-balance"
          style={{ fontSize: "clamp(1.375rem, 2.4vw, 1.75rem)" }}
        >
          The {suite.tab} Suite
        </h3>
        <p className="mt-2 text-[15px] leading-relaxed text-balance text-[var(--slate)] md:text-[16px]">{suite.tagline}</p>
      </div>

      <div className="mt-10 rounded-3xl bg-white p-6 shadow-[0_30px_70px_-36px_rgba(0,7,39,0.24)] md:p-10">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-[18px] font-bold italic leading-snug text-[var(--ink)] text-balance">
              {suite.headline}
            </p>

            <p className="mt-6 text-[14px] font-medium text-[var(--slate)]">
              Includes
            </p>
            <ul className="mt-4 space-y-3.5">
              {suite.includes.map((it) => (
                <li key={it} className="flex items-center gap-3 text-[13px] text-[var(--ink)]">
                  <SuiteIcon item={it} />
                  {it}
                </li>
              ))}
            </ul>

            <p className="mt-6 text-[15px] text-[var(--slate)]">
              Starts at{" "}
              <span className="font-semibold text-[var(--ink)]">{suite.price}</span>
              <span className="block text-[13px]">Ready in 4–8 weeks</span>
              <span className="block text-[12px] text-[var(--slate)]">Excluding printing and shipping</span>
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                className="btn btn-primary !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none whitespace-nowrap"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
              >
                {open ? "Hide details" : "Learn more"}
              </button>
              <button
                className="btn btn-ghost !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none whitespace-nowrap"
                onClick={book}
              >
                Book now
              </button>
            </div>
          </div>

          {/* Each suite unboxes from its envelope (SuiteUnboxing): the flat-lay, shown whole. */}
          <SuiteUnboxing suite={suite.id as "essential" | "signature" | "heirloom"} />
        </div>

        {/* "Learn more" drops this open under the card: what the suite is, what's in it, the artwork,
            the price with its own Book now, the notes, then the extend box. */}
        <div
          className="grid transition-[grid-template-rows] duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
          style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
          inert={!open}
        >
          <div className="overflow-hidden">
            <div ref={details} className="mx-auto max-w-[720px] pt-12 text-[13px] leading-normal text-[var(--ink)]">
              <p className="border-b border-[var(--line)] pb-5 text-[16px] font-semibold leading-snug text-[var(--slate)] md:text-[17px]" style={{ textWrap: "pretty" }}>
                {before}
                <span className="text-[var(--ink)]">{suite.key}</span>
                {after}
                <span className="block">{suite.sub}</span>
              </p>

              {suite.groups.map((g) => (
                <div key={g.label} className="mt-6">
                  <h4 className="text-[16px] font-semibold">{g.label}</h4>
                  <p className="mt-1">{g.items.join(", ")}</p>
                </div>
              ))}

              <div className="mt-6">
                <h4 className="text-[16px] font-semibold">The Artwork</h4>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {suite.artwork.map((a) => {
                    const [what, where] = a.split(" — ");
                    return (
                      <li key={a}>
                        {what}
                        {where ? <em> (Artwork {where.replace(/\.$/, "")})</em> : null}
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="mt-6">
                <h4 className="text-[16px] font-semibold">Investment</h4>
                <div className="mt-2 inline-flex items-center gap-4 rounded-full bg-[var(--paper)] p-1 pl-5">
                  <span className="whitespace-nowrap text-[13px] text-[var(--slate)]">Starts at {suite.price}</span>
                  <button
                    className="btn btn-primary !px-5 !py-[8px] !text-[13px] !font-normal !normal-case !tracking-normal !shadow-none whitespace-nowrap"
                    onClick={book}
                  >
                    Book now
                  </button>
                </div>
              </div>

              <div className="mt-7 text-[12px] leading-[1.5] text-[var(--slate)]">
                <p>Notes:</p>
                <ul className="mt-0.5 list-disc space-y-0.5 pl-5">
                  {SHARED_NOTES.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 rounded-2xl bg-[var(--paper)]">
                <button
                  className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left md:px-6"
                  onClick={() => setExtend((v) => !v)}
                  aria-expanded={extend}
                >
                  <span className="text-[16px] font-semibold text-[var(--slate)]">Want to extend your suite?</span>
                  <i className={`ri-arrow-down-s-line text-xl text-[var(--slate)] transition-transform ${extend ? "rotate-180" : ""}`} aria-hidden />
                </button>
                {extend && <p className="-mt-2 max-w-[760px] text-balance px-5 pb-5 md:px-6">{EXTEND_COPY}</p>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Scrolls from the menu to a card's section and rings the card for a moment; or to a section, or (no name) to the first one. */
function goToCards(name?: string) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const find = (attr: string) => document.querySelector<HTMLElement>(name ? `[${attr}="${name}"]` : `[${attr}]`);
  const card = name ? find("data-card") : null;
  const section = card?.closest<HTMLElement>("[data-section]") ?? find("data-section");
  section?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  card?.focus({ preventScroll: true });
  card?.animate(
    [
      { outline: "1.5px solid rgba(46,92,214,0.32)", outlineOffset: "3px" },
      { outline: "1.5px solid rgba(46,92,214,0.32)", outlineOffset: "3px", offset: 0.7 },
      { outline: "1.5px solid rgba(46,92,214,0)", outlineOffset: "3px" },
    ],
    { duration: 2400 },
  );
}

/** One piece: the words, then its picture, level along the bottom of the row. Phones show the name and picture only. */
function PieceCard({ card: c }: { card: Card }) {
  const navigate = useNavigate();
  return (
    <button
      data-card={c.title}
      onClick={() => navigate(c.to)}
      className="group flex w-full flex-col items-center overflow-hidden rounded-2xl bg-white px-1.5 pb-2.5 pt-3 text-center shadow-[0_16px_34px_-28px_rgba(0,7,39,0.28)] transition-[transform,box-shadow] duration-700 ease-out motion-reduce:transition-none sm:px-2.5 sm:pb-3 sm:pt-4 [@media(hover:hover)]:hover:scale-[1.006] [@media(hover:hover)]:hover:shadow-[0_20px_40px_-26px_rgba(0,7,39,0.36)] motion-reduce:hover:scale-100"
    >
      <span className="block text-[12px] font-semibold leading-caption tracking-caption text-[var(--ink)] transition-colors group-hover:text-[var(--acc-blue)] sm:text-[13px]">
        {c.title}
        {c.sub ? <span className="block text-[10px] font-normal sm:text-[11px]">{c.sub}</span> : null}
      </span>
      <span className="mt-0.5 hidden text-balance text-[11px] leading-caption tracking-caption text-[var(--slate)] sm:block">{c.copy}</span>
      {/* the picture starts just under the words, whatever the row's height; room left over goes a third above it, the rest below */}
      {c.mark || c.whole || c.landscape ? (
        <span className={`flex w-full flex-1 flex-col items-center pt-2.5 before:grow after:grow-[2] ${c.mark ? "min-h-[117px] sm:min-h-[158px]" : "min-h-[132px] sm:min-h-[178px]"}`}>
          <img src={c.img} alt={c.alt} loading="lazy" className={`h-auto w-auto max-w-full ${c.small ? "max-h-[56px] sm:max-h-[101px]" : c.mark ? "max-h-[107px] sm:max-h-[148px]" : "max-h-[122px] sm:max-h-[168px]"}`} />
        </span>
      ) : (
        // zoomed in: it runs off the bottom of the card
        <span className="relative -mb-2.5 block min-h-[142px] w-full flex-1 sm:-mb-3 sm:min-h-[190px]">
          <img src={c.img} alt={c.alt} loading="lazy" className="absolute left-1/2 top-2.5 h-auto w-[106%] max-w-none -translate-x-1/2 lg:w-[90%]" />
        </span>
      )}
    </button>
  );
}

/** a faint line across the whole screen, with room under it */
const HAIRLINE = "relative pt-10 before:absolute before:left-1/2 before:top-0 before:h-px before:w-screen before:-translate-x-1/2 before:scale-y-50 before:bg-[rgba(0,7,39,0.12)] md:pt-12";

/** line: one above this part. split: lines between its groups too, when it is on its own. */
function PiecePart({ title, groups, line, split }: { title: string; groups: CardGroup[]; line: boolean; split: boolean }) {
  return (
    <div className={`mt-12 md:mt-14 ${line ? HAIRLINE : ""}`}>
      <h3 className="font-display font-semibold leading-headline tracking-[-0.01em] text-[var(--ink)]" style={{ fontSize: "clamp(1.375rem, 2.4vw, 1.75rem)" }}>
        {title}
      </h3>
      <div className="mt-4 space-y-7 md:space-y-8">
      {groups.map((g, i) => (
        <div key={g.title} data-section={g.title} className={`${i === 0 ? "scroll-mt-32" : "scroll-mt-20"} ${split && i > 0 ? HAIRLINE : ""}`}>
          <div className="flex flex-wrap items-baseline gap-x-2.5">
            <h4 className="text-[15px] font-semibold leading-snug tracking-body text-[var(--ink)] md:text-[16px]">{g.title}</h4>
            {g.price ? <p className="text-[13px] leading-small tracking-small text-[var(--acc-blue)]">Starts at {g.price}</p> : null}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-5">
            {g.cards.map((c) => (
              <PieceCard key={c.title} card={c} />
            ))}
          </div>
          {g.note ? <p className="mt-3 text-[12px] italic leading-caption tracking-caption text-[var(--slate)]">{g.note}</p> : null}
        </div>
      ))}
      </div>
    </div>
  );
}

/** Type follows the main menu's drop-down (Navbar.tsx), a size smaller. The categories in a row; the pressed one drops its pieces open below, and pressing it again closes it. */
function AdditionsMenu({ shown, setShown }: { shown: string; setShown: (name: string) => void }) {
  const [open, setOpen] = useState<string | null>("All");
  const cat = CATEGORIES.find((c) => c.name === shown) ?? CATEGORIES[0];
  const eyebrow = "text-[11px] font-medium leading-[1.33337] text-[var(--slate)]";

  return (
    <div className="mt-8">
      <div className="flex flex-wrap justify-between gap-x-2.5 sm:justify-center sm:gap-x-7 md:gap-x-9">
        {CATEGORIES.map((c) => (
          <button
            key={c.name}
            aria-expanded={open === c.name}
            aria-controls="additions-menu"
            onClick={() => {
              setOpen(open === c.name ? null : c.name);
              setShown(c.name);
            }}
            className={`min-h-11 whitespace-nowrap text-[12px] tracking-normal transition-colors sm:tracking-wide hover:text-[var(--acc-blue)] ${
              open === c.name ? "text-[var(--acc-blue)]" : "text-[var(--indigo)]"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div
        id="additions-menu"
        className="relative left-1/2 grid w-screen -translate-x-1/2 transition-[grid-template-rows] duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
        inert={!open}
      >
        <div className="overflow-hidden">
          <div className="mt-2 bg-white py-6 md:py-7">
            <div key={cat.name} className={`mega-in container-x grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-[repeat(5,max-content)] lg:gap-y-8 ${
                // columns as wide as their words, so the space between them is the same all the way across
                cat.columns.length > 3 ? "lg:justify-between" : "lg:gap-x-14 xl:gap-x-24"
              }`}>
              <div className="col-span-2 lg:col-span-1 lg:col-start-1 lg:row-start-1">
                <p className={eyebrow}>{cat.explore.eyebrow}</p>
                <button
                  onClick={() => goToCards()}
                  className="mt-1.5 text-left font-display text-[17px] font-semibold leading-tight text-[var(--ink)] transition-colors hover:text-[var(--acc-blue)]"
                >
                  {cat.explore.label}
                </button>
              </div>

              {cat.columns.map((column) => (
                <div key={column[0].title} className="space-y-6">
                  {column.map((g, n) => (
                    <div key={g.title}>
                      {/* a column with no label of its own keeps the space, so the titles stay level; lower down a stack there is nothing to line up with */}
                      <p className={`${eyebrow} ${g.eyebrow ? "" : n > 0 ? "hidden" : cat.columns.some(([x]) => x.eyebrow) ? "" : "max-lg:hidden"}`}>{g.eyebrow ?? "\u00a0"}</p>
                      <h4 className="mt-1.5 whitespace-nowrap text-[11.5px] font-medium leading-[1.33337] tracking-wide text-[var(--indigo)]">
                        <button onClick={() => goToCards(g.at ?? g.title)} className="text-left transition-colors hover:text-[var(--acc-blue)]">
                          {g.title}
                        </button>
                      </h4>
                      {g.lists.map((list, k) => (
                        <ul key={k} className={k === 0 ? "mt-1 lg:mt-2" : "mt-2"}>
                          {list.map((p) => (
                            <li key={p.label}>
                              <button
                                onClick={() => goToCards(p.at ?? p.label)}
                                className="py-1.5 text-left text-[12px] font-light leading-[1.33337] tracking-wide text-[var(--indigo)] transition-colors hover:text-[var(--acc-blue)] lg:py-[2.5px] lg:text-[11.5px]"
                              >
                                {p.label}
                              </button>
                            </li>
                          ))}
                        </ul>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdditionsPanel() {
  // the last category pressed; it stays when the menu closes, so neither the panel nor the cards empty
  const [shown, setShown] = useState("All");
  return (
    <div>
      <div className="text-center">
        <h3
          className="font-display font-semibold leading-[1.15] tracking-[-0.01em] text-[var(--ink)]"
          style={{ fontSize: "clamp(1.375rem, 2.4vw, 1.75rem)" }}
        >
          Additions
        </h3>
        <p className="mx-auto mt-2 max-w-[640px] text-[15px] leading-relaxed text-balance text-[var(--slate)] md:text-[16px]">
          Additional stationery, designed to extend your invitation suite with the same thoughtful detail and timeless aesthetic.
        </p>
      </div>

      <AdditionsMenu shown={shown} setShown={setShown} />
      <div key={shown} className="mega-in">
        {PARTS.filter((p) => shown === "All" || p.category === shown).map((p, i) => (
          <PiecePart key={p.title} title={p.title} groups={p.groups} line={i > 0} split={shown === "Favors & Gifts"} />
        ))}
      </div>
    </div>
  );
}

export default function ExploreSuites() {
  // tab = the pressed tab (the pill moves at once); shown = the panel on screen, which
  // swaps once the old one has slid out. dir: +1 slides toward a tab on the right, -1 left.
  const [tab, setTab] = useState(TABS[0]);
  const [shown, setShown] = useState(TABS[0]);
  const active = SUITES.find((s) => s.tab === shown);
  const panel = useRef<HTMLDivElement | null>(null);
  const dir = useRef(0);

  // The pill sits behind the active tab and slides between them (2×2 grid on phones,
  // one row from sm, so it tracks top/left as well as size).
  const bar = useRef<HTMLDivElement | null>(null);
  const btns = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [pillMoves, setPillMoves] = useState(false);
  useLayoutEffect(() => {
    const place = () => {
      const b = btns.current[tab];
      if (b) setPill({ x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight });
    };
    place();
    const ro = new ResizeObserver(place);
    if (bar.current) ro.observe(bar.current);
    return () => ro.disconnect();
  }, [tab]);

  const pick = (t: string) => {
    if (t === tab) return;
    setPillMoves(true);
    setTab(t);
    const el = panel.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dir.current = 0;
      setShown(t);
      return;
    }
    dir.current = Math.sign(TABS.indexOf(t) - TABS.indexOf(shown)) || 1;
    gsap.killTweensOf(el);
    gsap.to(el, {
      x: -dir.current * 56,
      autoAlpha: 0,
      duration: 0.22,
      ease: "power2.in",
      onComplete: () => setShown(t),
    });
  };

  // The new panel comes in from the side of the tab that was pressed.
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el || !dir.current) return;
    gsap.fromTo(
      el,
      { x: dir.current * 56, autoAlpha: 0 },
      { x: 0, autoAlpha: 1, duration: 0.5, ease: "power3.out", clearProps: "transform,opacity,visibility" },
    );
  }, [shown]);

  return (
    <section className="overflow-x-clip py-16 md:py-32" style={{ background: SOFT_EDGES }}>
      <div className="container-x">
        <Reveal as="h2" className="h-section text-center text-[var(--ink)]">
          Explore the Suites
        </Reveal>

        <div className="mt-10 flex justify-center">
          <div
            ref={bar}
            className="relative grid w-full max-w-sm grid-cols-2 gap-1 rounded-[22px] bg-white p-1.5 shadow-[0_10px_30px_-18px_rgba(0,7,39,0.3)] sm:flex sm:w-auto sm:max-w-none sm:justify-center sm:rounded-full"
          >
            {pill && (
              <span
                aria-hidden="true"
                className={`absolute left-0 top-0 rounded-full bg-[var(--ink)] ${
                  pillMoves ? "transition-[transform,width,height] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none" : ""
                }`}
                style={{ width: pill.w, height: pill.h, transform: `translate(${pill.x}px, ${pill.y}px)` }}
              />
            )}
            {TABS.map((t) => (
              <button
                key={t}
                ref={(el) => {
                  btns.current[t] = el;
                }}
                onClick={() => pick(t)}
                aria-pressed={tab === t}
                className={`relative min-h-11 rounded-full px-4 py-2.5 text-sm font-medium transition-colors duration-300 sm:px-5 ${
                  tab === t ? "text-white" : "text-[var(--slate)] hover:text-[var(--ink)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div ref={panel} className="mt-14">
          {active ? <SuitePanel key={active.id} suite={active} /> : <AdditionsPanel />}
        </div>
      </div>
    </section>
  );
}
