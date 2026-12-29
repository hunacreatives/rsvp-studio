// Icons for the "All included" grid in the carousel art's style: flat shapes mixing its colours
// (sky, navy, coral, periwinkle, yellow, green, pink), two tones where they help the meaning.
// Each plays a short sequence of two or three small moves, then holds, on a 5s loop. Sized by
// font-size (1em). Reduced motion shows each icon finished and still: every element's resting
// style is its final state, and the extras (sparkles, ripples, trails) rest hidden.

import type { CSSProperties, ReactNode } from "react";

export type FeatureIconName =
  | "link" | "rsvp" | "guests" | "bell" | "pin" | "calendar" | "music" | "plane"
  // the apps an invitation is shared on (Milestone page, "Made to be shared")
  | "messenger" | "viber" | "instagram" | "email"
  // the plan cards' features (Milestone page, "Two ways to celebrate")
  | "cards" | "heart" | "clock" | "sparkle" | "tap" | "globe" | "pen" | "wand"
  // someone to talk to (Contact page)
  | "support"
  // what you get (Save the Date page)
  | "photo" | "film"
  // free with every website (RSVP page)
  | "chat" | "lock"
  // everything free (Mesa, the seating chart maker)
  | "door" | "cloud" | "phone" | "table" | "download" | "share"
  // coordinators (Partners page), how it works (/build), the case studies
  | "key" | "gift" | "palette" | "gamepad" | "trophy";

// The carousel art's palette.
const SKY = "#62b5da";
const NAVY = "#24275b";
const CORAL = "#ef795a";
const PERI = "#4662ae";
const YELLOW = "#f7cb46";
const GREEN = "#7fd1a2";
const PINK = "#ed8bb9";
const CREAM = "#fffdf8";

// Render <FeatureIconStyles /> once next to the icons.
const CSS = `
.fi { overflow: visible; }
.fi .a {
  transform-box: fill-box; transform-origin: center;
  animation-duration: 5s; animation-iteration-count: infinite; animation-fill-mode: both;
  animation-timing-function: cubic-bezier(.3,.7,.4,1); animation-delay: var(--fi-delay, 0s);
}
.fi-join-a { animation-name: fi-join-a; }
.fi-join-b { animation-name: fi-join-b; }
.fi-snap { animation-name: fi-snap; }
.fi-spark { animation-name: fi-spark; opacity: 0; transform-box: view-box !important; }
.fi-draw { animation-name: fi-draw; stroke-dasharray: 1; }
.fi-pop { animation-name: fi-pop; }
.fi-grow { animation-name: fi-grow; }
.fi-ripple { animation-name: fi-ripple; opacity: 0; }
.fi-in { animation-name: fi-in; }
.fi-nod { animation-name: fi-nod; }
.fi-ring { animation-name: fi-ring; transform-origin: 50% 0 !important; }
.fi-swing { animation-name: fi-swing; }
.fi-flick { animation-name: fi-flick; opacity: 0; }
.fi-drop { animation-name: fi-drop; transform-origin: 50% 100% !important; }
.fi-shadow { animation-name: fi-shadow; }
.fi-dot { animation-name: fi-dot; }
.fi-bob { animation-name: fi-bob; }
.fi-float { animation-name: fi-float; opacity: 0; }
.fi-fly { animation-name: fi-fly; }
.fi-trail { animation-name: fi-trail; opacity: 0; }
.fi-hover { animation: fi-hover 2.4s ease-in-out infinite alternate; }
@keyframes fi-join-a { 0%, 6% { transform: translateX(-1.4px); } 20%, 86% { transform: none; } 100% { transform: translateX(-1.4px); } }
@keyframes fi-join-b { 0%, 6% { transform: translateX(1.4px); } 20%, 86% { transform: none; } 100% { transform: translateX(1.4px); } }
@keyframes fi-snap { 0%, 20% { transform: none; } 25% { transform: scale(1.1); } 30%, 100% { transform: none; } }
@keyframes fi-spark { 0%, 23% { opacity: 0; transform: scale(.5); } 29% { opacity: 1; transform: none; } 42%, 100% { opacity: 0; transform: scale(1.15); } }
@keyframes fi-draw { 0%, 8% { stroke-dashoffset: 1; } 24%, 86% { stroke-dashoffset: 0; } 98%, 100% { stroke-dashoffset: 1; } }
@keyframes fi-pop { 0%, 10% { transform: scale(0); } 18% { transform: scale(1.15); } 24%, 86% { transform: none; } 96%, 100% { transform: scale(0); } }
@keyframes fi-grow { 0%, 2% { transform: scale(.6); opacity: 0; } 12% { transform: scale(1.08); opacity: 1; } 18%, 88% { transform: none; opacity: 1; } 98%, 100% { transform: scale(.6); opacity: 0; } }
@keyframes fi-ripple { 0%, 24% { opacity: 0; transform: scale(.8); } 28% { opacity: .9; } 48%, 100% { opacity: 0; transform: scale(1.6); } }
@keyframes fi-in { 0%, 6% { transform: translateX(1.6px); opacity: 0; } 20%, 86% { transform: none; opacity: 1; } 100% { transform: translateX(1.6px); opacity: 0; } }
@keyframes fi-nod { 0%, 20% { transform: none; } 24% { transform: translateY(-.7px); } 28% { transform: none; } 31% { transform: translateY(-.35px); } 34%, 100% { transform: none; } }
@keyframes fi-ring { 0%, 6% { transform: none; } 10% { transform: rotate(10deg); } 14% { transform: rotate(-8deg); } 18% { transform: rotate(5deg); } 22% { transform: rotate(-3deg); } 26%, 100% { transform: none; } }
@keyframes fi-swing { 0%, 6% { transform: none; } 10% { transform: translateX(-.7px); } 14% { transform: translateX(.6px); } 18% { transform: translateX(-.4px); } 22% { transform: translateX(.2px); } 26%, 100% { transform: none; } }
@keyframes fi-flick { 0%, 6% { opacity: 0; } 9% { opacity: 1; } 13% { opacity: .25; } 17% { opacity: 1; } 24%, 100% { opacity: 0; } }
@keyframes fi-drop { 0%, 4% { transform: translateY(-3.5px); opacity: 0; } 15% { transform: none; opacity: 1; } 19% { transform: scale(1.08, .88); } 24%, 86% { transform: none; opacity: 1; } 100% { transform: translateY(-3.5px); opacity: 0; } }
@keyframes fi-shadow { 0%, 4% { transform: scale(.3); opacity: 0; } 15%, 86% { transform: none; opacity: 1; } 100% { transform: scale(.3); opacity: 0; } }
@keyframes fi-dot { 0%, 4% { transform: scale(0); opacity: 0; } 10% { transform: scale(1.3); opacity: 1; } 14%, 88% { transform: none; opacity: 1; } 96%, 100% { transform: scale(0); opacity: 0; } }
@keyframes fi-bob { 0%, 6% { transform: none; } 13% { transform: translateY(-1.2px) rotate(-4deg); } 20% { transform: none; } 26% { transform: translateY(-.6px) rotate(3deg); } 32%, 100% { transform: none; } }
@keyframes fi-float { 0%, 10% { opacity: 0; transform: scale(.5); } 16% { opacity: 1; transform: none; } 44%, 100% { opacity: 0; transform: translate(1.2px, -3.2px); } }
@keyframes fi-fly { 0%, 4% { transform: translate(-3px, 3px); opacity: 0; } 20%, 86% { transform: none; opacity: 1; } 96%, 100% { transform: translate(3px, -3px); opacity: 0; } }
@keyframes fi-trail { 0%, 10% { opacity: 0; } 18% { opacity: .9; } 42%, 100% { opacity: 0; } }
@keyframes fi-hover { from { transform: none; } to { transform: translateY(-.45px); } }
/* The share icons (Milestone page): a 3.6s loop that never stops and never jumps: every move
   returns to where it began, and lines draw in, then carry on out the far end. */
.fi .s {
  transform-box: fill-box; transform-origin: center;
  animation-duration: 3.6s; animation-iteration-count: infinite; animation-fill-mode: both;
  animation-timing-function: cubic-bezier(.45,0,.25,1); animation-delay: var(--fi-delay, 0s);
}
.fs-breathe { animation-name: fs-breathe; }
.fs-sweep { animation-name: fs-sweep; stroke-dasharray: 1; }
.fs-ring { animation-name: fs-ring; transform-origin: 30% 30% !important; }
.fs-wave { animation-name: fs-wave; }
.fs-shutter { animation-name: fs-shutter; }
.fs-flash { animation-name: fs-flash; }
.fs-spark { animation-name: fs-spark; opacity: 0; transform-box: view-box !important; }
.fs-float { animation-name: fs-float; animation-timing-function: ease-in-out; }
.fs-ping { animation-name: fs-ping; }
.fs-ripple { animation-name: fs-ripple; opacity: 0; }
@keyframes fs-breathe { 0%, 100% { transform: none; } 45% { transform: scale(1.07) translateY(-.25px); } }
@keyframes fs-sweep { 0% { stroke-dashoffset: 1; } 32%, 62% { stroke-dashoffset: 0; } 94%, 100% { stroke-dashoffset: -1; } }
@keyframes fs-ring { 0%, 8%, 44%, 100% { transform: none; } 13%, 31% { transform: rotate(14deg); } 18%, 36% { transform: rotate(-12deg); } 23% { transform: rotate(9deg); } 40% { transform: rotate(-4deg); } }
@keyframes fs-wave { 0%, 6% { opacity: 0; transform: translate(-.5px, .5px); } 22%, 40% { opacity: 1; transform: none; } 60%, 100% { opacity: 0; transform: translate(.6px, -.6px); } }
@keyframes fs-shutter { 0%, 52%, 100% { transform: none; } 60% { transform: scale(.68); } 70% { transform: scale(1.1); } 78% { transform: none; } }
@keyframes fs-flash { 0%, 58%, 100% { transform: none; } 66% { transform: scale(1.8); } 76% { transform: none; } }
@keyframes fs-spark { 0%, 62% { opacity: 0; transform: scale(.5); } 68% { opacity: 1; transform: none; } 84%, 100% { opacity: 0; transform: scale(1.2); } }
@keyframes fs-float { 0%, 100% { transform: none; } 50% { transform: translateY(-.7px) rotate(-2deg); } }
@keyframes fs-ping { 0%, 22% { transform: scale(0); } 30% { transform: scale(1.3); } 36%, 82% { transform: none; } 92%, 100% { transform: scale(0); } }
@keyframes fs-ripple { 0%, 28% { opacity: 0; transform: scale(.8); } 32% { opacity: .9; } 58%, 100% { opacity: 0; transform: scale(2.1); } }
.fs-fan-b { animation-name: fs-fan-b; }
.fs-fan-f { animation-name: fs-fan-f; }
.fs-beat { animation-name: fs-beat; }
.fs-spin { animation-name: fs-spin; animation-timing-function: linear; transform-box: view-box !important; }
.fs-seats { animation-name: fs-spin; animation-duration: 14.4s !important; animation-timing-function: linear !important; transform-box: view-box !important; }
.fs-twinkle { animation-name: fs-twinkle; }
.fs-tap { animation-name: fs-tap; }
.fs-turn { animation-name: fs-turn; animation-timing-function: ease-in-out; }
.fs-write { animation-name: fs-write; animation-timing-function: ease-in-out; }
.fs-wand { animation-name: fs-wand; transform-box: view-box !important; }
@keyframes fs-fan-b { 0%, 100% { transform: none; } 45%, 60% { transform: translateX(-.7px) rotate(-7deg); } }
@keyframes fs-fan-f { 0%, 100% { transform: none; } 45%, 60% { transform: translateX(.5px) rotate(5deg); } }
@keyframes fs-beat { 0%, 34%, 100% { transform: none; } 10% { transform: scale(1.14); } 18% { transform: scale(.98); } 26% { transform: scale(1.08); } }
@keyframes fs-spin { from { transform: none; } to { transform: rotate(360deg); } }
@keyframes fs-twinkle { 0%, 100% { transform: none; } 40% { transform: scale(.8) rotate(-15deg); } 58% { transform: scale(1.06) rotate(4deg); } 70% { transform: none; } }
@keyframes fs-tap { 0%, 14%, 40%, 100% { transform: none; } 24% { transform: translate(-.4px, -.4px) scale(.9); } }
@keyframes fs-turn { 0%, 100% { transform: none; } 50% { transform: scaleX(.3); } }
@keyframes fs-write { 0%, 100% { transform: none; } 30% { transform: translate(.9px, .25px); } 62% { transform: translate(1.8px, -.1px); } 80% { transform: translate(.6px, .1px); } }
@keyframes fs-wand { 0%, 100% { transform: none; } 30% { transform: rotate(-11deg); } 52% { transform: rotate(5deg); } 68% { transform: none; } }
@media (prefers-reduced-motion: reduce) { .fi .a, .fi .s, .fi .fi-hover { animation: none !important; } }
`;

// Shift one element's loop later, so a shared move plays as a later step of the sequence.
const later = (s: number): CSSProperties => ({ animationDelay: `calc(var(--fi-delay, 0s) + ${s}s)` });

// Three short rays bursting out from (x, y) around angle a (degrees), d1..d2 from it.
function Spark({ x, y, a, d1, d2, color = YELLOW, cls = "a fi-spark" }: { x: number; y: number; a: number; d1: number; d2: number; color?: string; cls?: string }) {
  const d = [a - 35, a, a + 35]
    .map((deg) => {
      const r = (deg * Math.PI) / 180;
      const p = (k: number) => `${(x + Math.cos(r) * k).toFixed(2)} ${(y + Math.sin(r) * k).toFixed(2)}`;
      return `M${p(d1)}L${p(d2)}`;
    })
    .join("");
  // transform-box is the view box, whose origin is user-space 0,0: (x, y) is used as is.
  return <path className={cls} d={d} stroke={color} strokeWidth=".55" style={{ transformOrigin: `${x}px ${y}px` }} />;
}

const ICONS: Record<FeatureIconName, ReactNode> = {
  // The links slide together and snap, then a yellow sparkle.
  link: (
    <>
      <g className="a fi-snap">
        <g transform="rotate(-45 12 12)">
          <rect className="a fi-join-a" x="4.9" y="9.8" width="7.9" height="4.4" rx="2.2" stroke={SKY} strokeWidth="1.1" />
          <rect className="a fi-join-b" x="11.2" y="9.8" width="7.9" height="4.4" rx="2.2" stroke={CORAL} strokeWidth="1.1" />
        </g>
      </g>
      <Spark x={12} y={12} a={-135} d1={4.3} d2={5.8} />
    </>
  ),
  // The circle pops in, the check draws, a soft ripple spreads.
  rsvp: (
    <>
      <circle className="a fi-ripple" cx="12" cy="12" r="6" stroke={GREEN} strokeWidth=".5" />
      <g className="a fi-grow">
        <circle cx="12" cy="12" r="6" fill={GREEN} />
      </g>
      <path className="a fi-draw" d="M9.4 12.1l1.8 1.8 3.5-3.7" pathLength={1} stroke={NAVY} strokeWidth="1.1" style={later(0.45)} />
    </>
  ),
  // A second guest slides in, the first nods, a yellow plus pops.
  guests: (
    <>
      <g className="a fi-in" fill={SKY}>
        <circle cx="15.3" cy="10" r="1.9" />
        <path d="M13.9 13.8c2.3.2 3.9 1.8 3.9 3.8h-3.2z" />
      </g>
      <g fill={CORAL}>
        <circle className="a fi-nod" cx="10.2" cy="9.5" r="2.3" />
        <path d="M6 17.6a4.2 4 0 0 1 8.4 0z" />
      </g>
      <g className="a fi-pop" style={later(0.8)}>
        <circle cx="17.6" cy="7.4" r="1.3" fill={YELLOW} />
        <path d="M17.6 6.85v1.1M17.05 7.4h1.1" stroke={NAVY} strokeWidth=".4" />
      </g>
    </>
  ),
  // The bell rings (clapper swinging, sound marks flickering), then the dot pops.
  bell: (
    <>
      <path className="a fi-flick" d="M6.5 9.4q-1 1.6 0 3.2M17.5 9.4q1 1.6 0 3.2" stroke={CORAL} strokeWidth=".5" />
      <g className="a fi-ring" fill={YELLOW}>
        <circle cx="12" cy="7" r=".85" />
        <path d="M8.2 15v-3.3a3.8 3.8 0 0 1 7.6 0V15l1 1.2H7.2z" />
      </g>
      <circle className="a fi-swing" cx="12" cy="17.3" r="1" fill={NAVY} />
      <circle className="a fi-pop" cx="15.8" cy="8.2" r="1.3" fill={CORAL} style={later(0.3)} />
    </>
  ),
  // The pin drops and lands, its shadow grows, a ripple spreads, the centre pops.
  pin: (
    <>
      <g opacity=".15">
        <ellipse className="a fi-shadow" cx="12" cy="18.3" rx="1.7" ry=".45" fill={NAVY} />
      </g>
      <ellipse className="a fi-ripple" cx="12" cy="18.3" rx="1.9" ry=".6" stroke={CORAL} strokeWidth=".35" style={later(-0.4)} />
      <g className="a fi-drop">
        <path d="M12 17.8s-4.4-3.9-4.4-7.3a4.4 4.4 0 0 1 8.8 0c0 3.4-4.4 7.3-4.4 7.3z" fill={CORAL} />
        <circle className="a fi-pop" cx="12" cy="10.5" r="1.5" fill={CREAM} style={later(0.35)} />
      </g>
    </>
  ),
  // The dates appear one by one, then the yellow date pops and the calendar snaps.
  calendar: (
    <g className="a fi-snap" style={later(0.6)}>
      <rect x="6.5" y="7.6" width="11" height="10" rx="1.8" fill={SKY} />
      <path d="M6.5 10.5V9.4a1.8 1.8 0 0 1 1.8-1.8h7.4a1.8 1.8 0 0 1 1.8 1.8v1.1z" fill={CORAL} />
      <rect x="8.8" y="6.1" width="1.1" height="2.6" rx=".55" fill={NAVY} stroke="#fff" strokeWidth=".5" />
      <rect x="14.1" y="6.1" width="1.1" height="2.6" rx=".55" fill={NAVY} stroke="#fff" strokeWidth=".5" />
      {[[9, 12.9], [12, 12.9], [15, 12.9], [9, 15.4], [12, 15.4]].map(([cx, cy], n) => (
        <circle key={`${cx}-${cy}`} className="a fi-dot" cx={cx} cy={cy} r=".55" fill={CREAM} opacity=".8" style={later(n * 0.1)} />
      ))}
      <rect className="a fi-pop" x="13.9" y="14.3" width="2.2" height="2.2" rx=".5" fill={YELLOW} style={later(0.6)} />
    </g>
  ),
  // The notes bounce while little coloured dots float up from them.
  music: (
    <>
      <g className="a fi-bob">
        <path d="M10.5 15.4V8.7l5.8-1.4v6.1" stroke={PINK} strokeWidth="1" />
        <circle cx="9.2" cy="15.5" r="1.6" fill={PINK} />
        <circle cx="15" cy="13.4" r="1.6" fill={PINK} />
      </g>
      <circle className="a fi-float" cx="17.6" cy="8.6" r=".6" fill={YELLOW} />
      <circle className="a fi-float" cx="8.6" cy="9" r=".5" fill={SKY} style={later(0.45)} />
      <circle className="a fi-float" cx="18.4" cy="12" r=".45" fill={CORAL} style={later(0.9)} />
    </>
  ),
  // The plane flies in with a dashed trail, then hovers gently.
  plane: (
    <>
      <path className="a fi-trail" d="M5.2 18.8c1.1-.7 2.1-1.9 2.7-3.3s1.5-2.3 2.6-2.5" stroke={PERI} strokeWidth=".45" strokeDasharray=".8 .9" />
      <g className="a fi-fly">
        <g className="fi-hover">
          <path d="M17.6 6.4 6.2 10.9l4.6 2 2 4.7z" fill={SKY} />
          <path d="M17.6 6.4 10.8 12.9l2 4.7z" fill={PERI} />
        </g>
      </g>
    </>
  ),
  // The bubble breathes while its lightning bolt draws through it, over and over.
  messenger: (
    <>
      <g className="s fs-breathe">
        <path d="M12 6.3c-3.2 0-5.7 2.3-5.7 5.3 0 1.6.7 3.1 1.9 4.1v2.2l2.1-1.1c.5.1 1.1.2 1.7.2 3.2 0 5.7-2.3 5.7-5.4S15.2 6.3 12 6.3z" fill={SKY} />
      </g>
      <path className="s fs-sweep" d="M8.9 13.1l2.3-2.5 1.7 1.5 2.3-2.6" pathLength={1} stroke={CREAM} strokeWidth="1" />
    </>
  ),
  // The handset rings twice, the sound marks ripple out from it.
  viber: (
    <>
      <path d="M12 6.2c-3.4 0-5.6 1.5-5.6 5 0 2.4 1 3.8 2.6 4.4v2.2l2-1.8h1c3.4 0 5.6-1.4 5.6-4.8s-2.2-5-5.6-5z" fill={PERI} />
      <g className="s fs-ring">
        <path d="M9.6 8.9c.3-.3.7-.3.9 0l.7.9c.2.3.2.6 0 .9l-.4.4c.3.7.9 1.3 1.6 1.6l.4-.4c.2-.2.6-.3.9 0l.9.7c.3.2.3.6 0 .9l-.5.5c-.6.6-1.6.5-2.7-.2a7 7 0 0 1-2.2-2.2c-.7-1.1-.8-2.1-.2-2.7z" fill={CREAM} />
      </g>
      <path className="s fs-wave" d="M13 9.7a1 1 0 0 1 .8.8" stroke={YELLOW} strokeWidth=".5" />
      <path className="s fs-wave" d="M13 8.4a2.3 2.3 0 0 1 2 2" stroke={YELLOW} strokeWidth=".5" style={later(0.25)} />
    </>
  ),
  // The lens snaps like a shutter, the flash fires, a sparkle bursts.
  instagram: (
    <>
      <rect x="6.6" y="6.6" width="10.8" height="10.8" rx="3.2" stroke={PINK} strokeWidth="1.1" />
      <circle className="s fs-shutter" cx="12" cy="12" r="2.5" stroke={CORAL} strokeWidth="1.1" />
      <circle className="s fs-flash" cx="15.1" cy="8.9" r=".75" fill={YELLOW} />
      <Spark x={15.1} y={8.9} a={-45} d1={1.5} d2={2.6} cls="s fs-spark" />
    </>
  ),
  // The envelope floats, its flap draws closed, a coral dot pings: something new arrived.
  email: (
    <>
      <g className="s fs-float">
        <rect x="6.2" y="8" width="11.6" height="8.4" rx="1.6" fill={YELLOW} />
        <path className="s fs-sweep" d="M7 9 12 12.6 17 9" pathLength={1} stroke={NAVY} strokeWidth=".9" />
      </g>
      <circle className="s fs-ripple" cx="17.3" cy="8.2" r="1.3" stroke={CORAL} strokeWidth=".4" />
      <circle className="s fs-ping" cx="17.3" cy="8.2" r="1.3" fill={CORAL} />
    </>
  ),
  // A card fans out from behind the front one and settles back.
  cards: (
    <>
      <g className="s fs-fan-b">
        <rect x="7.8" y="6.6" width="7.2" height="9.8" rx="1.4" fill={SKY} transform="rotate(-9 11.4 11.5)" />
      </g>
      <g className="s fs-fan-f">
        <rect x="9.2" y="7.6" width="7.2" height="9.8" rx="1.4" fill={CORAL} />
        <path d="M10.9 10.3h3.8M10.9 12.1h3.8M10.9 13.9h2.3" stroke={CREAM} strokeWidth=".7" />
      </g>
    </>
  ),
  // The heart beats twice, a yellow sparkle bursts.
  heart: (
    <>
      <g className="s fs-beat">
        <path d="M12 17.2s-5.2-3.1-5.2-6.6a2.9 2.9 0 0 1 5.2-1.8 2.9 2.9 0 0 1 5.2 1.8c0 3.5-5.2 6.6-5.2 6.6z" fill={PINK} />
      </g>
      <Spark x={16.2} y={8.2} a={-45} d1={1.2} d2={2.3} cls="s fs-spark" />
    </>
  ),
  // The minute hand goes round and round.
  clock: (
    <>
      <circle cx="12" cy="12" r="5.6" fill={YELLOW} />
      <path d="M12 12V9.1" stroke={NAVY} strokeWidth="1" />
      <path className="s fs-spin" d="M12 12h3" stroke={CORAL} strokeWidth="1" style={{ transformOrigin: "12px 12px" }} />
      <circle cx="12" cy="12" r=".75" fill={NAVY} />
    </>
  ),
  // The big star twinkles, the small one pops after it.
  sparkle: (
    <>
      <path className="s fs-twinkle" d="M11.4 6.8c.5 2.8 2.3 4.6 5.1 5.1-2.8.5-4.6 2.3-5.1 5.1-.5-2.8-2.3-4.6-5.1-5.1 2.8-.5 4.6-2.3 5.1-5.1z" fill={PERI} />
      <path className="s fs-ping" d="M16.6 6.2c.17.9.7 1.43 1.6 1.6-.9.17-1.43.7-1.6 1.6-.17-.9-.7-1.43-1.6-1.6.9-.17 1.43-.7 1.6-1.6z" fill={YELLOW} />
    </>
  ),
  // The pointer taps, a ripple spreads from its tip.
  tap: (
    <>
      <circle className="s fs-ripple" cx="10" cy="9" r="1.5" stroke={SKY} strokeWidth=".45" />
      <circle className="s fs-ping" cx="10" cy="9" r="1" fill={YELLOW} />
      <g className="s fs-tap">
        <path d="M10 9v8.1l2.1-2 1.5 3.1 1.5-.7-1.5-3h2.9z" fill={NAVY} />
      </g>
    </>
  ),
  // The globe turns, a coral dot pings: your address, live.
  globe: (
    <>
      <circle cx="12" cy="12" r="5.6" fill={SKY} />
      <path d="M6.6 12h10.8M7.4 9.2h9.2M7.4 14.8h9.2" stroke={CREAM} strokeWidth=".55" />
      <ellipse className="s fs-turn" cx="12" cy="12" rx="2.4" ry="5.6" stroke={CREAM} strokeWidth=".55" />
      <circle className="s fs-ripple" cx="16.4" cy="7.8" r="1.2" stroke={CORAL} strokeWidth=".4" />
      <circle className="s fs-ping" cx="16.4" cy="7.8" r="1.2" fill={CORAL} />
    </>
  ),
  // The pen writes a line, the line draws in under it and carries on out.
  pen: (
    <>
      <path className="s fs-sweep" d="M6.4 17.3c1.3-.9 2.3.9 3.7 0s2.3.9 3.7 0" pathLength={1} stroke={CORAL} strokeWidth=".7" />
      <g className="s fs-write">
        <path d="M15.4 6.4l1.9 1.9-6.6 6.6-2.7.8.8-2.7z" fill={PERI} />
        <path d="M13.9 7.9l1.9 1.9" stroke={CREAM} strokeWidth=".6" />
      </g>
    </>
  ),
  // The wand waves, sparks burst from its star.
  wand: (
    <>
      <g className="s fs-wand" style={{ transformOrigin: "7.4px 16.6px" }}>
        <path d="M7.4 16.6l6.4-6.4" stroke={NAVY} strokeWidth="1.2" />
        <path d="M15 7.1l.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2z" fill={YELLOW} />
      </g>
      <Spark x={15} y={9} a={-30} d1={3} d2={4.2} color={CORAL} cls="s fs-spark" />
      <circle className="s fs-wave" cx="17.6" cy="12.6" r=".5" fill={SKY} />
      <circle className="s fs-wave" cx="11.6" cy="6.8" r=".45" fill={PINK} style={later(0.3)} />
    </>
  ),
  // The sun glows over the hills in the picture.
  photo: (
    <>
      <rect x="6.4" y="7.2" width="11.2" height="9.6" rx="1.7" fill={SKY} />
      <circle className="s fs-breathe" cx="14.6" cy="9.9" r="1.15" fill={YELLOW} />
      <path d="M6.4 14.6l2.9-3 2.5 2.6 1.7-1.5 4.1 3.2a1.7 1.7 0 0 1-1.7.9H8.1a1.7 1.7 0 0 1-1.7-1.7z" fill={PERI} />
    </>
  ),
  // The reel turns on its strip of film.
  film: (
    <>
      <path d="M12 17.1h5.6" stroke={NAVY} strokeWidth=".9" />
      <g className="s fs-spin" style={{ transformOrigin: "12px 12px" }}>
        <circle cx="12" cy="12" r="5.6" fill={CORAL} />
        <circle cx="12" cy="9" r="1.25" fill={CREAM} />
        <circle cx="15" cy="12" r="1.25" fill={CREAM} />
        <circle cx="12" cy="15" r="1.25" fill={CREAM} />
        <circle cx="9" cy="12" r="1.25" fill={CREAM} />
        <circle cx="12" cy="12" r=".7" fill={NAVY} />
      </g>
    </>
  ),
  // One bubble asks, the other answers.
  chat: (
    <>
      <g className="s fs-float">
        <path d="M8 6.6h5.6a1.7 1.7 0 0 1 1.7 1.7v2.6a1.7 1.7 0 0 1-1.7 1.7H9.6l-2 1.7v-1.75a1.7 1.7 0 0 1-1.3-1.65V8.3A1.7 1.7 0 0 1 8 6.6z" fill={PERI} />
        <path d="M8.5 9.6h4.6" stroke={CREAM} strokeWidth=".7" />
      </g>
      <g className="s fs-breathe">
        <path d="M11.6 10.9h4.4a1.7 1.7 0 0 1 1.7 1.7v2.3a1.7 1.7 0 0 1-1.2 1.63v1.6l-1.9-1.53h-3a1.7 1.7 0 0 1-1.7-1.7v-2.3a1.7 1.7 0 0 1 1.7-1.7z" fill={CORAL} />
        <circle cx="12" cy="13.8" r=".5" fill={CREAM} />
        <circle cx="13.8" cy="13.8" r=".5" fill={CREAM} />
        <circle cx="15.6" cy="13.8" r=".5" fill={CREAM} />
      </g>
    </>
  ),
  // The lock breathes, a yellow sparkle says it is shut.
  lock: (
    <>
      <g className="s fs-breathe">
        <path d="M9.3 11.2V9.3a2.7 2.7 0 0 1 5.4 0v1.9" stroke={NAVY} strokeWidth="1.1" />
        <rect x="7.3" y="10.8" width="9.4" height="6.8" rx="1.6" fill={SKY} />
        <circle cx="12" cy="13.7" r=".95" fill={CREAM} />
        <path d="M12 13.9v1.7" stroke={CREAM} strokeWidth=".8" />
      </g>
      <Spark x={16.2} y={9.6} a={-45} d1={1} d2={2.1} cls="s fs-spark" />
    </>
  ),
  // An open door, a yellow light on inside: come straight in.
  door: (
    <>
      <rect x="7" y="6.2" width="10" height="11.4" rx="1.3" fill={YELLOW} />
      <path className="s fs-breathe" d="M7 7.1l5.4 1.3a.9.9 0 0 1 .7.9v8.3a.9.9 0 0 1-1.1.9L7 17.3z" fill={CORAL} />
      <circle cx="11.6" cy="13.2" r=".65" fill={CREAM} />
    </>
  ),
  // The cloud floats, a check draws on it: saved.
  cloud: (
    <>
      <g className="s fs-float">
        <path d="M9.2 16.6a3.1 3.1 0 0 1-.5-6.16 4 4 0 0 1 7.6.9 2.7 2.7 0 0 1-.4 5.26z" fill={SKY} />
        <path className="s fs-sweep" d="M10.2 13.3l1.5 1.5 2.7-3" pathLength={1} stroke={CREAM} strokeWidth=".95" />
      </g>
    </>
  ),
  // A ripple spreads from a tap on the phone's screen.
  phone: (
    <>
      <rect x="8.2" y="5.8" width="7.6" height="12.4" rx="1.7" fill={NAVY} />
      <rect x="9.1" y="7.3" width="5.8" height="8.8" rx=".6" fill={SKY} />
      <path d="M11.3 17.15h1.4" stroke={CREAM} strokeWidth=".5" />
      <circle className="s fs-ripple" cx="12" cy="11.7" r="1.2" stroke={CREAM} strokeWidth=".45" />
      <circle className="s fs-breathe" cx="12" cy="11.7" r="1.25" fill={YELLOW} />
    </>
  ),
  // A round table, its six seats going slowly round.
  table: (
    <>
      <g className="s fs-seats" style={{ transformOrigin: "12px 12px" }}>
        {[0, 60, 120, 180, 240, 300].map((deg, i) => (
          <circle key={deg} cx="12" cy="6.9" r="1.25" fill={[CORAL, YELLOW, SKY][i % 3]} transform={`rotate(${deg} 12 12)`} />
        ))}
      </g>
      <circle cx="12" cy="12" r="3.3" fill={PERI} />
    </>
  ),
  // The arrow dips into its tray.
  download: (
    <>
      <path d="M7 14.2v1.6a1.6 1.6 0 0 0 1.6 1.6h6.8a1.6 1.6 0 0 0 1.6-1.6v-1.6" stroke={NAVY} strokeWidth="1.1" />
      <path className="s fs-float" d="M12 6.6v7M9.3 11.2l2.7 2.7 2.7-2.7" stroke={CORAL} strokeWidth="1.3" />
    </>
  ),
  // One dot shares with two, the lines drawing out to them.
  share: (
    <>
      <path d="M8.6 12l6.6-3.6M8.6 12l6.6 3.6" stroke={NAVY} strokeWidth=".8" />
      <circle cx="8.4" cy="12" r="2" fill={GREEN} />
      <circle className="s fs-breathe" cx="15.6" cy="8.2" r="1.8" fill={CORAL} />
      <circle className="s fs-breathe" cx="15.6" cy="15.8" r="1.8" fill={SKY} style={later(0.4)} />
    </>
  ),
  // The key turns in place, a yellow sparkle: it's theirs now.
  key: (
    <>
      <g className="s fs-wand" style={{ transformOrigin: "9.4px 14.6px" }}>
        <path d="M11.2 12.8l5.6-5.6M14.6 9.4l1.7 1.7M16.2 7.8l1.4 1.4" stroke={NAVY} strokeWidth="1.2" />
        <circle cx="9.4" cy="14.6" r="3" fill={SKY} />
        <circle cx="9.1" cy="14.9" r="1" fill={CREAM} />
      </g>
      <Spark x={9.4} y={14.6} a={-160} d1={3.7} d2={4.8} cls="s fs-spark" />
    </>
  ),
  // The box breathes under its bow, a sparkle bursts.
  gift: (
    <>
      <g className="s fs-breathe">
        <path d="M12 9.3c-1.2-2.9-4.1-3-4-1.3.1 1.2 2.3 1.4 4 1.3zM12 9.3c1.2-2.9 4.1-3 4-1.3-.1 1.2-2.3 1.4-4 1.3z" stroke={YELLOW} strokeWidth=".9" />
        <rect x="7.2" y="11" width="9.6" height="6.8" rx="1.1" fill={CORAL} />
        <rect x="6.4" y="9.2" width="11.2" height="2.7" rx=".8" fill={PINK} />
        <path d="M12 9.2v8.6" stroke={YELLOW} strokeWidth="1.2" strokeLinecap="butt" />
      </g>
      <Spark x={16.8} y={8} a={-45} d1={0.9} d2={1.9} color={SKY} cls="s fs-spark" />
    </>
  ),
  // The colours pop onto the palette one after another.
  palette: (
    <>
      <path d="M12 6.3c-3.4 0-6 2.5-6 5.7s2.6 5.7 5.7 5.7c1 0 1.5-.6 1.5-1.3 0-.9-.7-1.1-.7-1.9 0-.7.6-1.2 1.4-1.2h1.6c1.5 0 2.5-1 2.5-2.4 0-2.7-2.6-4.6-6-4.6z" fill={PERI} />
      <circle className="s fs-ping" cx="8.6" cy="12.4" r="1.05" fill={YELLOW} />
      <circle className="s fs-ping" cx="9.8" cy="9.4" r="1.05" fill={CORAL} style={later(0.2)} />
      <circle className="s fs-ping" cx="12.8" cy="8.5" r="1.05" fill={GREEN} style={later(0.4)} />
      <circle className="s fs-ping" cx="15.5" cy="10" r="1.05" fill={PINK} style={later(0.6)} />
    </>
  ),
  // The controller rocks, a button lights up.
  gamepad: (
    <g className="s fs-float">
      <path d="M9 8.4h6c2 0 2.9 1.5 3.2 3.9.3 2.3 0 4-1.4 4-1.2 0-1.6-1.7-2.7-1.7H9.9c-1.1 0-1.5 1.7-2.7 1.7-1.4 0-1.7-1.7-1.4-4C6.1 9.9 7 8.4 9 8.4z" fill={PERI} />
      <path d="M9.1 10.2v2.4M7.9 11.4h2.4" stroke={CREAM} strokeWidth=".8" />
      <circle className="s fs-ping" cx="14.2" cy="12.2" r=".75" fill={YELLOW} />
      <circle className="s fs-ping" cx="15.8" cy="10.7" r=".75" fill={CORAL} style={later(0.3)} />
    </g>
  ),
  // The cup breathes, a sparkle bursts from its rim.
  trophy: (
    <>
      <g className="s fs-breathe">
        <path d="M8.7 8H6.9c-.2 2.2.8 3.6 2.6 3.8M15.3 8h1.8c.2 2.2-.8 3.6-2.6 3.8" stroke={CORAL} strokeWidth=".9" />
        <path d="M12 12.8v3" stroke={CORAL} strokeWidth="1.2" />
        <path d="M8.5 6.6h7v3.2c0 2.3-1.4 3.8-3.5 3.8s-3.5-1.5-3.5-3.8z" fill={YELLOW} />
        <rect x="9.2" y="15.6" width="5.6" height="2" rx=".7" fill={NAVY} />
      </g>
      <Spark x={15.6} y={6.8} a={-45} d1={1} d2={2.1} color={SKY} cls="s fs-spark" />
    </>
  ),
  // The headset breathes, a yellow light pings on its microphone: someone's there.
  support: (
    <>
      <g className="s fs-breathe">
        <path d="M7.6 12.4v-.9a4.4 4.4 0 0 1 8.8 0v.9" stroke={PERI} strokeWidth="1.1" />
        <path d="M16.4 14.8c0 1.6-1.2 2.6-3.4 2.6" stroke={NAVY} strokeWidth=".7" />
        <rect x="6.2" y="11.2" width="2.8" height="4.2" rx="1.3" fill={CORAL} />
        <rect x="15" y="11.2" width="2.8" height="4.2" rx="1.3" fill={CORAL} />
      </g>
      <circle className="s fs-ripple" cx="12.4" cy="17.4" r="1.1" stroke={YELLOW} strokeWidth=".4" />
      <circle className="s fs-ping" cx="12.4" cy="17.4" r="1.1" fill={YELLOW} />
    </>
  ),
};

export default function FeatureIcon({ name, delay = 0, className = "" }: { name: FeatureIconName; delay?: number; className?: string }) {
  return (
    <svg
      className={`fi ${className}`}
      width="1em"
      height="1em"
      viewBox="5 5 14 14"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ ["--fi-delay" as string]: `${delay}s` }}
      aria-hidden
    >
      {ICONS[name]}
    </svg>
  );
}

/** A music note and its sparkles, in another palette. */
export type MusicTint = { note: string; dots: [string, string, string] };

/** The "music" icon in a site's own colours (the case studies' sound question). */
export function MusicIcon({ tint, className = "" }: { tint?: MusicTint; className?: string }) {
  if (!tint) return <FeatureIcon name="music" className={className} />;
  const [a, b, c] = tint.dots;
  return (
    <svg className={`fi ${className}`} width="1em" height="1em" viewBox="5 5 14 14" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <g className="a fi-bob">
        <path d="M10.5 15.4V8.7l5.8-1.4v6.1" stroke={tint.note} strokeWidth="1" />
        <circle cx="9.2" cy="15.5" r="1.6" fill={tint.note} />
        <circle cx="15" cy="13.4" r="1.6" fill={tint.note} />
      </g>
      <circle className="a fi-float" cx="17.6" cy="8.6" r=".6" fill={a} />
      <circle className="a fi-float" cx="8.6" cy="9" r=".5" fill={b} style={later(0.45)} />
      <circle className="a fi-float" cx="18.4" cy="12" r=".45" fill={c} style={later(0.9)} />
    </svg>
  );
}

export function FeatureIconStyles() {
  return <style>{CSS}</style>;
}
