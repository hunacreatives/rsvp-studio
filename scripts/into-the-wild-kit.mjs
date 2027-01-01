// The brushes for Jungle Safari's art (scripts/into-the-wild-art.mjs): every leaf, tree, rock and animal is
// drawn here in code, so all of it is our own.

/** a repeatable random, so a re-run paints the same picture */
export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const f = (n) => Math.round(n * 10) / 10;
export const at = (x, y, rot, s, inside) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${Array.isArray(s) ? s.join(" ") : s})">${inside}</g>`;

/** Gouache: edges a hair uneven, and a dry grain over the paint. */
const brush = (id, patch, rough = 5, grain = 0.34) => `
<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4" result="w"/>
  <feDisplacementMap in="SourceGraphic" in2="w" scale="${rough}" xChannelSelector="R" yChannelSelector="G" result="s"/>
  <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="9" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 .12  0 0 0 0 .13  0 0 0 0 .08  0 0 0 -1.5 .86" result="dk"/>
  <feComposite in="dk" in2="s" operator="in" result="g"/>
  <feTurbulence type="fractalNoise" baseFrequency=".012 .02" numOctaves="3" seed="21" result="c"/>
  <feColorMatrix in="c" type="matrix" values="0 0 0 0 1  0 0 0 0 .97  0 0 0 0 .8  0 0 0 1.5 -.68" result="lt"/>
  <feComposite in="lt" in2="s" operator="in" result="l"/>
  <feComponentTransfer in="g" result="g2"><feFuncA type="linear" slope="${grain}"/></feComponentTransfer>
  <feComponentTransfer in="l" result="l2"><feFuncA type="linear" slope="${patch}"/></feComponentTransfer>
  <feMerge><feMergeNode in="s"/><feMergeNode in="l2"/><feMergeNode in="g2"/></feMerge>
</filter>`;
export const FILTERS = `${brush("paint", 0.12)}${brush("fur", 0.1, 1.6, 0.17)}${brush("leaf", 0.05)}
<filter id="lift" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="11" result="b"/><feOffset in="b" dx="-3" dy="15" result="o"/><feColorMatrix in="o" type="matrix" values="0 0 0 0 .03 0 0 0 0 .13 0 0 0 0 .1 0 0 0 .3 0" result="d"/><feMerge><feMergeNode in="d"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="shade" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="haze" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="40"/></filter>`;
export const svg = (w, h, body, defs = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${FILTERS}${defs}</defs>${body}</svg>`;
export const paint = (s) => `<g filter="url(#paint)">${s}</g>`;

/** the same brush with a smoother coat, for the animals and small things */
export const fur = (s) => `<g filter="url(#fur)">${s}</g>`;

/** a leaf standing off what is behind it, with its shadow on it */
export const lift = (s) => `<g filter="url(#lift)">${s}</g>`;

/** the curtain's leaves: flat, clean colour like the crowns and grass behind them, with only the paper's grain */
export const gouache = (s) => `<g filter="url(#leaf)">${s}</g>`;

let ids = 0;
/** things painted only inside a shape */
export const within = (d, fill, inside) => {
  const id = `c${ids++}`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/><g clip-path="url(#${id})">${inside}</g>`;
};

// ------------------------------------------------------------------ leaves: they grow up (-y) from 0,0

/** a long leaf with a pale rib, torn here and there */
export function banana(len, wide, c, { tears = [], lean = 0, seed = 1 } = {}) {
  const r = rng(seed), N = 44, L = [], R = [];
  const mid = (t) => [lean * t * t, -len * t];
  const w = (t) => wide * Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + t * 0.96)), 0.72);
  for (let i = 0; i <= N; i++) {
    const t = i / N, [x, y] = mid(t);
    L.push([x - w(t), y - w(t) * 0.12]);
    R.push([x + w(t), y - w(t) * 0.12]);
  }
  const rip = (side, s) => {
    for (const t of tears) {
      const i = Math.round((t + (s > 0 ? 0.05 : 0)) * N), [x, y] = mid(i / N);
      if (side[i]) side[i] = [x + s * w(t) * (0.3 + r() * 0.2), y + 6];
    }
  };
  rip(L, -1);
  rip(R, 1);
  const pts = [...L, ...R.reverse()];
  const d = `M${pts.map((p) => p.map(f).join(" ")).join("L")}Z`;
  const [tx, ty] = mid(0.97);
  const veins = Array.from({ length: 9 }, (_, i) => {
    const t = 0.1 + i * 0.09, [x, y] = mid(t), k = w(t) * 0.86;
    return `<path d="M${f(x)} ${f(y)}q${f(k * 0.5)} ${f(-k * 0.16)} ${f(k)} ${f(-k * 0.5)}M${f(x)} ${f(y)}q${f(-k * 0.5)} ${f(-k * 0.16)} ${f(-k)} ${f(-k * 0.5)}" stroke="${c[2]}" stroke-width="2.4" fill="none" opacity=".45"/>`;
  }).join("");
  return `${within(d, c[0], `<path d="M0 20Q${f(lean * 0.25)} ${f(-len * 0.5)} ${f(tx)} ${f(ty)}L${f(tx + wide * 2)} ${f(ty)}V20Z" fill="${c[1]}"/>${veins}`)}
  <path d="M0 ${f(len * 0.06)}Q${f(lean * 0.25)} ${f(-len * 0.5)} ${f(tx)} ${f(ty)}" stroke="${c[2]}" stroke-width="${f(Math.max(3, wide * 0.09))}" stroke-linecap="round" fill="none"/>`;
}

/** a broad whole leaf up a curving rib, half as wide as `wide(t)` says at each point (t: 0 stalk, 1 tip) */
const blade = (len, lean, wide, droop = 0.12, N = 48) => {
  const mid = (t) => [lean * t * t, -len * t], side = (s) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N, [x, y] = mid(t); return [x + s * wide(t), y + wide(t) * droop]; });
  const line = (P) => P.map((q) => q.map(f).join(" ")).join("L"), rib = Array.from({ length: N + 1 }, (_, i) => mid(i / N));
  return { mid, all: `M${line([...side(-1), ...side(1).reverse()])}Z`, right: `M${line([...rib, ...side(1).reverse()])}Z`, rib: `M${line(rib.slice(0, N - 1))}` };
};
const oval = (wide, fat = 0.62) => (t) => wide * Math.pow(Math.max(0, Math.sin(Math.PI * (0.03 + t * 0.97))), fat);

/** a prayer plant's leaf: long and short strokes of pale paint feathered off the rib */
export function calathea(len, wide, c, { lean = 0 } = {}) {
  const W = oval(wide), b = blade(len, lean, W);
  const marks = Array.from({ length: 13 }, (_, i) => {
    const t = 0.07 + i * 0.067, [x, y] = b.mid(t), long = i % 2 ? 0.52 : 0.84, h = len * 0.017;
    return [-1, 1].map((s) => { const ex = x + s * W(t) * long, ey = y - W(t) * long * 0.42; return `<path d="M${f(x)} ${f(y + h * 0.4)}Q${f((x + ex) / 2)} ${f((y + ey) / 2 + h * 1.7)} ${f(ex)} ${f(ey)}Q${f((x + ex) / 2)} ${f((y + ey) / 2 - h * 1.1)} ${f(x)} ${f(y - h * 0.4)}Z" fill="${c[2]}" opacity="${i % 2 ? 0.8 : 0.92}"/>`; }).join("");
  }).join("");
  return `${within(b.all, c[0], `<path d="${b.right}" fill="${c[1]}"/>${marks}`)}<path d="${b.rib}" stroke="${c[2]}" stroke-width="${f(wide * 0.06)}" fill="none" stroke-linecap="round"/>`;
}

/** an elephant's ear: a wide heart with bold pale veins */
export function ear(len, wide, c, { lean = 0 } = {}) {
  const W = (t) => wide * (t < 0.2 ? Math.pow(Math.sin((t / 0.2) * Math.PI * 0.5), 0.45) : Math.pow(Math.cos(((t - 0.2) / 0.8) * Math.PI * 0.5), 0.82)), b = blade(len, lean, W, 0.2);
  const veins = [0.08, 0.2, 0.34, 0.48, 0.62, 0.75].map((t, i) => {
    const [x, y] = b.mid(t), k = W(Math.min(1, t + 0.05)) * 0.9, up = i ? -k * 0.55 : k * 0.12;
    return [-1, 1].map((s) => `<path d="M${f(x)} ${f(y)}Q${f(x + s * k * 0.5)} ${f(y + up * 0.25)} ${f(x + s * k)} ${f(y + up)}" stroke="${c[2]}" stroke-width="${f(wide * (0.036 - i * 0.003))}" fill="none" stroke-linecap="round" opacity=".85"/>`).join("");
  }).join("");
  return `${within(b.all, c[0], `<path d="${b.right}" fill="${c[1]}"/>${veins}`)}<path d="${b.rib}" stroke="${c[2]}" stroke-width="${f(wide * 0.065)}" fill="none" stroke-linecap="round"/>`;
}

/** a leaf with a cream edge, brushed in unevenly */
export function edged(len, wide, c, cream, { lean = 0, seed = 4 } = {}) {
  const r = rng(seed), W = oval(wide, 0.7), n = Array.from({ length: 26 }, () => r()), b = blade(len, lean, W);
  const inner = blade(len * 0.965, lean, (t) => { const q = t * 24, i = Math.floor(q), m = n[i] + (n[i + 1] - n[i]) * (q - i); return Math.max(0, W(t) * (0.7 + m * 0.2)); });
  const veins = Array.from({ length: 10 }, (_, i) => { const t = 0.08 + i * 0.083, [x, y] = b.mid(t), k = W(t) * 0.7; return `M${f(x)} ${f(y)}q${f(k * 0.5)} ${f(-k * 0.2)} ${f(k)} ${f(-k * 0.62)}M${f(x)} ${f(y)}q${f(-k * 0.5)} ${f(-k * 0.2)} ${f(-k)} ${f(-k * 0.62)}`; }).join("");
  return `${within(b.all, cream[0], `<path d="${b.right}" fill="${cream[1]}"/><path d="${inner.all}" fill="${c[0]}"/><path d="${inner.right}" fill="${c[1]}"/><path d="${veins}" stroke="${c[2]}" stroke-width="3" fill="none" opacity=".55"/>`)}<path d="${b.rib}" stroke="${cream[0]}" stroke-width="${f(wide * 0.07)}" fill="none" stroke-linecap="round"/>`;
}

/** a wavy leaf: deep round lobes down both sides, a vein to each */
export function lobed(len, wide, c, { lean = 0, n = 6 } = {}) {
  const W = oval(wide, 0.6), b = blade(len, lean, (t) => W(t) * (0.6 + 0.4 * Math.pow(Math.abs(Math.sin(Math.PI * n * t)), 0.55)), -0.3, 150);
  const veins = Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, [x, y] = b.mid(Math.max(0.01, t - 0.03)), k = W(t) * 0.78; return `M${f(x)} ${f(y)}q${f(k * 0.5)} ${f(-k * 0.08)} ${f(k)} ${f(-k * 0.34)}M${f(x)} ${f(y)}q${f(-k * 0.5)} ${f(-k * 0.08)} ${f(-k)} ${f(-k * 0.34)}`; }).join("");
  return `${within(b.all, c[0], `<path d="${b.right}" fill="${c[1]}"/><path d="${veins}" stroke="${c[2]}" stroke-width="${f(wide * 0.03)}" fill="none" stroke-linecap="round" opacity=".8"/>`)}<path d="${b.rib}" stroke="${c[2]}" stroke-width="${f(wide * 0.055)}" fill="none" stroke-linecap="round"/>`;
}

/** a round leaf on a stalk, veins out from its heart (0,0), a notch at the stalk */
export function round(s, c) {
  const P = Array.from({ length: 73 }, (_, i) => { const a = ((-168 + (i * 336) / 72) * Math.PI) / 180, q = s * (1 + 0.025 * Math.sin(a * 9)); return `${f(Math.sin(a) * q)} ${f(-Math.cos(a) * q)}`; }), d = `M0 ${f(s * 0.1)}L${P.join("L")}Z`;
  const veins = [-140, -105, -70, -35, 0, 35, 70, 105, 140].map((g) => { const a = (g * Math.PI) / 180, x = Math.sin(a) * s, y = -Math.cos(a) * s, a2 = a + 0.2, a3 = a - 0.2; return `M0 0L${f(x * 0.9)} ${f(y * 0.9)}M${f(x * 0.55)} ${f(y * 0.55)}L${f(Math.sin(a2) * s * 0.86)} ${f(-Math.cos(a2) * s * 0.86)}M${f(x * 0.55)} ${f(y * 0.55)}L${f(Math.sin(a3) * s * 0.86)} ${f(-Math.cos(a3) * s * 0.86)}`; }).join("");
  return `${within(d, c[0], `<path d="M0 ${f(s * 1.2)}V${f(-s * 1.2)}H${f(s * 1.2)}V${f(s * 1.2)}Z" fill="${c[1]}"/><path d="${veins}" stroke="${c[2]}" stroke-width="${f(s * 0.024)}" fill="none" stroke-linecap="round" opacity=".8"/>`)}<circle r="${f(s * 0.05)}" fill="${c[2]}"/>`;
}

/** a fan palm: pleated blades spread round the top of the stalk (0,0) */
export function fan(s, c, { n = 15, spread = 118 } = {}) {
  return Array.from({ length: n }, (_, i) => { const q = (i / (n - 1)) * 2 - 1, l = s * (1 - 0.2 * q * q), h = s * 0.082; return at(0, 0, q * spread, 1, `<path d="M0 0L${f(-h)} ${f(-l * 0.66)}L0 ${f(-l)}Z" fill="${c[0]}"/><path d="M0 0L${f(h)} ${f(-l * 0.66)}L0 ${f(-l)}Z" fill="${c[1]}"/><path d="M0 0V${f(-l * 0.9)}" stroke="${c[2]}" stroke-width="${f(s * 0.009)}" opacity=".7"/>`); }).join("") + `<circle r="${f(s * 0.05)}" fill="${c[2]}"/>`;
}

/** a split leaf: fingers off a heart-shaped middle, dark on one half */
export function monstera(s, c) {
  const finger = (side, t, l, ang, w) => {
    const y = -s * t, a = (ang * Math.PI) / 180, ex = side * Math.cos(a) * l * s, ey = y - Math.sin(a) * l * s, W = w * s;
    const nx = Math.sin(a) * W * side, ny = Math.cos(a) * W;
    return `M0 ${f(y + W * 0.9)}Q${f(ex * 0.55 + nx)} ${f((y + ey) / 2 + ny * 1.35)} ${f(ex + nx * 0.35)} ${f(ey + ny * 0.5)}Q${f(ex * 1.09)} ${f(ey - ny * 0.35)} ${f(ex - nx * 0.6)} ${f(ey - ny * 0.75)}Q${f(ex * 0.5 - nx)} ${f((y + ey) / 2 - ny)} 0 ${f(y - W * 0.9)}Z`;
  };
  const F = [[0.1, 0.5, -34, 0.15], [0.26, 0.62, -9, 0.13], [0.45, 0.61, 12, 0.12], [0.63, 0.52, 30, 0.11], [0.79, 0.38, 47, 0.1]];
  const half = (side) => F.map((a) => finger(side, ...a)).join("");
  const core = (side) => `M0 ${f(s * 0.02)}Q${f(side * s * 0.34)} ${f(s * 0.02)} ${f(side * s * 0.27)} ${f(-s * 0.36)}Q${f(side * s * 0.2)} ${f(-s * 0.84)} 0 ${f(-s * 1.1)}Z`;
  const ribs = F.map(([t, l, ang]) => {
    const a = (ang * Math.PI) / 180, x = Math.cos(a) * l * s * 0.82, y = -Math.sin(a) * l * s * 0.82;
    return `M0 ${f(-s * t)}q${f(x * 0.5)} ${f(y * 0.3)} ${f(x)} ${f(y)}M0 ${f(-s * t)}q${f(-x * 0.5)} ${f(y * 0.3)} ${f(-x)} ${f(y)}`;
  }).join("");
  return `<path d="M0 ${f(s * 0.5)}Q${f(s * 0.03)} ${f(s * 0.2)} 0 0" stroke="${c[2]}" stroke-width="${f(s * 0.045)}" fill="none" stroke-linecap="round"/>
  <path d="${half(-1)}${core(-1)}" fill="${c[0]}"/><path d="${half(1)}${core(1)}" fill="${c[1]}"/>
  <path d="${ribs}M0 0V${f(-s * 0.98)}" stroke="${c[2]}" stroke-width="${f(s * 0.02)}" fill="none" stroke-linecap="round" opacity=".75"/>`;
}

/** a palm frond: leaflets along a bending rib */
export function palm(len, c, { bend = 0.35, n = 15, wide = 0.42, thick = 0.052 } = {}) {
  const P = (t) => [bend * len * t * t, -len * (t - 0.18 * t * t * Math.abs(bend))];
  let a = "", b = "";
  for (let i = 1; i <= n; i++) {
    const t = 0.12 + (0.86 * i) / n, [x, y] = P(t), [x2, y2] = P(t - 0.03);
    const dir = Math.atan2(y - y2, x - x2), l = len * wide * Math.sin(Math.PI * (0.16 + t * 0.72)) + len * 0.05;
    for (const s of [-1, 1]) {
      const g = dir + s * (1.05 - t * 0.5), ex = x + Math.cos(g) * l, ey = y + Math.sin(g) * l + l * 0.13, w = len * thick;
      const nx = -Math.sin(g) * w, ny = Math.cos(g) * w;
      const d = `M${f(x)} ${f(y)}Q${f((x + ex) / 2 + nx)} ${f((y + ey) / 2 + ny)} ${f(ex)} ${f(ey)}Q${f((x + ex) / 2 - nx)} ${f((y + ey) / 2 - ny)} ${f(x)} ${f(y)}Z`;
      if (s < 0) a += d;
      else b += d;
    }
  }
  const [ex, ey] = P(1);
  return `<path d="${a}" fill="${c[0]}"/><path d="${b}" fill="${c[1]}"/><path d="M0 0Q${f(bend * len * 0.12)} ${f(-len * 0.52)} ${f(ex)} ${f(ey)}" stroke="${c[2]}" stroke-width="${f(len * 0.017)}" fill="none" stroke-linecap="round"/>`;
}

/** a tuft of grass */
export function tuft(h, c, { n = 9, spread = 0.75, seed = 3 } = {}) {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const k = (i / (n - 1)) * 2 - 1, x = k * h * 0.16, H = h * (1 - Math.abs(k) * 0.42) * (0.82 + r() * 0.3), ex = x + k * h * spread, w = h * 0.055;
    return `<path d="M${f(x - w)} 4Q${f(x + k * h * 0.1 - w)} ${f(-H * 0.6)} ${f(ex)} ${f(-H)}Q${f(x + k * h * 0.16 + w)} ${f(-H * 0.5)} ${f(x + w)} 4Z" fill="${c[i % c.length]}"/>`;
  }).join("");
}

/** a sprig: small leaves up a stem */
export function sprig(len, c, { n = 6, bend = 0.12 } = {}) {
  let out = `<path d="M0 0Q0 ${f(-len / 2)} ${f(bend * len)} ${f(-len)}" stroke="${c[1]}" stroke-width="${f(len * 0.025)}" fill="none" stroke-linecap="round"/>`;
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 0.4), x = bend * len * t * t, y = -len * t, l = len * (0.3 - t * 0.12);
    for (const s of [-1, 1]) out += at(x, y + (s > 0 ? 8 : 0), s * 52, 1, `<path d="M0 0Q${f(-l * 0.36)} ${f(-l * 0.5)} 0 ${f(-l)}Q${f(l * 0.36)} ${f(-l * 0.5)} 0 0Z" fill="${s > 0 ? c[0] : c[1]}"/>`);
  }
  return out + at(bend * len, -len, 6, 1, `<path d="M0 6Q${f(-len * 0.07)} ${f(-len * 0.1)} 0 ${f(-len * 0.2)}Q${f(len * 0.07)} ${f(-len * 0.1)} 0 6Z" fill="${c[0]}"/>`);
}

// ------------------------------------------------------------------ trees and ground

/** a tree's crown: clumps of pointed leaves, the lower ones tucked under the upper, light from the upper left: [shade, body, light, bright] */
export function crown(rx, ry, c, seed, n = 26) {
  const r = rng(seed), small = Math.min(rx, ry), L = Math.max(9, Math.min(36, small * 0.23));
  const clumps = Array.from({ length: Math.round(n * 0.8) }, () => {
    const a = r() * Math.PI * 2, k = Math.sqrt(r());
    return [Math.cos(a) * k * rx * 0.72, Math.sin(a) * k * ry * 0.66, (0.3 + r() * 0.14) * small];
  });
  // all the way round the edge too
  clumps.push(...Array.from({ length: 15 }, (_, i) => { const a = ((i + r() * 0.5) / 15) * Math.PI * 2; return [Math.cos(a) * rx * 0.8, Math.sin(a) * ry * 0.74, small * (0.24 + r() * 0.1)]; }));
  clumps.sort((p, q) => q[1] - p[1]);
  // one leaf from x, y, pointing along a (0: up), in whole numbers of a tenth
  const leaf = (x, y, a, l) => {
    const s = Math.sin(a), k = -Math.cos(a), p = (u, v) => `${f(x + s * u * l - k * v * l)} ${f(y + k * u * l + s * v * l)}`;
    return `M${p(0, 0)}C${p(0.22, 0.34)} ${p(0.68, 0.32)} ${p(1, 0)}C${p(0.68, -0.32)} ${p(0.22, -0.34)} ${p(0, 0)}Z`;
  };
  // leaves fanned round a middle, drooping a little; from, to: which way round
  const fan = (x, y, q, l, from, to, gap) => {
    const m = Math.max(3, Math.round(((to - from) * q) / (l * gap)));
    return Array.from({ length: m }, (_, i) => { const a = from + ((to - from) * (i + r() * 0.7)) / m; return leaf(x + Math.sin(a) * (q - l * 0.55), y - Math.cos(a) * (q - l * 0.55), a + Math.sin(a) * 0.45 + (r() - 0.5) * 0.4, l * (0.85 + r() * 0.35)); }).join("");
  };
  const PI = Math.PI, disc = (x, y, q) => `M${f(x - q)} ${f(y)}a${f(q)} ${f(q)} 0 1 0 ${f(q * 2)} 0a${f(q)} ${f(q)} 0 1 0 ${f(-q * 2)} 0Z`;
  const one = ([x, y, q]) => {
    const lit = (x < rx * 0.62) + (y < ry * 0.3), X = x - q * 0.1, Y = y - q * 0.16;
    return `<path d="${disc(x, y, q * 0.86)}${fan(x, y, q * 1.1, L, PI * 0.36, PI * 1.64, 0.5)}" fill="${c[0]}"/><path d="${disc(X, Y, q * 0.72)}${fan(X, Y, q * 1.0, L, 0, PI * 2, 0.55)}" fill="${c[1]}"/>${lit ? `<path d="${fan(X, Y, q * 0.84, L * 0.92, -PI * 0.75, PI * 0.45, 0.62)}${fan(X, Y, q * 0.5, L * 0.86, -PI * 0.8, PI * 0.4, 0.7)}" fill="${c[2]}"/>` : ""}${lit > 1 ? `<path d="${fan(X - q * 0.12, Y - q * 0.14, q * 0.6, L * 0.7, -PI * 0.6, PI * 0.2, 1)}" fill="${c[3]}"/>` : ""}`;
  };
  return `<g><ellipse rx="${f(rx * 0.82)}" ry="${f(ry * 0.76)}" fill="${c[0]}"/>${clumps.map(one).join("")}</g>`;
}

/** a trunk standing at 0,0, w wide at its waist, with roots and planes of bark: [shade, body, light] */
export function trunk(w, h, c, seed = 1) {
  const r = rng(seed), k = w / 2;
  const d = `M${f(-k * 2.3)} 10Q${f(-k * 1.15)} ${f(-h * 0.06)} ${f(-k)} ${f(-h * 0.3)}Q${f(-k * 0.8)} ${f(-h * 0.7)} ${f(-k * 1.5)} ${f(-h)}H${f(k * 1.5)}Q${f(k * 0.78)} ${f(-h * 0.7)} ${f(k * 0.98)} ${f(-h * 0.3)}Q${f(k * 1.2)} ${f(-h * 0.06)} ${f(k * 2.5)} 12Q${f(k * 1.2)} ${f(-h * 0.01)} ${f(k * 0.7)} 16Q0 ${f(-h * 0.015)} ${f(-k * 0.8)} 18Q${f(-k * 1.3)} 0 ${f(-k * 2.3)} 10Z`;
  const planes = Array.from({ length: 11 }, () => {
    const x = (r() * 1.5 - 0.95) * k, y = -h * (0.06 + r() * 0.86), a = k * (0.2 + r() * 0.26), b = h * (0.04 + r() * 0.06);
    return `<path d="M${f(x)} ${f(y - b)}L${f(x + a)} ${f(y - b * 0.4)}L${f(x + a * 0.8)} ${f(y + b)}L${f(x - a * 0.3)} ${f(y + b * 0.7)}Z" fill="${r() > 0.45 ? c[2] : c[0]}" opacity="${f(0.35 + r() * 0.3)}"/>`;
  }).join("");
  return within(d, c[1], `<path d="M${f(k * 0.25)} ${f(-h)}Q${f(k * 0.05)} ${f(-h * 0.5)} ${f(k * 0.5)} 30H${f(k * 4)}V${f(-h)}Z" fill="${c[0]}" opacity=".75"/><path d="M${f(-k * 2)} ${f(-h)}H${f(-k * 0.75)}Q${f(-k * 0.35)} ${f(-h * 0.5)} ${f(-k * 0.8)} 20H${f(-k * 3)}Z" fill="${c[2]}" opacity=".6"/>${planes}`);
}

/** a tapering, bending limb or root along a curve: P = four points, a and b its half widths at either end */
export function limb([p0, p1, p2, p3], a, b, c, { light = 0.32, N = 30, swell = false } = {}) {
  const pt = (t, i) => (1 - t) ** 3 * p0[i] + 3 * (1 - t) ** 2 * t * p1[i] + 3 * (1 - t) * t * t * p2[i] + t ** 3 * p3[i];
  const edge = (k) => Array.from({ length: N + 1 }, (_, n) => {
    const t = n / N, x = pt(t, 0), y = pt(t, 1), dx = pt(Math.min(1, t + 0.02), 0) - pt(Math.max(0, t - 0.02), 0), dy = pt(Math.min(1, t + 0.02), 1) - pt(Math.max(0, t - 0.02), 1), l = Math.hypot(dx, dy) || 1;
    const q = (a + (b - a) * Math.pow(t, 0.8)) * (swell ? Math.min(1, Math.sin(Math.min(1, t / 0.4) * Math.PI * 0.5)) : 1) * k * (1 + 0.07 * Math.sin(n * 1.3));
    return `${f(x + (dy / l) * q)} ${f(y - (dx / l) * q)}`;
  });
  const band = (from, to) => `M${[...edge(from), ...edge(to).reverse()].join("L")}Z`;
  return `<path d="${band(1, -1)}" fill="${c[1]}"/><path d="${band(-0.25, -1)}" fill="${c[0]}"/><path d="${band(0.92, light)}" fill="${c[2]}"/>`;
}

/** a great old tree's trunk standing at 0,0, h tall, its roots running out over the grass to the right */
export function greatTrunk(k, h, c, seed = 1, hollow = true) {
  const r = rng(seed), deep = "#4d3322";
  const d = `M${-k * 2.4} 20Q${-k * 1.2} ${-h * 0.07} ${-k} ${-h * 0.3}Q${-k * 0.86} ${-h * 0.7} ${-k * 1.4} ${-h}H${k * 1.4}Q${k * 0.8} ${-h * 0.72} ${k * 0.94} ${-h * 0.36}Q${k * 1.02} ${-h * 0.13} ${k * 2.1} 6Q${k} 40 0 34Z`;
  // the bark: grooves that run down the trunk and turn out into the roots
  const groove = Array.from({ length: 9 }, (_, i) => {
    const q = -0.75 + i * 0.2, x = q * k, y0 = -h * (0.5 + r() * 0.45), y1 = -h * (0.02 + r() * 0.12), o = q * k * 1.5, m = (r() - 0.5) * k * 0.2, t = k * (0.045 + r() * 0.04);
    const line = (s) => `${f(x + m + s)} ${f(y0 * 0.7)} ${f(x - m + s)} ${f(-h * 0.24)} ${f(o)} ${f(y1)}`;
    return `<path d="M${f(x)} ${f(y0)}C${line(-t)}C${f(x - m + t)} ${f(-h * 0.24)} ${f(x + m + t)} ${f(y0 * 0.7)} ${f(x)} ${f(y0)}Z" fill="${i % 3 === 1 ? c[2] : c[0]}" opacity="${i % 3 === 1 ? 0.85 : 0.8}"/>`;
  }).join("");
  const root = (P, a, b) => limb(P, a, b, c, { swell: true });
  const hole = at(k * 0.52, -h * 0.4, -5, 1, `<ellipse rx="${k * 0.36}" ry="${k * 0.52}" fill="${c[2]}"/><ellipse rx="${k * 0.28}" ry="${k * 0.43}" fill="${c[0]}"/><ellipse cx="${k * 0.03}" cy="${k * 0.04}" rx="${k * 0.2}" ry="${k * 0.33}" fill="${deep}"/>`);
  return `${root([[k * 0.7, -h * 0.07], [k * 1.6, -h * 0.02], [k * 2.2, -22], [k * 3.1, -14]], k * 0.3, 4)}
  ${within(d, c[1], `<path d="M${k * 0.1} ${-h}Q${k * 0.3} ${-h * 0.4} ${k * 0.7} 40H${k * 4}V${-h}Z" fill="${c[0]}" opacity=".42"/>${groove}`)}
  ${root([[-k * 0.25, -h * 0.16], [k * 0.1, 10], [k * 0.5, 40], [k * 1.3, 66]], k * 0.32, 5)}
  ${root([[k * 0.5, -h * 0.24], [k * 0.95, -h * 0.01], [k * 1.7, 8], [k * 2.6, 34]], k * 0.36, 5)}
  ${hollow ? hole : ""}`;
}

/** a boulder in planes: [shade, body, light, top] */
export function rock(w, h, c) {
  return within(`M${-w * 0.5} 0Q${-w * 0.55} ${-h * 0.45} ${-w * 0.3} ${-h * 0.82}Q${-w * 0.08} ${-h * 1.06} ${w * 0.16} ${-h * 0.92}Q${w * 0.47} ${-h * 0.62} ${w * 0.52} 0Q0 ${h * 0.12} ${-w * 0.5} 0Z`, c[1],
    `<path d="M${w * 0.04} ${-h}L${w * 0.16} ${-h * 0.52}L${w * 0.06} ${h}H${w}V${-h}Z" fill="${c[0]}"/><path d="M${-w} ${-h * 1.2}H${w * 0.3}L${w * 0.16} ${-h * 0.52}L${-w * 0.2} ${-h * 0.62}L${-w * 0.42} ${-h * 0.34}L${-w} ${-h * 0.3}Z" fill="${c[2]}"/><path d="M${-w * 0.3} ${-h * 0.86}Q${-w * 0.08} ${-h * 1.1} ${w * 0.14} ${-h * 0.93}L${w * 0.02} ${-h * 0.72}L${-w * 0.2} ${-h * 0.74}Z" fill="${c[3]}"/>`);
}

/** a flat-topped tree of the plains */
export function acacia(s, c, bark, seed = 5) {
  const pad = (x, y, w, h, sd) => at(x, y, 0, 1, crown(w, h, c, sd, 18));
  return `<g stroke="${bark[0]}" fill="none" stroke-linecap="round"><path d="M0 6Q${s * 0.06} ${-s * 0.4} ${-s * 0.02} ${-s * 0.62}" stroke-width="${s * 0.1}"/><path d="M${s * 0.02} ${-s * 0.42}Q${-s * 0.16} ${-s * 0.66} ${-s * 0.38} ${-s * 0.84}M${s * 0.01} ${-s * 0.5}Q${s * 0.16} ${-s * 0.7} ${s * 0.4} ${-s * 0.8}M0 ${-s * 0.6}Q${s * 0.03} ${-s * 0.76} ${s * 0.08} ${-s * 0.9}" stroke-width="${s * 0.045}"/></g><path d="M${-s * 0.02} 4Q${s * 0.03} ${-s * 0.4} ${-s * 0.045} ${-s * 0.6}" stroke="${bark[1]}" stroke-width="${s * 0.03}" fill="none"/>
  ${pad(-s * 0.36, -s * 0.88, s * 0.34, s * 0.1, seed)}${pad(s * 0.4, -s * 0.85, s * 0.32, s * 0.095, seed + 1)}${pad(s * 0.03, -s * 0.99, s * 0.5, s * 0.13, seed + 2)}`;
}


/** one heart-shaped creeper leaf, hanging by its stalk: lit on one side, with a rib and two pairs of veins. c: [shade, body, rib] */
const heart = (l, c) => `<path d="M0 0V${f(l * 0.26)}" stroke="${c[0]}" stroke-width="${f(l * 0.09)}"/><path d="M0 ${f(l * 0.24)}C${f(l * 0.2)} ${f(l * 0.02)} ${f(l * 0.56)} ${f(l * 0.16)} ${f(l * 0.5)} ${f(l * 0.52)}C${f(l * 0.44)} ${f(l * 0.84)} ${f(l * 0.14)} ${f(l * 0.98)} 0 ${f(l * 1.22)}C${f(-l * 0.14)} ${f(l * 0.98)} ${f(-l * 0.44)} ${f(l * 0.84)} ${f(-l * 0.5)} ${f(l * 0.52)}C${f(-l * 0.56)} ${f(l * 0.16)} ${f(-l * 0.2)} ${f(l * 0.02)} 0 ${f(l * 0.24)}Z" fill="${c[1]}"/><path d="M0 ${f(l * 0.24)}C${f(l * 0.2)} ${f(l * 0.02)} ${f(l * 0.56)} ${f(l * 0.16)} ${f(l * 0.5)} ${f(l * 0.52)}C${f(l * 0.44)} ${f(l * 0.84)} ${f(l * 0.14)} ${f(l * 0.98)} 0 ${f(l * 1.22)}Z" fill="${c[0]}" opacity=".5"/><path d="M0 ${f(l * 0.26)}V${f(l * 1.02)}M0 ${f(l * 0.46)}L${f(l * 0.28)} ${f(l * 0.38)}M0 ${f(l * 0.46)}L${f(-l * 0.28)} ${f(l * 0.38)}M0 ${f(l * 0.7)}L${f(l * 0.24)} ${f(l * 0.62)}M0 ${f(l * 0.7)}L${f(-l * 0.24)} ${f(l * 0.62)}" stroke="${c[2]}" stroke-width="${f(Math.max(1.3, l * 0.055))}" fill="none" stroke-linecap="round"/>`;

/** a creeper along a line of points: a woody stem with a green one wound round it, and leaves in ones and twos, smaller
    towards a loose end. every: how far apart the leaves are */
export function creeper(P, tones, { w = 8, every = 36, size = 30, seed = 1, fade = false } = {}) {
  const r = rng(seed), line = [];
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
    for (let j = 0; j < n; j++) line.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  line.push(P[P.length - 1]);
  const d = (off) => `M${line.map(([x, y], i) => { const [q, z] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], a = Math.atan2(z[1] - q[1], z[0] - q[0]), o = off(i); return `${f(x - Math.sin(a) * o)} ${f(y + Math.cos(a) * o)}`; }).join("L")}`;
  const stroke = (path, c, width) => `<path d="${path}" stroke="${c}" stroke-width="${f(width)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  let out = stroke(d(() => 0), "#4b5a2a", w) + stroke(d(() => -w * 0.18), "#7f8f45", w * 0.42) + stroke(d((i) => Math.sin(i * 0.42) * w * 0.55), "#5f8f3c", w * 0.42);
  const step = every / 4, back = [], front = [];
  for (let i = step * 0.6, n = 0; i < line.length; i += step * (0.75 + r() * 0.5), n++) {
    const [x, y] = line[Math.floor(i)], l = size * (0.78 + r() * 0.4) * (fade ? 1 - 0.5 * (i / line.length) : 1), side = n % 2 ? 1 : -1;
    front.push(at(x, y, side * (22 + r() * 34), 1, heart(l, tones[n % tones.length])));
    if (r() < 0.6) back.push(at(x, y, -side * (48 + r() * 40), 1, heart(l * 0.78, tones[(n + 1) % tones.length])));
  }
  return back.join("") + out + front.join("");
}
