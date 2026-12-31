// Paints Under the Sea's sailing boat, clouds and islands, its treasure chest and the sand under it (drawn here for the studio, no found art) into
// public/event-templates/under-the-sea/: chest-back, chest-front, sand-top, sand, sand-foot,
// hull-back, hull, sail, cloud, far, shell-1 to 4, coral, weed, bottle-sand, sign-top, sign, sign-foot, wear-1 to 3, tint-shell, stop-1 to 5,
// loot, oyster (.webp); and the sea bed itself: scene.webp, behind.webp, sway.png.
// Run where playwright-core is installed (needs Edge, and ffmpeg): node under-the-sea-chest.mjs <that folder>/ (then any names, to paint only those)
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
/* global process, Buffer, Image, document -- Node, and the page it paints in */
const OUT = process.argv[2] ?? "public/event-templates/under-the-sea/", ONLY = process.argv.slice(3);
let s = 7;
const rnd = (a = 0, b = 1) => ((s = (s * 16807) % 2147483647), a + ((s % 10000) / 10000) * (b - a));
const P = (d, f, x = "") => `<path d="${d}" fill="${f}" ${x}/>`;
const L = (d, w, c, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const soft = (n) => `filter="url(#b${n})"`;
// gouache: an unsteady edge, long dry brush marks, then grain
const defs = (dir = ".012 .16", k = 0.36, grain = 0.9, wobble = 3.4) => `<defs>
<filter id="b3"><feGaussianBlur stdDeviation="3"/></filter><filter id="b7" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter><filter id="b16" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="paint" x="-3%" y="-3%" width="106%" height="106%">
<feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="${wobble}" xChannelSelector="R" yChannelSelector="G" result="g"/>
<feTurbulence type="fractalNoise" baseFrequency="${dir}" numOctaves="4" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .82  ${k} 0 0 0 ${-k * 0.46}" result="hi"/>
<feTurbulence type="fractalNoise" baseFrequency="${dir}" numOctaves="4" seed="21"/><feColorMatrix values="0 0 0 0 .22  0 0 0 0 .1  0 0 0 0 .08  ${k} 0 0 0 ${-k * 0.47}" result="lo"/>
<feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .13  0 0 0 0 .1  ${grain} 0 0 0 ${-grain * 0.42}" result="gr"/>
<feMerge result="m"><feMergeNode in="g"/><feMergeNode in="hi"/><feMergeNode in="lo"/><feMergeNode in="gr"/></feMerge><feComposite in="m" in2="g" operator="in"/></filter></defs>`;
const svg = (w, h, body, dir, k, grain, wobble) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${defs(dir, k, grain, wobble)}<g filter="url(#paint)">${body}</g></svg>`;
// the sand pieces fade into one another where they meet
const fade = (a, b, body) => `<linearGradient id="f" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${a}" y2="${b}"><stop stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="m" maskUnits="userSpaceOnUse" x="-20" y="-20" width="430" height="200"><rect x="-20" y="-20" width="430" height="200" fill="url(#f)"/></mask><g mask="url(#m)">${body}</g>`;

// ------------------------------------------------------------ the chest, 390 x 440
const LID = "M47 296C36 240 36 176 60 150 88 122 138 114 195 114S302 122 330 150C354 176 354 240 343 296Z", LIN = "M66 296C56 246 56 190 76 168 100 146 146 138 195 138S290 146 314 168C334 190 334 246 324 296Z";
const back = P(LID, "#8d5631") + `<clipPath id="lid"><path d="${LID}"/></clipPath><clipPath id="lin"><path d="${LIN}"/></clipPath><g clip-path="url(#lid)">` +
  P("M30 296C20 200 40 110 195 108L195 122C80 126 52 190 58 296Z", "#b9793f", soft(3)) + L("M52 262 72 250M50 214 72 208M82 142 94 158M308 142 296 158M338 214 318 208M338 262 318 250", 2, "#5a321c") +
  L("M112 112 120 150M278 112 270 150", 24, "#c88f35") + L("M105 113 112 150M271 112 264 150", 3, "#f3cf7b") + "</g>" +
  P(LIN, "#7a2c36") + `<g clip-path="url(#lin)">` + P("M40 130H350V190C300 160 90 160 40 190Z", "#4f1a28", soft(7)) + P("M50 130H84V300H50ZM308 130H340V300H308Z", "#4f1a28", soft(7)) +
  [96, 128, 162, 195, 228, 262, 294].map((x) => L(`M${x} 300C${x + (x - 195) * 0.06} 240 ${x - (x - 195) * 0.02} 190 ${195 + (x - 195) * 0.86} 140`, 5, "#9c4148", soft(3))).join("") + "</g>" + L(LIN.replace("Z", ""), 3, "#4a2113");

const coin = (x, y, r, tilt, turn, c = 0) => {
  const [edge, face, hi] = [["#9a6420", "#dfa53a", "#f7d983"], ["#a06b26", "#ecbb52", "#fbe5a0"], ["#87551c", "#cf9130", "#f0c768"]][c];
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})"><ellipse cy="${(3.4 * (1 - tilt * 0.55)).toFixed(1)}" rx="${r}" ry="${(r * tilt).toFixed(1)}" fill="${edge}"/><ellipse rx="${r}" ry="${(r * tilt).toFixed(1)}" fill="${face}"/><ellipse rx="${r * 0.72}" ry="${(r * tilt * 0.7).toFixed(1)}" fill="none" stroke="${edge}" stroke-width="1.1" opacity=".75"/><path d="M${-r * 0.86} ${(-r * tilt * 0.3).toFixed(1)}A${r * 0.92} ${(r * tilt * 0.9).toFixed(1)} 0 0 1 ${r * 0.25} ${(-r * tilt * 0.9).toFixed(1)}" fill="none" stroke="${hi}" stroke-width="1.8" stroke-linecap="round"/></g>`;
};
const heap = () => {
  const c = [];
  for (let i = 0; i < 95; i++) { const u = rnd(-1, 1), top = 268 + 26 * u * u + 5 * Math.sin(u * 9); c.push([195 + u * 122, rnd(top, 312), rnd(9.5, 14), rnd(0.42, 0.95), rnd(-34, 34), Math.floor(rnd(0, 3))]); }
  return P("M66 312C74 284 120 272 195 270S316 284 324 312Z", "#9a6420") + c.sort((a, b) => a[1] - b[1]).map((q) => coin(...q)).join("");
};
const pearl = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#d9c9c4"/><circle cx="${x - r * 0.12}" cy="${y - r * 0.14}" r="${r * 0.82}" fill="#f6ece4"/><circle cx="${x - r * 0.34}" cy="${y - r * 0.38}" r="${r * 0.28}" fill="#fff"/>`;
const drape = (x0, y0, x1, y1, sag, n, r) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return pearl(+(x0 + (x1 - x0) * t).toFixed(1), +(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)).toFixed(1), r); }).join("");
const BOX = "M50 304H340L326 418C325 424 321 427 315 427H75C69 427 65 424 64 418Z";
const box = () => {
  const y = [304, 335, 366, 397, 428], cs = ["#a4683a", "#96592f", "#a0633a", "#894f2b"];
  let b = P(BOX, "#8a512c") + `<clipPath id="box"><path d="${BOX}"/></clipPath><g clip-path="url(#box)">`;
  for (let i = 0; i < 4; i++) {
    b += `<rect x="40" y="${y[i]}" width="310" height="31" fill="${cs[i]}"/>` + L(`M40 ${y[i] + 3}H350`, 2.4, "#c98d57", 'opacity=".7"') + L(`M40 ${y[i] + 30.5}H350`, 2.6, "#54301b");
    for (let k = 0; k < 9; k++) { const x = rnd(50, 320), q = y[i] + rnd(8, 26); b += L(`M${x} ${q}q${rnd(10, 22)} ${rnd(-3, 3)} ${rnd(26, 52)} ${rnd(-2, 2)}`, rnd(0.8, 1.6), "#6d3f22", 'opacity=".6"'); }
  }
  b += P("M40 296H350V322H40Z", "#3a1d14", `${soft(7)} opacity=".55"`) + P("M40 400H350V436H40Z", "#3a1d14", `${soft(7)} opacity=".5"`) + P("M286 300H350V430H270Z", "#3a1d14", `${soft(16)} opacity=".45"`);
  const band = (x, w, k) => P(`M${x} 300H${x + w}L${x + w + k} 430H${x + k}Z`, "#c08a34") + P(`M${x + 2} 300H${x + 7}L${x + 7 + k} 430H${x + 2 + k}Z`, "#f0cb77") + P(`M${x + w - 5} 300H${x + w}L${x + w + k} 430H${x + w - 5 + k}Z`, "#8f6220") +
    [326, 356, 386, 414].map((q) => `<circle cx="${x + w / 2 + (k * (q - 300)) / 130 + 0.8}" cy="${q + 1.2}" r="3.8" fill="#7d5319"/><circle cx="${x + w / 2 + (k * (q - 300)) / 130}" cy="${q}" r="3.4" fill="#f3d48a"/>`).join("");
  b += band(86, 25, 5) + band(279, 25, -5) + "</g>";
  // the rim
  return b + P("M44 300C44 296 47 294 51 294H339C343 294 346 296 346 300V312C346 316 343 318 339 318H51C47 318 44 316 44 312Z", "#c08a34") + L("M50 299H340", 3, "#f3d48a") + L("M50 315.500H340", 3, "#8f6220");
};
const star = (x, y, r, turn, c, hi) => { const p = Array.from({ length: 5 }, (_, i) => { const a = (i * 72 - 90) * Math.PI / 180, b = a + 36 * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r * 0.42, Math.sin(b) * r * 0.42]; });
  return `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M${p.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}L${q[2].toFixed(1)} ${q[3].toFixed(1)}`).join("L")}Z" fill="${c}" stroke="${c}" stroke-width="${r * 0.36}" stroke-linejoin="round"/>${p.map((q) => [0.25, 0.5, 0.75, 0.98].map((k) => `<circle cx="${(q[0] * k).toFixed(1)}" cy="${(q[1] * k).toFixed(1)}" r="${(r * 0.07 * (1.3 - k * 0.5)).toFixed(1)}" fill="${hi}"/>`).join("")).join("")}</g>`; };
const front = `<ellipse cx="202" cy="424" rx="158" ry="12" fill="#5c4028" opacity=".55" ${soft(7)}/>` + heap() + pearl(120, 280, 8) + pearl(270, 283, 6.5) +
  P("M233 276l9-8h12l8 8-14 17z", "#2f97a0") + P("M233 276h29l-14 17z", "#5cc0c2") + P("M242 268h12l-6 8z", "#a5e2df") + P("M138 288l8-7h11l7 7-13 15z", "#b23a4b") + P("M138 288h26l-13 15z", "#d76172") +
  box() + drape(126, 296, 176, 298, 24, 13, 4.7) + drape(176, 298, 252, 297, 15, 17, 4.7) + star(305, 398, 21, 16, "#dc5a4b", "#f8b9a0") +
  // the sand the coral and the seaweed grow from
  P("M-10 440V414C4 398 26 396 44 404 60 410 66 420 74 430L70 440ZM400 440V408C384 394 358 394 344 404 332 412 326 420 318 432V440Z", "#ecd6b0") + L("M2 408C16 401 32 402 46 409M344 409C356 401 374 401 388 407", 3, "#f8ead0") +
  // sand drifted against its foot, and what fell out
  P("M36 432C62 414 96 424 130 422S196 412 236 422 312 418 358 432C330 442 70 444 36 432Z", "#ecd6b0") + L("M60 427C92 418 128 428 166 422", 3, "#f8ead0") +
  [[46, 426, 12, 0.5, -10, 1], [70, 432, 11, 0.42, 6, 0], [262, 431, 12, 0.46, -6, 1], [338, 428, 12, 0.55, 14, 0]].map((q) => coin(...q)).join("") + pearl(96, 432, 5.5) + pearl(286, 434, 5);

// ------------------------------------------------------------ the sand
const specks = (n, w, y0, y1) => Array.from({ length: n }, () => `<ellipse cx="${rnd(0, w).toFixed(0)}" cy="${rnd(y0, y1).toFixed(0)}" rx="${rnd(1.2, 3.4).toFixed(1)}" ry="${rnd(0.9, 2).toFixed(1)}" fill="#c4a274" opacity="${rnd(0.4, 0.9).toFixed(2)}"/>`).join("");
const SAND = "#e9d3ad";
const DUNE = "M-10 60C30 26 86 20 140 30S250 46 300 28 372 18 400 30";
const sandTop = P(`${DUNE}V170H-10Z`, SAND) + L(DUNE, 7, "#f8ebd2", 'transform="translate(0 5)"') + P("M-10 96C60 66 150 78 214 96S340 104 400 74V120C330 140 230 128 160 116S40 118 -10 134Z", "#f4e5c8", soft(3)) + specks(26, 390, 60, 150);
const sandMid = `<rect x="-20" y="-20" width="430" height="940" fill="${SAND}"/>` + P("M-20 70C120 20 300 60 350 150S230 300 110 340 -10 470 90 520 420 520 420 640V760C360 640 180 650 70 610S-60 420 60 320 240 240 230 180 60 120 -20 170Z", "#eddab4", soft(7)) +
  P("M420 180C330 220 330 300 420 330ZM-20 640C80 650 90 740 -20 790Z", "#dcc297", soft(16)) + specks(110, 390, 0, 900) + [[40, 250], [250, 420], [80, 720], [260, 820], [280, 60]].map(([x, y]) => L(`M${x} ${y}q28 -9 56 0t48 -2`, 2.4, "#d3b889", 'opacity=".7"')).join("");
const FOOT = "M-10 44C40 66 86 40 140 54S232 92 292 70 366 40 400 52";
const sandFoot = P("M-10 -20H400V60C366 60 330 74 292 86S190 86 140 74 40 82 -10 66Z", SAND) + P(`${FOOT}V96C360 128 330 112 296 132S226 160 190 142 120 118 84 136 20 134 -10 108Z`, "#2f5570") + L(FOOT, 5, "#5f8ba1", 'transform="translate(0 4)"') +
  P("M-10 84C50 100 90 88 140 100S230 128 296 108 370 92 400 90V96C360 128 330 112 296 132S226 160 190 142 120 118 84 136 20 134 -10 108Z", "#203f58", soft(3)) +
  [[60, 84], [118, 96], [250, 112], [322, 100], [352, 84], [200, 116]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${rnd(1.4, 3).toFixed(1)}" fill="#d98a98"/>`).join("");

// ------------------------------------------------------------ the sailing boat, 350 wide; the sail stretches to its words
const NEAR = "M7 20C40 50 100 56 175 56S310 50 343 20", FAR = "C300 34 240 36 175 36S50 34 7 20";
const SIDE = "M7 20C40 50 100 56 175 56S310 50 343 20C349 62 334 116 300 136 262 152 88 152 50 136 16 116 1 62 7 20Z";
const daub = (d, w, c, o = 0.5) => L(d, w, c, `opacity="${o}"`);
const hullBack = P(`${NEAR}${FAR}Z`, "#7b4a35") + `<clipPath id="in"><path d="${NEAR}${FAR}Z"/></clipPath><g clip-path="url(#in)">` + P("M0 20H350V44C260 40 90 40 0 44Z", "#96603f") + P("M88 42H262L256 51H94Z", "#d99a5f") + daub("M94 44H254", 2, "#f0c08a", 0.9) + "</g>" + L("M7 20C50 34 110 36 175 36S300 34 343 20", 6, "#e6d3ae");
const scallops = Array.from({ length: 13 }, (_, i) => `${i ? "" : "M-10 112"}q14 17 28 0`).join("");
const hull = `<clipPath id="side"><path d="${SIDE}"/></clipPath><g clip-path="url(#side)">` + P(SIDE, "#4a9fb0") +
  P("M282 30C300 62 262 78 276 104S250 132 236 156H360V10Z", "#32798f") + P("M10 34C40 60 70 64 96 66 60 78 52 100 58 132 20 110 4 70 10 34Z", "#6cbac5", 'opacity=".75"') +
  P(`${scallops}V160H-10Z`, "#2f6f88") + L(scallops, 3.4, "#a9dbdf") +
  [["M40 74q22 9 46 11", 4], ["M52 88q14 5 28 6", 3], ["M120 70q26 3 50 3", 3], ["M262 74q24 -3 44 -11", 4], ["M284 88q12 -3 22 -8", 3], ["M206 102q20 1 38 -2", 3]].map(([d, w]) => daub(d, w, "#9fd6dc", 0.6)).join("") +
  P("M4 26C40 60 100 66 175 66S310 60 346 26V40C310 72 240 76 175 76S40 72 4 40Z", "#2a6b82", 'opacity=".45"') + "</g>" +
  L("M8 21C42 50 104 57 175 57S308 50 342 21", 13, "#d2b482") + L("M8 19C42 48 104 55 175 55S308 48 342 19", 10, "#fbeed2") + daub("M30 34C60 46 110 51 160 52", 2.4, "#ffffff", 0.9) +
  star(290, 84, 11, -14, "#ee7a62", "#fbd0b4") + [[262, 100, 3], [74, 104, 3], [92, 112, 2.2]].map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#f4cf7c"/>`).join("");
const SAIL = "M3 62C94 58 190 40 272 6 283 0 288 4 289 14 299 128 301 262 294 376 293 386 288 389 280 390 200 401 94 401 12 393 5 392 2 388 2 380Z";
const sail = `<clipPath id="sl"><path d="${SAIL}"/></clipPath><g clip-path="url(#sl)">` + P("M0 0h300v400H0z", "#fff6e2") +
  "" +
  [["M36 92q26 -4 54 -10", 4], ["M34 104q14 -2 26 -5", 3], ["M206 330q24 -1 38 -5", 4], ["M222 318q12 -1 20 -3", 3], ["M26 300q12 3 26 4", 4], ["M212 58q14 -5 24 -10", 4]].map(([d, w]) => daub(d, w, "#e9d2ac", 0.8)).join("") +
  P("M0 338q150 14 300-6v80H0z", "#f3bd55") + daub("M8 345q142 12 284-6", 3, "#fbe0a0", 0.95) + "</g>";
// ------------------------------------------------------------ clouds, and islands far off
const cloud = `<clipPath id="cl"><path d="M30 94C8 94 8 66 32 64 30 40 62 34 74 48 82 18 128 16 138 44 158 30 184 44 180 64 206 62 210 94 186 94Z"/></clipPath><g clip-path="url(#cl)"><rect width="230" height="110" fill="#fffdf6"/>` + P("M0 82C40 70 70 92 110 82S180 72 230 84V110H0Z", "#cfe8f0") + P("M0 92C40 84 80 100 120 92S190 86 230 94V110H0Z", "#b4d9e7") + "</g>" + L("M62 66q10 -12 22 -4M116 52q12 -10 24 0M152 70q10 -8 18 -2", 3.4, "#cfe8f0");
const palm = (x, y, k, f = 1) => `<g transform="translate(${x} ${y}) scale(${k * f} ${k})">` + L("M0 0C2 -12 4 -20 9 -28", 3.6, "#a98a6c") + ["M9 -28C0 -36 -8 -34 -12 -27", "M9 -28C4 -38 -3 -41 -9 -39", "M9 -28C16 -38 24 -38 29 -32", "M9 -28C19 -32 26 -28 28 -21", "M9 -28C6 -24 0 -22 -2 -17"].map((d) => L(d, 4.6, "#6cae9a")).join("") + "</g>";
const far = P("M-10 54C14 30 34 22 58 22S112 34 140 56H-10Z", "#8cc8bb") + P("M-10 54C10 40 30 36 48 40 30 46 20 50 14 56H-10Z", "#a9d9c6") + P("M262 56C284 34 304 28 324 28S372 38 400 34V56Z", "#97cdbf") + P("M300 40q14 -6 26 -4M34 34q12 -5 22 -3", "none") + L("M44 32q12 -4 22 0M306 38q12 -4 22 0", 3, "#b9e2cf") +
  P("M-10 50C30 46 90 46 150 56H-10ZM252 56C290 48 350 48 400 50V58H252Z", "#f1dcb2") + palm(24, 40, 0.7, -1) + palm(104, 44, 0.56) + palm(298, 44, 0.58, -1) + palm(374, 38, 0.68) +
  P("M-10 54H400V80H-10Z", "#9ed8e2") + [[20, 63, 50], [110, 70, 60], [250, 63, 50], [330, 71, 46]].map(([x, y, w]) => L(`M${x} ${y}q${w / 4} -4 ${w / 2} 0t${w / 2} 0`, 2.4, "#e3f5f7")).join("");
// beside the phone on a computer the same islands stand far bigger, so they're painted at that size: one for each side of the screen, and the sea between them
const big = (x, body) => `<g transform="translate(${x} 8) scale(2.6)">${body}</g>`;
const isleLeft = big(0, P("M-10 54C14 30 34 22 58 22S112 34 140 56H-10Z", "#8cc8bb") + P("M-10 54C10 40 30 36 48 40 30 46 20 50 14 56H-10Z", "#a9d9c6") + L("M44 32q12 -4 22 0", 3, "#b9e2cf") + P("M-10 50C30 46 90 46 146 56H-10Z", "#f1dcb2") + palm(24, 40, 0.7, -1) + palm(104, 44, 0.56));
const isleRight = big(-650, P("M254 56C278 32 306 26 330 26S378 36 410 34V56Z", "#97cdbf") + P("M330 56C340 44 366 38 410 42V56Z", "#a9d9c6") + L("M312 36q12 -4 22 0", 3, "#b9e2cf") + P("M250 56C290 48 350 48 410 50V58H250Z", "#f1dcb2") + palm(290, 45, 0.54, -1) + palm(366, 39, 0.7));
const farSea = P("M-20 5H920V90H-20Z", "#9ed8e2") + [[60, 30, 130], [250, 50, 150], [470, 28, 120], [650, 48, 140]].map(([x, y, k]) => L(`M${x} ${y}q${k / 4} -9 ${k / 2} 0t${k / 2} 0`, 5, "#e3f5f7")).join("");

// ------------------------------------------------------------ scallops for the months, 200 x 200; the photo sits on them like a pearl
const at = (a, k = 1) => [100 + Math.cos((a * Math.PI) / 180) * 92 * k, 98 + Math.sin((a * Math.PI) / 180) * 84 * k].map((n) => n.toFixed(1)).join(" ");
const FLUTES = 9, step = 204 / FLUTES, rim = Array.from({ length: FLUTES + 1 }, (_, i) => 168 + i * step);
const fan = (k) => `M${at(rim[0], k)}${rim.slice(1).map((a) => `Q${at(a - step / 2, k * 1.2)} ${at(a, k)}`).join("")}`;
const body = (k) => `${fan(k)}C${150 + 34 * k} 142 136 168 118 182H82C64 168 ${50 - 34 * k} 142 ${at(rim[0], k)}Z`;
const SHELL = [["#7fb3dc", "#4f86b8", "#a6cdea", "#e8f4fb"], ["#f3a45c", "#d97a3c", "#f9c78c", "#fff0d9"], ["#e58aa4", "#c25f80", "#f3b2c3", "#fdeaf0"], ["#b79ad6", "#8a6bb3", "#d2bee8", "#f4ecfb"]];

// ------------------------------------------------------------ the coral (150 x 200) and the seaweed (140 x 260) beside the chest, growing from the foot of the picture
const finger = (x, y, a, len, w, bend, c) => { const q = (d, k) => [x + Math.cos(a) * d - Math.sin(a) * k, y + Math.sin(a) * d + Math.cos(a) * k].map((n) => n.toFixed(1)).join(" "), e = w * 0.62;
  return P(`M${q(0, -w)}Q${q(len * 0.5, bend - w)} ${q(len, -e)}A${e} ${e} 0 0 1 ${q(len, e)}Q${q(len * 0.5, bend + w)} ${q(0, w)}Z`, c); };
const tree = (x, y, a, len, w, deep, c, out = []) => { const bend = rnd(-9, 9); out.push([x, y, a, len, w, bend, c]);
  if (deep) for (const [t, d, k] of deep === 3 ? [[0.42, -0.62, 0.8], [0.62, 0.58, 0.78], [0.97, -0.16, 0.8], [0.97, 0.34, 0.62]] : deep === 2 ? [[0.5, -0.55, 0.66], [0.62, 0.52, 0.66], [0.97, 0.06, 0.62]] : [[0.5, rnd() > 0.5 ? 0.55 : -0.55, 0.6]]) { const l = len * t, off = bend * 2 * t * (1 - t); tree(x + Math.cos(a) * l - Math.sin(a) * off, y + Math.sin(a) * l + Math.cos(a) * off, a + d + rnd(-0.08, 0.08), len * k * rnd(0.86, 1.06), w * 0.76, deep - 1, c, out); }
  return out; };
const grow = (t, c, pale) => t.map((q) => finger(...q)).join("") + t.map(([x, y, a, len, w, bend]) => finger(x + Math.sin(a) * w * 0.4, y - Math.cos(a) * w * 0.4, a, len * 0.94, w * 0.2, bend, pale)).join("");
s = 41;
const coral = grow(tree(92, 204, -1.32, 58, 6.4, 3, "#b8506a"), "", "#cf7488") + grow(tree(62, 206, -1.68, 64, 7.4, 3, "#e0687c"), "", "#f7b3b4") + [[50, 150], [74, 128], [40, 118], [88, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fbd3cf"/>`).join("");
// seaweed: ribbons that wander up from the root, a ruffled edge, one side in shade; and a stem of round leaves
const ribbon = (x, y, h, w, lean, bend, [c, dark, pale], ph = 0) => { const N = 26, mid = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [x + lean * t * t + Math.sin(t * 5.6 + ph) * bend * (0.25 + t), y - h * t, w * (0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12))) * (1 - t ** 5)]; });
  const side = (k, r) => mid.map(([a, b, q], i) => `${(a + k * (q + (r && i > 1 && i < N ? Math.sin(i * 1.9 + k + ph) * w * 0.16 : 0))).toFixed(1)} ${b.toFixed(1)}`), l = side(-1, 1), m = side(0, 0), g = side(1, 1), go = (p) => p.join("L");
  return P(`M${go(l)}L${go([...g].reverse())}Z`, c) + P(`M${go(m)}L${go([...g].reverse())}Z`, dark, 'opacity=".5"') + L(`M${go(m.slice(1, -2))}`, w * 0.17, pale, 'opacity=".85"') + [6, 10, 14, 18].map((i) => L(`M${m[i]}L${(mid[i][0] - mid[i][2] * 0.62).toFixed(1)} ${(mid[i][1] - w * 0.55).toFixed(1)}`, w * 0.1, pale, 'opacity=".6"')).join(""); };
const leafy = (x, y, h, k, lean, [c, dark, pale]) => { const at = (t) => [x + lean * t + Math.sin(t * 5) * 6, y - h * t], n = 7; let d = `M${x} ${y}`; for (let i = 1; i <= 12; i++) d += `L${at(i / 12).map((q) => q.toFixed(1)).join(" ")}`;
  return L(d, 3.600 * k, dark) + Array.from({ length: n }, (_, i) => { const [a, b] = at(0.2 + (i / (n - 1)) * 0.78), s2 = i % 2 ? 1 : -1, z = k * (1.12 - i * 0.07), last = i === n - 1; return `<g transform="translate(${a.toFixed(1)} ${b.toFixed(1)}) rotate(${last ? 0 : s2 * 52}) scale(${z.toFixed(2)})">` + P("M0 2C-11 -6 -11 -22 0 -31 11 -22 11 -6 0 2Z", c) + P("M0 2C11 -6 11 -22 0 -31Z", dark, 'opacity=".4"') + L("M0 -3V-22", 1.900, pale) + "</g>"; }).join(""); };
const [deep, mid, lime] = [["#2f8083", "#1c5a66", "#8cc9bf"], ["#4fa38a", "#2c7468", "#b5e0c4"], ["#93bf6e", "#5f934f", "#dcebae"]];

// ------------------------------------------------------------ the sand in the bottle, 390 x 150, and what washed in with it
const BED = "M12 64C50 48 96 62 141 67S224 78 270 66 349 52 378 63V97C378 123 361 137 334 137H56C29 137 12 123 12 97Z";
const scallop = (x, y, k, turn, [base, dark, light, pale]) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k}) translate(-100 -186)">` + P("M66 170C70 178 70 188 62 195H138C130 188 130 178 134 170Z", dark) + P(body(1), base) + P("M192 82C176 112 160 142 104 184H122C146 160 190 140 194 100Z", dark, 'opacity=".75"') + P(`${fan(1)}L${at(372, 0.8)}${rim.slice(0, -1).reverse().map((a) => `Q${at(a + step / 2, 0.92)} ${at(a, 0.8)}`).join("")}Z`, light, 'opacity=".7"') +
  rim.slice(1, -1).map((a) => L(`M100 180Q${at(a, 0.45)} ${at(a, 0.99)}`, 6, pale, 'opacity=".9"')).join("") + L(fan(1), 6, pale) + "</g>";
const pebble = (x, y, w, h, c, hi) => `<ellipse cx="${x + 2}" cy="${y + 3}" rx="${w + 1}" ry="${h}" fill="#c7a26d"/><ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>` + L(`M${x - w * 0.55} ${y - h * 0.3}q${w * 0.4} ${-h * 0.4} ${w * 0.9} ${-h * 0.15}`, 1.7, hi);
const weed = ribbon(56, 258, 226, 12, 14, 9, deep, 0.4) + ribbon(94, 258, 186, 11, 22, -9, deep, 1.4) + ribbon(34, 258, 142, 10, -14, 8, mid, 2.2) + ribbon(76, 258, 204, 11, -6, -10, mid, 0.2) + leafy(108, 256, 112, 0.98, 10, lime) + ribbon(52, 260, 104, 10, -8, -7, lime, 1) + ribbon(84, 260, 84, 9, 6, 6, lime, 2.6) +
  P("M10 262C26 244 50 249 70 246S116 246 132 262Z", "#e6cfa4") + L("M22 254C38 246 54 251 72 248S108 248 120 254", 3, "#f8ebd2") + pebble(38, 257, 6, 3.500, "#e39bb3", "#fbdde6") + pebble(102, 257, 5, 3, "#8cc5cf", "#dff3f5");
s = 77;
// a castle of wet sand with a flag, a whelk and shells half buried, ripples in the sand
const tower = (x, y, w, h) => { const c = w / 5, top = y - h; return P(`M${x - w / 2} ${y}L${x - w / 2 + 1.500} ${top}h${c}v4h${c}v-4h${c - 1}v4h${c}v-4h${c - 2}L${x + w / 2} ${y}Z`, "#dcb478") + P(`M${x + w * 0.16} ${y}L${x + w * 0.14} ${top + 5}H${x + w / 2 - 1.500}L${x + w / 2} ${y}Z`, "#bf9358", 'opacity=".75"') + L(`M${x - w / 2 + 3.500} ${top + 7}V${y - 5}`, 2, "#f3d9a8"); };
const castle = L("M212 22V2", 2, "#8a5a36") + P("M213 1L231 7 213 13Z", "#e4604f") + tower(212, 80, 30, 58) + tower(188, 84, 25, 40) + tower(237, 84, 25, 36) + P("M176 88V64H249V88Z", "#d3a869") + L("M177 65H248", 2.4, "#f3d9a8") + P("M203 90V77C203 66 221 66 221 77V90Z", "#8d6137") + P("M185 57q3 -6 6 0v6h-6ZM234 61q3 -6 6 0v6h-6ZM209 41q3 -6 6 0v7h-6Z", "#8d6137") + [[196, 70], [229, 71], [240, 78], [184, 78]].map(([x, y]) => pearl(x, y, 2.300)).join("");
const whelkAt = (x, y, k = 1) => `<g transform="translate(${x} ${y}) rotate(-30) scale(${k})">` + P("M-34 6C-30 -16 -8 -24 10 -20 24 -17 30 -8 44 -3 34 8 20 16 0 18 -18 20 -32 16 -34 6Z", "#e98a9c") + P("M-34 6C-32 -10 -20 -19 -8 -20 -20 -8 -20 8 -10 18 -24 18 -33 14 -34 6Z", "#f8d3cf") + P("M-28 8C-27 -3 -21 -11 -15 -13 -20 -4 -20 6 -16 13 -23 13 -28 12 -28 8Z", "#b9566f") + L("M4 -20C-3 -8 -2 8 4 17M17 -17C11 -8 12 4 17 11M28 -11C24 -5 25 1 28 5", 3.4, "#fbdcd8") + L("M-4 -16Q8 -18 18 -13", 2.4, "#fff1ea") + "</g>";
const LOW = "M12 92C52 78 92 96 138 94S214 104 262 92 338 84 378 92V97C378 123 361 137 334 137H56C29 137 12 123 12 97Z";
const bottleSand = `<g transform="translate(34 74) scale(.23) translate(-74 -262)">${ribbon(58, 262, 176, 15, -20, 10, mid, 0.6) + ribbon(94, 262, 200, 15, 18, -10, deep, 1.6) + ribbon(76, 262, 232, 15, 4, 12, lime)}</g><g transform="translate(262 78) scale(.26) translate(-62 -206)">${grow(tree(62, 206, -1.5, 62, 9, 3, "#e0687c"), "", "#f7b3b4")}</g>` +
  P(BED, "#f0dcb4") + `<clipPath id="bd"><path d="${BED}"/></clipPath><g clip-path="url(#bd)">` + P("M0 84C50 70 96 88 150 86S260 76 390 88V150H0Z", "#e8cd9c") + L("M12 65C50 49 96 63 141 68S224 79 270 67 349 53 378 64", 6, "#fbeecf") + L("M30 78q18 -6 38 0M284 80q20 -6 42 0", 2.6, "#cfae76", 'opacity=".8"') + "</g>" +
  P("M168 92C186 80 240 80 262 90 240 98 190 100 168 92Z", "#c39b62", 'opacity=".7"') + castle + whelkAt(110, 75) + scallop(158, 101, 0.23, 10, SHELL[1]) + star(62, 86, 21, -14, "#e4604f", "#fbc3a8") +
  `<g clip-path="url(#bd)">` + P(LOW, "#ddbd86") + P("M0 116C70 104 130 122 196 119S320 108 390 116V150H0Z", "#cba66c") + L("M12 93C52 79 92 97 138 95S214 105 262 93 338 85 378 93", 4, "#f3dcae") + L("M84 108q22 -6 46 1M190 111q26 5 52 -2M30 104q12 -4 24 0M150 126q26 -6 50 0", 2.6, "#b48d53", 'opacity=".75"') + Array.from({ length: 24 }, () => `<circle cx="${rnd(20, 370).toFixed(0)}" cy="${rnd(100, 132).toFixed(0)}" r="${rnd(0.8, 1.900).toFixed(1)}" fill="#a98148"/>`).join("") + "</g>" +
  pebble(36, 98, 8, 5, "#7fbfcb", "#d3eef1") + pebble(136, 106, 7, 4.500, "#b79ad6", "#e6d9f4") + pebble(178, 108, 9, 5.500, "#7fbfcb", "#d3eef1") + pearl(192, 110, 4) + pearl(88, 105, 3.200) + scallop(236, 113, 0.14, -14, SHELL[0]);

// ------------------------------------------------------------ the giant clams (the celebration, the reply): a top and a foot 390 wide, and a middle that stretches between
const ray = (a, k, cx, cy, rx, ry) => [cx + Math.cos((a * Math.PI) / 180) * rx * k, cy + Math.sin((a * Math.PI) / 180) * ry * k].map((n) => n.toFixed(1)).join(" ");
const frill = (from, to, n, k, bulge, g) => { const d = (to - from) / n; return Array.from({ length: n }, (_, i) => `Q${ray(from + d * (i + 0.5), k * bulge, ...g)} ${ray(from + d * (i + 1), k, ...g)}`).join(""); };
s = 23;
const sprig = (x, y, k, c, hi) => `<g transform="translate(${x} ${y}) scale(${k}) translate(-62 -206)">${grow(tree(62, 206, -1.57, 62, 9, 3, c), "", hi)}</g>`;
const tuft = (x, y, k, a = mid, z = lime) => `<g transform="translate(${x} ${y}) scale(${k}) translate(-74 -262)">${ribbon(56, 262, 158, 14, -18, 10, a, 0.6) + ribbon(96, 262, 176, 14, 18, -10, a, 1.6) + ribbon(76, 262, 200, 14, 2, 11, z) + ribbon(42, 262, 96, 12, -20, 7, z, 2) + ribbon(110, 262, 112, 12, 20, -7, z, 0.4)}</g>`;
const ROCK = "#2f5874";
// ------------------------------------------------------------ the oyster (gifts), 320 x 260: the lid's mother-of-pearl inside, a soft frill, the pearl
const OL = [160, 146, 130, 122], lid = (k, n = 9, bulge = 1.13) => `M${ray(168, k, ...OL)}${frill(168, 372, n, k, bulge, OL)}Q160 ${(190 + 10 * k).toFixed(0)} ${ray(168, k, ...OL)}Z`;
const OB = [160, 166, 142, 66], lip = "M18 162C34 202 104 210 160 210S286 202 302 162";
const bowl = `${lip}L${ray(4, 1, ...OB)}${frill(4, 176, 8, 1, 1.12, OB)}Z`;
const oyster = P("M4 236C50 216 270 216 316 236 312 252 250 256 160 256S8 252 4 236Z", "#c9a873", 'opacity=".8"') +
  P(lid(1), "#6f55a0") + P(lid(0.95), "#9c80c6") + P(lid(0.87), "#c9b3e6") + P(lid(0.8, 9, 1.1), "#f0cfdc") + P(lid(0.68, 9, 1.08), "#f9e3e2") +
  `<clipPath id="ol"><path d="${lid(0.8, 9, 1.1)}"/></clipPath><g clip-path="url(#ol)">` + P("M20 160C40 90 84 50 130 34 100 80 92 130 100 190H20Z", "#cfe6e8", 'opacity=".6"') + P("M300 170C296 110 262 66 214 40 236 90 236 140 226 190H300Z", "#d3bfe8", 'opacity=".65"') +
  Array.from({ length: 8 }, (_, i) => { const a = 168 + (204 / 9) * (i + 1); return L(`M${ray(a, 0.36, ...OL)}L${ray(a, 0.79, ...OL)}`, 3.4, "#dba9c4", 'opacity=".75"'); }).join("") + "</g>" +
  Array.from({ length: 8 }, (_, i) => { const a = 168 + (204 / 9) * (i + 1); return L(`M${ray(a, 0.88, ...OL)}L${ray(a, 0.99, ...OL)}`, 3.6, "#6f55a0", 'opacity=".7"'); }).join("") +
  P("M18 162C34 128 100 122 160 122S286 128 302 162C286 204 216 212 160 212S34 204 18 162Z", "#4f3a7c") +
  P("M32 164C52 138 104 134 160 134S268 138 288 164C268 200 214 206 160 206S52 200 32 164Z", "#f4a9b6") + P("M52 164C74 146 112 143 160 143S246 146 268 164C246 190 208 195 160 195S74 190 52 164Z", "#fbd0d2") +
  L("M40 166q8 16 22 9t22 12 24 3 26 8 26 0 26 -8 24 -3 22 -12 22 9", 5, "#e2839a") +
  P("M118 176C132 190 190 190 204 176 200 196 124 198 118 176Z", "#dd8ba0", 'opacity=".55"') +
  '<circle cx="160" cy="146" r="37" fill="#e6c6d3"/><circle cx="157" cy="142" r="33" fill="#f8e6df"/><circle cx="152" cy="136" r="24" fill="#fff7ee"/>' + P("M133 133C137 119 146 114 156 113 146 120 141 127 140 137Z", "#ffffff") + L("M188 158q-6 13 -19 17", 4, "#d2c0ea") +
  P(bowl, "#8d70bb") + `<clipPath id="ob"><path d="${bowl}"/></clipPath><g clip-path="url(#ob)">` + P("M0 206C70 246 250 246 320 206V260H0Z", "#6f55a0", 'opacity=".75"') +
  Array.from({ length: 7 }, (_, i) => { const x = 46 + i * 38; return L(`M${x} ${(212 - ((x - 160) / 142) ** 2 * 34).toFixed(0)}Q${(x + (160 - x) * 0.08).toFixed(0)} 222 ${(x + (160 - x) * 0.24).toFixed(0)} 246`, 4, "#c9b3e6", 'opacity=".9"'); }).join("") + "</g>" + L(lip, 8, "#c9b3e6") + L("M30 172C52 200 110 204 160 204", 2.6, "#f1e8fa") +
  P("M16 250C44 230 74 239 100 240S150 247 178 242 268 228 304 249C270 259 214 258 160 258S50 260 16 250Z", "#e6cfa6") + star(262, 236, 17, 14, "#ee7a62", "#fbd0b4") + pebble(40, 243, 11, 6, "#8cc5cf", "#dff3f5") + pebble(62, 248, 7, 4.500, "#e39bb3", "#fbdde6") + pearl(232, 245, 6) + pearl(218, 250, 4.500);

// the months: small open shells, 200 x 190. The round window is cut right through (the photo shows from behind), the lower shell laps over it
const ML = [100, 92, 88, 82], mlid = (k) => `M${ray(166, k, ...ML)}${frill(166, 374, 9, k, 1.15, ML)}Q100 156 ${ray(166, k, ...ML)}Z`, MB = [100, 128, 92, 46];
const mlip = "M8 118C20 138 62 146 100 146S180 138 192 118", mbowl = `${mlip}L${ray(2, 1, ...MB)}${frill(2, 178, 7, 1, 1.12, MB)}Z`;
const spokes = (n, a0, a1, g, k0, k1, w, c) => Array.from({ length: n - 1 }, (_, i) => { const a = a0 + ((a1 - a0) / n) * (i + 1); return L(`M${ray(a, k0, ...g)}L${ray(a, k1, ...g)}`, w, c); }).join("");
const openShell = ([base, dark, light, pale]) => P("M14 178C40 168 160 168 188 178 184 188 150 189 100 189S18 188 14 178Z", "#b99767", 'opacity=".7"') +
  `<mask id="hole"><rect x="-10" y="-10" width="220" height="210" fill="#fff"/><circle cx="100" cy="88" r="54" fill="#000"/></mask><g mask="url(#hole)">` + P("M10 120C30 92 170 92 190 120 178 138 138 146 100 146S22 138 10 120Z", dark) + P(mlid(1), dark) + P(mlid(0.955), base) + P(mlid(0.86), light) + spokes(9, 166, 374, ML, 0.7, 0.98, 3.4, dark) + '<circle cx="100" cy="88" r="61" fill="' + pale + '"/></g>' +
  P(mbowl, base) + `<clipPath id="mb"><path d="${mbowl}"/></clipPath><g clip-path="url(#mb)">` + P("M0 156C50 176 150 176 200 156V190H0Z", dark, 'opacity=".6"') + [30, 53, 77, 100, 123, 147, 170].map((x) => L(`M${x} ${(146 - ((x - 100) / 92) ** 2 * 24).toFixed(0)}L${(x + (100 - x) * 0.2).toFixed(0)} 182`, 3.2, pale, 'opacity=".85"')).join("") + "</g>" + L(mlip, 6, light) + L("M18 126C36 139 68 143 96 143.500", 2, pale) + pearl(164, 178, 4.500) + pearl(174, 182, 3);
// ------------------------------------------------------------ the driftwood sign (the celebration): posts, a tile of three planks, the sand it stands in; and two flat shells
s = 23;
const posts = (y0, y1) => [84, 280].map((x) => P(`M${x} ${y0}H${x + 26}V${y1}H${x}Z`, "#a47a50") + P(`M${x + 17} ${y0}H${x + 26}V${y1}H${x + 17}Z`, "#855f3c") + L(`M${x + 6} ${y0 + 6}V${y1}`, 2, "#c49b6c")).join("");
const plank = (y, l, r, c) => { const h = 74, d = `M${l + 5} ${y + 3}C130 ${y - 1} 250 ${y + 5} ${r - 3} ${y + 1}L${r + 2} ${y + 20} ${r - 7} ${y + 29} ${r + 1} ${y + 44} ${r - 4} ${y + h}C260 ${y + h - 4} 140 ${y + h + 3} ${l + 2} ${y + h - 1}L${l - 3} ${y + 50} ${l + 7} ${y + 40} ${l - 1} ${y + 25}Z`, id = `pk${y}`;
  return P(d, c) + `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">` + P(`M0 ${y + h - 9}C130 ${y + h - 13} 260 ${y + h - 6} 390 ${y + h - 10}V${y + h + 8}H0Z`, "#a87f52", 'opacity=".6"') + L(`M${l} ${y + 5}C130 ${y + 1} 250 ${y + 7} ${r} ${y + 3}`, 4, "#f3dcb4") + Array.from({ length: 9 }, () => { const x = rnd(8, 330), q = y + rnd(12, 58); return L(`M${x.toFixed(0)} ${q.toFixed(0)}q${rnd(14, 30).toFixed(0)} ${rnd(-3, 3).toFixed(0)} ${rnd(34, 74).toFixed(0)} ${rnd(-2, 2).toFixed(0)}`, 1.8, "#b98f60", 'opacity=".6"'); }).join("") + "</g>" + [[97, "#7d5a3a"], [293, "#7d5a3a"]].map(([x, k]) => `<circle cx="${x}" cy="${y + 14}" r="3.6" fill="${k}"/>`).join(""); };
const signTop = posts(16, 130) + [84, 280].map((x) => `<ellipse cx="${x + 13}" cy="16" rx="13" ry="5" fill="#d0a878"/>`).join("") + [40, 47, 54].map((y) => L(`M282 ${y}q12 6 25 0`, 6, "#e6cd9c") + L(`M284 ${y + 2.500}q11 5 22 0`, 1.6, "#b18a50")).join("") + scallop(98, 72, 0.33, -8, SHELL[1]);
const sign = P("M15 -10H373V240H15Z", "#8a6340") + plank(3, 9, 382, "#dcba8b") + plank(79, 16, 376, "#e4c89c") + plank(155, 7, 380, "#d8b484");
// the ledge it stands on: sand from edge to edge, shells sunk in it, the reef's rock below
const EDGE = "M-10 118C24 132 62 110 104 124S178 146 226 128 306 116 342 130 380 124 400 118", SHORE = "M-10 88C30 70 66 74 100 84S168 92 206 82 262 74 300 84 362 90 400 74";
const heapUp = (x) => P(`M${x - 34} 96C${x - 22} 80 ${x - 8} 77 ${x + 4} 78S${x + 28} 84 ${x + 38} 96Z`, "#f0dcb4") + L(`M${x - 20} 86Q${x} 76 ${x + 22} 85`, 3, "#fbeecf");
const signFoot = posts(-10, 100) + sprig(34, 88, 0.66, "#e0687c", "#f7b3b4") + sprig(62, 86, 0.36, "#eda84d", "#fbdc9c") + tuft(348, 92, 0.62) + tuft(196, 92, 0.24, deep, mid) +
  P(`${EDGE}V176C376 196 352 178 330 186 300 204 268 182 240 194 206 210 176 186 146 196 112 206 86 184 58 192 34 200 14 182 -10 188Z`, ROCK) + P("M-10 118C24 132 62 110 104 124S178 146 226 128 306 116 342 130 380 124 400 118V142C376 150 350 146 330 156S262 148 226 158 150 170 116 154 40 148 -10 156Z", "#5583a0", 'opacity=".75"') + L("M40 166q16 -7 34 -4M176 178q22 -8 40 -6M288 166q18 -6 32 -4", 3, "#7ba9bf", 'opacity=".7"') +
  [[22, 170], [92, 176], [104, 168], [150, 182], [258, 178], [268, 170], [352, 172], [372, 160]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 2.400 : 3.400}" fill="${i % 2 ? "#e59aa8" : "#8fc1cf"}"/>`).join("") +
  P(`${SHORE}V118C380 124 368 132 342 130 306 116 274 114 226 128S146 138 104 124 24 132 -10 118Z`, "#ecd5ab") + L(SHORE, 6, "#fbeecf", 'transform="translate(0 3)"') + heapUp(97) + heapUp(293) + whelkAt(222, 92, 0.86) + scallop(160, 106, 0.3, -9, SHELL[0]) + star(258, 104, 17, 14, "#ee7a62", "#fbd0b4") +
  P("M-10 108C40 96 78 112 122 108S196 104 236 112 320 100 400 104V118C380 124 368 132 342 130 306 116 274 114 226 128S146 138 104 124 24 132 -10 118Z", "#d9ba84") + L("M-10 108C40 96 78 112 122 108S196 104 236 112 320 100 400 104", 3, "#f3dcae") + L("M20 98q16 -5 34 0M316 98q18 -5 38 0", 2.6, "#c9a56c", 'opacity=".8"') +
  pebble(72, 110, 10, 5.500, "#8cc5cf", "#dff3f5") + pebble(196, 113, 8, 5, "#e39bb3", "#fbdde6") + pebble(330, 111, 9, 5.500, "#b79ad6", "#e6d9f4") + pearl(210, 116, 4) + pearl(58, 113, 3);
const flat = (c) => scallop(100, 176, 0.92, 0, c);

// ------------------------------------------------------------ what to wear, 160 x 170 each: a sailor top, a sundress with scales, swimming shorts; and a shell in greys, tinted on the page
const cut = (id, d, c, body) => P(d, c) + `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`;
const TEE = "M50 34C64 28 96 28 110 34L146 66 126 92 114 82C116 106 117 128 118 148 94 156 66 156 42 148 43 128 44 106 46 82L34 92 14 66Z";
const top1 = cut("w1", TEE, "#fff4df", [58, 78, 98, 118, 138].map((y) => L(`M8 ${y}Q80 ${y + 9} 152 ${y}`, 8, "#3f86a8")).join("") + P("M112 30L150 66 124 96 112 80C114 110 110 136 100 158H124L150 100V30Z", "#1b4a60", 'opacity=".13"') + L("M46 80C48 70 48 62 46 54M114 80C112 70 112 62 114 54", 2.6, "#1b4a60", 'opacity=".4"')) +
  L("M16 68L34 90M144 68L126 90", 5, "#24566f") + P("M52 31C62 42 70 58 79 76 90 58 98 42 108 31 114 33 119 37 122 42 112 62 98 80 80 92 62 80 48 62 38 42 41 37 46 33 52 31Z", "#24566f") + L("M46 44C54 62 66 74 80 84 94 74 106 62 114 44", 2.4, "#fff4df") + P("M60 32C68 40 74 52 80 66 86 52 92 40 100 32 88 28 72 28 60 32Z", "#e9d3b0") + P("M78 88C66 90 56 98 54 112 64 112 74 106 79 96 84 106 94 112 106 112 104 98 94 90 82 88Z", "#e4604f") + P("M73 94C68 108 68 118 72 128L80 116 88 128C92 118 92 108 87 94Z", "#c94a3f") + '<circle cx="80" cy="91" r="7.500" fill="#f07d69"/>';
const GOWN = "M56 40C64 50 96 50 104 40L112 78C126 104 140 128 148 148 128 160 32 160 12 148 20 128 34 104 48 78Z";
const top2 = L("M58 44C54 30 58 20 62 12M102 44C106 30 102 20 98 12", 6, "#d86a5b") + cut("w2", GOWN, "#f28b78", [0, 1, 2, 3].map((r) => Array.from({ length: 12 }, (_, i) => { const x = -4 + i * 15 + (r % 2) * 7.500, y = 92 + r * 14; return `<circle cx="${x}" cy="${y}" r="9.500" fill="${["#f6a18b", "#f28b78", "#f7b49b"][(i + r) % 3]}" stroke="#d86a5b" stroke-width="1.800"/>`; }).join("")).reverse().join("") + P("M40 30H120V84C96 92 64 92 40 84Z", "#f28b78") + P("M96 40C100 80 116 120 122 160H160V40Z", "#a83f3a", 'opacity=".16"') + L("M66 54Q64 66 66 76M94 54Q96 66 94 76", 2, "#d86a5b") + L("M44 82C64 90 96 90 116 82", 8, "#fff0dc")) + L("M12 147C32 159 128 159 148 147", 6, "#fff0dc") + L("M57 41C65 51 95 51 103 41", 4.500, "#fff0dc") + scallop(80, 97, 0.15, 0, SHELL[1]);
const SHORT = "M28 26C60 32 100 32 132 26L146 128C126 138 106 140 88 138L80 82 72 138C54 140 34 138 14 128Z";
const top3 = cut("w3", SHORT, "#4fa7ab", P("M112 20L150 20V150H104C116 110 118 60 112 20Z", "#1f5761", 'opacity=".22"') + P("M14 20H50C40 60 36 100 36 146H0Z", "#74c0bd", 'opacity=".6"') + L("M80 40V84", 3, "#2f7f88") + L("M10 122C34 134 54 134 74 131M86 131C106 134 126 134 150 122", 8, "#fbd48c") + star(48, 62, 12, 10, "#fbe3b4", "#eda84d") + star(112, 74, 11, -16, "#fbe3b4", "#eda84d") + star(40, 102, 9, -8, "#fbe3b4", "#eda84d") + star(102, 110, 9, 20, "#fbe3b4", "#eda84d") + star(68, 96, 6, 0, "#fbe3b4", "#eda84d") + star(124, 48, 6, 8, "#fbe3b4", "#eda84d")) + P("M27 24C60 31 100 31 133 24L135 40C102 47 58 47 25 40Z", "#2f7f88") + L("M31 30C62 36 98 36 129 30", 1.800, "#74c0bd") + L("M78 40C66 46 64 54 70 58M82 40C94 46 98 56 92 62", 3.400, "#fff4df") + '<circle cx="80" cy="40" r="4" fill="#fff4df"/>';

// ------------------------------------------------------------ the program: one for every stop
const dollar = `<ellipse cx="55" cy="100" rx="34" ry="5" fill="#1b4a60" opacity=".18"/><g transform="rotate(-10 55 58)"><circle cx="55" cy="60" r="43" fill="#d9b98a"/><circle cx="55" cy="56" r="43" fill="#f7e6c6"/>` + [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a} 55 56)">` + P("M55 50C46 40 46 26 55 18 64 26 64 40 55 50Z", "#e9c996") + L("M55 46V24", 2, "#c79c62") + `<ellipse cx="55" cy="92" rx="2.600" ry="5" fill="#c79c62"/></g>`).join("") + "</g>";
const stops = [whelkAt(54, 66, 1.35), star(55, 60, 46, 10, "#ef7f62", "#fcd0b5"), `<g transform="scale(.55)">${openShell(["#8f79c4", "#6b56a3", "#b3a0dc", "#efe8fa"])}<circle cx="100" cy="94" r="40" fill="#e3c9d2"/><circle cx="97" cy="90" r="35" fill="#fbf0e8"/><circle cx="84" cy="76" r="10" fill="#fff"/>${L("M20 126C40 139 70 144 100 144S160 139 180 126", 7, "#b3a0dc")}</g>`, dollar, scallop(55, 102, 0.5, -8, SHELL[1])];
// ------------------------------------------------------------ gifts: what the sand gave back
const parcel = (x, y, k, turn, [c, d, hi], r, rd) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">` + P("M-30 -34H30L28 14H-28Z", c) + P("M12 -34H30L28 14H12Z", d, 'opacity=".6"') + L("M-26 -28V8", 3, hi) + P("M-6 -34H7L6 14H-6Z", r) + P("M-34 -46H34V-33H-34Z", c) + P("M-34 -37H34V-32H-34Z", d) + P("M-7 -46H7V-33H-7Z", r) + P("M0 -47C-10 -68 -32 -66 -28 -53 -25 -46 -10 -45 0 -47ZM0 -47C10 -68 32 -66 28 -53 25 -46 10 -45 0 -47Z", r) + P("M-5 -48C-12 -58 -22 -59 -21 -54 -19 -49 -11 -48 -5 -48ZM5 -48C12 -58 22 -59 21 -54 19 -49 11 -48 5 -48Z", rd) + `<ellipse cx="0" cy="-48" rx="6" ry="5" fill="${rd}"/></g>`;
const gem = (x, y, k, [a, b2, c]) => `<g transform="translate(${x} ${y}) scale(${k})">` + P("M-14 -4L-7 -13H7L14 -4 0 13Z", a) + P("M-5 -4L0 13 5 -4 0 -13Z", b2) + P("M5 -4L0 13 14 -4 7 -13Z", c) + L("M-14 -4H14", 1.800, "#fff", 'opacity=".7"') + "</g>";
const crown = `<g transform="translate(206 70) rotate(-13)">` + P("M-26 14L-32 -20 -15 -5 0 -28 15 -5 32 -20 26 14Z", "#e9b445") + P("M6 -20L15 -5 32 -20 26 14H8Z", "#c98f2d", 'opacity=".6"') + P("M-27 6H27L26 16H-26Z", "#f6d57f") + [[-32, -21], [0, -30], [32, -21]].map(([x, y]) => pearl(x, y, 4.500)).join("") + `<circle cy="10" r="3.800" fill="#e4604f"/><circle cx="-14" cy="10" r="2.800" fill="#3f9bb0"/><circle cx="14" cy="10" r="2.800" fill="#3f9bb0"/></g>`;
const DRIFT = "M-10 92C30 80 66 92 108 86S176 74 220 82 300 92 336 82 380 84 400 88";
s = 41;
const spill = (x, y, n, w) => Array.from({ length: n }, () => coin(x + rnd(-w, w), y + rnd(-9, 8), rnd(8, 11), rnd(0.42, 0.8), rnd(-26, 26), Math.floor(rnd(0, 3)))).join("");
const loot = sprig(22, 90, 0.42, "#eda84d", "#fbdc9c") + tuft(372, 92, 0.42) + parcel(88, 84, 0.98, -9, ["#5fb0b8", "#2f7f88", "#a5d9d6"], "#fbe3b4", "#e6bd74") + parcel(312, 84, 0.86, 10, ["#ef8f7c", "#cf6456", "#f9c1ae"], "#fff4df", "#e9cfa4") + spill(152, 82, 13, 26) + crown + spill(252, 84, 9, 22) + gem(136, 70, 0.9, ["#e58aa4", "#f7c3d0", "#c25f80"]) + gem(268, 72, 0.8, ["#7fc9d6", "#c9eef2", "#4798ad"]) +
  P(`${DRIFT}V130H-10Z`, SAND) + L(DRIFT, 5, "#f8ebd2", 'transform="translate(0 3)"') + coin(174, 100, 11, 0.5, -8, 1) + coin(48, 102, 10, 0.46, 9, 0) + coin(284, 103, 10, 0.5, 12, 2) + star(352, 102, 13, 14, "#ee7a62", "#fbd0b4") + pearl(196, 104, 4.500) + pearl(208, 107, 3.500) + pearl(120, 103, 4) + pebble(238, 106, 8, 4.500, "#8cc5cf", "#dff3f5") + pebble(18, 108, 7, 4, "#b79ad6", "#e6d9f4");

// ------------------------------------------------------------ the sea bed behind the page, 736 x 1472: scene.webp, with sway.png (what moves in it, for
// SwayScene.tsx) and behind.webp (where the red crab shows: not behind the left rock). Our own drawing: a sunken ship, a stepped rock with a cave, kelp.
s = 91;
const [RB, RL, RD, RH] = ["#2c4f6e", "#456d8c", "#203c58", "#7199b3"];
const barn = (x, y, r) => P(`M${x - r} ${y}L${x - r * 0.5} ${y - r}H${x + r * 0.5}L${x + r} ${y}Q${x} ${y + r * 0.5} ${x - r} ${y}Z`, "#e9dcc8") + `<ellipse cx="${x}" cy="${y - r}" rx="${r * 0.5}" ry="${r * 0.24}" fill="#5b4a5a"/>` + L(`M${x - r * 0.3} ${y - r * 0.6}L${x - r * 0.45} ${y}M${x + r * 0.25} ${y - r * 0.6}L${x + r * 0.4} ${y}`, 1.8, "#bfa995");
const dots = (n, x0, x1, y0, y1) => Array.from({ length: n }, () => `<circle cx="${rnd(x0, x1).toFixed(0)}" cy="${rnd(y0, y1).toFixed(0)}" r="${rnd(2, 4.6).toFixed(1)}" fill="${rnd() > 0.5 ? "#d98fa6" : "#8fb9cc"}"/>`).join("");
const inside = (id, d, body, fill = RB) => `<clipPath id="${id}"><path d="${d}"/></clipPath>` + P(d, fill) + `<g clip-path="url(#${id})">${body}</g>`;
const strokes = (list, c = RH) => list.map((d) => L(d, 4, c, 'opacity=".55"')).join("");
// what sways: how far its tip goes, half its width, its line from the root up
const PLANTS = [];
const bush = (far, x, y, k, c, hi) => { PLANTS.push([far, 58 * k, [x, y], [x, y - 190 * k]]); return sprig(x, y, k, c, hi); };
/** a long soft leaf with a rib */
const blade = (far, x, y, h, w, lean, [c, dark, pale]) => { if (far) PLANTS.push([far, w, [x, y], [x + lean * 0.35, y - h / 2], [x + lean, y - h]]); const n = (v) => v.toFixed(1);
  return P(`M${n(x - w * 0.3)} ${y}C${n(x - w + lean * 0.05)} ${n(y - h * 0.38)} ${n(x + lean * 0.45 - w * 0.55)} ${n(y - h * 0.76)} ${n(x + lean)} ${n(y - h)}C${n(x + lean * 0.62 + w * 0.6)} ${n(y - h * 0.7)} ${n(x + w + lean * 0.12)} ${n(y - h * 0.34)} ${n(x + w * 0.3)} ${y}Z`, c) + P(`M${x} ${y}C${n(x + lean * 0.1)} ${n(y - h * 0.4)} ${n(x + lean * 0.5)} ${n(y - h * 0.75)} ${n(x + lean)} ${n(y - h)}C${n(x + lean * 0.62 + w * 0.6)} ${n(y - h * 0.7)} ${n(x + w + lean * 0.12)} ${n(y - h * 0.34)} ${n(x + w * 0.3)} ${y}Z`, dark, 'opacity=".45"') + L(`M${x} ${y - 4}C${n(x + lean * 0.1)} ${n(y - h * 0.4)} ${n(x + lean * 0.5)} ${n(y - h * 0.72)} ${n(x + lean * 0.93)} ${n(y - h * 0.92)}`, Math.max(1.6, w * 0.1), pale, 'opacity=".7"'); };
const leaves = (far, x, y, k, set, tones) => set.map(([dx, h, w, lean], i) => blade(far, x + dx * k, y, h * k, w * k, lean * k, tones[i % tones.length])).join("");
/** a long strand that wanders up, thin at both ends, one side in shade */
const strand = (far, x, y, h, w, lean, amp, ph, [c, dark, pale]) => { PLANTS.push([far, w + amp * 0.6, [x, y], [x + lean * 0.35, y - h / 2], [x + lean, y - h]]); const N = 30, at = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [x + lean * t ** 1.4 + Math.sin(t * 6 + ph) * amp * (0.2 + t * 0.8) - Math.sin(ph) * amp * 0.2, y - h * t, w * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)) ** 0.8]; });
  const run = (k) => at.map(([a, b, q]) => `${(a + k * q).toFixed(1)} ${b.toFixed(1)}`); return P(`M${run(-1).join("L")}L${run(1).reverse().join("L")}Z`, c) + P(`M${run(0.1).join("L")}L${run(1).reverse().join("L")}Z`, dark, 'opacity=".42"') + L(`M${run(-0.05).slice(1, -3).join("L")}`, Math.max(1.4, w * 0.13), pale, 'opacity=".6"'); };
/** a curving stem with slim leaves, growing smaller to the tip */
const sprout = (far, x, y, h, lean, k, n, [c, dark, pale]) => { PLANTS.push([far, 34 * k, [x, y], [x + lean * 0.3, y - h / 2], [x + lean, y - h - 30 * k]]); const at = (t) => [x + lean * t * t + Math.sin(t * 4) * 7 * k, y - h * t];
  return L("M" + Array.from({ length: 13 }, (_, i) => at(i / 12).map((q) => q.toFixed(1)).join(" ")).join("L"), 4 * k, dark) + Array.from({ length: n }, (_, i) => { const t = 0.16 + (i / (n - 1)) * 0.84, [a, b] = at(t), last = i === n - 1, z = k * (1.12 - t * 0.35), turn = (Math.atan2(2 * lean * t, h) * 180) / Math.PI + (last ? 0 : i % 2 ? 40 : -40); return `<g transform="translate(${a.toFixed(1)} ${b.toFixed(1)}) rotate(${turn.toFixed(0)}) scale(${z.toFixed(2)})">` + P("M0 3C-13 -8 -14 -36 -2 -56 11 -40 13 -12 0 3Z", c) + P("M0 3C13 -12 11 -40 -2 -56Z", dark, 'opacity=".45"') + L("M0 -2Q0 -24 -2 -44", 1.8, pale, 'opacity=".7"') + "</g>"; }).join(""); };
/** a coral of soft rounded fingers */
const fingers = (far, x, y, k, [c, dark, hi]) => { PLANTS.push([far, 40 * k, [x, y], [x, y - 120 * k]]); const F = [[-40, 78, -10], [-23, 112, -6], [-4, 128, 0], [17, 104, 6], [36, 84, 12], [-52, 46, -16], [50, 50, 16]]; return F.map(([dx, h, l]) => { const d = `M${(x + dx * 0.34 * k).toFixed(1)} ${y}C${(x + dx * 0.7 * k).toFixed(1)} ${(y - h * 0.3 * k).toFixed(1)} ${(x + (dx + l) * k).toFixed(1)} ${(y - h * 0.5 * k).toFixed(1)} ${(x + (dx + l * 0.4) * k).toFixed(1)} ${(y - h * k).toFixed(1)}`; return L(d, 13 * k, dark) + L(d, 10.5 * k, c, `transform="translate(${(-1.4 * k).toFixed(1)} 0)"`) + L(d, 2.6 * k, hi, `opacity=".7" transform="translate(${(-3.6 * k).toFixed(1)} 0)"`); }).join(""); };
/** a round coral with its wandering grooves */
const dome = (x, y, w, h, [c, dark, pale]) => P(`M${x - w} ${y}C${x - w * 1.08} ${y - h * 0.8} ${x - w * 0.5} ${y - h} ${x} ${y - h}S${x + w * 1.08} ${y - h * 0.8} ${x + w} ${y}Q${x} ${y + h * 0.16} ${x - w} ${y}Z`, c) + P(`M${x + w} ${y}C${x + w * 1.08} ${y - h * 0.8} ${x + w * 0.5} ${y - h} ${x + w * 0.2} ${y - h}C${x + w * 0.7} ${y - h * 0.6} ${x + w * 0.5} ${y - h * 0.2} ${x + w * 0.1} ${y + 2}Z`, dark, 'opacity=".4"') + [-0.62, -0.3, 0.02, 0.34, 0.64].map((q) => L(`M${(x + w * q).toFixed(1)} ${(y - h * (0.8 - q * q * 0.6)).toFixed(1)}q${(w * 0.13).toFixed(1)} ${(h * 0.16).toFixed(1)} 0 ${(h * 0.3).toFixed(1)}t${(w * 0.03).toFixed(1)} ${(h * 0.26).toFixed(1)}`, Math.max(2, w * 0.055), pale, 'opacity=".7"')).join("");
/** an anemone: soft fingers from one foot */
// the light comes down from the right, spreading
const beam = (a, b, w, o) => `<path d="M${a} -20h${w * 0.3}L${b + w} 1010H${b}Z" fill="#f4fff6" opacity="${o}"/>`;
const ripple = (x, y, w, o = 0.75) => L(`M${x} ${y}q${w * 0.25} ${-w * 0.09} ${w * 0.5} 0t${w * 0.5} ${-w * 0.03}`, 5, "#f2fcfa", `opacity="${o}"`);
const water = `<linearGradient id="deep" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#c6eaf0"/><stop offset=".2" stop-color="#9ed8e3"/><stop offset=".42" stop-color="#74c0d4"/><stop offset=".66" stop-color="#5fb0c6"/></linearGradient><rect x="-20" y="-20" width="776" height="1512" fill="url(#deep)"/>` +
  `<radialGradient id="sun"><stop stop-color="#fbfff2" stop-opacity=".9"/><stop offset=".45" stop-color="#effbf1" stop-opacity=".45"/><stop offset="1" stop-color="#d6f2f3" stop-opacity="0"/></radialGradient><ellipse cx="560" cy="-20" rx="470" ry="330" fill="url(#sun)"/>` + `<g ${soft(7)}>` + beam(470, 20, 90, 0.26) + beam(520, 170, 60, 0.2) + beam(556, 270, 120, 0.24) + beam(610, 450, 70, 0.18) + beam(640, 590, 120, 0.2) + "</g>" +
  [[40, 40, 120], [190, 26, 90], [330, 52, 130], [590, 34, 110], [90, 92, 80], [250, 104, 110], [640, 96, 90], [430, 120, 70], [20, 150, 60], [560, 158, 80]].map((q) => ripple(...q)).join("");
const pool = (x, y, rx, ry, c, o, t = -8) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${t} ${x} ${y})" fill="${c}" opacity="${o}" ${soft(16)}/>`;
const swell = pool(90, 74, 190, 24, "#86cbdb", 0.5) + pool(330, 40, 150, 16, "#86cbdb", 0.4, 6) + pool(230, 170, 150, 18, "#8accdb", 0.35, 5) + pool(660, 190, 150, 20, "#8accdb", 0.35, -12) + pool(120, 380, 240, 60, "#6fbdd0", 0.3) + pool(420, 330, 200, 50, "#b5e4ea", 0.35, -30) + pool(640, 420, 180, 70, "#6fbdd0", 0.25);
// a long way off: humps of reef and kelp
const distance = P("M-20 1010V800C20 770 60 786 84 820S150 836 190 860 250 872 290 900 360 906 400 926V1010Z", "#69b1c3") + P("M320 1010C350 900 420 890 470 880S560 800 640 806 720 780 756 790V1010Z", "#6db5c6", 'opacity=".8"') +
  "";
const SEAGREEN = [["#4e9fa2", "#2f7f88", "#9ad3cf"], ["#62afae", "#3f8f97", "#b0dedb"]];
const weeds = strand(14, 236, 972, 560, 12, 74, 26, 0.4, SEAGREEN[0]) + strand(13, 214, 966, 420, 11, 30, 22, 2.1, SEAGREEN[1]) + strand(13, 300, 972, 300, 10, -30, 18, 1.2, SEAGREEN[1]) + strand(14, 530, 968, 470, 12, -30, 22, 2.6, SEAGREEN[0]) + strand(13, 556, 964, 640, 12, 20, 24, 0.9, SEAGREEN[1]);
// the ship that went down here, its bow up on the sand and its mast still standing
const HULL = "M-6 26C70 62 190 74 420 54V330H120C70 268 20 150 -6 26Z";
const porthole = (x, y) => `<circle cx="${x}" cy="${y}" r="21" fill="#9cc9c9"/><circle cx="${x}" cy="${y}" r="14" fill="#27566d"/>` + L(`M${x - 7} ${y - 5}q4 -6 10 -5`, 3, "#7fb7c2");
const wreck = `<g transform="translate(262 758) rotate(-8) scale(.8)">` +
  L("M196 64C194 -60 190 -190 184 -356", 17, "#4b7f8d") + L("M192 60C190 -60 186 -190 181 -350", 5, "#8dbcc0") + L("M96 -232C150 -246 220 -250 292 -246", 11, "#4b7f8d") +
  L("M184 -330L-70 0M186 -330L330 50M150 -238L60 44", 2.6, "#4f8795", 'opacity=".8"') +
  // what's left of the sail
  P("M108 -230C160 -242 226 -246 284 -242 288 -190 282 -150 270 -112L250 -138 236 -90 214 -128 190 -78 172 -124 146 -98 132 -140 112 -122C116 -160 116 -196 108 -230Z", "#b9dcd8") + P("M214 -244C240 -245 262 -244 284 -242 288 -190 282 -150 270 -112L250 -138 236 -90 222 -114C230 -160 226 -206 214 -244Z", "#93c4c8", 'opacity=".8"') + L("M140 -234C146 -196 146 -160 142 -126M184 -240C188 -196 188 -150 184 -104", 2.5, "#8fbfc4") +
  P("M160 -318H210L204 -286H166Z", "#4f8391") + L("M156 -318H214", 7, "#86b6bb") +
  L("M8 40L-86 -14", 14, "#477c8b") + L("M4 34L-82 -16", 4, "#8dbcc0") +
  inside("hl", HULL, [0, 1, 2, 3, 4].map((i) => L(`M${4 + i * 17} ${78 + i * 46}C90 ${104 + i * 42} 220 ${114 + i * 42} 430 ${96 + i * 43}`, 3.4, "#2f6479")).join("") + P("M-20 20C70 64 190 76 430 54V84C190 104 70 92 -20 50Z", "#629aa5") + P("M300 40H430V340H240C300 260 316 150 300 40Z", "#2f667c", 'opacity=".5"') +
    // the hole she sank by
    '<g transform="translate(-78 14)">' + P("M196 176L222 152 246 166 268 144 292 172 316 168 306 206 322 232 290 246 268 272 244 250 214 256 218 222Z", "#1f4a61") + L("M222 152L236 190M292 172L276 204M244 250L252 220", 6, "#4d8697") + "</g>" +
    L("M40 92C90 112 150 120 190 122M96 200C130 208 160 212 186 212", 4, "#7db0b8", 'opacity=".7"'), "#417c90") +
  L("M-8 26C70 62 190 74 424 54", 12, "#86b6bb") + [40, 92, 144, 236, 288, 340].map((x) => L(`M${x} ${(26 + 34 * Math.sin((Math.min(x, 230) / 230) * 1.57)).toFixed(0)}v-30`, 6, "#4f8391")).join("") + L("M24 6C90 34 190 38 360 28", 6, "#74a9b1") +
  porthole(84, 134) + porthole(150, 148) + "</g>";
// the ground, its near dune, and the light lying in it
const GROUND = "M-20 1004C80 986 170 994 262 974S430 944 520 958 680 948 756 930";
const DUNE2 = "M-20 1172C90 1130 170 1150 270 1128S420 1070 540 1082 700 1050 756 1058";
const ridge = (x, y, w) => L(`M${x} ${y}q${w * 0.25} -9 ${w * 0.5} -1t${w * 0.5} -5`, 3.4, "#d3b889", 'opacity=".75"');
const ground = P(`${GROUND}V1492H-20Z`, "#ead6b2") + P("M-20 1040C100 1016 230 1030 330 1004S600 984 756 966V1010C600 1030 450 1040 340 1056S120 1078 -20 1100Z", "#f3e3c4", soft(3)) + L(GROUND, 6, "#f8ecd2", 'transform="translate(0 4)"') +
  P(`${DUNE2}V1492H-20Z`, "#efdfbf") + L(DUNE2, 7, "#faf0da", 'transform="translate(0 5)"') + P("M-20 1300C120 1240 240 1270 330 1216S560 1150 756 1130V1180C600 1190 480 1220 400 1262S150 1330 -20 1372Z", "#f7ead0", soft(7)) + P("M-20 1392C80 1370 190 1392 280 1356V1492H-20Z", "#e2cb9d", soft(16)) +
  [[290, 1036, 70], [420, 1016, 84], [530, 1032, 60], [270, 1186, 90], [380, 1160, 70], [180, 1216, 60], [300, 1232, 60], [120, 1330, 96], [220, 1360, 70], [60, 1418, 90], [200, 1430, 80], [470, 1120, 60]].map((q) => ridge(...q)).join("") + specks(60, 736, 1010, 1460);
// a jar from her hold, half under the sand
const jar = `<g transform="translate(420 1122) rotate(-62) scale(.76)">` + L("M-20 -70C-52 -72 -52 -34 -32 -26M20 -70C52 -72 52 -34 32 -26", 9, "#b5684a") + P("M-17 -84H17L15 -56C44 -40 50 6 34 44L20 78H-20L-34 44C-50 6 -44 -40 -15 -56Z", "#cf8059") + P("M6 -84H17L15 -56C44 -40 50 6 34 44L20 78H4C26 30 26 -20 4 -54Z", "#a95c42", 'opacity=".7"') + L("M-20 -86H20", 11, "#dd9a70") + L("M-40 -14Q0 -2 41 -14M-41 4Q0 16 41 4", 4.500, "#f2c9a0") + L("M-34 -5l9 6 9 -5 9 7 9 -6 9 6 9 -7 9 5 9 -6", 3, "#7f4334") + "</g>" + P("M364 1150C382 1122 420 1116 454 1124S494 1136 510 1154C480 1172 396 1172 364 1150Z", "#efdfbf") + L("M370 1144C386 1122 424 1118 454 1125S488 1136 498 1146", 4, "#faf0da");
// the left rock: shelves going down to the sand, a cave in the lowest (the eel's: art.tsx)
const TALL = "M-20 352C10 322 72 318 104 346 134 374 138 424 126 470 122 498 134 520 156 548 184 584 188 640 172 694 166 724 178 750 200 784 232 834 240 900 230 958 240 990 262 1010 262 1050 262 1080 240 1096 220 1100L-20 1126Z", BABY = "M168 1092C142 1052 156 996 200 980 246 966 292 992 304 1036 308 1062 300 1082 286 1092Z";
const LEDGES = TALL + BABY;
const glow = (x, y, rx, ry, turn, c, o) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${x} ${y})" fill="${c}" opacity="${o}" ${soft(rx > 40 ? 16 : 7)}/>`;
const CAVE = "M562 1050C556 942 568 850 616 842 666 838 680 934 672 1050Z";
/** the rocks' paint: matte washes, with light lying flat on every ledge and dry strokes running down below it */
const ROCKS = ["#4a7b97", "#2a5a79", "#183f5c"], [LIGHT, PALE, DARK] = ["#84b0c4", "#b4d5de", "#102f4a"];
const wash = (id, c, f, seed, slope, cut) => `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="4" seed="${seed}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${slope} 0 0 0 ${cut}" result="n"/><feFlood flood-color="${c}"/><feComposite operator="in" in2="n"/></filter>`;
const WASHES = wash("w1", "#7da9ba", ".016 .009", 4, 3.2, -1.7) + wash("w2", DARK, ".013 .008", 11, 3.4, -1.75) + wash("w3", "#8fb4c1", ".12 .02", 7, 4.2, -2.55) +
  '<filter id="edge" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035 .06" numOctaves="3" seed="9"/><feDisplacementMap in="SourceGraphic" scale="15" xChannelSelector="R" yChannelSelector="G"/></filter>';


let stones = 0;
/** one boulder. top/foot: its heights. line: the front edge of the light on its top. body: anything else painted on it */
const stone = (d, top, foot, line, low, body = "") => { const id = `st${++stones}`; return `<path d="${d}" fill="#0f2b42" opacity=".5" transform="translate(-5 -7)" ${soft(7)}/><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${top}" y2="${foot}"><stop stop-color="${ROCKS[0]}"/><stop offset=".45" stop-color="${ROCKS[1]}"/><stop offset="1" stop-color="${ROCKS[2]}"/></linearGradient><linearGradient id="t${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${top}" y2="${low}"><stop stop-color="${LIGHT}"/><stop offset="1" stop-color="#4c7f9b"/></linearGradient><clipPath id="c${id}"><path d="${d}"/></clipPath><path d="${d}" fill="url(#${id})"/><g clip-path="url(#c${id})"><rect x="-20" y="${top - 20}" width="800" height="${foot - top + 60}" filter="url(#w2)" opacity=".5"/><rect x="-20" y="${top - 20}" width="800" height="${foot - top + 60}" filter="url(#w1)" opacity=".3"/>${body}` +
  (line ? `<path d="${line}" fill="${DARK}" opacity=".62" transform="translate(-3 17)" ${soft(7)}/><g filter="url(#edge)" opacity=".5"><path d="${line}" fill="#3f718e" transform="translate(5 20)"/></g><g filter="url(#edge)"><path d="${line}" fill="url(#t${id})"/></g>` : "") + `<path d="${d}" fill="none" stroke="${PALE}" stroke-width="7" opacity=".34" ${soft(3)}/></g>`; };
/** a small patch of light lower down on a rock */
let patches = 0;
const patch = (d, x0, x1, o = 0.9) => { const id = `pa${++patches}`; return `<path d="${d}" fill="${DARK}" opacity="${o * 0.4}" transform="translate(4 15)" ${soft(7)}/><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x0}" x2="${x1}" y1="0" y2="0"><stop stop-color="#4a7d99" stop-opacity="0"/><stop offset=".45" stop-color="#4a7d99" stop-opacity=".75"/><stop offset="1" stop-color="#7dabc0"/></linearGradient><g filter="url(#edge)"><path d="${d}" fill="url(#${id})" opacity="${o}"/></g>`; };
const shade = (x, y, rx, ry, o) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${DARK}" opacity="${o}" ${soft(16)}/>`;
const spray = (x, y, spread, n) => Array.from({ length: n }, () => `<circle cx="${(x + (rnd() + rnd() - 1) * spread).toFixed(0)}" cy="${(y + (rnd() + rnd() - 1) * spread).toFixed(0)}" r="${rnd(1.6, 4).toFixed(1)}" fill="${rnd() > 0.75 ? "#f0a9bb" : "#d3e8f0"}" opacity=".85"/>`).join("");
const rock = WASHES + stone(TALL, 330, 1110, "M-20 300H170V436C146 440 130 412 104 408 78 404 66 424 44 410 26 398 10 384 -20 388Z", 430,
    shade(-6, 800, 66, 400, 0.75) +
    patch("M112 508C150 520 206 560 200 668 184 676 170 648 150 652 126 654 116 622 92 618 74 580 84 530 112 508Z", 78, 178) + patch("M168 726C214 754 270 830 246 930 226 930 218 896 196 900 170 902 160 860 136 850 126 800 140 748 168 726Z", 124, 236) + patch("M214 976C250 984 280 1010 268 1048 244 1040 232 1030 212 1034 196 1012 198 984 214 976Z", 190, 268, 0.6), [0, 126]) + "" + spray(150, 690, 26, 9) + spray(66, 470, 28, 8) +
  stone(BABY, 976, 1094, "M130 940H330V1030C300 1040 282 1022 254 1030 220 1040 200 1026 130 1044Z", 1040, "") + spray(236, 1056, 18, 6);
// ---- right rocks: round boulders piled against the ship's side
const HEAD = "M780 398C742 364 684 372 662 416 646 452 660 480 646 520 636 556 640 590 650 616L780 640Z", UPPER = "M780 528C742 506 680 506 636 536 598 562 602 598 586 626 566 660 562 700 580 744L780 800Z", BIG = "M780 712C730 690 660 672 604 682 552 692 520 726 518 772 516 808 494 834 492 884 490 936 506 1000 530 1044L780 1070Z", BESIDE = "M780 800C748 788 706 796 690 832 676 868 690 900 680 944 674 990 678 1020 684 1050L780 1066Z", PUP = "M452 1046C436 1010 456 974 494 968 536 964 560 994 556 1040Z";
const pile = stone(HEAD, 380, 640, "M620 340H790V462C764 474 744 452 718 462 694 472 676 456 620 474Z", 474, "") + spray(706, 494, 22, 7) +
  stone(UPPER, 514, 800, "M540 480H790V612C756 626 736 596 704 606 672 616 652 646 622 640 596 636 580 652 540 662Z", 655, "") + spray(668, 652, 26, 9) +
  stone(BIG, 676, 1060, "M480 640H790V770C750 784 726 752 688 764 654 776 634 760 604 786 576 812 552 804 532 836 516 858 500 850 470 880Z", 870,
    shade(620, 940, 130, 80, 0.5)) + spray(530, 900, 18, 8) +
  `<g filter="url(#edge)"><path d="${CAVE}" fill="${LIGHT}" opacity=".5" transform="translate(-9 -8)"/></g>` + P(CAVE, "#0e2438") + glow(652, 970, 10, 70, 3, "#27506b", 0.8) +
  stone(BESIDE, 796, 1060, "M650 760H790V880C764 890 744 870 722 880 706 888 696 876 650 896Z", 890, "") +
  stone(PUP, 966, 1050, "M430 940H580V1004C552 1012 532 996 506 1004 484 1012 468 1002 430 1016Z", 1010, "") + spray(500, 1022, 14, 5);
const PINK = [["#dd7f93", "#b9566f", "#f7c3c9"], ["#e795a2", "#c56a80", "#fbd5d8"]], OLIVE = [["#7f9f63", "#5a7a4b", "#c5d9a0"], ["#5f8f6d", "#3f6b57", "#aed0b0"], ["#94ad68", "#6a854b", "#d5e2ac"]];
const SPRIG = [["#58806f", "#365d56", "#a9c9b4"], ["#4a7468", "#2d524e", "#9dc0ae"]], CORAL = [["#e8707c", "#b9485c", "#f9bcc0"], ["#ef9aa9", "#c86a80", "#fcd8dd"], ["#eba24c", "#c27a2d", "#fbdca4"]];
const onRock = sprout(15, 26, 352, 250, 92, 1.12, 9, SPRIG[0]) + sprout(13, 74, 344, 130, 66, 0.9, 6, SPRIG[1]) + fingers(8, 262, 978, 0.62, CORAL[1]) + dome(70, 1084, 40, 40, ["#5fb3bd", "#38808f", "#b9e2e2"]) + P("M-20 1074C40 1060 110 1066 170 1076S290 1076 356 1088C290 1108 60 1128 -20 1130Z", "#efdfbf") + L("M-20 1070C40 1058 110 1064 170 1074S290 1074 338 1084", 5, "#faf0da");
// sponges like chimneys on the near dune
const tube = (x, y, w, h, [c, d, hi]) => P(`M${x - w * 0.8} ${y}C${x - w * 0.7} ${y - h * 0.5} ${x - w} ${y - h * 0.8} ${x - w} ${y - h}H${x + w}C${x + w} ${y - h * 0.8} ${x + w * 0.7} ${y - h * 0.5} ${x + w * 0.8} ${y}Z`, c) + P(`M${x + w * 0.2} ${y}C${x + w * 0.3} ${y - h * 0.5} ${x + w * 0.2} ${y - h * 0.8} ${x + w * 0.2} ${y - h}H${x + w}C${x + w} ${y - h * 0.8} ${x + w * 0.7} ${y - h * 0.5} ${x + w * 0.8} ${y}Z`, d, 'opacity=".6"') + `<ellipse cx="${x}" cy="${y - h}" rx="${w * 1.12}" ry="${w * 0.46}" fill="${hi}"/><ellipse cx="${x}" cy="${y - h}" rx="${w * 0.72}" ry="${w * 0.26}" fill="${d}"/>` + L(`M${x - w * 0.42} ${y - h * 0.24}V${y - h * 0.72}`, w * 0.17, hi, 'opacity=".7"');
const PLUM = ["#a987cd", "#7c5ba6", "#d5c0ec"];
// the right side: a garden of coral on and round the boulders
const rightside = strand(16, 738, 540, 400, 16, -34, 14, 0.4, [["#4f9a93", "#2f7072", "#a9d9cd"]][0]) + sprout(15, 700, 382, 262, -64, 1.12, 9, SPRIG[0]) + sprout(13, 664, 420, 170, -58, 0.86, 6, SPRIG[1]) +
  strand(17, 768, 1040, 520, 23, -66, 26, 1.1, PINK[0]) + strand(17, 748, 1050, 380, 20, -62, 24, 0.3, PINK[1]) + fingers(9, 712, 1034, 0.7, CORAL[0]) + leaves(8, 566, 1032, 0.4, [[-44, 96, 24, -56], [44, 96, 24, 56], [-24, 130, 26, -30], [24, 130, 26, 30], [0, 148, 26, 0]], [OLIVE[0], OLIVE[2]]) + dome(520, 1034, 30, 32, ["#e3a0b4", "#b96c86", "#f9d6df"]) + P("M430 1040C480 1016 560 1022 640 1030S720 1022 756 1016V1090C680 1094 530 1082 430 1040Z", "#f0e0c0") + L("M446 1035C486 1018 562 1022 640 1030S720 1022 756 1016", 4.5, "#faf0da") +
  fingers(10, 612, 1144, 0.92, CORAL[0]) + leaves(15, 716, 1136, 1, [[-30, 190, 24, -70], [36, 360, 25, 6], [2, 300, 27, -34], [22, 240, 24, 22], [-24, 120, 20, -90]], OLIVE) + P("M540 1150C600 1120 690 1112 756 1104V1180C700 1184 590 1176 540 1150Z", "#efdfbf") + L("M552 1144C602 1122 690 1114 756 1106", 5, "#faf0da");
const near = leaves(14, 40, 1262, 1, [[-44, 170, 24, -56], [50, 180, 23, 74], [-16, 250, 27, -26], [18, 236, 26, 34], [66, 110, 20, 82], [-2, 160, 22, 6]], [mid, deep]) + fingers(9, 128, 1270, 0.86, CORAL[1]) + tube(196, 1274, 13, 62, PLUM) + tube(176, 1276, 15, 86, PLUM) + P("M-20 1262C40 1238 140 1242 246 1274 200 1294 60 1302 -20 1304Z", "#efdfbf") + L("M-16 1257C40 1240 140 1243 232 1270", 5, "#faf0da") +
  star(250, 1336, 34, 14, "#7fb3dc", "#e8f4fb") + scallop(96, 1420, 0.4, 14, SHELL[1]) + pebble(402, 1000, 15, 8, "#e39bb3", "#fbdde6") + pebble(432, 1010, 11, 6, "#8cc5cf", "#dff3f5") + pebble(476, 1184, 10, 6, "#b79ad6", "#efe6fa") + pebble(184, 1398, 13, 7, "#8cc5cf", "#dff3f5") + scallop(400, 1064, 0.17, -16, SHELL[2]) + coin(334, 1196, 13, 0.46, 10, 0) +
  fingers(8, 420, 1236, 0.66, CORAL[2]);
// the near rock, where the hermit crab rests, with her anchor on it
const BANK = "M250 1492C300 1440 352 1404 384 1350 400 1300 420 1254 456 1230 500 1204 550 1186 620 1178 690 1170 730 1178 756 1172";
const CRAG = "M340 1500C366 1462 400 1440 418 1396 432 1350 432 1290 470 1254 506 1222 580 1232 636 1222S730 1186 770 1180V1500Z";
const nearby = P(BANK + "V1492Z", "#ecdcb9") + P("M756 1300C600 1330 470 1350 410 1400S330 1470 290 1492H756Z", "#dfc897") + L(BANK, 8, "#faf0da", 'transform="translate(3 5)"') + inside("rd", CRAG, P("M418 1396C432 1350 432 1290 470 1254 506 1222 580 1232 636 1222S730 1186 770 1180V1212C710 1220 690 1246 630 1252S530 1250 504 1284 486 1380 446 1420 380 1470 340 1500Z", RL) + P("M560 1500C640 1440 700 1360 770 1330V1500Z", RD, 'opacity=".7"') + dots(16, 480, 736, 1270, 1460) + strokes(["M530 1290q30 -10 58 -8", "M664 1262q24 -10 44 -14"])) +
  `<g transform="translate(596 1350) rotate(24) scale(.8)">` + L("M0 -78V92", 21, "#a8583c") + L("M-46 -44H46", 17, "#a8583c") + `<circle cy="-98" r="19" fill="none" stroke="#a8583c" stroke-width="12"/>` + L("M-84 30C-76 78 -40 98 0 100 40 98 76 78 84 30", 21, "#a8583c") + P("M-108 48L-84 4 -58 46ZM108 48L84 4 58 46Z", "#a8583c") + L("M-5 -72V84M-42 -48H36M-88 42C-80 74 -44 92 -8 94", 5, "#dc9467") + L("M8 -20V60M40 90C60 80 74 66 80 50", 4, "#7d3b2c") + "</g>" +
  `<g transform="translate(30 -16)">` + L("M598 1290C650 1300 640 1350 690 1346S720 1400 756 1396", 11, "#d9b67c") + L("M598 1290C650 1300 640 1350 690 1346S720 1400 756 1396", 11, "#b18a50", 'stroke-dasharray="2 15"') + "</g>" +
  bush(6, 470, 1434, 0.5, "#e0687c", "#f7b3b4") + barn(690, 1240, 14) + barn(712, 1232, 19) + star(690, 1428, 24, 10, "#f2a65a", "#fde0b0");
// each depth with a brush of its own: soft and wide far off, rougher close by
const coat = (id, body, dir, k, grain, wobble) => defs(dir, k, grain, wobble).replace('id="paint"', `id="${id}"`) + `<g filter="url(#${id})">${body}</g>`;
const cast = (x, y, rx, ry, o = 0.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#8f6a3a" opacity="${o}" ${soft(rx > 60 ? 16 : 7)}/>`;
const shadows = cast(190, 1086, 180, 26, 0.85) + cast(590, 1046, 150, 22, 0.8) + cast(410, 1146, 56, 10) + cast(236, 1356, 44, 16, 0.75) + cast(84, 1424, 50, 14, 0.75) + cast(80, 1276, 110, 14, 0.45) + cast(390, 1244, 40, 8, 0.5) + cast(430, 1074, 20, 5, 0.5) + cast(660, 1108, 90, 13, 0.4) + cast(330, 1420, 60, 26, 0.35);
// the rocks' grain is blue, not brown, so they stay clear
const cool = (t) => t.replace("0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .82", "0 0 0 0 .62  0 0 0 0 .8  0 0 0 0 .9").replace("0 0 0 0 .22  0 0 0 0 .1  0 0 0 0 .08", "0 0 0 0 .05  0 0 0 0 .13  0 0 0 0 .22");
const streaks = [[500, 60, 392, 330], [530, 90, 440, 330], [452, 210, 396, 372], [590, 40, 520, 250], [420, 330, 352, 540], [560, 260, 516, 420]].map(([a, b, c, d]) => L(`M${a} ${b}L${c} ${d}`, 3.4, "#f2fdfb", 'opacity=".34"')).join("");
const picture = coat("c1", water + swell + streaks, ".006 .012", 0.14, 0.3, 4) + `<g opacity=".72">${coat("c2", distance, ".03 .012", 0.16, 0.35, 6)}</g><g opacity=".66">${coat("c3", wreck, ".008 .06", 0.26, 0.45, 5)}</g><g opacity=".78">${coat("c0", weeds, ".05 .02", 0.14, 0.35, 2.4)}</g>` + coat("c4", ground, ".008 .03", 0.2, 0.6, 4) +
  cool(coat("c5", rock + pile, ".012 .02", 0.2, 0.5, 2.6)) + coat("c6", onRock + rightside, ".05 .02", 0.18, 0.45, 2.4) + coat("c9", shadows, ".03 .03", 0.1, 0.2, 2) + coat("c7", jar + near, ".03 .03", 0.2, 0.55, 3) + cool(coat("c8", nearby, ".03 .012", 0.2, 0.6, 5)) +
  [[352, 560, 9], [366, 612, 6], [344, 650, 12], [372, 700, 5], [120, 480, 6], [600, 420, 7], [586, 460, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e6f8fa" opacity=".6"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.3}" fill="#fff"/>`).join("");
const plain = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 736 1472" width="${w}" height="${h}">${body}</svg>`;
const crabMask = plain(736, 1472, `<mask id="k" maskUnits="userSpaceOnUse" x="0" y="0" width="736" height="1472"><rect width="736" height="1472" fill="#fff"/><path d="${TALL}" fill="#000"/><path d="${BABY}" fill="#000"/></mask><rect width="736" height="1472" fill="#fff" mask="url(#k)"/>`);
// green: open water; blue: sand; black: what stands still
const kinds = plain(184, 368, `<rect width="736" height="1472" fill="#0f0"/>` + P(`${GROUND}V1492H-20Z`, "#00f") + `<g transform="translate(262 758) rotate(-8) scale(.8)">${P(HULL, "#000") + L("M196 64L184 -356", 24, "#000") + P("M100 -240H290V-90H100Z", "#000")}</g>` + P(`${GROUND}V1492H-20Z`, "#00f") + P(LEDGES, "#000") + P(HEAD, "#000") + P(UPPER, "#000") + P(BIG, "#000") + P(PUP, "#000") + P(CRAG, "#000") + `<ellipse cx="575" cy="1090" rx="95" ry="50"/><rect y="1130" width="190" height="140"/><circle cx="232" cy="1318" r="44"/><circle cx="96" cy="1390" r="48"/>`);
async function scene(b) {
  const p = await b.newPage({ viewport: { width: 736, height: 1472 } });
  const shoot = async (name, args) => { await p.screenshot({ path: `${OUT}${name}.png`, omitBackground: true }); execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${OUT}${name}.png`, "-c:v", "libwebp", ...args, `${OUT}${name}.webp`]); rmSync(`${OUT}${name}.png`); };
  await p.setContent(`<body style="margin:0;background:none">${plain(736, 1472, picture)}`);
  await shoot("scene", ["-quality", "88"]);
  await p.setContent(`<body style="margin:0;background:none">${crabMask}`);
  await shoot("behind", ["-quality", "60"]);
  // the map: MOST is SwayScene.tsx's; a plant's red fades out FEATHER from its edge
  const url = await p.evaluate(async ([src, plants, MOST, FEATHER]) => {
    const im = new Image(); im.src = "data:image/svg+xml," + encodeURIComponent(src); await im.decode();
    const c = Object.assign(document.createElement("canvas"), { width: 184, height: 368 }), g = c.getContext("2d"); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, 184, 368);
    for (let y = 0; y < 368; y++) for (let x = 0; x < 184; x++) {
      const px = x * 4 + 2, py = y * 4 + 2; let most = 0;
      for (const [far, half, ...line] of plants) {
        const lens = line.slice(1).map((q, i) => Math.hypot(q[0] - line[i][0], q[1] - line[i][1])), total = lens.reduce((a, q) => a + q, 0); let best = Infinity, at = 0, run = 0;
        lens.forEach((len, i) => { const [ax, ay] = line[i], [bx, by] = line[i + 1], t = Math.min(1, Math.max(0, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / (len * len))), q = Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay)); if (q < best) { best = q; at = (run + t * len) / total; } run += len; });
        const f = Math.min(1, Math.max(0, 1 - (best - half) / FEATHER)); most = Math.max(most, far * at ** 1.25 * f * f * (3 - 2 * f));
      }
      d.data[(y * 184 + x) * 4] = Math.round((255 * most) / MOST);
    }
    g.putImageData(d, 0, 0);
    const e = Object.assign(document.createElement("canvas"), { width: 184, height: 368 }), h = e.getContext("2d"); h.drawImage(c, 0, 0); h.filter = "blur(1.4px)"; h.drawImage(c, 0, 0);
    return e.toDataURL("image/png");
  }, [kinds, PLANTS, 18, 22]);
  writeFileSync(`${OUT}sway.png`, Buffer.from(url.split(",")[1], "base64"));
}

const b = await chromium.launch({ channel: "msedge" });
await Promise.all([["chest-back", 390, 440, back], ["chest-front", 390, 440, front], ["sand-top", 390, 160, fade(104, 154, sandTop), ".008 .03", 0.3], ...SHELL.flatMap((c, i) => [[`shell-${i + 1}`, 200, 190, openShell(c), ".02 .03", 0.24, 0.5, 2.6]]), ["sign-top", 390, 130, signTop, ".012 .05", 0.24, 0.5, 2.4], ["sign", 390, 228, sign, ".008 .09", 0.24, 0.5, 2], ["sign-foot", 390, 210, signFoot, ".012 .05", 0.22, 0.5, 2.4], ...[top1, top2, top3].map((w, i) => [`wear-${i + 1}`, 160, 170, w, ".03 .02", 0.22, 0.5, 2.2]), ["tint-shell", 200, 200, flat(["#808080", "#626262", "#9c9c9c", "#ececec"]), ".02 .03", 0.16, 0.35, 2.4], ...stops.map((d, i) => [`stop-${i + 1}`, 110, 110, d, ".03 .03", 0.2, 0.45, 2]), ["loot", 390, 125, loot, ".012 .05", 0.24, 0.5, 2.2], ["oyster", 320, 260, oyster, ".02 .03", 0.22, 0.45, 2.2], ["bottle-sand", 390, 150, bottleSand, ".01 .05", 0.22, 0.5, 2.2], ["coral", 150, 200, coral, ".03 .03", 0.2, 0.5, 2], ["weed", 140, 260, weed, ".05 .02", 0.2, 0.5, 2], ["hull-back", 350, 146, hullBack, ".012 .05", 0.2, 0.5, 2.4], ["hull", 350, 146, hull, ".012 .05", 0.26, 0.5, 2.4], ["sail", 300, 400, sail, ".012 .03", 0.16, 0.34, 3], ["cloud", 230, 110, cloud, ".01 .03", 0.1, 0.3, 3], ["far", 390, 80, far, ".01 .06", 0.2, 0.45, 2.4], ["isle-left", 390, 164, isleLeft, ".01 .06", 0.2, 0.45, 2.4], ["isle-right", 390, 164, isleRight, ".01 .06", 0.2, 0.45, 2.4], ["far-sea", 900, 70, farSea, ".01 .06", 0.2, 0.45, 2.4], ["sand", 390, 900, sandMid, ".008 .03", 0.3], ["sand-foot", 390, 160, fade(36, 4, sandFoot), ".008 .03", 0.3]].filter(([n]) => !ONLY.length || ONLY.includes(n)).map(async ([n, w, h, body, dir, k, grain, wobble]) => {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: n === "sand" || h === 600 ? 1.8 : w === 736 ? 1 : w === 900 ? 2 : w === 200 ? 1.7 : 2.6 });
  await p.setContent(`<body style="margin:0;background:none">${svg(w, h, body, dir, k, grain, wobble)}`);
  await p.screenshot({ path: `${OUT}${n}.png`, omitBackground: true });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${OUT}${n}.png`, "-c:v", "libwebp", "-quality", n === "sand" || h === 600 ? "72" : "82", `${OUT}${n}.webp`]);
  rmSync(`${OUT}${n}.png`);
}));
if (!ONLY.length || ONLY.includes("scene")) await scene(b);
await b.close();
