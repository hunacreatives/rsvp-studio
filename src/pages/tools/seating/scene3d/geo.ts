// Mesa 3D geometry helpers. Everything is authored in the model's own convention: millimetres of the
// physical 1:50 model, x east, y north, z up. The scene root rotates it into three's y-up world.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type G = THREE.BufferGeometry;
const KEEP = ['position', 'normal', 'uv', 'color'];

export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, u: (lo: number, hi: number) => lo + (hi - lo) * next() };
}
export const R = rng(29);
export const rad = (d: number) => (d * Math.PI) / 180;

/** Non-indexed, with position/normal/uv/color only, so any two parts can merge. */
export function prep(g: G): G {
  const n = g.index ? g.toNonIndexed() : g;
  if (!n.attributes.normal) n.computeVertexNormals();
  const cnt = n.attributes.position.count;
  if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(cnt * 2), 2));
  if (!n.attributes.color) n.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(cnt * 3).fill(1), 3));
  for (const k of Object.keys(n.attributes)) if (!KEEP.includes(k)) n.deleteAttribute(k);
  n.clearGroups();
  return n;
}

/** Box projection: uv from the two axes across the dominant normal, one tile per `tile` mm. */
export function boxProject(g: G, tile: number): G {
  const p = g.attributes.position, nr = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(nr.getX(i)), ay = Math.abs(nr.getY(i)), az = Math.abs(nr.getZ(i));
    let u: number, v: number;
    if (ax >= ay && ax >= az) { u = p.getY(i); v = p.getZ(i); }
    else if (ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv.setXY(i, u / tile, v / tile);
  }
  uv.needsUpdate = true;
  return g;
}

/** Laser-burn: darken vertices whose normal leaves the face axes (the rounded cut edges). */
export function burnEdges(g: G, burn: THREE.Color): G {
  const nr = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < nr.count; i++) {
    const m = Math.max(Math.abs(nr.getX(i)), Math.abs(nr.getY(i)), Math.abs(nr.getZ(i)));
    const t = Math.min(1, Math.max(0, (0.999 - m) / 0.04)) * 0.85;
    c.setXYZ(i, 1 + (burn.r - 1) * t, 1 + (burn.g - 1) * t, 1 + (burn.b - 1) * t);
  }
  return g;
}

export function rbox(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, bevel = 0.12, tile = 250, segs = 2): G {
  const w = x1 - x0, d = y1 - y0, h = z1 - z0;
  const r = Math.min(bevel, Math.min(w, d, h) * 0.45);
  const g = r > 0.005 ? new RoundedBoxGeometry(w, d, h, segs, r) : new THREE.BoxGeometry(w, d, h);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return boxProject(prep(g), tile);
}

/** A turned cylinder (z axis) with a small round on both rims; rb = bottom radius. */
export function cyl(r: number, z0: number, z1: number, at: [number, number] = [0, 0], o: { rb?: number; bevel?: number; segs?: number; tile?: number } = {}): G {
  const rb = o.rb ?? r, segs = o.segs ?? 64;
  const b = Math.min(o.bevel ?? 0.12, r * 0.4, rb * 0.4, (z1 - z0) * 0.4);
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, z0)];
  if (b > 0.005) {
    pts.push(new THREE.Vector2(rb - b, z0));
    for (let k = 1; k < 3; k++) { const a = (k / 3) * Math.PI / 2; pts.push(new THREE.Vector2(rb - b + Math.sin(a) * b, z0 + b - Math.cos(a) * b)); }
    pts.push(new THREE.Vector2(rb, z0 + b), new THREE.Vector2(r, z1 - b));
    for (let k = 1; k < 3; k++) { const a = (k / 3) * Math.PI / 2; pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, z1 - b + Math.sin(a) * b)); }
    pts.push(new THREE.Vector2(r - b, z1));
  } else {
    pts.push(new THREE.Vector2(rb, z0), new THREE.Vector2(rb, z0), new THREE.Vector2(r, z1), new THREE.Vector2(r, z1));
  }
  pts.push(new THREE.Vector2(0, z1));
  const g = new THREE.LatheGeometry(pts, segs);
  g.rotateX(Math.PI / 2);
  g.translate(at[0], at[1], 0);
  return boxProject(prep(g), o.tile ?? 250);
}

export function ball(r: number, x: number, y: number, z: number): G {
  const g = new THREE.IcosahedronGeometry(r, r > 0.6 ? 3 : 2);
  g.translate(x, y, z);
  return prep(g);
}

/** A flat quad from 4 points (CCW seen from the printed side) with given uvs. */
export function quad(pts: number[][], uvs: number[][]): G {
  const g = new THREE.BufferGeometry();
  const idx = [0, 1, 2, 0, 2, 3];
  g.setAttribute('position', new THREE.Float32BufferAttribute(idx.flatMap((i) => pts[i]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(idx.flatMap((i) => uvs[i]), 2));
  g.computeVertexNormals();
  return prep(g);
}

/** Blender's rotation_euler (XYZ) + location as a matrix (three order 'ZYX' == Blender XYZ). */
export function xf(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): THREE.Matrix4 {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'ZYX'));
  m.setPosition(x, y, z);
  return m;
}

/** Collects parts that share a material and merges them into one draw call. */
export class Bucket {
  parts: G[] = [];
  /** tile: mm per texture repeat for box projection (0 = keep the part's own uvs, e.g. atlas cards) */
  tile: number;
  constructor(tile = 250) {
    this.tile = tile;
  }
  add(g: G, m?: THREE.Matrix4): this {
    const p = prep(g);
    if (this.tile) boxProject(p, this.tile);
    if (m) p.applyMatrix4(m);
    this.parts.push(p);
    return this;
  }
  merged(): G {
    return mergeGeometries(this.parts);
  }
  dispose() {
    for (const p of this.parts) p.dispose();
    this.parts = [];
  }
  mesh(mat: THREE.Material, cast = true): THREE.Mesh | null {
    if (!this.parts.length) return null;
    const me = new THREE.Mesh(mergeGeometries(this.parts), mat);
    me.castShadow = cast;
    me.receiveShadow = true;
    return me;
  }
}

/** Split a part's triangles in two buckets by face normal (card faces vs cut foam faces). */
export function splitFaces(g: G, toB: (n: THREE.Vector3) => boolean, A: Bucket, B: Bucket) {
  const p = g.attributes.position;
  const a: number[] = [], b: number[] = [];
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  for (let t = 0; t < p.count; t += 3) {
    v0.fromBufferAttribute(p, t); v1.fromBufferAttribute(p, t + 1); v2.fromBufferAttribute(p, t + 2);
    const n = v1.sub(v0).cross(v2.sub(v0)).normalize();
    (toB(n) ? b : a).push(t);
  }
  const pick = (tris: number[]) => {
    const out = new THREE.BufferGeometry();
    for (const k of KEEP) {
      const src = g.attributes[k] as THREE.BufferAttribute;
      const arr = new Float32Array(tris.length * 3 * src.itemSize);
      tris.forEach((t, j) => { for (let q = 0; q < 3 * src.itemSize; q++) arr[j * 3 * src.itemSize + q] = (src.array as Float32Array)[t * src.itemSize + q]; });
      out.setAttribute(k, new THREE.BufferAttribute(arr, src.itemSize));
    }
    return out;
  };
  if (a.length) A.add(pick(a));
  if (b.length) B.add(pick(b));
}
