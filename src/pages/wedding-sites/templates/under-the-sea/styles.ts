// Under the Sea's stylesheet. Sizes go by the page's column (--us-vw, a hundredth of it: on a phone, of the
// screen) and the screen's height (--us-sh; the phone's own height on a computer), never by the window.
import { CLIMB, CLIMB_EASE, RISE } from "./swim";

const svg = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
/** the surface: water with a darker crest of uneven thickness along it */
const wave = (fill: string, crest: string) =>
  svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 40" preserveAspectRatio="none"><path d="M0 16C20 16 30 4 60 4S100 26 120 26 150 4 180 4 220 16 240 16V40H0Z" fill="${crest}"/><path d="M0 19C20 23 34 15 60 13S100 29 120 29 154 15 180 13 220 15 240 19V40H0Z" fill="${fill}"/></svg>`);
// a sheet's wavy top edge, and its foot
const EDGE = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 12" preserveAspectRatio="none"><path d="M0 6C8 6 8 1 16 1S32 11 40 11 44 6 48 6V12H0Z"/></svg>`);
const FOOT = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 12" preserveAspectRatio="none"><path d="M0 6C8 6 8 1 16 1S32 11 40 11 44 6 48 6V0H0Z"/></svg>`);

/** specks in the water */
const SPECKS = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520"><g fill="#fff" fill-opacity=".28"><circle cx="60" cy="40" r="1.8"/><circle cx="330" cy="150" r="2.2"/><circle cx="150" cy="230" r="1.6"/><circle cx="36" cy="290" r="2.2"/><circle cx="280" cy="400" r="1.8"/><circle cx="120" cy="470" r="2.2"/><circle cx="376" cy="490" r="1.6"/></g></svg>`);
/** a current: long soft bands with light running along them; its two ends meet, so it can go round for ever */
const CURRENT = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 140" preserveAspectRatio="none"><path d="M0 60C60 30 130 34 200 60S340 90 400 60v26C340 112 270 104 200 84S60 62 0 86z" fill="#0d4f74" fill-opacity=".11"/><path d="M0 104C70 88 120 116 200 108S330 84 400 104v9C330 96 280 118 200 119S70 100 0 113z" fill="#fff" fill-opacity=".14"/><g fill="none" stroke="#fff" stroke-linecap="round" stroke-width="2.6"><path d="M34 44q28-12 58-6M112 40q12 1 22 5M236 66q30 14 66 12M318 77q12-1 20-5" stroke-opacity=".42"/><path d="M150 96q26 6 54 4M52 98q14-3 28 0" stroke-opacity=".3"/></g></svg>`);

/** the purple fish's wander over the program: a figure of eight, nose the way it goes, a quick turn at either end.
 *  Two sets of steps on one clock: where it is (.us-roam), and how it's turned (its drawing). */
const ROAM = Array.from({ length: 73 }, (_, n) => {
  const a = (n / 72) * 2 * Math.PI, dx = -Math.sin(a) * 39, dy = Math.cos(2 * a) * 20;
  const turn = Math.max(-1, Math.min(1, dx / 9));
  const nose = Math.max(-17, Math.min(17, (Math.atan2(dy, Math.abs(dx) + 6) * 180) / Math.PI)) * turn;
  const at = `${((n / 72) * 100).toFixed(2)}%`;
  return [
    `${at}{translate:calc(${(39 * Math.cos(a) - 31).toFixed(2)} * var(--us-vw)) calc(${(10 * Math.sin(2 * a) - 9).toFixed(2)} * var(--us-vw))}`,
    `${at}{rotate:${nose.toFixed(1)}deg;scale:${(Math.abs(turn) < 0.12 ? 0.12 : turn).toFixed(2)} 1}`,
  ];
});
/** a jellyfish's way up: from under the screen to over it, wandering from side to side and leaning into it */
const JELLY = Array.from({ length: 25 }, (_, n) => {
  const t = n / 24, a = t * 4 * Math.PI;
  return `${(t * 100).toFixed(2)}%{transform:translate(calc(${(-5 * Math.sin(a)).toFixed(2)} * var(--us-vw)),calc(${(4 - 148 * t).toFixed(1)} * var(--us-sh))) rotate(${(-9 * Math.cos(a)).toFixed(1)}deg)}`;
}).join("");
/** the letter's torn sides: a strip of paper with a wandering edge, left and right (different lengths, so they never match up) */
const TORN = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 260"><path d="M12 0H4C2 14 6 24 5 38S1 58 3 72l4 5-4 6c-2 18 3 30 2 46s-4 22-2 38 5 20 3 34l-4 7 3 6c2 16-3 30-1 46H12z"/></svg>`);
const TORN_R = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 220"><path d="M0 0h8c3 16-2 26 0 42s3 22 1 34l-5 6 5 5c2 18-2 28-1 44s4 24 2 40-3 30-2 49H0z"/></svg>`);

/** the logbook's binding: a hole and a loop of rope, over and over */


export const US_CSS = `
.us-root{
  --us-ink:#1b4a60;--us-soft:#476a80;--us-blue:#1f86a3;--us-blue-dp:#1b4a60;--us-coral:#b8443c;--us-coral-dp:#a43a33;--us-line:#a3d2e6;--us-cream:#fffdf8;
  /* the water just under the surface: the painted scene's own, along its top edge */
  --us-top:#96d4e5;
  --us-display:"Caprasimo",Georgia,serif;--us-body:"Nunito",system-ui,sans-serif;--us-sc:var(--us-body);--us-script:var(--us-display);
  --us-w:min(100vw,430px);--us-vw:calc(var(--us-w) / 100);--us-sh:1svh;
  position:relative;overflow-x:clip;color:var(--us-ink);background:#d9f4fd;
  font-family:var(--us-body);font-weight:500;font-size:16.5px;line-height:1.32;-webkit-font-smoothing:antialiased;font-synthesis:none;
}
.us-root *,.us-root *::before,.us-root *::after{box-sizing:border-box;}
.us-root img{display:block;max-width:none;}
/* the column; the bubbles stay with the screen while the water scrolls */
.us-col{position:relative;width:var(--us-w);margin:0 auto;overflow-x:clip;background:#96d4e5;box-shadow:0 0 48px rgba(20,60,110,.2);}
.us-scene{position:sticky;top:0;height:calc(100 * var(--us-sh));margin-bottom:calc(-100 * var(--us-sh));overflow:hidden;pointer-events:none;}
.us-deep{position:relative;background:var(--us-top);}
/* the painted scene: it stays still behind the sheets while the page scrolls */
.us-paint img,.us-paint canvas,.us-paint svg{position:absolute;inset:0;display:block;width:100%;height:100%;}
.us-root .us-paint img,.us-paint canvas{object-fit:cover;object-position:50% 100%;}
.us-motion .us-weed{transform-origin:0 0;animation:us-weed 4.4s ease-in-out infinite alternate;}
@keyframes us-weed{from{transform:rotate(-1.15deg)}to{transform:rotate(1.15deg)}}
.us-scene__img{position:absolute;inset:0;-webkit-mask:linear-gradient(transparent,#000 13%);mask:linear-gradient(transparent,#000 13%);}
/* specks in the water, and currents running through it, each at its own speed and way */
.us-world::after{content:"";position:absolute;inset:0;pointer-events:none;background:${SPECKS} 0 0/100% auto repeat-y;opacity:.35;}
.us-currents{position:absolute;inset:0;overflow:hidden;pointer-events:none;}
.us-currents i{position:absolute;left:0;width:calc(200 * var(--us-vw));height:calc(35 * var(--us-vw));background:${CURRENT} 0 0/calc(100 * var(--us-vw)) 100% repeat-x;}
.us-motion .us-currents i{animation:us-current linear infinite;}
@keyframes us-current{0%{transform:none}25%{transform:translate(calc(-25 * var(--us-vw)),calc(2.4 * var(--us-vw)))}50%{transform:translateX(calc(-50 * var(--us-vw)))}75%{transform:translate(calc(-75 * var(--us-vw)),calc(-2.4 * var(--us-vw)))}100%{transform:translateX(calc(-100 * var(--us-vw)))}}
.us-gallery .us-col{box-shadow:none;}

/* ---------- type */
.us-kicker{margin:0;font:800 14px/1.35 var(--us-body);letter-spacing:.01em;color:var(--us-coral);}
/* one set of sizes for every section: its small line 14, its heading, what's in a list 16, its words 14 */
.us-h2{margin:.12em 0 0;font:400 clamp(22px,calc(7.4 * var(--us-vw)),32px)/1.08 var(--us-display);color:var(--us-blue-dp);text-wrap:balance;}
.us-p{margin:0;white-space:pre-line;text-wrap:pretty;}
.us-p--lead{font-size:14px;line-height:1.3;text-wrap:balance;}
.us-small{margin:10px 0 0;font-size:14px;line-height:1.3;color:var(--us-soft);}
.us-head{margin:0 0 24px;}
.us-rule{display:block;width:104px;height:9px;margin:12px auto 0;overflow:visible;}
.us-rule path{fill:none;stroke:#4a7468;stroke-width:2.6;stroke-linecap:round;}

/* ---------- buttons */
.us-btn{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:2px 28px 0;border:0;border-radius:999px;background:var(--us-coral);color:#fff;
  font:400 17px/1.1 var(--us-display);text-decoration:none;cursor:pointer;transition:transform .2s ease,background .2s ease;-webkit-tap-highlight-color:transparent;}
.us-btn:hover{background:var(--us-coral-dp);transform:translateY(-1px);}
.us-btn:active{transform:translateY(1px);}
.us-btn:focus-visible,.us-choice:focus-visible,.us-n:focus-visible{outline:3px solid var(--us-blue-dp) !important;outline-offset:3px;}
.us-btn:disabled{opacity:.6;cursor:default;transform:none;}
.us-btn--line{background:#fff;color:var(--us-blue-dp);box-shadow:inset 0 0 0 1.5px var(--us-line);}
.us-btn--line:hover{background:#eef8fa;}
.us-btn--sm{min-height:44px;padding:2px 22px 0;font-size:16px;}
.us-btns{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:20px;}

/* the color buttons (the builder and the sample only): small to look at, still a full finger to tap */
.us-root.us-rose{--us-coral:#c2376b;--us-coral-dp:#a82c5a;}
.us-pick{display:inline-flex;gap:1px;margin-top:16px;padding:2px;border-radius:999px;background:rgba(255,253,248,.94);box-shadow:inset 0 0 0 1px rgba(27,74,96,.16);}
.us-pick button{position:relative;display:flex;align-items:center;gap:4px;min-height:20px;padding:0 8px 0 6px;border:0;border-radius:999px;background:none;color:#1b4a60;font:700 11px/1 var(--us-body);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color .2s ease;}
.us-pick button::after{content:"";position:absolute;inset:-12px 0;}
.us-pick i{width:8px;height:8px;border-radius:50%;box-shadow:0 0 0 1px #fff;}
.us-pick button[aria-pressed="true"]{background:#1b4a60;color:#fff;}
.us-pick button:focus-visible{outline:2px solid #1b4a60;outline-offset:2px;}
.us-pick--cover{position:fixed;z-index:61;left:50%;top:calc(2.4 * var(--us-sh));translate:-50% 0;margin:0;}

/* ---------- the life in the water */
.us-a{position:absolute;display:block;pointer-events:none;}
.us-a>svg{display:block;width:100%;height:auto;overflow:visible;}
.us-motion .us-a--bob>svg{animation:us-bob 5s ease-in-out infinite alternate;}
.us-motion .us-a--swim>svg{animation:us-swim 6.5s ease-in-out infinite alternate;}
.us-motion .us-a--sway>svg{transform-origin:50% 100%;animation:us-sway 5.5s ease-in-out infinite alternate;}
/* a jellyfish: up as its bell squeezes (us-p-bell keeps the same time), then a slow sink */
.us-motion .us-a--pulse>svg{animation:us-pulse 2.3s ease-in-out infinite;}
@keyframes us-pulse{0%,100%{transform:translateY(5%) rotate(-1.5deg)}50%{transform:translateY(-9%) rotate(1.5deg)}}
.us-jelly{top:100%;transform:translateY(calc(-92 * var(--us-sh)));}
.us-jelly .us-a{position:relative;}
.us-motion .us-jelly{animation:us-jelly-up 28s linear infinite;}
@keyframes us-jelly-up{${JELLY}}
/* the ray glides the way it faces */
.us-motion .us-a--glide{animation:us-glide 9s ease-in-out infinite alternate;}
@keyframes us-glide{from{translate:calc(-5 * var(--us-vw)) calc(2.5 * var(--us-vw));}to{translate:calc(6 * var(--us-vw)) calc(-2.5 * var(--us-vw));}}
/* the two under the countdown swim right across, turn round out of sight and come back the other way */
.us-motion .us-hero__fish--r{animation:us-fish-r 24s linear infinite;}
.us-motion .us-hero__fish--l{animation:us-fish-l 29s linear infinite;}
/* in the opening they swim in as the guest comes up */
.us-motion.us-boot .us-hero__fish--r{animation:us-fish-in-r ${CLIMB}s linear both,us-fish-r 24s linear ${CLIMB}s infinite;}
.us-motion.us-boot .us-hero__fish--l{animation:us-fish-in-l ${CLIMB}s linear both,us-fish-l 29s linear ${CLIMB}s infinite;}
@keyframes us-fish-in-r{from{transform:translateX(calc(${(-10.16 * CLIMB).toFixed(1)} * var(--us-vw)))}to{transform:none}}
@keyframes us-fish-in-l{from{transform:translateX(calc(${(8.07 * CLIMB).toFixed(1)} * var(--us-vw)))}to{transform:none}}
.us-motion .us-hero__fish .us-p--tail{animation-duration:.3s;}
.us-motion .us-hero__fish>svg{animation:us-fish-wave 1.9s ease-in-out infinite alternate;}
.us-motion .us-hero__fish--l>svg{animation-duration:2.3s;}
@keyframes us-fish-r{36.9%{transform:translateX(calc(90 * var(--us-vw)))}36.91%{transform:translate(calc(90 * var(--us-vw)),calc(1.5 * var(--us-vw))) scaleX(-1)}86.9%{transform:translate(calc(-32 * var(--us-vw)),calc(1.5 * var(--us-vw))) scaleX(-1)}86.91%{transform:translateX(calc(-32 * var(--us-vw)))}}
@keyframes us-fish-l{39.3%{transform:translateX(calc(-92 * var(--us-vw)))}39.31%{transform:translate(calc(-92 * var(--us-vw)),calc(-2 * var(--us-vw))) scaleX(-1)}89.3%{transform:translate(calc(25 * var(--us-vw)),calc(-2 * var(--us-vw))) scaleX(-1)}89.31%{transform:translateX(calc(25 * var(--us-vw)))}}
@keyframes us-fish-wave{from{transform:translateY(9%) rotate(4deg)}to{transform:translateY(-11%) rotate(-5deg)}}
/* the seahorse: upright, up on a flutter and down again, nodding, its tail curling and letting go */
.us-motion .us-a--hover{animation:us-hover-x 7.4s ease-in-out infinite alternate;}
.us-motion .us-a--hover>svg{animation:us-hover 3.4s ease-in-out infinite;transform-origin:55% 40%;}
@keyframes us-hover-x{from{translate:-22% 0}to{translate:30% 0}}
/* the one over the letter swims the way it faces: in from the right, right across, out on the left, and round again */
.us-motion .us-horse{animation:us-horse 22s linear -5s infinite;}
@keyframes us-horse{from{translate:calc(92 * var(--us-vw)) 0}to{translate:calc(-34 * var(--us-vw)) 0}}
/* over the program, one wanders about (ROAM) */
.us-motion .us-roam{animation:us-roam 24s linear -3s infinite;}
.us-motion .us-roam>svg{animation:us-roam-turn 24s linear -3s infinite;}
.us-motion .us-roam .us-p--tail{animation-duration:.3s;}
@keyframes us-roam{${ROAM.map((s) => s[0]).join("")}}
@keyframes us-roam-turn{${ROAM.map((s) => s[1]).join("")}}
/* over the reply: the octopus jets up and lets itself sink, this side and that; the urchin tumbles across and back; the
   clam swims the way they do, clapping its shell */
.us-motion .us-jet{animation:us-jet 11s ease-in-out infinite;}
@keyframes us-jet{0%,100%{translate:0 calc(5 * var(--us-vw));rotate:0deg}14%{translate:calc(-15 * var(--us-vw)) calc(-6 * var(--us-vw));rotate:-13deg}32%{translate:calc(-20 * var(--us-vw)) calc(3 * var(--us-vw));rotate:4deg}46%{translate:calc(-2 * var(--us-vw)) calc(-7 * var(--us-vw));rotate:12deg}64%{translate:calc(9 * var(--us-vw)) calc(-4 * var(--us-vw));rotate:10deg}82%{translate:calc(7 * var(--us-vw)) calc(4 * var(--us-vw));rotate:-6deg}}
.us-motion .us-urchin-go{animation:us-urchin-go 13s linear infinite;}
.us-motion .us-urchin-go>svg{animation:us-urchin-turn 13s ease-in-out infinite;}
@keyframes us-urchin-go{${Array.from({ length: 41 }, (_, n) => `${n * 2.5}%{translate:calc(${(23 - 23 * Math.cos((n / 40) * 2 * Math.PI)).toFixed(2)} * var(--us-vw)) calc(${(-6 * Math.abs(Math.sin((n / 40) * 6 * Math.PI))).toFixed(2)} * var(--us-vw))}`).join("")}}
@keyframes us-urchin-turn{0%,3%{rotate:0deg}47%,53%{rotate:720deg}97%,100%{rotate:0deg}}
/* the squid shoots off head first, long and thin, then slows, sinks and gathers itself for the next one; round and back */
.us-motion .us-squirt{animation:us-squirt 12s cubic-bezier(.3,.1,.4,1) infinite;}
.us-motion .us-squirt>svg{animation:us-squirt-body 12s cubic-bezier(.3,.1,.4,1) infinite;}
.us-motion .us-squirt .us-p--tentacles{animation-duration:.7s;}
@keyframes us-squirt{0%{translate:calc(0 * var(--us-vw)) calc(5 * var(--us-vw));rotate:0deg}11%{translate:calc(-13 * var(--us-vw)) calc(-7 * var(--us-vw));rotate:-46deg}21%{translate:calc(-19 * var(--us-vw)) calc(-9 * var(--us-vw));rotate:-34deg}35%{translate:calc(-22 * var(--us-vw)) calc(4 * var(--us-vw));rotate:-5deg}46%{translate:calc(-41 * var(--us-vw)) calc(-6 * var(--us-vw));rotate:-54deg}56%{translate:calc(-47 * var(--us-vw)) calc(-8 * var(--us-vw));rotate:-30deg}70%{translate:calc(-45 * var(--us-vw)) calc(5 * var(--us-vw));rotate:8deg}82%{translate:calc(-15 * var(--us-vw)) calc(-7 * var(--us-vw));rotate:54deg}91%{translate:calc(-4 * var(--us-vw)) calc(-6 * var(--us-vw));rotate:28deg}100%{translate:calc(0 * var(--us-vw)) calc(5 * var(--us-vw));rotate:0deg}}
@keyframes us-squirt-body{0%{scale:1.07 0.92}11%{scale:0.9 1.13}21%{scale:1 1}35%{scale:1.07 0.92}46%{scale:0.9 1.13}56%{scale:1 1}70%{scale:1.07 0.92}82%{scale:0.9 1.13}91%{scale:1 1}100%{scale:1.07 0.92}}
.us-motion .us-clap{animation:us-clap 7.2s ease-in-out infinite;}
@keyframes us-clap{0%,100%{translate:0 0;rotate:0deg}16%{translate:calc(-3 * var(--us-vw)) calc(-8 * var(--us-vw));rotate:-9deg}24%{translate:calc(-3 * var(--us-vw)) calc(-7 * var(--us-vw))}40%{translate:calc(2 * var(--us-vw)) calc(-17 * var(--us-vw));rotate:9deg}50%{translate:calc(3 * var(--us-vw)) calc(-16 * var(--us-vw))}}
.us-motion .us-clap .us-p--lid{animation:us-clam-lid .9s ease-in-out infinite alternate;}
@keyframes us-clam-lid{from,25%{transform:scaleY(1.04)}to{transform:scaleY(.5)}}
@keyframes us-hover{0%,100%{transform:translateY(9%) rotate(5deg)}45%{transform:translateY(-10%) rotate(-7deg)}70%{transform:translateY(-3%) rotate(-1deg)}}
.us-motion .us-p--curl{animation-name:us-p-curl;animation-duration:1.7s;}
@keyframes us-p-curl{from{transform:rotate(-13deg) scale(1.02,.94)}to{transform:rotate(15deg) scale(.97,1.05)}}
@keyframes us-bob{from{transform:translateY(-4%) rotate(-2.5deg)}to{transform:translateY(5%) rotate(3deg)}}
/* a dolphin swims in waves: up and over, then down, its nose always along the way it's going; one kick of the tail to each wave,
   the bend running back from its middle to the fluke. Faster across than the rest. */
.us-motion .us-drift.us-porpoise{animation-duration:calc((124 + var(--w)) * .085s);animation-delay:calc((12 + var(--x) + var(--w)) * -.085s);}
.us-motion .us-porpoise>svg{transform-origin:58% 45%;animation:us-porpoise-y 1.3s cubic-bezier(.37,0,.63,1) infinite alternate,us-porpoise-r 1.3s cubic-bezier(.37,0,.63,1) -.65s infinite alternate;}
@keyframes us-porpoise-y{from{translate:0 calc(4.5 * var(--us-vw))}to{translate:0 calc(-4.5 * var(--us-vw))}}
@keyframes us-porpoise-r{from{rotate:13deg}to{rotate:-13deg}}
.us-motion .us-p--tailend{animation:us-p-tailend 1.3s cubic-bezier(.37,0,.63,1) -.2s infinite alternate;}
.us-motion .us-p--kick{animation:us-p-kick 1.3s cubic-bezier(.37,0,.63,1) .12s infinite alternate;}
.us-motion .us-p--flipper{animation:us-p-flipper 1.3s cubic-bezier(.37,0,.63,1) .1s infinite alternate;}
@keyframes us-p-tailend{from{transform:rotate(19deg)}to{transform:rotate(-7deg)}}
@keyframes us-p-kick{from{transform:rotate(24deg)}to{transform:rotate(-20deg)}}
@keyframes us-p-flipper{from{transform:rotate(12deg)}to{transform:rotate(-8deg)}}
@keyframes us-swim{0%{transform:translate(5%,3%) rotate(3deg)}50%{transform:translate(-2%,-4%) rotate(-3deg)}100%{transform:translate(-6%,2%) rotate(2deg)}}
@keyframes us-sway{from{transform:skewX(-4deg)}to{transform:skewX(5deg)}}
/* their own parts (drawings.ts: part); on a slow phone they rest (.us-lite) */
.us-motion :where(g).us-p{animation:us-p-fin 1.7s ease-in-out infinite alternate;}
.us-motion .us-p--tail{animation-name:us-p-tail;animation-duration:.42s;}
.us-motion .us-p--flutter{animation-name:us-p-tail;animation-duration:.16s;}
.us-motion .us-p--fluke{animation-name:us-p-fluke;animation-duration:1.1s;}
.us-motion .us-p--paddle{animation-name:us-p-paddle;animation-duration:1.25s;}
.us-motion .us-p--bell{animation-name:us-p-bell;animation-duration:1.15s;}
.us-motion .us-p--tentacles{animation-name:us-p-tentacles;animation-duration:1.15s;}
.us-motion .us-p--arms{animation-name:us-p-arms;animation-duration:2s;}
.us-motion .us-p--arm{animation-name:us-p-arm;animation-duration:1.9s;}
.us-motion .us-p--tip{animation-name:us-p-tip;animation-duration:1.9s;}
.us-motion .us-p--legs{animation-name:us-p-legs;animation-duration:.28s;}
.us-motion .us-p--whip{animation-name:us-p-whip;animation-duration:2s;}
.us-motion .us-p--dart{animation-name:us-p-dart;animation-duration:2.7s;}
.us-motion .us-p--dart .us-p--tail{animation-duration:.3s;}
.us-motion .us-p--weave{animation:us-weave-y var(--t) ease-in-out var(--d) infinite alternate,us-weave-r var(--t) ease-in-out calc(var(--d) - var(--t) / 2) infinite alternate;}
@keyframes us-weave-y{from{translate:0 6px}to{translate:0 -6px}}
@keyframes us-weave-r{from{rotate:9deg}to{rotate:-9deg}}
/* the whole school: across the page, out of sight, and in again behind */
.us-motion .us-school{animation:us-school 25s linear infinite;}
@keyframes us-school{41.6%{transform:translateX(calc(64 * var(--us-vw)))}41.61%{transform:translateX(calc(-90 * var(--us-vw)))}}
.us-motion .us-p--kelp{animation-name:us-p-kelp;animation-duration:3.4s;}
.us-motion .us-p--coral{animation-name:us-p-coral;animation-duration:3s;}
.us-motion .us-p--wing-r{animation-name:us-p-wing-r;animation-duration:1.15s;}
.us-motion .us-p--wing-l{animation-name:us-p-wing-l;animation-duration:1.15s;}
@keyframes us-p-wing-r{from{transform:skewY(-13deg) scaleX(.93)}to{transform:skewY(11deg) scaleX(.97)}}
@keyframes us-p-wing-l{from{transform:skewY(13deg) scaleX(.93)}to{transform:skewY(-11deg) scaleX(.97)}}
/* eyes: a blink, then a quick double one; each animal in its own time (--blink, art.tsx) */
.us-motion .us-eye{animation:us-blink 5.3s linear var(--blink,0s) infinite;}
.us-motion .us-lid{animation:us-lid 5.3s linear var(--blink,0s) infinite;}
@keyframes us-blink{0%,42%,46.4%,90%,93.2%,94%,97.2%,100%{transform:none;opacity:1}43%,45.4%,91%,92.2%,95%,96.2%{transform:scaleY(.15);opacity:1}43.01%,45.39%,91.01%,92.19%,95.01%,96.19%{transform:scaleY(.15);opacity:0}}
@keyframes us-lid{0%,43%,45.4%,91%,92.2%,95%,96.2%,100%{opacity:0}43.01%,45.39%,91.01%,92.19%,95.01%,96.19%{opacity:1}}
.us-crab{--blink:-2.1s;}.us-hermit{--blink:-3.6s;}.us-eel{--blink:-.9s;}
.us-lite :is(.us-p:not(.us-p--wing-r,.us-p--wing-l),.us-weed,.us-currents i,.us-wave,.us-layer .us-a--swim>svg,.us-layer .us-a--bob>svg){animation:none !important;}
/* the tugboat's smoke: up and back, thinning */
.us-motion .us-p--puff{animation:us-p-puff 3s linear infinite;}
@keyframes us-p-puff{0%{transform:translate(-3px,12px) scale(.4);opacity:0}12%{opacity:1}100%{transform:translate(-26px,-30px) scale(1.25);opacity:0}}
@keyframes us-p-fin{from{transform:rotate(-9deg)}to{transform:rotate(17deg)}}
@keyframes us-p-tail{from{transform:scaleX(1.05) skewY(-5deg)}to{transform:scaleX(.6) skewY(7deg)}}
@keyframes us-p-fluke{from{transform:rotate(-9deg)}to{transform:rotate(12deg)}}
@keyframes us-p-paddle{from{transform:rotate(-24deg)}to{transform:rotate(26deg) scaleY(.86)}}
@keyframes us-p-bell{from{transform:scale(1.07,.9)}to{transform:scale(.93,1.08)}}
@keyframes us-p-tentacles{from{transform:scaleY(.9) skewX(-5deg)}to{transform:scaleY(1.1) skewX(5deg)}}
@keyframes us-p-arms{from{transform:skewX(-7deg) scaleY(.97)}to{transform:skewX(7deg) scaleY(1.05)}}
@keyframes us-p-arm{from{transform:rotate(-9deg)}to{transform:rotate(10deg)}}
@keyframes us-p-tip{from{transform:rotate(-20deg)}to{transform:rotate(22deg)}}
@keyframes us-p-legs{from{transform:rotate(-10deg)}to{transform:rotate(10deg)}}
@keyframes us-p-whip{from{transform:rotate(-11deg)}to{transform:rotate(11deg)}}
@keyframes us-p-dart{from{transform:translate(-5px,0)}to{transform:translate(7px,0)}}
@keyframes us-p-kelp{from{transform:skewX(-6deg) rotate(-1deg)}to{transform:skewX(6deg) rotate(1deg)}}
@keyframes us-p-coral{from{transform:skewX(-2.5deg)}to{transform:skewX(3deg)}}
.us-bubbles{position:absolute;inset:0;overflow:hidden;pointer-events:none;}
.us-bubbles i,.us-rush i{position:absolute;border-radius:50%;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95) 0 9%,rgba(255,255,255,.12) 24%,rgba(255,255,255,.1) 58%,rgba(255,255,255,.55) 100%);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.8),0 0 0 1px rgba(20,100,130,.16);}
.us-motion .us-bubbles i{bottom:-20px !important;animation:us-up linear infinite;}
@keyframes us-up{0%{transform:translate(0,0);opacity:0}8%{opacity:.9}30%{transform:translate(8px,calc(-30 * var(--us-sh)))}60%{transform:translate(-6px,calc(-62 * var(--us-sh)))}90%{opacity:.8}100%{transform:translate(4px,calc(-104 * var(--us-sh)));opacity:0}}
/* shells going down */
.us-shells{position:absolute;inset:0;overflow:hidden;pointer-events:none;}
.us-shells>span{position:absolute;top:calc(-20 * var(--us-vw));--to:calc(128 * var(--us-sh));}
.us-shells svg{display:block;width:100%;height:auto;}
.us-shells--shallow>span{--to:calc(26 * var(--us-sh) + 32 * var(--us-vw));}
.us-motion .us-shells>span{animation:us-sink linear infinite;}
.us-motion .us-shells svg{animation:us-tumble 1.9s ease-in-out infinite alternate;transform-origin:50% -60%;}
@keyframes us-sink{to{transform:translateY(var(--to))}}
/* by the reef there's no edge to come in from: they show and go softly in open water */
.us-shells--reef{overflow:visible;}
.us-motion .us-shells--reef>span{animation-name:us-sink-soft;}
@keyframes us-sink-soft{0%{opacity:0}9%,86%{opacity:1}100%{opacity:0;transform:translateY(var(--to))}}
@keyframes us-tumble{from{transform:translateX(-32%) rotate(24deg)}to{transform:translateX(32%) rotate(-26deg)}}
.us-motion .us-shells--sand>span{animation-name:us-settle;}
.us-motion .us-shells--sand svg{animation:us-tumble-down 15s ease-in-out infinite;}
@keyframes us-settle{0%{transform:none}62%,94%{transform:translateY(calc(var(--to) + 12 * var(--us-vw)));opacity:1}100%{transform:translateY(calc(var(--to) + 12 * var(--us-vw)));opacity:0}}
@keyframes us-tumble-down{0%{transform:translateX(-32%) rotate(24deg)}13%{transform:translateX(32%) rotate(-26deg)}26%{transform:translateX(-32%) rotate(24deg)}39%{transform:translateX(32%) rotate(-26deg)}52%{transform:translateX(-22%) rotate(18deg)}62%,100%{transform:translateX(0) rotate(-12deg)}}
.us-lite .us-shells>span:nth-child(n+3){display:none;}
.us-rays{position:absolute;inset:0;overflow:hidden;pointer-events:none;-webkit-mask:linear-gradient(transparent,#000 7%,transparent 78%);mask:linear-gradient(transparent,#000 7%,transparent 78%);}
.us-rays i{position:absolute;top:-10%;height:115%;width:19%;transform-origin:50% 0;rotate:14deg;background:linear-gradient(90deg,transparent,rgba(255,255,255,.34),transparent);}
.us-rays i:nth-child(1){left:12%;}.us-rays i:nth-child(2){left:38%;width:10%;rotate:9deg;}.us-rays i:nth-child(3){left:58%;width:26%;rotate:4deg;}.us-rays i:nth-child(4){left:90%;width:12%;rotate:-3deg;}
.us-motion .us-rays i{animation:us-ray 7s ease-in-out infinite alternate;}
.us-motion .us-rays i:nth-child(even){animation-duration:9s;animation-direction:alternate-reverse;}
@keyframes us-ray{from{opacity:.45;transform:rotate(-2deg)}to{opacity:1;transform:rotate(3deg)}}
/* right across the water, out of sight, and round again: on their own time, never the guest's scrolling (--x, --w: where each
   is drawn and how wide, in hundredths of the page; it sets off from there) */
.us-motion .us-drift{animation:us-over-r calc((124 + var(--w)) * .16s) linear calc((12 + var(--x) + var(--w)) * -.16s) infinite;}
.us-motion .us-drift--l{animation-name:us-over-l;animation-delay:calc((112 - var(--x)) * -.16s);}
.us-motion .us-drift.us-a--glide>svg{animation:us-bob 5s ease-in-out infinite alternate;}
@keyframes us-over-r{from{transform:translateX(calc((-12 - var(--x) - var(--w)) * var(--us-vw)))}to{transform:translateX(calc((112 - var(--x)) * var(--us-vw)))}}
@keyframes us-over-l{from{transform:translateX(calc((112 - var(--x)) * var(--us-vw)))}to{transform:translateX(calc((-12 - var(--x) - var(--w)) * var(--us-vw)))}}
.us-motion [data-still] *,.us-motion [data-still]{animation-play-state:paused !important;}

/* ---------- the sky, and the name in it */
.us-hero{position:relative;display:flex;flex-direction:column;min-height:max(calc(100 * var(--us-sh)),calc(172 * var(--us-vw)));text-align:center;overflow:hidden;}
.us-sky{position:absolute;inset:0;overflow:hidden;background:radial-gradient(90% 46% at 84% 4%,rgba(255,246,214,.95),transparent 72%),linear-gradient(180deg,#d9f2fa 0,#c0e8f4 34%,#aadfee 60%,#d5f0f1 78%);pointer-events:none;}
.us-surface{position:absolute;left:0;right:0;bottom:0;height:calc(25 * var(--us-sh));}
.us-water{position:absolute;inset:calc(4 * var(--us-vw)) 0 -1px;background:linear-gradient(#7fc6da,#96d4e5 82%);}
/* islands a long way off, behind the first wave */
.us-far{position:absolute;left:0;bottom:calc(100% - calc(2 * var(--us-vw)));width:100%;max-width:900px;height:auto;}
.us-wave{position:absolute;left:0;width:calc(100% + 60 * var(--us-vw));height:calc(9 * var(--us-vw));background-size:calc(60 * var(--us-vw)) 100%;background-repeat:repeat-x;}
.us-wave--back{top:calc(-6 * var(--us-vw));background-image:${wave("#6fb6cc", "#d2eef3")};}
.us-wave--front{top:calc(-2.5 * var(--us-vw));background-image:${wave("#7fc6da", "#dff4f6")};margin-left:calc(-22 * var(--us-vw));width:calc(100% + 90 * var(--us-vw));}
.us-motion .us-wave--back{animation:us-roll 11s linear infinite;}
.us-motion .us-wave--front{animation:us-roll 7s linear infinite reverse;}
@keyframes us-roll{to{transform:translateX(calc(-60 * var(--us-vw)))}}
.us-cloud{position:absolute;display:block;}
.us-cloud img{width:100%;height:auto;}
.us-cloud--a{left:-9%;top:4.5%;width:36%;}
.us-cloud--b{right:-12%;top:3.5%;width:42%;opacity:.8;}
.us-cloud--c{right:-7%;top:47%;width:32%;opacity:.9;}
.us-motion .us-cloud{animation:us-cloud 16s ease-in-out infinite alternate;}
.us-motion .us-cloud--b{animation-duration:22s;animation-direction:alternate-reverse;}
@keyframes us-cloud{to{transform:translateX(calc(7 * var(--us-vw)))}}
.us-motion .us-eel{transform-origin:618px 1050px;animation:us-peek 8s ease-in-out infinite,us-eel-sway 1.5s ease-in-out infinite alternate;}
@keyframes us-eel-sway{from{rotate:-7deg}to{rotate:8deg}}
@keyframes us-peek{0%,12%{transform:translateY(150px)}26%,70%{transform:translateY(0)}48%{transform:translate(5px,8px)}86%,100%{transform:translateY(150px)}}
/* the sailing boat: from near the top of the screen down into the water, the sail taking what the hull and buttons leave */
.us-dinghy{--boat:calc(90 * var(--us-vw));position:absolute;left:50%;bottom:calc(100% - 9 * var(--us-vw));width:var(--boat);height:min(calc(70.5 * var(--us-sh) + 9 * var(--us-vw)),calc(143 * var(--us-vw)));margin-left:calc(var(--boat) / -2);}
.us-dinghy__in{position:relative;display:flex;flex-direction:column;height:100%;transform-origin:50% 96%;}
/* it leans, drifts and lifts each in its own slow time, so the glide never stops at an end; on layers of their own */
.us-dinghy,.us-dinghy__in,.us-sail{will-change:transform;}
.us-motion .us-dinghy__in{animation:us-lean 7.3s ease-in-out infinite alternate,us-ride 5.2s ease-in-out infinite;}
@keyframes us-lean{from{rotate:-.9deg}to{rotate:1deg}}
@keyframes us-ride{0%,100%{transform:translate(0,.35%)}25%{transform:translate(1%,-.05%)}50%{transform:translate(0,-.45%)}75%{transform:translate(-1%,-.05%)}}
.us-dinghy__mast{position:absolute;left:3.6%;top:0;bottom:calc(var(--boat) * .28);width:calc(2.3 * var(--us-vw));border-radius:99px 99px 0 0;background:linear-gradient(90deg,#e2ac70 62%,#c08650 62%);}
.us-dinghy__flag{position:absolute;z-index:1;left:5.6%;top:.8%;width:25%;height:auto;font-family:var(--us-display);transform-origin:0 50%;}
.us-motion .us-dinghy__flag{animation:us-flutter 1.1s ease-in-out infinite alternate;}
@keyframes us-flutter{from{transform:skewY(-4deg) scaleX(1)}to{transform:skewY(6deg) scaleX(.92)}}
.us-sail{position:relative;flex:1 1 0;min-height:0;margin:6% 3% 0 6%;transform-origin:0 60%;}
.us-motion .us-sail{animation:us-billow 6.1s ease-in-out infinite alternate;}
@keyframes us-billow{from{transform:skewY(.3deg) scaleX(.99)}to{transform:skewY(-.45deg) scaleX(1.006)}}
.us-sail>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;}
.us-sail__words{position:absolute;inset:15% 5% 14% 4%;display:flex;flex-direction:column;align-items:center;justify-content:center;}
/* the two buttons: painted boards of one size, hung from the boom; the one to the map points the way */
.us-dinghy__deck{position:relative;z-index:-1;display:flex;justify-content:center;gap:calc(4 * var(--us-vw));min-height:calc(1 * var(--us-vw));margin:calc(4.4 * var(--us-vw)) 4% calc(4.6 * var(--us-vw)) 9%;filter:drop-shadow(3px 5px 0 rgba(27,74,96,.26));}
/* (the sky they stand in lets taps through) */
.us-board,.us-sail__words>*{pointer-events:auto;}
.us-board{position:relative;isolation:isolate;flex:0 1 calc(37 * var(--us-vw));display:flex;align-items:center;justify-content:center;min-height:max(46px,calc(12.4 * var(--us-vw)));padding:0 4px 3px;font:400 clamp(14px,calc(4.2 * var(--us-vw)),18px)/1.1 var(--us-display);text-align:center;text-decoration:none;color:#fff8ec;transform-origin:50% -20%;}
.us-board::before{content:"";position:absolute;z-index:-2;left:19%;right:19%;bottom:calc(100% - 7px);height:calc(8 * var(--us-vw) + 5px);border:solid #a8713f;border-width:0 2.5px;}
.us-board::after{content:"";position:absolute;z-index:-1;inset:0;border-radius:9px;background:radial-gradient(circle at 19% 9px,#7d2a25 2px,transparent 2.6px),radial-gradient(circle at 81% 9px,#7d2a25 2px,transparent 2.6px),linear-gradient(transparent calc(100% - 6px),var(--us-coral-dp) 0),var(--us-coral);transition:filter .2s;}
.us-board--way{color:var(--us-ink);padding-left:0;padding-right:calc(2.4 * var(--us-vw));letter-spacing:-.01em;}
.us-board--way::after{border-radius:9px 0 0 9px;background:radial-gradient(circle at 19% 9px,#a8713f 2px,transparent 2.6px),radial-gradient(circle at 81% 9px,#a8713f 2px,transparent 2.6px),linear-gradient(#fff6e2 calc(100% - 6px),#e3c9a0 0);clip-path:polygon(0 0,88% 0,100% 50%,88% 100%,0 100%);}
.us-board:hover::after{filter:brightness(1.06);}
.us-board:active{translate:0 1px;}
.us-board:focus-visible{outline:3px solid var(--us-blue-dp);outline-offset:3px;border-radius:9px;}
.us-motion .us-board{animation:us-swing 3.9s ease-in-out infinite alternate;}
.us-motion .us-board--way{animation-duration:4.7s;animation-delay:-2.1s;}
@keyframes us-swing{from{rotate:-1.3deg}to{rotate:1.4deg}}
.us-dinghy__hull{position:relative;display:block;flex:none;width:100%;height:auto;aspect-ratio:350/146;margin-top:calc(var(--boat) * -.075);}
.us-dinghy__hull--in{position:absolute;left:0;bottom:0;margin:0;}
.us-hero__over{margin:0;font:400 clamp(15px,calc(4.5 * var(--us-vw)),20px)/1.2 var(--us-display);color:var(--us-ink);}
.us-name{margin:.05em 0 0;font:400 calc(20.5 * var(--us-vw) * var(--us-name-k,1))/.98 var(--us-display);letter-spacing:-.01em;color:var(--us-ink);overflow-wrap:anywhere;rotate:-2deg;}
.us-hero__under{margin:.08em 0 0;font:400 calc(8.9 * var(--us-vw))/1.08 var(--us-display);letter-spacing:-.01em;color:var(--us-coral);text-wrap:balance;rotate:-1deg;}
.us-hero__date{margin:min(calc(2.3 * var(--us-sh)),calc(6 * var(--us-vw))) 0 0;font:800 clamp(15px,calc(4.6 * var(--us-vw)),20px)/1.22 var(--us-body);color:var(--us-ink);}
.us-hero__place{margin:0;font:600 clamp(15px,calc(4.4 * var(--us-vw)),19px)/1.25 var(--us-body);color:var(--us-ink);text-wrap:balance;}
.us-hero__pick{position:absolute;z-index:3;left:0;right:0;top:calc(1.4 * var(--us-sh));}
.us-hero__pick .us-pick{margin:0;}
/* the countdown, in bubbles just under the surface */
.us-hero__count{position:absolute;z-index:2;left:0;right:0;bottom:var(--lift);}
/* the way on: an anchor let down from the countdown's rope, the words either side of it; the two fish pass behind.
   --lift: how far the countdown stands off the foot of the screen; --anchor: the anchor's height */
.us-hero{--lift:calc(9.4 * var(--us-sh));--anchor:calc(7.1 * var(--us-sh));}
.us-hero__down{position:absolute;z-index:1;left:0;right:0;bottom:calc(1.1 * var(--us-sh));display:flex;justify-content:center;pointer-events:none;}
.us-down{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;height:var(--anchor);padding:0;border:0;background:none;color:var(--us-ink);font:400 clamp(16px,calc(4.9 * var(--us-vw)),21px)/1.1 var(--us-display);cursor:pointer;pointer-events:auto;-webkit-tap-highlight-color:transparent;}
.us-down>span{-webkit-text-stroke:7px #97d3e5;paint-order:stroke fill;transition:opacity .6s ease;}
.us-down>.us-anchor{-webkit-text-stroke:0;}
.us-down--gone>span:not(.us-anchor){opacity:0;}
.us-down>span:first-child{text-align:right;}.us-down>span:last-child{text-align:left;}
button.us-down::after{content:"";position:absolute;inset:0 -14px;}
.us-down:focus-visible{outline:3px solid var(--us-blue-dp);outline-offset:3px;border-radius:9px;}
.us-anchor{position:relative;display:block;height:var(--anchor);transform-origin:50% -60%;}
.us-anchor svg{display:block;height:100%;width:auto;}
.us-anchor i{position:absolute;left:50%;bottom:calc(100% - 4px);width:4px;margin-left:-2px;height:calc(var(--lift) - var(--anchor) - 1.1 * var(--us-sh) + 9.5 * var(--us-vw));border-radius:2px;background:repeating-linear-gradient(-35deg,#b07a3c 0 1.5px,#e2c188 1.5px 5px);}
.us-motion .us-anchor{animation:us-dip 3.2s ease-in-out infinite;}
@keyframes us-dip{0%,100%{transform:translateY(-3px) rotate(-3deg)}50%{transform:translateY(4px) rotate(3deg)}}
/* a short screen for its width (a small phone, or the browser's bars showing) */
@media (min-aspect-ratio:52/100) and (max-width:699px){.us-hero{--lift:calc(6.9 * var(--us-sh));--anchor:calc(5.5 * var(--us-sh));}}
.us-hero__count .us-kicker{font:400 clamp(16px,calc(4.9 * var(--us-vw)),21px)/1.2 var(--us-display);letter-spacing:0;color:var(--us-ink);}
.us-hero__count .us-count{margin-top:calc(1.6 * var(--us-vw));}

/* ---------- the sheets */
.us-main{position:relative;padding:0 calc(4.6 * var(--us-vw));}
/* open water over each sheet, where its animals swim (.us-gap: the width of the page, measured from its left edge) */
.us-sec{position:relative;padding:calc(48 * var(--us-vw)) 0 0;scroll-margin-top:calc(-34 * var(--us-vw));}
.us-gap{position:absolute;z-index:0;inset:0 calc(-4.6 * var(--us-vw));pointer-events:none;}
.us-sheet{position:relative;z-index:1;filter:drop-shadow(0 6px 0 rgba(12,40,92,.2));}
.us-sheet__in{padding:calc(12 * var(--us-vw)) calc(6 * var(--us-vw)) calc(11.5 * var(--us-vw));text-align:center;background:var(--us-cream);
  -webkit-mask:${EDGE} 0 0/48px 12px round no-repeat,linear-gradient(#000 0 0) 0 11.5px/100% calc(100% - 23px) no-repeat,${FOOT} 0 100%/48px 12px round no-repeat;
  mask:${EDGE} 0 0/48px 12px round no-repeat,linear-gradient(#000 0 0) 0 11.5px/100% calc(100% - 23px) no-repeat,${FOOT} 0 100%/48px 12px round no-repeat;}

/* the note */
/* a message in a bottle: old paper, its sides a little torn, written by hand, standing in the sand of a corked bottle that
   grows with the letter */
.us-sec--letter{padding-top:calc(42 * var(--us-vw));}
.us-sec--letter .us-sheet{margin:0 calc(-1.6 * var(--us-vw));padding:calc(53 * var(--us-vw)) calc(6.4 * var(--us-vw)) calc(12 * var(--us-vw));}
.us-sec--letter .us-sheet__in{position:relative;padding:calc(8.5 * var(--us-vw)) calc(5.2 * var(--us-vw)) calc(25 * var(--us-vw));text-align:left;
  background:linear-gradient(90deg,rgba(168,120,56,.16),transparent 8%,transparent 92%,rgba(168,120,56,.16)),#fbeecb;
  -webkit-mask:${TORN} 0 0/12px 260px repeat-y,linear-gradient(#000 0 0) 50% 0/calc(100% - 23px) 100% no-repeat,${TORN_R} 100% 0/12px 220px repeat-y;
  mask:${TORN} 0 0/12px 260px repeat-y,linear-gradient(#000 0 0) 50% 0/calc(100% - 23px) 100% no-repeat,${TORN_R} 100% 0/12px 220px repeat-y;}
.us-note__head{margin:0 0 calc(4.4 * var(--us-vw));text-align:center;}
.us-sec--letter .us-kicker,.us-sec--letter .us-sign{color:var(--us-coral-dp);}
.us-letter{display:grid;gap:.75em;font:400 clamp(15px,calc(4.2 * var(--us-vw)),18px)/1.24 "Patrick Hand",var(--us-body);}
.us-sign{margin:calc(5 * var(--us-vw)) 0 0;font:400 clamp(21px,calc(6 * var(--us-vw)),26px)/1.12 "Patrick Hand",var(--us-body);text-wrap:balance;rotate:-2deg;transform-origin:0 50%;}
.us-bottle :is(span,i){position:absolute;display:block;pointer-events:none;}
.us-bottle svg{display:block;width:100%;height:auto;overflow:visible;}
.us-bottle .us-bottle__glass{z-index:-1;inset:0;opacity:.88;}
.us-bottle .us-bottle__front{z-index:1;inset:0;}
.us-bottle__top{left:0;right:0;top:0;}
.us-bottle__foot{left:0;right:0;bottom:0;}
.us-bottle img.us-bottle__foot{position:absolute;pointer-events:none;width:100%;height:auto;bottom:calc(.6 * var(--us-vw));}
.us-bottle__side{inset:calc(59.5 * var(--us-vw)) 0 calc(24.5 * var(--us-vw));background:linear-gradient(90deg,#83c7c9 calc(3 * var(--us-vw)),#d3f0ec calc(3 * var(--us-vw)),#d3f0ec calc(100% - 3 * var(--us-vw)),#83c7c9 calc(100% - 3 * var(--us-vw)));}
.us-bottle__fold{left:calc(6.2 * var(--us-vw));right:calc(6.2 * var(--us-vw));top:calc(50 * var(--us-vw));}
.us-bottle__shine{left:calc(3.9 * var(--us-vw));top:calc(62 * var(--us-vw));width:calc(1.5 * var(--us-vw));height:38%;border-radius:9px;background:#fff;opacity:.9;}
.us-bottle__shine::after{content:"";position:absolute;left:0;top:calc(100% + 3 * var(--us-vw));width:100%;height:calc(7 * var(--us-vw));border-radius:9px;background:#fff;}
.us-bottle .us-bottle__pal{right:calc(-1.6 * var(--us-vw));bottom:calc(-4 * var(--us-vw));width:calc(36 * var(--us-vw));rotate:-6deg;}
.us-motion .us-bottle__pal>svg{transform-origin:50% 70%;animation:us-hug 2.6s ease-in-out infinite alternate;}
@keyframes us-hug{from{transform:translateY(1.5%) rotate(-2.5deg) scale(1.02,.98)}to{transform:translateY(-2.5%) rotate(3deg) scale(.985,1.02)}}
.us-sec--letter .us-sign{max-width:calc(54 * var(--us-vw));}
.us-sign span{display:block;text-wrap:balance;}
.us-motion .us-bottle__shine{animation:us-shine 3.8s ease-in-out infinite alternate;}
@keyframes us-shine{from{opacity:.5}to{opacity:.95}}

/* the birthday star: a treasure chest open on the sand, the photo standing up out of the gold, and an open shell for every
   month or year lying around it, its photo inside like a pearl. No sheet: it's all part of the sea bed. */
.us-sec--portrait{padding-top:calc(34 * var(--us-vw));}
.us-sec--portrait .us-sheet{margin:0 calc(-4.6 * var(--us-vw));filter:none;}
.us-sec--portrait .us-sheet__in{padding:0;background:none;-webkit-mask:none;mask:none;}
.us-sec--portrait .us-head{position:relative;z-index:1;margin:0;padding:0 calc(3 * var(--us-vw));}
.us-sec--portrait .us-rule{display:none;}
/* read over any part of the sea that's behind it */
.us-sec--portrait .us-head :is(.us-kicker,.us-h2){color:#fff6e6;-webkit-text-stroke:5px var(--us-ink);paint-order:stroke fill;}
.us-sec--portrait .us-h2{-webkit-text-stroke-width:8px;}
.us-find{position:relative;padding-bottom:calc(44 * var(--us-vw));
  background:url(/event-templates/under-the-sea/sand-top.webp?v=10) 0 calc(74 * var(--us-vw))/100% auto no-repeat,url(/event-templates/under-the-sea/sand-foot.webp?v=10) 0 100%/100% auto no-repeat,url(/event-templates/under-the-sea/sand.webp?v=11) 0 calc(97 * var(--us-vw))/100% calc(100% - calc(127 * var(--us-vw))) no-repeat;}
.us-hoard{position:relative;aspect-ratio:390/440;}
.us-hoard__part{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;}
/* the gold and pearls twinkle, one after another */
.us-glints{position:absolute;inset:0;pointer-events:none;}
.us-glints svg{position:absolute;aspect-ratio:1;translate:-50% -50%;overflow:visible;scale:.6;filter:drop-shadow(0 0 3px rgba(255,214,92,.9));}
.us-motion .us-glints svg{animation:us-glint 3.6s ease-in-out infinite;}
.us-lite .us-glints svg:nth-child(2n){display:none;}
@keyframes us-glint{0%,58%,100%{opacity:0;scale:.1;rotate:-30deg}72%{opacity:1;scale:1.15;rotate:10deg}84%{opacity:.75;scale:.7;rotate:24deg}}
/* they grow from the sand either side, and sway from the root */
.us-hoard__plant{position:absolute;bottom:4%;height:auto;transform-origin:50% 100%;pointer-events:none;}
.us-hoard__plant--coral{left:-7%;width:34%;}
.us-hoard__plant--weed{right:-9%;width:34%;}
.us-motion .us-hoard__plant--weed{animation:us-lull 4.6s ease-in-out infinite alternate;}
.us-motion .us-hoard__plant--coral{animation:us-lull 6.2s ease-in-out -2s infinite alternate-reverse;}
@keyframes us-lull{from{transform:rotate(-2.6deg) skewX(1.6deg)}to{transform:rotate(3deg) skewX(-2.4deg)}}
.us-print{display:block;padding:calc(1.5 * var(--us-vw));border-radius:calc(0.9 * var(--us-vw));background:linear-gradient(150deg,#fffdf7,#f6eedd);box-shadow:calc(1.1 * var(--us-vw)) calc(1.3 * var(--us-vw)) 0 rgba(58,28,24,.34);}
.us-print>*{display:grid;place-items:center;width:100%;aspect-ratio:1/1.06;border-radius:calc(0.5 * var(--us-vw));object-fit:cover;background:var(--tint,#a9dbe3);}
.us-print>.us-print__art{padding:15%;object-fit:contain;}
.us-star{position:absolute;left:50%;top:calc(5 * var(--us-vw));width:calc(51 * var(--us-vw));margin-left:calc(-25.5 * var(--us-vw));rotate:-2.2deg;}
.us-star .us-print>*{aspect-ratio:46/62;}
.us-star .us-print>.us-print__art{padding:0 12% 16%;}
.us-motion .us-star{transition:translate 1.5s cubic-bezier(.2,.8,.25,1) .25s;}
.us-motion .us-hoard:not(.is-in) .us-star{translate:0 calc(30 * var(--us-vw));}
.us-star button,.us-prints button{display:block;width:100%;padding:0;border:0;border-radius:calc(0.9 * var(--us-vw));background:none;color:inherit;cursor:pointer;transition:transform .35s ease;-webkit-tap-highlight-color:transparent;}
.us-star button:focus-visible,.us-prints button:focus-visible{outline:3px solid var(--us-ink);outline-offset:3px;}
@media (hover:hover){.us-star button:hover,.us-prints button:hover{transform:scale(1.03);}}
.us-photo__hint{position:absolute;left:50%;bottom:27%;translate:-50% 0;display:flex;align-items:center;gap:4px;white-space:nowrap;padding:4px 9px;border-radius:999px;background:rgba(255,255,255,.94);font:700 11px/1.2 var(--us-body);color:var(--us-blue-dp);}
.us-photo__hint svg{width:12px;height:12px;}
.us-photo__hint[role]{cursor:pointer;}.us-photo__hint[role]::after{content:"";position:absolute;inset:-9px 0;}
/* burnt into a board on the front of the chest */
.us-star__name{position:absolute;left:0;right:0;top:calc(87.5 * var(--us-vw));width:fit-content;max-width:calc(43 * var(--us-vw));margin:0 auto;padding:calc(1.4 * var(--us-vw)) calc(6 * var(--us-vw)) calc(2.2 * var(--us-vw));border-radius:calc(1.8 * var(--us-vw));font:400 clamp(20px,calc(6.6 * var(--us-vw)),28px)/1.1 var(--us-display);color:var(--us-ink);
  background:radial-gradient(circle at 11px 50%,#8f6220 2.4px,transparent 3px),radial-gradient(circle at calc(100% - 11px) 50%,#8f6220 2.4px,transparent 3px),linear-gradient(#f9ecd2 calc(100% - 4px),#cfae7c 0);box-shadow:3px 4px 0 rgba(50,25,14,.42);}
.us-loot{position:relative;padding:calc(4 * var(--us-vw)) calc(3.4 * var(--us-vw)) 0;}
.us-loot__line{margin:0;font:400 clamp(20px,calc(6 * var(--us-vw)),27px)/1.2 var(--us-display);color:var(--us-coral-dp);}
.us-prints{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:calc(2.6 * var(--us-vw)) 0;margin:calc(2 * var(--us-vw)) calc(-3.4 * var(--us-vw)) 0;}
.us-prints figure{--back:url(/event-templates/under-the-sea/shell-1.webp?v=11);position:relative;width:calc(34.4 * var(--us-vw));margin:0 calc(-1.3 * var(--us-vw));}
.us-prints figure:nth-child(4n+2){--back:url(/event-templates/under-the-sea/shell-2.webp?v=11);}
.us-prints figure:nth-child(4n+3){--back:url(/event-templates/under-the-sea/shell-3.webp?v=11);}
.us-prints figure:nth-child(4n){--back:url(/event-templates/under-the-sea/shell-4.webp?v=11);}
.us-prints figure:nth-child(3n+2){margin-top:calc(5 * var(--us-vw));}
.us-prints figure:nth-child(3n){margin-top:calc(1.4 * var(--us-vw));}
.us-shellpic{position:relative;display:block;aspect-ratio:200/190;rotate:-4deg;}
/* the shell lies over the photo: a round window is cut through it */
.us-shellpic::after{content:"";position:absolute;inset:0;background:var(--back) 0 0/100% 100% no-repeat;pointer-events:none;}
.us-prints figure:nth-child(3n+2) .us-shellpic{rotate:3deg;}
.us-prints figure:nth-child(3n) .us-shellpic{rotate:6deg;}
.us-prints figure:nth-child(5n) .us-shellpic{rotate:-2deg;}
.us-shellpic>*{position:absolute;left:21.5%;top:16.5%;display:grid;place-items:center;width:57%;height:60%;border-radius:50%;object-fit:cover;background:radial-gradient(circle at 40% 28%,#dff4f5,#93d2dc);box-shadow:inset 0 0 0 1px rgba(60,40,20,.12);}
.us-shellpic>.us-print__art{padding:11%;object-fit:contain;}
/* the month or year, written in the sand with a finger */
.us-prints figcaption{min-height:1.2em;padding:0 calc(2 * var(--us-vw));font:400 clamp(17px,calc(5.2 * var(--us-vw)),22px)/1.12 "Patrick Hand",var(--us-body);color:#6b4425;text-shadow:0 1.5px 0 rgba(255,250,235,.9);overflow-wrap:anywhere;}
.us-prints__add{cursor:pointer;}
.us-prints__add .us-shellpic>span{font:700 13.5px/1 var(--us-body);color:var(--us-ink);}

/* four painted floats on a net's rope, each riding the water in its own time */
.us-count{position:relative;display:flex;justify-content:center;align-items:flex-start;gap:calc(3 * var(--us-vw));margin-top:12px;}
.us-count::before{content:"";position:absolute;left:0;right:0;top:calc(-.6 * var(--us-vw));height:calc(16 * var(--us-vw));background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 390 62' preserveAspectRatio='none'%3E%3Cg fill='none'%3E%3Cpath d='M-4 22Q195 70 394 22' stroke='%23a8713f' stroke-width='6'/%3E%3Cpath d='M-4 21Q195 69 394 21' stroke='%23e3b277' stroke-width='4.4'/%3E%3Cpath d='M-4 21.500Q195 69.500 394 21.500' stroke='%23a8713f' stroke-width='4.4' stroke-dasharray='1.4 6'/%3E%3C/g%3E%3C/svg%3E") 0 0/100% 100% no-repeat;}
.us-count__cell{--float:var(--us-coral);position:relative;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;width:calc(18.8 * var(--us-vw));aspect-ratio:1;border-radius:50%;color:var(--us-ink);
  box-shadow:2px 5px 0 rgba(20,84,108,.42);
  background:radial-gradient(circle at 41% 38%,transparent 57%,rgba(18,56,76,.13) 58%,rgba(18,56,76,.13) 66%,rgba(18,56,76,.24) 67%),radial-gradient(74% 46% at 50% -21%,var(--float) 98%,transparent),radial-gradient(74% 46% at 50% 121%,var(--float) 98%,transparent),#fff8ea;}
.us-count__cell:nth-child(3){--float:#f7bf45;}.us-count__cell:nth-child(5){--float:#2b8f9e;}.us-count__cell:nth-child(7){--float:#1b4a60;}
.us-count__cell:is(:nth-child(3),:nth-child(5)){margin-top:calc(1.8 * var(--us-vw));}
.us-count__cell::before{content:"";position:absolute;left:19%;top:9.5%;width:24%;height:7.5%;border-radius:99px;background:rgba(255,255,255,.75);rotate:-31deg;}
.us-motion .us-count__cell{animation:us-float 2.9s ease-in-out infinite alternate;}
.us-motion .us-count__cell:nth-child(3){animation-duration:3.4s;animation-delay:-1.3s;}.us-motion .us-count__cell:nth-child(5){animation-duration:2.6s;animation-delay:-2.1s;}.us-motion .us-count__cell:nth-child(7){animation-duration:3.2s;animation-delay:-.7s;}
@keyframes us-float{from{transform:translateY(3.5%) rotate(-3.5deg)}to{transform:translateY(-4%) rotate(3.5deg)}}
.us-count__n{font:400 calc(6.5 * var(--us-vw))/1 var(--us-display);font-variant-numeric:lining-nums tabular-nums;letter-spacing:-.02em;}
.us-count__l{margin-top:1px;font:800 calc(2.7 * var(--us-vw))/1.1 var(--us-body);}
.us-count__sep{display:none;}
.us-count[aria-label^="It"] .us-count__cell{width:calc(27 * var(--us-vw));}

/* what to wear */
.us-tints{display:flex;justify-content:center;gap:calc(1 * var(--us-vw));margin:14px calc(-4 * var(--us-vw)) 14px;}
.us-tints[data-site-open]{cursor:pointer;}
.us-tints{filter:drop-shadow(0 1px 1.5px rgba(20,70,95,.4));}
/* a touch of grey, so the ridges show on a white one too */
.us-tshell{flex:0 1 calc(15 * var(--us-vw));min-width:0;aspect-ratio:1;background:url(/event-templates/under-the-sea/tint-shell.webp?v=1) 0 0/100% 100% no-repeat;background-color:color-mix(in srgb,var(--tint) 88%,#70858f);background-blend-mode:hard-light;-webkit-mask:url(/event-templates/under-the-sea/tint-shell.webp?v=1) 0 0/100% 100% no-repeat;mask:url(/event-templates/under-the-sea/tint-shell.webp?v=1) 0 0/100% 100% no-repeat;rotate:-9deg;}
.us-tshell:nth-child(even){translate:0 14%;rotate:7deg;}.us-tshell:nth-child(3n){rotate:-2deg;}

/* the program */
.us-prog{list-style:none;margin:0;padding:0;text-align:left;}
.us-prog__time{display:block;}
.us-prog b{display:block;font:400 19px/1.2 var(--us-display);color:var(--us-blue-dp);}

/* gifts, questions */
.us-cash{margin-top:22px;text-align:left;}
.us-cash:focus{outline:none;}
.us-faq b{display:block;margin-bottom:4px;font:400 min(16px,calc(4.3 * var(--us-vw)))/1.14 var(--us-display);color:var(--us-blue-dp);text-wrap:balance;}
.us-faq .us-p{font-size:14px;text-wrap:pretty;}

/* ---------- the lower sections: each sheet is something from a ship or a harbour */
:is(.us-sec--dress,.us-sec--schedule,.us-sec--registry,.us-sec--faqs,.us-sec--rsvp) .us-sheet__in{-webkit-mask:none;mask:none;}
:is(.us-sec--dress,.us-sec--schedule,.us-sec--registry,.us-sec--faqs,.us-sec--rsvp) .us-rule{display:none;}
:is(.us-sec--dress,.us-sec--schedule,.us-sec--registry,.us-sec--faqs,.us-sec--rsvp) .us-head{margin-bottom:calc(5 * var(--us-vw));}
/* their headings are read over the sea or the planks */
:is(.us-sec--schedule,.us-sec--rsvp,.us-sec--faqs) .us-head :is(.us-kicker,.us-h2){color:#fff6e6;-webkit-text-stroke:5px var(--us-ink);paint-order:stroke fill;}
:is(.us-sec--schedule,.us-sec--rsvp,.us-sec--faqs) .us-head .us-h2{-webkit-text-stroke-width:8px;}
:is(.us-sec--dress,.us-sec--schedule,.us-sec--registry,.us-sec--faqs,.us-sec--rsvp) .us-sheet{filter:none;}
/* the program and the reply: a driftwood sign standing in the sand; the planks (a tile of three) repeat with the words */
:is(.us-sec--schedule,.us-sec--rsvp) .us-sheet{margin:0 calc(-4.6 * var(--us-vw));}
:is(.us-sec--schedule,.us-sec--rsvp) .us-sheet__in{--k:calc(0.2564 * var(--us-vw));padding:calc(16 * var(--k)) calc(24 * var(--k)) calc(16 * var(--k));border:solid transparent;border-width:calc(74 * var(--k)) 0 calc(154 * var(--k));
  background:url(/event-templates/under-the-sea/sign.webp?v=2) 0 0/100% auto no-repeat round padding-box,url(/event-templates/under-the-sea/sign-foot.webp?v=3) 0 100%/100% auto no-repeat border-box,url(/event-templates/under-the-sea/sign-top.webp?v=1) 0 0/100% auto no-repeat border-box;}
/* a paper notice nailed to it, so the words never cross the planks' edges */
.us-notice{position:relative;margin:0 calc(1 * var(--us-vw)) calc(1 * var(--us-vw));padding:calc(5 * var(--us-vw)) calc(4 * var(--us-vw)) calc(6 * var(--us-vw));background:linear-gradient(90deg,rgba(168,120,56,.14),transparent 8%,transparent 92%,rgba(168,120,56,.14)),#fdf3d9;border-radius:3px 5px 4px 6px/5px 3px 6px 4px;box-shadow:3px 4px 0 rgba(96,62,30,.35);rotate:-.6deg;}
.us-notice::before,.us-notice::after{content:"";position:absolute;top:calc(1.8 * var(--us-vw));width:calc(2.4 * var(--us-vw));aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 36% 32%,#c39a6c 18%,#7d5a3a 22%);}
.us-notice::before{left:calc(2 * var(--us-vw));}.us-notice::after{right:calc(2 * var(--us-vw));}
/* what to wear: in a big bubble, the clothes afloat */
.us-sec--dress .us-sheet{margin:0 calc(-3 * var(--us-vw));}
.us-sec--dress .us-sheet__in{position:relative;padding:calc(19 * var(--us-vw)) calc(13 * var(--us-vw)) calc(18 * var(--us-vw));border-radius:50%/42%;background:radial-gradient(closest-side,rgba(246,253,253,.95) 74%,rgba(214,241,245,.9) 92%,rgba(255,255,255,.96) 97%);border:2px solid rgba(255,255,255,.95);}
.us-sec--dress .us-sheet__in::before{content:"";position:absolute;left:12%;top:8%;width:21%;height:9%;border-radius:50%;border:solid #fff;border-width:calc(2.2 * var(--us-vw)) 0 0 0;rotate:-34deg;}
.us-sec--dress .us-sheet__in::after{content:"";position:absolute;right:13%;bottom:8.5%;width:17%;height:7%;border-radius:50%;border:solid #fff;border-width:0 0 calc(1.6 * var(--us-vw)) 0;rotate:-34deg;}
.us-outfits{display:flex;justify-content:center;gap:calc(1.6 * var(--us-vw));margin:0 calc(-5 * var(--us-vw)) calc(3 * var(--us-vw));}
.us-outfits>img{display:block;width:calc(22 * var(--us-vw));height:auto;rotate:-7deg;}
.us-outfits>img:nth-child(2){margin-top:calc(-2 * var(--us-vw));rotate:2deg;}.us-outfits>img:nth-child(3){rotate:8deg;}
.us-motion .us-outfits>img{animation:us-nod 3.8s ease-in-out infinite alternate;}
.us-motion .us-outfits>img:nth-child(2){animation-duration:4.6s;animation-delay:-1.7s;}.us-motion .us-outfits>img:nth-child(3){animation-duration:4.1s;animation-delay:-2.8s;}
/* the program's list: something from the sea at every stop, a dotted line between them */
.us-prog li{position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;min-height:calc(23 * var(--us-vw));padding:calc(2.6 * var(--us-vw)) 0 calc(2.6 * var(--us-vw)) calc(22 * var(--us-vw));}
.us-prog li:not(:last-child){background:radial-gradient(circle,#c39a6c 1.6px,transparent 2.1px) 50% 100%/10px 5px repeat-x;}
.us-prog li::before{content:"";position:absolute;left:calc(-.6 * var(--us-vw));top:50%;width:calc(19 * var(--us-vw));aspect-ratio:1;translate:0 -52%;background:var(--stop,url(/event-templates/under-the-sea/stop-1.webp?v=1)) 0 0/100% 100% no-repeat;}
.us-prog li:nth-child(5n+2){--stop:url(/event-templates/under-the-sea/stop-2.webp?v=1);}.us-prog li:nth-child(5n+3){--stop:url(/event-templates/under-the-sea/stop-3.webp?v=1);}.us-prog li:nth-child(5n+4){--stop:url(/event-templates/under-the-sea/stop-4.webp?v=1);}.us-prog li:nth-child(5n){--stop:url(/event-templates/under-the-sea/stop-5.webp?v=1);}
.us-sec--schedule .us-prog__time{font:800 13px/1.35 var(--us-body);color:var(--us-coral-dp);}
.us-sec--schedule .us-prog b{font-size:16px;line-height:1.12;color:var(--us-ink);text-wrap:balance;}
.us-sec--schedule .us-prog__note{margin:3px 0 0;font:500 14px/1.25 var(--us-body);color:#3b6072;text-wrap:pretty;}
/* gifts: an oyster on the sand, coral and seaweed either side */
.us-sec--registry .us-sheet{margin:0 calc(-4.6 * var(--us-vw));}
.us-sec--registry .us-sheet__in{padding:0 calc(9 * var(--us-vw)) calc(31 * var(--us-vw));
  background:url(/event-templates/under-the-sea/sand-top.webp?v=10) 0 calc(26 * var(--us-vw))/100% auto no-repeat,url(/event-templates/under-the-sea/sand-foot.webp?v=10) 0 100%/100% auto no-repeat,url(/event-templates/under-the-sea/sand.webp?v=11) 0 calc(49 * var(--us-vw))/100% calc(100% - calc(79 * var(--us-vw))) no-repeat;}
.us-sec--registry .us-kicker{color:var(--us-coral-dp);}
.us-sec--registry .us-head{margin-bottom:calc(3 * var(--us-vw));}
.us-sec--registry .us-btns{margin-top:14px;}
.us-sec--registry .us-btn{min-height:40px;padding:0 20px 4px;background:linear-gradient(#f8d67e calc(100% - 4px),#cf9a3b 0);box-shadow:none;color:var(--us-ink);font-size:15px;}
.us-sec--registry .us-btn:hover{filter:brightness(1.03);}
/* presents, coins and a crown the sand gave back */
.us-gold{position:relative;display:block;margin:calc(5 * var(--us-vw)) calc(-9 * var(--us-vw)) 0;aspect-ratio:390/125;background:url(/event-templates/under-the-sea/loot.webp?v=2) 0 0/100% 100% no-repeat;pointer-events:none;}
.us-gold__light{position:absolute;inset:0;width:100%;height:100%;}
.us-gold__band{transform:translateX(-20px);}
.us-motion .us-gold__band{animation:us-gold 4.6s ease-in-out infinite;}
@keyframes us-gold{0%{transform:translateX(0)}62%,100%{transform:translateX(1270px)}}
.us-oyster{position:relative;display:block;margin:0 0 calc(3 * var(--us-vw));}
.us-oyster::before,.us-oyster::after{content:"";position:absolute;bottom:calc(3 * var(--us-vw));width:calc(27 * var(--us-vw));background:0 100%/100% auto no-repeat;transform-origin:50% 100%;}
.us-oyster::before{left:calc(-9 * var(--us-vw));height:calc(40 * var(--us-vw));background-image:url(/event-templates/under-the-sea/coral.webp?v=10);}
.us-oyster::after{right:calc(-9 * var(--us-vw));height:calc(52 * var(--us-vw));background-image:url(/event-templates/under-the-sea/weed.webp?v=11);}
.us-motion .us-oyster::before{animation:us-lull 6.2s ease-in-out infinite alternate;}.us-motion .us-oyster::after{animation:us-lull 4.6s ease-in-out infinite alternate-reverse;}
.us-oyster img{position:relative;z-index:1;display:block;width:calc(62 * var(--us-vw));height:auto;margin:0 auto calc(-2 * var(--us-vw));}
/* good to know: the fish are asking, each in a bubble */
.us-sec--faqs .us-sheet__in{padding:0;background:none;}
.us-faqs{display:grid;gap:calc(5 * var(--us-vw));}
.us-faq{position:relative;width:95%;padding:calc(5 * var(--us-vw)) calc(4.5 * var(--us-vw)) calc(5.4 * var(--us-vw));border-radius:calc(9 * var(--us-vw));background:#f4fcfc;box-shadow:inset 0 0 0 2px #fff,inset calc(-1.6 * var(--us-vw)) calc(-1.8 * var(--us-vw)) 0 #cde9ee;text-align:left;}
.us-faq:nth-child(odd){justify-self:end;padding-left:calc(10.5 * var(--us-vw));}
.us-faq:nth-child(even){justify-self:start;padding-right:calc(10.5 * var(--us-vw));}
.us-faq::before,.us-faq::after{content:"";position:absolute;border-radius:50%;background:#f4fcfc;box-shadow:inset -2px -2px 0 #cde9ee;}
.us-faq::before{width:calc(4 * var(--us-vw));height:calc(4 * var(--us-vw));bottom:calc(-2.6 * var(--us-vw));left:calc(11 * var(--us-vw));}
.us-faq::after{width:calc(2.4 * var(--us-vw));height:calc(2.4 * var(--us-vw));bottom:calc(-4.6 * var(--us-vw));left:calc(8.6 * var(--us-vw));}
.us-faq:nth-child(even)::before{left:auto;right:calc(11 * var(--us-vw));}.us-faq:nth-child(even)::after{left:auto;right:calc(8.6 * var(--us-vw));}
.us-faq__fish{position:absolute;z-index:1;bottom:calc(-1 * var(--us-vw));left:calc(-11 * var(--us-vw));width:calc(20 * var(--us-vw));height:calc(20 * var(--us-vw));object-fit:contain;pointer-events:none;}
.us-faq:nth-child(even) .us-faq__fish{left:auto;right:calc(-11 * var(--us-vw));scale:-1 1;}
.us-motion .us-faq__fish{animation:us-nod 3.4s ease-in-out infinite alternate;}
.us-motion .us-faq:nth-child(2n) .us-faq__fish{animation-duration:4.1s;animation-delay:-1.4s;}
@keyframes us-nod{from{translate:0 6%;rotate:-4deg}to{translate:0 -8%;rotate:5deg}}

/* the reply's form */
.us-replywrap{container-type:inline-size;max-width:460px;margin:0 auto;}
.us-reply{position:relative;text-align:center;}
.us-reply__by{margin-bottom:14px;}
/* the date on a line of its own */
.us-reply__by span{display:block;}
.us-reply .us-reply__by{font-size:17px;line-height:1.25;}
.us-choices{display:grid;gap:10px;}
.us-choice{display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;padding:0 16px;border:1px solid var(--us-line);border-radius:999px;background:rgba(255,255,255,.8);
  font-family:var(--us-body);font-style:italic;font-weight:500;font-size:19px;color:var(--us-ink);cursor:pointer;transition:background .25s,border-color .25s;-webkit-tap-highlight-color:transparent;}
.us-choice i{flex:none;width:14px;height:14px;border-radius:50%;border:1px solid var(--us-blue);transition:background .25s,box-shadow .25s;}
.us-choice:hover{border-color:var(--us-blue);}
.us-choice.is-on{background:#d9f1f3;border-color:var(--us-blue);}
.us-choice.is-on i{background:var(--us-blue);box-shadow:inset 0 0 0 2.5px #d9f1f3;}
.us-fields{display:grid;gap:20px;margin-top:24px;text-align:left;}
.us-line{display:grid;gap:2px;}
.us-line>span,.us-line__label{font:600 13px/1.5 var(--us-sc);letter-spacing:.14em;color:var(--us-soft);}
.us-field{width:100%;min-height:44px;padding:8px 2px;border:0;border-bottom:1px solid var(--us-line);border-radius:0;background:transparent;
  font-family:var(--us-body);font-weight:500;font-size:20px;line-height:1.35;color:var(--us-ink);outline:none;-webkit-appearance:none;appearance:none;transition:border-color .25s;}
.us-field:focus{border-bottom-color:var(--us-blue);box-shadow:0 1px 0 var(--us-blue);}
/* the site's bold blue focus outline (index.css :focus-visible, !important) is too hard for the
   card: its fields show their own softer focus instead */
.us-root .us-field:focus-visible{outline:none !important;}
/* the message: a soft rounded box, a gentle glow round it while they write */
textarea.us-field{resize:vertical;min-height:88px;padding:10px 14px;border:1px solid rgba(169,198,209,.75);border-radius:14px;
  background:rgba(255,255,255,.55);font-size:18px;line-height:1.4;transition:border-color .25s,box-shadow .25s;}
/* the message box's resize handle (bottom right corner) in the theme's blue, not the browser's grey (Chrome, Edge, Safari) */
textarea.us-field::-webkit-resizer{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M11 3 3 11M11 7.5 7.5 11' stroke='%232f8ba0' stroke-width='1.5' stroke-linecap='round' fill='none'/%3E%3C/svg%3E") right 2px bottom 2px / 11px 11px no-repeat;}
textarea.us-field:focus{border-color:rgba(108,145,163,.6);box-shadow:0 0 0 4px rgba(169,203,216,.28);}
.us-field--box{border:1px solid #bcd3dc;border-radius:12px;padding:10px 14px;font-size:17px;line-height:1.5;background:rgba(255,255,255,.85);}
.us-qlabel{display:block;margin-bottom:6px;}
.us-count-pick .us-line__label{display:block;}
.us-counts{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;}
.us-n{width:46px;height:46px;border-radius:50%;border:1px solid var(--us-line);background:rgba(255,255,255,.8);display:inline-grid;place-items:center;padding:0;line-height:1;font-family:var(--us-display);font-weight:600;font-size:19px;font-variant-numeric:lining-nums;color:var(--us-ink);cursor:pointer;transition:background .2s,color .2s,border-color .2s;}
.us-n.is-on{background:var(--us-blue);border-color:var(--us-blue);color:#fff;}
/* "More": a pill after 1-5, which opens a box to type the number of guests in */
.us-n--more{width:auto;padding:0 18px;border-radius:999px;font:italic 500 17px/1 var(--us-body);}
/* narrow phones: circles shrink a touch so 1-5 and "More" stay on one row */
.us-counts{gap:clamp(5px,calc(1.6 * var(--us-vw)),8px);}.us-n{width:clamp(38px,calc(10.8 * var(--us-vw)),46px);height:clamp(38px,calc(10.8 * var(--us-vw)),46px);font-size:clamp(17px,calc(4.6 * var(--us-vw)),19px);}.us-n--more{width:auto;padding:0 clamp(11px,calc(3.2 * var(--us-vw)),16px);font-size:clamp(15px,calc(4.1 * var(--us-vw)),17px);}
.us-count-type{margin-top:14px;}
.us-count-type .us-field{max-width:140px;}
.us-count-type .us-small{margin:4px 0 0;}
.us-line>span,.us-line__label{letter-spacing:0;font-size:14px;}
.us-field{font-size:18px;}
.us-choices{justify-content:center;gap:9px;}
.us-choice{position:relative;width:206px;min-height:38px;gap:8px;padding:0 14px;font-style:normal;font-weight:700;font-size:15px;background:#fff;}
.us-choice::after{content:"";position:absolute;inset:-4px 0;}
.us-choice i{width:12px;height:12px;}
.us-n--more{font-style:normal;font-weight:700;}
.us-counts{gap:clamp(4px,calc(1.4 * var(--us-vw)),7px);}.us-n{width:clamp(32px,calc(9.7 * var(--us-vw)),42px);height:clamp(32px,calc(9.7 * var(--us-vw)),42px);}.us-n--more{width:auto;padding:0 clamp(9px,calc(2.8 * var(--us-vw)),14px);font-size:15px;}
.us-reply__star{width:92px;height:auto;margin:0 auto 10px;}
.us-reply--done .us-btn{margin-top:18px;}
.us-reply__thanks{margin:2px 0 8px;font-family:var(--us-display);line-height:1.1;font-weight:700;font-size:clamp(34px,11cqw,44px);color:var(--us-blue-dp);}

/* ---------- the sea bed */
.us-end{position:relative;overflow:hidden;min-height:calc(100 * var(--us-sh));margin-top:calc(10 * var(--us-vw));padding-bottom:calc(90 * var(--us-vw));text-align:center;color:var(--us-ink);}
.us-end__words{position:relative;z-index:2;padding:max(calc(34 * var(--us-vw)),calc(17 * var(--us-sh))) 26px 0;}
/* light behind the words, where they run over the rocks and plants */
.us-end__words::before,.us-title::before{content:"";position:absolute;z-index:-1;inset:calc(8 * var(--us-vw)) -12% calc(-22 * var(--us-vw));background:radial-gradient(closest-side,rgba(214,240,245,.94) 0,rgba(214,240,245,.86) 58%,rgba(214,240,245,0) 100%);pointer-events:none;}
.us-title::before{inset:calc(-12 * var(--us-vw)) -8%;opacity:.85;}
.us-end .us-h2{color:var(--us-ink);}
.us-end .us-h2{font-size:clamp(42px,calc(12.5 * var(--us-vw)),54px);}
.us-end .us-p{margin-top:14px;font-size:16px;font-weight:600;line-height:1.28;text-wrap:balance;}
.us-end__sign{margin:14px 0 0;font:400 21px/1.2 var(--us-display);color:var(--us-coral);}
.us-maker{position:absolute;z-index:3;left:50%;translate:-50% 0;bottom:12px;margin:0;padding:6px 14px;border-radius:999px;background:rgba(255,253,248,.94);white-space:nowrap;font-size:14px;font-weight:600;color:var(--us-ink);}

/* ---------- the opening: one tall picture, sea bed at its foot and sky at its top, let down as the camera rises */
.us-cover{position:fixed;inset:0 max(0px,calc(50% - var(--us-w) / 2));z-index:60;overflow:hidden;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent;background:#5ba9bf;}
.us-cover:focus-visible .us-go{outline:3px solid var(--us-blue-dp);outline-offset:3px;}
.us-world{position:absolute;left:0;right:0;top:0;height:calc(${RISE + 100} * var(--us-sh));transform:translateY(calc(-${RISE} * var(--us-sh)));}
.us-world::after{top:calc(110 * var(--us-sh));}
/* the sky at its top is the boat screen's own, coming down with it: one sky all along, so nothing changes over at the end */
:is(.us-sealed,.us-diving) .us-hero>.us-sky{transform:translateY(calc(-${RISE} * var(--us-sh)));}
.us-diving .us-hero>.us-sky{animation:us-climb ${CLIMB}s cubic-bezier(${CLIMB_EASE.join()}) both;}
.us-diving .us-cover{background:none;}
.us-world>.us-rays{top:calc(75 * var(--us-sh) + 4 * var(--us-vw));height:calc(150 * var(--us-sh));bottom:auto;}
/* the water between the surface and the painted sea bed */
.us-world__in{position:absolute;inset:calc(max(100 * var(--us-sh),172 * var(--us-vw)) - .5 * var(--us-sh)) 0 0;background:radial-gradient(75% calc(26 * var(--us-sh)) at 62% calc(27 * var(--us-sh)),rgba(232,250,240,.6),rgba(232,250,240,0)),linear-gradient(180deg,var(--us-top) 0,#7cc6d8 10%,#4ca7c1 26%,#3488a8 42%,#4397b3 50%,var(--us-top) 60%);}
.us-landing{position:absolute;left:0;top:calc(${RISE} * var(--us-sh));width:100%;height:calc(100 * var(--us-sh));-webkit-mask:linear-gradient(transparent,#000 13%);mask:linear-gradient(transparent,#000 13%);}
.us-landing__bubbles{position:absolute;left:0;right:0;top:calc(${RISE} * var(--us-sh));height:calc(100 * var(--us-sh));}
/* the stingray: up from under the screen; then round and round, big in front going left, small at the back going right */
.us-rise span{display:block;}
.us-rise .us-a{position:relative;}
.us-motion .us-rise__in{animation:us-ray-up 5s cubic-bezier(.25,.5,.35,1) both;}
.us-motion .us-rise__x{animation:us-ray-x 6s cubic-bezier(.364,0,.636,1) infinite alternate;}
.us-motion .us-rise__y{transform-origin:54% 37%;animation:us-ray-y 6s cubic-bezier(.364,0,.636,1) -3s infinite alternate;}
@keyframes us-ray-x{from{transform:translateX(calc(-24 * var(--us-vw)))}to{transform:translateX(calc(27 * var(--us-vw)))}}
@keyframes us-ray-y{from{transform:translateY(calc(20 * var(--us-vw))) scale(1.05) rotate(-66deg)}to{transform:scale(.66) rotate(-4deg)}}
.us-motion .us-rise:not(.us-rise--go) *{animation-play-state:paused;}
/* the swim up: it glides up in front of the guest, turns, and swims off to the right */
.us-diving .us-rise{animation:us-ray-off ${CLIMB}s cubic-bezier(${CLIMB_EASE.join()}) both,us-ray-side 3.7s cubic-bezier(.45,.02,.75,.8) 1s both;}
@keyframes us-ray-up{from{transform:translateY(calc(62 * var(--us-sh)))}}
@keyframes us-ray-off{to{transform:translateY(calc(${17 - RISE} * var(--us-sh)))}}
@keyframes us-ray-side{to{translate:calc(98 * var(--us-vw))}}
@keyframes us-ray-lean{to{rotate:44deg}}
.us-diving .us-rise__in{animation:us-ray-up 5s cubic-bezier(.25,.5,.35,1) both,us-ray-lean 2.6s ease-in-out .9s both;}
/* the hermit crab's walk. .us-bed covers the painted sea bed exactly (1 x 2, on the foot of the screen); the moves are in
   its hundredths, 0 being on top of the front rock. It rests there, goes on over the rock and off to the right, and comes in again */
.us-bed{position:absolute;left:50%;bottom:0;width:max(calc(100 * var(--us-vw)),calc(50 * var(--us-sh)));aspect-ratio:1/2;translate:-50% 0;pointer-events:none;}
.us-bed__spot{position:absolute;left:66%;top:78%;width:12%;height:5%;}
.us-hermit{position:absolute;inset:0;}
.us-hermit svg{position:absolute;left:63.5%;top:77.4%;width:17%;height:auto;overflow:visible;transform-origin:59% 93%;transform:rotate(-5deg);}
.us-hermit__claw{transform-box:fill-box;transform-origin:0 70%;}
.us-motion .us-hermit{animation:us-walk 28s linear .3s infinite both;}
.us-motion .us-hermit svg{animation:us-walk-tilt 28s ease-in-out .3s infinite both,us-walk-gait 28s linear .3s infinite both;}
.us-motion .us-hermit__claw{animation:us-wave 5s ease-in-out 14s infinite;}
.us-motion .us-bed:not(.us-bed--go) *{animation-play-state:paused;}
/* quick little runs with stops between them, then slower up the rock */
@keyframes us-walk{0%{transform:translate(-84.5%,8.95%)}12.16%,14.64%{transform:translate(-52.5%,9.05%)}23.21%{transform:translate(-30.5%,10.75%)}26.81%,28.54%{transform:translate(-21.5%,11.45%)}34.62%{transform:translate(-14.5%,7.6%)}40.38%{transform:translate(-8.5%,3.35%)}43.98%{transform:translate(-4.5%,1.05%)}46.79%{transform:none}73.21%{transform:none}95.71%,100%{transform:translate(41%,-1.6%)}}
@keyframes us-walk-tilt{0%,14.97%{transform:rotate(0)}20.59%,24.33%{transform:rotate(6deg)}28.07%{transform:rotate(-4deg)}32.75%,40.24%{transform:rotate(-42deg)}43.98%{transform:rotate(-22deg)}46.79%{transform:rotate(-5deg)}73.21%,100%{transform:rotate(-5deg)}}
@keyframes us-walk-gait{0%,11.7%{--us-go:1}12.4%,14.5%{--us-go:0}15.21%,26.2%{--us-go:1}27.04%,28.31%{--us-go:0}29.24%,45.38%{--us-go:.75}46.79%{--us-go:0}72.5%{--us-go:0}74.29%,100%{--us-go:.85}}
/* one step: the foot stays put on the ground while the body passes over it, then lifts and swings ahead.
   --us-go is how big the steps are: 1 to the right, -1 to the left, 0 standing */
@property --us-go{syntax:"<number>";inherits:true;initial-value:0;}
.us-motion .us-leg{animation:us-step .36s linear infinite;}
.us-motion .us-leg:nth-of-type(3n+2){animation-delay:-.12s;}
.us-motion .us-leg:nth-of-type(3n){animation-delay:-.24s;}
.us-motion .us-step-body{animation:us-step-body .36s ease-in-out infinite;}
@keyframes us-step{0%,100%{transform:rotate(calc(var(--us-go) * -20deg))}58%{transform:rotate(calc(var(--us-go) * 20deg))}80%{transform:translateY(calc(max(var(--us-go),var(--us-go) * -1) * -5px)) rotate(0deg)}}
@keyframes us-step-body{0%,50%,100%{transform:none}25%{transform:translateY(calc(max(var(--us-go),var(--us-go) * -1) * -2.4px)) rotate(calc(var(--us-go) * .8deg))}75%{transform:translateY(calc(max(var(--us-go),var(--us-go) * -1) * -2.4px)) rotate(calc(var(--us-go) * -.8deg))}}
/* the red crab: from behind the left rock (the mask) to the front, bigger as it comes; a rest there, then off the
   screen to the left, and out from behind the rock again */
.us-behind{position:absolute;inset:0;-webkit-mask:url(/event-templates/under-the-sea/behind.webp?v=103) 0 0/100% 100%;mask:url(/event-templates/under-the-sea/behind.webp?v=103) 0 0/100% 100%;}
.us-crab{position:absolute;inset:0;}
.us-crab svg{position:absolute;left:39.7%;top:80.2%;width:17.5%;height:auto;overflow:visible;transform-origin:50% 93%;}
.us-motion .us-crab{animation:us-scuttle 28s linear .8s infinite both;}
.us-motion .us-crab svg{animation:us-scuttle-size 28s linear .8s infinite both,us-scuttle-gait 28s linear .8s infinite both;}
.us-motion .us-claw{animation:us-claw-l 7s ease-in-out 5s infinite;}
.us-motion .us-claw--r{animation-name:us-claw-r;}
@keyframes us-scuttle{0%{transform:translate(-25.5%,-17.5%)}13.95%,15.72%{transform:translate(-4.4%,-17.5%)}26.08%,27.5%{transform:translate(7.6%,-13.25%)}36.8%,37.86%{transform:translate(-4.4%,-7.5%)}44.29%{transform:none}60.71%{transform:none}75.71%,79.29%{transform:translate(-29%,1.4%)}95.36%,100%{transform:translate(-61%,2%)}}
@keyframes us-scuttle-size{0%{transform:scale(.42)}13.95%,15.72%{transform:scale(.44)}26.08%,27.5%{transform:scale(.55)}36.8%,37.86%{transform:scale(.73)}44.29%{transform:none}100%{transform:none}}
@keyframes us-scuttle-gait{0%,13.51%{--us-go:1}13.95%,15.72%{--us-go:0}16.16%,25.69%{--us-go:1}26.08%,27.5%{--us-go:0}27.9%,36.4%{--us-go:-1}36.8%,37.86%{--us-go:0}38.31%,43.62%{--us-go:1}44.29%{--us-go:0}60%{--us-go:0}61.07%,75%{--us-go:-1}76.07%,78.93%{--us-go:0}80%,100%{--us-go:-1}}
@keyframes us-claw-l{0%,24%,100%{transform:none}6%,18%{transform:rotate(16deg)}12%{transform:rotate(3deg)}}
@keyframes us-claw-r{0%,2%,27%,100%{transform:none}9%,21%{transform:rotate(-16deg)}15%{transform:rotate(-3deg)}}
@keyframes us-wave{0%,24%,100%{transform:none}5%,15%{transform:rotate(-32deg)}10%,20%{transform:rotate(-8deg)}}
.us-end__ray{left:32%;bottom:min(calc(58 * var(--us-vw)),calc(26 * var(--us-sh)));width:33%;}
.us-layer,.us-escort{position:absolute;inset:0;transform:translateY(calc(-${RISE} * var(--us-sh)));}
.us-hazy{opacity:.55;}
/* the background's layers (art.tsx: Depth): inside the open water, behind everything; and one in front of it all */
.us-world__in{overflow:hidden;}
.us-root .us-depth{position:absolute;height:auto;pointer-events:none;transform:translateY(var(--slide));}
.us-depth--near{-webkit-mask:linear-gradient(transparent,#000 14%,#000 80%,transparent);mask:linear-gradient(transparent,#000 14%,#000 80%,transparent);}
.us-water .us-currents{-webkit-mask:linear-gradient(#000 62%,transparent 96%);mask:linear-gradient(#000 62%,transparent 96%);}
.us-world__in .us-currents{-webkit-mask:linear-gradient(transparent,#000 9%);mask:linear-gradient(transparent,#000 9%);}
.us-near{position:absolute;inset:0;pointer-events:none;transform:translateY(calc(-${RISE} * var(--us-sh)));}
.us-sealed .us-near{visibility:hidden;}
.us-diving .us-depth{animation:us-climb ${CLIMB}s cubic-bezier(${CLIMB_EASE.join()}) both;}
/* nobody out there moves until the guest is on the way */
.us-sealed .us-layer *,.us-sealed .us-world__in *,.us-sealed .us-world>.us-rays *,
.us-sealed :is(.us-hero,.us-deep) *,.us-diving .us-deep *{animation-play-state:paused !important;}
/* …and the page under the opening is laid out at the tap, while all is still: later it would jolt the boat */
.us-sealed .us-deep{content-visibility:hidden;contain-intrinsic-height:100vh;}
.us-reef__bubbles{position:absolute;left:0;right:0;top:calc(112 * var(--us-sh));height:calc(104 * var(--us-sh));}
/* a slow phone gets fewer of them */
.us-lite .us-bubbles i:nth-child(n+13){display:none;}
.us-escort__bed{position:absolute;left:0;right:0;top:calc(${RISE} * var(--us-sh));height:calc(100 * var(--us-sh));}
.us-swimmer>.us-a{position:relative;}
.us-diving .us-swimmer{animation:us-swimmer ${CLIMB}s linear both;}
@keyframes us-swimmer{from{translate:var(--from)}to{translate:var(--to)}}
/* the dolphins' leaps, each --lag after the first: across at one speed, up and down like a thrown ball, nose along the arc; the front wave hides it in the water */
.us-leap{position:absolute;left:0;right:0;top:0;height:0;visibility:hidden;}
.us-leap>div{position:absolute;inset:0;}
.us-leap__fish{position:relative;width:calc(var(--size) * var(--us-vw));}
.us-diving .us-leap{visibility:visible;}
.us-diving .us-leap__x{animation:us-leap-x 1.7s linear calc(${CLIMB - 2.55}s + var(--lag)) both;}
.us-diving .us-leap__y{animation:us-leap-y .85s cubic-bezier(.2,.6,.4,1) calc(${CLIMB - 2.55}s + var(--lag)) 2 alternate both;}
.us-diving .us-leap__fish{animation:us-leap-turn 1.7s linear calc(${CLIMB - 2.55}s + var(--lag)) both;}
@keyframes us-leap-x{from{transform:translateX(calc(-14 * var(--us-vw)))}to{transform:translateX(calc(66 * var(--us-vw)))}}
@keyframes us-leap-y{from{transform:translateY(calc(12 * var(--us-vw)))}to{transform:translateY(calc(var(--up) * -1 * var(--us-vw)))}}
@keyframes us-leap-turn{from{transform:rotate(-58deg)}50%{transform:rotate(0)}to{transform:rotate(58deg)}}
.us-splash{position:absolute;top:calc(1 * var(--us-vw));}
.us-splash i{position:absolute;width:calc(2.6 * var(--us-vw));height:calc(3.4 * var(--us-vw));margin:0 calc(-1.3 * var(--us-vw));border-radius:60% 60% 50% 50%/80% 80% 40% 40%;background:#eafaff;opacity:0;rotate:var(--a);}
.us-diving .us-splash i{animation:us-splash .75s cubic-bezier(.2,.7,.5,1) calc(${CLIMB - 2.42}s + var(--lag)) both;}
.us-diving .us-splash--in i{animation-delay:calc(${CLIMB - 1.06}s + var(--lag));}
@keyframes us-splash{0%{opacity:0;transform:none}20%{opacity:1}100%{opacity:0;transform:translateY(calc(var(--d) * -1 * var(--us-vw))) scale(.5)}}
.us-title{position:absolute;z-index:2;left:0;right:0;top:calc(${RISE + 10.5} * var(--us-sh));padding:0 12px;text-align:center;}
.us-title p{margin:0;}
.us-title__over{font:400 min(calc(5.6 * var(--us-vw)),calc(2.8 * var(--us-sh)))/1.3 var(--us-display);letter-spacing:.01em;color:var(--us-coral);}
.us-title__name{margin-top:calc(.7 * var(--us-sh)) !important;font:400 min(calc(var(--n) * var(--us-vw)),calc(var(--n) * .47 * var(--us-sh)))/1.05 var(--us-display);color:var(--us-ink);white-space:nowrap;}
.us-title__big{margin-top:calc(1 * var(--us-sh)) !important;color:#1b4a60;}
.us-lettering{display:flex;flex-direction:column;align-items:center;font:400 16px/.86 var(--us-display);}
.us-lettering--wrap{display:block;font-size:min(calc(19 * var(--us-vw)),calc(9 * var(--us-sh)));line-height:.92;text-wrap:balance;}
.us-lettering>span{display:flex;font-size:min(calc(var(--s) * var(--us-vw)),calc(var(--s) * .46 * var(--us-sh)));}
.us-lettering i{display:block;font-style:normal;}
.us-lettering>.us-lettering__small{align-items:center;gap:.3em;margin:.3em 0 .22em;font-size:min(calc(8.8 * var(--us-vw)),calc(4.1 * var(--us-sh)));line-height:.9;color:var(--us-coral);}
.us-lettering__small svg{width:1.5em;height:auto;color:#4a7468;}
.us-lettering__small svg:last-child{transform:scaleX(-1);}
/* a painted patch, not quite even */
.us-go{position:absolute;z-index:3;left:50%;top:calc(47 * var(--us-sh));translate:-50% 0;white-space:nowrap;margin:0;padding:13px 30px 14px;border-radius:30px 26px 32px 24px/27px 30px 25px 31px;background:var(--us-coral);color:#fff8ec;font:400 clamp(18px,calc(5.1 * var(--us-vw)),22px)/1 var(--us-display);animation:us-nudge 2.4s ease-in-out infinite alternate;}
@keyframes us-nudge{to{transform:translateY(-5px)}}
.us-rush{position:absolute;inset:0;pointer-events:none;}
.us-rush i{top:100%;opacity:0;}
.us-diving .us-cover{cursor:default;animation:us-gone .6s ease ${CLIMB + 0.1}s both;}
.us-diving .us-go{animation:us-off .3s ease both;}
.us-diving .us-world,.us-diving .us-layer,.us-diving .us-escort,.us-diving .us-near{animation:us-climb ${CLIMB}s cubic-bezier(${CLIMB_EASE.join()}) both;}
.us-diving .us-rush{animation:us-off-soft .4s ease 3.4s both;}
.us-diving .us-rush i{animation-name:us-rush;animation-timing-function:ease-in;animation-fill-mode:both;}
@keyframes us-climb{to{transform:translateY(0)}}
@keyframes us-gone{to{opacity:0;visibility:hidden}}
@keyframes us-off{to{opacity:0;transform:scale(.8)}}
@keyframes us-off-soft{to{opacity:0}}
@keyframes us-rush{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}50%{transform:translate(10px,calc(-65 * var(--us-sh)))}90%{opacity:.9}100%{opacity:0;transform:translate(-6px,calc(-130 * var(--us-sh)))}}
/* the name and the rest settle in the sky once we're up */
.us-boot.us-sealed [data-h]{opacity:0;}
.us-boot:not(.us-sealed) [data-h]{animation:us-rise .8s cubic-bezier(.2,.9,.3,1.15) calc(${CLIMB + 0.05}s + var(--i) * .11s) both;}
/* and the boat sails in with them */
.us-boot.us-sealed .us-dinghy{opacity:0;}
.us-boot:not(.us-sealed) .us-dinghy{animation:us-sail-in 3.6s cubic-bezier(.25,.6,.2,1) ${CLIMB + 0.05}s both;}
@keyframes us-sail-in{from{transform:translateX(calc(-112 * var(--us-vw)))}}
@keyframes us-rise{from{opacity:0;transform:translateY(34px) scale(.94)}}
.us-motion [data-reveal]{transition:opacity .7s ease,transform .7s ease;}

/* the gallery card (4:3, and wide: the words at a phone's size in the middle of the sky) */
.us-root.us-gallery{--us-vw:calc(var(--us-w) / 172);}
.us-gallery .us-hero{min-height:0;aspect-ratio:4/3;}
.us-gallery .us-dinghy{--boat:calc(82 * var(--us-vw));height:calc(97 * var(--us-vw));}
.us-gallery .us-sail__words{inset:17% 4% 19% 7%;}.us-gallery .us-hero__over{font-size:calc(4.2 * var(--us-vw));}.us-gallery .us-name{font-size:calc(14 * var(--us-vw) * var(--us-name-k,1));}.us-gallery .us-hero__under{font-size:calc(6.8 * var(--us-vw));}.us-gallery .us-hero__date{margin-top:calc(2 * var(--us-vw));}
.us-gallery .us-surface{height:27%;}
.us-gallery .us-cloud--a{left:3%;top:14%;width:20%;}.us-gallery .us-cloud--b{right:2%;top:8%;width:23%;}.us-gallery .us-cloud--c{right:10%;top:44%;width:15%;}
.us-gallery .us-hero__fish{width:14% !important;}
@media (prefers-reduced-motion:reduce){.us-root *,.us-root *::before,.us-root *::after{animation:none !important;transition:none !important;}}
`;

// The computer's view: pale water round the phone, and the phone itself. Its transform makes it the frame the opening
// (position: fixed) fills, as a phone's screen is on a phone.
export const US_DESK_CSS = `
.us-desk{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;gap:clamp(48px,8vw,140px);padding:0 24px;background:#d3f0fd;color:#17405c;font-family:"Nunito",system-ui,sans-serif;}
.us-desk__sea{position:absolute;inset:0;overflow:hidden;pointer-events:none;}
.us-desk__sea .us-sky{--us-sh:1vh;--us-vw:7px;}
.us-desk__sea .us-surface{height:13%;}
/* an island at each side, in the room beside the words and the phone, so none of it is behind the words */
.us-isles{position:absolute;left:0;right:0;bottom:calc(100% - 14px);height:62px;--side:min(440px,calc((100vw - 372px - clamp(48px,8vw,140px) - var(--us-pw)) / 2 - 12px));}
.us-isles img{position:absolute;bottom:calc(100% - 14px);left:0;width:var(--side);height:auto;}
.us-isles img+img{left:auto;right:0;}
.us-isles i{position:absolute;inset:0;background:url(/event-templates/under-the-sea/far-sea.webp?v=1) 50% 0/900px 70px repeat-x;}
.us-desk__sea .us-wave{width:calc(100% + 900px);}
.us-desk__sea .us-cloud--a{left:3%;top:9%;width:210px;}.us-desk__sea .us-cloud--b{right:3%;top:16%;width:250px;}.us-desk__sea .us-cloud--c{right:12%;top:58%;width:170px;}
.us-desk__sea .us-boat{left:4%;width:128px;top:-110px;}
.us-desk__sea .us-boat{animation:us-sail-far 80s linear infinite;}
@keyframes us-sail-far{84%{transform:translateX(100vw)}84.01%{transform:translateX(calc(-4vw - 200px))}}
@media (prefers-reduced-motion:reduce){.us-desk__sea .us-boat{animation:none;}}
.us-desk__aside{position:relative;max-width:372px;text-align:left;}
.us-desk__aside p{margin:0;}
.us-desk .us-desk__name{margin:0 0 14px;font:400 50px/1.05 "Caprasimo",Georgia,serif;letter-spacing:-.02em;color:#1b4a60;}
.us-desk .us-desk__d{margin:0 0 22px;font-size:18px;font-weight:500;line-height:24px;text-wrap:balance;}
.us-desk__cta{display:inline-block;padding:12px 26px;border-radius:999px;background:var(--us-cta,#b8443c);color:#fff;font:700 15.2px/19px "Nunito",system-ui,sans-serif;text-decoration:none;transition:background-color .2s ease;}
@media (hover:hover){.us-desk__cta:hover{background:var(--us-cta-dp,#a43a33);}}
.us-desk.us-rose{--us-cta:#c2376b;--us-cta-dp:#a82c5a;}
.us-desk__cta:focus-visible{outline:3px solid #0f6480;outline-offset:3px;}
.us-desk__scan{display:flex;align-items:center;gap:18px;margin-top:32px;padding-top:28px;border-top:1px solid rgba(31,100,120,.22);}
.us-desk__scan img{flex:none;width:112px;height:112px;}
.us-desk__k{font-size:15.4px;font-weight:700;line-height:20px;}
.us-desk .us-desk__t{margin-top:4px;font-size:15px;font-weight:500;line-height:1.25;}
.us-desk__phone{position:relative;flex:none;width:var(--us-pw);height:var(--us-ph);overflow:hidden;transform:translateZ(0);border-radius:44px;background:#d9f4fd;box-shadow:0 0 0 1px rgba(31,100,120,.18),0 30px 80px -30px rgba(20,80,100,.5);}
.us-desk__scroll{position:absolute;inset:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;}
.us-desk__scroll::-webkit-scrollbar{display:none;}
.us-desk--off,.us-desk--off .us-desk__phone,.us-desk--off .us-desk__scroll{display:contents;}
`;
