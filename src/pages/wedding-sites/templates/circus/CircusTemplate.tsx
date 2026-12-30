import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { inquiryLink } from "@/pages/enquire/prefill";
import type { TemplateProps } from "../../engine/registry";
import { usePrefersReducedMotion } from "../../engine/motion";
import type { BaseTemplateSettings } from "../../presentation/types";
import { loadFontFamilies } from "../../presentation/loadFonts";
import { CreditLine, useSiteCredit } from "../../engine/siteCredit";
import { customValue } from "../../content/custom";
import { mapHref } from "../shared/VenueLinks";
import { CashGifts, hasCashGifts } from "../shared/CashGifts";
import { Countdown } from "../shared/Countdown";
import { photosOf, useReveal } from "../shared/reveal";
import { photoFit } from "../shared/photoFit";
import { AddItem, Field, HiddenSection, TimeField, siteEdit } from "../shared/siteEdit";
import { SketchDefs } from "./art";
import { C, rng } from "./colors";
import { ageOf, ageWord, birthdayWord, celebrantName, eventIsOver, MAX_AGE, MAX_STEPS, milestones, roman, ticketDate } from "./content";
import { BULBS, WIRES } from "./lights";
import PhotoViewer, { type ViewerItem } from "./PhotoViewer";
import RsvpCard from "./RsvpCard";
import { BALLOON_ART, BALLOON_STRING, BALLOON_TWINE, type BalloonColour, type BalloonString, CK_CSS, CURTAIN, EL, FOX, HERO_BG, HERO_BULBS, HERO_SWIRL, LION, STAR, TICKET } from "./styles";

/**
 * Circus (a first birthday): a storybook circus, drawn like a children's book in coloured pencil
 * (coral and cream stripes, mustard stars, sage blue and olive on cream paper, hand-lettered), with
 * a plush elephant and a seal in the show.
 *  - The opening (published page and design preview): a painted red stage curtain under a pelmet
 *    hung with bunting and gold beads (the studio's watercolour, seven frames played as a flip-book,
 *    public/event-templates/circus/curtain-N.webp from scripts/circus-art.mjs), closed a moment,
 *    then drawn open and tied back on a stage in a spotlight, where a large admission ticket drops
 *    in and floats: the studio's painting too (ticket.webp; its words, the child's name among them,
 *    are painted in, so each client's ticket is painted for them). Its stub is joined on along a
 *    perforated line: "Tear here to reveal". A tap (or Enter / Space, or a scroll on a computer) tears the stub off along the
 *    perforation, confetti and stars burst out of the tear, the ticket lifts away and is gone, the
 *    curtains swing shut, and then the closed curtain sweeps up off the screen, all in one piece, on
 *    the invitation.
 *  - The invitation: the studio's painted poster (a coral spiral over a striped floor, its blue
 *    frame with the name in it, "Come one, come all to", "First Birthday": hero-bg.webp), then the invitation, the date on one red ticket
 *    and the venue on another (a striped tub of popcorn at it), and "Reserve your seat".
 *  - Then one section each, cream and harlequin in turn: the parents' note, the main event (the
 *    star of the show on a circus drum), what to wear (balloons in the host's colours), the line-up (acts I, II, III…), gifts,
 *    good to know, the reply on an admission ticket, and the big top again at the end, under the
 *    studio's crossed garland.
 *  - Balloons bob, pennants sway, bulbs chase. Builder, gallery card and reduced motion: everything
 *    rests in place, no opening.
 */

// Titan One: the name, the headings and the numbers, in round, heavy circus capitals; Fredoka: everything else, round and
// soft; Sacramento: the parents' signature
const FONTS = ["Titan One", "Fredoka:wght@400;500;600", "Sacramento"];
// the faces, in place of the host's font pairing (the design is lettered in these)
const DISPLAY = '"Titan One", "Fredoka", system-ui, sans-serif';
const BODY = '"Fredoka", "Nunito", system-ui, sans-serif';
const INK = "#5e4239";
// the tap to the open page, a curtain call: the stub tears (0-0.7s), confetti (0.35-2.2s), the ticket
// lifts away (0.55-1.15s), the curtains swing shut (0.95-1.6s), then, closed, sweep up off the
// screen (1.75-2.85s) on the invitation
const OPEN_MS = 2950;
// before that, the curtain: closed (to 1.05s), its seven frames
// played (1.05-2.35s) as the ticket drops into the spotlight (1.7-2.95s); it can be torn from INTRO_MS
const INTRO_MS = 2800;
// and before that, the curtain waits closed for its frames to load, but no longer than this
const LOAD_MAX_MS = 5000;
// The balloons under "What to wear" until the host picks the colours: red, mustard, blue and sage.
const DEFAULT_SWATCHES = [C.red, C.gold, C.blue, C.teal];
// the design's own colours shown as the studio's painted balloons themselves (04 Elements/Balloon),
// one for each of DEFAULT_SWATCHES
const DEFAULT_BALLOONS: BalloonColour[] = ["red", "yellow", "blue", "green"];
// the host's colour as one of those painted balloons, when it is one of their colours: by its hue
// (degrees, the painted ones' hue ranges), a colour of some strength; else none (then it's tinted)
const PAINTED_HUES: [BalloonColour, number, number][] = [
  ["pink", 320, 350],
  ["red", 350, 375],
  ["yellow", 30, 62],
  ["green", 85, 172],
  ["blue", 172, 238],
];
function paintedBalloon(hex: string): BalloonColour | undefined {
  let h = hex.slice(1);
  if (h.length === 3 || h.length === 4) h = [...h.slice(0, 3)].map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  if (!d || l < 0.15 || l > 0.95 || d / (1 - Math.abs(2 * l - 1)) < 0.15) return undefined;
  let hue = (mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  if (hue < 0) hue += 360;
  return PAINTED_HUES.find(([, a, z]) => (hue >= a && hue < z) || (hue + 360 >= a && hue + 360 < z))?.[0];
}
// the browser round the page: the painted pelmet's red while the ticket waits, then the sky's blue
const TENT_BG = "#eb6f56";
const PAGE_BG = "#cfe2ec";

// The milestones under the star of the show: up to eleven more photos, one a month for a first
// birthday, one a year for a later one (content.ts, milestones; the big photo is the birthday itself), each in a small striped ring
// like the portrait's, captioned with the photo's own caption or, until the host writes one, the
// milestone its place stands for. index.tsx's galleryLimit is 1 + MAX_STEPS.
// (tapped, each opens large with a sample description) until the host adds them, the samples' rings show the design's own circus art (a star, treats, the lion …)
const SAMPLE_STEPS = [
  { art: "star-frame-01", w: 62 },
  { art: "icecream-cone", w: 38 },
  { art: "beach-ball", w: 60 },
  { art: "cotton-candy", w: 52 },
  { art: "circus-tent", w: 66 },
  { art: "ballons", w: 38 },
  { art: "popcorn-tub", w: 56 },
  { art: "lion", w: 62 },
  { art: "horn", w: 64 },
  { art: "drum", w: 62 },
  { art: "wagon", w: 64 },
];

// Titan One's capitals, each one's width (in ems), for sizing the name in the frame
const TITAN_W: Record<string, number> = { A: 0.74, B: 0.7, C: 0.66, D: 0.73, E: 0.61, F: 0.59, G: 0.67, H: 0.73, I: 0.36, J: 0.41, K: 0.71, L: 0.54, M: 0.88, N: 0.73, O: 0.76, P: 0.71, Q: 0.75, R: 0.72, S: 0.65, T: 0.65, U: 0.73, V: 0.73, W: 1.02, X: 0.72, Y: 0.7, Z: 0.63, "'": 0.27, "’": 0.27, " ": 0.23, "-": 0.4, ".": 0.3 };

// the invitation under the plaque
const DEFAULT_INVITE = "Proudly presenting the greatest show of the year!";

const DEFAULT_LETTER =
  "A year ago, the most wonderful little act joined our family, and life has been the greatest show on earth ever since. Every giggle, every first and every sleepy cuddle has been worth a standing ovation.\n\nNow our little star is turning one, and we would love for you to take your seat beside us as we celebrate. Come hungry, come happy, and help us make this very first birthday one for the history books.";

// for a later birthday
const olderLetter = (age: number) =>
  `Every year with our little star has been a show of its own, full of giggles, big questions and even bigger adventures, and we have had the best seats in the house.\n\nNow our little star is turning ${ageWord(age)}, and we would love for you to take your seat beside us as we celebrate. Come hungry, come happy, and help us make this birthday one for the history books.`;

const f2 = (n: number) => +n.toFixed(2);

// The burst out of the tear: paper bits, dots and little stars, fanned upward from points along
// the perforation, then falling. x, y: where each is flung (px); fall: how far it then drops.
const CONFETTI: { kind: "bit" | "dot" | "star"; style: CSSProperties }[] = (() => {
  const r = rng(29);
  const colors = [C.red, C.gold, C.blue, C.teal, C.paper];
  return Array.from({ length: 48 }, (_, i) => {
    const ang = -Math.PI / 2 + (r() - 0.5) * Math.PI * 1.55;
    const dist = 80 + r() * 230;
    return {
      kind: i % 6 === 0 ? "star" : i % 3 === 0 ? "dot" : "bit",
      style: {
        left: `${f2(6 + r() * 88)}%`,
        background: colors[i % colors.length],
        ["--x" as string]: `${f2(Math.cos(ang) * dist)}px`,
        ["--y" as string]: `${f2(Math.sin(ang) * dist * 0.95 - 30)}px`,
        ["--r" as string]: `${f2((r() - 0.5) * 900)}deg`,
        ["--fall" as string]: `${f2(160 + r() * 280)}px`,
        ["--d" as string]: `${f2(0.34 + r() * 0.16)}s`,
        ["--t" as string]: `${f2(1.5 + r() * 0.7)}s`,
      } as CSSProperties,
    };
  });
})();

// The string lights along the curtain's top, where its painted pearls were (lights.ts, from the
// art): the wires, and the bulbs in two sets that take turns to light, every other bulb along each
// strand (the strands are trees, so walking them gives each bulb the set its neighbours aren't in).
const LIGHT_SET = (() => {
  const near = BULBS.map(() => [] as number[]);
  for (const [a, b] of WIRES) {
    near[a].push(b);
    near[b].push(a);
  }
  const set = BULBS.map(() => -1);
  BULBS.forEach((_, s) => {
    if (set[s] >= 0) return;
    set[s] = 0;
    const queue = [s];
    while (queue.length) {
      const i = queue.shift()!;
      for (const j of near[i]) if (set[j] < 0) ((set[j] = 1 - set[i]), queue.push(j));
    }
  });
  return set;
})();
const bulbsOf = (k: number) =>
  BULBS.map(([x, y], i) =>
    LIGHT_SET[i] === k ? (
      <g key={i} transform={`translate(${x} ${y})`}>
        <circle r="17" className="ck-lights__halo" />
        <circle r="10" className="ck-lights__glow" />
        <circle r="6" className="ck-lights__lit" />
      </g>
    ) : null,
  );
// in the curtain's top strip (the first 422.4 of its 1920, which always keeps its shape), so the
// lights stay on their garlands at any screen size, and go with each piece when the curtain parts
const CURTAIN_LIGHTS = (
  <svg className="ck-lights" viewBox="0 0 1080 422.4" preserveAspectRatio="none" aria-hidden>
    <g className="ck-lights__wire">
      {WIRES.map(([a, b], i) => (
        <line key={i} x1={BULBS[a][0]} y1={BULBS[a][1]} x2={BULBS[b][0]} y2={BULBS[b][1]} />
      ))}
    </g>
    <g className="ck-lights__glass">
      {BULBS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="6.5" />
      ))}
    </g>
    <g className="ck-lights__on ck-lights__on--a">{bulbsOf(0)}</g>
    <g className="ck-lights__on ck-lights__on--b">{bulbsOf(1)}</g>
  </svg>
);

// The studio's watercolours beside each section's heading (left, right; null: none that side), on cream paper or sky
const DECO: Record<string, [string | null, string | null]> = {
  details: ["ball-big", "icecream"],
  dress: [null, null],
  schedule: [null, "tickets"],
  registry: [null, null],
  faqs: ["popcorn", "ball-small"],
  rsvp: [null, null],
};

// The balloons let go up the margins, in the bunch's colours: which side, where across its margin
// (0 the screen's edge, 1 the page's), size, colour, where in its climb it starts, how fast it rises
// with the scroll (over 1: faster than the page, so it floats up past it) and on its own (px a
// second), its sway. "wide": not on a phone, where the margin
// is narrow.
// the balloons floating up the sides are the invitation's own painted ones (FloatBalloon, as in its
// first section), in its five colours
const FLOAT_COLORS: BalloonColour[] = ["red", "green", "yellow", "pink", "blue"];
// The balloons floating up the invitation (the studio's painted ones, BALLOON_ART):
// far ones in its sky (behind the frame and the animals, over the swirl), small and slow, not red so they
// show on its red; and near ones in front of it all, bigger and quicker, up its sides, clear of the name.
// Each its colour, where across (x, % of the width), how wide (w, % of the width), how long it takes to
// rise (s, seconds), how far into its rise it starts (at, 0-1), and where it rests without motion (y,
// % of the width up from where it starts).
type Rise = {
  c: BalloonColour;
  x: number;
  w: number;
  s: number;
  at: number;
  y: number;
};
const RISE_FAR: Rise[] = [
  { c: "green", x: 3, w: 12, s: 19, at: 0.15, y: 62 },
  { c: "yellow", x: 17, w: 10, s: 23, at: 0.62, y: 108 },
  { c: "blue", x: 84, w: 13, s: 21, at: 0.4, y: 78 },
  { c: "pink", x: 71, w: 10, s: 25, at: 0.85, y: 122 },
  { c: "green", x: 90, w: 9, s: 17, at: 0.05, y: 30 },
  { c: "yellow", x: 42, w: 9, s: 27, at: 0.5, y: 128 },
];
const RISE_NEAR: Rise[] = [
  { c: "red", x: 1, w: 17, s: 15, at: 0.3, y: 128 },
  { c: "blue", x: 83, w: 16, s: 17, at: 0.75, y: 150 },
  { c: "pink", x: 86, w: 15, s: 14, at: 0.05, y: 58 },
];
// A floating balloon's string: from under its knot down to its end, in an S (the shapes it ripples
// through, each the sideways pull, in the file's pixels, of: just under the knot, above the middle,
// the middle, below it, and the end). Without motion it hangs in the first.
const WAVES = [
  [3, -20, -12, 28, 16],
  [14, 46, 28, -40, -38],
  [-9, -42, -30, 36, 54],
  [9, 24, 10, -28, -20],
];
const stringPath = (s: BalloonString, [c1, c2, m, c3, e]: number[], flip: number) => {
  const L = s.end - s.top;
  const X = (d: number) => (s.x + d * flip).toFixed(1);
  return `M${s.x} ${s.top}C${X(c1)} ${s.top + L * 0.22} ${X(c2)} ${s.top + L * 0.38} ${X(m)} ${s.top + L * 0.5}S${X(c3)} ${s.top + L * 0.85} ${X(e)} ${s.end}`;
};
function FloatBalloon({ c, n, x, motion }: { c: BalloonColour; n: number; x: number; motion: boolean }) {
  const s = BALLOON_STRING;
  const flip = n % 2 ? -1 : 1;
  const shapes = WAVES.map((k) => stringPath(s, k, flip));
  return (
    <span
      className="ck-hero__b"
      style={
        {
          ["--tw" as string]: BALLOON_TWINE[c],
          ["--gw" as string]: `${9 + (n % 3) * 0.7}s`,
          ["--gd" as string]: `${-(x / 100) * 1.4 - n * 0.9}s`,
        } as CSSProperties
      }
    >
      <svg viewBox={`0 0 ${s.w} ${s.h}`} aria-hidden focusable="false">
        <path d={shapes[0]}>
          {motion && (
            <animate
              attributeName="d"
              values={[...shapes, shapes[0]].join(";")}
              keyTimes="0;.25;.5;.75;1"
              calcMode="spline"
              keySplines=".45 0 .55 1;.45 0 .55 1;.45 0 .55 1;.45 0 .55 1"
              dur={`${3 + (n % 3) * 0.45}s`}
              begin={`${-(n * 0.8 + x / 40).toFixed(2)}s`}
              repeatCount="indefinite"
            />
          )}
        </path>
      </svg>
      <img src={BALLOON_ART(c)} alt="" decoding="async" />
    </span>
  );
}
// A "What to wear" balloon, on a wavy string: the design's colours, the studio's painted balloons
// themselves (art); the host's own, the painted balloon in that colour (its shape filled with it, its
// watercolour laid on, .ck-wb).
function WashBalloon({ color, n, art }: { color: string; n: number; art?: BalloonColour }) {
  return (
    <span className="ck-wb ck-bob" style={{ ["--c" as string]: art ? BALLOON_TWINE[art] : color, ["--n" as string]: n } as CSSProperties} aria-hidden>
      {art ? (
        <span className="ck-wb__body ck-wb__body--art" style={{ backgroundImage: `url("${BALLOON_ART(art)}")` }} />
      ) : (
        <span className="ck-wb__body">
          <i className="ck-wb__paint" />
          <i className="ck-wb__tone" />
        </span>
      )}
      <svg className="ck-wb__string" viewBox="0 0 20 64" focusable="false">
        <path d={n % 2 ? "M10 0C14 10 6 18 11 30C15 39 7 48 11 63" : "M10 0C6 10 14 18 9 30C5 39 13 48 9 63"} />
      </svg>
    </span>
  );
}
const FLOATS = [
  { side: "l", f: 0.55, w: 86, c: 0, at: 0.08, k: 1.3, up: 16, s: 7.2 },
  { side: "r", f: 0.45, w: 58, c: 1, at: 0.3, k: 1.15, up: 13, s: 6.4 },
  {
    side: "l",
    f: 0.22,
    w: 46,
    c: 2,
    at: 0.55,
    k: 1.1,
    up: 11,
    s: 8,
    wide: true,
  },
  { side: "r", f: 0.72, w: 96, c: 3, at: 0.74, k: 1.45, up: 18, s: 7.6 },
  { side: "l", f: 0.8, w: 78, c: 4, at: 0.84, k: 1.2, up: 14, s: 6.8 },
  {
    side: "r",
    f: 0.2,
    w: 44,
    c: 2,
    at: 0.04,
    k: 1.12,
    up: 12,
    s: 8.4,
    wide: true,
  },
  {
    side: "l",
    f: 0.4,
    w: 40,
    c: 1,
    at: 0.35,
    k: 1.08,
    up: 10,
    s: 9,
    wide: true,
  },
  { side: "r", f: 0.5, w: 54, c: 0, at: 0.52, k: 1.25, up: 15, s: 7 },
  {
    side: "r",
    f: 0.92,
    w: 42,
    c: 4,
    at: 0.94,
    k: 1.1,
    up: 11,
    s: 8.2,
    wide: true,
  },
] as const;

/** Shown as a phone on a computer (as Little Prince is): wide enough, and a mouse. */
const DESK_QUERY = "(min-width: 860px) and (hover: hover)";
/** The phone's height on a computer (an iPhone 18 Pro's, 402 x 874, scaled down to 92% of a shorter window); 0 when not on one. */
const deskHeight = () => (window.matchMedia(DESK_QUERY).matches ? Math.round(Math.min(874, window.innerHeight * 0.92)) : 0);
const deskWidth = (h: number) => Math.round((h * 402) / 874);
/** The stylesheet for the phone on a computer: the screen's sizes in it become the phone's, in px. */
const deskCss = (h: number) =>
  CK_CSS.replace(/min-height:560px/g, "min-height:0")
    .replace(/max\(100svh,560px\)/g, `${h}px`)
    .replace(/100vw/g, `${deskWidth(h)}px`)
    .replace(/(\d*\.?\d+)s?vh\b/g, (_m, n: string) => `${((Number(n) * h) / 100).toFixed(2)}px`);
/** What scrolls: the page, or the phone on a computer (box). Where it is, its height, its top edge
 *  in the window, and how far it can go. */
const viewOf = (box: HTMLElement | null) =>
  box
    ? { y: box.scrollTop, vh: box.clientHeight, top: box.getBoundingClientRect().top, full: box.scrollHeight }
    : { y: window.scrollY, vh: window.innerHeight, top: 0, full: document.documentElement.scrollHeight };

export default function CircusTemplate({ content: given, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  const credit = useSiteCredit();
  // Which birthday it is. On the sample, the buttons under the milestones try another one (nothing is
  // saved); in the builder they set it (custom.age).
  const [tryAge, setTryAge] = useState<number | null>(null);
  const content = tryAge ? { ...given, custom: { ...given.custom, age: String(tryAge) } } : given;
  const age = ageOf(content);
  const marks = milestones(age);
  const letterWords = age === 1 ? DEFAULT_LETTER : olderLetter(age);
  loadFontFamilies("circus", FONTS);
  const reduced = usePrefersReducedMotion();
  const E = editorPreview;
  const page = live || demo;
  const moving = !reduced && !E && !gallery;
  const rootRef = useRef<HTMLDivElement>(null);
  // On a computer the published page and the design preview show as a phone on the right, the words and
  // a QR code on the left (Little Prince's). The page then scrolls inside that phone (scrollRef).
  // desk: the phone's height in px, 0 when it's not shown that way.
  const scrollRef = useRef<HTMLDivElement>(null);
  const framed = page && !E && !gallery;
  const [desk, setDesk] = useState(() => (framed && typeof window !== "undefined" ? deskHeight() : 0));
  const [qr, setQr] = useState("");
  useEffect(() => {
    if (!framed) return;
    const mq = window.matchMedia(DESK_QUERY);
    const on = () => setDesk(deskHeight());
    mq.addEventListener("change", on);
    window.addEventListener("resize", on);
    return () => {
      mq.removeEventListener("change", on);
      window.removeEventListener("resize", on);
    };
  }, [framed]);
  useEffect(() => {
    if (!desk || qr) return;
    let off = false;
    import("qrcode")
      .then((QR) => QR.toDataURL(window.location.href.split("#")[0], { margin: 0, width: 296, color: { dark: "#a8433b", light: "#00000000" } }))
      .then((u) => !off && setQr(u))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [desk, qr]);
  const [boot] = useState(() => page && moving && (typeof window === "undefined" || window.location.hash !== "#rsvp"));
  // loading: the curtain closed while its frames come in; intro: it opens on its own; sealed: the
  // ticket waits for a tap; opening: the tear
  const [phase, setPhase] = useState<"loading" | "intro" | "sealed" | "opening" | "open">(boot ? "loading" : "open");
  const [giftsOpen, setGiftsOpen] = useState(false);
  // opening the gift details swaps the button for them: the focus goes with it, not back to the top
  const cashRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (giftsOpen) cashRef.current?.focus({ preventScroll: true });
  }, [giftsOpen]);
  const ed = siteEdit(E);

  const vis = settings.sectionVisibility;
  const name = celebrantName(content);
  const venue = content.primaryLocation.name?.trim() ?? "";
  const address = content.primaryLocation.addressLine?.trim() ?? "";
  const photos = photosOf(content);
  const photo = settings.heroImage?.masterUrl ? settings.heroImage : photos[0]?.image;
  // the photo open in the viewer (its place in `views`), or null
  const [viewing, setViewing] = useState<number | null>(null);
  const album = photos.filter((p) => p.image.masterUrl !== photo?.masterUrl).slice(0, MAX_STEPS);
  const story = (content.story ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const schedule = [...content.schedule].sort((a, b) => a.startTime.localeCompare(b.startTime)).filter((s) => E || s.label.trim());
  const dress = customValue(content, "dressCode");
  const swatches = (content.motifColors ?? []).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)).slice(0, 6);
  const faqs = [...content.faqs].sort((a, b) => a.order - b.order).filter((f) => E || f.question.trim());
  const cash = hasCashGifts(content);
  const gifts = content.registryLinks.length > 0 || cash || !!customValue(content, "giftNote");
  const over = !E && eventIsOver(content.eventDate);

  const show = {
    letter: vis.hostIntro !== false,
    dress: vis.dress !== false && (!!dress || swatches.length > 0 || E),
    schedule: vis.schedule !== false && (schedule.length > 0 || E),
    registry: vis.registry !== false && (gifts || E),
    faqs: vis.faqs !== false && (faqs.length > 0 || E),
    rsvp: over || vis.rsvp !== false,
  };
  const order = gallery ? [] : (["letter", "details", "dress", "schedule", "registry", "faqs", "rsvp"] as const).filter((k) => k === "details" || show[k]);
  const orderKey = order.join(",");

  useReveal(rootRef, page && moving, [orderKey]);

  // The opening: the ticket waits for a tap (a click, so a stray touch doesn't tear it), Enter or
  // Space, or a scroll down on a computer; the page can't scroll until it's open.
  useEffect(() => {
    if (phase === "open") return;
    const box = desk ? scrollRef.current : null; // what scrolls: the page, or the phone on a computer
    const html = box ?? document.documentElement,
      prev = html.style.overflow;
    html.style.overflow = "hidden";
    (box ?? window).scrollTo(0, 0);
    // every frame of the curtain, and the ticket, in and decoded before it starts to open (so none
    // flickers in on a slow connection), or LOAD_MAX_MS, whichever comes first
    if (phase === "loading") {
      let done = false;
      const start = () => {
        if (done) return;
        done = true;
        setPhase("intro");
      };
      const cap = window.setTimeout(start, LOAD_MAX_MS);
      Promise.all(
        [...CURTAIN, TICKET, HERO_BG, HERO_SWIRL, ...HERO_BULBS, EL("circus-tent"), EL("ribbon"), STAR, LION, FOX].map((src) => {
          const img = new Image();
          img.src = src;
          return img.decode().catch(() => undefined);
        }),
      ).then(start);
      return () => {
        done = true;
        window.clearTimeout(cap);
        html.style.overflow = prev;
      };
    }
    if (phase === "intro" || phase === "opening") {
      const t = window.setTimeout(() => setPhase(phase === "intro" ? "sealed" : "open"), phase === "intro" ? INTRO_MS : OPEN_MS);
      return () => {
        window.clearTimeout(t);
        html.style.overflow = prev;
      };
    }
    const go = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Enter" && e.key !== " " && e.key !== "ArrowDown" && e.key !== "PageDown") return;
      if (e instanceof WheelEvent && e.deltaY <= 0) return;
      setPhase("opening");
    };
    const evs = ["click", "keydown", "wheel"] as const;
    evs.forEach((ev) => window.addEventListener(ev, go, { passive: true }));
    return () => {
      evs.forEach((ev) => window.removeEventListener(ev, go));
      html.style.overflow = prev;
    };
  }, [phase, desk]);
  // The balloons: never over the invitation (the first section, with its own balloons): the layer
  // melts away at its foot (--cut), so they drift out of the paper below it as it scrolls away. Each
  // climbs its own loop a little faster than the page goes by, and drifts up on its own when the page
  // is still; it goes round off screen (above the top, back in below the bottom). They float behind
  // the page's words and pictures (see .ck-float), always whole: never fading in and out of the way.
  const floating = page && moving && phase === "open";
  const floatRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = floatRef.current;
    if (!floating || !layer) return;
    const kids = Array.from(layer.children) as HTMLElement[];
    const hero = rootRef.current?.querySelector<HTMLElement>(".ck-hero");
    const box = desk ? scrollRef.current : null;
    const LEAD = 260; // room above the top for the tallest balloon, string and all
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const { y, vh, top } = viewOf(box),
        t = (now - t0) / 1000;
      const cut = Math.max(0, Math.round(hero ? hero.getBoundingClientRect().bottom - top : 0));
      layer.style.setProperty("--cut", `${Math.min(cut, vh)}px`);
      if (cut < vh) {
        const span = vh + LEAD;
        const sway = 3; // a gentle drift side to side
        kids.forEach((el, i) => {
          const b = FLOATS[i];
          const p = (((b.at * span - y * b.k - t * b.up) % span) + span) % span;
          const x = Math.sin(t * 0.45 + i * 1.7) * sway;
          el.style.transform = `translate3d(${x.toFixed(1)}px,${(p - LEAD).toFixed(1)}px,0)`;
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [floating, desk]);
  useEffect(() => {
    if (live && window.location.hash === "#rsvp") setTimeout(() => document.getElementById("rsvp")?.scrollIntoView({ block: "start" }), 300);
  }, [live]);

  // The fox rides off to the right as the page scrolls: how far along (--ck-ride, 0 to 1) is how far the
  // page has scrolled, from the top until his wheel is near the top of the screen, eased (smoothstep) and
  // followed a little behind each frame so a flick of the page never makes him jump. Only on the page
  // with motion; the builder, the gallery card and reduced motion keep him where he starts.
  useEffect(() => {
    if (!page || !moving || phase !== "open") return;
    const stand = rootRef.current?.querySelector<HTMLElement>(".ck-hero__stand--l");
    if (!stand) return;
    const scroller = desk ? scrollRef.current : null;
    let raf = 0,
      shown = -1;
    const target = () => {
      const box = stand.getBoundingClientRect(),
        { y, vh, top } = viewOf(scroller);
      const end = box.bottom - top + y - vh * 0.2; // his wheel near the top
      const t = Math.min(1, Math.max(0, y / Math.max(1, end)));
      return t * t * (3 - 2 * t);
    };
    const step = () => {
      const want = target();
      shown = shown < 0 ? want : shown + (want - shown) * 0.12;
      if (Math.abs(want - shown) < 0.0005) shown = want;
      stand.style.setProperty("--ck-ride", shown.toFixed(4));
      raf = shown === want ? 0 : requestAnimationFrame(step);
    };
    const go = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    go();
    (scroller ?? window).addEventListener("scroll", go, { passive: true });
    window.addEventListener("resize", go);
    return () => {
      cancelAnimationFrame(raf);
      (scroller ?? window).removeEventListener("scroll", go);
      window.removeEventListener("resize", go);
      stand.style.removeProperty("--ck-ride");
    };
  }, [page, moving, phase, desk]);

  // The bear at the end rides in from past the right edge to his place beside the big top as the page
  // scrolls down to him: how far
  // along (--ck-ride, 0 to 1) is how far the page has scrolled from when the ring's top comes up at the
  // foot of the screen until the ring is almost all in sight (or the page can scroll no further), eased
  // and followed a little behind each frame as the fox is. Only on the page with motion.
  useEffect(() => {
    if (!page || !moving || phase !== "open") return;
    const bear = rootRef.current?.querySelector<HTMLElement>(".ck-end__bear");
    const ring = bear?.parentElement;
    if (!bear || !ring) return;
    const scroller = desk ? scrollRef.current : null;
    let raf = 0,
      shown = -1;
    const target = () => {
      const box = ring.getBoundingClientRect(),
        { y, vh, top: edge, full } = viewOf(scroller),
        top = box.top - edge + y;
      const start = top - vh,
        most = full - vh,
        end = Math.max(start + 1, Math.min(most, top + box.height - vh * 0.9));
      const t = Math.min(1, Math.max(0, (y - start) / (end - start)));
      return t * t * (3 - 2 * t);
    };
    const step = () => {
      const want = target();
      shown = shown < 0 ? want : shown + (want - shown) * 0.12;
      if (Math.abs(want - shown) < 0.0005) shown = want;
      bear.style.setProperty("--ck-ride", shown.toFixed(4));
      raf = shown === want ? 0 : requestAnimationFrame(step);
    };
    const go = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    go();
    (scroller ?? window).addEventListener("scroll", go, { passive: true });
    window.addEventListener("resize", go);
    return () => {
      cancelAnimationFrame(raf);
      (scroller ?? window).removeEventListener("scroll", go);
      window.removeEventListener("resize", go);
      bear.style.removeProperty("--ck-ride");
    };
  }, [page, moving, phase, desk]);

  // The near balloons rise from the very foot of the invitation: how far that is below the poster's
  // foot (--ck-below), and so how much longer their rise takes at the same pace (--ck-k; it was 225cqw)
  useEffect(() => {
    const hero = rootRef.current?.querySelector<HTMLElement>(".ck-hero");
    const poster = hero?.querySelector<HTMLElement>(".ck-hero__poster");
    if (!hero || !poster) return;
    const set = () => {
      const below = Math.max(0, hero.offsetHeight - poster.offsetTop - poster.offsetHeight);
      const rise = poster.offsetWidth * 2.25;
      poster.style.setProperty("--ck-below", `${below}px`);
      poster.style.setProperty("--ck-k", rise ? ((rise + below) / rise).toFixed(3) : "1");
    };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(hero);
    ro.observe(poster);
    return () => ro.disconnect();
  }, [gallery]);

  // The browser round the page (the phone's status bar, Safari's toolbar): the tent's red while the
  // ticket is up, the sky's blue after; put back as they were on leaving. Not in the builder or
  // on the gallery card.
  const chrome = phase === "open" ? PAGE_BG : TENT_BG;
  useEffect(() => {
    if (E || gallery) return;
    const html = document.documentElement,
      body = document.body;
    const prev = {
      html: html.style.backgroundColor,
      body: body.style.backgroundColor,
    };
    html.style.backgroundColor = chrome;
    body.style.backgroundColor = chrome;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const made = !meta;
    const prevTheme = meta?.content ?? "";
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = chrome;
    return () => {
      html.style.backgroundColor = prev.html;
      body.style.backgroundColor = prev.body;
      if (made) meta?.remove();
      else if (meta) meta.content = prevTheme;
    };
  }, [E, gallery, chrome]);

  // the name in the backdrop's frame: smaller the longer it is, down to where two words go on two lines
  // the name in the frame is theirs ("Come one, come all to Andrew's First Birthday"): the 's put after it
  // (just ' after an s), unless it has one already
  const shownName = (customValue(content, "name") || celebrantName({ ...content, custom: {} }) || "").trim();
  const possessive = shownName && !/['’]s?$/i.test(shownName) ? (/s$/i.test(shownName) ? "’" : "’s") : "";
  // (how wide it is, in Titan One's capitals, for the size it's set at: a W is nearly three of an I)
  const nameEm = [...(name.trim() + possessive).toUpperCase()].reduce((n, c) => n + (TITAN_W[c] ?? 0.72) + 0.01, 0);
  const vars = {
    ["--ck-ink" as string]: INK,
    ["--ck-display" as string]: DISPLAY,
    ["--ck-body" as string]: BODY,
    // as big as fits the frame's 54cqw with room to spare (50cqw), at most 14.5cqw × .833 (a short name no
    // bigger than it always was), at least .45 of it: past that, two words go on two lines
    ["--ck-name-k" as string]: Math.max(0.45, Math.min(0.833, 50 / (14.5 * nameEm))).toFixed(3),
  } as CSSProperties;
  const cls = ["ck-root", `ck-${phase}`, boot ? "ck-boot" : "", moving && page ? "ck-motion" : "", gallery ? "ck-gallery" : "", E ? "ck-editor" : ""].filter(Boolean).join(" ");

  const kicker = (key: string, fallback: string) => <Field as="p" className="ck-kicker" path={`custom.${key}`} value={customValue(content, key)} fallback={fallback} placeholder="" editor={E} />;
  const title = (key: string, fallback: string) => <Field as="h2" className="ck-h2" path={`custom.${key}`} value={customValue(content, key)} fallback={fallback} placeholder="" editor={E} />;
  // one of the studio's watercolours (el-<name>.webp), as decoration
  const art = (name: string, cls: string) => <img className={`ck-el ${cls}`} src={EL(name)} alt="" decoding="async" loading="lazy" aria-hidden />;
  // a heading, its small line over it (none on the main event's)
  const head = (k: [string, string] | null, t: [string, string]) => (
    <header className="ck-head" data-reveal>
      {k ? kicker(...k) : null}
      {title(...t)}
    </header>
  );
  // cream paper and sky in turn, the paper first (under the invitation's ring), the pennant garland
  // hung where the paper starts; a watercolour either side of the heading
  const section = (key: string, i: number, body: ReactNode, sec?: string) => {
    const band = i % 2 === 0;
    // every other garland the other way round, so no two in a row look the same
    const flip = band && (i / 2) % 2 === 1;
    const deco = DECO[key];
    return (
      <section key={key} id={key === "rsvp" ? "rsvp" : key === "details" ? "details" : undefined} className={`ck-sec ck-sec--${key}${band ? " ck-sec--band" : ""}${flip ? " ck-sec--flip" : ""}`} {...(sec ? ed.section(sec) : {})}>
        {deco ? (
          <>
            {deco[0] ? art(deco[0], `ck-deco ck-deco--l ck-deco--${deco[0]}`) : null}
            {deco[1] ? art(deco[1], `ck-deco ck-deco--r ck-deco--${deco[1]}`) : null}
          </>
        ) : null}
        {/* the panda peeking over the next section's valance, from the foot of this one */}
        {key === "dress" ? (
          <span className="ck-peek" aria-hidden>
            <i className="ck-peek__panda" />
          </span>
        ) : null}
        <div className="ck-sec__in">{body}</div>
      </section>
    );
  };

  // Where the photo goes, while there isn't one: "Add a photo" in the builder (a tap opens the
  // photo picker), "Photo here" on the samples. Never on the published page or the gallery card.
  const camera = (size = 15) => (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <circle cx="12" cy="12.5" r="3.4" />
      <path d="M8.5 6l1.4-2h4.2l1.4 2" />
    </svg>
  );
  const photoHint = () => {
    if (live || gallery) return null;
    return E ? (
      <div className="ck-photo-hint" data-add-photo role="button" aria-label="Add a photo">
        {camera()}
        Add a photo
      </div>
    ) : (
      <div className="ck-photo-hint" aria-hidden>
        {camera()}
        Photo here
      </div>
    );
  };

  // The milestone rings under the portrait: the host's photos, then (not on the published page) the
  // rings still free: in the builder each is "Add a photo" (a tap opens the photo picker); on the
  // samples, while there are none, the design's circus animals.
  // (a later birthday isn't always told year by year: once every year has its photo, one more ring, without a year, up to the most there can be)
  const free = live || gallery ? 0 : Math.max(marks.length - album.length, E && age > 1 && album.length < MAX_STEPS ? 1 : 0);
  const labelOf = (n: number) => marks[n]?.label ?? "";
  // What the viewer goes through: the months in order, then the star of the show. In the builder a tap
  // on a photo is for changing it, so nothing opens there.
  const samples = !E && !live && !gallery && !album.length;
  const views: ViewerItem[] = E || gallery
    ? []
    : vis.milestones === false
      ? []
      : samples
        ? SAMPLE_STEPS.slice(0, marks.length).map((s, n) => ({ id: s.art, src: EL(s.art), alt: "", title: marks[n].label, text: marks[n].note, art: true }))
        : album.map((p, n) => ({ id: p.id, src: p.image.masterUrl, alt: p.image.alt || p.caption || labelOf(n), title: p.caption?.trim() || labelOf(n), text: p.back?.trim() }));
  const star = photos.find((p) => p.image.masterUrl === photo?.masterUrl);
  const starAt = !E && !gallery && photo?.masterUrl && vis.portrait !== false ? views.length : -1;
  if (photo?.masterUrl && starAt >= 0)
    views.push({ id: "star", src: photo.masterUrl, alt: photo.alt || name, title: star?.caption?.trim() || customValue(content, "portraitName") || name || "The star of the show", text: star?.back?.trim() });
  const step = (key: string, photoEl: ReactNode, caption: string, extra?: Record<string, unknown>, cls = "", view?: number) => {
    const inner = <span className="ck-step__photo">{photoEl}</span>;
    return view === undefined ? (
      <figure key={key} className={`ck-step${cls}`} {...extra}>
        <div className="ck-step__ring">{inner}</div>
        <figcaption>{caption}</figcaption>
      </figure>
    ) : (
      <figure key={key} className={`ck-step ck-step--opens${cls}`} {...extra} onClick={() => setViewing(view)}>
        <button type="button" className="ck-step__ring" aria-haspopup="dialog" aria-label={caption ? `Open the photo: ${caption}` : "Open the photo"}>
          {inner}
        </button>
        <figcaption>{caption}</figcaption>
      </figure>
    );
  };
  const steps: ReactNode[] = [
    ...album.map((p, n) =>
      step(
        p.id,
        <img src={p.image.masterUrl} alt={p.image.alt || p.caption || labelOf(n)} loading="lazy" decoding="async" style={{ ...photoFit(p.image, 0.5, 0.4) }} />,
        p.caption?.trim() || labelOf(n),
        undefined,
        "",
        E || gallery ? undefined : n,
      ),
    ),
    ...(E
      ? Array.from({ length: free }, (_, k) =>
          step(
            `add${k}`,
            <span className="ck-photo-hint ck-photo-hint--sm">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M12 6v12M6 12h12" />
              </svg>
              Add
            </span>,
            labelOf(album.length + k),
            { "data-add-photo": true, role: "button", "aria-label": `Add a photo${labelOf(album.length + k) ? `: ${labelOf(album.length + k)}` : ""}` },
            " ck-step--empty",
          ),
        )
      : album.length
        ? []
        : SAMPLE_STEPS.slice(0, free).map((s, n) =>
            step(
              s.art,
              <>
                <img className="ck-step__art" src={EL(s.art)} alt="" loading="lazy" decoding="async" style={{ width: `${s.w}%` }} />
                {/* where a photo goes: the camera alone, no words */}
                <span className="ck-photo-hint ck-photo-hint--icon">{camera(16)}</span>
              </>,
              labelOf(n),
              gallery ? { "aria-hidden": true } : undefined,
              " ck-step--empty",
              samples ? n : undefined,
            ),
          )),
  ];

  // "First birthday" or "Older birthday", under the rings, where the difference shows: for the host in the
  // builder (data-site-set) and to try on the sample. Never on a client's page.
  const pick = (n: number) => (E ? { "data-site-set": `custom.age=${n === 1 ? "" : n}` } : { onClick: () => setTryAge(n) });
  const birthdayPicker =
    live || gallery || !(E || demo) ? null : (
      <div className="ck-pick" role="group" aria-label="Which birthday is it?">
        <p className="ck-pick__q">Which birthday is it?</p>
        <div className="ck-pick__row">
          <button type="button" aria-pressed={age === 1} {...pick(1)}>
            First birthday
          </button>
          <button type="button" aria-pressed={age > 1} {...pick(age > 1 ? age : 6)}>
            Older birthday
          </button>
        </div>
        {age > 1 ? (
          <div className="ck-pick__age">
            <button type="button" aria-label="One year younger" disabled={age <= 2} {...pick(Math.max(2, age - 1))}>
              −
            </button>
            <span aria-live="polite">Turning {age}</span>
            <button type="button" aria-label="One year older" disabled={age >= MAX_AGE} {...pick(Math.min(MAX_AGE, age + 1))}>
              +
            </button>
          </div>
        ) : null}
      </div>
    );

  // ---------------------------------------------------------------- the opening: the ticket
  const ticket = (
    <div className="ck-ticketwrap">
      {/* the studio's painted ticket (public/event-templates/circus/ticket.webp), in two pieces that
          meet along its upper perforated line: the body, and the stub that tears away */}
      <div className="ck-ticket" role="img" aria-label="An admission ticket: tear here to reveal">
        <div className="ck-tk ck-tk--body">
          <i className="ck-tk__art" />
        </div>
        <div className="ck-tk ck-tk--stub">
          <i className="ck-tk__art" />
        </div>
        <div className="ck-confetti" aria-hidden>
          {CONFETTI.map((c, i) => (
            <i key={i} className={`ck-cf ck-cf--${c.kind}`} style={c.style} />
          ))}
        </div>
      </div>
    </div>
  );
  const cover = (
    <div
      className="ck-cover"
      {...(gallery
        ? { "aria-hidden": true }
        : {
            role: "button",
            tabIndex: 0,
            "aria-label": `Tear here to reveal: ${customValue(content, "openLabel") || "tap the ticket to enter"}`,
          })}
    >
      {/* the stage behind the curtain, in its spotlight */}
      <div className="ck-cover__light" aria-hidden />
      {/* the painted curtain: the whole painting while it opens and waits, then three pieces of it
          (the pelmet, the left and right curtains) that leave on the tap; velvet wings either side of
          it on screens wider than the painting */}
      <div className="ck-paintbox" aria-hidden>
        <span className="ck-wing ck-wing--l" />
        <span className="ck-wing ck-wing--r" />
        {(["whole", "top", "l", "r"] as const).map((k) => (
          <div key={k} className={`ck-paint ck-paint--${k}`}>
            <i className="ck-paint__a">{CURTAIN_LIGHTS}</i>
            <i className="ck-paint__b" />
            <i className="ck-paint__c" />
            <i className="ck-paint__d" />
          </div>
        ))}
      </div>
      <div className="ck-cover__stage">
        {ticket}
        {gallery ? null : <p className="ck-cover__go">{customValue(content, "openLabel") || "Tap the ticket to enter"}</p>}
      </div>
    </div>
  );

  // ---------------------------------------------------------------- the invitation
  // The studio's poster (hero-bg.webp, scripts/circus-art.mjs) with the name in its frame, then
  // the invitation, the date and the place each on a red ticket (the popcorn at the second), and
  // "Reserve your seat".
  const rsvpHref = !over && vis.rsvp !== false;
  const when = ticketDate(content.eventDate);
  // the venue on Google Maps: the host's own map link, else a search for the venue and its address (as
  // the ticket shows them, the host's wording if they changed it)
  const placeQuery = [customValue(content, "placeLine") || venue, customValue(content, "placeAddress") || address]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(", ");
  const placeMap = content.primaryLocation.mapUrl || (placeQuery ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeQuery)}` : mapHref(content));
  // (the date set smaller the longer it is, "September 18, 2027" on one line as "June 4, 2027" is)
  const dateLen = (customValue(content, "dateLine") || when?.date || "").length;
  const hero = (
    <header className="ck-hero">
      <div className="ck-hero__poster">
        <div className="ck-hero__sky" aria-hidden>
          <img className="ck-hero__swirl" src={HERO_SWIRL} alt="" width={1250} height={1250} decoding="async" />
          {RISE_FAR.map((b, n) => (
            <i
              key={n}
              className="ck-hero__rise"
              style={
                {
                  left: `${b.x}%`,
                  width: `${b.w}cqw`,
                  ["--s" as string]: `${b.s}s`,
                  ["--at" as string]: `${-b.at * b.s}s`,
                  ["--y" as string]: `${-b.y}cqw`,
                } as CSSProperties
              }
            >
              <FloatBalloon c={b.c} n={n} x={b.x} motion={moving && page} />
            </i>
          ))}
        </div>
        <img className="ck-hero__bg" src={HERO_BG} alt="" width={736} height={1288} decoding="async" fetchPriority="high" aria-hidden />
        {HERO_BULBS.map((src, n) => (
          <img key={src} className={`ck-hero__bulbs ck-hero__bulbs--${n ? "b" : "a"}`} src={src} alt="" width={736} height={1288} decoding="async" aria-hidden />
        ))}
        {/* on the floor, in the ticket's and the curtain's painted style: the fox riding his unicycle on
            the floor, the lion sitting on the blue pedestal */}
        <span className="ck-hero__stand ck-hero__stand--l" aria-hidden>
          <i className="ck-hero__fox" />
        </span>
        <span className="ck-hero__stand ck-hero__stand--r" aria-hidden>
          <i className="ck-hero__lion" />
          <img src={EL("pedestal-blue")} alt="" width={352} height={184} decoding="async" />
        </span>
        {/* the ticket's ribbon, across the foot of the frame */}
        <img className="ck-el ck-hero__ribbon" src={EL("ribbon")} alt="" width={789} height={244} decoding="async" aria-hidden data-h style={{ ["--i" as string]: 1 }} />
        <div className="ck-hero__near" aria-hidden>
          {RISE_NEAR.map((b, n) => (
            <i
              key={n}
              className="ck-hero__rise ck-hero__rise--near"
              style={
                {
                  left: `${b.x}%`,
                  width: `${b.w}cqw`,
                  ["--s" as string]: `${b.s}s`,
                  ["--at" as string]: `${-b.at * b.s}s`,
                  ["--y" as string]: `${-b.y}cqw`,
                } as CSSProperties
              }
            >
              <FloatBalloon c={b.c} n={n} x={b.x} motion={moving && page} />
            </i>
          ))}
        </div>
        <img className="ck-el ck-hero__tent" src={EL("circus-tent")} alt="" width={944} height={1000} decoding="async" aria-hidden data-h style={{ ["--i" as string]: 0 }} />
        <div className="ck-hero__title" data-h style={{ ["--i" as string]: 0 }}>
          <Field as="p" className="ck-hero__over" path="custom.welcomeLine" value={customValue(content, "welcomeLine")} fallback="Come one, come all to" placeholder="" editor={E} />
          <h1 className="ck-name">
            <Field path="custom.name" value={customValue(content, "name")} fallback={celebrantName({ ...content, custom: {} }) || undefined} placeholder="The birthday star’s name" editor={E} />
            {possessive}
          </h1>
          <Field as="p" className="ck-hero__under" path="custom.birthdayLine" value={customValue(content, "birthdayLine")} fallback={`${birthdayWord(age)[0].toUpperCase()}${birthdayWord(age).slice(1)} Birthday`} placeholder="" editor={E} />
          <span className="ck-hero__star" aria-hidden />
        </div>
      </div>
      <div className="ck-hero__in">
        <Field
          as="p"
          className="ck-invite"
          path="custom.inviteLine"
          value={customValue(content, "inviteLine")}
          fallback={DEFAULT_INVITE}
          placeholder=""
          editor={E}
          multiline
          data-h
          style={{ ["--i" as string]: 1 }}
        />
        <div className="ck-tixes">
          <div className="ck-tix ck-tix--date" data-h style={{ ["--i" as string]: 2 }}>
            <div
              className="ck-tix__in"
              style={
                {
                  ["--ck-date-k" as string]: Math.max(0.55, Math.min(1, 13 / Math.max(1, dateLen))).toFixed(3),
                } as CSSProperties
              }
            >
              <Field as="p" className="ck-tix__label" path="custom.stepLine" value={customValue(content, "stepLine")} fallback="Showtime" placeholder="" editor={E} />
              <Field
                as="p"
                className="ck-tix__big"
                path="custom.dateLine"
                value={customValue(content, "dateLine")}
                fallback={when?.date}
                placeholder="Your date (set it in Event details)"
                editor={E}
              />
              <Field as="p" className="ck-tix__line" path="custom.timeLine" value={customValue(content, "timeLine")} fallback={when?.when || undefined} placeholder="" editor={E} />
            </div>
          </div>
          <div className="ck-tix ck-tix--place" data-h style={{ ["--i" as string]: 3 }}>
            {art("popcorn-tub", "ck-tix__pal ck-tix__pal--popcorn")}
            <div className="ck-tix__in">
              <Field as="p" className="ck-tix__label" path="custom.placeHead" value={customValue(content, "placeHead")} fallback="Venue" placeholder="" editor={E} />
              <Field
                as="p"
                className="ck-tix__big ck-tix__big--place"
                path="custom.placeLine"
                value={customValue(content, "placeLine")}
                fallback={venue || undefined}
                placeholder="Your venue"
                editor={E}
              />
              <Field
                as="p"
                className="ck-tix__line ck-tix__line--small"
                path="custom.placeAddress"
                value={customValue(content, "placeAddress")}
                fallback={address || undefined}
                placeholder=""
                editor={E}
              />
              {placeMap ? (
                <a className="ck-tix__map" href={placeMap} target="_blank" rel="noopener noreferrer">
                  View on Google Maps
                </a>
              ) : null}
            </div>
          </div>
        </div>
        {/* the time left until the show, between the tickets and the button */}
        {vis.countdown !== false && content.eventDate && !over ? (
          <div className="ck-countwrap" data-h style={{ ["--i" as string]: 4 }} {...ed.section("countdown")}>
            <Field as="p" className="ck-kicker" path="custom.countLabel" value={customValue(content, "countLabel")} fallback="Until showtime" placeholder="" editor={E} />
            <Countdown iso={content.eventDate} live={page || E} prefix="ck" />
          </div>
        ) : vis.countdown === false ? (
          <HiddenSection k="countdown" label="Countdown" editor={E} />
        ) : null}
        {rsvpHref ? (
          <div className="ck-hero__foot" data-h style={{ ["--i" as string]: 5 }}>
            <a className="ck-btn ck-btn--ticket" href="#rsvp">
              <Field path="custom.heroButton" value={customValue(content, "heroButton")} fallback="Reserve your seat" placeholder="" editor={E} />
            </a>
          </div>
        ) : null}
      </div>
    </header>
  );

  // ---------------------------------------------------------------- the sections
  const pieces: Record<string, (i: number) => ReactNode> = {
    details: (i) =>
      section(
        "details",
        i,
        <>
          {head(null, ["detailsTitle", "The Main Event"])}
          {vis.portrait !== false ? (
            <figure className="ck-portrait" data-reveal {...ed.section("portrait")}>
              {/* the photo in the studio's red watercolour ring, its white dots lit as bulbs that twinkle in turn */}
              <div className="ck-portrait__art">
                <div className="ck-portrait__ring">
                  <div
                    className={`ck-portrait__photo${starAt >= 0 ? " ck-portrait__photo--opens" : ""}`}
                    {...(starAt >= 0
                      ? {
                          role: "button",
                          tabIndex: 0,
                          "aria-haspopup": "dialog" as const,
                          "aria-label": `Open the photo: ${views[starAt].title}`,
                          onClick: () => setViewing(starAt),
                          onKeyDown: (e: ReactKeyboardEvent) => {
                            if (e.key !== "Enter" && e.key !== " ") return;
                            e.preventDefault();
                            setViewing(starAt);
                          },
                        }
                      : {})}
                  >
                    {photo?.masterUrl ? (
                      <img
                        src={photo.masterUrl}
                        alt={photo.alt || name}
                        loading="lazy"
                        decoding="async"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                          ...photoFit(photo, 0.5, 0.4),
                        }}
                      />
                    ) : (
                      <div className="ck-portrait__stand" aria-hidden>
                        {art("tent", "ck-portrait__tent")}
                      </div>
                    )}
                    {!photo?.masterUrl ? photoHint() : null}
                  </div>
                  <span className="ck-portrait__lights" aria-hidden>
                    <i />
                    <i />
                  </span>
                </div>
              </div>
              <figcaption>
                <Field as="span" className="ck-kicker" path="custom.portraitLabel" value={customValue(content, "portraitLabel")} fallback="The star of the show" placeholder="" editor={E} />
                <Field as="span" className="ck-portrait__name" path="custom.portraitName" value={customValue(content, "portraitName")} fallback={name || undefined} placeholder="Name" editor={E} />
              </figcaption>
            </figure>
          ) : (
            <HiddenSection k="portrait" label="The star of the show (photo)" editor={E} />
          )}
          {vis.milestones !== false ? (
            steps.length ? (
              <div className="ck-steps" data-reveal {...ed.section("milestones")}>
                <Field as="p" className="ck-kicker ck-steps__line" path="custom.milestoneLine" value={customValue(content, "milestoneLine")} fallback="Watch me grow" placeholder="" editor={E} />
                <div className={`ck-steps__grid${steps.length > 4 || steps.length === 3 ? " ck-steps__grid--three" : ""}`}>{steps}</div>
                {birthdayPicker}
              </div>
            ) : null
          ) : (
            <HiddenSection k="milestones" label="Milestone photos" editor={E} />
          )}
        </>,
      ),
    letter: (i) =>
      section(
        "letter",
        i,
        <div className="ck-letter ck-card" data-reveal>
          <i className="ck-letter__rabbit" aria-hidden />
          {art("ball-small", "ck-letter__ball")}
          <Field as="h2" className="ck-h2 ck-h2--small" path="custom.letterTitle" value={customValue(content, "letterTitle")} fallback="A Note from Mommy & Daddy" placeholder="" editor={E} />
          <div className="ck-letter__body">
            {story.length ? (
              story.map((p, n) => <Field key={n} as="p" className="ck-letter__p" path={`story#${n}`} value={p} placeholder="" editor={E} multiline />)
            ) : (
              <Field as="p" className="ck-letter__p" path="story" value="" fallback={letterWords.split("\n\n")[0]} placeholder="" editor={E} multiline />
            )}
            {!story.length && !E ? <p className="ck-letter__p">{letterWords.split("\n\n")[1]}</p> : null}
          </div>
          {/* the sign-off on two lines, broken after its first comma ("With love," / "Mommy & Daddy"),
              the names kept together on the second; as typed in the builder */}
          {E ? (
            <Field as="p" className="ck-script ck-sign" path="custom.letterSign" value={customValue(content, "letterSign")} fallback="With love, Mommy & Daddy" placeholder="" editor={E} />
          ) : (
            (() => {
              const sign = (customValue(content, "letterSign") || "With love, Mommy & Daddy").trim();
              const m = sign.match(/^(.+?,)\s*(.+)$/);
              return (
                <p className="ck-script ck-sign">
                  {m ? (
                    <>
                      <span className="ck-sign__line">{m[1]}</span> <span className="ck-sign__line ck-sign__names">{m[2]}</span>
                    </>
                  ) : (
                    sign
                  )}
                </p>
              );
            })()
          )}
        </div>,
        "hostIntro",
      ),
    dress: (i) =>
      section(
        "dress",
        i,
        <>
          {head(["dressKicker", "Dress code"], ["dressTitle", "What to Wear"])}
          <Field
            as="p"
            className="ck-p ck-p--lead"
            path="custom.dressCode"
            value={dress}
            placeholder="Circus casual! Stripes, polka dots and a splash of red, mustard or blue. Little ones are welcome in costume."
            editor={E}
            multiline
            data-reveal
          />
          <div className="ck-palette" data-reveal>
            {/* The colours guests are asked to wear, as balloons: the host's motif colours, else the
                design's own. In the builder a tap on them opens the colour picker (Entourage & motif). */}
            <div className={`ck-palette__balloons${E ? " ck-palette__balloons--edit" : ""}`} {...ed.open("entourage")} title={E ? "Choose the suggested colors" : undefined}>
              {swatches.length
                ? swatches.map((c, n) => <WashBalloon key={`${c}${n}`} color={c} n={n} art={paintedBalloon(c)} />)
                : DEFAULT_BALLOONS.map((b, n) => <WashBalloon key={b} color={DEFAULT_SWATCHES[n]} n={n} art={b} />)}
            </div>
            <Field as="p" className="ck-kicker" path="custom.swatchLabel" value={customValue(content, "swatchLabel")} fallback="Suggested colors" placeholder="" editor={E} />
            {E ? (
              <p className="ck-small" {...ed.open("entourage")}>
                {swatches.length ? "Tap the balloons to change the suggested colors." : "These are the design’s colors. Tap the balloons to choose your own."}
              </p>
            ) : null}
          </div>
        </>,
        "dress",
      ),
    schedule: (i) =>
      section(
        "schedule",
        i,
        <>
          {head(["programKicker", "Tonight’s program"], ["programTitle", "The Line-Up"])}
          <ol className="ck-prog" {...ed.list("schedule")}>
            {schedule.map((s, n) => (
              <li key={s.id} {...ed.item(s.id)} data-reveal>
                <span className="ck-prog__act" aria-hidden>
                  <small>Act</small>
                  {roman(n + 1)}
                </span>
                <div className="ck-prog__text">
                  <TimeField className="ck-prog__time" start={s.startTime} end={s.endTime} editor={E} />
                  <Field as="b" className="ck-prog__what" path="label" value={s.label} placeholder="What’s happening" editor={E} />
                  {s.description || E ? <Field as="p" className="ck-prog__note" path="description" value={s.description} placeholder="A note (optional)" editor={E} multiline /> : null}
                </div>
              </li>
            ))}
          </ol>
          <AddItem list="schedule" label={schedule.length ? "Add an act" : "Add the line-up"} editor={E} />
        </>,
        "schedule",
      ),
    registry: (i) =>
      section(
        "registry",
        i,
        <>
          {head(null, ["giftTitle", "Gifts"])}
          <Field
            as="p"
            className="ck-p ck-p--lead"
            path="custom.giftNote"
            value={customValue(content, "giftNote")}
            fallback={
              content.cashGiftNote?.trim() ||
              "Your presence is the best gift of all. Should you wish to give a little something more, a gift towards our little star’s treasure chest would be warmly received."
            }
            placeholder=""
            editor={E}
            multiline
            data-reveal
          />
          {content.registryLinks.length ? (
            <div className="ck-btns" data-reveal>
              {content.registryLinks.map((r) => (
                <a key={r.id} className="ck-btn ck-btn--line" href={r.url || undefined} target="_blank" rel="noopener noreferrer">
                  {r.storeName}
                </a>
              ))}
            </div>
          ) : null}
          {cash || E ? (
            giftsOpen || E ? (
              <div className="ck-cash" data-reveal ref={cashRef} tabIndex={-1}>
                <CashGifts
                  content={{ ...content, cashGiftNote: "" }}
                  editor={E}
                  look={{
                    ink: "var(--ck-ink)",
                    muted: "var(--ck-soft)",
                    surface: "rgba(251,244,230,.92)",
                    line: "rgba(214,98,90,.45)",
                    bodyFont: "var(--ck-body)",
                    displayFont: "var(--ck-display)",
                    radius: 10,
                  }}
                />
              </div>
            ) : (
              <div className="ck-btns" data-reveal>
                <button type="button" className="ck-btn ck-btn--line" onClick={() => setGiftsOpen(true)}>
                  <Field path="custom.giftButton" value={customValue(content, "giftButton")} fallback="View gift details" placeholder="" editor={E} />
                </button>
              </div>
            )
          ) : null}
        </>,
        "registry",
      ),
    faqs: (i) =>
      section(
        "faqs",
        i,
        <>
          {head(["faqKicker", "Before you come"], ["faqTitle", "Good to Know"])}
          <div className="ck-faqs" {...ed.list("faqs")}>
            {faqs.map((f) => (
              <div key={f.id} className="ck-faq" {...ed.item(f.id)} data-reveal>
                <Field as="b" path="question" value={f.question} placeholder="A question" editor={E} />
                <Field as="p" className="ck-p" path="answer" value={f.answer} placeholder="The answer" editor={E} multiline />
              </div>
            ))}
          </div>
          <AddItem list="faqs" label="Add a question" editor={E} />
        </>,
        "faqs",
      ),
    rsvp: (i) =>
      section(
        "rsvp",
        i,
        over ? (
          <>
            {head(["rsvpKicker", "With thanks"], ["afterTitle", "Thank You"])}
            <p className="ck-p ck-p--lead">{customValue(content, "afterParty") || `Thank you for celebrating ${name ? `${name}’s` : "our little star’s"} ${birthdayWord(age)} birthday with us.`}</p>
          </>
        ) : (
          <>
            {head(["rsvpKicker", "Kindly reply"], ["rsvpTitle", "Reserve Your Seat"])}
            <div className="ck-replywrap" data-reveal>
              <div className="ck-replyticket">
                <div className="ck-replyticket__head" aria-hidden>
                  {art("star-frame-01", "ck-replyticket__star")}
                  <span>{customValue(content, "admitLine") || "Admit one"}</span>
                  {art("star-frame-01", "ck-replyticket__star")}
                </div>
                <div className="ck-replyticket__body">
                  <RsvpCard content={content} editorPreview={E} name={name} />
                </div>
              </div>
            </div>
          </>
        ),
        over ? undefined : "rsvp",
      ),
  };

  const hidden: Record<string, ReactNode> = {
    letter: vis.hostIntro === false ? <HiddenSection key="h-letter" k="hostIntro" label="A note from Mommy & Daddy" editor={E} /> : null,
    dress: vis.dress === false ? <HiddenSection key="h-dress" k="dress" label="What to wear" editor={E} /> : null,
    schedule: vis.schedule === false ? <HiddenSection key="h-schedule" k="schedule" label="The line-up" editor={E} /> : null,
    registry: vis.registry === false ? <HiddenSection key="h-registry" k="registry" label="Gifts" editor={E} /> : null,
    faqs: vis.faqs === false ? <HiddenSection key="h-faqs" k="faqs" label="Good to know" editor={E} /> : null,
    rsvp: vis.rsvp === false && !over ? <HiddenSection key="h-rsvp" k="rsvp" label="RSVP" editor={E} /> : null,
  };

  // ---------------------------------------------------------------- the end: the big top again
  const ending = gallery ? null : (
    <footer className="ck-end">
      <div className="ck-end__top" aria-hidden>
        {/* the studio's crossed garland, one across a phone, two or three end to end on a wider screen
            (every other one mirrored, so each meets the next at the same height) */}
        {art("garland", "ck-end__garland")}
        {art("garland", "ck-end__garland ck-end__garland--b")}
        {art("garland", "ck-end__garland ck-end__garland--c")}
      </div>
      <div className="ck-end__words" data-reveal>
        <Field as="p" className="ck-end__line" path="custom.closingLine" value={customValue(content, "closingLine")} fallback="Thank you for being part of the show!" placeholder="" editor={E} />
        <Field
          as="p"
          className="ck-p"
          path="custom.closingNote"
          value={customValue(content, "closingNote")}
          fallback={`Your love and laughter make this ${birthdayWord(age)} trip around the sun the greatest show on earth.`}
          placeholder=""
          editor={E}
          multiline
        />
        <Field as="p" className="ck-end__sign" path="custom.closingSign" value={customValue(content, "closingSign")} fallback={name ? `With love, ${name}` : "With love"} placeholder="" editor={E} />
      </div>
      {/* the ring again: the big top, the panda juggling on its drum on one side of it, the bear on his bicycle on the other */}
      <div className="ck-ring ck-ring--end" aria-hidden>
        <i className="ck-ring__floor" />
        <span className="ck-el ck-end__tent ck-flagtent">
          <img src={EL("tent-bare")} alt="" decoding="async" loading="lazy" />
          <i className="ck-flagtent__flag" />
        </span>
        <i className="ck-end__panda" />
        <i className="ck-end__bear" />
      </div>
      {credit.show ? (
        <div className="ck-end__maker">
          <p className="ck-maker">
            <CreditLine
              makeYourOwn={false}
              linkStyle={{
                color: "inherit",
                textDecoration: "underline",
                textUnderlineOffset: 3,
              }}
            />
          </p>
        </div>
      ) : null}
    </footer>
  );

  // the gallery card: the ticket on its stage
  if (gallery)
    return (
      <div ref={rootRef} className={cls} style={vars}>
        <style>{CK_CSS}</style>
        <SketchDefs />
        {cover}
      </div>
    );

  const site = (
    <div ref={rootRef} className={cls} style={vars}>
      <style>{desk ? deskCss(desk) : CK_CSS}</style>
      <SketchDefs />
      {phase !== "open" ? cover : null}
      {/* the page, a phone's column on every screen (the velvet either side of it on a wider one) */}
      <div className="ck-col">
        {floating ? (
          <div className="ck-float" ref={floatRef} aria-hidden>
            {FLOATS.map((b, i) => (
              <span
                key={i}
                className={`ck-float__b ck-float__b--${b.side}${"wide" in b ? " ck-float__b--wide" : ""}`}
                style={
                  {
                    ["--f" as string]: b.f,
                    ["--w" as string]: b.w,
                  } as CSSProperties
                }
              >
                <FloatBalloon c={FLOAT_COLORS[b.c]} n={i} x={b.side === "l" ? 4 : 96} motion />
              </span>
            ))}
          </div>
        ) : null}
        {hero}
        <main className="ck-main">
          {order.map((k, i) => (
            <div key={k} className="ck-slot">
              {pieces[k](i)}
            </div>
          ))}
          {(["letter", "dress", "schedule", "registry", "faqs", "rsvp"] as const).map((k) => (order.includes(k) ? null : hidden[k]))}
        </main>
        {ending}
      </div>
      {viewing !== null && views[viewing] ? <PhotoViewer items={views} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} scroller={scrollRef} /> : null}
    </div>
  );
  if (!framed) return site;

  // The phone's frame is always there on the published page and the design preview, just switched off
  // (display: contents) on a phone, so a window crossing the line doesn't rebuild the page. A scroll
  // over the left side scrolls the phone too, once the ticket is torn.
  return (
    <div
      className={desk ? "ck-desk" : "ck-desk ck-desk--off"}
      style={desk ? ({ ["--ck-ph" as string]: `${desk}px`, ["--ck-pw" as string]: `${deskWidth(desk)}px` } as CSSProperties) : undefined}
      onWheel={(e) => {
        const box = desk && phase === "open" ? scrollRef.current : null;
        if (box && !box.contains(e.target as Node)) box.scrollBy({ top: e.deltaY });
      }}
    >
      <style>{CK_DESK_CSS}</style>
      {desk ? (
        <aside className="ck-desk__aside">
          {/* the sample is titled with the design; a client's own invitation with the child's name */}
          {demo || name ? <p className="ck-desk__name">{demo ? "Circus" : name}</p> : null}
          {demo ? (
            <>
              <p className="ck-desk__d">Tear the ticket and step inside a storybook circus, made for a {birthdayWord(age)} birthday.</p>
              <a className="ck-desk__cta" href={inquiryLink({ service: "website", design: "semi-custom", collection: "Circus", occasion: "birthday" })}>
                Have us make this
              </a>
            </>
          ) : null}
          <div className={demo ? "ck-desk__scan ck-desk__scan--ruled" : "ck-desk__scan"}>
            {qr ? <img src={qr} alt="QR code that opens this invitation" /> : null}
            <div>
              <p className="ck-desk__k">Best opened on your phone</p>
              <p className="ck-desk__t">Scan the code with your camera, or explore it right here.</p>
            </div>
          </div>
        </aside>
      ) : null}
      <div className="ck-desk__phone">
        <div ref={scrollRef} className="ck-desk__scroll">
          {site}
        </div>
      </div>
    </div>
  );
}

// The computer's view: cream paper round the phone, and the phone itself. Its transform makes it the
// frame the drifting balloons (position: fixed, styles.ts) fill, as a phone's screen is on a phone.
const CK_DESK_CSS = `
.ck-desk{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;gap:clamp(48px,8vw,140px);padding:0 24px;
  background:linear-gradient(180deg,#fdf9f0 0,#f9f0df 45%,#f5e7cd 100%);color:${INK};font-family:${BODY};}
.ck-desk__aside{max-width:372px;text-align:left;}
.ck-desk__name{margin:0 0 18px;font:400 60px/1.05 ${DISPLAY};color:#d6625a;}
.ck-desk__d{margin:-6px 0 22px;font-size:19px;font-weight:400;line-height:1.25;text-wrap:balance;}
.ck-desk__cta{display:inline-block;padding:12px 26px;border-radius:999px;background:#b84a42;color:#fff;font-size:16px;font-weight:500;line-height:1.2;text-decoration:none;box-shadow:0 12px 30px -12px rgba(184,74,66,.6);transition:transform .2s ease,background-color .2s ease;}
@media (hover:hover){.ck-desk__cta:hover{background:#a03d36;}}
@media (hover:hover) and (prefers-reduced-motion:no-preference){.ck-desk__cta:hover{transform:translateY(-1px);}}
.ck-desk__cta:focus-visible{outline:2px solid #b84a42;outline-offset:3px;}
.ck-desk__scan{display:flex;align-items:center;gap:18px;}
.ck-desk__scan--ruled{margin-top:32px;padding-top:28px;border-top:1px solid rgba(184,74,66,.25);}
.ck-desk__scan img{display:block;flex:none;width:112px;height:112px;}
.ck-desk__k{margin:0;font-size:16px;font-weight:500;line-height:1.25;color:#b84a42;}
.ck-desk__t{margin:4px 0 0;font-size:15px;line-height:1.25;}
.ck-desk__phone{position:relative;flex:none;width:var(--ck-pw);height:var(--ck-ph);overflow:hidden;transform:translateZ(0);border-radius:44px;
  background:${PAGE_BG};box-shadow:0 0 0 1px rgba(125,100,85,.2),0 30px 80px -30px rgba(94,66,57,.45);}
.ck-desk__scroll{position:absolute;inset:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;}
.ck-desk__scroll::-webkit-scrollbar{display:none;}
/* on a phone: no frame at all, the page is the page */
.ck-desk--off,.ck-desk--off .ck-desk__phone,.ck-desk--off .ck-desk__scroll{display:contents;}
`;
