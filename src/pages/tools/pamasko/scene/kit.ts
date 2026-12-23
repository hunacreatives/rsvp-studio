// The parts a scene is built from: textures (from ./textures' shared canvases), the gift
// materials, and the gift box and ribbon geometry per shape. One Kit per scene or preview, so
// each disposes only what it made.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RIBBONS, SHAPES, WRAPS, type Ribbon, type Shape, type Wrap } from "../looks";
import { RIBBON_COLORS } from "./palette";
import { wrapCanvas } from "./textures";

/** Width, height, depth of each box (scene units: the tree is ~3 tall). */
export const DIMS: Record<Shape, [number, number, number]> = {
  cube: [0.34, 0.3, 0.34],
  tall: [0.24, 0.46, 0.24],
  flat: [0.46, 0.15, 0.34],
  round: [0.36, 0.26, 0.36],
};

const TILE = 0.3; // one wrap tile in scene units

/** Scale each group's UVs so a wrap's pattern is the same size on every face. */
function scaleGroupUVs(geo: THREE.BufferGeometry, scales: [number, number][]) {
  const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
  const index = geo.getIndex();
  const done = new Set<number>();
  geo.groups.forEach((grp, gi) => {
    const [su, sv] = scales[gi] ?? [1, 1];
    for (let i = grp.start; i < grp.start + grp.count; i++) {
      const v = index ? index.getX(i) : i;
      if (done.has(v)) continue;
      done.add(v);
      uv.setXY(v, uv.getX(v) * su, uv.getY(v) * sv);
    }
  });
  uv.needsUpdate = true;
}

export function boxGeometry(shape: Shape): THREE.BufferGeometry {
  const [w, h, d] = DIMS[shape];
  let geo: THREE.BufferGeometry;
  if (shape === "round") {
    const r = w / 2;
    const body = new THREE.CylinderGeometry(r, r, h * 0.86, 40, 1, false);
    body.translate(0, (h * 0.86) / 2, 0);
    scaleGroupUVs(body, [[(Math.PI * 2 * r) / TILE, (h * 0.86) / TILE], [(2 * r) / TILE, (2 * r) / TILE], [(2 * r) / TILE, (2 * r) / TILE]]);
    const lid = new THREE.CylinderGeometry(r + 0.012, r + 0.012, h * 0.2, 40, 1, false);
    lid.translate(0, h * 0.9, 0);
    scaleGroupUVs(lid, [[(Math.PI * 2 * r) / TILE, (h * 0.2) / TILE], [(2 * r) / TILE, (2 * r) / TILE], [(2 * r) / TILE, (2 * r) / TILE]]);
    geo = mergeGeometries([body.toNonIndexed(), lid.toNonIndexed()], false)!;
    body.dispose();
    lid.dispose();
  } else {
    const b = new RoundedBoxGeometry(w, h, d, 2, 0.014);
    // px, nx, py, ny, pz, nz
    scaleGroupUVs(b, [[d / TILE, h / TILE], [d / TILE, h / TILE], [w / TILE, d / TILE], [w / TILE, d / TILE], [w / TILE, h / TILE], [w / TILE, h / TILE]]);
    b.translate(0, h / 2, 0);
    geo = b.index ? b.toNonIndexed() : b;
    if (geo !== b) b.dispose();
  }
  geo.clearGroups();
  return geo;
}

/**
 * One loop of a bow as a flat ribbon: a teardrop in the x–y plane (from the knot at the origin out
 * to x = length and back), the ribbon's width across z. Narrow where it's gathered at the knot,
 * full width at the far end; drawn from both sides (the ribbon material is double-sided).
 */
function bowLoop(length: number, height: number, width: number): THREE.BufferGeometry {
  const seg = 48;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = (i / seg) * Math.PI * 2;
    const out = 0.5 - 0.5 * Math.cos(t); // 0 at the knot, 1 at the far end
    const x = length * out;
    const y = height * Math.sin(t) * (0.35 + 0.65 * out);
    const half = (width / 2) * (0.35 + 0.65 * Math.pow(out, 0.6));
    pos.push(x, y, -half, x, y, half);
    uv.push(i / seg, 0, i / seg, 1);
    if (i < seg) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Two crossing bands and a bow on top. */
export function ribbonGeometry(shape: Shape): THREE.BufferGeometry {
  const [w, h, d] = DIMS[shape];
  const band = 0.045, e = 0.008;
  const parts: THREE.BufferGeometry[] = [];
  const push = (g: THREE.BufferGeometry) => parts.push(g.index ? g.toNonIndexed() : g);
  if (shape === "round") {
    const r = w / 2 + 0.012;
    const ring = new THREE.CylinderGeometry(r + 0.003, r + 0.003, band, 40, 1, true);
    ring.translate(0, h * 0.9, 0);
    push(ring);
    const a = new THREE.BoxGeometry(2 * r, 0.006, band);
    a.translate(0, h + 0.002, 0);
    push(a);
    const b = new THREE.BoxGeometry(band, 0.006, 2 * r);
    b.translate(0, h + 0.002, 0);
    push(b);
  } else {
    const a = new THREE.BoxGeometry(w + e, h + e, band);
    a.translate(0, h / 2, 0);
    push(a);
    const b = new THREE.BoxGeometry(band, h + e, d + e);
    b.translate(0, h / 2, 0);
    push(b);
  }
  const top = h + 0.004;
  // the bow: two loops of flat ribbon (a strip folded into a teardrop, gathered thin at the knot,
  // full width at the far end, like satin), two cut tails, and a small wrapped knot
  const size = Math.min(0.075, w * 0.22);
  const ribbonW = band * 1.15;
  for (const side of [-1, 1]) {
    const loop = bowLoop(size * 2.0, size * 0.8, ribbonW);
    loop.rotateZ(0.42); // the far end lifted: the loops stand up off the lid
    if (side < 0) loop.scale(-1, 1, 1);
    loop.rotateY(0.5);
    loop.translate(0, top + 0.006, 0);
    push(loop);
    const tail = new THREE.BoxGeometry(0.034, 0.004, size * 1.55);
    tail.rotateY(side * 0.7 + 0.5);
    tail.translate(side * 0.025, top + 0.002, size * 0.6);
    push(tail);
  }
  const knot = new THREE.CylinderGeometry(0.022, 0.024, ribbonW * 0.9, 16, 1);
  knot.rotateZ(Math.PI / 2);
  knot.scale(0.75, 0.8, 1);
  knot.rotateY(0.5);
  knot.translate(0, top + 0.016, 0);
  push(knot);
  const geo = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return geo;
}

export type Kit = ReturnType<typeof makeKit>;

export function makeKit(maxAniso = 4) {
  const textures: THREE.Texture[] = [];
  const tex = (canvas: HTMLCanvasElement, repeat = true) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    textures.push(t);
    return t;
  };
  const wrapMats = {} as Record<Wrap, THREE.Material>;
  for (const wrap of WRAPS) {
    const map = tex(wrapCanvas(wrap));
    if (wrap === "capiz") {
      wrapMats[wrap] = new THREE.MeshPhysicalMaterial({ map, roughness: 0.28, iridescence: 0.9, iridescenceIOR: 1.35, iridescenceThicknessRange: [200, 600], clearcoat: 0.6, clearcoatRoughness: 0.2 });
    } else if (wrap === "gold") {
      wrapMats[wrap] = new THREE.MeshStandardMaterial({ map, metalness: 0.85, roughness: 0.3 });
    } else {
      const rough: Record<Wrap, number> = { ruby: 0.5, gold: 0.3, kraft: 0.92, tartan: 0.85, pearl: 0.42, starry: 0.45, capiz: 0.3, sampaguita: 0.7 };
      wrapMats[wrap] = new THREE.MeshStandardMaterial({ map, roughness: rough[wrap], metalness: 0 });
    }
  }
  const ribbonMats = {} as Record<Ribbon, THREE.Material>;
  for (const rb of RIBBONS) {
    ribbonMats[rb] = new THREE.MeshStandardMaterial({ color: RIBBON_COLORS[rb], roughness: rb === "gold" ? 0.28 : 0.34, metalness: rb === "gold" ? 0.75 : 0.05, side: THREE.DoubleSide });
  }
  const boxGeo = {} as Record<Shape, THREE.BufferGeometry>;
  const ribbonGeo = {} as Record<Shape, THREE.BufferGeometry>;
  for (const s of SHAPES) {
    boxGeo[s] = boxGeometry(s);
    ribbonGeo[s] = ribbonGeometry(s);
  }
  return {
    tex,
    wrapMats,
    ribbonMats,
    boxGeo,
    ribbonGeo,
    dispose() {
      textures.forEach((t) => t.dispose());
      Object.values(wrapMats).forEach((m) => m.dispose());
      Object.values(ribbonMats).forEach((m) => m.dispose());
      Object.values(boxGeo).forEach((g) => g.dispose());
      Object.values(ribbonGeo).forEach((g) => g.dispose());
    },
  };
}
