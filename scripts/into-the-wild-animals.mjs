// The animals of Jungle Safari, each in parts on one canvas (tail, body, head …) so the page can move them.
import { at, rng, within } from "./into-the-wild-kit.mjs";

const INK = "#3a2a22";
/** a happy closed eye */
const eye = (x, y, s = 1, tilt = 0) => at(x, y, tilt, s, `<path d="M-12 5Q0 -11 12 5" stroke="${INK}" stroke-width="5.4" fill="none" stroke-linecap="round"/>`);
const smile = (x, y, s = 1) => at(x, y, 0, s, `<path d="M-15 0Q-8 11 0 1Q8 11 15 0" stroke="${INK}" stroke-width="4.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
const grin = (x, y, w, s = 1, rot = 0) => at(x, y, rot, s, `<path d="M${-w} 0Q0 ${w * 0.75} ${w} 0" stroke="${INK}" stroke-width="4.8" fill="none" stroke-linecap="round"/>`);
const blush = (x, y, rx = 13) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.68}" fill="#ee8a6a" opacity=".55"/>`;
const E = (x, y, rx, ry, c, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ""}/>`;
const hoof = (x, y, w, c) => `<path d="M${x - w * 0.47} ${y - 20}H${x + w * 0.47}L${x + w * 0.52} ${y - 4}Q${x + w * 0.5} ${y + 1} ${x + w * 0.38} ${y + 1}H${x - w * 0.38}Q${x - w * 0.5} ${y + 1} ${x - w * 0.52} ${y - 4}Z" fill="${c}"/>`;
const toes = (x, y, w, c) => [-0.28, 0, 0.28].map((k) => `<path d="M${x + k * w - w * 0.12} ${y + 1}q0 ${-w * 0.2} ${w * 0.12} ${-w * 0.2}t${w * 0.12} ${w * 0.2}Z" fill="${c}"/>`).join("");

/** light or shade laid on softly (inside `within`) */
const soft = (d, c, o) => `<path d="${d}" fill="${c}" opacity="${o}" filter="url(#shade)"/>`;
/** a stripe: w wide where it starts, run along a curve to a point */
const stripe = (x1, y1, cx, cy, x2, y2, w) => {
  const a = Math.atan2(cy - y1, cx - x1), nx = -Math.sin(a) * w * 0.5, ny = Math.cos(a) * w * 0.5;
  return `M${x1 + nx} ${y1 + ny}Q${cx + nx * 0.95} ${cy + ny * 0.95} ${x2} ${y2}Q${cx - nx * 0.95} ${cy - ny * 0.95} ${x1 - nx} ${y1 - ny}Z`;
};
/** a sturdy leg, full at the top and fuller again at the foot. It runs clockwise like the bodies, so a near leg
 *  can be one shape with its body (no seam between them). */
const limb = (x, y, h, top, foot) => `M${x + top / 2} ${y}C${x + top / 2} ${y + h * 0.45} ${x + foot * 0.42} ${y + h * 0.5} ${x + foot / 2} ${y + h - 9}Q${x + foot / 2} ${y + h} ${x + foot / 2 - 9} ${y + h}H${x - foot / 2 + 9}Q${x - foot / 2} ${y + h} ${x - foot / 2} ${y + h - 9}C${x - foot * 0.42} ${y + h * 0.5} ${x - top / 2} ${y + h * 0.45} ${x - top / 2} ${y}Z`;
/** a leg that swings from its hip: round at the top, so it stays joined to the body as it turns */
const hipLeg = (x, y, h, top, foot) => `${limb(x, y, h, top, foot)}M${x - top / 2} ${y}A${top / 2} ${top / 2} 0 0 1 ${x + top / 2} ${y}A${top / 2} ${top / 2} 0 0 1 ${x - top / 2} ${y}Z`;
/** the shade down the back of a leg */
const legShade = (x, y, h, w, c, o) => soft(`M${x + w * 0.22} ${y}H${x + w}V${y + h}H${x + w * 0.22}Z`, c, o);

/** a round-cornered patch, no two the same */
const patch = (x, y, q, seed, c) => {
  const r = rng(seed), n = 6 + (seed % 2), P = Array.from({ length: n }, (_, i) => { const a = ((i + r() * 0.4) / n) * Math.PI * 2, k = q * (0.86 + r() * 0.3); return [x + Math.cos(a) * k, y + Math.sin(a) * k * 1.08]; });
  const mid = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  return `<path d="M${mid(P[n - 1], P[0])}${P.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, P[(i + 1) % n])}`).join("")}Z" fill="${c}"/>`;
};
/** hair in locks round a middle: each a curved tooth, swept a little to one side, long and short by turns */
const locks = (cx, cy, n, seed, reach, base, c, crease) => {
  const r = rng(seed), pt = (a, q) => [cx + Math.sin(a) * q, cy - Math.cos(a) * q];
  let d = "", lines = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, step = (Math.PI * 2) / n, down = Math.max(0, -Math.cos(a)), R = reach * (0.94 + r() * 0.12) + down * 22, side = Math.sin(a) >= 0 ? 1 : -1;
    const [x0, y0] = pt(a - step * 0.62, base), [x1, y1] = pt(a + step * 0.62, base), [tx, ty] = pt(a + side * step * 0.42, R), [ax, ay] = pt(a - step * 0.62, R * 0.9), [bx, by] = pt(a + step * 0.66, R * 0.9);
    const q = (p) => p.map((v) => v.toFixed(1)).join(" ");
    d += `M${q([cx, cy])}L${q([x0, y0])}Q${q([ax, ay])} ${q([tx, ty])}Q${q([bx, by])} ${q([x1, y1])}Z`;
    if (i % 2 === 0) lines += `M${q(pt(a + side * step * 0.3, R * 0.88))}Q${q(pt(a + step * 0.05, R * 0.76))} ${q(pt(a, base * 0.86))}`;
  }
  return `<path d="${d}" fill="${c}"/><path d="${lines}" stroke="${crease}" stroke-width="4" stroke-linecap="round" fill="none"/>`;
};

const lion = () => {
  const G = "#eeb050", D = "#cf8a33", L = "#fbe2ae", M = "#6f3a1e", M2 = "#8e4d27", M3 = "#a9632f";
  const paw = (x, y = 434) => `<path d="M${x - 32} ${y}Q${x - 36} ${y - 30} ${x} ${y - 31}Q${x + 36} ${y - 30} ${x + 32} ${y}Q${x} ${y + 4} ${x - 32} ${y}Z" fill="${L}"/><path d="M${x - 10} ${y - 16}v14M${x + 10} ${y - 16}v14" stroke="#c98d4c" stroke-width="4" stroke-linecap="round"/>`;
  const earOf = (x, y, a) => at(x, y, a, 1, `${E(0, 0, 33, 33, G)}${E(0, 4, 20, 20, "#a85a2c")}<path d="M-13 20Q-8 -2 2 -8Q4 6 14 18Z" fill="${L}" opacity=".85"/>`);
  return {
    w: 400, h: 440,
    parts: {
      tail: `<path d="M288 404Q386 412 372 326Q366 292 380 268" stroke="${D}" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M386 284Q344 278 352 238Q358 222 352 204Q372 208 378 220Q382 206 394 200Q398 220 396 238Q404 264 386 284Z" fill="${M}"/><path d="M380 276Q368 250 376 226" stroke="${M3}" stroke-width="4" stroke-linecap="round" fill="none"/>`,
      body: `${within("M116 432C64 434 58 368 100 344C112 300 122 262 140 236H262C280 262 292 300 304 344C344 368 338 434 286 432Z", G, `${soft("M262 240Q330 330 330 440H280Q300 340 240 260Z", D, 0.75)}${soft("M110 250Q200 330 292 250V290Q200 372 104 300Z", "#a9662a", 0.7)}<path d="M150 250Q160 362 201 392Q244 362 254 250Z" fill="${L}"/>${soft("M146 250Q200 330 258 250V280Q200 350 146 290Z", "#c98d4c", 0.6)}<path d="M112 350Q150 356 148 412M292 350Q252 356 254 412" stroke="${D}" stroke-width="5.5" stroke-linecap="round" fill="none"/>`)}
        ${within("M142 330Q148 312 168 316Q196 324 194 350V432H142Z", G, soft("M178 320H200V440H178Z", D, 0.6))}${within("M208 350Q206 324 234 316Q254 312 260 330V432H208Z", G, soft("M240 320H270V440H240Z", D, 0.6))}
        ${paw(100)}${paw(302)}${paw(168)}${paw(234)}`,
      head: `${locks(200, 152, 19, 5, 152, 96, M, "#59290f")}${locks(200, 154, 16, 11, 124, 84, M2, M)}${earOf(128, 84, -22)}${earOf(272, 84, 22)}
        ${locks(200, 158, 14, 23, 106, 70, M3, M2)}
        ${within("M200 74C254 74 292 108 292 160C292 212 252 242 200 242C148 242 108 212 108 160C108 108 146 74 200 74Z", G, `${soft("M262 84Q300 180 200 256H310V84Z", D, 0.5)}${soft("M130 120Q160 78 214 84Q160 92 136 140Z", "#ffd98c", 0.9)}`)}
        <path d="M200 66Q180 74 178 104Q190 92 197 92Q198 108 204 116Q208 98 214 92Q222 98 226 106Q224 74 200 66Z" fill="${M2}"/>
        <path d="M200 150Q176 158 170 180Q138 182 142 208Q150 238 200 238Q250 238 258 208Q262 182 230 180Q224 158 200 150Z" fill="${L}"/>
        <path d="M177 171Q200 161 223 171Q222 191 200 197Q178 191 177 171Z" fill="${INK}"/><path d="M188 173q9-4 17-1" stroke="#8f6f60" stroke-width="4.6" stroke-linecap="round" fill="none"/><path d="M200 196v9" stroke="${INK}" stroke-width="4.8"/>${smile(200, 205, 1.3)}<path d="M190 217Q200 230 210 217Q200 220 190 217Z" fill="#d9705a"/>
        ${eye(152, 150, 1.25, -4)}${eye(248, 150, 1.25, 4)}<path d="M138 124q10-9 22-6M262 124q-10-9-22-6" stroke="#b0702f" stroke-width="5.4" stroke-linecap="round" fill="none"/>${blush(130, 180, 15)}${blush(270, 180, 15)}
        <g fill="#b67a3e"><circle cx="164" cy="199" r="2.7"/><circle cx="172" cy="209" r="2.7"/><circle cx="159" cy="210" r="2.7"/><circle cx="236" cy="199" r="2.7"/><circle cx="228" cy="209" r="2.7"/><circle cx="241" cy="210" r="2.7"/></g>
        <path d="M144 200L98 192M145 210L102 216M256 200L302 192M255 210L298 216" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".75"/>`,
    },
    turn: { tail: "73% 90%", head: "50% 56%" }, face: [40, 0, 320, 320],
  };
};

const giraffe = () => {
  const G = "#f4bf5b", D = "#d9983a", S = "#b4692b", H = "#5a3521", L = "#fdeac0";
  const spots = (list, seed = 1) => list.map(([x, y, q], i) => patch(x, y, q, seed * 40 + i * 7, S)).join("");
  // the neck goes up from a broad chest; the mane stands in tufts all down the back of it
  const neck = "M128 366C176 316 208 236 212 122L270 118C268 220 276 300 262 384C214 436 146 424 128 366Z";
  const back = (t) => { const u = 1 - t; return [u ** 3 * 213 + 3 * u * u * t * 210 + 3 * u * t * t * 182 + t ** 3 * 134, u ** 3 * 96 + 3 * u * u * t * 220 + 3 * u * t * t * 304 + t ** 3 * 356]; };
  const mane = Array.from({ length: 15 }, (_, i) => { const t = i / 14, [x, y] = back(t), [x2, y2] = back(Math.min(1, t + 0.02)), a = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI; return at(x, y, (t === 1 ? 134 : a) + 90, 1 - t * 0.28, `<path d="M-15 0Q-14 -18 4 -25Q12 -12 15 0Q8 9 0 9Q-8 9 -15 0Z" fill="${i % 2 ? H : "#6d4329"}" transform="scale(-1 1) rotate(90)"/>`); }).join("");
  const body = "M52 414C44 356 84 334 132 330C176 324 210 308 246 316C272 356 268 408 244 448C196 474 124 476 84 458C62 450 54 436 52 414Z";
  const coat = `${soft("M96 446Q160 492 222 446V510H96Z", "#c98a30", 0.85)}${soft("M70 366Q120 332 210 330Q130 350 84 392Z", "#ffdc8f", 0.9)}${legShade(80, 470, 170, 40, D, 0.7)}${legShade(236, 470, 170, 40, D, 0.7)}${spots([[88, 372, 19], [126, 354, 17], [164, 352, 18], [76, 412, 17], [114, 398, 21], [156, 396, 20], [198, 392, 21], [98, 440, 16], [140, 440, 18], [182, 438, 17], [222, 436, 18], [72, 476, 12], [92, 500, 11], [72, 526, 9.5], [90, 552, 8], [74, 574, 6.5], [228, 474, 12], [246, 498, 11], [227, 524, 9.5], [244, 550, 8], [229, 574, 6.5]])}`;
  const farLeg = (x) => `${within(hipLeg(x, 436, 186, 38, 36), "#d99c40", spots([[x - 6, 492, 9], [x + 8, 520, 8], [x - 6, 548, 7]], x).replaceAll(S, "#a5602a"))}${hoof(x, 620, 38, "#4b2b1a")}`;
  // a near leg wears the same coat as the body, so standing still there's no join to see
  const nearLeg = (x) => `${within(hipLeg(x, 432, 192, 42, 42), G, coat)}${hoof(x, 624, 42, H)}`;
  const earOf = (x, y, a) => at(x, y, a, 1, `<path d="M0 8C-22 -4 -24 -34 0 -58C24 -34 22 -4 0 8Z" fill="${G}"/><path d="M0 0C-12 -8 -13 -28 0 -44C13 -28 12 -8 0 0Z" fill="#c67a45"/>`);
  return {
    w: 380, h: 640,
    parts: {
      tail: `<path d="M62 382Q24 412 34 474" stroke="${D}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M36 462Q10 486 22 524Q30 518 33 510Q36 522 44 526Q58 494 44 464Z" fill="${H}"/>`,
      body: `${farLeg(112)}${farLeg(204)}${within(body + limb(80, 420, 204, 46, 42) + limb(234, 410, 214, 40, 42), G, coat)}${hoof(80, 624, 42, H)}${hoof(236, 624, 42, H)}`,
      head: `${mane}${within(neck, G, `${soft("M252 120Q258 290 226 440H310V120Z", D, 0.65)}${soft("M214 160Q208 270 160 350Q196 250 214 160Z", "#ffdc8f", 0.8)}${spots([[232, 176, 13], [258, 196, 12], [226, 212, 15], [254, 236, 16], [214, 256, 16], [242, 280, 18], [196, 302, 17], [230, 326, 19], [262, 324, 13], [176, 348, 17], [212, 372, 19], [250, 368, 16], [158, 386, 12]], 3)}`)}
        ${earOf(204, 92, -66)}${earOf(306, 88, 62)}
        <g stroke="${D}" stroke-width="13" stroke-linecap="round"><path d="M236 62L229 26"/><path d="M276 60L284 24"/></g>${E(228, 20, 15, 14, H)}${E(285, 18, 15, 14, H)}${E(224, 16, 5, 4, "#7d5236")}${E(281, 14, 5, 4, "#7d5236")}
        ${within("M256 50C292 50 310 74 310 102C326 118 328 140 318 154C304 176 280 180 258 178C232 178 212 168 204 148C198 134 202 116 206 102C206 72 224 50 256 50Z", G, `${soft("M290 56Q320 110 300 180H340V56Z", D, 0.4)}${spots([[256, 64, 10], [236, 76, 7], [277, 78, 7]], 5)}<path d="M266 116C296 114 322 126 322 146C320 172 292 182 264 180C234 180 208 170 208 148C208 128 236 116 266 116Z" fill="${L}"/>${soft("M210 158Q264 194 322 152V190H210Z", "#e3b878", 0.8)}`)}
        <g fill="#a5683a"><ellipse cx="252" cy="138" rx="5" ry="6.4" transform="rotate(-10 252 138)"/><ellipse cx="286" cy="138" rx="5" ry="6.4" transform="rotate(10 286 138)"/></g>${grin(270, 154, 17)}${eye(228, 108, 1.12, -6)}${eye(290, 107, 1.12, 6)}<path d="M214 108l-8-4M304 107l8-4" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${blush(216, 130, 12)}${blush(307, 128, 11)}`,
    },
    walk: { trunk: within(body, G, coat), "leg-fb": farLeg(112), "leg-ff": farLeg(204), "leg-nb": nearLeg(80), "leg-nf": nearLeg(234) },
    turn: { tail: "16% 59%", head: "54% 58%" }, face: [144, 0, 220, 220],
  };
};

const elephant = () => {
  const G = "#93a1ac", D = "#6f7e8b", L = "#b4c0c8", P = "#efab9c", P2 = "#dc8d80", N = "#f5ead6";
  const body = "M186 240C182 140 236 88 336 86C440 84 498 150 496 246C494 322 456 352 400 354H262C210 350 188 306 186 240Z";
  const coat = `${soft("M270 332Q344 378 416 332V390H270Z", D, 0.95)}${soft("M196 200Q330 330 352 150L384 180Q380 340 230 340L190 300Z", "#5f6e7b", 0.6)}${soft("M300 100Q410 82 470 170Q384 124 300 132Z", L, 0.95)}${legShade(236, 320, 130, 70, D, 0.75)}${legShade(448, 300, 150, 70, D, 0.75)}<path d="M424 268Q440 292 436 322M212 392q18 7 40 1M426 392q18 7 40 1" stroke="${D}" stroke-width="4.6" stroke-linecap="round" fill="none" opacity=".75"/>`;
  const farLeg = (x) => `<path d="${hipLeg(x, 316, 108, 76, 72)}" fill="${D}"/>${toes(x, 424, 74, "#dfd2bd")}`;
  const nearLeg = (x) => `${within(hipLeg(x, 308, 124, 82, 82), G, coat)}${toes(x, 432, 80, N)}`;
  // the trunk, held up: a curve with its thickness (from the face, round, and up to a curled tip)
  const C = [[126, 204], [66, 292], [2, 226], [44, 104]], on = (t) => [0, 1].map((k) => (1 - t) ** 3 * C[0][k] + 3 * (1 - t) ** 2 * t * C[1][k] + 3 * (1 - t) * t * t * C[2][k] + t ** 3 * C[3][k]);
  const side = (t, k) => { const a = on(Math.max(0, t - 0.01)), b = on(Math.min(1, t + 0.01)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), [x, y] = on(t), q = (42 - 27 * Math.pow(t, 0.75)) * k; return [x - ((b[1] - a[1]) / l) * q, y + ((b[0] - a[0]) / l) * q]; };
  const run = Array.from({ length: 25 }, (_, i) => i / 24), str = (P) => P.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L");
  const trunk = `M${str([...run.map((t) => side(t, 1)), ...run.map((t) => side(t, -1)).reverse()])}Z`;
  const folds = [0.5, 0.6, 0.7, 0.8, 0.9].map((t) => { const a = side(t, 0.92), b = side(t + 0.03, 0.1), m = side(t + 0.045, 0.5); return `M${str([a])}Q${str([m])} ${str([b])}`; }).join("");
  return {
    w: 540, h: 440,
    parts: {
      tail: `<path d="M482 200Q528 230 512 300" stroke="${D}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M508 288Q486 316 498 346Q506 342 510 334Q514 344 520 346Q532 314 520 288Z" fill="#414c57"/>`,
      body: `${farLeg(306)}${farLeg(392)}${within(body + limb(238, 290, 142, 84, 82) + limb(447, 280, 152, 84, 82), G, coat)}${toes(236, 432, 80, N)}${toes(448, 432, 80, N)}`,
      head: `${within("M132 170C80 176 62 120 78 76C92 42 136 38 160 66Z", "#82909c", `<path d="M128 156C94 156 80 118 92 86C102 62 130 62 146 82Z" fill="${P2}"/>`)}
        ${within(trunk, G, `<path d="${folds}" stroke="${D}" stroke-width="4.6" stroke-linecap="round" fill="none"/>`)}<path d="M33 106Q44 92 58 104" stroke="${D}" stroke-width="7" stroke-linecap="round" fill="none"/>
        ${within("M88 178C82 108 122 58 186 58C250 58 288 108 286 170C284 236 242 274 188 274C140 274 104 254 94 218C90 204 89 192 88 178Z", G, `${soft("M116 104Q170 54 236 92Q170 90 124 136Z", L, 1)}${soft("M124 288Q236 272 292 160V310H124Z", D, 0.7)}`)}
        <path d="M140 236C126 256 128 282 152 292C156 272 160 258 162 242Z" fill="${N}"/><path d="M152 290Q138 268 146 240" stroke="#d8c6a6" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M172 60q-10-22 2-34M190 58q-2-22 10-32M206 62q4-16 16-22" stroke="${D}" stroke-width="6" stroke-linecap="round" fill="none"/>
        <path d="M104 214Q92 206 84 208M110 228Q98 224 88 228" stroke="${D}" stroke-width="4.6" stroke-linecap="round" fill="none"/>
        ${eye(122, 170, 1.25, -6)}${eye(196, 170, 1.35, 5)}<path d="M180 142q12-10 28-6M110 144q8-7 18-6" stroke="${D}" stroke-width="5" stroke-linecap="round" fill="none"/>${blush(208, 204, 18)}<path d="M160 230Q186 250 212 224M206 220Q214 219 219 226" stroke="${INK}" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
      ear: `${within("M228 100C262 56 330 58 358 112C380 160 370 224 336 254C322 268 312 256 300 268C284 284 254 276 240 248C222 208 210 142 228 100Z", G, `${soft("M340 80Q376 200 270 290H390V80Z", D, 0.8)}${soft("M236 100Q280 62 336 88Q276 84 240 124Z", L, 0.9)}`)}${within("M250 126C276 90 322 98 338 138C350 178 340 218 312 234C300 242 294 236 284 242C268 248 256 234 250 212C242 182 238 148 250 126Z", P, soft("M242 120Q268 180 262 250H236V110Z", P2, 0.8))}`,
    },
    walk: { trunk: within(body, G, coat), "leg-fb": farLeg(392), "leg-ff": farLeg(306), "leg-nb": nearLeg(448), "leg-nf": nearLeg(238) },
    turn: { tail: "88% 48%", head: "48% 46%", ear: "42% 40%" }, face: [18, 8, 352, 352], with: { head: ["ear"] },
  };
};

const zebra = () => {
  const W = "#f7f1e4", K = "#3d3638", D = "#c9bdab", P = "#eeb0a2";
  const black = (list) => `<path d="${list.map((a) => stripe(...a)).join("")}" fill="${K}"/>`;
  // a leg's bands, each from one edge nearly to the other, and its hoof
  const bands = (x, y, h) => `${black([0, 1, 2, 3].map((i) => (i % 2 ? [x + 32, y + 34 + i * 21, x + 4, y + 44 + i * 21, x - 19, y + 38 + i * 21, 13] : [x - 32, y + 34 + i * 21, x - 4, y + 44 + i * 21, x + 20, y + 38 + i * 21, 13])))}<path d="M${x - 30} ${y + h - 21}Q${x} ${y + h - 27} ${x + 30} ${y + h - 21}V${y + h + 5}H${x - 30}Z" fill="${K}"/>`;
  const farLeg = (x, shape = limb) => within(shape(x, 322, 128, 56, 42), "#e2d7c5", `${soft(`M${x - 40} 310H${x + 40}V372H${x - 40}Z`, "#b5a692", 0.8)}${bands(x, 322, 128)}`);
  // the mane stands along the back of the neck, from the forelock to the withers: one brush of hair with cuts in it
  const M = [[290, 46, 2], [272, 49, -16], [256, 60, -34], [244, 77, -50], [237, 97, -62], [232, 118, -68], [227, 140, -69], [220, 161, -64], [210, 181, -56], [198, 200, -48], [184, 214, -42]];
  const up = ([x, y, a], q) => [x + Math.sin((a * Math.PI) / 180) * q, y - Math.cos((a * Math.PI) / 180) * q];
  const curve = (P) => P.slice(1, -1).map((p, i) => `Q${p.join(" ")} ${i === P.length - 3 ? P[P.length - 1].join(" ") : [(p[0] + P[i + 2][0]) / 2, (p[1] + P[i + 2][1]) / 2].join(" ")}`).join("");
  const tall = [28, 30, 31, 32, 32, 32, 31, 30, 27, 21, 6], outer = M.map((m, i) => up(m, tall[i])), inner = M.map((m) => up(m, -14)).reverse();
  const cuts = M.slice(0, -1).flatMap((m, i) => [0.1, 0.6].map((t) => { const q = m.map((v, j) => v + (M[i + 1][j] - v) * t); return `M${up(q, 9).join(" ")}L${up([q[0], q[1], q[2] - 5], 44).join(" ")}`; })).join("");
  const mane = within(`M${outer[0].join(" ")}${curve(outer)}L${inner[0].join(" ")}${curve(inner)}Z`, K, `<path d="${cuts}" stroke="#a39a96" stroke-width="2.6" stroke-linecap="round"/>`);
  const nearLeg = (x) => within(hipLeg(x, 324, 134, 58, 44), W, `${legShade(x, 366, 104, 40, D, 0.55)}${bands(x, 322, 136)}`);
  const body = "M62 306C54 246 92 216 150 220C194 224 224 212 236 168C242 140 238 118 250 92L326 128C332 170 326 206 318 240C314 276 312 306 292 334C262 366 206 366 158 362C104 364 68 350 62 306Z";
  const coat = `${soft("M126 336Q186 376 256 336V400H126Z", D, 0.95)}${soft("M250 210Q300 260 330 200V330H290Z", D, 0.35)}${black([
          [84, 216, 58, 262, 84, 322, 20], [116, 208, 90, 262, 114, 338, 20], [146, 208, 124, 260, 144, 330, 19], [176, 210, 160, 262, 172, 326, 19], [206, 208, 198, 262, 200, 330, 19],
          [52, 322, 78, 336, 108, 336, 14], [128, 372, 132, 346, 126, 322, 15], [186, 374, 188, 350, 184, 326, 14], [234, 372, 234, 344, 226, 312, 14],
          [218, 196, 254, 220, 262, 292, 21], [230, 168, 282, 190, 292, 262, 21], [236, 140, 290, 152, 318, 206, 20], [240, 112, 286, 118, 326, 152, 18], [336, 236, 306, 262, 292, 312, 17], [326, 300, 294, 326, 262, 336, 15],
        ])}`;
  return {
    w: 430, h: 470,
    parts: {
      tail: `<path d="M72 270C34 276 26 312 32 348" stroke="${W}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M72 270C34 276 26 312 32 348" stroke="${K}" stroke-width="13.4" stroke-dasharray="8 11" stroke-dashoffset="-10" fill="none"/><path d="M26 338C8 366 12 392 28 408C48 394 54 366 41 336Q33 330 26 338Z" fill="${K}"/>`,
      body: `${farLeg(142)}${farLeg(238)}${mane}
        ${within(body + limb(97, 310, 148, 66, 44) + limb(283, 300, 158, 62, 44), W, `${coat}${legShade(97, 350, 120, 40, D, 0.55)}${legShade(283, 350, 120, 40, D, 0.55)}${bands(97, 322, 136)}${bands(283, 322, 136)}`)}`,
      head: `${within("M283 54Q276 24 288 13Q306 5 322 14Q332 28 325 54Z", K, `<path d="M293 4L296 36M304 2V36M315 4L312 36" stroke="#a39a96" stroke-width="2.6"/>`)}${[[264, 62, -24], [342, 60, 24]].map(([x, y, a]) => at(x, y, a, 1, `<path d="M-18 16Q-27 -26 0 -52Q27 -26 18 16Z" fill="${W}"/><path d="M-10 12Q-15 -20 0 -39Q15 -20 10 12Z" fill="${P}"/>`)).join("")}
        ${within("M244 112C242 70 268 46 304 46C340 48 356 72 366 98C400 104 418 126 416 152C414 184 386 200 356 194C330 194 312 186 296 176C264 170 246 146 244 112Z", W, `${soft("M250 150Q300 210 350 200V230H240Z", D, 0.8)}${black([[290, 36, 292, 62, 300, 84, 13], [312, 36, 312, 58, 312, 78, 12], [334, 42, 328, 62, 324, 80, 11], [262, 50, 270, 72, 284, 92, 13], [236, 88, 254, 98, 274, 104, 13], [236, 124, 258, 128, 278, 124, 13], [246, 160, 264, 154, 284, 142, 13], [280, 190, 294, 170, 304, 156, 12]])}<path d="M364 92C346 116 342 156 354 204H430V90Z" fill="${K}"/>${soft("M372 104Q402 110 406 136Q388 122 368 122Z", "#8d8284", 0.75)}`)}
        <g fill="#998d8d"><ellipse cx="396" cy="138" rx="5" ry="7" transform="rotate(14 396 138)"/><ellipse cx="376" cy="134" rx="4.6" ry="6.4" transform="rotate(14 376 134)"/></g><path d="M366 168Q382 184 400 168" stroke="#b3a6a4" stroke-width="4.8" fill="none" stroke-linecap="round"/>${eye(322, 118, 1.12, 6)}${blush(320, 146, 14)}`,
    },
    // the same zebra on the move: the body on its own, and each leg
    walk: { trunk: `${mane}${within(body, W, coat)}`, "leg-fb": farLeg(142, hipLeg), "leg-ff": farLeg(238, hipLeg), "leg-nb": nearLeg(97), "leg-nf": nearLeg(283) },
    turn: { tail: "16% 58%", head: "66% 30%" }, face: [204, 0, 222, 222],
  };
};

const hippo = () => {
  const G = "#a08c9b", D = "#74616f", L = "#c8b3bc", H = "#bcaab6", N = "#f3e7d3", P = "#e2a5a0";
  const nails = (x, y) => [-0.27, 0, 0.27].map((q) => `<path d="M${x + q * 78 - 10} ${y + 1}Q${x + q * 78 - 10} ${y - 16} ${x + q * 78} ${y - 16}T${x + q * 78 + 10} ${y + 1}Z" fill="${N}"/>`).join("");
  const ear = (x, y, a) => at(x, y, a, 1, `<path d="M-21 18Q-30 -24 0 -28Q30 -24 21 18Z" fill="${G}"/><path d="M-11 12Q-16 -13 0 -16Q16 -13 11 12Z" fill="${P}"/>`);
  const body = "M138 214C134 128 196 84 284 82C384 80 452 126 454 206C454 272 420 312 344 316C286 322 238 322 200 312C160 298 140 262 138 214Z";
  const coat = `${soft("M252 300Q312 342 372 300V350H252Z", D, 0.95)}`;
  const farLeg = (x) => `<path d="${hipLeg(x, 270, 80, 70, 64)}" fill="#7f6b7a"/>${nails(x, 350)}`;
  const nearLeg = (x) => `${within(hipLeg(x, 268, 92, 86, 80), G, legShade(x, 300, 80, 60, D, 0.6))}${nails(x, 360)}`;
  return {
    w: 480, h: 370,
    parts: {
      tail: `<path d="M438 176Q470 190 462 226" stroke="${D}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M455 218Q442 242 456 258Q476 244 469 218Z" fill="#54424f"/>`,
      body: `<path d="${limb(266, 262, 88, 70, 64)}${limb(346, 262, 88, 70, 64)}" fill="#7f6b7a"/>${nails(266, 350)}${nails(346, 350)}
        ${within(body + limb(212, 250, 110, 92, 80) + limb(410, 236, 124, 88, 80), G, `${coat}${legShade(212, 290, 90, 60, D, 0.6)}${legShade(410, 270, 110, 60, D, 0.6)}${soft("M250 92Q350 70 424 140Q340 116 250 128Z", H, 0.9)}${soft("M150 120Q262 150 250 300L180 320Z", D, 0.5)}`)}${nails(212, 360)}${nails(410, 360)}<path d="M362 262Q374 284 370 304" stroke="${D}" stroke-width="4.5" stroke-linecap="round" fill="none" opacity=".7"/>`,
      head: `${ear(100, 52, -20)}${ear(216, 50, 20)}
        ${within("M70 132C70 74 106 42 160 42C216 42 250 78 252 134C254 190 236 238 206 252H108C78 236 70 186 70 132Z", G, `${soft("M200 40Q262 120 210 260H280V40Z", D, 0.5)}${soft("M100 60Q160 34 206 66Q160 62 108 92Z", H, 0.9)}`)}
        ${within("M28 196C28 152 62 134 100 142C132 148 176 146 206 140C250 134 280 158 280 198C280 246 224 272 154 272C82 272 28 246 28 196Z", L, `${soft("M20 232Q150 296 290 222V300H20Z", "#957f8e", 0.75)}${soft("M60 154Q150 172 240 152Q150 200 60 176Z", "#e0d0d3", 0.8)}`)}
        <g fill="#7b6673"><ellipse cx="104" cy="172" rx="9" ry="7.4" transform="rotate(-14 104 172)"/><ellipse cx="190" cy="171" rx="9" ry="7.4" transform="rotate(14 190 171)"/></g>
        <path d="M146 232Q180 244 206 216" stroke="${INK}" stroke-width="5.2" fill="none" stroke-linecap="round"/><path d="M199 211Q207 211 212 217" stroke="${INK}" stroke-width="4.4" fill="none" stroke-linecap="round"/>
        ${eye(118, 112, 1.2, -3)}${eye(196, 111, 1.2, 3)}${blush(92, 133, 13)}${blush(226, 131, 13)}`,
    },
    walk: { trunk: within(body, G, coat), "leg-fb": farLeg(346), "leg-ff": farLeg(266), "leg-nb": nearLeg(408), "leg-nf": nearLeg(212) },
    turn: { tail: "91% 48%", head: "38% 56%" }, face: [16, 10, 276, 276],
  };
};

// hangs by one hand and its tail's tip is free: the whole of it swings from the top
const monkey = () => {
  const G = "#8a5532", D = "#6b3e24", L = "#f0c79a";
  return {
    w: 300, h: 460,
    parts: {
      tail: `<path d="M176 332Q254 346 256 282Q252 244 222 254Q204 266 220 284" stroke="${D}" stroke-width="15" fill="none" stroke-linecap="round"/>`,
      body: `<path d="M172 240Q214 150 158 20" stroke="${G}" stroke-width="27" fill="none" stroke-linecap="round"/><path d="M140 22Q138 -2 158 0Q180 0 178 24Q170 42 156 38Q142 36 140 22Z" fill="${L}"/>
        <path d="M136 344Q112 376 124 414" stroke="${D}" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M166 344Q188 372 178 406" stroke="${G}" stroke-width="26" fill="none" stroke-linecap="round"/>${E(118, 424, 22, 14, L, -10)}${E(184, 418, 22, 14, L, 14)}
        ${within("M96 282Q100 214 152 212Q206 216 208 286Q204 358 152 360Q100 356 96 282Z", G, `<ellipse cx="146" cy="300" rx="36" ry="46" fill="${L}"/>${soft("M198 220Q210 300 160 370H230V220Z", D, 0.6)}`)}<path d="M108 250Q60 262 52 306" stroke="${G}" stroke-width="24" fill="none" stroke-linecap="round"/>${E(50, 316, 16, 17, L)}`,
      head: `${E(74, 158, 24, 26, G)}${E(74, 160, 13, 15, L)}${E(218, 158, 24, 26, G)}${E(218, 160, 13, 15, L)}<path d="M136 96q-6-20 8-30q-2 14 8 12q4 10 0 20Z" fill="${G}"/>
        ${within("M146 88Q218 90 216 164Q212 234 146 236Q80 234 76 164Q74 90 146 88Z", G, `${soft("M204 100Q230 180 160 240H240V100Z", D, 0.55)}<path d="M146 132Q168 108 190 126Q208 150 188 178Q204 226 146 230Q88 226 104 178Q84 150 102 126Q124 108 146 132Z" fill="${L}"/>`)}
        ${eye(121, 156, 1.05)}${eye(171, 156, 1.05)}<g fill="${INK}"><ellipse cx="139" cy="180" rx="3.6" ry="3"/><ellipse cx="153" cy="180" rx="3.6" ry="3"/></g><path d="M118 192Q146 226 174 192Q146 202 118 192Z" fill="#8f3b2c"/>${blush(106, 182, 11)}${blush(186, 182, 11)}`,
    },
    turn: { tail: "59% 72%", head: "49% 50%" }, face: [40, 54, 212, 212],
  };
};

/** A monkey's arm or leg in two pieces, both straight up from the joint x, y: the upper one u long, and the lower one as long again
 *  with the hand at its end. climb.ts bends them at the elbow. a: how thick at the joint; hand: its half width */
const HAND = "#b98554";
const bones = (name, x, y, u, a, c, hand, skin, all) => {
  const tube = (y1, y2, p, q, belly) => `<path d="M${x - p} ${y1}A${p} ${p} 0 0 0 ${x + p} ${y1}C${x + p + belly} ${y1 - (y1 - y2) * 0.35} ${x + q} ${y1 - (y1 - y2) * 0.7} ${x + q} ${y2}A${q} ${q} 0 0 0 ${x - q} ${y2}C${x - q} ${y1 - (y1 - y2) * 0.7} ${x - p - belly} ${y1 - (y1 - y2) * 0.35} ${x - p} ${y1}Z" fill="${c}"/>`;
  const e = y - u, h = e - u, w = hand;
  // fingers curled over the bough, the thumb lower down the side
  const fist = `<path d="M${x - w * 0.7} ${h + 20}Q${x - w * 1.5} ${h + 14} ${x - w * 1.3} ${h + 4}Q${x - w} ${h} ${x - w * 0.6} ${h + 8}Z" fill="${skin}"/><path d="M${x - w} ${h}Q${x - w - 3} ${h - 25} ${x - w * 0.3} ${h - 25}H${x + w * 0.4}Q${x + w + 4} ${h - 25} ${x + w} ${h}Q${x + w} ${h + 18} ${x + w * 0.5} ${h + 20}H${x - w * 0.5}Q${x - w} ${h + 18} ${x - w} ${h}Z" fill="${skin}"/><path d="M${x - w * 0.42} ${h - 14}V${h + 6}M${x + w * 0.06} ${h - 16}V${h + 8}M${x + w * 0.52} ${h - 13}V${h + 5}" stroke="${HAND}" stroke-width="3.2" stroke-linecap="round"/>`;
  return { [`${name}-u`]: all + tube(y, e, a * 1.08, a * 0.94, 2), [`${name}-l`]: all + tube(e, h + 14, a * 0.94, a * 0.72, 2) + fist };
};

// the monkey on all fours under the bough, its head to the right (climb.ts has the same joints)
const climber = () => {
  const G = "#8a5532", D = "#6b3e24", L = "#f0c79a", L2 = "#dcae7e";
  const all = `<path d="M0 0H460V380H0Z" fill="none"/>`;
  return {
    w: 460, h: 380,
    parts: {
      tail: `<path d="M0 0H460V380H0Z" fill="none"/><path d="M112 270Q44 282 40 326Q42 364 78 358Q104 346 88 326" stroke="${D}" stroke-width="16" fill="none" stroke-linecap="round"/>`,
      body: within("M92 262Q88 206 150 194Q210 184 268 196Q312 208 306 256Q296 312 220 322Q104 326 92 262Z", G, `${soft("M80 270Q190 330 320 250V340H80Z", D, 0.7)}<path d="M132 274Q138 240 196 240Q254 240 262 268Q256 304 200 306Q140 306 132 274Z" fill="${L}"/>`),
      head: at(184, 71, 0, 1, monkey().parts.head),
    },
    walk: {
      ...bones("hand-f", 296, 218, 88, 14, D, 18, L2, all), ...bones("foot-f", 106, 226, 88, 15, D, 20, L2, all),
      ...bones("hand-n", 236, 214, 88, 15, G, 19, L, all), ...bones("foot-n", 152, 216, 88, 16, G, 21, L, all),
    },
  };
};

// the other monkey, upright: it dangles by one arm (climb.ts has the same joints)
const swinger = () => {
  const G = "#8a5532", D = "#6b3e24", L = "#f0c79a", L2 = "#dcae7e", all = `<path d="M0 0H300V540H0Z" fill="none"/>`, low = (d) => at(0, 70, 0, 1, d);
  return {
    w: 300, h: 540,
    parts: {
      tail: `${all}${at(304, 70, 0, [-1, 1], monkey().parts.tail)}`,
      body: all + low(within("M96 290Q100 222 152 220Q206 224 208 294Q204 366 152 368Q100 364 96 290Z", G, `<ellipse cx="148" cy="306" rx="36" ry="46" fill="${L}"/>${soft("M198 228Q210 308 160 378H230V228Z", D, 0.6)}`)),
      head: all + low(monkey().parts.head),
    },
    walk: {
      ...bones("arm-f", 190, 308, 92, 15, D, 19, L2, all), ...bones("arm-n", 107, 310, 136, 17, G, 20, L, all),
      legs: `${all}${low(`<path d="M176 350Q200 384 188 420" stroke="${D}" stroke-width="26" fill="none" stroke-linecap="round"/>${E(196, 432, 23, 14, L2, 12)}<path d="M130 352Q108 386 122 422" stroke="${G}" stroke-width="27" fill="none" stroke-linecap="round"/>${E(128, 436, 23, 14, L, -8)}`)}`,
    },
  };
};

const toucan = () => {
  const K = "#2d3a42", D = "#1f2a31";
  // an open wing, up from the shoulder: long feathers fanned towards the tail, with two shorter rows laid over their roots
  const wing = (c) => at(172, 150, 0, 1, [[6, 144, 72, 31], [4, 96, 60, 31], [3, 56, 48, 30]].map(([n, long, spread, w], row) => Array.from({ length: n }, (_, k) => n - 1 - k).map((i) => { const u = i / (n - 1), l = long * (1 - u * u * 0.42); return at(0, 0, -8 + u * spread, 1, `<path d="M-6 0C${-w * 0.75} ${-l * 0.45} ${-w * 0.62} ${-l * 0.94} 0 ${-l}C${w * 0.62} ${-l * 0.94} ${w * 0.75} ${-l * 0.45} 6 0Z" fill="${c[row === 1 ? 2 : (row + i) % 2]}"/><path d="M0 ${-l * 0.35}V${-l * 0.86}" stroke="${c[3]}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`); }).join("")).join(""));
  return {
    w: 300, h: 300,
    parts: {
      body: `<path d="M206 196L262 282L228 290L180 220Z" fill="${D}"/><path d="M196 206L236 292L204 294L166 226Z" fill="${K}"/>${within("M104 120Q104 60 162 62Q216 70 222 150Q220 236 164 252Q112 246 106 186Z", K, `<path d="M96 110Q150 84 174 126Q176 178 118 192L90 190Z" fill="#fbf1d6"/><path d="M104 174Q134 196 162 164L166 186Q136 214 106 194Z" fill="#e8663a"/>`)}<path d="M172 146Q226 150 228 222Q184 224 164 188Z" fill="${D}"/>`,
      head: `${within("M134 78Q92 44 40 74Q6 98 18 140Q22 150 32 146Q48 118 128 126Q146 104 134 78Z", "#f2a33a", `<path d="M10 116Q60 88 140 104V150H10Z" fill="#e2703a"/><path d="M10 160Q8 100 38 84L46 124Z" fill="${K}"/>`)}<path d="M26 122Q70 98 132 104" stroke="#a84a24" stroke-width="4" fill="none" stroke-linecap="round"/>${E(154, 92, 23, 22, "#8ec6cf")}${eye(154, 94, 0.95)}`,
    },
    // what it flies with: its feet (tucked up then) and two open wings
    walk: { feet: `<path d="M150 246v22M176 244v22" stroke="#d98a3a" stroke-width="8" stroke-linecap="round"/>`, "wing-n": wing([K, "#3b4c57", "#4d626f", "#8199a5"]), "wing-f": wing([D, "#26333b", "#2f3f49", "#4c606c"]) },
    turn: { head: "52% 34%" }, face: [6, 20, 216, 216],
  };
};

// ---- the plains' others, seen only out in the scene
const rhino = () => {
  const G = "#a89c8d", D = "#7b6f63", L = "#cabfb0", N = "#efe3cf", HORN = "#f3e6cb";
  const nails = (x, y) => [-0.27, 0, 0.27].map((q) => E(x + q * 72, y - 5, 9, 7, N)).join("");
  const body = "M150 200C150 108 222 82 312 80C412 78 478 124 482 204C484 270 446 312 370 318H230C176 312 152 262 150 200Z";
  return {
    w: 520, h: 380,
    parts: {
      tail: `<path d="M468 160Q506 180 494 236" stroke="${D}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M488 226Q474 252 488 272Q508 256 501 226Z" fill="#54493f"/>`,
      body: `<path d="${limb(284, 262, 98, 70, 62)}${limb(368, 262, 98, 70, 62)}" fill="#877b6e"/>${nails(284, 360)}${nails(368, 360)}
        ${within(body + limb(222, 250, 120, 88, 76) + limb(432, 236, 134, 86, 76), G, `${soft("M262 296Q330 340 392 296V360H262Z", D, 0.95)}${soft("M250 92Q370 64 450 140Q350 112 250 132Z", L, 0.95)}${legShade(222, 290, 90, 60, D, 0.6)}${legShade(432, 270, 110, 60, D, 0.6)}`)}${nails(222, 370)}${nails(432, 370)}
        <path d="M262 104Q232 190 268 286M392 98Q366 180 392 262Q404 286 400 306" stroke="${D}" stroke-width="5.5" stroke-linecap="round" fill="none" opacity=".75"/>`,
      head: `<path d="M28 214C6 176 8 132 26 96C36 142 56 166 84 176Z" fill="${HORN}"/><path d="M40 196Q22 166 24 130" stroke="#d3bf98" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M82 172Q72 142 82 120Q94 144 116 154Z" fill="${HORN}"/>
        ${[[176, 108, -14], [214, 112, 22]].map(([x, y, a]) => at(x, y, a, 1, `<path d="M-18 24Q-28 -16 2 -36Q26 -12 18 24Z" fill="${G}"/><path d="M-8 18Q-14 -8 2 -22Q14 -6 9 18Z" fill="#dca596"/>`)).join("")}
        ${within("M204 116C156 98 106 128 76 160C42 180 14 198 16 232C20 266 62 276 98 268C146 270 204 262 224 220C238 180 234 134 204 116Z", G, `${soft("M20 250Q130 292 230 200V300H20Z", D, 0.7)}${soft("M90 156Q150 104 206 126Q150 134 104 176Z", L, 0.95)}`)}
        ${E(38, 220, 6, 8, "#5f544a", 20)}<path d="M44 250Q74 262 98 242M92 237Q100 236 105 243" stroke="${INK}" stroke-width="5.2" stroke-linecap="round" fill="none"/>${eye(128, 188, 1.25, -4)}${blush(146, 216, 15)}`,
    },
    walk: {
      trunk: `${within(body, G, `${soft("M262 296Q330 340 392 296V360H262Z", D, 0.95)}${soft("M250 92Q370 64 450 140Q350 112 250 132Z", L, 0.95)}`)}<path d="M262 104Q232 190 268 286M392 98Q366 180 392 262Q404 286 400 306" stroke="${D}" stroke-width="5.5" stroke-linecap="round" fill="none" opacity=".75"/>`,
      ...Object.fromEntries([["leg-fb", 368], ["leg-ff", 284]].map(([k, x]) => [k, `<path d="${hipLeg(x, 268, 92, 70, 62)}" fill="#877b6e"/>${nails(x, 360)}`])),
      ...Object.fromEntries([["leg-nb", 432], ["leg-nf", 222]].map(([k, x]) => [k, `${within(hipLeg(x, 268, 102, 84, 76), G, legShade(x, 300, 80, 60, D, 0.6))}${nails(x, 370)}`])),
    },
    turn: { tail: "90% 42%", head: "42% 50%", "leg-nf": "42.7% 70.5%", "leg-nb": "83.1% 70.5%", "leg-ff": "54.6% 70.5%", "leg-fb": "70.8% 70.5%" },
  };
};

const meerkat = () => {
  const G = "#d9ab70", D = "#b07f48", L = "#f6e0b8", K = "#5b3d2a";
  return {
    w: 200, h: 380,
    parts: {
      tail: `<path d="M124 352Q176 356 184 300" stroke="${D}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M185 306L184 290" stroke="${K}" stroke-width="14" stroke-linecap="round"/>`,
      body: `${within("M70 130C48 190 42 270 54 340Q60 372 100 372Q140 372 146 340C158 270 152 190 130 130Z", G, `<path d="M82 150Q64 250 76 340H124Q136 250 118 150Z" fill="${L}"/>${soft("M128 140Q164 260 140 380H120Q140 250 118 140Z", D, 0.8)}`)}
        ${E(76, 370, 25, 10, G)}${E(124, 370, 25, 10, G)}<path d="M66 172Q52 220 86 244M134 172Q148 220 114 244" stroke="${D}" stroke-width="17" stroke-linecap="round" fill="none"/>${E(88, 246, 11, 9, K)}${E(112, 246, 11, 9, K)}`,
      head: `${E(44, 84, 15, 17, K)}${E(156, 84, 15, 17, K)}${within("M100 24C146 24 164 62 160 96C156 132 126 154 100 154C74 154 44 132 40 96C36 62 54 24 100 24Z", G, `${soft("M134 30Q150 90 110 160H170V30Z", D, 0.5)}<path d="M100 92Q66 104 68 130Q76 156 100 156T132 130Q134 104 100 92Z" fill="${L}"/>`)}
        ${E(72, 86, 20, 17, K, -14)}${E(128, 86, 20, 17, K, 14)}<path d="M62 90Q72 76 82 90M118 90Q128 76 138 90" stroke="#fff3dc" stroke-width="5" stroke-linecap="round" fill="none"/>${E(100, 110, 11, 8, INK)}${smile(100, 124, 0.8)}${blush(58, 116, 10)}${blush(142, 116, 10)}`,
    },
    turn: { tail: "62% 92%", head: "50% 38%" },
  };
};

const impala = () => {
  const G = "#cf8a4c", D = "#a5642f", L = "#fbe8c8", K = "#4b3226";
  const foot = (x, y) => `<path d="M${x - 10} ${y - 15}H${x + 10}L${x + 12} ${y}H${x - 12}Z" fill="${K}"/>`;
  return {
    w: 360, h: 400,
    parts: {
      tail: `<path d="M66 190Q40 206 46 244" stroke="${L}" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M62 190Q38 206 42 240" stroke="${K}" stroke-width="5" stroke-linecap="round" fill="none"/>`,
      body: `<path d="${limb(122, 216, 168, 40, 19)}${limb(216, 216, 168, 36, 19)}" fill="${D}"/>${foot(122, 384)}${foot(216, 384)}
        ${within("M58 204C58 162 100 150 150 156C200 160 236 140 264 152C288 172 278 224 250 238C200 254 120 254 84 242C66 234 58 220 58 204Z" + limb(88, 210, 182, 50, 21) + limb(246, 206, 186, 42, 21), G, `<path d="M96 268Q170 206 250 244V290H96Z" fill="${L}"/>${soft("M66 190Q150 150 270 168Q160 176 70 220Z", "#eab06c", 0.9)}`)}${foot(88, 392)}${foot(246, 392)}`,
      head: `<path d="M262 66C238 44 262 24 246 4M282 62C268 40 290 26 278 4" stroke="${K}" stroke-width="8.5" stroke-linecap="round" fill="none"/>
        ${at(246, 76, -62, 1, `<path d="M0 8C-16 -4 -16 -30 0 -48C16 -30 16 -4 0 8Z" fill="${G}"/><path d="M0 0C-8 -8 -8 -24 0 -36C8 -24 8 -8 0 0Z" fill="#f0b9a0"/>`)}
        ${within("M214 214C232 160 240 124 248 86L292 108C294 156 290 196 268 226Z", G, soft("M290 100Q300 170 262 230H310V100Z", L, 0.95))}
        ${within("M248 62C276 50 304 62 326 92C340 108 332 126 312 126C284 130 258 122 246 100C238 84 240 70 248 62Z", G, '<path d="M286 130Q300 104 344 102V140H286Z" fill="#fbe8c8"/>')}${E(329, 104, 8, 7, K)}${eye(284, 88, 0.95, 8)}<path d="M302 117Q314 120 322 114" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/>${blush(274, 108, 9)}`,
    },
    walk: {
      trunk: within("M58 204C58 162 100 150 150 156C200 160 236 140 264 152C288 172 278 224 250 238C200 254 120 254 84 242C66 234 58 220 58 204Z", G, `<path d="M96 268Q170 206 250 244V290H96Z" fill="${L}"/>${soft("M66 190Q150 150 270 168Q160 176 70 220Z", "#eab06c", 0.9)}`),
      ...Object.fromEntries([["leg-fb", 122], ["leg-ff", 216]].map(([k, x]) => [k, `<path d="${hipLeg(x, 222, 162, 38, 19)}" fill="${D}"/>${foot(x, 384)}`])),
      ...Object.fromEntries([["leg-nb", 88, 48], ["leg-nf", 246, 42]].map(([k, x, top]) => [k, `<path d="${hipLeg(x, 216, 176, top, 21)}" fill="${G}"/>${foot(x, 392)}`])),
    },
    turn: { tail: "17% 48%", head: "67% 52%", "leg-nb": "24.4% 54%", "leg-nf": "68.3% 54%", "leg-fb": "33.9% 55.5%", "leg-ff": "60% 55.5%" },
  };
};

const cheetah = () => {
  const G = "#ebb454", D = "#c98d38", L = "#fdeecb", S = "#4f3319";
  const body = "M72 156C72 112 124 98 190 106C240 110 286 84 326 96C352 118 348 172 316 190C262 206 160 208 108 198C82 190 72 174 72 156Z";
  const dots = (list) => `<g fill="${S}">${list.map(([x, y, r = 6]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.82}"/>`).join("")}</g>`;
  const coat = dots([[96, 134], [92, 160], [118, 122], [116, 148], [112, 174], [142, 118], [140, 142], [138, 166], [136, 188, 5], [166, 122], [164, 148], [162, 172], [190, 124], [188, 148], [186, 174], [214, 124], [212, 150], [212, 176], [238, 120], [238, 146], [238, 172], [262, 112], [262, 138], [264, 164], [286, 104], [288, 130], [290, 156], [286, 180, 5], [312, 112], [314, 140], [314, 166]]);
  const paw = (x, y, c) => `<path d="M${x - 13} ${y - 12}H${x + 12}C${x + 24} ${y - 10} ${x + 24} ${y} ${x + 16} ${y}H${x - 12}Z" fill="${c}"/>`;
  const shins = (x) => dots([[x - 10, 196, 5], [x + 8, 206, 5], [x - 6, 222, 5], [x + 6, 240, 4.5], [x - 4, 258, 4.5]]);
  const trunk = within(body, G, `${soft("M100 214Q200 168 320 200V230H100Z", L, 0.95)}${coat}`);
  const far = (x) => `<path d="${hipLeg(x, 164, 142, 44, 23)}" fill="${D}"/>${paw(x, 310, D)}`;
  const near = (x, top) => `${within(hipLeg(x, 160, 152, top, 25), G, shins(x))}${paw(x, 318, G)}`;
  const tail = `<path d="M84 132C40 130 26 176 34 214C38 236 26 250 12 248" stroke="${G}" stroke-width="15" stroke-linecap="round" fill="none"/><path d="M36 204L26 207M39 222L28 226M30 240L24 232" stroke="${S}" stroke-width="7"/><path d="M16 248L10 248" stroke="${S}" stroke-width="16" stroke-linecap="round"/>`;
  return {
    w: 460, h: 330,
    parts: {
      tail,
      body: `${far(132)}${far(276)}${trunk}${near(98, 58)}${near(312, 48)}`,
      head: `${within("M288 132C300 96 320 74 352 62L392 104C376 136 348 166 318 178Z", G, dots([[318, 112], [330, 134], [312, 150], [346, 148, 5]]))}
        ${[[340, 40, -26], [388, 32, 16]].map(([x, y, a]) => at(x, y, a, 1, `<circle r="15" fill="${S}"/><circle cy="3" r="10" fill="#f0c98a"/>`)).join("")}
        ${within("M330 70C330 38 358 26 384 30C414 34 432 58 434 84C436 108 414 122 384 120C350 120 330 102 330 70Z", G, `<path d="M378 92C392 78 426 78 440 92V130H372C366 112 368 100 378 92Z" fill="${L}"/>${dots([[352, 48, 4], [366, 42, 4], [380, 48, 4], [356, 62, 4], [346, 78, 4], [350, 94, 4]])}`)}
        <path d="M388 74Q380 92 388 112M420 74Q424 84 422 94" stroke="${S}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M410 84Q420 80 428 85Q426 95 418 97Q410 94 410 84Z" fill="${S}"/><path d="M418 97V102Q410 111 400 105M418 102Q424 109 431 103" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/>${eye(384, 68, 0.95, 4)}${eye(417, 67, 0.75, 4)}${blush(372, 96, 9)}`,
    },
    walk: { trunk, "leg-fb": far(132), "leg-ff": far(276), "leg-nb": near(98, 58), "leg-nf": near(312, 48) },
    turn: { tail: "18% 40%", head: "70% 46%", "leg-nb": "21.3% 52%", "leg-nf": "67.8% 52%", "leg-fb": "28.7% 52%", "leg-ff": "60% 52%" },
  };
};

const warthog = () => {
  const G = "#a7816a", D = "#7f5d4b", L = "#c9a68c", M = "#4f3830", T = "#fbf1dc";
  const body = "M150 190C140 120 200 92 270 92C350 90 412 122 414 184C414 226 380 250 320 252H230C180 250 154 232 150 190Z";
  const hoof = (x, y) => `<path d="M${x - 17} ${y - 15}H${x + 17}L${x + 19} ${y}H${x - 19}Z" fill="${M}"/>`;
  const mane = `<path d="M132 92C150 50 176 74 186 58C196 78 214 58 226 70C238 82 256 68 268 80C284 86 300 82 316 96C280 92 226 96 184 124Z" fill="${M}"/>`;
  const trunk = `${mane}${within(body, G, `${soft("M180 262Q290 214 400 250V280H180Z", D, 0.7)}${soft("M200 108Q300 82 396 140Q300 116 210 140Z", L, 0.9)}<path d="M300 128l10 16M330 126l10 16M360 138l9 15M286 156l10 16M318 158l10 16M350 166l9 15" stroke="${D}" stroke-width="4.5" stroke-linecap="round" opacity=".6"/>`)}`;
  const far = (x) => `<path d="${hipLeg(x, 206, 84, 50, 34)}" fill="${D}"/>${hoof(x, 300)}`, near = (x) => `<path d="${hipLeg(x, 206, 92, 62, 37)}" fill="${G}"/>${hoof(x, 308)}`;
  return {
    w: 460, h: 320,
    parts: {
      tail: `<path d="M404 142Q436 116 430 58" stroke="${D}" stroke-width="8.5" stroke-linecap="round" fill="none"/><path d="M430 70C410 46 420 20 434 8C446 24 450 50 430 70Z" fill="${M}"/>`,
      body: `${far(244)}${far(330)}${trunk}${near(200)}${near(374)}`,
      head: `${[[150, 76, -24], [184, 84, 22]].map(([x, y, a]) => at(x, y, a, 1, `<path d="M-15 24C-24 0 -14 -26 2 -36C18 -22 22 4 14 24Z" fill="${D}"/><path d="M-6 18C-12 0 -6 -16 2 -23C10 -14 12 2 7 18Z" fill="#dba592"/>`)).join("")}
        ${within("M200 108C168 78 122 88 100 120C78 142 44 152 26 172C10 192 20 222 48 224C84 232 120 244 156 236C200 226 222 196 220 160C218 136 212 120 200 108Z", G, `${soft("M30 214Q120 262 220 190V260H30Z", D, 0.7)}${soft("M100 130Q150 92 200 122Q150 124 110 160Z", L, 0.95)}`)}
        <ellipse cx="32" cy="194" rx="19" ry="25" fill="#c58f7c" transform="rotate(12 32 194)"/><ellipse cx="27" cy="187" rx="4.5" ry="6.5" fill="${M}"/><ellipse cx="32" cy="204" rx="4.500" ry="6.500" fill="${M}"/>
        <path d="M148 196Q166 190 170 206Q158 216 146 208Z" fill="${D}"/><path d="M104 150Q96 140 104 130Q114 134 116 146Z" fill="${D}"/>
        <path d="M70 216Q94 226 118 212" stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M82 218C62 218 52 196 62 176C70 192 82 198 98 200Z" fill="${T}"/><path d="M114 214C104 206 102 192 110 180C114 194 122 200 132 200Z" fill="${T}"/>
        ${eye(140, 148, 1.1, -4)}${blush(140, 178, 13)}<path d="M166 92C158 62 174 50 178 34C188 54 186 72 198 78C202 92 190 104 166 92Z" fill="${M}"/>`,
    },
    walk: { trunk, "leg-fb": far(330), "leg-ff": far(244), "leg-nb": near(374), "leg-nf": near(200) },
    turn: { tail: "88% 44%", head: "44% 52%", "leg-nf": "43.5% 67%", "leg-nb": "81.3% 67%", "leg-ff": "53% 67%", "leg-fb": "71.7% 67%" },
  };
};

const ostrich = () => {
  const K = "#3f3639", P = "#eab196", D = "#cf8a70", W = "#fff6e6";
  const far = `<path d="M186 270L198 358L180 456M180 456L150 464M180 456L196 466" stroke="${D}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  const near = `<path d="M146 274L152 364L134 462M134 462L102 470M134 462L150 472" stroke="${P}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  const plumes = `${[[-26, 50], [0, 56], [26, 48]].map(([a, l]) => at(238, 196, 62 + a, 1, `<path d="M-16 6Q-24 ${-l * 0.8} 0 ${-l}Q24 ${-l * 0.8} 16 6Z" fill="${W}"/>`)).join("")}
        ${within("M68 222C72 168 130 148 184 158C234 166 266 196 258 232C246 280 190 304 142 296C98 290 66 262 68 222Z", K, soft("M90 190Q150 150 230 180Q150 180 96 226Z", "#77696c", 0.9))}
        ${[[126, 262], [156, 274], [188, 274], [218, 260]].map(([x, y]) => `<path d="M${x - 20} ${y - 20}Q${x} ${y - 34} ${x + 20} ${y - 20}Q${x + 20} ${y + 10} ${x + 6} ${y + 16}Q${x - 20} ${y + 8} ${x - 20} ${y - 20}Z" fill="${W}"/>`).join("")}<path d="M108 206Q150 186 204 206M118 226Q156 210 210 226" stroke="#6b5d60" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  return {
    w: 300, h: 480,
    parts: {
      body: `${far}${near}${plumes}`,
      head: `<path d="M96 226C62 190 98 130 90 64" stroke="${P}" stroke-width="24" stroke-linecap="round" fill="none"/><path d="M104 214C76 184 108 130 100 84" stroke="${D}" stroke-width="6" stroke-linecap="round" fill="none" opacity=".7"/>${E(96, 226, 30, 15, W, 36)}
        <path d="M96 30q-4-14 4-22M108 34q4-14 14-18M84 30q-8-10-6-20" stroke="${K}" stroke-width="5" stroke-linecap="round" fill="none"/>${E(92, 54, 32, 27, P)}<path d="M68 46Q34 50 26 64Q44 76 72 70Z" fill="#f0a14a"/><path d="M34 64Q50 66 66 60" stroke="#b8662c" stroke-width="3.6" stroke-linecap="round" fill="none"/>${eye(92, 50, 1, -4)}${blush(104, 66, 9)}`,
    },
    walk: { "leg-fb": far, "leg-nb": near, trunk: plumes },
    turn: { head: "33% 47%", "leg-nb": "48.7% 55%", "leg-fb": "62% 55%" },
  };
};

export const ANIMALS = { cheetah: cheetah(), warthog: warthog(), rhino: rhino(), meerkat: meerkat(), impala: impala(), ostrich: ostrich(),  lion: lion(), giraffe: giraffe(), elephant: elephant(), zebra: zebra(), hippo: hippo(), monkey: monkey(), climber: climber(), swinger: swinger(), toucan: toucan() };
