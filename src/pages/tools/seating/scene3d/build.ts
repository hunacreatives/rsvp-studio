// A Mesa chart as a 1:50 architect's model ("The Model", Dec 2026). Chart units are centimetres
// (x right, y down from the room's top-left). The model is built in millimetres of the physical
// model: 1 cm of room = 0.2 mm, x east, y north (= up the plan), z up.
import * as THREE from "three";
import { Bucket, R as RNG, rad, rbox, cyl, ball, quad, xf, splitFaces, type G } from "./geo";
import { cellUV, type Atlas } from "./atlas";
import { dims, isRound, nearestEdge, rotate, seatOffsets, tableOutline, topRadius, type Chart, type Table, type VenueObject } from "../model";
import { nearestWall, roomPoly, roomWalls } from "../room";

export const MM_PER_CM = 0.2;
export const FLOOR_Z = 14.0; // 12 mm ply + 2 mm mountboard
export const TABLE_H = 15.2; // 76 cm
const COCKTAIL_H = 21.4; // 107 cm
const SEAT_H = 9.2;
const WALL_H = 60.0; // 3 m
const LOW_WALL = 12.0; // the near wall, cut low so the room reads like a section
const WALL_T = 5.0; // foamboard
const MARGIN = { side: 30, north: 30, south: 54 }; // board around the room (mm); the plate sits south

export type Built = {
  B: Record<string, Bucket>;
  board: { w: number; h: number };
  /** where the model's hero things are, for cameras (model mm) */
  tables: { id: string; x: number; y: number; r: number; couple: boolean; z: number; foot: [number, number][]; chairs: boolean }[];
  room: { x0: number; y0: number; x1: number; y1: number };
  pigs: { x: number; y: number; z: number; len: number; yaw: number }[];
  plate: { x0: number; y0: number; w: number; h: number; z: number; lines: [string, string] };
  /** pickable footprints per table (model mm) */
  picks: { id: string; geo: G }[];
  /** each table's own pieces (cloth, chairs, cards, centrepiece, flag), so it can be moved alone */
  tableParts: { id: string; B: Record<string, Bucket>; fixed: boolean }[];
  /** where a guest walks in (main door, else the middle of the near wall) and the stage (model mm) */
  entry: { x: number; y: number };
  stage: { x: number; y: number } | null;
};

const card = () => new Bucket(250);

/** Which table carries the couple's yellow flag: the presidential / sweetheart / head table. */
export function coupleTable(chart: Chart): Table | undefined {
  const named = chart.tables.find((t) => /presidential|couple|sweetheart|bride|debutante|celebrant/i.test(t.label + " " + (t.note ?? "")));
  return named ?? chart.tables.find((t) => t.shape === "sweetheart") ?? chart.tables.find((t) => t.shape === "head");
}

export function buildChart(chart: Chart, atlas: Atlas): Built {
  const rng = RNG;
  const RW = chart.room.w * MM_PER_CM, RH = chart.room.h * MM_PER_CM;
  const bw = RW + 2 * WALL_T + 2 * MARGIN.side;
  const bh = RH + 2 * WALL_T + MARGIN.north + MARGIN.south;
  const OY = (MARGIN.south - MARGIN.north) / 2; // room sits a little north of the board's centre
  /** chart cm -> model mm */
  const P = (x: number, y: number): [number, number] => [x * MM_PER_CM - RW / 2, RH / 2 - y * MM_PER_CM + OY];
  const x0 = -RW / 2, x1 = RW / 2, y1 = RH / 2 + OY, y0 = -RH / 2 + OY;

  const B: Record<string, Bucket> = {
    card: card(), board: card(), cloth: card(), plate: card(), foam: card(), ply: new Bucket(80),
    foamBall: new Bucket(0), tent: new Bucket(0), wood: new Bucket(120), chair: new Bucket(120), score: new Bucket(0),
    brass: new Bucket(0), steel: new Bucket(0), acrylic: new Bucket(0),
  };

  // ---- board
  B.ply.add(rbox(-bw / 2, -bh / 2, 0, bw / 2, bh / 2, 12.0, 0.3));
  B.board.add(rbox(-bw / 2 + 0.2, -bh / 2 + 0.2, 12.0, bw / 2 - 0.2, bh / 2 - 0.2, FLOOR_Z, 0.15));
  const shaped = !!chart.room.cuts?.length; // an L or U room (room.ts)
  if (!shaped) B.card.add(rbox(x0, y0, FLOOR_Z, x1, y1, FLOOR_Z + 0.4, 0.08));
  else {
    const floor = new THREE.Shape(roomPoly(chart.room).map(([x, y]) => new THREE.Vector2(...P(x, y))));
    B.card.add(new THREE.ExtrudeGeometry(floor, { depth: 0.4, bevelEnabled: false }).translate(0, 0, FLOOR_Z));
  }

  // ---- walls: doors cut openings in their wall; the far (north) wall gets tall windows
  type Wall = "top" | "bottom" | "left" | "right";
  // a/b: along the wall, mm from the room's left (or top) end; wy: where a south-facing wall stands
  const doors: { wall: Wall; a: number; b: number; wy?: number }[] = [];
  for (const o of shaped ? [] : chart.objects) {
    if (o.type !== "entrance" && o.type !== "exit") continue;
    const d = { bottom: chart.room.h - o.y, top: o.y, left: o.x, right: chart.room.w - o.x };
    const wall = (Object.keys(d) as Wall[]).sort((p, q) => d[p] - d[q])[0];
    if (d[wall] > 150) continue; // a door object in the middle of the room: no opening
    const along = Math.abs(Math.sin(rad(o.rot))) > 0.5 ? o.h : o.w;
    const len = Math.max(90, along) * MM_PER_CM;
    const c = (wall === "top" || wall === "bottom" ? o.x : o.y) * MM_PER_CM;
    doors.push({ wall, a: c - len / 2, b: c + len / 2 });
  }
  const isCut = (n: THREE.Vector3) => Math.abs(n.y) < 0.9;
  const isCutX = (n: THREE.Vector3) => Math.abs(n.x) < 0.9;
  const pz0 = FLOOR_Z + 0.4, pz1 = FLOOR_Z + WALL_H;
  if (!shaped) {
    // a wall as pieces along its length `s` (mm from the room's left/top end), with openings
    const wallRun = (wall: Wall, H: number, openings: { a: number; b: number; sill: number; head: number }[]) => {
      const horiz = wall === "top" || wall === "bottom";
      const L = horiz ? RW : RH;
      const piece = (sa: number, sb: number, za: number, zb: number) => {
        if (sb - sa < 0.05 || zb - za < 0.05) return;
        let g: G;
        if (wall === "top") g = rbox(x0 + sa - (sa <= 0 ? WALL_T : 0), y1, FLOOR_Z + za, x0 + sb + (sb >= L ? WALL_T : 0), y1 + WALL_T, FLOOR_Z + zb, 0.1);
        else if (wall === "bottom") g = rbox(x0 + sa - (sa <= 0 ? WALL_T : 0), y0 - WALL_T, FLOOR_Z + za, x0 + sb + (sb >= L ? WALL_T : 0), y0, FLOOR_Z + zb, 0.1);
        else if (wall === "left") g = rbox(x0 - WALL_T, y1 - sb, FLOOR_Z + za, x0, y1 - sa, FLOOR_Z + zb, 0.1);
        else g = rbox(x1, y1 - sb, FLOOR_Z + za, x1 + WALL_T, y1 - sa, FLOOR_Z + zb, 0.1);
        // card faces inside and out; the cut foam core shows on every other face
        splitFaces(g, horiz ? isCut : isCutX, B.card, B.foam);
      };
      const ops = openings.filter((o) => o.b > 0 && o.a < L).map((o) => ({ ...o, a: Math.max(0, o.a), b: Math.min(L, o.b) })).sort((p, q) => p.a - q.a);
      let s = 0;
      for (const o of ops) {
        piece(s, o.a, 0, H);
        piece(o.a, o.b, 0, Math.min(o.sill, H));
        if (o.head < H) piece(o.a, o.b, o.head, H);
        s = Math.max(s, o.b);
      }
      piece(s, L, 0, H);
    };
    const doorOps = (w: Wall) => doors.filter((d) => d.wall === w).map((d) => ({ a: d.a, b: d.b, sill: 0, head: 46 }));
    // windows: one per ~2.9 m bay on the far wall, skipping bays with a door
    const bays = Math.max(3, Math.round(RW / 58));
    const bayW = RW / bays, ow = Math.min(26, bayW * 0.48), sill = 7, head = 48;
    const windows: { a: number; b: number; sill: number; head: number }[] = [];
    for (let i = 0; i < bays; i++) {
      const c = bayW * (i + 0.5);
      const a = c - ow / 2, b = c + ow / 2;
      if (doors.some((d) => d.wall === "top" && d.b > a - 4 && d.a < b + 4)) continue;
      windows.push({ a, b, sill, head });
      const cx = x0 + c, gy = y1 + WALL_T / 2;
      B.acrylic.add(rbox(a + x0, gy - 0.1, FLOOR_Z + sill, b + x0, gy + 0.1, FLOOR_Z + head, 0));
      const by0 = gy - 0.45, by1 = gy + 0.05;
      B.card.add(rbox(cx - 0.3, by0, FLOOR_Z + sill, cx + 0.3, by1, FLOOR_Z + head, 0.05));
      for (const zz of [head - 11, sill + (head - 11 - sill) / 2]) B.card.add(rbox(x0 + a, by0, FLOOR_Z + zz - 0.3, x0 + b, by1, FLOOR_Z + zz + 0.3, 0.05));
    }
    wallRun("top", WALL_H, [...windows, ...doorOps("top")]);
    wallRun("left", WALL_H, doorOps("left"));
    wallRun("right", WALL_H, doorOps("right"));
    wallRun("bottom", LOW_WALL, doorOps("bottom").map((d) => ({ ...d, head: LOW_WALL + 1 })));

    // pilasters between the window bays and along the side walls, clear of doors
    const clear = (w: Wall, s: number) => !doors.some((d) => d.wall === w && s > d.a - 6 && s < d.b + 6);
    for (let i = 1; i < bays; i++) { const s = bayW * i; if (clear("top", s)) B.card.add(rbox(x0 + s - 4, y1 - 1.2, pz0, x0 + s + 4, y1, pz1)); }
    const sideBays = Math.max(2, Math.round(RH / 64));
    for (let i = 1; i < sideBays; i++) {
      const s = (RH / sideBays) * i, yy = y1 - s;
      if (clear("left", s)) B.card.add(rbox(x0, yy - 4, pz0, x0 + 1.2, yy + 4, pz1));
      if (clear("right", s)) B.card.add(rbox(x1 - 1.2, yy - 4, pz0, x1, yy + 4, pz1));
    }
} else {
    // ---- an L or U room: a wall along every run of the outline. Runs facing north (the far
    // side) are tall with windows; runs facing south are cut low like the near wall; the rest
    // are tall with pilasters. Doors open whichever run they stand on.
    const runs = roomWalls(chart.room);
    const ops: { a: number; b: number; sill: number; head: number }[][] = runs.map(() => []);
    for (const o of chart.objects) {
      if (o.type !== "entrance" && o.type !== "exit") continue;
      const nw = nearestWall(chart.room, o.x, o.y);
      if (nw.d > 150 || !nw.wall) continue;
      const w0 = nw.wall;
      const i = runs.findIndex((r) => r.a[0] === w0.a[0] && r.a[1] === w0.a[1] && r.b[0] === w0.b[0] && r.b[1] === w0.b[1]);
      if (i < 0) continue;
      const along = Math.abs(Math.sin(rad(o.rot))) > 0.5 ? o.h : o.w;
      const len = Math.max(90, along) * MM_PER_CM;
      const [cx, cy] = P(nw.p[0], nw.p[1]);
      const horiz = Math.abs(nw.wall.n[1]) > 0.5;
      const c = horiz ? cx : cy;
      ops[i].push({ a: c - len / 2, b: c + len / 2, sill: 0, head: 46 });
      const kind: Wall = nw.wall.n[1] > 0.5 ? "top" : nw.wall.n[1] < -0.5 ? "bottom" : nw.wall.n[0] > 0.5 ? "left" : "right";
      doors.push({ wall: kind, a: cx - len / 2 - x0, b: cx + len / 2 - x0, wy: cy });
    }
    const turn = (i: number) => {
      // convex corner at the start of run i (the wall before it turns right, clockwise on screen)
      const p = runs[(i + runs.length - 1) % runs.length], q = runs[i];
      const d1 = [p.b[0] - p.a[0], p.b[1] - p.a[1]], d2 = [q.b[0] - q.a[0], q.b[1] - q.a[1]];
      return d1[0] * d2[1] - d1[1] * d2[0] > 0;
    };
    runs.forEach((run, i) => {
      const [ax, ay] = P(...run.a), [bx, by] = P(...run.b);
      const horiz = Math.abs(run.n[1]) > 0.5;
      const south = run.n[1] < -0.5; // the room is north of it: cut low
      const H = south ? LOW_WALL : WALL_H;
      const out = [-run.n[0], run.n[1]]; // outward, model frame (y up)
      const lo = horiz ? Math.min(ax, bx) : Math.min(ay, by), hi = horiz ? Math.max(ax, bx) : Math.max(ay, by);
      // horizontal runs cover the corner square at convex corners
      const startConvex = turn(i), endConvex = turn((i + 1) % runs.length);
      const fwd = horiz ? Math.sign(bx - ax) : Math.sign(by - ay);
      const extLo = horiz && ((fwd > 0 && startConvex) || (fwd < 0 && endConvex)) ? WALL_T : 0;
      const extHi = horiz && ((fwd > 0 && endConvex) || (fwd < 0 && startConvex)) ? WALL_T : 0;
      const line = horiz ? ay : ax;
      const t0 = Math.min(line, line + (horiz ? out[1] : out[0]) * WALL_T), t1 = Math.max(line, line + (horiz ? out[1] : out[0]) * WALL_T);
      const piece = (sa: number, sb: number, za: number, zb: number) => {
        if (sb - sa < 0.05 || zb - za < 0.05) return;
        const ea = sa <= lo ? extLo : 0, eb = sb >= hi ? extHi : 0;
        const g = horiz ? rbox(sa - ea, t0, FLOOR_Z + za, sb + eb, t1, FLOOR_Z + zb, 0.1) : rbox(t0, sa, FLOOR_Z + za, t1, sb, FLOOR_Z + zb, 0.1);
        splitFaces(g, horiz ? isCut : isCutX, B.card, B.foam);
      };
      const openings = [...ops[i]];
      // windows on the far runs: one per ~2.9 m bay
      const north = run.n[1] > 0.5;
      const L = hi - lo;
      const bays = north && L > 30 ? Math.max(1, Math.round(L / 58)) : 0;
      const bayW = bays ? L / bays : 0, ow = Math.min(26, bayW * 0.48), sill = 7, head = 48;
      for (let k = 0; k < bays; k++) {
        const c = lo + bayW * (k + 0.5), a = c - ow / 2, b = c + ow / 2;
        if (ops[i].some((d) => d.b > a - 4 && d.a < b + 4)) continue;
        openings.push({ a, b, sill, head });
        const gy = line + WALL_T / 2;
        B.acrylic.add(rbox(a, gy - 0.1, FLOOR_Z + sill, b, gy + 0.1, FLOOR_Z + head, 0));
        const by0 = gy - 0.45, by1 = gy + 0.05;
        B.card.add(rbox(c - 0.3, by0, FLOOR_Z + sill, c + 0.3, by1, FLOOR_Z + head, 0.05));
        for (const zz of [head - 11, sill + (head - 11 - sill) / 2]) B.card.add(rbox(a, by0, FLOOR_Z + zz - 0.3, b, by1, FLOOR_Z + zz + 0.3, 0.05));
      }
      const opsS = openings.filter((o) => o.b > lo && o.a < hi).map((o) => ({ ...o, a: Math.max(lo, o.a), b: Math.min(hi, o.b) })).sort((p, q) => p.a - q.a);
      let at = lo;
      for (const o of opsS) {
        piece(at, o.a, 0, H);
        piece(o.a, o.b, 0, Math.min(o.sill, H));
        if (o.head < H) piece(o.a, o.b, south ? H + 1 : o.head, H);
        at = Math.max(at, o.b);
      }
      piece(at, hi, 0, H);
      // pilasters on the tall runs, clear of doors and the corners
      if (south) return;
      const n = north ? bays : Math.max(1, Math.round(L / 64));
      const inX = -out[0], inY = -out[1];
      for (let k = 1; k < n; k++) {
        const sAt = lo + (L / n) * k;
        if (ops[i].some((d) => sAt > d.a - 6 && sAt < d.b + 6)) continue;
        if (horiz) B.card.add(rbox(sAt - 4, Math.min(line, line + inY * 1.2), pz0, sAt + 4, Math.max(line, line + inY * 1.2), pz1));
        else B.card.add(rbox(Math.min(line, line + inX * 1.2), sAt - 4, pz0, Math.max(line, line + inX * 1.2), sAt + 4, pz1));
      }
    });
  }

  // ---- venue objects
  const pigs: Built["pigs"] = [];
  const objXf = (o: VenueObject, lx = 0, ly = 0, z = 0, extraYaw = 0) => {
    const [rx, ry] = rotate([lx, ly], o.rot);
    const [X, Y] = P(o.x + rx, o.y + ry);
    return xf(X, Y, z, 0, 0, rad(-o.rot) + extraYaw);
  };
  // a centred box in the object's own frame (cm in plan, mm in height)
  const obox = (o: VenueObject, w: number, h: number, z0: number, z1: number, bevel = 0.12, lx = 0, ly = 0) => {
    const g = rbox((-w / 2) * MM_PER_CM, (-h / 2) * MM_PER_CM, z0, (w / 2) * MM_PER_CM, (h / 2) * MM_PER_CM, z1, bevel);
    return { g, m: objXf(o, lx, ly) }; // (lx, ly): plan-local offset, cm
  };
  const fz = FLOOR_Z + 0.4;
  // where parts go: the shared buckets, or (inside the tables loop) the table's own, so a
  // table can be dragged in 3D as one piece
  let D: Record<string, Bucket> = B;
  const puff = (x: number, y: number, zz: number, radius: number, n: number, rmin = 0.55, rmax = 1.0, rel = 0.42, flat = 0.35) => {
    for (let k = 0; k < n; k++) {
      const a = rng.u(0, 2 * Math.PI), e = rng.u(0, 1.2);
      const d = radius * 0.8 * Math.sqrt(rng.next());
      const rr = Math.pow(rng.u(rmin, rmax), 1.6) * radius * rel;
      const dome = Math.sqrt(Math.max(0, 1 - (d / radius) ** 2));
      D.foamBall.add(ball(rr, x + d * Math.cos(a), y + d * Math.sin(a), zz + radius * flat * (dome + 0.25 * Math.sin(e)) + rr * 0.6));
    }
  };
  for (const o of chart.objects) {
    const w = o.w, h = o.h;
    switch (o.type) {
      case "stage": {
        const { g, m } = obox(o, w, h, fz, fz + 12);
        g.applyMatrix4(m);
        splitFaces(g, (n) => n.z > 0.9, D.card, D.wood);
        break;
      }
      case "dance": {
        const { g, m } = obox(o, w, h, fz, fz + 1, 0.1);
        D.wood.add(g, m);
        const n = Math.max(1, Math.floor(w / 60) - 1);
        for (let i = 1; i <= n; i++) {
          const lx = -w / 2 + (w * i) / (n + 1);
          const s = obox(o, 0.8, h - 4, fz + 1, fz + 1.02, 0, lx, 0);
          D.score.add(s.g, s.m);
        }
        break;
      }
      case "buffet": case "gifts": case "lechon": {
        const t = obox(o, w, h, fz, fz + TABLE_H);
        D.card.add(t.g, t.m);
        const long = w >= h;
        const L = long ? w : h;
        if (o.type === "lechon" || (o.type === "buffet" && /lechon/i.test(o.label))) {
          const tr = obox(o, long ? 120 : 65, long ? 65 : 120, fz + TABLE_H, fz + TABLE_H + 0.6, 0.1);
          D.wood.add(tr.g, tr.m);
          const [X, Y] = P(o.x, o.y);
          pigs.push({ x: X, y: Y, z: fz + TABLE_H + 0.6, len: 21, yaw: rad(-o.rot) + (long ? Math.PI / 2 : 0) });
        } else if (o.type === "buffet") {
          const n = Math.max(1, Math.floor(L / 95));
          for (let i = 0; i < n; i++) {
            const s = -L / 2 + (L * (i + 0.5)) / n;
            const c = obox(o, long ? 68 : 40, long ? 40 : 68, fz + TABLE_H, fz + TABLE_H + 2.2, 0.25, long ? s : 0, long ? 0 : s);
            D.card.add(c.g, c.m);
          }
        }
        break;
      }
      case "dj": { const t = obox(o, w, h, fz, fz + 24); D.wood.add(t.g, t.m); break; }
      case "bar": {
        const t = obox(o, w, h, fz, fz + 21.4);
        t.g.applyMatrix4(t.m);
        splitFaces(t.g, (n) => n.z > 0.9, D.card, D.wood);
        break;
      }
      case "cake": {
        const [cx, cy] = P(o.x, o.y);
        const r = (Math.min(w, h) / 2) * MM_PER_CM;
        D.card.add(cyl(r, fz, FLOOR_Z + TABLE_H, [cx, cy]));
        let zz = FLOOR_Z + TABLE_H;
        for (const [rr, hh] of [[0.6, 3.0], [0.46, 2.6], [0.32, 2.4]]) { D.card.add(cyl(r * rr, zz, zz + hh, [cx, cy], { segs: 48 })); zz += hh; }
        break;
      }
      case "photo": {
        const back = obox(o, w, 10, fz, fz + 46, 0.12, 0, -h / 2 + 5);
        D.card.add(back.g, back.m);
        const base = obox(o, w * 0.8, h * 0.6, fz, fz + 1, 0.1, 0, 0);
        D.wood.add(base.g, base.m);
        break;
      }
      case "pillar": { const t = obox(o, w, h, fz, FLOOR_Z + WALL_H); D.card.add(t.g, t.m); break; }
      case "restroom": { const t = obox(o, w, h, fz, fz + 10); D.card.add(t.g, t.m); break; }
      case "custom": { const t = obox(o, w, h, fz, fz + 0.4, 0.05); D.board.add(t.g, t.m); break; }
      default: break; // entrance / exit: the opening in the wall is the door
    }
  }

  // model-maker trees either side of the main entrance
  const main = doors.find((d) => d.wall === "bottom") ?? doors[0];
  if (main && main.wall === "bottom") {
    for (const s of [main.a - 24, main.b + 24]) {
      if (s < 14 || s > RW - 14) continue;
      const x = x0 + s, ty = (main.wy ?? y0) + 18;
      D.card.add(cyl(3.0, fz, FLOOR_Z + 5.0, [x, ty], { rb: 2.4, segs: 32 }));
      D.wood.add(cyl(0.5, FLOOR_Z + 5.0, FLOOR_Z + 30.0, [x, ty], { segs: 10, bevel: 0.05 }));
      puff(x, ty, FLOOR_Z + 24.0, 10.5, 34);
      puff(x + 0.8, ty - 0.6, FLOOR_Z + 30.0, 6.5, 16);
    }
  }

  // ---- tables, chairs, place cards
  const chair = chairGeo();
  const seated = new Map<string, Map<number, string>>();
  for (const g of chart.guests) {
    if (!g.tableId || g.seat == null) continue;
    if (!seated.has(g.tableId)) seated.set(g.tableId, new Map());
    seated.get(g.tableId)!.set(g.seat, g.name);
  }
  const couple = coupleTable(chart);
  // anything standing on a stage (a presidential table often is) stands on its 60 cm deck
  const STAGE_H = 12;
  const stages = chart.objects.filter((o) => o.type === "stage");
  const lift = (x: number, y: number) => stages.some((o) => { const [lx, ly] = rotate([x - o.x, y - o.y], -o.rot); return Math.abs(lx) <= o.w / 2 && Math.abs(ly) <= o.h / 2; }) ? STAGE_H : 0;
  const tablesOut: Built["tables"] = [];
  const picks: Built["picks"] = [];
  const tent = (cell: number, x: number, y: number, zz: number, yaw: number) => {
    const W = 6.2, Hs = 3.1, lean = rad(30);
    const dep = Hs * Math.sin(lean), Hh = Hs * Math.cos(lean), hw = W / 2;
    const { u0, u1, v0, v1 } = cellUV(atlas, cell);
    const uvs = [[u1, v0], [u0, v0], [u0, v1], [u1, v1]];
    const m = xf(x, y, zz - 0.03, rad(rng.u(-1, 1)), 0, yaw + rad(rng.u(-2, 2)));
    D.tent.add(quad([[-hw, dep, 0], [hw, dep, 0], [hw, 0, Hh], [-hw, 0, Hh]], uvs), m);
    D.tent.add(quad([[hw, -dep, 0], [-hw, -dep, 0], [-hw, 0, Hh], [hw, 0, Hh]], uvs), m);
  };
  const flag = (cell: number, x: number, y: number, zz: number, height: number, yaw: number, big: boolean) => {
    const W = big ? 11 : 8, Hf = big ? 5.5 : 4;
    D.steel.add(cyl(0.15, zz, zz + height, [x, y], { segs: 8, bevel: 0 }));
    const { u0, u1, v0, v1 } = cellUV(atlas, cell);
    const lean = rad(-40);
    D.tent.add(quad([[0, 0, 0], [W, 0, 0], [W, 0, Hf], [0, 0, Hf]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), xf(x + 0.15, y, zz + height - Hf * Math.cos(lean) - 0.3, lean, 0, yaw));
  };
  const centrepiece = (x: number, y: number, zz: number, v: number) => {
    if (v === 0) {
      D.card.add(cyl(1.4, zz, zz + 0.5, [x, y], { segs: 32 }));
      D.acrylic.add(cyl(0.3, zz + 0.5, zz + 13.0, [x, y], { segs: 16, bevel: 0.05 }));
      puff(x, y, zz + 11.6, 4.0, 150, 0.3, 1.0, 0.19, 0.55);
    } else if (v === 1) {
      D.card.add(cyl(3.0, zz, zz + 1.3, [x, y], { rb: 2.1, segs: 40 }));
      puff(x, y, zz + 0.9, 3.2, 120, 0.3, 1.0, 0.19, 0.45);
    } else {
      for (let k = 0; k < 3; k++) {
        const a = rad(90 + k * 120 + rng.u(-10, 10));
        const bx = x + 2.4 * Math.cos(a), by = y + 2.4 * Math.sin(a), h = [5.5, 4.0, 3.0][k];
        D.card.add(cyl(0.7, zz, zz + h, [bx, by], { rb: 0.9, segs: 24, bevel: 0.05 }));
        puff(bx, by, zz + h - 0.3, 1.8, 34, 0.3, 1.0, 0.24, 0.6);
      }
    }
  };
  let roundN = 0;
  const tableParts: Built["tableParts"] = [];
  for (const t of chart.tables) {
    const TB: Record<string, Bucket> = { card: card(), cloth: card(), plate: card(), foamBall: new Bucket(0), tent: new Bucket(0), chair: new Bucket(120), steel: new Bucket(0), acrylic: new Bucket(0) };
    D = TB;
    const [tx, ty] = P(t.x, t.y);
    const yaw = rad(-t.rot);
    const isCouple = couple?.id === t.id;
    const cocktail = t.shape === "cocktail";
    const tl = lift(t.x, t.y); // the table itself on a stage
    const tz = fz + tl;
    const top = tz + (cocktail ? COCKTAIL_H : TABLE_H);
    const poly = tableOutline(t); // plan cm, table-local, y down
    // table-local plan cm -> model mm
    const L2M = (lx: number, ly: number): [number, number] => { const [rx, ry] = rotate([lx, ly], t.rot); return P(t.x + rx, t.y + ry); };
    let pickGeo: G;
    if (isRound(t)) {
      const r = topRadius(t) * MM_PER_CM;
      D.cloth.add(cyl(r, tz, top, [tx, ty], { rb: r + (cocktail ? 0.4 : 0.7), segs: 96, bevel: 0.2 }));
      pickGeo = new THREE.CylinderGeometry(r + 11, r + 11, top - fz, 32).rotateX(Math.PI / 2).translate(tx, ty, (fz + top) / 2);
    } else {
      // extruded outline (rect, head, sweetheart, U, L), draped to the floor
      const shape = new THREE.Shape(poly.map(([lx, ly]) => { const [X, Y] = L2M(lx, ly); return new THREE.Vector2(X, Y); }));
      const g = new THREE.ExtrudeGeometry(shape, { depth: TABLE_H - 0.3, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 2, curveSegments: 6 });
      g.translate(0, 0, tz + 0.15);
      D.cloth.add(g);
      pickGeo = new THREE.ExtrudeGeometry(shape, { depth: TABLE_H, bevelEnabled: false }).translate(0, 0, fz);
    }
    picks.push({ id: t.id, geo: pickGeo });
    const names = seated.get(t.id);
    const offs = seatOffsets(t);
    offs.forEach(([sx, sy], i) => {
      // facing: from the seat to the nearest point of the table's edge (table-local plan cm)
      const [ex, ey] = nearestEdge(t, sx, sy, poly);
      let fx = ex - sx, fy = ey - sy;
      const fl = Math.hypot(fx, fy) || 1;
      fx /= fl; fy /= fl;
      const [mfx, mfy] = rotate([fx, fy], t.rot); // plan frame, y down
      const fYaw = Math.atan2(-mfy, mfx) + Math.PI / 2; // chair local -y faces the table
      const name = names?.get(i);
      if (!cocktail) {
        const push = name ? rng.u(0, 2.5) : rng.u(4, 12); // empty chairs left pulled out a little
        const [cx, cy] = L2M(sx - fx * push, sy - fy * push);
        const cz = tz; // chairs stand where their table stands (floor or stage)
        D.chair.add(chair.clone(), xf(cx + rng.u(-0.3, 0.3), cy + rng.u(-0.3, 0.3), cz, 0, 0, fYaw + rad(rng.u(-1.5, 1.5) + (name ? 0 : rng.u(-6, 6)))));
      }
      // plate + card on the table, 20 cm in from the edge
      const [px, py] = L2M(ex + fx * 20, ey + fy * 20);
      D.plate.add(cyl(2.7, top, top + 0.3, [px, py], { segs: 32, bevel: 0.08 }));
      if (name) { const cell = atlas.index[`g:${t.id}:${i}`]; if (cell != null) tent(cell, px, py, top + 0.3, fYaw); }
    });
    // centrepieces: alternate styles on rounds; low clusters down long tables
    if (isRound(t)) {
      if (!cocktail) centrepiece(tx, ty, top, roundN++ % 3);
    } else if (t.shape === "rect" || t.shape === "head" || t.shape === "sweetheart") {
      const { w } = dims(t);
      const n = Math.max(1, Math.round(w / 160));
      for (let k = 0; k < n; k++) {
        const lx = -w / 2 + (w * (k + 0.5)) / n;
        const [X, Y] = L2M(lx, t.shape === "rect" ? 0 : 10);
        puff(X, Y, top, 2.4, 50, 0.3, 1.0, 0.21, 0.5);
      }
    }
    // the table's flag: its label; the couple's table flies the one yellow flag
    const fcell = atlas.index[isCouple ? "flag:couple" : `flag:${t.id}`];
    if (fcell != null) {
      const [fx, fy] = isRound(t) ? [tx + 2.5, ty - 1.0] : L2M(0, isCouple ? 8 : 0);
      flag(fcell, fx, fy, top + (isRound(t) ? 1.6 : 0), isCouple ? 26 : 22, yaw + rad(rng.u(-6, 6)), isCouple);
    }
    const [fw, fh] = isRound(t) ? [topRadius(t), topRadius(t)] : [dims(t).w / 2, dims(t).h / 2];
    tablesOut.push({ id: t.id, x: tx, y: ty, r: (Math.max(fw, fh) + 54) * MM_PER_CM, couple: isCouple, z: tz, foot: poly.map(([lx, ly]) => L2M(lx, ly)), chairs: !cocktail });
    tableParts.push({ id: t.id, B: TB, fixed: !!t.fixed });
    D = B;
  }

  // ---- the engraved plate, front left of the board
  const seatedCount = chart.guests.filter((g) => g.tableId).length;
  const title = (chart.names || chart.title || "Our seating plan").toUpperCase();
  const fmt = (cm: number) => (cm / 100).toFixed(1).replace(/\.0$/, "");
  const plate = {
    x0: -bw / 2 + 24, y0: -bh / 2 + 9, w: Math.min(150, Math.max(118, bw * 0.3)), h: 31, z: FLOOR_Z + 0.81,
    lines: [title, `${seatedCount} guests  ·  ${fmt(chart.room.w)} × ${fmt(chart.room.h)} m  ·  1:50`] as [string, string],
  };
  B.brass.add(rbox(plate.x0, plate.y0, FLOOR_Z, plate.x0 + plate.w, plate.y0 + plate.h, FLOOR_Z + 0.8, 0.25));

  const st = chart.objects.find((o) => o.type === "stage");
  const entry = main && main.wall === "bottom" ? { x: x0 + (main.a + main.b) / 2, y: main.wy ?? y0 } : { x: 0, y: y0 };
  return { B, board: { w: bw, h: bh }, tables: tablesOut, room: { x0, y0, x1, y1 }, pigs, plate, picks, tableParts, entry, stage: st ? (([x, y]) => ({ x, y }))(P(st.x, st.y)) : null };
}

/** Laser-cut basswood Chiavari at 1:50: seat 8.8 mm square at 9.2 mm (one 0.45 mm sheet), back to 18.4 mm. Back = +y. */
function chairGeo(): G {
  const parts = new Bucket(120);
  const s = 4.4, leg = 0.58, sh = 0.45;
  // sheets (seat, rails) get one round on their edges; posts, legs and spindles are plain:
  // a rounded 0.3 mm stick costs ~1,000 vertices and is invisible (100 chairs = 1.7 M vertices)
  const sheet = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => parts.add(rbox(x0, y0, z0, x1, y1, z1, 0.1, 120, 1));
  const stick = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => parts.add(rbox(x0, y0, z0, x1, y1, z1, 0));
  sheet(-s, -s, SEAT_H - sh, s, s, SEAT_H);
  for (const [x, y] of [[-s + 0.3, -s + 0.3], [s - 0.3 - leg, -s + 0.3], [-s + 0.3, s - 0.3 - leg], [s - 0.3 - leg, s - 0.3 - leg]]) stick(x, y, 0, x + leg, y + leg, SEAT_H - sh);
  for (const x of [-s + 0.3, s - 0.3 - leg]) stick(x, s - 0.3 - leg, SEAT_H, x + leg, s - 0.3, 18.4);
  const yb0 = s - 0.3 - 0.42, yb1 = s - 0.3;
  sheet(-s + 0.3, yb0, 12.6, s - 0.3, yb1, 13.1);
  for (let k = 0; k < 5; k++) {
    const xx = -s + 0.3 + leg + (2 * s - 0.6 - 2 * leg) * (k + 0.5) / 5;
    stick(xx - 0.17, yb0 + 0.05, 13.1, xx + 0.17, yb1 - 0.05, 17.4);
  }
  sheet(-s + 0.3, yb0, 9.9, s - 0.3, yb1, 10.3);
  sheet(-s + 0.15, yb0 - 0.08, 17.4, s - 0.15, yb1 + 0.05, 18.4);
  return parts.merged();
}
