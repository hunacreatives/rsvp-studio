/* global process, Buffer, console, URL -- Node */
// Paints Jungle Safari's pictures (public/event-templates/into-the-wild), all drawn in code.
//   node scripts/into-the-wild-art.mjs             everything
//   node scripts/into-the-wild-art.mjs scene lion   just the ones whose names start so
import sharp from "sharp";
import { acacia, at, banana, creeper, crown, fur, gouache, lift, monstera, paint, palm, rng, rock, sprig, svg, trunk, tuft, within, calathea, ear, edged, fan, lobed, round, greatTrunk, limb } from "./into-the-wild-kit.mjs";
import { ANIMALS } from "./into-the-wild-animals.mjs";

const OUT = new URL("../public/event-templates/into-the-wild/", import.meta.url);
const W = 860, H = 1864;
const only = process.argv.slice(2);
const jobs = [];
const save = (name, w, h, body, { q = 82, width, defs = "" } = {}) => {
  if (only.length && !only.some((o) => name.startsWith(o))) return;
  jobs.push(async () => {
    let img = sharp(Buffer.from(svg(w, h, body(), defs)));
    if (width) img = img.resize({ width });
    const info = await img.webp({ quality: q, alphaQuality: 88, effort: 5 }).toFile(new URL(`${name}.webp`, OUT).pathname.replace(/^\/([A-Za-z]:)/, "$1").replace(/%20/g, " "));
    console.log(name, `${Math.round(info.size / 1024)} KB`);
  });
};
const lin = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
const rad = (id, stops, cx = 0.5, cy = 0.5, r = 0.5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;

// ------------------------------------------------------------------ colours: [shade, body, light (, bright)]
const LEAF = { deep: ["#1d4a3b", "#286049", "#7fae7a"], mid: ["#2f6d47", "#3f8552", "#a6cf86"], lime: ["#6d9a3a", "#86b548", "#cfe39a"], teal: ["#1f5a57", "#2d716a", "#8cc4ac"], mint: ["#62a37c", "#7dbb8d", "#d3ebc4"], gold: ["#a3892f", "#c2a540", "#efdf9a"] };
const CROWN = { near: ["#2c6636", "#458a3f", "#6fae48", "#9ccb5b"], mid: ["#3a7d51", "#569a5a", "#7eb869", "#a9d17f"], far: ["#74ad93", "#86bda0", "#9ccbae", "#b4dabd"], mist: ["#a5cdb6", "#b1d5bf", "#bfdecb", "#cde7d6"], dry: ["#6a7a33", "#869541", "#a5b054", "#c0c56c"], dusk: ["#38503c", "#4a6544", "#637c4c", "#80945a"] };
const BARK = { warm: ["#6d4a31", "#94683f", "#bf9059"], cool: ["#5d4c49", "#7d6a62", "#a28f81"], far: ["#8fb3a0", "#9cbdaa", "#aecbb8"], mist: ["#b3d0bd", "#bcd7c5", "#c8dfcf"] };
const DARK = ["#28603a", "#357545", "#8fc071"], NEAR = ["#1f5233", "#2a633c", "#6fa35c"];
const PALM = { n: 21, wide: 0.36, thick: 0.034 };
// the greens of the crowns and the grass in scene-jungle
const G = { deep: ["#2f6e3f", "#3f8549", "#a4cf7a"], mid: ["#458a45", "#579c4d", "#bcdd8b"], lime: ["#74a843", "#8cbd52", "#d9eba6"], mist: ["#4f9464", "#64a874", "#c3e2b4"] };
const ROCK = ["#56606a", "#78828a", "#9da6a8", "#bcc4c1"], ROCK_W = ["#7d6a5a", "#a08a72", "#c2ab8c", "#dac7a7"];

const tree = (x, y, w, h, bark, cr, seed, k = 1) => at(x, y, 0, 1, `${trunk(w, h, bark, seed)}<g stroke="${bark[1]}" stroke-width="${w * 0.36}" stroke-linecap="round" fill="none"><path d="M${w * 0.2} ${-h * 0.62}Q${w * 0.9} ${-h * 0.8} ${w * 1.5} ${-h * 0.98}M${-w * 0.2} ${-h * 0.7}Q${-w * 0.8} ${-h * 0.84} ${-w * 1.2} ${-h}"/></g>${at(-w * 1.5, -h * 1.02, 0, k, crown(w * 1.9, w * 1.4, cr, seed + 1, 20))}${at(w * 1.6, -h * 1.05, 0, k, crown(w * 1.9, w * 1.45, cr, seed + 2, 20))}${at(0, -h * 1.22, 0, k, crown(w * 2.4, w * 1.9, cr, seed + 3, 30))}`);
/** a hill edge with grass standing along it */
const turf = (pts, fill, blade, seed, h = 15) => {
  const r = rng(seed);
  let line = "", grass = "";
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], n = Math.max(2, Math.round((x2 - x1) / 13));
    for (let j = 0; j < n; j++) {
      const t = j / n, e = t * t * (3 - 2 * t), x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * e;
      line += `L${x.toFixed(1)} ${y.toFixed(1)}`;
      const b = h * (0.5 + r()), l = r() * 14 - 7;
      grass += `M${(x - 5).toFixed(1)} ${(y + 5).toFixed(1)}L${(x + l).toFixed(1)} ${(y - b).toFixed(1)}L${(x + 7).toFixed(1)} ${(y + 6).toFixed(1)}Z`;
    }
  }
  const [lx, ly] = pts.at(-1);
  return `<path d="${grass}" fill="${blade}"/><path d="M${pts[0][0]} ${H + 60}${line}L${lx} ${ly}V${H + 60}Z" fill="${fill}"/>`;
};
/** dabs of light and shade lying on the ground */
const dabs = (n, y1, y2, c, seed, o = 0.5) => {
  const r = rng(seed);
  return `<g fill="${c}" opacity="${o}">${Array.from({ length: n }, () => {
    const t = r(), y = y1 + (y2 - y1) * t, w = 40 + 170 * t * r() + 40 * r(), x = r() * W;
    return `<path d="M${(x - w).toFixed()} ${y.toFixed()}Q${x.toFixed()} ${(y - 9 - 8 * t).toFixed()} ${(x + w).toFixed()} ${(y - 2).toFixed()}Q${x.toFixed()} ${(y + 10 + 8 * t).toFixed()} ${(x - w).toFixed()} ${y.toFixed()}Z"/>`;
  }).join("")}</g>`;
};
/** the path: from a far point, winding nearer and wider */
const trail = (x0, y0, c) => {
  const L = [], R = [], y1 = H + 40, N = 60, r = rng(8);
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = t ** 1.5, y = y0 + (y1 - y0) * p, w = 9 + 215 * p, x = x0 + Math.sin(t * 5.6) * 150 * p ** 0.8 + (W * 0.47 - x0) * p, j = (r() - 0.5) * 34 * p;
    L.push(`${(x - w + j).toFixed(1)} ${y.toFixed(1)}`);
    R.push(`${(x + w - j).toFixed(1)} ${y.toFixed(1)}`);
  }
  const d = `M${L.join("L")}L${R.reverse().join("L")}Z`;
  return `<path d="${d}" fill="${c[0]}" transform="translate(0 -5)"/>${within(d, c[1], dabs(16, y0, H, c[2], 12, 0.75) + dabs(7, y0 + 90, H, c[0], 13, 0.35))}`;
};

/** The volcano: 0,0 is the middle of its foot; s its half width. */
const volcano = (s, { lava = true, c = ["#6b3428", "#8f4a35", "#b96a49", "#d58a60"] } = {}) => {
  const h = s * 1.06, d = `M${-s} 20Q${-s * 0.46} ${-h * 0.36} ${-s * 0.21} ${-h}Q${-s * 0.1} ${-h * 1.035} 0 ${-h * 1.0}Q${s * 0.12} ${-h * 1.04} ${s * 0.22} ${-h * 0.98}Q${s * 0.45} ${-h * 0.4} ${s * 1.06} 20Z`;
  const flow = (x, l, w, bend, hot) => `<path d="M${x * s} ${-h * 0.97}C${(x - 0.035) * s} ${-h * (0.97 - l * 0.35)} ${(x + bend + 0.045) * s} ${-h * (0.97 - l * 0.6)} ${(x + bend) * s} ${-h * (0.97 - l)}" stroke-width="${w * s}" stroke-linecap="round" fill="none"/><circle cx="${(x + bend) * s}" cy="${-h * (0.97 - l)}" r="${w * s * 0.72}" stroke="none" fill="${hot}"/>`;
  return `${within(d, c[1], `<path d="M${s * 0.02} ${-h * 1.1}L${s * 0.12} ${-h * 0.6}L${s * 0.02} ${-h * 0.34}L${s * 0.24} 40H${s * 1.3}V${-h * 1.1}Z" fill="${c[0]}"/><path d="M${-s * 0.2} ${-h}L${-s * 0.1} ${-h * 0.62}L${-s * 0.3} ${-h * 0.34}L${-s * 0.24} 40H${-s * 1.2}V${-h}Z" fill="${c[2]}"/><path d="M${-s * 0.22} ${-h}L${-s * 0.26} ${-h * 0.6}L${-s * 0.5} ${-h * 0.2}L${-s * 0.62} 40H${-s * 1.2}V${-h}Z" fill="${c[3]}" opacity=".75"/><path d="M${s * 0.3} ${-h * 0.66}L${s * 0.44} ${-h * 0.3}L${s * 0.4} 30L${s * 0.72} 30Z" fill="${c[1]}" opacity=".8"/>`)}
  ${lava ? `<g stroke="#d9481f">${flow(-0.13, 0.5, 0.08, -0.13, "#d9481f")}${flow(0.02, 0.3, 0.1, 0.0, "#d9481f")}${flow(0.14, 0.62, 0.07, 0.18, "#d9481f")}${flow(-0.04, 0.17, 0.06, -0.01, "#d9481f")}</g><g stroke="#f58a2c">${flow(-0.13, 0.42, 0.04, -0.105, "#f58a2c")}${flow(0.02, 0.23, 0.055, 0.0, "#f58a2c")}${flow(0.14, 0.52, 0.036, 0.15, "#f58a2c")}</g>` : ""}
  <path d="M${-s * 0.22} ${-h * 0.995}Q${-s * 0.1} ${-h * 1.05} 0 ${-h * 1.02}Q${s * 0.12} ${-h * 1.06} ${s * 0.23} ${-h * 0.975}Q${s * 0.1} ${-h * 0.91} 0 ${-h * 0.93}Q${-s * 0.12} ${-h * 0.9} ${-s * 0.22} ${-h * 0.995}Z" fill="${lava ? "#f7a83a" : c[0]}"/>`;
};

// ------------------------------------------------------------------ the big pictures
const woods = (rows) => rows.map(([y, w, h, bark, cr, xs]) => xs.map((x, i) => tree(x, y + (i % 2) * 14, w, h, bark, cr, Math.round(x + y))).join("")).join("");

// the misty wood: the opening's far end, and behind the first sheets
save("scene-jungle", W, H, () => `<rect width="${W}" height="${H}" fill="url(#air)"/>
  ${paint(woods([[1080, 62, 620, BARK.mist, CROWN.mist, [60, 250, 610, 800]], [1130, 84, 760, BARK.far, CROWN.far, [-30, 330, 760]]]))}
  <ellipse cx="450" cy="900" rx="330" ry="420" fill="url(#glow)"/>
  ${paint(`${turf([[-20, 1130], [240, 1092], [470, 1120], [700, 1086], [880, 1120]], "#a9cc7e", "#b9d78c", 1)}${turf([[-20, 1230], [200, 1180], [430, 1176], [700, 1190], [880, 1170]], "#8fbb5f", "#a3ca70", 2, 20)}${dabs(18, 1230, H, "#b9d878", 3)}${dabs(14, 1240, H, "#6c9c49", 4, 0.45)}${trail(470, 1130, ["#a97c48", "#dfb876", "#f0d49a"])}`)}
  ${paint(`${tree(20, 1330, 120, 860, BARK.cool, CROWN.mid, 31)}${tree(868, 1300, 104, 820, BARK.cool, CROWN.mid, 37)}`)}
  ${paint(`${at(150, 1420, 0, 1, rock(190, 110, ROCK))}${at(232, 1436, 0, 1, rock(100, 60, ROCK))}${at(770, 1390, 0, 1, rock(150, 90, ROCK))}${at(90, 1440, 0, 1, tuft(90, [LEAF.mid[0], LEAF.mid[1], LEAF.lime[0]]))}${at(690, 1410, 0, 1, tuft(70, [LEAF.lime[0], LEAF.lime[1]]))}${at(-10, 1690, 18, 1, palm(420, G.mid, PALM))}${at(30, 1780, -8, 1, monstera(250, G.deep))}${at(870, 1720, -22, 1, palm(430, G.mid, { ...PALM, bend: -0.35 }))}${at(830, 1800, 10, 1, monstera(240, G.deep))}`)}`,
  { q: 74, defs: lin("air", [[0, "#bfe0cf"], [0.35, "#d9eedb"], [0.62, "#eef3d3"], [1, "#a9cc7e"]]) + rad("glow", [[0, "#fffbe0", 0.95], [1, "#fffbe0", 0]]) });

// the deep wood behind the first sheets: a waterfall in a far clearing, its stream, trees and creepers in layers, sun through the leaves
const WATER = ["#7fc4c6", "#bfe6e0", "#f4fdf6"], CLIFF = ["#5f8a7c", "#7da593", "#9dc0a8", "#bcd6b4"];
const fall = (x, y, w, h, seed) => {
  const r = rng(seed);
  return within(`M${x - w * 0.42} ${y}Q${x} ${y - 14} ${x + w * 0.42} ${y}Q${x + w * 0.46} ${y + h * 0.5} ${x + w * 0.62} ${y + h}H${x - w * 0.62}Q${x - w * 0.46} ${y + h * 0.5} ${x - w * 0.42} ${y}Z`, WATER[1],
    Array.from({ length: 9 }, (_, i) => { const u = (r() - 0.5) * 0.9, y0 = y + r() * h * 0.7, l = h * (0.16 + r() * 0.4), k = 3 + r() * 7; return `<path d="M${(x + u * w).toFixed()} ${y0.toFixed()}q${(u * 14).toFixed()} ${(l / 2).toFixed()} ${(u * 26).toFixed()} ${l.toFixed()}" stroke="${i % 3 ? WATER[2] : WATER[0]}" stroke-width="${k.toFixed(1)}" stroke-linecap="round" fill="none" opacity="${i % 3 ? 0.9 : 0.6}"/>`; }).join(""));
};
const bushes = (list, c, seed) => list.map(([x, y, s], i) => at(x, y, 0, 1, crown(s, s * 0.72, c, seed + i, 20))).join("");
const bloom = (x, y, s, c, rot = 0) => at(x, y, rot, s, `${[0, 72, 144, 216, 288].map((g) => at(0, 0, g, 1, `<path d="M0 0Q-17 -14 0 -34Q17 -14 0 0Z" fill="${c[0]}"/><path d="M0 -6V-20" stroke="${c[1]}" stroke-width="3" stroke-linecap="round"/>`)).join("")}<circle r="6.5" fill="#f9d56a"/>`);
const hanging = (x, y, l, sway, seed, size = 24) => creeper(drop(x, y, l, sway), IVY, { seed, w: 6, every: 34, size, fade: true });
const sunbeam = (x, w, lean, o) => `<path d="M${x} -20H${x + w}L${x + w * 2.4 + lean} 1330H${x + lean - w * 0.6}Z" fill="url(#beam)" opacity="${o}"/>`;
save("scene-glade", W, H, () => `<rect width="${W}" height="${H}" fill="url(#air)"/>
  ${paint(`${bushes([[40, 560, 190], [250, 500, 170], [470, 470, 180], [690, 510, 180], [850, 580, 180]], CROWN.mist, 201)}${woods([[1080, 50, 700, BARK.mist, CROWN.mist, [150, 700]]])}`)}
  <ellipse cx="440" cy="720" rx="360" ry="400" fill="url(#glow)"/>
  ${paint(`${within("M196 1150Q210 900 262 800Q300 716 384 716H520Q604 722 634 812Q690 920 700 1150Z", CLIFF[1], `<path d="M196 1150Q210 900 262 800L330 760L300 900L346 980L290 1150Z" fill="${CLIFF[2]}"/><path d="M634 812Q690 920 700 1150H560L600 1010L546 930L580 800Z" fill="${CLIFF[0]}"/><path d="M262 800L330 760L384 716H340L250 790Z" fill="${CLIFF[3]}"/><path d="M230 960l66 -20l20 34l-80 26ZM574 1040l70 -18l20 30l-84 22Z" fill="${CLIFF[3]}" opacity=".6"/>`)}
    ${fall(452, 726, 132, 410, 5)}${bushes([[290, 772, 74], [368, 716, 52], [540, 714, 56], [622, 782, 80]], CROWN.far, 221)}${bushes([[226, 960, 60], [676, 980, 66]], CROWN.far, 231)}`)}
  ${paint(woods([[1140, 70, 860, BARK.far, CROWN.far, [96, 772]]]))}
  ${paint(`${turf([[-20, 1136], [240, 1112], [470, 1130], [700, 1108], [880, 1130]], "#8dbd6c", "#a5cf7d", 1)}${turf([[-20, 1236], [200, 1190], [430, 1186], [700, 1196], [880, 1180]], "#73a950", "#8dbf60", 2, 20)}${dabs(18, 1230, H, "#a8d06c", 3)}${dabs(14, 1240, H, "#558a41", 4, 0.45)}${trail(452, 1128, ["#5b8a4a", "#8fd0cc", "#d3f1e6"])}<ellipse cx="452" cy="1138" rx="150" ry="26" fill="${WATER[1]}"/>${[[380, 1130, 34], [420, 1122, 30], [470, 1124, 34], [522, 1132, 32]].map(([x, y, q]) => `<ellipse cx="${x}" cy="${y}" rx="${q}" ry="${q * 0.5}" fill="${WATER[2]}"/>`).join("")}`)}
  <g filter="url(#soft)">${sunbeam(150, 60, 150, 0.5)}${sunbeam(330, 96, 130, 0.55)}${sunbeam(560, 54, 110, 0.45)}</g>
  ${paint(`${bushes([[120, 1190, 84], [236, 1176, 56], [668, 1174, 60], [770, 1186, 90]], CROWN.mid, 241)}${at(300, 1210, 0, 1, rock(96, 56, ROCK))}${at(610, 1216, 0, 1, rock(110, 62, ROCK))}`)}
  ${paint(`${tree(20, 1330, 128, 960, BARK.cool, CROWN.mid, 31)}${tree(862, 1310, 116, 930, BARK.cool, CROWN.mid, 37)}${ivy(wind(44, 560, 1300, 20), 6)}${ivy(wind(836, 640, 1280, 18), 9)}`)}
  ${paint(`${bushes([[40, 40, 220], [250, -10, 170], [450, -40, 160], [640, -10, 170], [830, 50, 220]], CROWN.mid, 251)}${bushes([[-20, 170, 150], [880, 190, 150], [150, 20, 130], [720, 10, 130]], CROWN.near, 261)}`)}
  ${gouache(`${hanging(150, 120, 420, 10, 41)}${hanging(236, 90, 230, 8, 42, 20)}${hanging(610, 90, 260, 8, 43, 20)}${hanging(704, 110, 480, 11, 44)}`)}
  ${paint(`${bushes([[10, 1330, 96], [120, 1366, 66], [850, 1316, 100], [738, 1350, 64]], CROWN.near, 271)}${at(170, 1440, 0, 1, rock(180, 104, ROCK))}${at(740, 1420, 0, 1, rock(150, 90, ROCK))}${at(236, 1452, 0, 1, tuft(76, [LEAF.mid[0], LEAF.mid[1], LEAF.lime[0]]))}${at(664, 1436, 0, 1, tuft(70, [LEAF.lime[0], LEAF.lime[1]]))}
    ${at(-10, 1690, 18, 1, palm(420, G.mid, PALM))}${at(60, 1720, 44, 1, palm(300, G.lime, PALM))}${at(30, 1800, -8, 1, monstera(250, G.deep))}${at(870, 1720, -22, 1, palm(430, G.mid, { ...PALM, bend: -0.35 }))}${at(800, 1740, -46, 1, palm(290, G.lime, { ...PALM, bend: -0.35 }))}${at(830, 1820, 10, 1, monstera(240, G.deep))}
    ${[[92, 1322, 1, 0], [30, 1390, 0.8, 1], [800, 1300, 1, 1], [742, 1372, 0.76, 0], [846, 1384, 0.9, 0], [196, 1560, 0.9, 1], [690, 1580, 1, 0]].map(([x, y, s, k], i) => bloom(x, y, s, k ? ["#f7a94a", "#d9682c"] : ["#ef7a5c", "#b93f2c"], i * 23)).join("")}`)}`,
  { q: 76, defs: lin("air", [[0, "#8ccbb0"], [0.3, "#c3e6c8"], [0.55, "#f3f4cd"], [1, "#8dbd6c"]]) + rad("glow", [[0, "#fffbdc", 1], [0.5, "#fffbdc", 0.6], [1, "#fffbdc", 0]]) + lin("beam", [[0, "#fffbd8", 0.75], [0.6, "#fffbd8", 0.35], [1, "#fffbd8", 0]]) });

// the plains as the sun goes down: a snow-capped mountain in the haze, a river winding down to the near grass
const PLAIN = { lit: ["#4f7436", "#6f9440", "#9db64c", "#d6cf68"], mid: ["#748a4a", "#8fa156", "#b0b865", "#d8ce7e"], far: ["#b08a62", "#bd986a", "#cca878", "#dcba88"] };
const REED = ["#6f7f33", "#93993f", "#c4ad4b", "#e6cc6e"], LUSH = ["#4f6f33", "#71893a", "#a3a445", "#d8bf5a"];
const TRUNK_W = ["#613b2b", "#a8693f"];
/** the river: from a far bend, wider as it comes. k widens it for its banks (river.ts has the same course, for what moves in it) */
const river = (k, fill) => {
  const L = [], R = [], y0 = 1128, y1 = 1560;
  for (let i = 0; i <= 50; i++) {
    const t = i / 50, p = t ** 1.5, y = y0 + (y1 - y0) * p, x = 560 - 250 * Math.sin(t * 4.5) * (0.35 + 0.65 * p) - 130 * p, w = (4 + 22 * Math.min(1, t * 6) + 100 * p) * k + (k > 1 ? 4 : 0);
    L.push((x - w).toFixed(1) + " " + y.toFixed(1));
    R.push((x + w).toFixed(1) + " " + (y + 3 * p).toFixed(1));
  }
  return [`M${L.join("L")}L${R.reverse().join("L")}Z`, fill];
};
/** a clump of long grass standing at 0,0: fine bending blades, dark ones behind, some gone to seed. c: [dark, mid, light, gold] */
const clump = (h, c, seed, n = 26, spread = 0.5) => {
  const r = rng(seed), rows = [[], [], []];
  for (let i = 0; i < n; i++) {
    const u = ((i + r() * 0.8) / n) * 2 - 1, row = i % 3, x = u * h * spread * 0.55, up = h * (0.5 + 0.5 * r()) * (1 - Math.abs(u) * 0.34) * [1, 0.9, 0.68][row], lean = (u * 0.62 + (r() - 0.5) * 0.3) * up, w = h * (0.022 + 0.016 * r()) + 1.5;
    const tx = x + lean, cx = x + lean * 0.18, cy = -up * 0.62;
    const tone = row === 0 ? c[0] : row === 1 ? (r() > 0.72 ? c[3] : c[1]) : r() > 0.5 ? c[2] : c[1];
    const ear = row === 1 && tone === c[3] && h > 90 ? Array.from({ length: 6 }, (_, k) => { const t = 0.8 + k * 0.045, q = 1 - t, ex = q * q * x + 2 * q * t * cx + t * t * tx, ey = 2 * q * t * cy - t * t * up; return `<ellipse cx="${(ex + (k % 2 ? 3 : -3)).toFixed(1)}" cy="${ey.toFixed(1)}" rx="${(h * 0.018).toFixed(1)}" ry="${(h * 0.034).toFixed(1)}" transform="rotate(${(u * 40 + (k % 2 ? 24 : -24)).toFixed()} ${ex.toFixed(1)} ${ey.toFixed(1)})"/>`; }).join("") : "";
    rows[row].push(`<g fill="${tone}"><path d="M${(x - w).toFixed(1)} 2Q${(cx - w * 0.9).toFixed(1)} ${cy.toFixed(1)} ${tx.toFixed(1)} ${(-up).toFixed(1)}Q${(cx + w * 0.9).toFixed(1)} ${cy.toFixed(1)} ${(x + w).toFixed(1)} 2Z"/>${ear}</g>`);
  }
  return rows.flat().join("");
};
/** the ground nearest us: banks of dry golden grass, each deeper in colour. What grows on it is on its own, to sway (the sav- pictures; Veld in art.tsx) */
const DRY = ["#8d7a38", "#b0943f", "#cfb04f", "#ecd27c"], DRY_NEAR = ["#6b6230", "#94803a", "#bd9c46", "#e6c86c"];
const MEADOW = () => {
  const r = rng(52), soft = (L, c, o) => `<g fill="${c}" opacity="${o}" filter="url(#soft)">${L.map(([x, y, w, h]) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}"/>`).join("")}</g>`;
  const row = (y, h, c, seed, step, wave) => { const q = rng(seed); return Array.from({ length: Math.ceil(900 / step) }, (_, i) => { const x = i * step + q() * step * 0.6 - 14; return at(x, wave(x) + y + q() * 14, 0, 1, clump(h * (0.65 + q() * 0.6), c, seed + i, 13, 0.62)); }).join(""); };
  const w1 = (x) => 1478 + 20 * Math.sin(x / 130 + 0.4) - x * 0.03, w2 = (x) => 1604 + 24 * Math.sin(x / 170 + 2), w3 = (x) => 1752 + 20 * Math.sin(x / 150 + 4);
  const bank = (w, fill) => `<path d="M-20 ${H + 20}V${w(-20)}L${Array.from({ length: 46 }, (_, i) => `${i * 20 - 20} ${w(i * 20 - 20).toFixed(1)}`).join("L")}V${H + 20}Z" fill="${fill}"/>`;
  const stones = (L) => L.map(([x, y, w]) => `${at(x, y, 0, 1, rock(w, w * 0.56, ROCK_W))}`).join("");
  const tufts = (n, y1, y2, h) => Array.from({ length: n }, (_, i) => at(r() * W, y1 + r() * (y2 - y1), 0, 1, clump(h * (0.7 + r() * 0.6), DRY, 700 + i, 8, 0.8))).join("");
  return `${paint(`${bank(w1, "#c9a94e")}${row(4, 50, DRY, 300, 30, w1)}`)}${soft([[210, 1550, 150, 20], [640, 1530, 170, 18]], "#ecd07a", 0.7)}${soft([[430, 1584, 190, 16]], "#9a8038", 0.45)}
  ${paint(`${tufts(9, 1520, 1590, 24)}${stones([[676, 1566, 58], [724, 1572, 34]])}${bank(w2, "#b39240")}${row(6, 76, DRY, 400, 36, w2)}`)}${soft([[330, 1690, 190, 24], [700, 1672, 140, 18]], "#dcbc62", 0.6)}${soft([[120, 1712, 170, 24], [560, 1730, 190, 20]], "#7d6a30", 0.45)}
  ${paint(`${tufts(8, 1650, 1730, 34)}${stones([[196, 1716, 84], [262, 1724, 46]])}${bank(w3, "#8c7836")}${row(10, 108, DRY_NEAR, 500, 44, w3)}`)}`;
};
/** what grows there, each on a canvas 300 x 400 with its foot at 150, 392 */
{
  const grow = (name, body) => save(`sav-${name}`, 300, 400, () => paint(at(150, 392, 0, 1, body())), { q: 84 });
  const GREEN = ["#4c6334", "#6d8440", "#93a552", "#c9bb62"];
  grow("gold", () => clump(330, DRY_NEAR, 21, 36, 0.42));
  grow("reed", () => clump(250, GREEN, 27, 32, 0.5) + clump(210, DRY_NEAR, 9, 14, 0.5));
  // red-hot pokers: torches of little tubes, red at the tip, yellow below
  const torch = (x, h, lean, k) => `<path d="M${x} 0Q${x + lean * 0.2} ${-h * 0.6} ${x + lean} ${-h}" stroke="#71803c" stroke-width="7" stroke-linecap="round" fill="none"/>${at(x + lean, -h, lean * 0.14, k, Array.from({ length: 11 }, (_, i) => { const t = i / 10, c = ["#f6c646", "#f3a738", "#ec7f30", "#dd5527", "#c43c22"][Math.min(4, Math.floor(t * 5))], w = 17 * Math.sin(Math.PI * (0.24 + t * 0.7)) + 3; return [-1, -0.5, 0.5, 1, 0].map((u) => `<path d="M${(u * w * 0.5).toFixed(1)} ${(24 - i * 9).toFixed(1)}q${(u * w * 0.9 - 5).toFixed(1)} 6 ${(u * w * 0.9).toFixed(1)} 20q5 -4 ${(5 - u * 3).toFixed(1)} -18Z" fill="${c}"/>`).join(""); }).join("") + '<ellipse cx="0" cy="-72" rx="8" ry="12" fill="#a82f1c"/>')}`;
  grow("poker", () => `${clump(170, GREEN, 41, 22, 0.62)}${torch(-26, 224, -28, 1)}${torch(26, 270, 22, 1.08)}${torch(52, 178, 40, 0.84)}${clump(90, GREEN, 43, 12, 0.7)}`);
  // a king protea: a crown of pointed bracts round a pale dome
  const protea = (x, h, lean, k) => `<path d="M${x} 0Q${x} ${-h * 0.6} ${x + lean} ${-h}" stroke="#6b5a34" stroke-width="9" fill="none"/>${[0.25, 0.42, 0.58, 0.74].flatMap((t, i) => [-1, 1].map((d) => at(x + lean * t * t, -h * t, d * (58 - i * 7), 1, `<path d="M0 0C-15 -16 -14 -44 0 -60C14 -44 15 -16 0 0Z" fill="${d > 0 ? "#5f7a42" : "#7d9654"}"/><path d="M0 -4V-52" stroke="#b9c681" stroke-width="2.400"/>`))).join("")}${at(x + lean, -h, lean * 0.3, k, `${[-74, -50, -25, 0, 25, 50, 74].map((g) => at(0, 10, g, 1, '<path d="M0 0C-17 -24 -15 -66 0 -88C15 -66 17 -24 0 0Z" fill="#c4546a"/>')).join("")}<path d="M-34 6C-38 -40 -18 -60 0 -62C18 -60 38 -40 34 6Z" fill="#f7e3cf"/><path d="M-20 -6Q-16 -40 -4 -56M0 -2V-58M20 -6Q16 -40 4 -56" stroke="#dcae9c" stroke-width="3.400" fill="none"/>${[-62, -37, -12, 12, 37, 62].map((g) => at(0, 16, g, 1, '<path d="M0 0C-16 -18 -14 -48 0 -66C14 -48 16 -18 0 0Z" fill="#e58a95"/><path d="M0 -6C-6 -20 -5 -40 0 -54" stroke="#f9c3c1" stroke-width="3" fill="none"/>')).join("")}<path d="M-26 6Q0 30 26 6Q14 24 0 24T-26 6Z" fill="#7d9654"/>`)}`;
  grow("protea", () => `${protea(30, 150, 44, 0.74)}${protea(-14, 236, -22, 1)}${clump(92, GREEN, 47, 16, 0.8)}`);
  // an aloe: thick toothed leaves, and its orange spikes
  const spike = (h, lean) => `<path d="M0 -40Q${lean * 0.3} ${-h * 0.7} ${lean} ${-h}" stroke="#8a5a34" stroke-width="7" fill="none"/>${at(lean, -h, lean * 0.2, 1, Array.from({ length: 12 }, (_, i) => { const w = 20 * (1 - i / 14); return [-1, 1].map((d) => `<path d="M0 ${64 - i * 9}q${d * w * 0.5} -2 ${d * w} 13q${-d * 9} 1 ${-d * w} -5Z" fill="${i > 8 ? "#f6b04a" : d > 0 ? "#d9562c" : "#ee7a3c"}"/>`).join(""); }).join("") + '<path d="M0 66V-46" stroke="#c44a24" stroke-width="4" stroke-linecap="round"/>')}`;
  grow("aloe", () => `${spike(306, 18)}${spike(244, -40)}${[[-76, 128, 0], [76, 128, 0], [-54, 156, 1], [54, 156, 1], [-30, 170, 0], [30, 170, 0], [-64, 96, 1], [64, 96, 1], [-10, 168, 1], [14, 134, 0]].map(([g, l, t]) => at(0, 4, g, 1, `<path d="M-17 0C-20 ${-l * 0.5} -8 ${-l * 0.8} 0 ${-l}C8 ${-l * 0.8} 20 ${-l * 0.5} 17 0Z" fill="${t ? "#7c9c70" : "#5d8060"}"/><path d="M4 -4C8 ${-l * 0.5} 4 ${-l * 0.8} 0 ${-l}C8 ${-l * 0.8} 20 ${-l * 0.5} 17 0Z" fill="#456650" opacity=".7"/>${[0.25, 0.42, 0.58, 0.72].map((q) => `<path d="M${-17 + q * 10} ${-l * q}l-6 -5l7 -3ZM${17 - q * 10} ${-l * q}l6 -5l-7 -3Z" fill="#d98a5c"/>`).join("")}`)).join("")}`);
  // birds of paradise
  const crane = (x, h, lean, d) => `<path d="M${x} 0Q${x} ${-h * 0.6} ${x + lean} ${-h}" stroke="#5f7d45" stroke-width="8" fill="none"/>${at(x + lean, -h, 0, [d, 1], '<path d="M4 -2C-2 -40 6 -74 24 -98C32 -66 26 -30 12 -4Z" fill="#f2992e"/><path d="M14 -4C24 -42 44 -66 66 -78C60 -46 42 -20 20 -2Z" fill="#e87722"/><path d="M6 -4C-14 -30 -18 -58 -10 -80C6 -58 12 -30 12 -4Z" fill="#f6b346"/><path d="M14 -6Q44 -26 78 -30Q56 -10 22 0Z" fill="#3d62a8"/><path d="M-12 10C0 -12 40 -14 104 -6C66 6 28 16 -6 14Z" fill="#7a9a4c"/><path d="M-4 -2C24 -12 60 -12 104 -6C60 -6 24 -2 -4 6Z" fill="#c8553a"/>')}`;
  const paddle = (g, l, t) => at(0, 0, g, 1, `<path d="M0 0V${-l * 0.5}" stroke="#56743f" stroke-width="7"/><path d="M0 ${-l * 0.4}C-34 ${-l * 0.56} -30 ${-l * 0.86} 0 ${-l}C30 ${-l * 0.86} 34 ${-l * 0.56} 0 ${-l * 0.4}Z" fill="${t ? "#5f8a4e" : "#48703f"}"/><path d="M0 ${-l * 0.42}V${-l * 0.95}" stroke="#a9c476" stroke-width="3.500"/>`);
  grow("crane", () => `${paddle(-30, 220, 0)}${paddle(26, 236, 0)}${paddle(-8, 260, 1)}${crane(-10, 268, -34, 1)}${crane(18, 200, 22, 1)}${paddle(-48, 150, 1)}${paddle(46, 156, 1)}`);
}
// the near tree and the rocks: in the picture, and again on their own to lie over the animals that walk behind them
const NEAR_TREE = () => `${at(812, 1336, 0, 1, acacia(540, PLAIN.lit, TRUNK_W, 15))}<path d="M560 1352Q700 1324 900 1338Q760 1374 560 1352Z" fill="#7b5f2c" opacity=".4"/>${at(822, 1376, 0, 1, clump(112, REED, 2))}${at(778, 1372, 0, 1, clump(70, LUSH, 4))}${at(852, 1380, 0, 1, clump(74, LUSH, 9))}${at(700, 1362, 0, 1, clump(54, LUSH, 5))}${at(104, 1366, 0, 1, rock(236, 134, ROCK_W))}${at(206, 1382, 0, 1, rock(112, 66, ROCK_W))}${at(16, 1384, 0, 1, clump(96, LUSH, 8))}${at(262, 1394, 0, 1, clump(58, REED, 6))}`;
save("scene-savanna-front", W, H, () => paint(NEAR_TREE()), { q: 80 });
save("scene-savanna", W, H, () => {
  const [bank] = river(1.18), [water] = river(1);
  const streak = (y, x1, x2, c, o) => `<path d="M${x1} ${y}Q${(x1 + x2) / 2} ${y - 9} ${x2} ${y}Q${(x1 + x2) / 2} ${y + 9} ${x1} ${y}Z" fill="${c}" opacity="${o}"/>`;
  const r = rng(31), ripples = Array.from({ length: 26 }, () => { const y = 1150 + r() * 330, x = r() * W, w = 24 + r() * 70; return streak(y, x - w, x + w, r() > 0.5 ? "#a9d8cf" : "#4f9ca6", 0.3); }).join("");
  return `<rect width="${W}" height="${H}" fill="url(#air)"/><circle cx="600" cy="640" r="520" fill="url(#glow)"/>
  ${[[250, 0.16], [190, 0.22], [146, 0.34]].map(([q, o]) => `<circle cx="600" cy="640" r="${q}" fill="#fff0b4" opacity="${o}"/>`).join("")}
  ${paint(`<circle cx="600" cy="640" r="108" fill="url(#sun)"/>${streak(470, -60, 330, "#ffdca2", 0.6)}${streak(508, 90, 480, "#ffe7b8", 0.6)}${streak(330, 420, 920, "#f9b987", 0.5)}${streak(362, 600, 900, "#ffd0a0", 0.5)}${streak(190, -40, 360, "#ef9a78", 0.45)}`)}
  ${paint(`${within("M-60 1010Q70 930 150 800Q176 756 214 752L300 748Q340 752 372 800Q470 940 640 1010Z", "url(#mount)", '<path d="M372 800Q470 940 640 1010H420Q330 900 306 748Z" fill="#8f6074" opacity=".45"/><path d="M110 870Q150 740 214 740H300Q350 744 410 860L372 826L350 862L318 812L292 872L262 818L232 858L204 812L176 850L154 822Z" fill="#fff3df"/><path d="M306 740Q350 744 410 860L372 826L350 862L324 820Z" fill="#e9c3b4"/>')}<path d="M-20 1010Q120 930 250 968T500 950Q700 890 900 968V1200H-20Z" fill="#c98f78"/><path d="M-20 1036Q180 976 400 1010T900 984V1200H-20Z" fill="#cf9f70"/>`)}
  <rect y="850" width="${W}" height="230" fill="url(#mist)"/>
  ${paint(`${[[36, 1052, 74, 3], [330, 1046, 62, 7], [430, 1050, 84, 11], [548, 1046, 56, 13]].map(([x, y, h, e]) => at(x, y, 0, 1, acacia(h, PLAIN.far, ["#a87a58", "#bd8f66"], e))).join("")}${turf([[-20, 1054], [260, 1034], [560, 1052], [880, 1028]], "#e6c169", "#f2d583", 5, 16)}${at(150, 1104, 0, 1, acacia(200, PLAIN.mid, ["#7d5138", "#b27a4d"], 5))}${turf([[-20, 1112], [240, 1092], [560, 1112], [880, 1086]], "#d3b458", "#e8d075", 15, 20)}${dabs(12, 1120, 1400, "#f3d584", 7, 0.6)}`)}
  ${paint(`${turf([[-20, 1236], [260, 1196], [600, 1226], [880, 1176]], "#b9a34a", "#d4c062", 6, 26)}${dabs(16, 1230, 1560, "#efcf78", 27, 0.55)}${dabs(12, 1240, 1560, "#8a8038", 8, 0.35)}<path d="${bank}" fill="#a97b3c"/>${within(water, "url(#water)", ripples)}`)}
  ${paint(NEAR_TREE())}
  ${MEADOW()}`;
},
  { q: 78, defs: lin("air", [[0, "#e98a6e"], [0.14, "#f2a274"], [0.28, "#f9c486"], [0.42, "#fde3a8"], [0.56, "#fff0c8"], [1, "#dcb75c"]]) + rad("glow", [[0, "#fff6c8", 0.9], [0.5, "#ffe7a4", 0.4], [1, "#ffe7a4", 0]]) + lin("sun", [[0, "#ffe27e"], [1, "#f8ae48"]]) + lin("mount", [[0, "#9c6e86"], [0.6, "#c08a8a"], [1, "#e0ad8c"]]) + lin("water", [[0, "#ffe9b0"], [0.2, "#bfd6b4"], [0.55, "#6fb5b4"], [1, "#4a97a3"]]) + lin("mist", [[0, "#ffe6ae", 0], [0.8, "#ffe6ae", 0.55], [1, "#ffe6ae", 0.55]]) });

// the volcano at dusk
const DUSK = ["#4b2736", "#6d3840", "#93504a", "#bb6f55"];
save("scene-volcano", W, H, () => `<rect width="${W}" height="${H}" fill="url(#air)"/>
  <g fill="#fff6d8">${(() => { const r = rng(77); return Array.from({ length: 46 }, () => `<circle cx="${(r() * W).toFixed()}" cy="${(r() * 560).toFixed()}" r="${(1.4 + r() * 2.6).toFixed(1)}" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`).join(""); })()}</g>
  <ellipse cx="430" cy="560" rx="430" ry="330" fill="url(#glow)"/>
  ${paint(`<path d="M-20 1130Q90 1000 210 1040T480 1060Q700 980 900 1070V1300H-20Z" fill="#7b5272"/>${at(430, 1190, 0, 1, volcano(560, { c: DUSK }))}`)}
  ${paint(`${[[-10, 150], [130, 110], [250, 90], [640, 96], [760, 126], [880, 160]].map(([x, h], i) => at(x, 1230, 0, 1, crown(h, h * 0.8, CROWN.dusk, i + 60, 18))).join("")}${turf([[-20, 1220], [230, 1200], [600, 1214], [880, 1190]], "#4f6d45", "#66854f", 11, 20)}${turf([[-20, 1370], [300, 1320], [620, 1350], [880, 1310]], "#3f5c3e", "#547547", 12, 26)}${dabs(14, 1380, H, "#688a4c", 13, 0.5)}`)}
  ${paint(`${at(110, 1470, 0, 1, rock(210, 120, ["#3c3a4c", "#57536a", "#77718a", "#988fa2"]))}${at(760, 1450, 0, 1, rock(170, 96, ["#3c3a4c", "#57536a", "#77718a", "#988fa2"]))}${at(-10, 1740, 22, 1, palm(470, ["#1f4238", "#2a5443", "#7a9a68"]))}${at(880, 1730, -22, 1, palm(480, ["#1f4238", "#2a5443", "#7a9a68"], { bend: -0.35 }))}${at(70, 1860, -6, 1, monstera(250, ["#22493c", "#2f5e47", "#86a974"]))}${at(800, 1860, 8, 1, monstera(250, ["#22493c", "#2f5e47", "#86a974"]))}`)}`,
  { q: 74, defs: lin("air", [[0, "#3c2f5c"], [0.2, "#7a4a74"], [0.4, "#d9785f"], [0.55, "#f6b56a"], [0.68, "#f9d18c"], [1, "#4f6d45"]]) + rad("glow", [[0, "#ffd58a", 0.8], [1, "#ffb56a", 0]]) });

// the clearing (the first screen): the sky and the volcano far off …
// (its sky and clouds are the page's, so they can move: Sky in art.tsx)
save("clearing-back", W, H, () => `${paint(`<path d="M-20 1090Q140 960 330 1010T900 990V1300H-20Z" fill="#9cc3a4"/>${at(486, 1120, 0, 1, volcano(330))}`)}
  ${paint(`${[[-20, 150], [130, 104], [240, 84], [370, 66], [620, 74], [730, 100], [870, 150]].map(([x, h], i) => at(x, 1140, 0, 1, crown(h, h * 0.86, CROWN.far, i + 40, 18))).join("")}${[[30, 110], [830, 120]].map(([x, h], i) => at(x, 1176, 0, 1, crown(h, h * 0.76, CROWN.mid, i + 50, 18))).join("")}`)}`,
  { q: 78 });
// the clouds that drift: by day, over the plains, at dusk
Object.entries({ day: ["#dcefe9", "#fffdf4"], gold: ["#fbdca0", "#fff3d2"], dusk: ["#6a4570", "#8a5a7c"] }).forEach(([n, [under, top]]) =>
  save(`cloud-${n}`, 300, 160, () => fur(`${at(150, 100, 0, 1.2, `<g fill="${under}"><circle cx="-62" cy="2" r="34"/><circle cx="-20" cy="-22" r="46"/><circle cx="34" cy="-12" r="40"/><circle cx="74" cy="6" r="28"/><rect x="-96" y="0" width="198" height="36" rx="18"/></g><g fill="${top}"><circle cx="-60" cy="-6" r="29"/><circle cx="-22" cy="-29" r="39"/><circle cx="32" cy="-20" r="34"/><circle cx="72" cy="0" r="22"/><rect x="-86" y="-8" width="178" height="28" rx="14"/></g>`)}`), { q: 84 }));
// … and the ground, with the way through it and a great tree at either side
save("clearing-ground", W, H, () => paint(`${turf([[-20, 1160], [250, 1136], [520, 1150], [880, 1130]], "#a6cd62", "#b8da74", 21, 14)}${turf([[-20, 1290], [240, 1236], [560, 1244], [880, 1226]], "#8bbc50", "#a0cc62", 22, 20)}${dabs(20, 1270, H, "#b6da70", 23)}${dabs(14, 1290, H, "#639a43", 24, 0.45)}${trail(486, 1146, ["#a97c48", "#e2ba76", "#f3d79c"])}`)
  + paint(`${at(120, 1376, 0, 1, rock(150, 84, ROCK))}${at(196, 1386, 0, 1, rock(80, 46, ROCK))}${at(745, 1346, 0, 1, rock(140, 80, ROCK))}${at(40, 1392, 0, 1, tuft(90, LEAF.lime))}${at(820, 1364, 0, 1, tuft(84, LEAF.lime))}`), { q: 78 });
const MOSS = ["#4d7a35", "#6b9c42", "#93c057"], SHROOM = ["#c9622c", "#e58a44", "#f8cf94"], TOAD = ["#a8321c", "#d14a2a", "#fff3da"];
const moss = (x, y, w, rot, seed) => { const r = rng(seed), P = Array.from({ length: 16 }, (_, n) => { const q = (n / 15) * 2 - 1; return [q * w * 0.5, r() * 16 * (1 - q * q), 3 + (1 - q * q) * (5 + r() * 8)]; }); return at(x, y, rot, 1, [[0, 5, 1.1], [0, 0, 0.95], [-2, -4, 0.55]].map(([dx, dy, k], n) => `<g fill="${MOSS[n]}">${P.map(([X, Y, q]) => `<circle cx="${(X + dx).toFixed(1)}" cy="${(Y + dy).toFixed(1)}" r="${(q * k).toFixed(1)}"/>`).join("")}</g>`).join("")); };
// a mushroom like a shelf on the bark, and a toadstool in the grass
const shelf = (x, y, s) => at(x, y, 4, s, `<path d="M-14 6Q14 20 46 4Q30 16 -14 16Z" fill="#6d4a31" opacity=".5"/><path d="M-14 -8Q20 -24 50 0Q46 12 -14 10Z" fill="${SHROOM[1]}"/><path d="M-14 4Q20 14 50 0Q46 13 -14 12Z" fill="${SHROOM[2]}"/><path d="M-10 -7Q18 -18 40 -4" stroke="${SHROOM[2]}" stroke-width="3" fill="none" opacity=".7"/>`);
const toad = (x, y, s, rot = 0) => at(x, y, rot, s, `<path d="M-8 0Q-5 -20 -7 -34H7Q5 -20 9 0Q0 5 -8 0Z" fill="${TOAD[2]}"/><path d="M2 -34H7Q5 -20 9 0Q5 3 2 2Z" fill="#dcc7a0"/><path d="M-27 -32Q-24 -62 0 -62Q24 -62 27 -32Q0 -23 -27 -32Z" fill="${TOAD[1]}"/><path d="M6 -61Q24 -58 27 -32Q18 -29 8 -28Q18 -44 6 -61Z" fill="${TOAD[0]}"/><g fill="${TOAD[2]}"><circle cx="-11" cy="-44" r="4.5"/><circle cx="3" cy="-52" r="3.6"/><circle cx="13" cy="-39" r="4"/><circle cx="-2" cy="-35" r="2.6"/></g>`);
const daisy = (x, y, s, c = "#fff8e6") => at(x, y, 0, s, `<path d="M0 0Q3 -14 0 -30" stroke="#4d7a35" stroke-width="3" fill="none"/>${[0, 60, 120, 180, 240, 300].map((g) => at(0, -32, g, 1, `<ellipse cy="-8" rx="4.6" ry="8" fill="${c}"/>`)).join("")}<circle cy="-32" r="4.6" fill="#f2b233"/>`);
// ivy winding up over the bark
const ivy = (P, seed) => { const r = rng(seed); return `<path d="M${P.map((q) => q.join(" ")).join("L")}" stroke="#3d6b34" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round"/>${P.map(([x, y], n) => at(x, y, (n % 2 ? 62 : -62) + (r() - 0.5) * 40, 0.8 + r() * 0.45, `<path d="M0 3Q-21 -4 -15 -22Q-8 -25 0 -40Q8 -25 15 -22Q21 -4 0 3Z" fill="${n % 3 ? "#4b8a41" : "#76ad48"}"/><path d="M0 2V-30" stroke="#bcdd8b" stroke-width="2"/>`)).join("")}`; };
const wind = (x, top, foot, sway) => Array.from({ length: 19 }, (_, n) => [Math.round(x + Math.sin(n * 0.62) * sway), Math.round(foot + ((top - foot) * n) / 18)]);
// a great tree, its foot in the grass; drawn for the left side, the right one is turned round (with its own plants)
const great = (seed, right) => `<ellipse cx="190" cy="1424" rx="230" ry="40" fill="#5d9140" opacity=".5"/>
  ${limb([[150, 800], [220, 720], [266, 560], [286, 370]], 34, 18, BARK.warm)}
  ${at(116, 1400, 0, 1, greatTrunk(94, 1240, BARK.warm, seed, !right))}
  ${moss(246, 1382, 104, 14, seed)}${moss(196, 1300, 84, 62, seed + 1)}
  ${right ? `${shelf(196, 1110, 0.95)}${shelf(192, 1160, 1.2)}${ivy(wind(168, 560, 1290, 24), 8)}` : `${ivy(wind(166, 985, 1330, 20).filter((_, n) => n % 2 === 0), 3)}${shelf(196, 1030, 1.15)}${shelf(198, 1078, 0.85)}`}
  ${right ? `${at(300, 1432, 0, 1, tuft(74, LEAF.lime, { seed: 9 }))}${toad(352, 1444, 0.8, 6)}${toad(250, 1462, 1.05, -5)}${daisy(214, 1484, 0.95)}${daisy(384, 1462, 0.8)}`
    : `${at(236, 1452, 0, 1, tuft(84, LEAF.lime, { seed: 5 }))}${toad(300, 1456, 1.1, -4)}${toad(334, 1462, 0.74, 9)}${daisy(372, 1452, 0.9)}${daisy(270, 1488, 0.8)}`}
  ${[-46, -14, 20, 52].map((g, n) => at(150, 1478, g, 1, palm(118 - (n % 2) * 22, n % 2 ? G.lime : G.mid, { n: 13, wide: 0.3 }))).join("")}`;
save("tree-left", 420, 1500, () => paint(great(4, false)), { q: 82 });
save("tree-right", 420, 1500, () => paint(`${at(420, 0, 0, "-1 1", great(9, true))}`), { q: 82 });
// their crowns, which stir on their own
save("crown-left", 420, 520, () => paint(`${at(270, 330, 0, 1, crown(150, 130, CROWN.near, 14))}${at(70, 210, 0, 1, crown(230, 190, CROWN.near, 11, 34))}`), { q: 80 });
save("crown-right", 420, 520, () => paint(`${at(150, 300, 0, 1, crown(140, 124, CROWN.near, 24))}${at(350, 220, 0, 1, crown(230, 196, CROWN.near, 21, 34))}`), { q: 80 });
// a bough across the top, with a creeper wound round it and hanging from it in loops
const IVY = [["#2f6e3f", "#4a9150", "#b5dc8c"], ["#5b9136", "#7fb548", "#dcf0a8"], ["#27603f", "#397c4c", "#9ccb86"], ["#74a843", "#98c75a", "#eaf6bd"]];
const BOUGH = [[-30, 262], [60, 212], [130, 184], [210, 166], [330, 158], [470, 162], [600, 152], [720, 126], [890, 76]];
const boughAt = (x) => { const i = Math.max(1, BOUGH.findIndex(([q]) => q >= x)), [a, b] = [BOUGH[i - 1], BOUGH[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
// over the front, from under the bough at x to its top a little further on
const wrap = (x, run = 62) => Array.from({ length: 13 }, (_, i) => { const u = i / 12, X = x + run * u; return [X, boughAt(X) + Math.cos(Math.PI * u) * (u < 0.5 ? 37 : 30)]; });
// a loop hanging under it, from x1 to x2
const loop = (x1, x2, sag) => Array.from({ length: 21 }, (_, i) => { const u = i / 20, y1 = boughAt(x1) + 34, y2 = boughAt(x2) + 34; return [x1 + (x2 - x1) * u, y1 + (y2 - y1) * u + Math.sin(Math.PI * u) ** 0.85 * sag]; });
const drop = (x, y, l, sway) => Array.from({ length: 15 }, (_, i) => [x + Math.sin(i * 0.5) * sway, y + (l * i) / 14]);
const shadow = (P) => `<path d="M${P.map(([x, y]) => `${x + 5} ${y + 8}`).join("L")}" stroke="#4d3018" stroke-width="12" opacity=".4" fill="none" stroke-linecap="round"/>`;
const branch = () => `
  ${creeper(loop(-20, 176, 34), IVY, { seed: 3, w: 6, size: 20 })}${creeper(loop(470, 690, 30), IVY, { seed: 8, w: 6, size: 20 })}
  ${within("M-20 216Q120 120 330 128Q560 142 880 40V112Q600 206 360 190Q160 184 -20 300Z", BARK.warm[1], `<path d="M-20 260Q180 150 380 170Q600 190 880 90V140Q600 230 360 210Q160 200 -20 320Z" fill="${BARK.warm[0]}"/><path d="M-20 224Q140 134 330 138Q560 152 880 50" stroke="${BARK.warm[2]}" stroke-width="13" fill="none"/>${[[40, 150, 4], [180, 170, -6], [300, 190, 8], [420, 150, -2], [560, 170, 6], [700, 150, -8], [90, 90, 16], [480, 120, 14]].map(([x, l, o], i) => `<path d="M${Array.from({ length: 9 }, (_, j) => `${x + (l * j) / 8} ${(boughAt(x + (l * j) / 8) + o + Math.sin(j + i) * 1.6).toFixed(1)}`).join("L")}" stroke="${i % 2 ? BARK.warm[0] : BARK.warm[2]}" stroke-width="3" opacity=".6" fill="none" stroke-linecap="round"/>`).join("")}${[30, 262, 420, 640, 790].map((x) => shadow(wrap(x))).join("")}`)}
  ${[30, 262, 420, 640, 790].map((x, i) => creeper(wrap(x), IVY, { seed: 20 + i, every: 34, size: 25 })).join("")}
  ${creeper(loop(92, 270, 56), IVY, { seed: 5 })}${creeper(loop(322, 428, 26), IVY, { seed: 6 })}${creeper(loop(480, 648, 60), IVY, { seed: 13 })}${creeper(loop(700, 880, 44), IVY, { seed: 16 })}
  ${[[...loop(92, 270, 56)[12], 62], [...loop(322, 428, 26)[9], 48], [...loop(480, 648, 60)[8], 70]].map(([x, y, l], i) => creeper(drop(x, y, l, 4), IVY, { seed: 30 + i, w: 5, every: 20, size: 19, fade: true })).join("")}`;
save("bough", W, 420, () => paint(`${at(60, 0, 0, 1, crown(250, 120, CROWN.near, 71))}${at(430, -40, 0, 1, crown(280, 100, CROWN.near, 72))}${at(800, 0, 0, 1, crown(250, 130, CROWN.near, 73))}${branch()}`), { q: 82 });
// the monkeys': the same, 150 lower, under crowns that are whole (nothing above hides their tops)
save("branch", W, 520, () => paint(at(0, 150, 0, 1, `${at(210, 40, 0, 1, crown(130, 74, CROWN.mid, 74))}${at(660, 14, 0, 1, crown(130, 72, CROWN.mid, 75))}${at(30, 24, 0, 1, crown(190, 126, CROWN.near, 76))}${at(846, -8, 0, 1, crown(190, 118, CROWN.near, 77))}${branch()}`)), { q: 82 });
// … and two more hanging free, for the wind
save("hang-1", 120, 270, () => paint(creeper(drop(68, 18, 216, 5), IVY, { seed: 8, w: 7, every: 25, size: 25, fade: true })), { q: 82 });
save("hang-2", 120, 320, () => paint(creeper(drop(51, 18, 268, 6), IVY, { seed: 9, w: 7, every: 25, size: 26, fade: true })), { q: 82 });

// ------------------------------------------------------------------ the leaves the guest parts
// (the curtain round the opening is made of these same leaves, each on its own so the wind can move it: Curtain in art.tsx)
// the leaves that close over the opening and part on the invitation: three kinds in the crowns' greens and brush, stood up in layers like the edge of a jungle. 11 and 12 are the thickets behind (they do the covering)
save("leaf-palm", 900, 1100, () => gouache(lift(at(360, 1070, 0, 1, palm(930, G.mid, { ...PALM, bend: 0.3 })))), { q: 76, width: 560 });
save("leaf-split", 1120, 1100, () => gouache(lift(at(560, 900, 0, 1, monstera(800, DARK)))), { q: 76, width: 640 });
const long = (l, c, bend, seed, tears = [0.36, 0.55, 0.72], fat = 0.2) => banana(l, l * fat, c, { tears, lean: bend * 220, seed });
const frond = (l, c, bend, more = {}) => palm(l, c, { ...PALM, bend, ...more });
const thicket = (list) => at(60, 0, 0, 1, `<ellipse cx="500" cy="610" rx="360" ry="400" fill="#1a4a30"/>${[[500, 720, 0, 620], [450, 760, -36, 610], [550, 760, 36, 610], [450, 850, -72, 470], [550, 850, 72, 470], [470, 890, -112, 400], [530, 890, 112, 400], [440, 1010, -22, 480], [560, 1010, 24, 480], [500, 1060, 2, 470]].map(([x, y, g, l], i) => {
  const c = [["#1a4a30", "#235839", "#4f8a50"], DARK, NEAR, ["#1d5140", "#27634c", "#5b9a72"]][+list[i][1]], up = list[i][0] === "s" ? [Math.sin((g * Math.PI) / 180) * l * 0.3, -Math.cos((g * Math.PI) / 180) * l * 0.3] : [0, 0];
  return lift(at(x + up[0], y + up[1], g, 1, list[i][0] === "s" ? monstera(l * 0.66, c) : list[i][0] === "p" ? frond(l, c, 0.12) : long(l, c, 0.1, i + 3, [0.6], 0.23)));
}).join("")}`);
Object.entries({
  1: [1120, () => at(560, 900, 0, 1, monstera(800, G.mid))],
  2: [1120, () => at(560, 900, 0, 1, monstera(800, G.deep))],
  3: [900, () => at(400, 1070, 0, 1, frond(930, G.lime, 0.2))],
  4: [1120, () => at(560, 900, 0, 1, monstera(800, G.mist))],
  5: [900, () => at(360, 1070, 0, 1, frond(930, G.mist, 0.3))],
  6: [820, () => at(380, 1070, 0, 1, frond(930, DARK, 0.14))],
  7: [620, () => at(290, 1070, 0, 1, long(1020, G.mist, 0.3, 4))],
  8: [600, () => at(280, 1070, 0, 1, long(1020, G.lime, 0.3, 7, [0.45, 0.68]))],
  9: [620, () => at(280, 1070, 0, 1, long(1020, G.mid, 0.3, 11, [0.3, 0.62]))],
  10: [1120, () => at(560, 900, 0, 1, monstera(800, G.lime))],
  11: [1120, () => thicket(["l0", "s1", "p3", "p1", "l0", "l3", "l1", "s2", "p0", "s3"])],
  12: [1120, () => thicket(["p2", "l3", "s0", "l1", "p2", "l0", "l3", "l1", "s3", "p1"])],
}).forEach(([n, [w, draw]]) => save(`shut-${n}`, w, 1100, () => gouache(n > 10 ? draw() : lift(draw())), { q: 76, width: Math.round(w * (n > 10 ? 0.66 : 0.78)) }));
save("liana", 120, 700, () => paint(creeper(Array.from({ length: 30 }, (_, i) => [62 + Math.sin(i * 0.45) * 5, -10 + i * 24]), IVY, { seed: 12, w: 12, every: 44, size: 32 })), { q: 82, width: 90 });
// the garlands of big leaves between the places: dark leaves behind (they do the covering), fronds growing up, and a
// front row laid like roof tiles from the edges in to the middle, so each leaf hides the next one's stalk.
// Leaves hang from their underside (the page's own for the wood; under-… for the plains and the dusk)
// the middle leaf's stalk is tucked away
const CAP = '<clipPath id="cap"><path d="M200 0H640V252H200Z"/></clipPath>';
const garland = (dark, tones, seed) => {
  const r = rng(seed), leafy = (k, l, c, i) => (k === "s" ? monstera(l, c) : k === "p" ? palm(l * 1.12, c, { n: 17, wide: 0.4, thick: 0.045, bend: 0.14 }) : k === "e" ? calathea(l * 1.12, l * 0.27, c, { lean: 14 }) : banana(l * 1.2, l * 0.27, c, { tears: [0.42, 0.66], lean: 18, seed: seed + i }));
  const behind = Array.from({ length: 16 }, (_, i) => at(i * 58 - 6, i % 2 ? 196 : 226, (i % 2 ? 180 : 0) + (r() - 0.5) * 50, 1, monstera((i % 2 ? 82 : 92) + r() * 14, dark))).join("");
  const up = Array.from({ length: 13 }, (_, i) => lift(at(i * 72 - 2, 226, (i - 6) * 3 + (r() - 0.5) * 34, 1, leafy("pbpsbpepbspbp"[i], [112, 88, 102, 82, 96, 104, 80, 104, 90, 84, 110, 92, 106][i], tones[(i * 2 + 1) % tones.length], i)))).join("");
  const front = Array.from({ length: 6 }, (_, i) => [-1, 1].map((side) => lift(at(430 + side * (345 - i * 66), 210 + (i % 2 ? 6 : -4), side * (90 + (i % 2 ? 14 : -20) + (r() - 0.5) * 12), 1, leafy((side < 0 ? "sbespb" : "esbpse")[i], 122 + r() * 18, tones[(i + (side < 0 ? 0 : 2)) % tones.length], i)))).join("")).join("");
  return gouache(at(0, -22, 0, 1, `<path d="M-20 176Q90 158 210 172T430 168T650 174T880 166V252Q770 264 650 250T430 256T210 250T-20 258Z" fill="${dark[0]}"/>${behind}${up}${front}${lift(`<g clip-path="url(#cap)">${at(426, 262, -14, 1, monstera(112, tones[1]))}</g>`)}`));
};
save("band-jungle", W, 330, () => garland(["#1d5033", "#256039", "#4f8f55"], [G.mid, G.lime, G.deep, G.mist, DARK], 5), { q: 82, defs: CAP });
// out of the wood and onto the plains: still the wood's fresh greens, with sunlit gold and hibiscus among them
const SUNLIT = ["#c8932f", "#e6b94a", "#fff0b8"];
save("band-savanna", W, 330, () => garland(["#1f5233", "#2a633c", "#5a9655"], [G.mid, G.lime, G.deep, SUNLIT, G.lime, DARK], 11)
  + [[104, 196, 1.15, 0], [150, 226, 0.8, 1], [392, 222, 0.85, 1], [452, 192, 1.25, 0], [700, 226, 0.8, 0], [752, 190, 1.15, 1]].map(([x, y, s, k], i) => lift(bloom(x, y, s, k ? ["#ffc65a", "#d9822c"] : ["#f0714a", "#b93a26"], i * 31))).join(""), { q: 84, defs: CAP });
save("band-dusk", W, 330, () => garland(["#16302f", "#1c3b38", "#42685a"], [["#1f4238", "#2a5443", "#7a9a68"], ["#35604a", "#447355", "#9dbb82"], ["#1b3a3d", "#264c4c", "#6f958a"], ["#2c4a3c", "#3a5d48", "#8aa673"]], 23), { q: 82, defs: CAP });
const HANG = [["p", 30, 176, 185], ["l", 128, 190, 148], ["s", 236, 172, 111], ["p", 330, 186, 170], ["l", 430, 172, 141], ["p", 540, 192, 178], ["s", 640, 184, 111], ["l", 736, 170, 148], ["p", 836, 188, 185]];
const under = (c) => gouache(HANG.map(([k, x, a, l], i) => lift(at(x, 0, a, 1, k === "p" ? palm(l, c[i % 3], { n: 17, wide: 0.36, thick: 0.04, bend: 0.16 }) : k === "s" ? monstera(l, c[i % 3]) : banana(l, l * 0.2, c[i % 3], { tears: [0.5], lean: 16, seed: i + 3 })))).join(""));
save("under-savanna", W, 300, () => under([G.mid, SUNLIT, G.lime]), { q: 82 });
save("under-dusk", W, 300, () => under([["#1f4238", "#2a5443", "#7a9a68"], ["#2c4a3c", "#3a5d48", "#8aa673"], ["#1b3a3d", "#264c4c", "#6f958a"]]), { q: 80 });

// ------------------------------------------------------------------ the things
/** a board of pale wood, w x h, its ends sawn unevenly */
const plank = (x, y, w, h, seed, c = ["#c08a50", "#e2b577", "#f0cd95"]) => {
  const r = rng(seed), j = () => r() * 12 - 6;
  const d = `M${x + j()} ${y + 4}Q${x + w / 2} ${y + j() - 2} ${x + w + j()} ${y + 3}L${x + w + 7 + j()} ${y + h * 0.4}L${x + w + j()} ${y + h - 3}Q${x + w / 2} ${y + h + j()} ${x + j()} ${y + h - 2}L${x - 7 + j()} ${y + h * 0.62}Z`;
  const grain = Array.from({ length: 4 }, (_, i) => `<path d="M${x + r() * w * 0.3} ${y + h * (0.2 + i * 0.2)}q${w * 0.2} ${j()} ${w * (0.35 + r() * 0.3)} ${j() * 0.6}" stroke="${c[0]}" stroke-width="3" opacity=".5" fill="none" stroke-linecap="round"/>`).join("");
  return within(d, c[1], `<path d="M${x - 20} ${y + h * 0.86}H${x + w + 20}V${y + h + 20}H${x - 20}Z" fill="${c[0]}" opacity=".8"/><path d="M${x - 20} ${y - 10}H${x + w + 20}V${y + h * 0.1}H${x - 20}Z" fill="${c[2]}"/>${grain}`);
};
/** a laid rope along a line of points: three strands twisted round each other, lit from the left */
const rope = (P, w = 22) => {
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const on = (l) => { let i = 1; while (i < P.length - 1 && L[i] < l) i++; const t = (l - L[i - 1]) / (L[i] - L[i - 1] || 1), [a, b] = [P[i - 1], P[i]]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI - 90]; };
  const all = L[L.length - 1], step = w * 0.46, n = Math.max(1, Math.round(all / step)), h = w / 2, d = `M${P.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}`;
  const lay = Array.from({ length: n }, (_, i) => { const [x, y, a] = on(((i + 0.5) * all) / n); return at(x, y, a, 1, `<path d="M${-h * 1.04} ${h * 0.62}C${-h * 0.5} ${h * 0.5} ${h * 0.3} ${-h * 0.5} ${h * 1.02} ${-h * 0.72}C${h * 1.16} ${-h * 0.3} ${h * 0.7} ${h * 0.1} ${h * 0.2} ${h * 0.45}C${-h * 0.3} ${h * 0.85} ${-h * 0.9} ${h * 1.1} ${-h * 1.04} ${h * 0.62}Z" fill="#d3a666" stroke="#81572b" stroke-width="${w * 0.085}"/><path d="M${-h * 0.78} ${h * 0.66}C${-h * 0.3} ${h * 0.5} ${h * 0.05} ${h * 0.12} ${h * 0.45} ${-h * 0.22}" stroke="#f3d8a2" stroke-width="${w * 0.13}" fill="none" stroke-linecap="round"/>`); }).join("");
  return `<path d="${d}" stroke="#81572b" stroke-width="${w * 0.94}" fill="none"/>${lay}<path d="${d}" transform="translate(${h * 0.55} 0)" stroke="#5c3a18" stroke-width="${w * 0.34}" fill="none" opacity=".2"/>`;
};
const curve = ([a, b, c, d], n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]); });
/** what the sign hangs by: the rope comes down to a wrapped knot, and its loop goes through a hole in the board */
const hitch = (x, s) => at(x, 0, 0, `${s} 1`, `<ellipse cx="0" cy="268" rx="24" ry="17" fill="#b27c43"/><ellipse cx="0" cy="269" rx="19" ry="13" fill="#4d3018"/>
  <path d="M-10 196C-34 214 -26 246 -4 272M14 196C38 214 30 246 8 272" stroke="#6d4722" stroke-width="20" fill="none" opacity=".28"/>
  ${rope(curve([[-4, 178], [-32, 204], [-26, 240], [-5, 268]]), 18)}${rope(curve([[4, 178], [32, 204], [26, 240], [5, 268]]), 18)}
  ${rope([[0, -110], [0, 30], [0, 170]], 24)}
  ${[[-5, -14], [-2, -7], [2, 0], [5, 7], [8, 14]].map(([k, l]) => `<path d="M20 196Q${30 + k} 214 ${34 + k * 1.3} ${234 + l * 0.3}" stroke="${k % 2 ? "#c99a5a" : "#e6c489"}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`).join("")}${rope(curve([[14, 188], [24, 196], [28, 206], [31, 219]], 10), 14)}
  ${[146, 162, 178, 194].map((y, i) => rope(curve([[-21 + (i % 2), y - 1], [-10, y + 7], [10, y + 5], [21 - (i % 2), y - 5]], 10), 18)).join("")}`);
const nail = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#6d4a2c"/><circle cx="${x - 2}" cy="${y - 3}" r="4" fill="#b98d5c"/>`;
// a broad old board: grain that bends round its knots, split and worn at the ends. knots: [x, y, size] inside it
const board = (x, y, w, h, seed, knots, [shade, body, light, line] = ["#b98146", "#dcae6c", "#efcd92", "#b27c43"]) => {
  const r = rng(seed), n = Math.round(h / 24), end = (s) => Array.from({ length: n + 1 }, (_, i) => [x + (s ? w : 0) + (r() - 0.5) * 15 + (s ? -1 : 1) * (i === 0 || i === n ? 9 : 0), y + (h * i) / n]);
  const edge = (yy) => Array.from({ length: 9 }, (_, i) => [x + 14 + ((w - 28) * i) / 8, yy + (r() - 0.5) * 6]);
  const d = `M${[...edge(y), ...end(1).slice(1, -1), ...edge(y + h).reverse(), ...end(0).slice(1, -1).reverse()].map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}Z`;
  const bend = (X, Y) => knots.reduce((q, [kx, ky, s]) => { const u = (X - x - kx) / (s * 2.6), v = Y - y - ky; return q + Math.sign(v || 1) * s * 1.25 * Math.exp(-u * u) * Math.exp(-Math.abs(v) / (s * 2.2)); }, Y);
  const grain = Array.from({ length: Math.round(h / 13) }, (_, i) => {
    const Y = y + 12 + i * 13 + r() * 5, a = x + (r() < 0.4 ? 0 : r() * w * 0.4), b = Math.min(x + w, a + w * (0.3 + r() * 0.6)), m = Math.round((b - a) / 14);
    return `<path d="M${Array.from({ length: m + 1 }, (_, j) => { const X = a + ((b - a) * j) / m; return `${X.toFixed(1)} ${(bend(X, Y) + Math.sin(X / 70 + i) * 2).toFixed(1)}`; }).join("L")}" stroke="${i % 3 ? line : light}" stroke-width="${(1.6 + r() * 1.8).toFixed(1)}" opacity="${(0.3 + r() * 0.3).toFixed(2)}" fill="none" stroke-linecap="round"/>`;
  }).join("");
  const crack = (X, Y, l) => `<path d="M${X} ${Y - 4}L${X + l} ${Y + 2}L${X} ${Y + 5}Z" fill="#7d5229"/>`;
  return lift(within(d, body, `<path d="M${x - 9} ${y - 9}H${x + w + 9}V${y + 11}Q${x + w / 2} ${y + 7} ${x - 9} ${y + 12}Z" fill="${light}"/><path d="M${x - 9} ${y + h - 13}Q${x + w / 2} ${y + h - 9} ${x + w + 9} ${y + h - 14}V${y + h + 9}H${x - 9}Z" fill="${shade}"/>${grain}
    ${knots.map(([kx, ky, s]) => at(x + kx, y + ky, 6, 1, `<ellipse rx="${s}" ry="${s * 0.66}" fill="${line}" opacity=".55"/><ellipse rx="${s * 0.66}" ry="${s * 0.42}" fill="${body}"/><ellipse rx="${s * 0.4}" ry="${s * 0.26}" fill="#8f5f31"/>`)).join("")}
    <path d="M${x - 9} ${y}h22q-8 ${h / 2} 0 ${h}h-22ZM${x + w + 9} ${y}h-22q8 ${h / 2} 0 ${h}h22Z" fill="${shade}" opacity=".5"/>${crack(x + 4, y + h * 0.34, 58)}${at(2 * x + w, 0, 0, "-1 1", crack(x + 4, y + h * 0.66, 74))}`));
};
/** moss grown over an edge: a soft bank along the top, hanging down in uneven fingers. w wide, 0,0 the middle of its top */
const mossBank = (w, seed) => {
  const r = rng(seed), n = Math.round(w / 15), top = Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1; return [u * w * 0.5, 6 - (1 - u * u) * (9 + r() * 7), 8 + (1 - u * u) * 5 + r() * 3]; });
  // tufts that hang over: strings of ever smaller clumps, long and short
  const hang = top.slice(1, -1).flatMap(([x], i) => { const l = [2, 4, 1, 3, 2, 5, 1][(i + seed) % 7], lean = (r() - 0.5) * 3; return Array.from({ length: l }, (_, j) => [x + lean * j + (r() - 0.5) * 3, 12 + j * 7.5, 8.4 - j * 1.35]); });
  const dots = (P, dx, dy, k, c) => `<g fill="${c}">${P.map(([x, y, q]) => `<circle cx="${(x + dx).toFixed(1)}" cy="${(y + dy).toFixed(1)}" r="${(q * k).toFixed(1)}"/>`).join("")}</g>`;
  return `${dots([...top, ...hang], 0, 5, 1.1, MOSS[0])}${dots([...hang, ...top], -0.5, 0, 0.94, MOSS[1])}${dots(hang, -2, -2.5, 0.45, MOSS[2])}${dots(top, -2, -4, 0.62, MOSS[2])}${Array.from({ length: n * 2 }, () => `<circle cx="${((r() - 0.5) * w * 0.8).toFixed(1)}" cy="${(r() * 18).toFixed(1)}" r="1.9" fill="#b9dc84"/>`).join("")}`;
};
const sprout = (x, y, s, rot, c) => at(x, y, rot, s, `<path d="M0 0Q2 -20 0 -42" stroke="${c[0]}" stroke-width="3.6" fill="none"/>${[[-14, -50], [-24, 48], [-34, -40], [-42, 4]].map(([y0, g]) => at(0, y0, g, 1, `<path d="M0 0Q-9 -11 0 -25Q9 -11 0 0Z" fill="${c[1]}"/><path d="M0 -2V-19" stroke="${c[2]}" stroke-width="1.6"/>`)).join("")}`);
save("sign", 760, 1000, () => fur(at(0, 100, 0, 1, `<path d="M128 240H176V836H128ZM584 240H632V836H584Z" fill="#6d4a2c"/>
  ${board(40, 604, 684, 240, 27, [[86, 168, 17], [606, 70, 13]])}${board(56, 340, 652, 262, 14, [[40, 70, 12], [604, 196, 16]], ["#bd864a", "#e2b776", "#f3d49b", "#b98449"])}${board(30, 216, 702, 124, 8, [[636, 82, 11]])}
  ${[[96, 380], [664, 380], [150, 806], [610, 806]].map(([x, y]) => nail(x, y)).join("")}
  ${at(330, 218, 0, 1, mossBank(104, 5))}${at(300, 212, 0, 1, `${daisy(0, 0, 0.7)}${daisy(28, 4, 0.52, "#ffd9a8")}${sprout(52, 6, 0.6, 14, LEAF.lime)}`)}${at(70, 344, 0, 1, mossBank(60, 12))}
  ${hitch(150, 1)}${hitch(610, -1)}`)), { q: 86 });
// a spray of leaves for two of its corners, each a different bunch, whole inside its picture
const bunch = (list) => gouache(list.map(([a, d, x = 0, y = 0]) => lift(at(280 + x, 280 + y, a, 0.92, d))).join(""));
save("spray-1", 560, 560, () => bunch([
  [-128, fan(178, ["#5f9c38", "#7db84a", "#d9ee9f"], { n: 11, spread: 84 }), -20, 14], [152, lobed(215, 56, ["#256b3a", "#338047", "#a5d67f"], { lean: 14, n: 5 })], [70, sprig(205, ["#74a843", "#8cbd52", "#d9eba6"], { n: 6 }), 14, 8],
  [-62, calathea(235, 60, ["#1f5a48", "#2a6b50", "#a9d68c"], { lean: -18 })], [-14, edged(205, 34, ["#7fb043", "#97c455", "#e6f3b4"], ["#d9e88f", "#cadd7c"], { lean: 16, seed: 11 })], [-168, monstera(150, ["#2c7a4b", "#3c9159", "#b4dd90"]), -8, 20], [28, round(56, ["#3f8f7a", "#52a48a", "#c4ead2"]), 4, -4],
]), { q: 84, width: 460 });
save("spray-2", 560, 560, () => bunch([
  [38, palm(245, ["#5a9a3c", "#74b049", "#d5eba0"], { n: 17, wide: 0.36, thick: 0.036, bend: 0.2 })], [158, sprig(220, ["#2f8a5b", "#46a26c", "#bfe6a8"], { n: 6 })], [-82, sprig(200, ["#74a843", "#8cbd52", "#d9eba6"], { n: 6, bend: -0.14 })],
  [112, edged(225, 58, ["#3b8a5c", "#4c9c66", "#bfe3a6"], ["#f1f0c6", "#dfe6ae"], { lean: 16 })], [-28, banana(215, 50, LEAF.deep, { tears: [0.55], lean: -14, seed: 5 })], [76, monstera(128, ["#2c7a4b", "#3c9159", "#b4dd90"]), 10, 6], [10, ear(125, 46, LEAF.lime), -4, 8],
]), { q: 84, width: 460 });
save("plank", 420, 120, () => fur(plank(14, 12, 392, 96, 9, ["#8f3c1e", "#c6502a", "#dc6d3f"])), { q: 84 });
save("plank-way", 420, 120, () => fur(plank(14, 12, 392, 96, 12, ["#2c5a3a", "#3f7a4c", "#5b965d"])), { q: 84 });
save("wreath", 900, 900, () => fur(Array.from({ length: 26 }, (_, i) => {
  const a = (i / 26) * 360, c = [LEAF.mid, LEAF.lime, LEAF.deep, LEAF.mint, LEAF.teal][i % 5], g = (a * Math.PI) / 180, R = 290;
  return at(450 + Math.sin(g) * R, 450 - Math.cos(g) * R, a + (i % 2 ? 52 : 26), 1, i % 4 === 0 ? monstera(118, c) : i % 4 === 2 ? palm(172, c, { n: 11 }) : sprig(165, c));
}).join("") + [[-18, LEAF.deep], [34, LEAF.lime]].map(([a, c]) => at(450, 744, 180 + a, 1, monstera(110, c))).join("")), { q: 82, width: 760 });
save("hat", 400, 300, () => fur(`${within("M20 214Q60 176 120 184Q200 200 284 182Q350 172 384 210Q330 262 200 262Q74 262 20 214Z", "#d8b27a", `<path d="M10 230Q200 280 400 220V300H10Z" fill="#b98f57"/>`)}${within("M106 200Q104 70 160 58Q200 84 238 56Q298 66 298 200Q200 232 106 200Z", "#e3c08a", `<path d="M230 50Q250 140 220 230H320V50Z" fill="#c69d63" opacity=".7"/><path d="M100 164Q200 196 304 162V206Q200 236 100 206Z" fill="#7a4c2c"/>`)}${at(270, 176, 28, 1, sprig(96, LEAF.lime))}`), { q: 84, width: 300 });
save("shirt", 400, 420, () => fur(`${within("M120 60L48 104Q22 130 14 206L76 226L92 180L88 384Q200 408 312 384L308 180L324 226L386 206Q378 130 352 104L280 60Q200 96 120 60Z", "#c9b182", `<path d="M250 60Q270 220 250 410H400V60Z" fill="#ab9263" opacity=".6"/><path d="M96 330Q200 350 306 330V400H90Z" fill="#7a4c2c"/><rect x="180" y="330" width="42" height="40" rx="7" fill="#e6b84f"/>`)}<path d="M120 60L166 132L200 92L234 132L280 60Q200 96 120 60Z" fill="#e6d2a4"/><path d="M200 96V328" stroke="#8f774b" stroke-width="5"/><g fill="#e6d2a4" stroke="#8f774b" stroke-width="5"><path d="M112 168h62v66h-62ZM226 168h62v66h-62Z"/><path d="M108 162h70v22h-70ZM222 162h70v22h-70Z"/></g><g fill="#7a4c2c"><circle cx="200" cy="160" r="6"/><circle cx="200" cy="214" r="6"/><circle cx="200" cy="268" r="6"/></g>`), { q: 84, width: 300 });
save("binoculars", 400, 360, () => fur(`<path d="M70 150Q30 20 200 24Q370 20 330 150" stroke="#7a4c2c" stroke-width="13" fill="none"/>${within("M70 120H168V200L188 296H34Z", "#4f6b45", `<path d="M130 110V300H200V110Z" fill="#3c5437" opacity=".7"/>`)}${within("M232 120H330L366 296H212L232 200Z", "#4f6b45", `<path d="M300 110V300H380V110Z" fill="#3c5437" opacity=".7"/>`)}<rect x="160" y="150" width="80" height="58" rx="12" fill="#2f4330"/><circle cx="200" cy="146" r="22" fill="#e6b84f"/><g fill="#2f4330"><rect x="60" y="100" width="116" height="34" rx="12"/><rect x="224" y="100" width="116" height="34" rx="12"/><rect x="24" y="280" width="170" height="42" rx="14"/><rect x="206" y="280" width="170" height="42" rx="14"/></g>`), { q: 84, width: 300 });
// the presents, each a picture of its own on one canvas, so they can move: Presents in art.tsx
{
  const box = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const GOLD = ["#f2c14e", "#d69a2c", "#fde09a"], CREAM = ["#fff0cd", "#e4cb96", "#ffffff"], RED = ["#d9532f", "#ab391c", "#f58e67"];
  const bow = (x, y, k, c) => at(x, y, 0, k, `<path d="M-4 2L-44 44L-25 42L-18 58L6 8ZM4 2L44 44L25 42L18 58L-6 8Z" fill="${c[1]}"/><path d="M0 0C-24 -52 -84 -64 -92 -32C-96 2 -42 10 0 0Z" fill="${c[0]}"/><path d="M0 0C24 -52 84 -64 92 -32C96 2 42 10 0 0Z" fill="${c[0]}"/><path d="M-10 -5C-30 -34 -64 -44 -72 -28C-74 -8 -38 -2 -10 -5ZM10 -5C30 -34 64 -44 72 -28C74 -8 38 -2 10 -5Z" fill="${c[1]}"/><path d="M-22 -28C-42 -48 -72 -52 -84 -40M22 -28C42 -48 72 -52 84 -40" stroke="${c[2]}" stroke-width="5" stroke-linecap="round" fill="none"/>${box(-15, -17, 30, 28, 10, c[0])}<path d="M-7 -11H7" stroke="${c[2]}" stroke-width="5" stroke-linecap="round"/>`);
  // the box under its lid, the paper's pattern, the ribbon round it
  const body = (x, y, w, h, fill, pattern, rib) => `${within(`M${x} ${y}H${x + w}L${x + w - 5} ${y + h}H${x + 5}Z`, fill, `${pattern}<path d="M${x + w * 0.72} ${y}H${x + w}V${y + h}H${x + w * 0.72}Z" fill="#3a1606" opacity=".16"/><path d="M${x} ${y}H${x + w}V${y + 20}H${x}Z" fill="#3a1606" opacity=".2"/>${box(x + w / 2 - 19, y, 38, h, 0, rib[0])}${box(x + w / 2 + 8, y, 11, h, 0, rib[1])}${box(x + w / 2 - 15, y, 5, h, 0, rib[2])}`)}`;
  const lid = (x, y, w, c, rib, k) => `${box(x - 12, y - 42, w + 24, 46, 8, c[1])}${box(x - 12, y - 42, w + 24, 39, 8, c[0])}<path d="M${x - 4} ${y - 35}H${x + w + 4}" stroke="${c[2]}" stroke-width="5" stroke-linecap="round"/>${box(x + w / 2 - 19, y - 42, 38, 46, 0, rib[0])}${box(x + w / 2 + 8, y - 42, 11, 46, 0, rib[1])}${bow(x + w / 2, y - 46, k, rib)}`;
  const P = (name, d) => save(name, 800, 540, () => lift(fur(d())), { q: 86, width: 640 });
  P("gift-leaves", () => [[-34, 250, G.deep], [-8, 290, G.mid], [-62, 190, G.lime]].map(([r, l, c]) => at(150, 500, r, 1, palm(l, c, { n: 15, wide: 0.36 }))).join(""));
  P("gift-red", () => `${body(128, 262, 216, 236, RED[0], Array.from({ length: 9 }, (_, i) => `<path d="M${60 + i * 44} 510L${180 + i * 44} 250" stroke="#f0805a" stroke-width="13"/>`).join(""), GOLD)}${lid(128, 262, 216, ["#e4663f", "#ab391c", "#f9a682"], GOLD, 0.92)}`);
  P("gift-green", () => `${body(468, 196, 206, 302, "#3f8a4f", [[500, 250, 20], [640, 240, -30], [520, 330, 70], [650, 330, 10], [496, 420, -20], [640, 424, 50], [540, 480, 10], [662, 490, -40]].map(([x, y, r]) => at(x, y, r, 1, monstera(50, ["#7fbb6d", "#93c97e", "#3f8a4f"]))).join(""), CREAM)}${lid(468, 196, 206, ["#56a065", "#2c6a3c", "#98cf95"], CREAM, 0.92)}`);
  P("gift-gold", () => body(300, 366, 204, 134, "#f3bf58", [[326, 404, 15, 1], [374, 440, 18, 2], [340, 478, 15, 3], [440, 404, 17, 4], [478, 448, 15, 5], [436, 484, 16, 6], [486, 396, 9, 7], [316, 444, 8, 8]].map(([x, y, r, t]) => at(x, y, t * 47, 1, `<path d="M${-r} 0A${r} ${r * 0.86} 0 0 1 ${r * 0.6} ${-r * 0.7}M${r} 0A${r} ${r * 0.86} 0 0 1 ${-r * 0.3} ${r * 0.82}" stroke="#8a4a1c" stroke-width="${r * 0.46}" stroke-linecap="round" fill="none"/><circle r="${r * 0.42}" fill="#cf8a34"/>`)).join(""), RED));
  P("gift-lid", () => lid(300, 366, 204, ["#e9a93a", "#b87a22", "#fbd88a"], RED, 0.8));
}
save("tint", 260, 260, () => `${at(130, 236, 0, 1, `<g filter="url(#fur)">${monstera(205, ["#d4d4d4", "#f4f4f4", "#ffffff"])}</g>`)}`, { q: 86, width: 200 });
save("puff", 300, 260, () => paint(`<g fill="#e4eee6"><circle cx="98" cy="150" r="68"/><circle cx="200" cy="160" r="64"/><circle cx="150" cy="104" r="74"/></g><g fill="#fffdf6"><circle cx="86" cy="136" r="56"/><circle cx="188" cy="142" r="52"/><circle cx="138" cy="90" r="60"/></g>`), { q: 80, width: 200 });

// ------------------------------------------------------------------ what each section is written on. Frames are cut in nine by the page
// (border-image), so they fit words of any length: everything that must not stretch stays inside the corner cut
const torn = (x, y, w, h, j, seed, step = 22) => {
  const r = rng(seed), P = [];
  for (const [a, b, c, d] of [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]]) {
    const n = Math.round(Math.hypot(c - a, d - b) / step);
    for (let i = 0; i < n; i++) P.push([a + ((c - a) * i) / n + (r() - 0.5) * j, b + ((d - b) * i) / n + (r() - 0.5) * j]);
  }
  return `M${P.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}Z`;
};
const rr = (x, y, w, h, r, a) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${a}/>`;
const stitch = (x, y, w, h, r, c) => rr(x, y, w, h, r, `fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="17 11"`);
// the explorer's journal: a leather cover with a darker spine, its pages, and pairs of brass wires that go from a punched hole round the spine
save("card-journal", 800, 1000, () => fur(`${rr(8, 10, 784, 984, 40, 'fill="#5a3218"')}${rr(8, 6, 784, 976, 40, 'fill="#8c5630"')}${rr(14, 10, 772, 962, 36, 'fill="#9d6438"')}<path d="M54 10H50A36 36 0 0 0 14 46V936A36 36 0 0 0 50 972H54Z" fill="#7d4826"/><path d="M62 22H746A28 28 0 0 1 774 50V932A28 28 0 0 1 746 960H62" fill="none" stroke="#e2b478" stroke-width="5" stroke-dasharray="17 11"/>
${rr(58, 56, 698, 886, 14, 'fill="#c9ad7c"')}${rr(56, 52, 692, 880, 14, 'fill="#e6d2a6"')}${rr(54, 48, 686, 874, 14, 'fill="#d3bb8b"')}${rr(52, 44, 680, 868, 14, 'fill="#fff8e6"')}<path d="M52 58Q52 44 66 44H118V912H66Q52 912 52 898Z" fill="#efdfb9"/>`), { q: 84 });
const WIRE = "M91 0C80 -25 32 -27 15 -8C7 1 9 11 19 13";
save("card-ring", 120, 110, () => fur([45, 67].map((y) => at(0, y, 0, 1, `<ellipse cx="91" cy="1" rx="8.5" ry="8" fill="#fff6df"/><ellipse cx="91" cy="0" rx="7.5" ry="7" fill="#5f4226"/><path d="M90 6C78 -14 36 -16 20 0" stroke="#3b2110" stroke-opacity=".3" stroke-width="8" fill="none" stroke-linecap="round"/>${[["#6b4317", 10.5], ["#d29a3f", 7.2]].map(([c, w]) => `<path d="${WIRE}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`).join("")}<path d="M80 -13C64 -23 34 -22 19 -9" stroke="#ffe9ad" stroke-width="2.6" fill="none" stroke-linecap="round"/>`)).join("")), { q: 90 });
save("card-compass", 240, 240, () => fur(at(120, 122, 12, 1, `<circle r="92" fill="#fff3d2" stroke="#8a5a30" stroke-width="5"/><circle r="78" fill="none" stroke="#8a5a30" stroke-width="2.6" stroke-dasharray="3 9"/>${[45, 135, 225, 315].map((a) => at(0, 0, a, 1, '<path d="M0 -62L10 -10H-10Z" fill="#c99a5e"/>')).join("")}${[0, 90, 180, 270].map((a) => at(0, 0, a, 1, `<path d="M0 -104L15 -14L0 0Z" fill="${a ? "#8a5a30" : "#a8321c"}"/><path d="M0 -104L-15 -14L0 0Z" fill="${a ? "#c08a52" : "#dc5a34"}"/>`)).join("")}<circle r="9" fill="#fff3d2" stroke="#8a5a30" stroke-width="4"/>`)), { q: 84 });
// the camp's notice board, and the page pinned to it
save("card-boards", 800, 1500, () => fur(Array.from({ length: 6 }, (_, i) => {
  const y = 6 + i * 247, dx = [10, 2, 14, 4, 11, 3][i], r = rng(i + 4);
  const grain = Array.from({ length: 16 }, (_, n) => { const a = r() * 320, b = a + 240 + r() * 400, Y = y + n * 15 + r() * 8; return `<path d="M${a} ${Y}Q${(a + b) / 2} ${Y + (r() - 0.5) * 9} ${Math.min(b, 800)} ${Y}" stroke="#a8713a" stroke-width="${1.6 + r() * 1.6}" opacity="${0.25 + r() * 0.3}" fill="none"/>`; }).join("");
  return lift(within(torn(dx + 6, y, 782 - dx * 1.6, 243, 7, i + 3, 40), ["#dcae6c", "#e2b776", "#d8a968", "#dfb170"][i % 4], `${grain}<path d="M0 ${y + 228}H800V${y + 260}H0Z" fill="#a8743c" opacity=".7"/><path d="M0 ${y - 9}H800V${y + 9}H0Z" fill="#f3d49b"/>`));
}).join("")), { q: 82 });
save("card-page", 700, 900, () => lift(paint(within(torn(20, 18, 660, 856, 9, 17, 30), "#fffaec", '<path d="M600 900L700 780V900Z" fill="#e6d5ae"/>'))), { q: 84 });
// the safari bag: khaki canvas bound in leather, a cloth panel sewn on its front, and its buckled straps
save("card-bag", 800, 1000, () => fur(`${rr(8, 14, 784, 980, 62, 'fill="#5a3218"')}${rr(8, 6, 784, 976, 62, 'fill="#8c5630"')}${rr(30, 28, 740, 932, 44, 'fill="#b89a5e"')}${rr(38, 36, 724, 916, 38, 'fill="#cbb077"')}${stitch(19, 17, 762, 954, 52, "#e2b478")}
${rr(76, 82, 648, 836, 26, 'fill="#8f7440" opacity=".55"')}${rr(72, 74, 656, 836, 26, 'fill="#fff8e6"')}${stitch(84, 86, 632, 812, 18, "#d2b983")}`), { q: 84 });
const rivet = (x, y, r = 7) => `<circle cx="${x}" cy="${y + 2}" r="${r}" fill="#4a2812"/><circle cx="${x}" cy="${y}" r="${r}" fill="#d9a13c"/><circle cx="${x - r * 0.25}" cy="${y - r * 0.3}" r="${r * 0.45}" fill="#ffeeb0"/>`;
save("card-strap", 160, 400, () => {
  const strap = "M42 16Q42 4 54 4H106Q118 4 118 16V326Q118 346 80 374Q42 346 42 326Z";
  return lift(fur(`<path d="${strap}" fill="#4f2b15" transform="translate(0 7)"/>${within(strap, "#a4683a", '<path d="M94 0H120V400H94Z" fill="#7d4826" opacity=".55"/><path d="M42 0H56V400H42Z" fill="#c98d55" opacity=".6"/><path d="M40 0H120V13Q80 22 40 13Z" fill="#d19a63"/><path d="M40 34Q80 44 120 34V46Q80 56 40 46Z" fill="#6b3b1e" opacity=".45"/>')}
    <path d="M52 50V322Q54 338 80 358Q106 338 108 322V50" stroke="#f0cb94" stroke-width="3.6" stroke-dasharray="10 7" stroke-linecap="round" fill="none"/>${rivet(64, 76)}${rivet(96, 76)}
    ${[306, 330].map((y) => `<ellipse cx="80" cy="${y}" rx="6.5" ry="7" fill="#3b1f0e"/><path d="M74 ${y + 5}Q80 ${y + 10} 86 ${y + 5}" stroke="#d19a63" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join("")}
    ${rr(31, 258, 98, 30, 9, 'fill="#4f2b15"')}${rr(31, 253, 98, 30, 9, 'fill="#b5783f"')}<path d="M40 261H120" stroke="#dba76b" stroke-width="4" stroke-linecap="round"/><path d="M40 275H120" stroke="#f0cb94" stroke-width="3" stroke-dasharray="9 7" stroke-linecap="round"/>
    ${rr(25, 139, 110, 98, 22, 'fill="none" stroke="#5f3c10" stroke-width="17" opacity=".75"')}${rr(25, 133, 110, 98, 22, 'fill="none" stroke="#b97d22" stroke-width="17"')}${rr(25, 132, 110, 98, 22, 'fill="none" stroke="#edbd4e" stroke-width="11"')}<path d="M26 196V154Q26 133 47 133H104" stroke="#fff2bd" stroke-width="4.4" stroke-linecap="round" fill="none"/>
    <path d="M80 136V238" stroke="#8a5a17" stroke-width="15" stroke-linecap="round"/><path d="M80 134V235" stroke="#edbd4e" stroke-width="10.5" stroke-linecap="round"/><path d="M77.500 140V224" stroke="#fff2bd" stroke-width="3" stroke-linecap="round"/>${rr(66, 124, 28, 20, 8, 'fill="#d9a13c" stroke="#8a5a17" stroke-width="3"')}`));
}, { q: 88 });
save("card-handle", 380, 130, () => {
  const arch = "M46 104C46 42 84 30 190 30S334 42 334 104";
  return lift(fur(`${[46, 334].map((x) => `${rr(x - 21, 82, 42, 34, 9, 'fill="none" stroke="#8a5a17" stroke-width="10"')}${rr(x - 21, 80, 42, 34, 9, 'fill="none" stroke="#edbd4e" stroke-width="6.5"')}`).join("")}<path d="${arch}" stroke="#4f2b15" stroke-width="35" stroke-linecap="round" fill="none" transform="translate(0 5)"/><path d="${arch}" stroke="#a4683a" stroke-width="33" stroke-linecap="round" fill="none"/><path d="M42 84C48 38 86 21 190 21S332 38 338 84" stroke="#d19a63" stroke-width="6" stroke-linecap="round" fill="none"/><path d="${arch}" stroke="#f0cb94" stroke-width="3.400" stroke-dasharray="11 8" stroke-linecap="round" fill="none"/>`));
}, { q: 88 });
// the treasure map, and the way to its cross
save("card-map", 800, 1000, () => { const d = torn(24, 22, 752, 944, 20, 7); return lift(paint(within(d, "#ecd3a0", `<path d="${d}" fill="none" stroke="#a8713a" stroke-width="62" opacity=".34" filter="url(#shade)"/><path d="${d}" fill="none" stroke="#8a5628" stroke-width="13" opacity=".55"/>`))); }, { q: 82 });
save("card-trail", 1000, 330, () => {
  const beast = (name, x, y, k, flip) => at(x, y, 0, [flip ? -k : k, k], Object.values(ANIMALS[name].parts).join(""));
  const way = "M178 262C250 300 330 196 462 214C590 232 622 306 724 276C790 256 800 226 846 232";
  const peak = (x, y, w, h) => at(x, y, 0, 1, `<path d="M${-w} 0L${-w * 0.5} ${-h * 0.56}L${-w * 0.36} ${-h * 0.54}L0 ${-h}L${w * 0.3} ${-h * 0.6}L${w * 0.44} ${-h * 0.62}L${w} 0Z" fill="#b98a5c"/><path d="M0 ${-h}L${w * 0.3} ${-h * 0.6}L${w * 0.44} ${-h * 0.62}L${w} 0H${w * 0.2}L${w * 0.06} ${-h * 0.34}L${w * 0.14} ${-h * 0.56}Z" fill="#8a5f3e"/><path d="M0 ${-h}L${w * 0.25} ${-h * 0.667}L${w * 0.13} ${-h * 0.6}L${w * 0.04} ${-h * 0.7}L${-w * 0.08} ${-h * 0.58}L${-w * 0.16} ${-h * 0.68}L${-w * 0.24} ${-h * 0.692}Z" fill="#fff8e6"/>`);
  const bush = (x, y, h, seed) => at(x, y, 0, 1, tuft(h, LUSH, { n: 9, seed }));
  const balloon = (x, y, c, l) => `<path d="M${x} ${y + 34}Q${x + 6} ${y + 70} 936 190" stroke="#7a5230" stroke-width="2.600" fill="none"/><path d="M${x - 6} ${y + 39}L${x} ${y + 29}L${x + 6} ${y + 39}Z" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="26" ry="32" fill="${c}"/><path d="M${x - 15} ${y - 4}Q${x - 14} ${y - 20} ${x - 3} ${y - 23}" stroke="${l}" stroke-width="5.500" stroke-linecap="round" fill="none"/>`;
  const wheel = (x) => `<circle cx="${x}" cy="0" r="18" fill="#3d3027"/><circle cx="${x}" cy="0" r="8.500" fill="#e9d3a0"/><circle cx="${x}" cy="0" r="3.500" fill="#7a5a34"/>`;
  const jeep = `<path d="M-66 -50V-94H26L42 -52" stroke="#5a4a2c" stroke-width="6" stroke-linejoin="round" fill="none"/><path d="M-20 -94V-50" stroke="#5a4a2c" stroke-width="5"/>${rr(-76, -103, 112, 13, 6, 'fill="#f4e3b6"')}${rr(-58, -119, 42, 17, 4, 'fill="#a4683a"')}${rr(-12, -115, 30, 13, 4, 'fill="#c9503a"')}<path d="M-74 -54H40L74 -46Q82 -44 82 -34V-4H-74Z" fill="#74903f"/><path d="M-74 -20H82V-4H-74Z" fill="#5a7532"/><path d="M-20 -50V-8M26 -50V-8" stroke="#4c642a" stroke-width="3.500"/><path d="M-70 -50H38" stroke="#a5bf66" stroke-width="5" stroke-linecap="round"/><circle cx="76" cy="-31" r="6.500" fill="#ffe08a"/>${rr(-82, -9, 172, 8, 4, 'fill="#4b3c2b"')}${wheel(-42)}${wheel(50)}`;
  const bridge = at(470, 214, 5, 1, `${rr(-50, -17, 100, 34, 4, 'fill="#7a4d2a"')}${[0, 1, 2, 3, 4, 5, 6].map((i) => rr(-48 + i * 14, -15, 11.5, 30, 2, `fill="${i % 2 ? "#c48d54" : "#d5a268"}"`)).join("")}<path d="M-54 -18Q0 -30 54 -18M-54 18Q0 7 54 18" stroke="#6b4224" stroke-width="5" stroke-linecap="round" fill="none"/>`);
  const land = [[100, 282, 120, 26], [330, 268, 150, 44], [650, 232, 150, 56], [890, 262, 120, 40], [330, 152, 170, 24]].map(([x, y, w, h]) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}"/>`).join("");
  return `<g fill="#a9b45c" opacity=".5" filter="url(#soft)">${land}</g>${fur(`${peak(252, 160, 78, 84)}${peak(420, 156, 74, 74)}${peak(338, 166, 112, 138)}<path d="M150 172Q190 150 236 160T330 156T430 160T512 170Q420 184 330 180T150 172Z" fill="#a9ad58"/>
    <path d="M410 152C470 168 420 190 456 212C496 238 452 268 500 318L556 312C516 276 540 244 498 210C470 186 498 160 428 148Z" fill="#4f9fa6"/><path d="M428 158C474 172 440 190 474 212C506 236 474 262 516 306" stroke="#a9dcd6" stroke-width="5" stroke-linecap="round" stroke-dasharray="26 16" fill="none"/>
    ${at(690, 206, 0, 1, acacia(150, PLAIN.lit, TRUNK_W, 15))}${at(176, 186, 0, 1, acacia(74, PLAIN.lit, TRUNK_W, 7))}${beast("giraffe", 548, 72, 0.235)}`)}
    ${fur(`<path d="${way}" stroke="#fff3cf" stroke-width="17" stroke-linecap="round" fill="none" opacity=".75"/>${bridge}<path d="${way}" stroke="#b3361f" stroke-width="8.500" stroke-dasharray="19 16" stroke-linecap="round" fill="none"/>`)}
    ${fur(`${beast("elephant", 300, 232, 0.2)}${at(96, 284, 0, 1.02, jeep)}${bush(16, 306, 34, 3)}${bush(196, 318, 26, 5)}${bush(436, 300, 30, 6)}${bush(584, 312, 30, 8)}${bush(770, 222, 26, 4)}${at(640, 322, 0, 1, rock(54, 30, ROCK_W))}
    ${balloon(908, 62, "#e0a02e", "#ffe4a0")}${balloon(966, 70, "#4f8a4a", "#b5d99a")}${balloon(937, 42, "#c8452c", "#f6a68c")}
    <path d="M864 200L926 268M926 198L862 268" stroke="#fff3cf" stroke-width="29" stroke-linecap="round"/><path d="M864 200L926 268M926 198L862 268" stroke="#b3361f" stroke-width="18" stroke-linecap="round"/>
    ${rr(934, 206, 54, 50, 4, 'fill="#efb53f"')}${rr(929, 194, 64, 18, 4, 'fill="#f7cd69"')}${rr(955, 194, 12, 62, 0, 'fill="#b3361f"')}<path d="M961 193C940 168 926 190 961 193C982 168 998 190 961 193Z" fill="#c8452c" stroke="#8f2616" stroke-width="2.500"/>${bush(984, 288, 30, 9)}`)}`;
}, { q: 88 });
// the postcard's stamp and postmark
save("card-stamp", 230, 270, () => lift(fur(`${rr(20, 20, 190, 230, 2, 'fill="#fffaf0"')}${Array.from({ length: 10 }, (_, i) => [20, 250].map((y) => `<circle cx="${20 + i * 21.1}" cy="${y}" r="7" fill="#fffaf0"/>`).join("")).join("")}${Array.from({ length: 12 }, (_, i) => [20, 210].map((x) => `<circle cx="${x}" cy="${20 + i * 20.9}" r="7" fill="#fffaf0"/>`).join("")).join("")}${rr(38, 38, 154, 194, 4, 'fill="#7fbf9a"')}<path d="M38 180Q110 150 192 184V232H38Z" fill="#5a9a4c"/>`)), { q: 86 });
save("card-mark", 330, 170, () => `<g fill="none" stroke="#3b5a48" stroke-width="5" opacity=".62"><circle cx="86" cy="86" r="70"/><circle cx="86" cy="86" r="52"/>${[40, 66, 92, 118].map((y) => `<path d="M156 ${y}q22 -16 44 0t44 0t44 0t30 -4"/>`).join("")}</g><g fill="#3b5a48" opacity=".62" transform="translate(86 90) scale(1.35)"><path d="M0-2c6 0 12 7 12 13 0 5-5 6-12 6S-12 16-12 11c0-6 6-13 12-13Z"/><ellipse cx="-14" cy="-2" rx="4" ry="5.6"/><ellipse cx="-5" cy="-11" rx="4.3" ry="6.4"/><ellipse cx="6" cy="-11" rx="4.3" ry="6.4"/><ellipse cx="15" cy="-2" rx="4" ry="5.6"/></g>`, { q: 84 });
// the camp at dusk: a cloth laced into a bamboo frame, and its string of lights
save("card-bamboo", 800, 1000, () => {
  // a cane l long: each joint a raised ring, each length of it lit along the top and dark beneath
  const pole = (l, joints) => {
    const X = [0, ...joints, l];
    return `${X.slice(1).map((x, i) => { const u = X[i], w = x - u; return `<path d="M${u} -19Q${u + w / 2} -15.500 ${x} -19V19Q${u + w / 2} 15.500 ${u} 19Z" fill="${i % 2 ? "#c79a43" : "#d0a550"}"/><path d="M${u} 7Q${u + w / 2} 6 ${x} 7V19Q${u + w / 2} 15.500 ${u} 19Z" fill="#96702c" opacity=".75"/><path d="M${u + 7} -9.500H${x - 7}" stroke="#f3dc9a" stroke-width="7" stroke-linecap="round"/><path d="M${u + w * 0.2} 1.500H${u + w * 0.62}" stroke="#a98035" stroke-width="2" stroke-linecap="round" opacity=".7"/>`; }).join("")}${joints.map((x) => `${rr(x - 5.5, -22.5, 11, 45, 5, 'fill="#8a6527"')}${rr(x - 5.5, -22.5, 6, 45, 3, 'fill="#e3c477"')}`).join("")}${[0, l].map((x) => `<ellipse cx="${x}" cy="0" rx="6.500" ry="19.500" fill="#e9cf8c"/><ellipse cx="${x}" cy="0" rx="3.500" ry="11" fill="#6f4d1e"/>`).join("")}`;
  };
  // rope wound both ways over the crossing
  const wrap = (c) => [-15, -5, 5, 15].map((k) => `<path d="M-37 ${k}Q0 ${k - 4} 37 ${k}" stroke="#7b5429" stroke-width="11.500" stroke-linecap="round" fill="none"/><path d="M-37 ${k}Q0 ${k - 4} 37 ${k}" stroke="${c}" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M-32 ${k - 1}Q0 ${k - 5} 32 ${k - 1}" stroke="#fbe9bf" stroke-width="2.200" stroke-dasharray="5 6" fill="none"/>`).join("");
  const lash = (x, y) => `${at(x, y, 45, 1, wrap("#d2ab6c"))}${at(x, y, -45, 1, wrap("#e2c088"))}`;
  return `${paint(rr(44, 44, 712, 912, 10, 'fill="#fff6e0"'))}${lift(fur(`${at(48, 8, 90, 1, pole(984, [150, 318, 500, 682, 850]))}${at(752, 8, 90, 1, pole(984, [140, 300, 486, 668, 846]))}`))}${lift(fur(`${at(8, 48, 0, 1, pole(784, [158, 322, 470, 634]))}${at(8, 952, 0, 1, pole(784, [150, 306, 478, 640]))}`))}${lift(fur([[48, 48], [752, 48], [48, 952], [752, 952]].map(([x, y]) => lash(x, y)).join("")))}`;
}, { q: 86 });
// a spray of bamboo leaves, tucked into the lashing
save("card-bamboo-leaves", 360, 300, () => {
  const leaf = (x, y, rot, l, c) => at(x, y, rot, 1, `<path d="M0 0C${l * 0.16} ${-l * 0.2} ${l * 0.15} ${-l * 0.62} 0 ${-l}C${-l * 0.13} ${-l * 0.62} ${-l * 0.13} ${-l * 0.2} 0 0Z" fill="${c[1]}"/><path d="M0 0C${l * 0.16} ${-l * 0.2} ${l * 0.15} ${-l * 0.62} 0 ${-l}Z" fill="${c[0]}"/><path d="M0 ${-l * 0.04}V${-l * 0.9}" stroke="${c[2]}" stroke-width="2.600" stroke-linecap="round"/>`);
  return lift(fur(`<path d="M50 60Q150 62 262 128M56 58Q82 130 74 214" stroke="#7d8f3c" stroke-width="6" stroke-linecap="round" fill="none"/>${[[74, 210, 196, 84, 0], [76, 170, 232, 84, 1], [78, 150, 142, 96, 0], [70, 104, 226, 62, 1], [72, 104, 128, 92, 1], [256, 124, 112, 92, 0], [226, 106, 62, 92, 1], [214, 102, 150, 92, 1], [160, 78, 54, 88, 0], [150, 76, 134, 98, 0], [104, 64, 40, 54, 1]].map(([x, y, r, l, c]) => leaf(x, y, r, l, c ? G.lime : G.mid)).join("")}`));
}, { q: 86 });
// the lights on their string, in three swags, and their glow on its own, to twinkle
const SWAG = (x) => { const u = (x % 253.4) / 126.7 - 1; return 12 + (1 - u * u) * 44; }, BULBS = [42, 127, 211, 296, 380, 464, 549, 633, 718];
save("card-glow", 760, 170, () => BULBS.map((x) => `<circle cx="${x}" cy="${SWAG(x) + 42}" r="40" fill="url(#halo)"/>`).join(""), { q: 84, defs: rad("halo", [[0, "#ffb92e", 0.95], [0.45, "#ffc64a", 0.5], [1, "#ffd470", 0]]) });
save("card-lights", 760, 170, () => {
  const line = Array.from({ length: 153 }, (_, i) => `${i * 5} ${SWAG(Math.min(i * 5, 759.9)).toFixed(1)}`).join("L");
  const bulb = (c, e) => `<path d="M0 0V9" stroke="#4a3520" stroke-width="4"/><path d="M-10 21C-22 32 -24 52 -12 63Q0 72 12 63C24 52 22 32 10 21Z" fill="${c}"/><path d="M10 21C22 32 24 52 12 63Q5 69 -2 68.500C12 58 12 36 4 21Z" fill="${e}"/><path d="M-5 24L-7 42L-2 36L0 46L3 36L7 42L5 24" stroke="#fffbe0" stroke-width="2.800" stroke-linejoin="round" fill="none"/><path d="M-14 38Q-17 48 -12 55" stroke="#fffdf0" stroke-width="4" stroke-linecap="round" fill="none"/>${rr(-10, 8, 20, 15, 4, 'fill="#6b4a26"')}<path d="M-9 13H9M-9 18H9" stroke="#c0924a" stroke-width="2.600"/>`;
  const leaf = (x, r, c) => at(x, SWAG(x), r, 1, `<path d="M0 0C9 -5 10 -16 0 -25C-9 -16 -8 -5 0 0Z" fill="${c}"/>`);
  return fur(`<path d="M${line}" stroke="#4a3520" stroke-width="5.500" stroke-linejoin="round" fill="none"/><path d="M${line}" stroke="#9a7440" stroke-width="2" stroke-dasharray="7 6" fill="none"/>${[[84, 150], [90, 40], [170, 205], [176, 320], [338, 150], [344, 40], [424, 205], [430, 320], [590, 150], [597, 40], [676, 205], [682, 320]].map(([x, r], i) => leaf(x, r, i % 2 ? G.lime[1] : G.mid[1])).join("")}${[253.4, 506.8].map((x) => at(x, 12, 0, 1, `<circle r="8" fill="#7b5429"/><circle r="5" fill="#e2c088"/>`)).join("")}${BULBS.map((x, i) => at(x, SWAG(x), 0, 1, bulb(...[["#ffcd4d", "#f4ab2c"], ["#ff9d57", "#e77b35"], ["#ffe08a", "#f6c04e"]][i % 3]))).join("")}`);
}, { q: 88 });

// the reply: a canvas safari tent, a wooden sign hung on its front, and the two answers on wooden arrows
{
  const grain = (x, y, w, h, n, seed, c) => { const q = rng(seed); return `<g stroke="${c}" stroke-width="3" stroke-linecap="round" fill="none" opacity=".5">${Array.from({ length: n }, (_, i) => { const yy = y + (h * (i + 0.5)) / n, a = x + q() * w * 0.25, b = x + w - q() * w * 0.25; return `<path d="M${a} ${yy}Q${(a + b) / 2} ${yy + q() * 10 - 5} ${b} ${yy + q() * 4}"/>`; }).join("")}</g>`; };
  const nail = (x, y) => `<circle cx="${x}" cy="${y + 2}" r="8" fill="#5c3a18"/><circle cx="${x}" cy="${y}" r="7.500" fill="#d9b06a"/><circle cx="${x - 2}" cy="${y - 2}" r="2.400" fill="#fff0c8"/>`;
  save("tent-roof", 960, 560, () => {
    const X = [22, 150, 290, 480, 670, 810, 938], edge = (x) => `${480 + (x - 480) * 0.6} 330 ${480 + (x - 480) * 0.3} 190 ${480 + (x - 480) * 0.13} 62`, back = (x) => `L${480 + (x - 480) * 0.13} 62C${480 + (x - 480) * 0.3} 190 ${480 + (x - 480) * 0.6} 330 ${x} 462`;
    return `${lift(fur(`<path d="M452 92L392 14M508 92L568 14" stroke="#5f3c1e" stroke-width="17" stroke-linecap="round"/><path d="M451 88L393 14M509 88L567 14" stroke="#a87443" stroke-width="10" stroke-linecap="round"/>`))}${lift(fur(`${X.slice(0, -1).map((x, i) => `<path d="M${x} 462C${edge(x)}${back(X[i + 1])}Z" fill="${i % 2 ? "#d8b978" : "#ecd6a2"}"/>`).join("")}${X.slice(1, -1).map((x) => `<path d="M${x} 462C${edge(x)}" stroke="#a98545" stroke-width="3.500" stroke-dasharray="10 7" fill="none" opacity=".8"/>`).join("")}<path d="M22 462C${edge(22)}" stroke="#fff3d0" stroke-width="7" fill="none" opacity=".8"/><path d="M700 330Q760 400 938 462H640Z" fill="#8a6430" opacity=".12"/>${Array.from({ length: 12 }, (_, i) => { const w = 916 / 12, x = 22 + i * w; return `<path d="M${x} 456H${x + w}V486Q${x + w / 2} 536 ${x} 486Z" fill="${i % 2 ? "#4f7a45" : "#f3e2b6"}"/><path d="M${x + 5} 482Q${x + w / 2} 524 ${x + w - 5} 482" stroke="${i % 2 ? "#9fc285" : "#c9a866"}" stroke-width="3" stroke-dasharray="7 6" fill="none"/>`; }).join("")}<path d="M16 458H944" stroke="#7d5229" stroke-width="17" stroke-linecap="round"/><path d="M18 454H942" stroke="#c58f55" stroke-width="8" stroke-linecap="round"/>${at(480, 74, 0, 1, `${[-9, 0, 9].map((y) => `<path d="M-34 ${y}Q0 ${y + 7} 34 ${y}" stroke="#7b5429" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M-34 ${y}Q0 ${y + 7} 34 ${y}" stroke="#e2c088" stroke-width="6.500" stroke-linecap="round" fill="none"/>`).join("")}`)}`))}`;
  }, { q: 86 });
  // one side of the opening: the pole runs on down, the flap is tied back to it
  const post = `<rect x="6" width="30" height="100%" fill="#7d5229"/><rect x="8" width="20" height="100%" fill="#a97544"/><rect x="11" width="6" height="100%" fill="#d3a36c"/>`;
  save("tent-pole", 160, 300, () => `<path d="M30 0H62V300H30Z" fill="#cfae6c"/><path d="M30 0H50V300H30Z" fill="#ecd8a6"/>${post}`);
  save("tent-flap", 160, 520, () => fur(`<path d="M30 0H156C154 130 132 260 74 352C64 400 62 460 62 520H30Z" fill="#cfae6c"/><path d="M30 0H104C106 140 96 260 56 352C50 400 50 460 50 520H30Z" fill="#ecd8a6"/><path d="M128 0C126 130 108 250 64 346M80 0C82 120 74 240 50 340" stroke="#a98a4e" stroke-width="4" fill="none" opacity=".6"/><rect width="160" height="520" opacity="0"/>${post}${rr(2, 334, 80, 28, 9, 'fill="#6f3f1d"')}${rr(2, 332, 80, 24, 9, 'fill="#a4683a"')}<path d="M10 344H74" stroke="#f0cb94" stroke-width="3" stroke-dasharray="7 5"/>${rr(30, 326, 24, 36, 5, 'fill="none" stroke="#dca840" stroke-width="6"')}`), { q: 86 });
  save("tent-sign", 760, 330, () => `${lift(fur(`<path d="M30 30L230 20L470 30L730 18L744 92L732 170L748 248L730 304L500 298L270 310L26 300L38 222L16 150Z" fill="#7d4f25"/><path d="M30 22L230 12L470 22L730 10L740 84L728 162L744 240L726 292L500 286L270 298L26 288L38 212L16 142Z" fill="#c78f54"/><path d="M30 22L230 12L470 22L730 10" stroke="#efc896" stroke-width="7" fill="none"/>${grain(50, 30, 660, 250, 7, 3, "#96602f")}${[[62, 56], [698, 46], [62, 254], [698, 250]].map(([x, y]) => nail(x, y)).join("")}`))}`, { q: 86 });
  const arrow = (c, d, l, flip, seed) => lift(fur(at(flip ? 700 : 0, 0, 0, [flip ? -1 : 1, 1], `<path d="M26 26H596L680 84L596 146H26L44 86Z" fill="${d}"/><path d="M26 18H596L680 76L596 136H26L44 78Z" fill="${c}"/><path d="M30 20H594" stroke="${l}" stroke-width="6" stroke-linecap="round"/>${grain(70, 24, 520, 104, 4, seed, d)}${nail(64, 48)}${nail(64, 106)}`)));
  save("arrow-yes", 700, 166, () => arrow("#5b9a55", "#33683a", "#a5d390", false, 4), { q: 86 });
  save("arrow-no", 700, 166, () => arrow("#cf6a3f", "#95401f", "#f3ab83", true, 6), { q: 86 });
  // what the tent stands on: a deck on short posts, a woven rug down its steps, a lantern by the door, its own patch of ground
  save("tent-foot", 960, 330, () => {
    const q = rng(6), P = ["#c58f55", "#b98149", "#cd9a60"];
    const boards = Array.from({ length: 16 }, (_, i) => { const x0 = 40 + i * 55, X = (x) => 480 + (x - 480) * 1.045; return `<path d="M${x0} 112H${x0 + 53}L${X(x0 + 53)} 158H${X(x0)}Z" fill="${P[i % 3]}"/><path d="M${x0 + 12 + q() * 20} 118L${X(x0 + 14 + q() * 20)} 152" stroke="#95602f" stroke-width="2" opacity=".5"/>`; }).join("");
    const step = (x, y, w) => `${rr(x, y + 10, w, 24, 3, 'fill="#7a4b25"')}${rr(x - 6, y, w + 12, 15, 4, 'fill="#cd9a60"')}${rr(x - 6, y, w + 12, 5, 2, 'fill="#ecc795"')}`;
    // the rug: a band of colour with diamonds, over the edge and down the steps
    const rug = (x, y, w, h, n) => `${rr(x, y, w, h, 0, 'fill="#b8432a"')}${rr(x, y, 9, h, 0, 'fill="#efb53f"')}${rr(x + w - 9, y, 9, h, 0, 'fill="#efb53f"')}${Array.from({ length: n }, (_, i) => { const c = x + 9 + ((w - 18) * (i + 0.5)) / n, r = Math.min(h * 0.4, 13); return `<path d="M${c - r * 1.2} ${y + h / 2}L${c} ${y + h / 2 - r}L${c + r * 1.2} ${y + h / 2}L${c} ${y + h / 2 + r}Z" fill="${i % 2 ? "#fbe6b4" : "#2f6d47"}"/>`; }).join("")}`;
    const ground = "M14 268C60 236 150 246 230 240C340 232 420 244 520 238C640 232 740 246 820 240C890 238 936 250 948 272C938 300 880 296 830 304C770 316 700 302 640 310C560 322 480 306 400 314C320 322 260 304 190 310C110 314 30 304 14 268Z";
    const tufted = Array.from({ length: 30 }, (_, i) => { const x = 30 + i * 31 + q() * 10; return at(x, 300 + 8 * Math.sin(i * 1.7) - (i < 2 || i > 27 ? 14 : 0), 0, 1, clump(34 + q() * 26, DRY, 800 + i, 11, 0.7)); }).join("");
    return `${lift(fur(`${within(ground, "#b39240", '<path d="M0 232H960V262Q480 288 0 262Z" fill="#5f4a22" opacity=".5"/>')}<path d="M40 180H920L930 262Q480 276 30 262Z" fill="#5d4a24"/><path d="M40 180H920V212H40Z" fill="#3f2c14" opacity=".6"/>${[70, 250, 710, 890].map((x) => `${rr(x - 13, 180, 26, 84, 4, 'fill="#6b4020"')}${rr(x - 13, 180, 12, 84, 4, 'fill="#9a6435"')}`).join("")}${boards}${rr(16, 154, 928, 34, 5, 'fill="#8a5629"')}${rr(16, 154, 928, 27, 5, 'fill="#b47b43"')}${rr(20, 155, 920, 6, 3, 'fill="#e6bd88"')}${grain(40, 162, 880, 18, 2, 5, "#85522a")}${[70, 250, 710, 890].map((x) => nail(x, 169)).join("")}`))}
    ${lift(fur(`${step(372, 190, 216)}${step(350, 224, 260)}<path d="M412 112H548L551 156H409Z" fill="#b8432a"/><path d="M412 112H421L418 156H409ZM539 112H548L551 156H542Z" fill="#efb53f"/>${[0, 1, 2, 3].map((i) => at(435 + i * 30, 134, 0, 1, `<path d="M-13 0L0 -11L13 0L0 11Z" fill="${i % 2 ? "#fbe6b4" : "#2f6d47"}"/>`)).join("")}${rug(409, 155, 142, 36, 4)}${rug(405, 190, 150, 35, 4)}${rug(401, 224, 158, 34, 4)}<path d="M409 190H551M405 224H555" stroke="#7d2a18" stroke-width="4" opacity=".55"/>${Array.from({ length: 15 }, (_, i) => `<path d="M${405 + i * 10.7} 257v11" stroke="#fbe6b4" stroke-width="4" stroke-linecap="round"/>`).join("")}`))}
    ${lift(fur(at(762, 142, 0, 1, `<path d="M-26 -104Q0 -150 26 -104" stroke="#4a3a26" stroke-width="6" fill="none"/>${rr(-27, -110, 54, 17, 5, 'fill="#4a3a26"')}${rr(-22, -94, 44, 76, 9, 'fill="#ffd668"')}<path d="M0 -32C-18 -44 -9 -66 0 -82C9 -66 18 -44 0 -32Z" fill="#f08a2c"/><path d="M0 -34C-8 -42 -4 -54 0 -60C4 -54 8 -42 0 -34Z" fill="#fff0b0"/><path d="M-22 -94V-20M22 -94V-20" stroke="#4a3a26" stroke-width="4"/>${rr(-31, -24, 62, 22, 6, 'fill="#4a3a26"')}`)))}
    ${fur(`${at(300, 290, 0, 1, rock(74, 42, ROCK_W))}${at(652, 294, 0, 1, rock(92, 52, ROCK_W))}${[[44, 284, 120, 3], [122, 292, 86, 5], [206, 292, 62, 11], [730, 292, 66, 12], [840, 292, 92, 8], [916, 284, 126, 9]].map(([x, y, h, e]) => at(x, y, 0, 1, clump(h, e % 2 ? DRY_NEAR : DRY, e, 24, 0.6))).join("")}${tufted}`)}`;
  }, { q: 86 });
}

// ------------------------------------------------------------------ the animals: each part on the animal's own canvas, and its face alone
for (const [name, a] of Object.entries(ANIMALS)) {
  const s = 560 / Math.max(a.w, a.h * 0.8);
  for (const [part, d] of Object.entries({ ...a.parts, ...a.walk })) save(`${name}-${part}`, a.w, a.h, () => fur(d), { q: 84, width: Math.round(a.w * s) });
  if (!a.face) continue;
  const [x, y, w, h] = a.face;
  save(`${name}-face`, w, h, () => `<g transform="translate(${-x} ${-y})">${fur((a.parts.body && name === "toucan" ? a.parts.body : "") + a.parts.head + (a.parts.ear ?? ""))}</g>`, { q: 84, width: 240 });
}

// four at a time
const line = jobs[Symbol.iterator]();
await Promise.all(Array.from({ length: 4 }, async () => { for (const job of line) await job(); }));
