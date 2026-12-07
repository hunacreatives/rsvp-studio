// The room's shape. A room is a width × depth box with up to two rectangles cut out of it, each
// touching the box's edge: an L-shaped room has one corner cut away, a U-shaped room a notch in one
// side. Everything that needs the walls asks here (the plan, the checks, where tables go, the
// PDF, the 3D model, the guests' map), so a plain box and an L read the same way. Centimetres,
// y down, the box's top-left corner at 0,0.

export type RoomCut = { x: number; y: number; w: number; h: number };
export type Room = { w: number; h: number; cuts?: RoomCut[] };
export type Pt = [number, number];
/** One straight run of wall, a to b, with the way into the room. */
export type Wall = { a: Pt; b: Pt; n: Pt };
export type RoomShape = "rect" | "l" | "u";

const cutsOf = (r: Room) => (r.cuts ?? []).filter((c) => c.w > 0 && c.h > 0);

/** Is the point on the floor (inside the box, outside every cut)? */
export function inRoom(r: Room, x: number, y: number) {
  if (x < 0 || y < 0 || x > r.w || y > r.h) return false;
  return !cutsOf(r).some((c) => x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h);
}

/** Does this box stand wholly on the floor? */
export function boxInRoom(r: Room, b: { x0: number; y0: number; x1: number; y1: number }) {
  if (b.x0 < 0 || b.y0 < 0 || b.x1 > r.w || b.y1 > r.h) return false;
  return !cutsOf(r).some((c) => b.x0 < c.x + c.w && b.x1 > c.x && b.y0 < c.y + c.h && b.y1 > c.y);
}

/** The outline, clockwise on screen (y down), corners only. A plain box is its four corners. */
export function roomPoly(r: Room): Pt[] {
  const cuts = cutsOf(r);
  if (!cuts.length) return [[0, 0], [r.w, 0], [r.w, r.h], [0, r.h]];
  // A grid on every wall line; each cell is floor or not; the outline is where they meet.
  const xs = [...new Set([0, r.w, ...cuts.flatMap((c) => [c.x, c.x + c.w])])].filter((v) => v >= 0 && v <= r.w).sort((a, b) => a - b);
  const ys = [...new Set([0, r.h, ...cuts.flatMap((c) => [c.y, c.y + c.h])])].filter((v) => v >= 0 && v <= r.h).sort((a, b) => a - b);
  const on = (i: number, j: number) => i >= 0 && j >= 0 && i < xs.length - 1 && j < ys.length - 1 && inRoom(r, (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2);
  // clockwise edges around each floor cell where the neighbour isn't floor, keyed by start point
  const next = new Map<string, Pt>();
  const key = (p: Pt) => `${p[0]},${p[1]}`;
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < ys.length - 1; j++) {
      if (!on(i, j)) continue;
      const [x0, x1, y0, y1] = [xs[i], xs[i + 1], ys[j], ys[j + 1]];
      if (!on(i, j - 1)) next.set(key([x0, y0]), [x1, y0]);
      if (!on(i + 1, j)) next.set(key([x1, y0]), [x1, y1]);
      if (!on(i, j + 1)) next.set(key([x1, y1]), [x0, y1]);
      if (!on(i - 1, j)) next.set(key([x0, y1]), [x0, y0]);
    }
  if (!next.size) return [[0, 0], [r.w, 0], [r.w, r.h], [0, r.h]];
  // start at the top-most, left-most point and walk the loop
  const start = [...next.keys()].map((k) => k.split(",").map(Number) as Pt).sort((a, b) => a[1] - b[1] || a[0] - b[0])[0];
  const loop: Pt[] = [start];
  for (let p = next.get(key(start))!, guard = 0; key(p) !== key(start) && guard < 400; p = next.get(key(p))!, guard++) {
    loop.push(p);
    if (!next.has(key(p))) break;
  }
  // corners only: drop points in the middle of a straight run
  return loop.filter((p, i) => {
    const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length];
    return (a[0] - p[0]) * (b[1] - p[1]) - (a[1] - p[1]) * (b[0] - p[0]) !== 0;
  });
}

/** Every run of wall, with the way into the room (a unit normal). */
export function roomWalls(r: Room): Wall[] {
  const p = roomPoly(r);
  // clockwise on screen (y down): the room is on the right of each run
  return p.map((a, i) => {
    const b = p[(i + 1) % p.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { a, b, n: [-(b[1] - a[1]) / len, (b[0] - a[0]) / len] as Pt };
  });
}

/** The outline as an SVG path, pulled in by `inset` (the inner wall line) or pushed out. */
export function roomPath(r: Room, inset = 0, dx = 0, dy = 0) {
  const p = roomPoly(r);
  const w = roomWalls(r);
  const pts = p.map((q, i) => {
    const n1 = w[(i + w.length - 1) % w.length].n, n2 = w[i].n;
    return [q[0] + (n1[0] + n2[0]) * inset + dx, q[1] + (n1[1] + n2[1]) * inset + dy] as Pt;
  });
  return `M${pts.map((q) => `${q[0]} ${q[1]}`).join("L")}Z`;
}

/** The nearest point of any wall, and how far it is. */
export function nearestWall(r: Room, x: number, y: number) {
  let best = { d: Infinity, p: [0, 0] as Pt, wall: null as Wall | null };
  for (const wl of roomWalls(r)) {
    const [ax, ay] = wl.a, [bx, by] = wl.b;
    const L = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L));
    const p: Pt = [ax + t * (bx - ax), ay + t * (by - ay)];
    const d = Math.hypot(x - p[0], y - p[1]);
    if (d < best.d) best = { d, p, wall: wl };
  }
  return best;
}

/** What the shape buttons show: a box, an L (one corner cut), or a U (a notch in one side). */
export function roomShape(r: Room): RoomShape {
  const cuts = cutsOf(r);
  if (!cuts.length) return "rect";
  if (cuts.length === 1) {
    const c = cuts[0];
    const ex = (c.x <= 0 ? 1 : 0) + (c.x + c.w >= r.w ? 1 : 0), ey = (c.y <= 0 ? 1 : 0) + (c.y + c.h >= r.h ? 1 : 0);
    if (ex === 1 && ey === 1) return "l";
    if (ex + ey === 1) return "u";
  }
  return "l";
}

/** Where the cut sits, for the turn button: a corner (L) or a side (U). */
const CORNERS = ["tr", "br", "bl", "tl"] as const;
const SIDES = ["top", "right", "bottom", "left"] as const;

/** A fresh L or U (or back to a box), sized from the room: the L takes about 40% off a corner,
 *  the U a notch a third of the side wide and 40% deep. `turn` steps it round the room. */
export function shapeRoom(r: Room, shape: RoomShape, turn = 0): Room {
  if (shape === "rect") return { w: r.w, h: r.h };
  const sn = (v: number) => Math.round(v / 10) * 10;
  if (shape === "l") {
    const w = sn(r.w * 0.4), h = sn(r.h * 0.4);
    const at = CORNERS[((turn % 4) + 4) % 4];
    return { w: r.w, h: r.h, cuts: [{ x: at === "tr" || at === "br" ? r.w - w : 0, y: at === "br" || at === "bl" ? r.h - h : 0, w, h }] };
  }
  const at = SIDES[((turn % 4) + 4) % 4];
  const across = at === "top" || at === "bottom";
  const w = sn((across ? r.w : r.h) / 3), d = sn((across ? r.h : r.w) * 0.4);
  const mid = sn(((across ? r.w : r.h) - w) / 2);
  const cut = at === "top" ? { x: mid, y: 0, w, h: d } : at === "bottom" ? { x: mid, y: r.h - d, w, h: d } : at === "left" ? { x: 0, y: mid, w: d, h: w } : { x: r.w - d, y: mid, w: d, h: w };
  return { w: r.w, h: r.h, cuts: [cut] };
}

/** Which way the current L or U faces (so "Turn" steps on from it). */
export function shapeTurn(r: Room) {
  const c = cutsOf(r)[0];
  if (!c) return 0;
  const right = c.x + c.w >= r.w, bottom = c.y + c.h >= r.h, left = c.x <= 0, top = c.y <= 0;
  if (roomShape(r) === "l") return CORNERS.indexOf(top && right ? "tr" : bottom && right ? "br" : bottom && left ? "bl" : "tl");
  return SIDES.indexOf(top ? "top" : right ? "right" : bottom ? "bottom" : "left");
}

/** The walls moved (resizeRoom): cuts keep to the walls they touch, and stay a sensible size. */
export function refitCuts(cuts: RoomCut[] | undefined, was: { w: number; h: number }, now: { w: number; h: number }, dx: number, dy: number) {
  if (!cuts?.length) return undefined;
  const out = cuts.map((c0) => {
    const c = { ...c0, x: c0.x + dx, y: c0.y + dy };
    const L = c0.x <= 0, R = c0.x + c0.w >= was.w, T = c0.y <= 0, B = c0.y + c0.h >= was.h;
    if (L) c.x = 0;
    if (R && L) c.w = now.w;
    else if (R) c.x = now.w - c.w;
    if (T) c.y = 0;
    if (B && T) c.h = now.h;
    else if (B) c.y = now.h - c.h;
    // never more than the room less 2 m, never past it
    c.w = Math.min(c.w, now.w - 200);
    c.h = Math.min(c.h, now.h - 200);
    c.x = Math.max(0, Math.min(now.w - c.w, c.x));
    c.y = Math.max(0, Math.min(now.h - c.h, c.y));
    if (R && !L) c.x = now.w - c.w;
    if (B && !T) c.y = now.h - c.h;
    return c;
  });
  return out.filter((c) => c.w >= 50 && c.h >= 50);
}

/** One cut's edge dragged on the plan: which edges are inside the room (those have handles). */
export function cutEdges(r: Room, c: RoomCut) {
  return { l: c.x > 0, r: c.x + c.w < r.w, t: c.y > 0, b: c.y + c.h < r.h };
}

/** Floor area in square metres. */
export function roomArea(r: Room) {
  return (r.w * r.h - cutsOf(r).reduce((s, c) => s + c.w * c.h, 0)) / 10000;
}
