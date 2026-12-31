// Under the Sea's drawings: flat shapes, all drawn here for the studio (no bought or found art). Each is an SVG
// kept in the code, so it comes with the design and stays sharp at any size. Animals look right unless noted.

export type Drawing = { w: number; h: number; body: string };
const draw = (w: number, h: number, body: string): Drawing => ({ w, h, body });
export const image = ({ w, h, body }: Drawing) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`)}`;
/** A part that moves by itself (styles.ts: .us-p--<kind>), turning on the point x, y: a tail, a fin, tentacles. */
export const part = (kind: string, x: number, y: number, body: string, lag = 0) =>
  `<g class="us-p us-p--${kind}" style="transform-origin:${x}px ${y}px${lag ? `;animation-delay:${lag}s` : ""}">${body}</g>`;

const INK = "#16324f";
/** Eyes that blink (styles.ts: us-blink): open ones closing on the line y, and how they look for the moment they're shut. */
const blink = (y: number, open: string, shut: string) => `<g class="us-eye" style="transform-origin:0 ${y}px">${open}</g><g class="us-lid" opacity="0">${shut}</g>`;
/** a shut eye; on a stalk it keeps its ball, in the colour of the lid */
const lid = (x: number, y: number, r: number, c?: string) => (c ? dot(x, y, r, c) : "") + line(`M${x - r * 0.75} ${y + r * 0.1}q${r * 0.75} ${r * 0.7} ${r * 1.5} 0`, Math.max(2.2, r * 0.32));
/** a happy closed eye, and a smile: the same stroke */
export const line = (d: string, w = 3, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const dot = (x: number, y: number, r: number, c: string, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
export const shape = (d: string, c: string, o = 1) => `<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ""}/>`;

/** a big friendly eye, looking a little to one side */
const eye = (x: number, y: number, r: number, look = 1, ball?: string) => blink(y + r * 0.2, dot(x, y, r, "#fff") + dot(x + look * r * 0.18, y + r * 0.08, r * 0.54, INK) + dot(x + look * r * 0.18 + r * 0.17, y - r * 0.14, r * 0.17, "#fff"), lid(x, y, r, ball));

// ---------------------------------------------------------------- animals
const turtle = draw(210, 140, [
  part("fin", 48, 86, shape("M50 82C30 82 13 93 7 110c18 5 40-1 54-17z", "#6fae5c")),
  part("paddle", 104, 92, shape("M112 88c8 16 4 34-10 44-13-9-18-26-13-44z", "#6fae5c"), -0.5),
  shape("M150 80c-6-26 8-46 30-46 17 0 27 14 25 30-2 17-22 27-45 24z", "#a5d67c"),
  '<clipPath id="us-clip-turtle"><path d="M28 82C26 40 60 14 98 14s70 28 68 68c-34 12-104 12-138 0z"/></clipPath>',
  '<g clip-path="url(#us-clip-turtle)"><path d="M0 0h210v140H0z" fill="#3f8f5e"/><path d="M98 20l24 14v24L98 72 74 58V34zM46 40l20-8v28l-22 12-18-10zM150 40l-20-8v28l22 12 18-10z" fill="#66b67c"/></g>',
  line("M26 84c36 13 108 13 142-1", 12, "#f0d58a"),
  part("paddle", 120, 86, shape("M121 84c25 3 41 20 43 45-22 1-45-13-54-37z", "#a5d67c") + dot(136, 100, 4, "#6fae5c") + dot(148, 112, 3, "#6fae5c") + dot(134, 111, 2.5, "#6fae5c")),
  eye(182, 54, 8), dot(176, 68, 5.5, "#f59a86", 0.75), line("M187 71q6 2 11-3", 2.6),
].join(""));

const whale = draw(330, 200, [
  // looks left
  part("fluke", 232, 104, shape("M216 70C246 88 264 74 246 44c22-8 42 0 50 18 6-16 18-24 32-20-2 26-14 42-34 54-16 20-38 32-64 36z", "#3d5fb4")),
  shape("M12 110C10 58 66 24 138 28c50 3 86 24 108 46 14 14 12 34-2 50-22 30-62 50-112 50C62 174 14 152 12 110z", "#3d5fb4"),
  shape("M12 112c44 0 84 8 112 28 20 14 36 24 58 28-20 5-44 7-66 6C56 171 14 152 12 112z", "#b3cbf3"),
  line("M26 131c40 0 78 12 112 39M42 148c34 2 62 11 88 26M20 119c46-1 90 11 124 38", 2.2, "#86a6de"),
  line("M12 111c44 0 84 8 112 28", 3, "#2f4d9c"),
  part("fin", 148, 136, shape("M142 132c22 0 44 18 48 46-26 2-54-14-62-40z", "#2f4d9c")),
  line("M92 99q8 8 16 0", 3.6), dot(84, 113, 8, "#f59a9a", 0.6),
  dot(150, 50, 5, "#6385d2"), dot(170, 60, 7, "#6385d2"), dot(190, 58, 4, "#6385d2"), dot(182, 76, 4.5, "#6385d2"), dot(132, 44, 3.5, "#6385d2"), dot(208, 74, 5, "#6385d2"),
].join(""));

const jellyfish = draw(110, 170, [
  part("tentacles", 55, 62, line("M30 62c-10 16 8 26-2 44s6 22 0 38M46 64c-8 18 8 30 0 48s6 28 0 48M64 64c8 18-8 28 0 46s-8 26 0 46M80 62c10 14-6 26 4 42s-4 20 2 34", 4.5, "#86a6f7")),
  part("tentacles", 55, 64, line("M38 64c6 14-6 22 0 36s-6 18-2 28M72 64c-6 14 6 24 0 38s4 16 0 26", 7, "#b9cbff"), -0.35),
  part("bell", 55, 62,
  shape("M10 60C8 28 28 8 55 8s47 20 45 52c-4 9-13 10-18 2-4 9-14 9-18 1-4 8-14 8-18 0-4 8-14 8-18-1-5 8-14 7-18-2z", "#7f9df5") +
  shape("M22 46c1-17 12-28 26-30-9 8-14 18-15 31-2 6-10 6-11-1z", "#b9cbff", 0.8) +
  eye(43, 43, 6.2) + eye(67, 43, 6.2) + line("M51 53q4 4 8 0", 2.4) + dot(35, 53, 4, "#f7b1cb", 0.8) + dot(75, 53, 4, "#f7b1cb", 0.8)),
].join(""));

const angelfish = draw(140, 130, [
  part("tail", 32, 66, shape("M34 66 6 42c7 16 7 32 0 48z", "#1b2f66")),
  `<clipPath id="us-clip-angelfish"><path d="M26 66C40 36 62 24 82 6c4 12 10 20 18 26 18 10 30 22 34 34-4 12-16 24-34 34-8 6-14 14-18 26C62 108 40 96 26 66z"/></clipPath>`,
  `<g clip-path="url(#us-clip-angelfish)"><path d="M0 0h140v130H0z" fill="#fdfdff"/><path d="M36 0c10 40 10 90 0 130h15c10-40 10-90 0-130zM66 0c12 40 12 90 0 130h17c11-40 11-90 0-130zM98 0c9 40 9 90 0 130h12c9-40 9-90 0-130z" fill="#1b2f66"/></g>`,
  part("fin", 68, 72, shape("M70 70c-2 10-11 16-22 15 2-9 8-16 16-20z", "#8fb6e8")),
  blink(62, dot(119, 62, 4, INK) + dot(120.5, 60.5, 1.3, "#fff"), lid(119, 61, 5)), line("M126 73q4 0 6-3", 2.4),
].join(""));

const butterfly = draw(150, 116, [
  part("tail", 32, 58, shape("M34 58 6 36c9 14 9 30 0 45z", "#f08a2c")),
  shape("M44 32C62 4 98 2 116 22l-6 12H52zM46 84c18 26 50 28 68 8l-8-10H52z", "#f5a63c"),
  `<clipPath id="us-clip-butterfly"><path d="M26 58c12-26 38-38 62-37 30 1 50 18 56 38-6 20-26 36-56 37-24 1-50-12-62-38z"/></clipPath>`,
  `<g clip-path="url(#us-clip-butterfly)"><path d="M0 0h150v116H0z" fill="#ffd35a"/><path d="M42 0c9 38 9 78 0 116h12c9-38 9-78 0-116zM68 0c9 38 9 78 0 116h12c9-38 9-78 0-116zM94 0c7 38 7 78 0 116h9c7-38 7-78 0-116z" fill="#fff6d8"/></g>`,
  part("fin", 78, 64, shape("M80 62c0 11-9 19-22 19 1-11 8-19 17-23z", "#f5a63c")),
  eye(121, 54, 6.5), line("M132 66q5 0 8-3", 2.4), dot(118, 66, 5, "#f58d6b", 0.7),
].join(""));

const tang = draw(140, 100, [
  part("tail", 30, 50, shape("M32 50 6 28c5 14 5 30 0 44z", "#ffd046")),
  shape("M42 26C62 4 96 6 114 24l-12 12H52zM42 74c20 20 52 18 70 0l-12-12H52z", "#3d2482"),
  shape("M24 50C38 26 62 16 86 17c26 1 42 16 48 33-6 17-22 32-48 33-24 1-48-9-62-33z", "#6741bd"),
  dot(52, 44, 5, "#ffd046"), dot(68, 32, 4, "#ffd046"), dot(68, 66, 5, "#ffd046"), dot(86, 28, 3.4, "#ffd046"), dot(48, 60, 3.2, "#ffd046"), dot(86, 74, 3.4, "#ffd046"),
  part("fin", 86, 54, shape("M88 52c-2 10-11 16-23 15 2-10 9-17 18-20z", "#ffd046")),
  eye(110, 44, 7.5), line("M121 58q5 0 8-3", 2.4, "#fff"), dot(107, 57, 5, "#f58dae", 0.7),
].join(""));

// the school: clownfish and blue tangs, about 46 x 30 each (all cut to one body: us-clip-small)
const SMALL = "M8 15C14 5 24 2 32 4c8 2 12 7 14 11-2 5-6 10-14 12-8 1-18-2-24-12z";
const smallTail = (c: string, x: number) => part("tail", 12, 15, shape("M12 15C8 6 4 3-1 3c3 8 3 16 0 24 5 0 9-3 13-12z", c), -((x * 7) % 10) / 10);
const smallFace = dot(39, 12.5, 3.1, "#fff") + dot(39.5, 12.5, 1.9, INK) + dot(40.1, 11.700, 0.6, "#fff") + line("M41 18q1.700 1.600 3.400-.6", 1.1);
const SMALLS = {
  clown: (x: number) =>
    smallTail("#f0702c", x) + shape("M17 7C21-1 33-2 37 6zM19 24c4 7 12 7 15 1z", "#e2592a") +
    `<g clip-path="url(#us-clip-small)">${shape("M0 0h50v30H0z", "#ff8238")}${shape("M33 0c-4 9 3 13 0 30h-7c-3-13 3-18 0-30zM17 0c-2 10-2 20 0 30h-5c-2-10-2-20 0-30z", "#fff")}${line("M33.500 0c-4 9 3 13 0 30M25.500 0c3 12-3 17 0 30M17.500 0c-2 10-2 20 0 30M11.500 0c-2 10-2 20 0 30", 1.1)}</g>` +
    shape("M25 16c0 5-4 7-9 6 0-4 4-7 9-6z", "#e2592a") + smallFace,
  tang: (x: number) =>
    smallTail("#ffcf4a", x) + shape("M14 8C22-2 34-2 39 6zM15 22c8 8 18 7 22 2z", "#24408f") +
    `<g clip-path="url(#us-clip-small)">${shape("M0 0h50v30H0z", "#4a78dc")}${shape("M8 13C16 4 30 2 38 8c-6 0-9 3-11 7s-10 6-19 0z", "#24408f")}${shape("M18 15q5-5 9-3-2 6-9 3z", "#4a78dc")}</g>` +
    shape("M29 18c0 4-4 6-8 5 0-4 4-6 8-5z", "#ffcf4a") + smallFace,
};
/** One of them; it rises and dips just after the ones ahead of it, each at a pace of its own (styles.ts: us-weave). */
const small = (is: keyof typeof SMALLS, x: number, y: number, k: number, o = 1) =>
  `<g transform="translate(${x} ${y}) scale(${k * 1.06})" opacity="${o}"><g class="us-p us-p--weave" style="transform-origin:26px 15px;--t:${(1.5 + ((x * 3 + y) % 7) / 10).toFixed(1)}s;--d:${(-3 - x / 130).toFixed(2)}s">${part("dart", 20, 15, SMALLS[is](x), -((x + y * 3) % 23) / 10)}</g></g>`;
const school = draw(250, 160, [
  `<clipPath id="us-clip-small"><path d="${SMALL}"/></clipPath>`,
  small("tang", 4, 94, 0.6, 0.9), small("clown", 74, 14, 0.8, 0.9), small("tang", 178, 14, 0.7, 0.9), small("clown", 118, 130, 0.7, 0.9),
  small("tang", 22, 50, 0.9), small("clown", 66, 60, 1.15), small("tang", 128, 32, 1), small("tang", 120, 82, 1.2), small("clown", 56, 106, 0.85), small("clown", 184, 62, 1.1), small("tang", 182, 112, 0.8),
].join(""));

const seahorse = draw(110, 200, [
  part("flutter", 36, 84, shape("M34 74C18 74 8 84 6 100c10 6 22 4 32-4z", "#ffc46b")),
  part("curl", 58, 122, line("M58 118c10 20 8 42-8 50-14 7-28-2-26-14 2-10 16-12 20-3", 13, "#f08a2c")),
  shape("M50 14c-6-8-2-13 4-10 2-6 8-6 10 0 6-2 10 3 6 9z", "#d9641c"),
  shape("M44 40c-3-18 10-31 26-30 14 1 22 11 22 22 6 4 14 7 17 11 1 6-6 9-13 8-8 0-14 1-19 4-3 8 8 20 8 40 0 26-16 42-32 41-16-2-22-18-20-36 2-22 16-40 11-60z", "#f79a3a"),
  shape("M79 66c5 9 6 19 6 29 0 24-14 40-28 41 10-12 14-26 14-40 0-12-1-20 8-30z", "#ffd9a0"),
  line("M71 84h13M71 97h14M70 110h13M65 122h12", 2.2, "#f0a24c"),
  dot(42, 72, 3, "#d9641c"), dot(40, 86, 3.4, "#d9641c"), dot(46, 100, 3, "#d9641c"), dot(46, 116, 2.6, "#d9641c"),
  eye(72, 32, 6.5), dot(64, 44, 5, "#ef6b52", 0.6),
].join(""));

/** The octopus's arms, the outermost first, as on its left (mirrored for its right). Each is in two lengths, so it curls:
 *  where it joins the body, the first length, where it bends, the curling end, a sucker on each, the colour. */
const ARMS: readonly { from: [number, number]; top: number[]; bend: [number, number]; tip: number[]; dots: [number, number][]; c: string }[] = [
  { from: [50, 90], top: [43, 97, 39, 106.5, 34.2, 113.8], bend: [34.2, 113.8], tip: [29.5, 121, 24, 126, 14, 124, 2, 120, 4, 106, 16, 108], dots: [[40, 103], [30, 118]], c: "#d6527d" },
  { from: [66, 98], top: [64, 109, 61.5, 120, 57, 128.8], bend: [57, 128.8], tip: [52.5, 137.5, 46, 144, 36, 146, 24, 146, 26, 132, 36, 134], dots: [[62, 116], [50, 137]], c: "#d6527d" },
  { from: [82, 100], top: [82, 111, 81.5, 119.5, 80, 127.2], bend: [80, 127.2], tip: [78.5, 135, 76, 142, 72, 150], dots: [[81, 118], [77, 138]], c: "#e9709a" },
];
function arm({ from, top, bend, tip, dots, c }: (typeof ARMS)[number], lag: number, right = false) {
  const x = (n: number) => (right ? 180 - n : n);
  const curve = (a: [number, number], pts: number[]) => line(`M${x(a[0])} ${a[1]}C${pts.map((n, k) => (k % 2 ? n : x(n))).join(" ")}`, 15, c);
  const sucker = ([a, b]: [number, number]) => dot(x(a), b, 3, "#ffd3e0");
  return part("arm", x(from[0]), from[1], curve(from, top) + part("tip", x(bend[0]), bend[1], curve(bend, tip) + sucker(dots[1]), -lag - 0.5) + sucker(dots[0]), -lag);
}

/** Pink, with curly arms and a birthday hat (the hat stands above the drawing's box). */
const octopus = draw(180, 160, [
  ...ARMS.flatMap((a, n) => [arm(a, n * 0.45), arm(a, n * 0.45 + 0.8, true)]),
  shape("M42 66C40 30 60 8 90 8s50 22 48 58c0 14 6 22 2 34-8 16-92 16-100 0-4-12 2-20 2-34z", "#f792b4"),
  line("M56 44C60 30 68 22 78 18", 7, "#ffcbdc"),
  eye(72, 68, 10), eye(108, 68, 10), line("M83 82q7 7 14 0", 3.2),
  dot(58, 83, 6, "#d6527d", 0.65), dot(122, 83, 6, "#d6527d", 0.65),
  shape("M66 20 96-26l22 42c-16-6-36-5-52 4z", "#ffd25e"),
  dot(86, 8, 4, "#d9574a"), dot(102, 0, 4, "#3fa9b5"), dot(95, -12, 3.2, "#d9574a"), dot(96, -28, 7, "#d9574a"),
].join(""));

/** In parts, so it can walk (art.tsx: RedCrab). 170 x 116. A leg: where it joins the body, then the leg. */
export const CRAB = {
  legs: ([[50, 74, "l-22 0-10 18"], [54, 84, "l-19 5-7 17"], [62, 92, "l-11 6-3 13"], [120, 74, "l22 0 10 18"], [116, 84, "l19 5 7 17"], [108, 92, "l11 6 3 13"]] as const)
    .map(([x, y, d]) => ({ x, y, d: line(`M${x} ${y}${d}`, 7, "#c23a2a") })),
  claws: [
    { x: 46, y: 60, d: line("M46 60C32 58 26 50 26 40", 9, "#c23a2a") + shape("M26 44C10 42 4 28 10 14c4 4 8 8 12 16 2-9 6-16 14-20 6 16 4 30-10 34z", "#ef5a42") },
    { x: 124, y: 60, d: line("M124 60c14-2 20-10 20-20", 9, "#c23a2a") + shape("M144 44c16-2 22-16 16-30-4 4-8 8-12 16-2-9-6-16-14-20-6 16-4 30 10 34z", "#ef5a42") },
  ],
  body: [
    line("M70 46V32M100 46V32", 5, "#c23a2a"),
    shape("M36 72c0-20 22-32 49-32s49 12 49 32-22 32-49 32-49-12-49-32z", "#ef5a42"),
    shape("M50 58c6-7 14-10 24-11-7 5-11 9-14 15-3 4-12 2-10-4z", "#ff9a80"),
    blink(32, dot(70, 30, 9, "#fff") + dot(100, 30, 9, "#fff") + dot(72, 31, 4.4, INK) + dot(98, 31, 4.4, INK), lid(70, 30, 9, "#ef5a42") + lid(100, 30, 9, "#ef5a42")),
    line("M76 76q9 9 18 0", 3.2), dot(62, 78, 6, "#ffb09c"), dot(108, 78, 6, "#ffb09c"),
  ].join(""),
};

const puffer = draw(150, 130, [
  shape("M24 62 4 44c5 12 5 26 0 38z", "#e99a2b"),
  shape("M44 20l4-14 10 9 7-13 9 12 10-12 6 13 12-8 2 14zM44 108l4 13 10-8 7 13 9-11 10 11 6-12 12 7 2-13z", "#e99a2b"),
  shape("M18 64C22 30 48 12 78 12c36 0 60 24 62 52-2 28-26 52-62 52-30 0-56-18-60-52z", "#ffc94f"),
  shape("M24 80c30 12 82 14 112 2-8 20-30 34-58 34-26 0-46-12-54-36z", "#fff4d6"),
  dot(50, 38, 5, "#e99a2b"), dot(68, 27, 4, "#e99a2b"), dot(66, 44, 4, "#e99a2b"), dot(88, 32, 4.6, "#e99a2b"), dot(42, 56, 4, "#e99a2b"),
  shape("M66 62c0 13-10 20-24 19 2-12 10-19 19-21z", "#f0a93a"),
  blink(60, dot(94, 58, 8.5, "#fff") + dot(126, 58, 7.5, "#fff") + dot(96, 59, 4.6, INK) + dot(126, 59, 4.4, INK) + dot(97.5, 57, 1.5, "#fff") + dot(127.5, 57, 1.5, "#fff"), lid(94, 58, 8.5) + lid(126, 58, 7.5)),
  `<ellipse cx="113" cy="76" rx="6" ry="4.6" fill="#e2683c"/>`, dot(88, 74, 6, "#f58d6b", 0.6),
].join(""));

const snail = draw(100, 76, [
  shape("M10 66c-4-6 2-12 12-12h52c4-12 6-20 14-22 8 0 10 10 6 18-4 12-12 20-26 20H18c-4 0-6-2-8-4z", "#ffd9a0"),
  line("M86 33l-2-12M92 34l4-11", 3, "#ffd9a0"),
  dot(44, 34, 28, "#e2742c"),
  line("M44 34c0-6 9-6 9 1 0 10-17 11-18-1-1-16 25-19 28 0 2 20-30 26-38 6", 4.5, "#ffc46b"),
  line("M84 45q3 3 6 0", 2.4),
].join(""));

const starfish = draw(120, 116, [
  `<path d="M60 12 73 42l32 3-24 22 7 32-28-17-28 17 7-32-24-22 32-3z" fill="#ff8a4c" stroke="#ff8a4c" stroke-width="16" stroke-linejoin="round"/>`,
  dot(60, 18, 3.4, "#ffd0a8"), dot(60, 30, 3, "#ffd0a8"), dot(98, 48, 3.4, "#ffd0a8"), dot(86, 50, 3, "#ffd0a8"), dot(22, 48, 3.4, "#ffd0a8"), dot(34, 50, 3, "#ffd0a8"), dot(83, 92, 3.4, "#ffd0a8"), dot(37, 92, 3.4, "#ffd0a8"),
  line("M46 58q4 4 8 0M66 58q4 4 8 0", 2.8), line("M56 66q4 4 8 0", 2.4),
].join(""));

const shell = draw(120, 112, [
  shape("M46 92h28l8 14H38z", "#e2683c"),
  shape("M48 94C20 86 4 64 8 42c2-10 12-14 18-10 0-12 12-20 22-14 4-10 20-10 24 0 10-6 22 2 22 14 6-4 16 0 18 10 4 22-12 44-40 52z", "#ffa57d"),
  line("M60 90V18M53 90 36 28M67 90l17-62M48 90 18 44M72 90l30-46", 3.4, "#ffe0cc"),
].join(""));

const chest = draw(180, 150, [
  shape("M24 62C24 28 48 12 90 12s66 16 66 50z", "#a35a2a"),
  shape("M34 58c2-22 20-34 56-34s54 12 56 34z", "#5b2d17"),
  dot(56, 60, 12, "#ffc83d"), dot(78, 52, 13, "#ffd968"), dot(102, 55, 13, "#ffc83d"), dot(124, 61, 11, "#ffd968"), dot(90, 64, 12, "#ffe08a"), dot(68, 66, 9, "#ff8a6b"), dot(114, 67, 9, "#6fd3dc"),
  shape("M18 66h144v64c0 6-4 10-10 10H28c-6 0-10-4-10-10z", "#c0733a"),
  line("M18 90h144M18 114h144", 3, "#a35a2a"),
  shape("M34 66h14v74H34zM132 66h14v74h-14zM18 62h144v10H18z", "#ffc83d"),
  shape("M78 64h24v24c0 8-5 12-12 12s-12-4-12-12z", "#ffe08a"), dot(90, 79, 4.4, "#7a4420"), shape("M88 80h4l2 11h-8z", "#7a4420"),
].join(""));


/** a dolphin in the middle of a leap, its back in an arch; three of them, each its own blue */
const leaper = (dark: string, mid: string, light: string, belly: string) => draw(240, 150, [
  part("fluke", 40, 94, shape("M46 86C28 84 12 94 4 112c13-4 23-3 31 2 0 12 6 22 17 29 6-16 4-32-2-46z", dark)),
  shape("M124 30C122 14 108 3 88 2c8 11 9 23 5 36z", dark),
  shape("M227 82C216 80 207 73 200 62 184 34 150 20 116 25 76 31 46 58 30 94c4 6 10 9 17 8 14-15 33-22 53-20 32 4 58 24 88 24 9 0 17-3 23-7 8 1 16-1 20-6 2-5 0-10-4-11z", mid),
  shape("M211 99c-6 4-14 7-23 7-30 0-56-20-88-24-12-1-23 1-33 6 30-24 74-20 104-4 14 8 28 12 40 15z", belly),
  line("M66 58C82 42 104 34 128 35", 6, light),
  part("fin", 146, 92, shape("M150 88c4 20-4 38-22 48-6-15-3-33 7-47z", dark)),
  line("M205 87c8 4 17 3 24-1", 2.8), eye(187, 66, 8.5), dot(180, 84, 6.5, "#f59a9a", 0.7),
].join(""));
const dolphin = leaper("#3b86bd", "#5aaee0", "#b5dff5", "#f3fafd");
const dolphinTeal = leaper("#2a8f9c", "#4fc0c4", "#b4ecea", "#f2fcfa");
const dolphinBaby = leaper("#6a78cf", "#94a4ee", "#d2dafd", "#f8f8ff");

/** The same dolphin swimming: its tail end bends at the middle of its body, and the fluke bends after it (styles.ts: us-porpoise). */
const dolphinSwims = draw(240, 150, [
  part("tailend", 112, 54, part("kick", 40, 94, shape("M46 86C28 84 12 94 4 112c13-4 23-3 31 2 0 12 6 22 17 29 6-16 4-32-2-46z", "#3b86bd")) +
    shape("M116 25C76 31 46 58 30 94c4 6 10 9 17 8 14-15 33-22 53-20 22 4 41-8 41-28 0-18-10-30-25-29z", "#5aaee0")),
  shape("M124 30C122 14 108 3 88 2c8 11 9 23 5 36z", "#3b86bd"),
  shape("M227 82C216 80 207 73 200 62 184 34 150 20 116 25 96 28 83 40 83 55c0 16 8 25 17 27 32 4 58 24 88 24 9 0 17-3 23-7 8 1 16-1 20-6 2-5 0-10-4-11z", "#5aaee0"),
  shape("M211 99c-6 4-14 7-23 7-30 0-56-20-88-24-5-1-9-2-12-5 27-8 60-5 83 7 14 8 28 12 40 15z", "#f3fafd"),
  line("M96 42C106 37 118 35 132 36", 6, "#b5dff5"),
  part("flipper", 146, 92, shape("M150 88c4 20-4 38-22 48-6-15-3-33 7-47z", "#3b86bd")),
  line("M205 87c8 4 17 3 24-1", 2.8), eye(187, 66, 8.5), dot(180, 84, 6.5, "#f59a9a", 0.7),
].join(""));

/** Bright blue and slim, with a toothy smile. */
const shark = draw(240, 150, [
  part("tail", 42, 76, shape("M42 76C32 60 20 49 5 43c4 15 8 24 15 33-7 9-11 20-11 33 15-7 26-18 33-33z", "#2f7fb8")),
  shape("M98 44c4-18 14-28 30-32 0 14 4 24 14 34z", "#2f7fb8"),
  `<clipPath id="us-clip-shark"><path d="M32 76C60 50 106 36 150 40c42 4 72 17 84 36-16 19-46 31-90 31-48 0-88-11-112-31z"/></clipPath><g clip-path="url(#us-clip-shark)">${shape("M0 0h240v150H0z", "#58aee3")}${line("M74 59C94 49 118 45 144 46", 6, "#a5d8f5")}${shape("M20 80c60 15 140 13 220-12v80H20z", "#f3fafd")}</g>`,
  part("fin", 118, 94, shape("M122 91c0 19-10 32-28 38-4-15 0-28 10-39z", "#2f7fb8")),
  line("M134 58q-5 10 0 20M145 58q-5 10 0 20", 3, "#2f7fb8"),
  eye(187, 62, 9), dot(169, 78, 6.5, "#f59a9a", 0.65),
  shape("M184 87l5 8 7-6zM202 89l6 6 4-9z", "#c3dcec"), line("M177 84c14 8 31 6 42-5", 3.4),
].join(""));

/** In parts, so it can walk (art.tsx: Crabs). 190 x 150, its feet at 112, 140. */
export const HERMIT = {
  legs: ([[90, 108, "l-4 16-7 14"], [106, 110, "l-2 16-4 14"], [122, 110, "l4 16 1 14"], [138, 108, "l8 14 3 16"]] as const).map(([x, y, d]) => ({ x, y, d: line(`M${x} ${y}${d}`, 8, "#d9641c") })),
  claw: shape("M160 108c10-14 20-16 28-10-6 4-8 6-8 10 6 0 8 2 8 8-12 8-24 6-32-2z", "#ff8f4c"),
  body: [
  shape("M8 100C4 56 34 16 72 18c36 2 58 30 56 66-2 24-20 38-48 40-36 2-68-6-72-24z", "#8f6bd8"),
  `<path d="M22 100C16 62 40 32 70 34c26 2 40 22 38 44-2 18-16 28-32 26-14-2-22-12-20-24 2-10 12-14 20-9" fill="none" stroke="#c9b4f5" stroke-width="8" stroke-linecap="round"/>`,
  shape("M84 104c0-20 18-32 42-32 26 0 42 14 42 30 0 18-16 26-42 26-24 0-42-8-42-24z", "#ff8f4c"),
  line("M116 76V56M142 76V56", 5, "#d9641c"), eye(116, 50, 10, 1, "#ff8f4c"), eye(142, 50, 10, 1, "#ff8f4c"),
  line("M120 104q9 9 18 0", 3.2), dot(108, 106, 6, "#ffc7a3"), dot(150, 106, 6, "#ffc7a3"),
  ].join(""),
};

const shrimp = draw(170, 140, [
  line("M128 44C146 22 158 16 168 18M126 40C136 14 146 6 156 4", 3, "#e2607a"),
  part("legs", 92, 94, line("M92 96l-6 16M76 98l-8 14M108 90l0 16", 6, "#e2607a")),
  part("fluke", 24, 108, shape("M22 106C6 110 0 122 4 136c10-2 18-8 22-16 4 6 10 8 18 6 0-14-8-22-22-20z", "#e2607a")),
  shape("M20 116C10 72 44 28 94 26c30-2 50 12 52 30 0 18-18 28-42 28-28 0-42 8-52 34z", "#ff9a8c"),
  line("M44 72c12 2 20 8 26 18M60 50c10 6 16 16 20 32M84 36c6 10 8 24 8 46", 4, "#f27a78"),
  eye(124, 48, 9), line("M130 66q6 2 10-3", 2.8), dot(112, 64, 6, "#e2607a", 0.6),
].join(""));

const squid = draw(120, 190, [
  part("tentacles", 60, 112, `<g fill="none" stroke-linecap="round" stroke-width="9"><path d="M36 112c-6 20 4 30-6 52M50 116c-4 20 2 34-4 58M70 116c4 20-2 34 4 58M84 112c6 20-4 30 6 52" stroke="#d98a2b"/><path d="M60 116c0 22 0 34 0 50" stroke="#f2ae4c"/></g>`),
  shape("M60 4C38 18 22 40 16 62c16 4 28 0 36-10h16c8 10 20 14 36 10C98 40 82 18 60 4z", "#e89a35"),
  shape("M60 8c20 20 32 46 32 74 0 28-12 42-32 42s-32-14-32-42C28 54 40 28 60 8z", "#ffc766"),
  shape("M52 34c-8 12-12 24-13 38-2 6-8 4-7-3 2-15 8-27 16-38 3-3 6 0 4 3z", "#ffe6b3"),
  dot(72, 40, 3.4, "#e89a35"), dot(64, 30, 2.6, "#e89a35"), dot(78, 52, 2.8, "#e89a35"),
  eye(46, 84, 9), eye(74, 84, 9), line("M54 100q6 6 12 0", 3), dot(38, 99, 5, "#f58d6b", 0.7), dot(82, 99, 5, "#f58d6b", 0.7),
].join(""));

const clam = draw(150, 130, [
  // what opens and shuts
  part("lid", 75, 92, shape("M14 74C10 40 36 8 75 8s65 32 61 66z", "#e98fb0") +
  line("M75 66V18M56 66 44 26M94 66l12-40M40 68 22 46M110 68l18-22", 4, "#f8c3d6") +
  shape("M20 74c4-14 26-22 55-22s51 8 55 22-20 22-55 22-59-8-55-22z", "#fff0e4") +
  dot(75, 66, 15, "#fdfdff") + dot(70, 61, 5, "#fff") + `<circle cx="75" cy="66" r="15" fill="none" stroke="#d9dff0" stroke-width="2"/>`),
  shape("M10 76c18 12 40 16 65 16s47-4 65-16c2 28-26 48-65 48S8 104 10 76z", "#f2a8c3"),
  line("M44 96l-6 16M106 96l6 16", 4, "#f8c3d6"),
  eye(58, 98, 7.5), eye(92, 98, 7.5), line("M68 108q7 7 14 0", 3), dot(47, 108, 5, "#e0718f", 0.6), dot(103, 108, 5, "#e0718f", 0.6),
].join(""));

const NEMO = "M28 58C42 32 68 20 96 21c32 1 54 18 58 37-4 19-26 36-58 37-28 1-54-11-68-37z";
const BANDS = "M106 0c-10 20 8 38 4 58s-8 36 0 58h-19c-8-22-4-40-2-58s-12-38-2-58zM64 0c-6 36-6 80 0 116H50C44 80 44 36 50 0z";
const clownfish = draw(160, 116, [
  part("tail", 36, 58, shape("M36 58C28 42 16 32 2 32c5 11 5 18 3 26 2 8 2 15-3 26 14 0 26-10 34-26z", INK) + shape("M36 58C29 45 20 38 9 37c3 8 3 15 1 21 2 6 2 13-1 21 11-1 20-8 27-21z", "#f0702c")),
  shape("M56 29C68 5 98 0 115 18l-7 15zM64 87c10 21 35 23 48 7l-8-11z", INK), shape("M61 28C72 11 95 7 109 19l-5 12zM69 88c9 14 27 15 38 5l-7-8z", "#f0702c"),
  `<clipPath id="us-clip-clownfish"><path d="${NEMO}"/></clipPath>`,
  `<g clip-path="url(#us-clip-clownfish)"><path d="M0 0h160v116H0z" fill="#ff8340"/><path d="M34 40c4 12 4 24 0 36l-10-2V42z" fill="#fff"/><path d="M34 40c4 12 4 24 0 36" fill="none" stroke="${INK}" stroke-width="4"/><path d="${BANDS}" fill="#fff" stroke="${INK}" stroke-width="4.4" stroke-linejoin="round"/></g>`,
  part("fin", 82, 64, shape("M86 60c-1 16-14 26-32 22 2-15 13-24 29-26z", INK) + shape("M82 62c-2 12-11 18-23 17 3-11 11-17 21-19z", "#f0702c")),
  eye(130, 50, 8.5), line("M140 70q5 0 8-4", 2.8), dot(124, 68, 6, "#ffc0a0"),
].join(""));
/** the blue one that swims with it */
const blueTang = draw(160, 116, [
  part("tail", 34, 58, shape("M38 58C26 44 16 34 2 28c7 18 7 42 0 60 14-6 24-16 36-30z", "#ffc93c") + line("M34 50C26 42 18 36 8 32M34 66c-8 8-16 14-26 18", 3.4)),
  shape("M44 32C62 4 108 2 130 28l-14 12H56zM46 84c18 26 58 28 82 6l-14-12H58z", "#1f3f94"),
  '<clipPath id="us-clip-bluetang"><path d="M26 58C42 28 70 17 98 18c30 1 50 20 56 40-6 20-26 39-56 40-28 1-56-10-72-40z"/></clipPath>',
  `<g clip-path="url(#us-clip-bluetang)"><path d="M0 0h160v116H0z" fill="#3f78e0"/><path d="M20 82c40 24 90 22 136-14v50H20z" fill="#2f62c8"/><path d="M22 58C40 26 74 16 118 24c8 2 12 8 8 13-16-4-26 0-28 10-2 16-22 26-44 22-12-2-22-6-32-11z" fill="${INK}"/><path d="M58 50c8-10 24-14 34-8-2 12-20 18-34 8z" fill="#3f78e0"/><path d="M22 52l22 6-22 6z" fill="#ffc93c"/></g>`,
  line("M58 26c12-6 26-8 40-6", 3, "#7fa8f2"),
  part("fin", 92, 68, shape("M96 64c0 14-12 24-28 22 1-14 11-23 25-25z", "#ffc93c")),
  eye(131, 52, 8.5), line("M141 72q5 0 8-4", 2.8), dot(126, 71, 6, "#f58dae", 0.75),
].join(""));

/** the stingray, seen from above, its head up */
const RAY = [
  part("whip", 0, 54, line("M0 52C2 84-14 98-6 122c6 16 24 14 26 2", 6.5, "#3f6fb0")),
  shape("M-8 50c-10 4-18 14-18 26 12 0 20-8 24-20zM8 50c10 4 18 14 18 26-12 0-20-8-24-20z", "#3f6fb0"),
  // the wings, each beating from the middle of its back
  part("wing-r", 0, 0, shape("M0-56C20-56 32-42 48-32 66-20 86-16 98 0c4 6 0 11-7 11C72 12 58 26 42 40 30 51 14 60 0 60h-2V-56z", "#5f97d6") + dot(58, -8, 5, "#cfe4fa") + dot(72, 0, 3.6, "#cfe4fa") + dot(50, 8, 3.8, "#cfe4fa") + dot(62, 10, 2.8, "#cfe4fa") + dot(42, 24, 3, "#cfe4fa")),
  part("wing-l", 0, 0, shape("M0-56C-20-56-32-42-48-32-66-20-86-16-98 0c-4 6 0 11 7 11C-72 12-58 26-42 40-30 51-14 60 0 60h2V-56z", "#5f97d6") + shape("M-44-16c-9 6-17 9-25 14-5 3-9-1-5-5 7-7 17-11 26-16 5-3 9 4 4 7z", "#a9cdf3") + dot(-58, -2, 5, "#cfe4fa") + dot(-72, 3, 3.6, "#cfe4fa") + dot(-50, 14, 3.8, "#cfe4fa") + dot(-40, 28, 3, "#cfe4fa")),
  shape("M0-44c14 0 22 10 28 22 8 18 4 48-28 74-32-26-36-56-28-74 6-12 14-22 28-22z", "#86b6ea"),
  eye(-15, -18, 10), eye(15, -18, 10), line("M-9 2q9 9 18 0", 3.2), dot(-26, 0, 6, "#f59a9a", 0.75), dot(26, 0, 6, "#f59a9a", 0.75),
].join("");
/** gliding up and to the right (turned 35 degrees: styles.ts, us-ray-y turns it back) */
const ray = draw(200, 200, `<g transform="translate(108 74) rotate(35)">${RAY}</g>`);

/** looks out of the cave: its lower end is cut off by the cave's floor */
const eel = draw(80, 190, [
  shape("M22 190C10 150 26 120 22 90 14 86 6 74 8 56 10 28 26 10 44 12c20 2 32 20 30 40-2 16-10 26-18 32-4 30 12 60 0 106z", "#7cc08a"),
  shape("M56 84c-4 30 12 60 0 106H44c8-46-8-70-2-104z", "#c9ecb8"),
  shape("M8 60C-2 74 2 96 14 112c4-8 8-14 8-22C14 84 8 74 8 60z", "#4f9a72"),
  eye(32, 44, 9), eye(56, 44, 9), line("M36 64q8 8 16 0", 3.2), dot(24, 60, 5, "#f59a86", 0.7), dot(64, 60, 5, "#f59a86", 0.7),
  dot(34, 24, 3, "#4f9a72"), dot(44, 20, 2.4, "#4f9a72"), dot(30, 116, 3, "#4f9a72"), dot(28, 136, 3.4, "#4f9a72"),
].join(""));

const urchin = draw(120, 100, [
  line("M60 60V8M60 60 34 14M60 60l26-46M60 60 14 30M60 60l46-30M60 60 4 54M60 60l56-6M60 60 8 80M60 60l52 20", 6, "#4b3a8c"),
  shape("M22 66C22 44 38 30 60 30s38 14 38 36c0 18-14 26-38 26s-38-8-38-26z", "#6a55b8"),
  eye(48, 60, 8.5), eye(72, 60, 8.5), line("M53 76q7 7 14 0", 3), dot(37, 74, 5.5, "#f58dae", 0.75), dot(83, 74, 5.5, "#f58dae", 0.75),
].join(""));

// ---------------------------------------------------------------- the sky
const cloud = draw(220, 80, shape("M22 78C6 78 2 58 18 52c2-18 24-24 36-14C62 14 98 8 114 28c14-12 36-6 40 10 12-6 26 0 28 12 24-4 36 12 26 28z", "#ffffff"));

/** a little tugboat, its funnel puffing */
const boat = draw(170, 170, [
  part("puff", 114, 40, dot(114, 30, 9, "#fff", 0.95)), part("puff", 114, 40, dot(114, 30, 9, "#fff", 0.95), -1), part("puff", 114, 40, dot(114, 30, 9, "#fff", 0.95), -2),
  shape("M100 50h22v36h-22z", "#d9574a"), shape("M97 42h28v12H97z", "#1d4a5f"),
  shape("M42 64c0-5 3-8 8-8h38c5 0 8 3 8 8v44H42z", "#fff8ea"), shape("M36 52h66v9H36z", "#3fa9b5"),
  dot(58, 80, 9.5, "#1d4a5f"), dot(58, 80, 6.5, "#bfe6f2"), dot(82, 80, 9.5, "#1d4a5f"), dot(82, 80, 6.5, "#bfe6f2"),
  shape("M96 84h38v24H96z", "#f7bf4f"),
  shape("M10 100c26 6 104 8 150-6-2 36-20 62-46 64H54c-24-2-40-24-44-58z", "#d9574a"), shape("M10 100c26 6 104 8 150-6l-1 11c-46 12-122 10-148 5z", "#fff8ea"),
  blink(130, dot(73, 130, 3.6, INK) + dot(95, 130, 3.6, INK) + dot(74.2, 128.7, 1.2, "#fff") + dot(96.2, 128.7, 1.2, "#fff"), lid(73, 130, 4.4) + lid(95, 130, 4.4)),
  line("M79 133q5 5 10 0", 2.6), dot(65, 135, 4, "#f7b0a4"), dot(103, 135, 4, "#f7b0a4"),
].join(""));

const ALL = {
  turtle, whale, jellyfish, angelfish, butterfly, tang, school, seahorse, octopus, puffer, snail, starfish, shell, chest,
  ray, dolphin, dolphinSwims, dolphinTeal, dolphinBaby, shark, shrimp, squid, clam, clownfish, blueTang, eel, urchin,
  cloud, boat,
};
/** Every drawing, to put in the page as an SVG whose parts can move (art.tsx: Creature)… */
export const DRAWINGS: Record<keyof typeof ALL, Drawing> = ALL;
/** …and the same as a picture's address, for an <img>. */
export const ART = Object.fromEntries(Object.entries(ALL).map(([k, d]) => [k, image(d)])) as Record<keyof typeof ALL, string>;

// ---------------------------------------------------------------- shells, for sinking through the water (art.tsx: Shells); 80 x 80
const polar = (x: number, y: number, r: number, deg: number) => `${(x + r * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(y + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;
type ShellTones = { base: string; rib: string; edge: string; light: string };
/** A scallop: ribs fanning out from the hinge to a scalloped edge, with rings of growth across them. */
const scallop = (id: string, { base, rib, edge, light }: ShellTones) => {
  const n = 7, from = -166, step = 152 / n, long = (deg: number) => 56 - 9 * Math.abs(Math.cos((deg * Math.PI) / 180)) ** 2;
  const at = (k: number) => from + k * step;
  const fan = `M36 68L${polar(40, 66, long(at(0)), at(0))}${Array.from({ length: n }, (_, k) => `Q${polar(40, 66, long(at(k + 0.5)) + 8.5, at(k + 0.5))} ${polar(40, 66, long(at(k + 1)), at(k + 1))}`).join("")}L44 68z`;
  const ring = (r: number) => `M${polar(40, 66, r * 0.86, -172)}Q${polar(40, 66, r * 1.18, -132)} ${polar(40, 66, r, -90)}T${polar(40, 66, r * 0.86, -8)}`;
  return (
    shape("M27 63C30 60 50 60 53 63L56 73C50 77 30 77 24 73z", edge) + shape("M30 64h20l2 6H28z", rib) +
    `<clipPath id="us-clip-${id}"><path d="${fan}"/></clipPath>` + shape(fan, base) +
    `<g clip-path="url(#us-clip-${id})">${Array.from({ length: n }, (_, k) => shape(`M40 66L${polar(40, 66, 70, at(k + 0.62))}L${polar(40, 66, 70, at(k + 1.04))}z`, rib)).join("")}` +
    `<path d="${ring(47)}" fill="none" stroke="${edge}" stroke-width="5" opacity=".5"/><path d="${ring(35)}" fill="none" stroke="${edge}" stroke-width="3" opacity=".38"/><path d="${ring(24)}" fill="none" stroke="${edge}" stroke-width="2.4" opacity=".3"/></g>` +
    line(`M${polar(40, 66, 45, -138)}L${polar(40, 66, 29, -136)}M${polar(40, 66, 49, -115)}L${polar(40, 66, 38, -114)}`, 3.6, light)
  );
};
/** A sand dollar: a flower of five petals, stitched round with dots. */
const sandDollar =
  shape("M40 6C58 5 74 20 75 39 76 59 60 75 41 75 21 76 5 61 5 41 4 22 21 6 40 6z", "#fff1d6") + shape("M75 39C76 59 60 75 41 75 27 76 15 69 9 58 33 74 62 64 68 19 72 25 75 32 75 39z", "#e9cfa3") +
  [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a} 40 40)">${shape("M40 35C33 29 32 19 40 13 48 19 47 29 40 35z", "#f6c98f")}${line("M40 31V19", 1.8, "#d99b5b")}${dot(33.5, 19, 1.3, "#d99b5b") + dot(32.8, 25, 1.3, "#d99b5b") + dot(46.5, 19, 1.3, "#d99b5b") + dot(47.2, 25, 1.3, "#d99b5b")}</g><ellipse cx="40" cy="67" rx="1.9" ry="3.4" transform="rotate(${a} 40 40)" fill="#c98f55"/>`).join("") +
  dot(40, 40, 3.2, "#d99b5b") + line("M14 32C17 22 24 15 32 13", 3.4, "#fffdf6");
/** An auger: turn upon turn, narrowing to a point. */
const auger = () => {
  const turns = [[60, 17], [47.5, 14.5], [36.5, 11.8], [27, 9.2], [19, 6.8], [12.5, 4.6]];
  return (
    `<g transform="rotate(32 40 40)">${shape("M37 5C39 1 41 1 43 5L46 14H34z", "#d97b3c")}` +
    [...turns].reverse().map(([y, r], k) => `<ellipse cx="40" cy="${y}" rx="${r}" ry="${(r * 0.62).toFixed(1)}" fill="#f6b45c"/><path d="M${40 + r * 0.25} ${(y - r * 0.6).toFixed(1)}Q${40 + r * 1.05} ${y - r * 0.5} ${40 + r} ${y}Q${40 + r * 0.9} ${y + r * 0.55} ${40 + r * 0.2} ${(y + r * 0.61).toFixed(1)}Q${40 + r * 0.72} ${y} ${40 + r * 0.25} ${(y - r * 0.6).toFixed(1)}z" fill="#e08a3e"/>${line(`M${40 - r * 0.94} ${y + r * 0.1}Q40 ${(y + r * 0.72).toFixed(1)} ${40 + r * 0.94} ${y + r * 0.1}`, 1.4 + (k * 0.28), "#fff0d2")}${line(`M${40 - r * 0.66} ${y - r * 0.16}q${r * 0.1}-${(r * 0.18).toFixed(1)} ${r * 0.3}-${(r * 0.24).toFixed(1)}`, 1.2 + k * 0.26, "#ffdca4")}`).join("") +
    `${shape("M27 65C30 58 42 57 47 63 49 70 43 78 35 77 28 75 25 70 27 65z", "#fff0d2")}${shape("M31 66C34 62 41 62 43 66 44 71 40 75 36 74 32 73 30 70 31 66z", "#b9582f")}</g>`
  );
};
/** A nautilus: one long curl, ridged all the way round. */
const nautilus = () => {
  // t: how far round the curl (radians), from the lip inwards
  const on = (t: number, k = 1) => polar(43, 37, 36 * Math.exp(-0.17 * t) * k, 118 + (t * 180) / Math.PI);
  const run = (a: number, b: number, k = 1) => Array.from({ length: 41 }, (_, n) => on(a + ((b - a) * n) / 40, k)).join("L");
  const turn = Math.PI * 2, body = `M${run(0, turn)}z`;
  return (
    shape(body, "#ffe3c4") + `<clipPath id="us-clip-nautilus"><path d="${body}"/></clipPath><g clip-path="url(#us-clip-nautilus)">` +
    Array.from({ length: 11 }, (_, n) => 0.75 + n * 0.52).map((t) => shape(`M${on(t, 1.1)}Q${on(t + 0.42, 0.72)} ${on(t + turn)}Q${on(t + 0.62, 0.72)} ${on(t + 0.27, 1.1)}z`, "#ef8f6e")).join("") +
    shape(`M${run(3.6, turn, 1.1)}L${on(turn, 0.9)}Q${on(5, 0.66)} ${on(3.6, 1.1)}z`, "#a3433c", 0.16) + "</g>" +
    shape(`M${run(turn, turn * 2)}z`, "#fff1de") + line(`M${run(turn, turn * 2.7)}`, 2.6, "#c4603f") +
    shape(`M${on(0)}Q${on(-0.34, 0.8)} ${on(turn, 1.02)}Q${on(0.36, 0.56)} ${on(0)}z`, "#8f3b38") + line(`M${on(0)}Q${on(-0.34, 0.8)} ${on(turn, 1.02)}`, 3.4, "#fff6ea") +
    line(`M${run(1.5, 2.15, 0.84)}`, 3.6, "#fffaf2")
  );
};
export const SHELLS: Drawing[] = [
  draw(80, 80, `<g transform="translate(8.4 6) scale(.79)">${scallop("scallop", { base: "#ffd9c7", rib: "#f8b39b", edge: "#e98872", light: "#fff6ef" })}</g>`),
  draw(80, 80, sandDollar),
  draw(80, 80, auger()),
  draw(80, 80, `<g transform="translate(8.4 6) scale(.79)">${scallop("scallop-l", { base: "#dccbf7", rib: "#b79be8", edge: "#8d6fd0", light: "#fbf7ff" })}</g>`),
  draw(80, 80, `<g transform="translate(-3.6 -7) scale(1.2)">${nautilus()}</g>`),
];

// ---------------------------------------------------------------- the letter's bottle (art.tsx: LetterBottle)
// Drawn in three: the neck and shoulders, the sides (styles.ts: .us-bottle__side, as long as the letter), and the foot.
const GLASS = "#83c7c9", INSIDE = "#d3f0ec";
export const bottleTop = draw(940, 600, [
  shape("M345 190V300C345 400 0 380 0 580V600H940V580C940 380 595 400 595 300V190z", GLASS),
  shape("M375 190V306C375 424 30 404 30 590V600H910V590C910 404 565 424 565 306V190z", INSIDE),
].join(""));
/** the cork, the lip and the twine: solid, in front of the glass */
export const bottleNeck = draw(940, 600, [
  shape("M368 18C410 2 530 2 572 18L556 150H384z", "#c98f52"),
  shape("M506 7c26 1 50 5 66 11L556 150h-60z", "#a9713a"),
  dot(424, 58, 8, "#9c6630"), dot(470, 92, 6.5, "#9c6630"), dot(430, 112, 5, "#9c6630"), dot(478, 40, 5, "#9c6630"),
  shape("M326 142C338 122 602 122 614 142V206C602 228 338 228 326 206z", "#62afb3"),
  shape("M560 128c30 2 50 7 54 14v64c-4 8-24 13-54 16z", "#4b979f"),
  line("M352 158H500", 11, "#fff"),
  line("M342 252c64 17 192 17 256 0M341 275c64 17 194 17 258 0M343 298c64 17 190 17 254 0", 11, "#b07a3c"),
  line("M588 262c40 6 58 34 44 62M588 280c18 16 20 40 8 60", 8, "#b07a3c"),
  line("M92 472C122 432 172 408 226 386", 15, "#fff"), line("M262 372l16-8", 15, "#fff"),
].join(""));
export const bottleFoot = draw(940, 250, [
  shape("M0 0V130C0 210 50 250 130 250H810C890 250 940 210 940 130V0z", GLASS),
  shape("M30 0V122C30 186 70 220 136 220H804C870 220 910 186 910 122V0z", INSIDE),
].join(""));
/** the top of the letter, folded over a little */
export const letterFold = draw(812, 74, [
  shape("M6 16C170-14 300 30 440 10S690-6 806 14L804 66C660 52 560 80 420 68S140 58 8 74z", "#a87838", 0.22),
  shape("M4 14C170-16 300 28 440 8S690-8 808 12L804 54C660 40 560 68 420 56S140 46 8 62z", "#e9cf97"),
  line("M60 26c50-6 90-6 130 0M500 28c70-8 130-10 190-6", 3, "#d6b577"),
].join(""));
/** the sand the letter stands in, in front of it */
// ---------------------------------------------------------------- what to wear
