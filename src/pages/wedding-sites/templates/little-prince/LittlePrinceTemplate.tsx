import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { inquiryLink } from "@/pages/enquire/prefill";
import type { TemplateProps } from "../../engine/registry";
import { usePrefersReducedMotion } from "../../engine/motion";
import { resolveEventTheme } from "../../engine/theme";
import type { BaseTemplateSettings } from "../../presentation/types";
import { loadFontFamilies } from "../../presentation/loadFonts";
import { CreditLine, useSiteCredit } from "../../engine/siteCredit";
import { customValue } from "../../content/custom";
import VenueLinks, { mapHref } from "../shared/VenueLinks";
import { CashGifts, hasCashGifts } from "../shared/CashGifts";
import { Countdown } from "../shared/Countdown";
import { photosOf, useReveal } from "../shared/reveal";
import { photoFit } from "../shared/photoFit";
import { AddItem, Field, HiddenSection, TimeField, siteEdit } from "../shared/siteEdit";
import BirthdayPicker from "../shared/BirthdayPicker";
import { ageWord, birthdayWord, MAX_STEPS, milestones, readAge } from "../shared/birthday";
import PhotoViewer, { type ViewerItem } from "../shared/PhotoViewer";
import { ART } from "./assets";
import { ChildOnMoon, Cloud, HangingStar, Planet, ScallopCard, SketchStar, Star, TintStar } from "./art";
import { ageOf, cardDateLine, cardDateParts, celebrantName, dateParts, eventIsOver, MONTH_NOTES, placeLine, timeSpan, YEAR_NOTES } from "./content";
import RsvpCard from "./RsvpCard";
import { LP_CSS } from "./styles";

/**
 * Little Prince (a first birthday): a storybook in soft watercolour, up in a pale sky with
 * scalloped sky-blue cards edged in peach dots, like a printed invitation suite.
 *  - The opening (published page and design preview): on blank paper painted stars draw
 *    themselves, a pale blue wash spreads behind them, and the camera pushes in through the stars
 *    to the child on his moon, reaching for a star, the rose beside him under its dome (9.svg).
 *    Once he's in focus, "Tap to begin the story" fades in under him. A tap (or Enter / Space)
 *    and the flight begins: motion-blurred birds swoop up out of the lower foreground at the left
 *    and away to the upper right as the camera zooms in and pans toward him on his moon; the sky opens light blue and the view
 *    is close on him soaring up, carried by his seven birds (12.svg); then the camera pulls back and
 *    the flock flying with him comes into view (softly out of focus, so he stays sharp), birds
 *    gliding in from the left one after another, stars and a ringed planet drifting past; he flies
 *    off to the upper right with his flock. Then he's back in his propeller plane with the fox, flying
 *    in from the right, propeller turning, and the invitation's words come up on the sky around
 *    them (his name, the date, the place, a Google Maps button). From here the guest's scroll runs
 *    it, so they can read: scrolling on, the plane and the words leave diagonally, up and off to the
 *    right (the plane fastest), the clouds around them going at their own speeds, then a wall of
 *    clouds rises up the screen, covers it and clears on to the note from Daddy & Mommy, on its sheet
 *    of paper in the sky. Scrolling back up brings the plane back.
 *    A scroll or swipe doesn't open it, so the guest's first swipe doesn't skip the prelude.
 *  - The first card: hanging stars, "From a little planet far away, our little prince arrived!",
 *    his name in calligraphy, the date and place, "We can't wait to see you!", and the little
 *    prince reaching for a star on his asteroid.
 *  - Then one card each, sky and white paper in turn: his photo ("is turning ONE"), the
 *    celebration (date, time, venue, countdown), the parents' letter, what to wear (stars in his
 *    colours), the programme, gifts, good to know, the reply card; the moon and the rose again
 *    at the end.
 *  - Clouds drift, stars twinkle and sway. Builder, gallery card and reduced motion: everything
 *    rests in place, no opening.
 */

// Great Vibes: his name and the script lines; Cormorant Garamond: the plane scene's words, set like
// a printed storybook page
const FONTS = ["Great+Vibes", "Cormorant+SC:wght@500;600", "Cormorant+Garamond:ital,wght@0,500;0,600;1,500"];
// the tap to the plane scene: the swoop and the zoom in (0-1.9s), close on him (1-2.4s), the camera
// pulls back (2.4-4.2s), he and his flock fly off (4.3-5.4s); the plane flies in (5-6.3s) and the
// invitation's words come up around it (5.7-7s). From the plane on, the guest's scroll drives it.
const READY_MS = 6400;
// The prelude's inked stars, by depth (the camera's push-in grows "near" the most and blurs it).
// They frame the child on his moon in the middle rather than cover him.
// --at: when the pen starts; --ink: how long the first pass takes; --sw: line weight in the star's own
// units (heavier on the small ones so every outline reads about the same on screen).
// v: which of the five painted stars.
type PreStar = { depth: "far" | "mid" | "near"; v: number; style: CSSProperties };
const pre = (depth: PreStar["depth"], v: number, pos: CSSProperties, w: string, rot: number, at: number, ink: number, sw: number): PreStar => ({
  depth,
  v,
  style: { ...pos, width: w, rotate: `${rot}deg`, ["--at" as string]: `${at}s`, ["--ink" as string]: `${ink}s`, ["--sw" as string]: sw },
});
const PRE_STARS: PreStar[] = [
  pre("near", 1, { left: "4%", top: "37%" }, "clamp(76px,calc(22 * var(--lp-vw)),150px)", -8, 0.45, 1.6, 6),
  pre("far", 2, { right: "7%", top: "3.5%" }, "clamp(30px,calc(8.4 * var(--lp-vw)),54px)", 10, 2.05, 0.85, 8.5),
  pre("mid", 3, { left: "26%", top: "19%" }, "clamp(36px,calc(10 * var(--lp-vw)),64px)", 8, 2.45, 0.8, 7.5),
  pre("near", 4, { left: "64%", top: "84%" }, "clamp(60px,calc(17 * var(--lp-vw)),118px)", 16, 2.6, 1.0, 6),
  pre("far", 5, { left: "84%", top: "38%" }, "clamp(18px,calc(5 * var(--lp-vw)),32px)", -6, 2.8, 0.6, 10.5),
  pre("mid", 2, { left: "82%", top: "25%" }, "clamp(28px,calc(7.6 * var(--lp-vw)),50px)", -12, 2.95, 0.72, 8),
  pre("near", 3, { left: "56%", top: "9%" }, "clamp(46px,calc(13 * var(--lp-vw)),90px)", -14, 3.05, 0.85, 6.5),
  pre("far", 1, { left: "2%", top: "58%" }, "clamp(16px,calc(4.4 * var(--lp-vw)),28px)", 20, 3.2, 0.6, 11.5),
  pre("mid", 5, { left: "12%", top: "87%" }, "clamp(22px,calc(6 * var(--lp-vw)),38px)", -18, 3.4, 0.7, 9.5),
  pre("far", 4, { left: "8%", top: "9%" }, "clamp(14px,calc(4 * var(--lp-vw)),24px)", 4, 3.55, 0.5, 11.5),
];
// Small moons far off in the prelude's sky, out of focus, for depth: the far ones smaller and softer,
// the mid ones a little nearer and sharper; they ride their layer's push-in like the stars do, and
// fade in as the blue wash spreads. --b: how soft; --o: how faint; --at: when it appears.
const preMoon = (depth: "far" | "mid", src: string, pos: CSSProperties, w: string, b: number, o: number, at: number) => ({
  depth,
  src,
  style: { ...pos, width: w, ["--b" as string]: `${b}px`, ["--o" as string]: o, ["--at" as string]: `${at}s` } as CSSProperties,
});
const PRE_MOONS = [
  preMoon("far", ART.planetB, { left: "68%", top: "12%" }, "clamp(34px,calc(9 * var(--lp-vw)),56px)", 1.6, 0.85, 2),
  preMoon("far", ART.planetA, { left: "8%", top: "44%" }, "clamp(28px,calc(7.4 * var(--lp-vw)),46px)", 2, 0.8, 2.3),
  preMoon("far", ART.planetB, { left: "34%", top: "5%" }, "clamp(20px,calc(5.4 * var(--lp-vw)),34px)", 2.4, 0.7, 2.5),
  preMoon("mid", ART.planetA, { left: "74%", top: "54%" }, "clamp(44px,calc(12 * var(--lp-vw)),76px)", 1.2, 0.9, 2.6),
  preMoon("mid", ART.moon, { left: "12%", top: "72%" }, "clamp(40px,calc(11 * var(--lp-vw)),70px)", 1.4, 0.85, 2.8),
];
// At the tap, the swoop: a stream of birds, streaked with speed (bird-blur.webp), sweeps up out of
// the lower foreground at the left and away to the upper right (his way), as the camera zooms in
// and pans toward him. They're the nearest thing in the shot, so they're big, quick and a little
// out of focus (the biggest the most). Each one swoops: it comes in low, skims, then climbs
// steeply away past the upper right. They set off one after another (--at), the nearer ones
// faster (--d), so they pass as birds, not a block.
//   y: where it comes in (% of the height, the bottom of the screen). s: its size. at: when it sets
//   off (s from the tap). d: how long it takes to cross. rise: how far it climbs (svh), enough to
//   leave by the upper right. b: how soft (px). fl / fd: its wingbeat, and where in it it starts.
type SwoopBird = { y: number; s: number; at: number; d: number; rise: number; b: number; fl: number; fd: number };
const SWOOP_BIRDS: SwoopBird[] = [
  { y: 70, s: 1, at: 0, d: 1.3, rise: 78, b: 0, fl: 0.42, fd: -0.1 },
  { y: 88, s: 1.45, at: 0.08, d: 1.1, rise: 96, b: 1.4, fl: 0.4, fd: -0.31 },
  { y: 78, s: 0.78, at: 0.2, d: 1.45, rise: 82, b: 0, fl: 0.46, fd: -0.22 },
  { y: 96, s: 1.25, at: 0.28, d: 1.18, rise: 100, b: 0.8, fl: 0.44, fd: -0.05 },
  { y: 64, s: 0.68, at: 0.36, d: 1.5, rise: 74, b: 0, fl: 0.48, fd: -0.4 },
  { y: 84, s: 1.1, at: 0.44, d: 1.22, rise: 90, b: 0.4, fl: 0.41, fd: -0.18 },
  { y: 102, s: 1.6, at: 0.52, d: 1.05, rise: 112, b: 2, fl: 0.38, fd: -0.27 },
  { y: 74, s: 0.85, at: 0.6, d: 1.4, rise: 80, b: 0, fl: 0.45, fd: -0.12 },
  { y: 92, s: 1.05, at: 0.7, d: 1.25, rise: 98, b: 0.5, fl: 0.43, fd: -0.36 },
];
const SWOOP: CSSProperties[] = SWOOP_BIRDS.map((b) => ({
  top: `${b.y}%`,
  zIndex: Math.round(b.s * 10),
  ["--s" as string]: b.s,
  ["--at" as string]: `${b.at + 0.05}s`,
  ["--d" as string]: `${b.d}s`,
  ["--rise" as string]: `calc(${-b.rise} * var(--lp-sh, 1svh))`,
  ["--b" as string]: `${b.b}px`,
  ["--fl" as string]: `${b.fl}s`,
  ["--fd" as string]: `${b.fd}s`,
}));
// The plane scene's sky: Clouds.svg's cloud streaming past on three depths, so the plane is flying
// through it: far ones small, faint and slow; middle ones behind the words and the plane; near ones
// big, well out of focus and quickest, passing low in front of the plane. Each crosses the screen left
// to right over and over (the plane flies left) (d: seconds a crossing; ph: where in it it starts), and when the guest scrolls
// on, each depth slides away at its own speed.
//   y: where its middle is (% of the height). w: its width (vmax). o: how faint. b: how soft (px).
type SkyCloud = { y: number; w: number; o: number; b: number; d: number; ph: number; f?: boolean };
const SKY3: Record<"deep" | "far" | "mid" | "near", SkyCloud[]> = {
  // the farthest: big, faint and well out of focus, barely moving, the sky's own haze
  deep: [
    { y: 12, w: 70, o: 0.55, b: 9, d: 90, ph: 0.2 },
    { y: 44, w: 60, o: 0.5, b: 10, d: 100, ph: 0.62, f: true },
    { y: 70, w: 75, o: 0.55, b: 9, d: 84, ph: 0.05 },
    { y: 28, w: 55, o: 0.45, b: 11, d: 110, ph: 0.85, f: true },
  ],
  far: [
    { y: 7, w: 22, o: 0.75, b: 3, d: 44, ph: 0.12 },
    { y: 31, w: 17, o: 0.6, b: 3.5, d: 52, ph: 0.58, f: true },
    { y: 57, w: 24, o: 0.7, b: 3, d: 46, ph: 0.84 },
    { y: 79, w: 19, o: 0.62, b: 3.5, d: 50, ph: 0.33, f: true },
    { y: 18, w: 15, o: 0.55, b: 4, d: 56, ph: 0.4 },
    { y: 44, w: 20, o: 0.6, b: 3.5, d: 48, ph: 0.25, f: true },
    { y: 66, w: 16, o: 0.55, b: 4, d: 54, ph: 0.7 },
  ],
  mid: [
    { y: 15, w: 40, o: 0.95, b: 1, d: 20, ph: 0.25 },
    { y: 50, w: 46, o: 0.92, b: 1, d: 18, ph: 0.72, f: true },
    { y: 74, w: 38, o: 0.9, b: 1, d: 22, ph: 0.47 },
  ],
  near: [
    { y: 97, w: 95, o: 0.95, b: 9, d: 9, ph: 0.18 },
    { y: 104, w: 115, o: 0.9, b: 11, d: 11, ph: 0.66, f: true },
  ],
};
// The sky behind the note and the cards up in the clouds: small soft clouds drifting across it in
// three depths, so the paper seems to float. z: 0 far (smallest, palest, slowest), 1 mid, 2 near
// (biggest, softest, quickest); y: where it sits (% of the band); w: its width (vmax); ph: how far
// across it is when the page opens (0-1, also where it rests without motion); f: flipped.
type Drift = { y: number; w: number; z: 0 | 1 | 2; ph: number; f?: boolean };
const DRIFT: Drift[] = [
  { y: 6, w: 8, z: 0, ph: 0.12 },
  { y: 27, w: 6.5, z: 0, ph: 0.62, f: true },
  { y: 52, w: 9, z: 0, ph: 0.86 },
  { y: 80, w: 7, z: 0, ph: 0.36, f: true },
  { y: 15, w: 13, z: 1, ph: 0.74, f: true },
  { y: 43, w: 15, z: 1, ph: 0.18 },
  { y: 72, w: 12, z: 1, ph: 0.5 },
  { y: 95, w: 14, z: 1, ph: 0.04, f: true },
  { y: 30, w: 21, z: 2, ph: 0.93 },
  { y: 66, w: 24, z: 2, ph: 0.27, f: true },
];

// From what to wear to the reply card the cards float in the same sky as the note: one watercolour
// wash under all of them (.lp-cloudland), and each section's own drifting clouds behind its sheet.
const CLOUDY = new Set<string>(["portrait", "dress", "schedule", "registry", "faqs", "rsvp"]);

// His photos: the first in his own little planet ("is turning ONE"), up to eleven more under it as
// snapshots taped to the sheet ("Little moments"), one a month for a first birthday, one a year for a
// later one (shared/birthday.ts), or just as they are when it isn't a birthday; each captioned with its
// own caption or, until there is one, its month or year. index.tsx's galleryLimit is 1 + MAX_STEPS.
// PLAIN: how many free frames the builder shows when they carry no ages.
const PLAIN = 4;
// Until the host adds them, the samples' snapshots show the design's own paintings.
// w: how wide the painting sits in its frame (%).
const SAMPLE_SNAPS = [
  { art: ART.stars[0], w: 64 },
  { art: ART.cloudSoft, w: 74 },
  { art: ART.planetA, w: 54 },
  { art: ART.crown, w: 62 },
  { art: ART.sceneDome, w: 52 },
  { art: ART.stars[2], w: 60 },
  { art: ART.planetB, w: 56 },
  { art: ART.moonFlower, w: 84 },
  { art: ART.prince, w: 74 },
  { art: ART.stars[4], w: 62 },
  { art: ART.sceneMoon, w: 72 },
];
// the photo viewer and the birthday buttons, in the storybook's paper, blue and script
const VIEWER_LOOK = {
  "--pv-veil": "rgba(48,70,84,.5)",
  "--pv-paper": "#fffdf9",
  "--pv-art": "radial-gradient(circle at 50% 38%,#f7fbfd,#d9eaf2)",
  "--pv-accent": "var(--lp-blue-dp)",
  "--pv-text": "var(--lp-text)",
  "--pv-title": "400 38px/1.1 var(--lp-script)",
  "--pv-body": "500 18px/1.4 var(--lp-body)",
} as CSSProperties;
const PICKER_LOOK = { "--bp-paper": "#fff", "--bp-ink": "var(--lp-text)", "--bp-accent": "var(--lp-blue-dp)", "--bp-line": "rgba(93,129,148,.28)", "--bp-font": "Fredoka,system-ui,sans-serif" } as CSSProperties;

// the blurred cloud image's padding: drawn this much wider, its cloud is the same size as the sharp one's
const BLUR_PAD = 720 / 640;

/** The drifting clouds (DRIFT); `turn` shifts where each starts, so no two bands look alike. */
function CloudDrift({ turn = 0 }: { turn?: number }) {
  return (
    <>
      {DRIFT.map((c, n) => (
        <img
          key={n}
          className={`lp-drift lp-drift--${c.z}${c.f ? " lp-drift--flip" : ""}`}
          src={c.z === 2 ? ART.cloudBlur : ART.cloudSoft}
          alt=""
          decoding="async"
          loading="lazy"
          style={{ ["--y" as string]: `${c.y}%`, ["--w" as string]: `calc(${c.z === 2 ? c.w * BLUR_PAD : c.w} * var(--lp-vmax))`, ["--ph" as string]: (c.ph + turn * 0.37) % 1 }}
        />
      ))}
    </>
  );
}

// The cloud transition after the plane scene: a wall of Clouds.svg's cloud the guest scrolls up through.
// It runs from VEIL_FROM of the plane scene's screen of scrolling, over VEIL_SPAN of it (styles.ts's
// .lp-veil__layer has the same, as 30% and 52%).
const VEIL_FROM = 0.3;
const VEIL_SPAN = 0.22;
// back: the wall, rows of clouds along its top and bottom edges over a cloud-white heart (some of
// them soft); near: big blurred clouds in front of it. x: where its middle is (vw); y: (svh, from the
// wall's top); w: its width (vmax); b: how soft (px); f: flipped.
type VeilCloud = { x: number; y: number; w: number; b?: number; f?: boolean; r?: number };
// the cloud wall: big and small clouds at uneven spacing and heights, a few tilted or flipped so the one
// cloud never repeats the same outline, and loose puffs straggling off both edges
const VEIL: Record<"back" | "near", VeilCloud[]> = {
  back: [
    // its leading (top) edge
    { x: 30, y: 12, w: 26, b: 4, r: -6 }, { x: 74, y: 8, w: 30, f: true, b: 5, r: 8 },
    { x: -8, y: 30, w: 44, r: 4 }, { x: 14, y: 22, w: 62, f: true, b: 2, r: -3 }, { x: 38, y: 34, w: 36, r: 7 },
    { x: 55, y: 18, w: 70, f: true, r: -2 }, { x: 80, y: 30, w: 40, b: 3, r: 5 }, { x: 98, y: 24, w: 58, f: true, r: -6 },
    { x: 4, y: 40, w: 50, f: true, r: 3 }, { x: 28, y: 42, w: 56, r: -4 }, { x: 62, y: 40, w: 48, f: true, b: 2, r: 6 }, { x: 88, y: 42, w: 52, r: -2 },
    // its trailing (bottom) edge, the one that lifts off the note
    { x: -6, y: 146, w: 58, f: true, r: -4 }, { x: 22, y: 140, w: 44, b: 2, r: 6 }, { x: 46, y: 148, w: 68, f: true, r: 2 },
    { x: 76, y: 142, w: 42, r: -7 }, { x: 100, y: 147, w: 62, f: true, b: 3, r: 4 },
    { x: 8, y: 160, w: 40, r: 5 }, { x: 30, y: 170, w: 62, f: true, b: 2, r: -3 }, { x: 58, y: 158, w: 36, r: 8 }, { x: 84, y: 166, w: 56, f: true, r: -5 },
    { x: 16, y: 184, w: 28, b: 5, r: -8 }, { x: 44, y: 179, w: 30, b: 3, r: 6 }, { x: 68, y: 182, w: 24, f: true, b: 6, r: -4 },
  ],
  near: [
    { x: 12, y: 20, w: 110, b: 12 },
    { x: 88, y: 72, w: 120, b: 14, f: true },
    { x: 18, y: 124, w: 115, b: 12 },
    { x: 90, y: 172, w: 110, b: 13, f: true },
  ],
};
// Then the flock that flies with him, left to right: nine birds, each in its own lane. Its times are
// from the moment the sky opens (1s after the tap). Three are already on the wing then (they fade
// in mid-flight); the other six glide in from the left edge one after another, so the flock is whole
// by about 3.2s from the tap, the middle of the flight,
// and then holds: nobody leaves, they ease to his pace and fly on with him until they all fly off together.
// Where they end up is the open sky around him (12.svg puts him low and left of centre and his own
// birds up and right): the top left, down the left side, along the bottom, and one under his birds.
// Every bird has its own wingbeat (--fl, and --fd: where in the wingbeat it starts), its own glide
// (a slow tilt, --gl) and its own climb (--dy), so no two flap or move in step.
//   y: its lane (% of the height). x0 -> x1: where it flies from and to by the time they fly off
//   (vw, its left edge); x0 off the left edge for the ones that come in. at: when it sets off (s
//   from the tap; negative = already flying). s: its size. tilt: its posture (deg).
type FlockBird = { y: number; x0: number; x1: number; at: number; s: number; tilt: number; dy: number; fl: number; fd: number; gl: number };
const FLOCK_BIRDS: FlockBird[] = [
  { y: 12, x0: 6, x1: 30, at: -1.2, s: 0.95, tilt: -6, dy: -4, fl: 0.56, fd: -0.1, gl: 2.2 },
  { y: 56, x0: 44, x1: 70, at: -1.6, s: 0.9, tilt: -8, dy: -5, fl: 0.5, fd: -0.27, gl: 1.8 },
  { y: 70, x0: 18, x1: 46, at: -0.9, s: 1.05, tilt: -3, dy: -4, fl: 0.62, fd: -0.42, gl: 2.6 },
  { y: 76, x0: -40, x1: 6, at: 0.45, s: 1, tilt: -4, dy: -5, fl: 0.6, fd: -0.5, gl: 2.4 },
  { y: 4, x0: -40, x1: 0, at: 0.8, s: 0.9, tilt: -2, dy: -2, fl: 0.52, fd: -0.18, gl: 2 },
  { y: 28, x0: -40, x1: -2, at: 1.15, s: 0.95, tilt: -7, dy: -4, fl: 0.58, fd: -0.36, gl: 2.3 },
  { y: 90, x0: -40, x1: 26, at: 1.5, s: 0.95, tilt: -5, dy: -3, fl: 0.64, fd: -0.05, gl: 2.7 },
  { y: 62, x0: -40, x1: 2, at: 1.85, s: 0.9, tilt: -3, dy: -4, fl: 0.54, fd: -0.31, gl: 1.9 },
  { y: 84, x0: -40, x1: 68, at: 2.2, s: 0.95, tilt: -6, dy: -5, fl: 0.5, fd: -0.44, gl: 2.1 },
];
const FLOCK: CSSProperties[] = FLOCK_BIRDS.map((b) => ({
  top: `${b.y}%`,
  zIndex: Math.round(b.s * 10),
  ["--s" as string]: b.s,
  ["--x0" as string]: `calc(${b.x0} * var(--lp-vw))`,
  ["--x1" as string]: `calc(${b.x1} * var(--lp-vw))`,
  ["--dy" as string]: `calc(${b.dy} * var(--lp-sh, 1svh))`,
  ["--at" as string]: `${b.at}s`,
  ["--tilt" as string]: `${b.tilt}deg`,
  ["--fl" as string]: `${b.fl}s`,
  ["--fd" as string]: `${b.fd}s`,
  ["--gl" as string]: `${b.gl}s`,
  // the ones already flying keep an even pace; the ones coming in ease down to the flock's pace
  ["--ease" as string]: b.at < 0 ? "linear" : "cubic-bezier(.22,.6,.35,1)",
}));
// The flight's sky: painted stars on two depths (the near ones drift past faster).
const FLY_STARS: { near?: boolean; v: number; style: CSSProperties }[] = [
  { v: 1, style: { left: "8%", top: "12%", width: "clamp(16px,calc(4.4 * var(--lp-vw)),30px)" } },
  { v: 3, style: { left: "38%", top: "6%", width: "clamp(12px,calc(3.2 * var(--lp-vw)),22px)" } },
  { v: 5, style: { left: "90%", top: "48%", width: "clamp(12px,calc(3 * var(--lp-vw)),20px)" } },
  { v: 2, style: { left: "22%", top: "40%", width: "clamp(10px,calc(2.6 * var(--lp-vw)),18px)" } },
  { v: 4, style: { left: "60%", top: "86%", width: "clamp(14px,calc(3.6 * var(--lp-vw)),24px)" } },
  { v: 2, style: { left: "6%", top: "70%", width: "clamp(12px,calc(3 * var(--lp-vw)),20px)" } },
  { near: true, v: 2, style: { left: "70%", top: "8%", width: "clamp(24px,calc(6.6 * var(--lp-vw)),44px)" } },
  { near: true, v: 4, style: { left: "14%", top: "56%", width: "clamp(22px,calc(6 * var(--lp-vw)),40px)" } },
  { near: true, v: 1, style: { left: "84%", top: "74%", width: "clamp(26px,calc(7 * var(--lp-vw)),48px)" } },
  { near: true, v: 5, style: { left: "46%", top: "28%", width: "clamp(14px,calc(3.8 * var(--lp-vw)),26px)" } },
];
// The stars under "What to wear" until the host picks his colours: sky blue, cream, sage, buttercup.
const DEFAULT_SWATCHES = ["#a9cbd8", "#efe3c4", "#a8c79a", "#f3cf72"];

// The sky's own colour (the cover's pale blue), for the browser round the page.
const SKY = "#ecf4f8";
/** the page's width on a computer or tablet: the widest phones' (styles.ts has the same) */
const COLUMN = 430;
/** Shown as a phone on a computer: wide enough, and a mouse (not a tablet held sideways). */
const DESK_QUERY = "(min-width: 860px) and (hover: hover)";
/** The phone's height on a computer (an iPhone 18 Pro's, 402 x 874, scaled down to 92% of a shorter window); 0 when not on one. */
const deskHeight = () => (window.matchMedia(DESK_QUERY).matches ? Math.round(Math.min(874, window.innerHeight * 0.92)) : 0);
/**
 * The stylesheet for the phone on a computer: every screen height (svh, and the 100vh in --lp-vmax)
 * becomes that much of the phone's height, in plain px so the scroll-run animations stay on the
 * compositor as they are on a phone; and the scroll they run on is the phone's own (--lp-page), not
 * the window's. On a phone the stylesheet is used as it is.
 */
const deskCss = (h: number) =>
  LP_CSS.replace(/(\d*\.?\d+)svh/g, (_m, n: string) => `${((Number(n) * h) / 100).toFixed(2)}px`)
    .replace(/100vh/g, `${h}px`)
    .replace(/scroll\(root block\)/g, "--lp-page");

const DEFAULT_LETTER =
  "A year ago, a little prince landed on our planet and made everything brighter. Every giggle, every first and every sleepy cuddle has been a gift we never knew we were waiting for.\n\nNow he is turning one, and we would be so happy to have you with us as we celebrate him. Come as you are, bring your warmest wishes, and help us make his very first birthday a day to remember.";

// for a later birthday
const olderLetter = (age: number) =>
  `Years ago, a little prince landed on our planet and made everything brighter. Every question, every adventure and every sleepy cuddle since has been a gift we never knew we were waiting for.\n\nNow he is turning ${ageWord(age)}, and we would be so happy to have you with us as we celebrate him. Come as you are, bring your warmest wishes, and help us make his birthday a day to remember.`;

export default function LittlePrinceTemplate({ content: given, settings, editorPreview = false, live = false, demo = false, gallery = false }: TemplateProps<BaseTemplateSettings>) {
  const credit = useSiteCredit();
  // Which birthday it is (0: not one). On the sample, the buttons under his photos try another (nothing
  // is saved); in the builder they set it.
  const [tryAge, setTryAge] = useState<number | null>(null);
  const content = tryAge ? { ...given, custom: { ...given.custom, age: String(tryAge), ageWord: "" } } : given;
  const age = ageOf(content);
  const nth = birthdayWord(age || 1);
  const letterWords = age > 1 ? olderLetter(age) : DEFAULT_LETTER;
  const marks = milestones(age, MONTH_NOTES, YEAR_NOTES);
  const bigWord = customValue(content, "ageWord") || ageWord(age || 1).toUpperCase();
  // the photo open in the viewer (its place in `views`), or null
  const [viewing, setViewing] = useState<number | null>(null);
  const theme = resolveEventTheme(settings);
  loadFontFamilies("little-prince", FONTS);
  const reduced = usePrefersReducedMotion();
  const E = editorPreview;
  const page = live || demo;
  const moving = !reduced && !E && !gallery;
  const rootRef = useRef<HTMLDivElement>(null);
  // On a computer (wide, with a mouse) the published page and the design preview show as a phone on
  // the right, with "Best opened on your phone" and a QR code on the left, as Rotunda does. The story
  // then scrolls inside that phone (scrollRef), and its screen-height sizes follow the phone's height
  // (deskCss). desk: the phone's height in px, 0 when it's not shown that way.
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
      .then((QR) => QR.toDataURL(window.location.href.split("#")[0], { margin: 0, width: 296, color: { dark: "#5d8194", light: "#00000000" } }))
      .then((u) => !off && setQr(u))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [desk, qr]);
  const [boot] = useState(() => page && moving && (typeof window === "undefined" || window.location.hash !== "#rsvp"));
  // sealed: the prelude, waiting for the tap; opening: the flight, on its own; reading: the plane scene,
// then the guest scrolls on through the clouds to the rest of the invitation (the cover stays, run by
// the scroll, so scrolling back up brings the plane back); open: no opening at all
  const [phase, setPhase] = useState<"sealed" | "opening" | "reading" | "open">(boot ? "sealed" : "open");
  const [giftsOpen, setGiftsOpen] = useState(false);
  // opening the gift details swaps the button for them: the focus goes with it, not back to the top
  const cashRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (giftsOpen) cashRef.current?.focus({ preventScroll: true });
  }, [giftsOpen]);
  const ed = siteEdit(E);

  // The page is a phone's column wherever it's opened (.lp-col, styles.ts): at most COLUMN px wide, and
  // never wider than the room it's given, which the window alone doesn't say (a scrollbar, the builder's
  // scaled previews). The gallery card fills its frame instead.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const fit = () => {
      const room = root.clientWidth;
      if (room > 0) root.style.setProperty("--lp-w", `${gallery ? room : Math.min(COLUMN, room)}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    return () => ro.disconnect();
  }, [gallery]);

  const vis = settings.sectionVisibility;
  const name = celebrantName(content);
  const parts = dateParts(content.eventDate);
  const when = customValue(content, "dateLine") || cardDateLine(content.eventDate);
  const cardDate = cardDateParts(content.eventDate);
  const place = placeLine(content);
  const time = timeSpan(content);
  const venue = content.primaryLocation.name?.trim() ?? "";
  const sceneMap = mapHref(content);
  const address = content.primaryLocation.addressLine?.trim() ?? "";
  const photos = photosOf(content);
  const photo = settings.heroImage?.masterUrl ? settings.heroImage : photos[0]?.image;
  const album = photos.filter((p) => p.image.masterUrl !== photo?.masterUrl).slice(0, MAX_STEPS);
  const story = (content.story ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const schedule = [...content.schedule].sort((a, b) => a.startTime.localeCompare(b.startTime)).filter((s) => E || s.label.trim());
  const dress = customValue(content, "dressCode");
  const swatches = (content.motifColors ?? []).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)).slice(0, 6);
  const faqs = [...content.faqs].sort((a, b) => a.order - b.order).filter((f) => E || f.question.trim());
  const cash = hasCashGifts(content);
  const gifts = content.registryLinks.length > 0 || cash || !!customValue(content, "giftNote");
  const over = !E && eventIsOver(content.eventDate);
  const openLabel = customValue(content, "openLabel") || "Tap to begin the story";

  const show = {
    // on the published page only once there's a photo of him; the samples and the builder show where they go
    portrait: vis.portrait !== false && (!live || !!photo?.masterUrl || album.length > 0),
    letter: vis.hostIntro !== false,
    dress: vis.dress !== false && (!!dress || swatches.length > 0 || E),
    schedule: vis.schedule !== false && (schedule.length > 0 || E),
    registry: vis.registry !== false && (gifts || E),
    faqs: vis.faqs !== false && (faqs.length > 0 || E),
    rsvp: over || vis.rsvp !== false,
  };
  const order = gallery ? [] : (["letter", "portrait", "details", "dress", "schedule", "registry", "faqs", "rsvp"] as const).filter((k) => (k === "details" ? !boot : show[k]));
  const orderKey = order.join(",");

  useReveal(rootRef, page && moving, [orderKey]);

  // Parts of the page well off the screen rest (data-lp-still: styles.ts pauses everything in them).
  // There are sixty drifting clouds down the page and only a handful on the screen at once; left
  // running, they kept the phone busy every frame, which is what made the scrolling feel heavy.
  // Each part starts up again a good half screen before it scrolls back in, so it's never seen still.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !page || !moving || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) el.removeAttribute("data-lp-still");
          else el.setAttribute("data-lp-still", "");
        }
      },
      // (in the phone on a computer, the phone is what scrolls: the half screen ahead is the phone's)
      { root: desk ? scrollRef.current : null, rootMargin: "60% 0px 60% 0px" },
    );
    root.querySelectorAll<HTMLElement>(".lp-sec, .lp-end, .lp-hero").forEach((n) => io.observe(n));
    return () => {
      io.disconnect();
      root.querySelectorAll("[data-lp-still]").forEach((n) => n.removeAttribute("data-lp-still"));
    };
  }, [page, moving, orderKey, desk]);

  // The browser round the page in its sky: the phone's status bar and Safari's toolbar take their colour
  // from the theme colour and the page behind, so both are set to the sky while it's open (not in
  // the builder or on the gallery card), and put back as they were after.
  useEffect(() => {
    if (E || gallery) return;
    const html = document.documentElement, body = document.body;
    const prev = { html: html.style.backgroundColor, body: body.style.backgroundColor };
    html.style.backgroundColor = SKY;
    body.style.backgroundColor = SKY;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const made = !meta;
    const prevTheme = meta?.content ?? "";
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = SKY;
    return () => {
      html.style.backgroundColor = prev.html;
      body.style.backgroundColor = prev.body;
      if (made) meta?.remove();
      else if (meta) meta.content = prevTheme;
    };
  }, [E, gallery]);

  // the opening: the sky waits for a tap (a click, not a touch, so a swipe doesn't skip the prelude)
  // or Enter / Space; the page can't scroll until the plane scene is there
  useEffect(() => {
    if (phase === "open" || phase === "reading") return;
    // what scrolls: the page, or the phone on a computer
    const box = desk ? scrollRef.current : null;
    const html = box ?? document.documentElement, prev = html.style.overflow;
    html.style.overflow = "hidden";
    (box ?? window).scrollTo(0, 0);
    if (phase === "opening") {
      const t = window.setTimeout(() => setPhase("reading"), READY_MS);
      return () => {
        window.clearTimeout(t);
        html.style.overflow = prev;
      };
    }
    const go = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Enter" && e.key !== " ") return;
      setPhase("opening");
    };
    const evs = ["click", "keydown"] as const;
    evs.forEach((ev) => window.addEventListener(ev, go, { passive: true }));
    return () => {
      evs.forEach((ev) => window.removeEventListener(ev, go));
      html.style.overflow = prev;
    };
  }, [phase, desk]);
  // The plane scene onwards runs on the guest's scroll, so they can read it for as long as they like:
  // it's the page's first screen, and scrolling on carries it up and away; --lp-p (0 to 1 over that
  // screen) sets how far each of its depths has risen, and data-landed (p = 1: it's gone) rests its
  // animations.
  useEffect(() => {
    if (phase !== "reading") return;
    const root = rootRef.current, run = root?.querySelector<HTMLElement>(".lp-runway");
    if (!root || !run) return;
    // The values go on the pieces that use them, not the root: set on the root, every scroll frame
    // restyled the whole page, which is what made the clouds trail the finger on iPhone. Where the
    // browser can run the cloud transition on the scroll itself (CSS scroll-driven animations:
    // .lp-veil__layer), it isn't set here at all.
    const cover = root.querySelector<HTMLElement>(".lp-cover"), veil = root.querySelector<HTMLElement>(".lp-veil");
    const onScrollTimeline = typeof CSS !== "undefined" && CSS.supports?.("animation-timeline: scroll()");
    let raf = 0;
    const flag = (k: string, on: boolean) => {
      if (root.hasAttribute(k) !== on) on ? root.setAttribute(k, "") : root.removeAttribute(k);
    };
    // what scrolls: the page, or the phone on a computer
    const box = desk ? scrollRef.current : null;
    const scroller: HTMLElement | Window = box ?? window;
    const top = () => (box ? box.scrollTop : window.scrollY);
    const update = () => {
      raf = 0;
      const y = top();
      const p = Math.min(1, Math.max(0, y / Math.max(1, run.offsetHeight)));
      // (where the scroll drives the plane scene in CSS, nothing here touches what's seen: the flags
      // below only rest its animations once it's gone and let taps through to the letter)
      if (!onScrollTimeline) cover?.style.setProperty("--lp-p", p.toFixed(4));
      flag("data-landed", p >= 1);
      // the cloud transition, from a third of the way down the plane scene's screen and over about a
      // fifth of it (VEIL_FROM, VEIL_SPAN; the CSS has the same): rises, covers (the swap underneath,
      // data-covered, which the CSS does itself where it can), and clears as the letter comes up
      const v = Math.min(1, Math.max(0, (y - VEIL_FROM * run.offsetHeight) / Math.max(1, VEIL_SPAN * run.offsetHeight)));
      if (!onScrollTimeline) veil?.style.setProperty("--lp-v", v.toFixed(4));
      flag("data-covered", v >= 0.5);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // the CSS takes over the scroll two frames from now (data-sd), once the page, held still through the
    // opening, is scrolling again: animations started on the scroll in the same frame stay off the
    // browser's fast path, and lag the finger whenever the page is busy (styles.ts)
    let sd = 0;
    if (onScrollTimeline) sd = requestAnimationFrame(() => (sd = requestAnimationFrame(() => flag("data-sd", true))));
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
      if (sd) cancelAnimationFrame(sd);
    };
  }, [phase, desk]);
  useEffect(() => {
    if (live && window.location.hash === "#rsvp") setTimeout(() => document.getElementById("rsvp")?.scrollIntoView({ block: "start" }), 300);
  }, [live]);

  const longest = Math.max(5, ...name.split(/\s+/).map((w) => w.length));
  const vars = {
    // a hundredth of the screen's height, for the inline styles' heights (the clouds' and birds'): the
    // phone's own on a computer (deskCss does the same for the stylesheet); unset on a phone, so 1svh
    ...(desk ? { ["--lp-sh" as string]: `${desk / 100}px` } : {}),
    ["--lp-ink" as string]: theme.ink,
    ["--lp-muted" as string]: theme.muted,
    ["--lp-display" as string]: theme.displayFont,
    ["--lp-body" as string]: theme.bodyFont,
    ["--lp-name-k" as string]: Math.min(1, 7 / longest).toFixed(3),
    ["--lp-star-img" as string]: `url("${ART.star}")`,
    ["--lp-paper-img" as string]: `url("${ART.paper}")`,
    ["--lp-star-shade" as string]: `url("${ART.starShade}")`,
    ["--lp-bird-img" as string]: `url("${ART.birdFlap}")`,
    ["--lp-bird-blur" as string]: `url("${ART.birdBlur}")`,
    ["--lp-plane-img" as string]: `url("${ART.planeProp}")`,
    ["--lp-fly-img" as string]: `url("${ART.flying}")`,
  } as CSSProperties;
  const cls = ["lp-root", phase === "reading" ? "lp-opening lp-reading" : `lp-${phase}`, boot ? "lp-boot" : "", moving && page ? "lp-motion" : "", gallery ? "lp-gallery" : "", E ? "lp-editor" : ""].filter(Boolean).join(" ");

  const kicker = (key: string, fallback: string) => <Field as="p" className="lp-kicker" path={`custom.${key}`} value={customValue(content, key)} fallback={fallback} placeholder="" editor={E} />;
  const title = (key: string, fallback: string) => <Field as="h2" className="lp-h2" path={`custom.${key}`} value={customValue(content, key)} fallback={fallback} placeholder="" editor={E} />;
  const rule = (
    <div className="lp-rule" aria-hidden>
      <i />
      <Star />
      <i />
    </div>
  );
  const head = (k: [string, string], t: [string, string]) => (
    <header className="lp-head" data-reveal>
      {kicker(...k)}
      {title(...t)}
      {rule}
    </header>
  );
  // onSheet: something standing on the sheet of paper itself (it floats and tilts with it)
  const section = (key: string, i: number, body: ReactNode, sec?: string, deco?: ReactNode, onSheet?: ReactNode) => (
    <section key={key} id={key === "rsvp" ? "rsvp" : key === "details" ? "details" : undefined} className={`lp-sec lp-sec--${key}`} {...(sec ? ed.section(sec) : {})}>
      {CLOUDY.has(key) ? (
        <div className="lp-cloudsky" aria-hidden>
          <div className="lp-cloudsky__in">
          <CloudDrift turn={i} />
          </div>
        </div>
      ) : null}
      {deco}
      {CLOUDY.has(key) ? (
        // up in the clouds: a sheet of writing paper taped up in the sky, as the note is (each tilted
        // a little the other way from the one before: .lp-sec--<key> .lp-paper)
        <div className="lp-paper lp-paper--sec">
          <span className="lp-paper__tape" aria-hidden />
          {onSheet}
          <div className="lp-sec__in">{body}</div>
        </div>
      ) : (
        <ScallopCard sky={i % 2 === 1} seed={11 + i * 7} className="lp-card--sec">
          <div className="lp-sec__in">{body}</div>
        </ScallopCard>
      )}
    </section>
  );

  // Where his photo goes, while there isn't one: "Add his photo" in the builder (a tap opens the
  // photo picker), "His photo here" on the samples. Never on the published page or gallery card.
  const photoHint = () => {
    if (live || gallery) return null;
    const camera = (
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <rect x="3" y="6" width="18" height="13" rx="2.5" />
        <circle cx="12" cy="12.5" r="3.4" />
        <path d="M8.5 6l1.4-2h4.2l1.4 2" />
      </svg>
    );
    return E ? (
      <div className="lp-photo-hint" data-add-photo role="button" aria-label="Add his photo">
        {camera}
        Add his photo
      </div>
    ) : (
      <div className="lp-photo-hint" aria-hidden>
        {camera}
        His photo here
      </div>
    );
  };

  // What the viewer goes through: his photos in order, then the big one. In the builder a tap on a
  // photo is for changing it, so nothing opens there.
  const labelOf = (n: number) => marks[n]?.label ?? "";
  const samples = !E && !live && !gallery && !album.length;
  const views: ViewerItem[] = E || gallery || vis.portrait === false
    ? []
    : samples
      ? SAMPLE_SNAPS.slice(0, marks.length).map((s, n) => ({ id: `s${n}`, src: s.art, alt: "", title: marks[n].label, text: marks[n].note, art: true }))
      : album.map((p, n) => ({ id: p.id, src: p.image.masterUrl, alt: p.image.alt || p.caption || labelOf(n) || name, title: p.caption?.trim() || labelOf(n), text: p.back?.trim() }));
  const star = photos.find((p) => p.image.masterUrl === photo?.masterUrl);
  const starAt = !E && !gallery && photo?.masterUrl && vis.portrait !== false ? views.length : -1;
  if (photo?.masterUrl && starAt >= 0) views.push({ id: "star", src: photo.masterUrl, alt: photo.alt || name, title: star?.caption?.trim() || name, text: star?.back?.trim() });

  // The snapshots under his portrait: his photos, then (not on the published page) the frames still
  // free: in the builder each is "Add" (a tap opens the photo picker; once every month or year has its
  // photo, one more, up to the most there can be); on the samples, while there are none of his, the
  // design's paintings.
  const free = live || gallery ? 0 : Math.max((marks.length || PLAIN) - album.length, E && age !== 1 && album.length < MAX_STEPS ? 1 : 0);
  const snap = (key: string, n: number, inner: ReactNode, caption: string, cls = "", photoCls = "") => (
    <figure key={key} className={`lp-snap lp-snap--opens${cls}`} onClick={() => setViewing(n)}>
      <button type="button" className={`lp-snap__photo${photoCls}`} aria-haspopup="dialog" aria-label={caption ? `Open the photo: ${caption}` : "Open the photo"}>
        {inner}
      </button>
      <figcaption>{caption || " "}</figcaption>
    </figure>
  );
  const snaps: ReactNode[] = [
    ...album.map((p, n) => {
      const caption = p.caption?.trim() || labelOf(n);
      const img = <img src={p.image.masterUrl} alt={p.image.alt || caption || name} loading="lazy" decoding="async" style={{ ...photoFit(p.image, 0.5, 0.4) }} />;
      return E || gallery ? (
        <figure key={p.id} className="lp-snap">
          <div className="lp-snap__photo">{img}</div>
          <figcaption>{caption || " "}</figcaption>
        </figure>
      ) : (
        snap(p.id, n, img, caption)
      );
    }),
    ...(E
      ? Array.from({ length: free }, (_, k) => {
          const label = labelOf(album.length + k);
          return (
            <figure key={`add${k}`} className="lp-snap lp-snap--empty" data-add-photo role="button" aria-label={`Add a photo${label ? `: ${label}` : ""}`}>
              <div className="lp-snap__photo">
                <span className="lp-photo-hint lp-photo-hint--sm">
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                    <path d="M12 6v12M6 12h12" />
                  </svg>
                  Add
                </span>
              </div>
              <figcaption>{label || " "}</figcaption>
            </figure>
          );
        })
      : samples
        ? SAMPLE_SNAPS.slice(0, marks.length).map((s, n) =>
            snap(`s${n}`, n, <img src={s.art} alt="" loading="lazy" decoding="async" style={{ width: `${s.w}%` }} />, marks[n].label, " lp-snap--empty", " lp-snap__photo--art"),
          )
        : []),
  ];
  // Which birthday it is, under his photos: the host sets it in the builder, a visitor tries it on the
  // sample; never on a client's page. A big word that says an age gives way to the choice.
  const clearWord = readAge(customValue(content, "ageWord")) ? ";custom.ageWord=" : "";
  const birthdayPicker =
    live || gallery || !(E || demo) ? null : <BirthdayPicker age={age} edit={E ? (n) => `custom.age=${n}${clearWord}` : undefined} onTry={setTryAge} other={E} style={PICKER_LOOK} />;

  // ---------------------------------------------------------------- the first card
  const hero = (
    <header className="lp-hero">
      <ScallopCard sky seed={3} className="lp-card--hero">
        <div className="lp-hero__hang" aria-hidden>
          <HangingStar x="13%" len={30} size={24} />
          <HangingStar x="50%" len={10} size={20} delay={-1.4} v={3} />
          <HangingStar x="86%" len={52} size={26} delay={-2.6} v={5} />
        </div>
        <div className="lp-hero__words">
          <Field as="p" className="lp-sc lp-intro" data-h style={{ ["--i" as string]: 1 }} path="custom.introLine" value={customValue(content, "introLine")} fallback={"From a little planet far away,\nour little prince arrived!"} placeholder="" editor={E} multiline />
          <Field as="p" className="lp-sc lp-sc--peach lp-join" data-h style={{ ["--i" as string]: 2 }} path="custom.inviteLine" value={customValue(content, "inviteLine")} fallback={`Join us as we celebrate\nthe ${nth} birthday of`} placeholder="" editor={E} multiline />
          {E ? (
            <Field as="h1" className="lp-name" data-h style={{ ["--i" as string]: 3 }} path="custom.name" value={customValue(content, "name")} fallback={celebrantName({ ...content, custom: {} }) || undefined} placeholder="His name" editor={E} />
          ) : (
            <h1 className="lp-name" data-h style={{ ["--i" as string]: 3 }}>
              {name}
            </h1>
          )}
          {when || E ? (
            <p className="lp-sc lp-when" data-h style={{ ["--i" as string]: 4 }}>
              {E || customValue(content, "dateLine") || !cardDate ? (
                <Field path="custom.dateLine" value={customValue(content, "dateLine")} fallback={cardDateLine(content.eventDate) ?? undefined} placeholder="Your date (set it in Event details)" editor={E} />
              ) : (
                // the date and the time each kept whole, so a narrow card breaks the line at the bar
                <>
                  <span className="lp-nw">{cardDate.date}</span>
                  {cardDate.time ? (
                    <>
                      {" "}
                      <span className="lp-nw">| {cardDate.time}</span>
                    </>
                  ) : null}
                </>
              )}
            </p>
          ) : null}
          {place || E ? (
            <p className="lp-sc lp-sc--peach lp-place" data-h style={{ ["--i" as string]: 5 }}>
              <Field path="custom.placeLine" value={customValue(content, "placeLine")} fallback={venue || undefined} placeholder="Your venue" editor={E} />
            </p>
          ) : null}
          <Field as="p" className="lp-script lp-see" data-h style={{ ["--i" as string]: 6 }} path="custom.seeYou" value={customValue(content, "seeYou")} fallback="We can’t wait to see you!" placeholder="" editor={E} />
        </div>
        <div className="lp-hero__art" data-h style={{ ["--i" as string]: 4 }}>
          <img className="lp-hero__img" src={ART.prince} alt="" aria-hidden decoding="async" fetchPriority="high" />
          <Star className="lp-hs lp-hs--a" v={2} />
          <Star className="lp-hs lp-hs--b" v={4} />
        </div>
      </ScallopCard>
      <Cloud className="lp-hc lp-hc--l" />
      <Cloud className="lp-hc lp-hc--r" />
      {gallery ? null : (
        <a className="lp-cue" href="#details" aria-label="To the details">
          <Field path="custom.cueLabel" value={customValue(content, "cueLabel")} fallback="Scroll" placeholder="" editor={E} />
          <i aria-hidden />
        </a>
      )}
    </header>
  );

  // ---------------------------------------------------------------- the cards
  const pieces: Record<string, (i: number) => ReactNode> = {
    portrait: (i) =>
      section(
        "portrait",
        i,
        <>
        <figure className="lp-portrait" data-reveal>
          <div className="lp-portrait__art">
            <span className="lp-ring lp-ring--back" aria-hidden />
            <div
              className={`lp-portrait__photo${starAt >= 0 ? " lp-portrait__photo--opens" : ""}`}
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
                <img src={photo.masterUrl} alt={photo.alt || name} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", ...photoFit(photo, 0.5, 0.4) }} />
              ) : (
                <div className="lp-portrait__stand" aria-hidden>
                  <img src={ART.sceneDome} alt="" decoding="async" loading="lazy" />
                </div>
              )}
              {!photo?.masterUrl ? photoHint() : null}
            </div>
            <span className="lp-ring lp-ring--front" aria-hidden />
            <Star className="lp-portrait__star lp-portrait__star--a" />
            <Star className="lp-portrait__star lp-portrait__star--b" v={3} />
          </div>
          <figcaption>
            <Field as="span" className="lp-kicker" path="custom.portraitKicker" value={customValue(content, "portraitKicker")} fallback="Our little prince" placeholder="" editor={E} />
            <Field as="span" className="lp-turning" path="custom.turningLine" value={customValue(content, "turningLine")} fallback="is turning" placeholder="" editor={E} />
            <span className="lp-one" style={bigWord.length > 5 ? ({ ["--lp-n" as string]: bigWord.length } as CSSProperties) : undefined}>
              <i aria-hidden />
              <Field path="custom.ageWord" value={customValue(content, "ageWord")} fallback={ageWord(age || 1).toUpperCase()} placeholder="" editor={E} />
              <i aria-hidden />
            </span>
          </figcaption>
        </figure>
        {snaps.length ? (
          <div className="lp-album" data-reveal>
            <Field as="p" className="lp-script lp-album__line" path="custom.albumLine" value={customValue(content, "albumLine")} fallback="Little moments" placeholder="" editor={E} />
            <div className={`lp-album__grid${snaps.length > 4 || snaps.length === 3 ? " lp-album__grid--three" : ""}`}>{snaps}</div>
            {birthdayPicker}
          </div>
        ) : null}
        </>,
        "portrait",
        undefined,
        <span className="lp-sc-stars lp-sc-stars--r" aria-hidden>
          <Star className="lp-tw lp-sc-stars__a" v={2} />
          <Star className="lp-tw lp-sc-stars__b" v={4} />
          <Star className="lp-tw lp-sc-stars__c" v={5} />
        </span>,
      ),
    details: (i) =>
      section(
        "details",
        i,
        <>
          {head(["detailsKicker", "Save the date"], ["detailsTitle", "The Celebration"])}
          {parts ? (
            <div className="lp-cal" data-reveal>
              <p className="lp-cal__month">{parts.month}</p>
              <div className="lp-cal__row">
                <span>{parts.weekday}</span>
                <b>{parts.day}</b>
                <span>{parts.year}</span>
              </div>
              {time ? <p className="lp-cal__time">{time}</p> : null}
            </div>
          ) : E ? (
            <p className="lp-small">Set your date in Event details.</p>
          ) : null}
          {venue || address || E ? (
            <div className="lp-venue" data-reveal>
              <p className="lp-kicker">The place</p>
              <Field as="p" className="lp-venue__name" path="primaryLocation.name" value={venue} placeholder="Venue" editor={E} />
              <Field as="p" className="lp-p" path="primaryLocation.addressLine" value={address} placeholder="Complete address" editor={E} multiline />
              {venue || address ? (
                <div className="lp-links">
                  <VenueLinks content={content} font="var(--lp-body)" color="var(--lp-ink)" align="center" size={15} />
                </div>
              ) : null}
            </div>
          ) : null}
          {vis.countdown !== false && content.eventDate && !over ? (
            <div className="lp-countwrap" data-reveal {...ed.section("countdown")}>
              <Field as="p" className="lp-kicker" path="custom.countLabel" value={customValue(content, "countLabel")} fallback="Until the big day" placeholder="" editor={E} />
              <Countdown iso={content.eventDate} live={page || E} prefix="lp" />
            </div>
          ) : vis.countdown === false ? (
            <HiddenSection k="countdown" label="Countdown" editor={E} />
          ) : null}
        </>,
        undefined,
        <Cloud className="lp-sc-cloud lp-sc-cloud--l" />,
      ),
    letter: () => (
      <section key="letter" className="lp-sec lp-sec--letter" {...ed.section("hostIntro")}>
        <div className="lp-notesky" aria-hidden>
          <img className="lp-notesky__wash" src={ART.wash} alt="" decoding="async" loading="lazy" />
          <CloudDrift />
        </div>
        <Planet which="b" className="lp-sec-planet" />
        {/* the letter itself: a sheet of writing paper, taped up in the sky */}
        <div className="lp-paper" data-reveal>
          <span className="lp-paper__tape" aria-hidden />
        <div className="lp-letter">
          <Field as="h2" className="lp-h2 lp-h2--sc" path="custom.letterTitle" value={customValue(content, "letterTitle")} fallback="A Note from Daddy & Mommy" placeholder="" editor={E} />
          {rule}
          <div className="lp-letter__body">
            {story.length ? (
              story.map((p, n) => <Field key={n} as="p" className="lp-letter__p" path={`story#${n}`} value={p} placeholder="" editor={E} multiline />)
            ) : (
              <Field as="p" className="lp-letter__p" path="story" value="" fallback={letterWords.split("\n\n")[0]} placeholder="" editor={E} multiline />
            )}
            {!story.length && !E ? <p className="lp-letter__p">{letterWords.split("\n\n")[1]}</p> : null}
          </div>
          <Field as="p" className="lp-script lp-sign" path="custom.letterSign" value={customValue(content, "letterSign")} fallback={"With love,\nDaddy & Mommy"} placeholder="" editor={E} />
        </div>
        </div>
      </section>
    ),
    dress: (i) =>
      section(
        "dress",
        i,
        <>
          {head(["dressKicker", "Dress code"], ["dressTitle", "What to Wear"])}
          <Field as="p" className="lp-p lp-p--lead" path="custom.dressCode" value={dress} placeholder="Comfortable and dreamy: soft blues, creams and sage. Little princes are welcome in capes and crowns!" editor={E} multiline data-reveal />
          <div className="lp-palette" data-reveal>
            {/* The colours guests are asked to wear, as stars: the host's motif colours, else the design's own. In the builder
                a tap on them opens the colour picker (Entourage & motif). */}
            <div className={`lp-palette__stars${E ? " lp-palette__stars--edit" : ""}`} {...ed.open("entourage")} title={E ? "Choose the suggested colours" : undefined}>
              {(swatches.length ? swatches : DEFAULT_SWATCHES).map((c, n) => (
                <TintStar key={`${c}${n}`} color={c} />
              ))}
            </div>
            <Field as="p" className="lp-kicker" path="custom.swatchLabel" value={customValue(content, "swatchLabel")} fallback="Suggested colours" placeholder="" editor={E} />
            {E ? (
              <p className="lp-small" {...ed.open("entourage")}>
                {swatches.length ? "Tap the stars to change the suggested colours." : "These are the design’s colours. Tap the stars to choose your own."}
              </p>
            ) : null}
          </div>
        </>,
        "dress",
        undefined,
        // him in his crown and cape (what the note asks for), standing on its top edge and waving
        <span className="lp-waver" style={{ backgroundImage: `url(${ART.wave})` }} aria-hidden />,
      ),
    schedule: (i) =>
      section(
        "schedule",
        i,
        <>
          {head(["programKicker", "The order of the day"], ["programTitle", "Our Programme"])}
          <ol className="lp-prog" {...ed.list("schedule")}>
            {schedule.map((s) => (
              <li key={s.id} {...ed.item(s.id)} data-reveal>
                <Star className="lp-prog__star" />
                <TimeField className="lp-prog__time" start={s.startTime} end={s.endTime} editor={E} />
                <Field as="b" className="lp-prog__what" path="label" value={s.label} placeholder="What’s happening" editor={E} />
                {s.description || E ? <Field as="p" className="lp-prog__note" path="description" value={s.description} placeholder="A note (optional)" editor={E} multiline /> : null}
              </li>
            ))}
          </ol>
          <AddItem list="schedule" label={schedule.length ? "Add to the programme" : "Add the programme"} editor={E} />
        </>,
        "schedule",
        undefined,
        // a little scatter of stars on the sheet's top left corner (on the paper, so it sits the same on every screen)
        <span className="lp-sc-stars" aria-hidden>
          <Star className="lp-tw lp-sc-stars__a" v={1} />
          <Star className="lp-tw lp-sc-stars__b" v={1} />
          <Star className="lp-tw lp-sc-stars__c" v={1} />
        </span>,
      ),
    registry: (i) =>
      section(
        "registry",
        i,
        <>
          {head(["giftKicker", "With gratitude"], ["giftTitle", "Gifts"])}
          <Field as="p" className="lp-p lp-p--lead" path="custom.giftNote" value={customValue(content, "giftNote")} fallback={content.cashGiftNote?.trim() || "Your presence is the best gift of all. Should you wish to give him something more, a gift towards his little treasure chest would be warmly received."} placeholder="" editor={E} multiline data-reveal />
          {content.registryLinks.length ? (
            <div className="lp-btns" data-reveal>
              {content.registryLinks.map((r) => (
                <a key={r.id} className="lp-btn lp-btn--line lp-btn--sm" href={r.url || undefined} target="_blank" rel="noopener noreferrer">
                  {r.storeName}
                </a>
              ))}
            </div>
          ) : null}
          {cash || E ? (
            giftsOpen || E ? (
              <div className="lp-cash" data-reveal ref={cashRef} tabIndex={-1}>
                <CashGifts content={{ ...content, cashGiftNote: "" }} editor={E} look={{ ink: "var(--lp-ink)", muted: "var(--lp-soft)", surface: "rgba(255,253,249,0.9)", line: "rgba(159,191,201,0.6)", bodyFont: "var(--lp-body)", displayFont: "var(--lp-display)", radius: 14 }} />
              </div>
            ) : (
              <div className="lp-btns" data-reveal>
                <button type="button" className="lp-btn lp-btn--line lp-btn--sm" onClick={() => setGiftsOpen(true)}>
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
          <div className="lp-faqs" {...ed.list("faqs")}>
            {faqs.map((f) => (
              <div key={f.id} className="lp-faq" {...ed.item(f.id)} data-reveal>
                <Field as="b" path="question" value={f.question} placeholder="A question" editor={E} />
                <Field as="p" className="lp-p" path="answer" value={f.answer} placeholder="The answer" editor={E} multiline />
              </div>
            ))}
          </div>
          <AddItem list="faqs" label="Add a question" editor={E} />
        </>,
        "faqs",
        <Cloud className="lp-sc-cloud lp-sc-cloud--l" />,
      ),
    rsvp: (i) =>
      section(
        "rsvp",
        i,
        over ? (
          <>
            {head(["rsvpKicker", "With thanks"], ["afterTitle", "Thank You"])}
            <p className="lp-p lp-p--lead">{customValue(content, "afterParty") || `Thank you for celebrating ${name ? `${name}’s` : "his"} ${nth} birthday with us.`}</p>
          </>
        ) : (
          <>
            {head(["rsvpKicker", "Kindly reply"], ["rsvpTitle", "Will You Join Us?"])}
            <div className="lp-replywrap" data-reveal>
              <RsvpCard content={content} editorPreview={E} name={name} />
            </div>
          </>
        ),
        over ? undefined : "rsvp",
        <Planet which="a" className="lp-sec-planet" />,
      ),
  };

  const hidden: Record<string, ReactNode> = {
    portrait: vis.portrait === false ? <HiddenSection key="h-portrait" k="portrait" label="His photo" editor={E} /> : null,
    letter: vis.hostIntro === false ? <HiddenSection key="h-letter" k="hostIntro" label="A note from Daddy & Mommy" editor={E} /> : null,
    dress: vis.dress === false ? <HiddenSection key="h-dress" k="dress" label="What to wear" editor={E} /> : null,
    schedule: vis.schedule === false ? <HiddenSection key="h-schedule" k="schedule" label="The programme" editor={E} /> : null,
    registry: vis.registry === false ? <HiddenSection key="h-registry" k="registry" label="Gifts" editor={E} /> : null,
    faqs: vis.faqs === false ? <HiddenSection key="h-faqs" k="faqs" label="Good to know" editor={E} /> : null,
    rsvp: vis.rsvp === false && !over ? <HiddenSection key="h-rsvp" k="rsvp" label="RSVP" editor={E} /> : null,
  };

  // ---------------------------------------------------------------- the end: the moon and the rose again
  const ending = gallery ? null : (
    <footer className="lp-end">
      <div className="lp-end__sky" aria-hidden>
        <Star className="lp-tw lp-e1" />
        <Star className="lp-tw lp-e2" v={2} />
        <Star className="lp-tw lp-e3" v={4} />
        <Star className="lp-tw lp-e4" v={5} />
        <Cloud className="lp-end__cloud lp-end__cloud--l" />
        <Cloud className="lp-end__cloud lp-end__cloud--r" />
      </div>
      <div className="lp-end__words" data-reveal>
        <Field as="p" className="lp-script lp-end__line" path="custom.closingLine" value={customValue(content, "closingLine")} fallback="Thank you for being part of his little world" placeholder="" editor={E} />
        <Field as="p" className="lp-p" path="custom.closingNote" value={customValue(content, "closingNote")} fallback={`Your love and wishes make his ${nth} trip around the sun all the more magical.`} placeholder="" editor={E} multiline />
        <Field as="p" className="lp-sc lp-end__sign" path="custom.closingSign" value={customValue(content, "closingSign")} fallback={name ? `With love, ${name}` : "With love"} placeholder="" editor={E} />
      </div>
      {/* the moon's crest, the rose under its glass dome on top */}
      <img className="lp-moonflower" src={ART.moonFlower} alt="" aria-hidden decoding="async" loading="lazy" />
      {credit.show ? (
        <div className="lp-end__maker">
          <p className="lp-maker">
            <CreditLine makeYourOwn={false} linkStyle={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: 3 }} />
          </p>
        </div>
      ) : null}
    </footer>
  );

  const site = (
    <div ref={rootRef} className={cls} style={vars}>
      <style>{desk ? deskCss(desk) : LP_CSS}</style>
      <div className="lp-col">
        {phase !== "open" ? (
          // a button only while it waits for the tap: after, it's the scene the guest scrolls past, and a
          // "Tap to begin" stop left in the tab order (and read out) went nowhere
          <div className="lp-cover" {...(phase === "sealed" ? { role: "button", tabIndex: 0, "aria-label": openLabel } : {})}>
            {/* The prelude: on blank paper a star draws itself; a pale blue wash spreads out behind
                it, soft yellow lights drift in, and more stars sketch themselves in. The camera
                pushes in: the depth layers grow at different rates, the nearest stars slide out of
                focus, and the child on his moon (9.svg) comes out of the blur in the middle. */}
            <div className="lp-pre" aria-hidden>
              {(["far", "mid", "scene", "near"] as const).map((depth) => (
                <div key={depth} className={`lp-cam lp-cam--${depth}`}>
                  {depth === "far" ? (
                    <>
                      <img className="lp-pre__wash" src={ART.wash} alt="" decoding="async" />
                      <span className="lp-pre__blob lp-pre__blob--1" />
                      <span className="lp-pre__blob lp-pre__blob--2" />
                      <span className="lp-pre__blob lp-pre__blob--3" />
                      <span className="lp-pre__blob lp-pre__blob--4" />
                      <span className="lp-pre__blob lp-pre__blob--5" />
                    </>
                  ) : null}
                  {depth === "scene" ? <ChildOnMoon className="lp-child--cover" /> : null}
                  {PRE_MOONS.filter((m) => m.depth === depth).map((m, i) => (
                    <img key={i} className="lp-pre__moon" src={m.src} alt="" decoding="async" style={m.style} />
                  ))}
                  {PRE_STARS.filter((s) => s.depth === depth).map((s, i) => (
                    <SketchStar key={i} className="lp-pre__star" v={s.v} style={s.style} />
                  ))}
                </div>
              ))}
            </div>
            {/* After the tap: the sky opens light blue, stars and a ringed planet drifting by. In the
                page from the start (unseen) so its pictures are loaded by the tap; so are the flock's
                and his, below. */}
            <div className="lp-fly" aria-hidden>
              <img className="lp-fly__wash" src={ART.wash} alt="" decoding="async" />
              {([false, true] as const).map((near) => (
                <div key={String(near)} className={`lp-fly__sky lp-fly__sky--${near ? "near" : "far"}`}>
                  {near ? null : (
                    <span className="lp-ringed">
                      <svg className="lp-ringed__ring lp-ringed__ring--back" viewBox="0 0 100 40" aria-hidden>
                        <path d="M4 22 A46 13 0 0 1 96 18" />
                      </svg>
                      <img src={ART.planetA} alt="" decoding="async" />
                      <svg className="lp-ringed__ring" viewBox="0 0 100 40" aria-hidden>
                        <path d="M96 18 A46 13 0 0 1 4 22" />
                      </svg>
                    </span>
                  )}
                  {FLY_STARS.filter((s) => !!s.near === near).map((s, i) => (
                    <img key={i} className="lp-fly__star" src={ART.stars[s.v - 1]} alt="" decoding="async" style={{ ...s.style, animationDelay: `${-i * 0.7}s` }} />
                  ))}
                </div>
              ))}
            </div>
            {/* the camera on him: close at first, then it pulls back and the flock comes into view
                (the birds grow smaller with the zoom, as everything in the shot does) */}
            <div className="lp-shot" aria-hidden>
              {/* the flock that flies with him (behind him and softly out of focus, so he stays the one we watch) */}
              <div className="lp-flock">
                {FLOCK.map((b, i) => (
                  <span key={i} className="lp-bird lp-bird--flock" style={b} />
                ))}
              </div>
              {/* he soars up through it, carried by his seven birds, their wings beating (a twelve-frame strip) */}
              <div className="lp-fly__prince">
                <span className="lp-fly__img" />
              </div>
            </div>
            {/* the plane scene's sky: clouds streaming past, the deep haze, far and middle ones behind it... */}
            <div className="lp-sky3" aria-hidden>
              {(["deep","far","mid"] as const).map((l) => (
                <div key={l} className={`lp-sky3__pan lp-sky3__pan--${l}`}>
                  {SKY3[l].map((c, i) => (
                    <img
                      key={i}
                      className={`lp-sky3__c${c.f ? " lp-sky3__c--flip" : ""}`}
                      src={c.b >= 4 ? ART.cloudBlur : ART.cloudSoft}
                      alt=""
                      decoding="async"
                      style={{ ["--y" as string]: `${c.y}%`, ["--w" as string]: `calc(${c.b >= 4 ? c.w * BLUR_PAD : c.w} * var(--lp-vmax))`, ["--o" as string]: c.o, ["--b" as string]: `${c.b >= 4 ? 0 : c.b}px`, ["--d" as string]: `${c.d}s`, ["--ph" as string]: c.ph }}
                    />
                  ))}
                </div>
              ))}
            </div>
            {/* the sky fades to cloud-white at the foot of the scene, into the bank below it */}
            <div className="lp-fog" aria-hidden />
            {/* then the plane: him and the fox fly in from the right, propeller turning, and the
                invitation's words come up on the sky around them; it waits there for the guest to
                scroll on, and as they do it all goes up and away */}
            <div className="lp-scene3">
              <div className="lp-scene3__words">
                <p aria-hidden className="lp-s3 lp-s3--intro" style={{ ["--i" as string]: 0 }}>{customValue(content, "introLine") || "From a little planet far away,\nour little prince arrived!"}</p>
                <p aria-hidden className="lp-s3 lp-s3--join" style={{ ["--i" as string]: 1 }}>{customValue(content, "inviteLine") || `Join us as we celebrate\nthe ${nth} birthday of`}</p>
                {name ? <p aria-hidden className="lp-s3 lp-s3--name" style={{ ["--i" as string]: 2 }}>{name}</p> : null}
                {when ? (
                  <p aria-hidden className="lp-s3 lp-s3--when" style={{ ["--i" as string]: 3 }}>
                    {customValue(content, "dateLine") || !cardDate ? (
                      when
                    ) : (
                      <>
                        <span className="lp-nw">{cardDate.date}</span>
                        {cardDate.time ? (
                          <>
                            {" "}
                            <span className="lp-nw">| {cardDate.time}</span>
                          </>
                        ) : null}
                      </>
                    )}
                  </p>
                ) : null}
                {customValue(content, "placeLine") || venue ? (
                  <p aria-hidden className="lp-s3 lp-s3--place" style={{ ["--i" as string]: 4 }}>{customValue(content, "placeLine") || venue}</p>
                ) : null}
                {/* the way there, one tap away */}
                {sceneMap ? (
                  <a className="lp-s3__map" style={{ ["--i" as string]: 5 }} href={sceneMap} target="_blank" rel="noopener noreferrer">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
                      <circle cx="12" cy="10" r="2.4" />
                    </svg>
                    Open in Google Maps
                  </a>
                ) : null}
                {/* and how long until the party, ticking */}
                {vis.countdown !== false && content.eventDate && !over ? (
                  <div className="lp-s3__count" style={{ ["--i" as string]: 6 }}>
                    <p className="lp-kicker" aria-hidden>{customValue(content, "countLabel") || "Until the big day"}</p>
                    <Countdown iso={content.eventDate} live={page} prefix="lp" />
                  </div>
                ) : null}
              </div>
              <div className="lp-plane">
                <span className="lp-plane__img" />
              </div>
            </div>
            {/* ...and the near ones, big and blurred, passing low in front of the plane */}
            <div className="lp-sky3 lp-sky3--front" aria-hidden>
              {(["near"] as const).map((l) => (
                <div key={l} className={`lp-sky3__pan lp-sky3__pan--${l}`}>
                  {SKY3[l].map((c, i) => (
                    <img
                      key={i}
                      className={`lp-sky3__c${c.f ? " lp-sky3__c--flip" : ""}`}
                      src={c.b >= 4 ? ART.cloudBlur : ART.cloudSoft}
                      alt=""
                      decoding="async"
                      style={{ ["--y" as string]: `${c.y}%`, ["--w" as string]: `calc(${c.b >= 4 ? c.w * BLUR_PAD : c.w} * var(--lp-vmax))`, ["--o" as string]: c.o, ["--b" as string]: `${c.b >= 4 ? 0 : c.b}px`, ["--d" as string]: `${c.d}s`, ["--ph" as string]: c.ph }}
                    />
                  ))}
                </div>
              ))}
            </div>
            {/* once it's all there: scroll on (above the near clouds, sliding away with the scene) */}
            <div className="lp-scene3__more">
              <span>Scroll down</span>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M6 9l6 6 6-6" />
              </svg>
            </div>
            {/* the swoop: up out of the lower foreground at the left, away to the upper right, as the camera zooms in on him */}
            <div className="lp-swoop" aria-hidden>
              {SWOOP.map((b, i) => (
                <span key={i} className="lp-bird lp-bird--swoop" style={b} />
              ))}
            </div>
            <p className="lp-cover__go">{openLabel}</p>
          </div>
        ) : null}
        {/* the cloud transition the guest scrolls up through after the plane scene */}
        {phase !== "open" ? (
          <div className="lp-veil" aria-hidden>
            {(["back", "near"] as const).map((l) => (
              <div key={l} className={`lp-veil__layer lp-veil__layer--${l}`}>
                {l === "back" ? <span className="lp-veil__fill" /> : null}
                {VEIL[l].map((v, i) => (
                  <img
                    key={i}
                    className={`lp-veil__c${v.f ? " lp-veil__c--flip" : ""}`}
                    src={(v.b ?? 0) >= 4 ? ART.cloudBlur : ART.cloudSoft}
                    alt=""
                    decoding="async"
                    style={{ ["--x" as string]: `calc(${v.x} * var(--lp-vw))`, ["--y" as string]: `calc(${v.y} * var(--lp-sh, 1svh))`, ["--w" as string]: `calc(${(v.b ?? 0) >= 4 ? v.w * BLUR_PAD : v.w} * var(--lp-vmax))`, ["--r" as string]: `${v.r ?? 0}deg` }}
                  />
                ))}
              </div>
            ))}
          </div>
        ) : null}
        {hero}
        {/* on the opening's way: the scroll the plane scene and the clouds run on (the first card's
            words are in the plane scene, so the card itself is kept only for screen readers) */}
        {boot && !gallery ? (
          <div className="lp-runway" aria-hidden>
            {/* under the plane scene, the same pale sky its foot fades into, until the cloud wall is up */}
            <div className="lp-bank" />
          </div>
        ) : null}
        {gallery ? null : (
          <main className="lp-main">
            {order.map((k, i) =>
              CLOUDY.has(k) ? null : (
                <div key={k} className="lp-slot">
                  {pieces[k](i)}
                </div>
              ),
            )}
            {/* what to wear through the reply card, up in the clouds (they come last, in this order) */}
            {order.some((k) => CLOUDY.has(k)) ? (
              <div className="lp-cloudland">
                <div className="lp-cloudland__wash" aria-hidden>
                  <img src={ART.wash} alt="" decoding="async" loading="lazy" />
                </div>
                {order.map((k, i) =>
                  CLOUDY.has(k) ? (
                    <div key={k} className="lp-slot">
                      {pieces[k](i)}
                    </div>
                  ) : null,
                )}
              </div>
            ) : null}
            {(["letter", "portrait", "dress", "schedule", "registry", "faqs", "rsvp"] as const).map((k) => (order.includes(k) ? null : hidden[k]))}
          </main>
        )}
        {ending}
      </div>
      {viewing !== null && views[viewing] ? <PhotoViewer items={views} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} scroller={scrollRef} style={VIEWER_LOOK} /> : null}
    </div>
  );
  if (!framed) return site;

  // On a computer: the phone on the right (the page scrolls inside it), the words and the QR code on
  // the left. A scroll over the left side still scrolls the phone. The phone's frame is always there
  // on the published page and the design preview, just switched off (display: contents) on a phone,
  // so a window crossing the line (resized, devtools docked) doesn't rebuild the page under the guest
  // and lose where its scroll-run scenes were.
  return (
    <div
      className={desk ? "lp-desk" : "lp-desk lp-desk--off"}
      style={desk ? { ["--lp-ph" as string]: `${desk}px`, ["--lp-pw" as string]: `${Math.round((desk * 402) / 874)}px` } : undefined}
      onWheel={(e) => {
        const box = desk ? scrollRef.current : null;
        if (box && !box.contains(e.target as Node)) box.scrollBy({ top: e.deltaY });
      }}
    >
      <style>{LP_DESK_CSS}</style>
      {desk ? (
        <aside className="lp-desk__aside">
          {/* the sample is titled with the design; a client's own invitation with his name */}
          {demo || name ? <p className="lp-desk__name">{demo ? "Little Prince" : name}</p> : null}
          {demo ? (
            // the sample, for someone choosing a design: its line from the collections page and the way to
            // ask for it, then the QR code beside its words
            <>
              <p className="lp-desk__d">A watercolour storybook for a birthday up among the stars, at any age.</p>
              <a className="lp-desk__cta" href={inquiryLink({ service: "website", design: "semi-custom", collection: "Little Prince", occasion: "birthday" })}>
                Have us make this
              </a>
              <div className="lp-desk__scan">
                {qr ? <img src={qr} alt="QR code that opens this invitation" /> : null}
                <div>
                  <p className="lp-desk__k">Best opened on your phone</p>
                  <p className="lp-desk__t">Scan the code with your camera, or explore it right here.</p>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="lp-desk__k">Best opened on your phone</p>
              <p className="lp-desk__t">This invitation is made for a phone. Scan the code with your camera to open it there, or explore it right here.</p>
              {qr ? <img src={qr} alt="QR code that opens this invitation" /> : null}
            </>
          )}
        </aside>
      ) : null}
      <div className="lp-desk__phone">
        <div ref={scrollRef} className="lp-desk__scroll">
          {site}
        </div>
      </div>
    </div>
  );
}

// The computer's view (above): the sky round the phone, and the phone itself. Its transform makes it
// the frame the cover and the cloud wall (position: fixed, styles.ts) fill, as a phone's screen is
// on a phone; it doesn't scroll itself, so they stay put while the page scrolls inside it.
const LP_DESK_CSS = `
.lp-desk{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;gap:clamp(48px,8vw,140px);padding:0 24px;
  background:linear-gradient(180deg,#f3f8fb 0,#ecf4f8 40%,#e8f2f7 100%);color:#4f6b79;}
.lp-desk__aside{max-width:340px;text-align:left;}
.lp-desk__name{margin:0 0 18px;font:400 64px/1.05 "Great Vibes","Snell Roundhand",cursive;color:#6c91a3;}
.lp-desk__k{margin:0;font:600 13px/1.8 "Cormorant SC","Cormorant Garamond",Georgia,serif;letter-spacing:.28em;color:#5d8194;}
.lp-desk__t{margin:14px 0 26px;font:500 18px/1.6 "Cormorant Garamond",Georgia,serif;}
.lp-desk__aside img{display:block;width:148px;height:148px;}
.lp-desk__d{margin:-6px 0 22px;font:500 22px/1.12 "Cormorant Garamond",Georgia,serif;text-wrap:balance;}
.lp-desk__cta{display:inline-block;padding:12px 26px;border-radius:999px;background:#4f7589;color:#fff;font:600 18px/1.2 "Cormorant Garamond",Georgia,serif;text-decoration:none;box-shadow:0 12px 30px -12px rgba(79,117,137,.6);transition:transform .2s ease,background-color .2s ease;}
@media (hover:hover){.lp-desk__cta:hover{background:#416476;}}
@media (hover:hover) and (prefers-reduced-motion:no-preference){.lp-desk__cta:hover{transform:translateY(-1px);}}
.lp-desk__cta:focus-visible{outline:2px solid #4f7589;outline-offset:3px;}
.lp-desk__scan{display:flex;align-items:center;gap:18px;margin-top:32px;padding-top:28px;border-top:1px solid rgba(108,145,163,.28);}
.lp-desk__scan img{flex:none;width:112px;height:112px;}
.lp-desk__scan .lp-desk__k{font:600 19px/1.25 "Cormorant Garamond",Georgia,serif;letter-spacing:0;}
.lp-desk__scan .lp-desk__t{margin:4px 0 0;font-size:17px;line-height:1.12;}
.lp-desk__phone{position:relative;flex:none;width:var(--lp-pw);height:var(--lp-ph);overflow:hidden;transform:translateZ(0);border-radius:44px;
  background:#ecf4f8;box-shadow:0 0 0 1px rgba(108,145,163,.2),0 30px 80px -30px rgba(58,87,103,.4);}
.lp-desk__scroll{position:absolute;inset:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;scroll-timeline:--lp-page block;}
.lp-desk__scroll::-webkit-scrollbar{display:none;}
/* on a phone: no frame at all, the page is the page */
.lp-desk--off,.lp-desk--off .lp-desk__phone,.lp-desk--off .lp-desk__scroll{display:contents;}
`;
