// The gifts under the tree. Where gift n sits comes from n alone: the first ones in front, close
// to the tree, then round the sides, a second ring further out, then stacked on the ones below.
// Drawn with one instanced mesh per (shape, wrap) for the boxes and per (shape, ribbon) for the
// ribbons, so 120 gifts are a couple of dozen draw calls.
import * as THREE from "three";
import type { SceneGift, Shape } from "../looks";
import { DIMS, type Kit } from "./kit";
import { blobCanvas, rng } from "./textures";

export const MAX_GIFTS = 120;
export const MAT_RADIUS = 1.92;
export const MAT_TOP = 0.03;

interface Slot { x: number; z: number; yaw: number; scale: number; on?: number }

/** Floor slots, best first (in front of the tree and near it), then stacking slots. */
const SLOTS: Slot[] = (() => {
  const r = rng(1225);
  const floor: (Slot & { score: number })[] = [];
  const rings = [
    { rad: 1.25, n: 13 },
    { rad: 1.63, n: 17 },
  ];
  rings.forEach((ring, ri) => {
    for (let i = 0; i < ring.n; i++) {
      const a = Math.PI / 2 + ((i + (ri ? 0.5 : 0)) / ring.n) * Math.PI * 2 + (r() - 0.5) * 0.12;
      const rad = ring.rad + (r() - 0.5) * 0.08;
      const dFront = Math.cos(a - Math.PI / 2);
      floor.push({ x: Math.cos(a) * rad, z: Math.sin(a) * rad, yaw: (r() - 0.5) * 1.1, scale: 0.9 + r() * 0.2, score: dFront - 0.6 * ri });
    }
  });
  floor.sort((a, b) => b.score - a.score);
  const slots: Slot[] = floor.map(({ score: _s, ...s }) => s);
  // stacking: on top of the floor gifts in the same order, three layers
  for (let layer = 1; layer <= 3; layer++) {
    floor.forEach((_, i) => {
      if (slots.length >= MAX_GIFTS) return;
      slots.push({ x: 0, z: 0, yaw: (r() - 0.5) * 1.2, scale: 0.82 - layer * 0.05 + r() * 0.08, on: i + (layer - 1) * floor.length });
    });
  }
  return slots.slice(0, MAX_GIFTS);
})();

/** Where each gift goes (by its place in the seq order), resolving stacks onto the gift below. */
function layout(gifts: SceneGift[]) {
  const out: { x: number; y: number; z: number; yaw: number; s: number; h: number }[] = [];
  gifts.forEach((g, i) => {
    const slot = SLOTS[i];
    const [, h] = DIMS[g.shape];
    if (slot.on == null) {
      out.push({ x: slot.x, y: MAT_TOP, z: slot.z, yaw: slot.yaw, s: slot.scale, h: h * slot.scale });
    } else {
      const below = out[slot.on];
      if (!below) {
        out.push({ x: SLOTS[i % 30].x, y: MAT_TOP, z: SLOTS[i % 30].z, yaw: slot.yaw, s: slot.scale, h: h * slot.scale });
        return;
      }
      out.push({ x: below.x, y: below.y + below.h + 0.002, z: below.z, yaw: below.yaw + slot.yaw * 0.5, s: Math.min(slot.scale, below.s * 0.92), h: h * Math.min(slot.scale, below.s * 0.92) });
    }
  });
  return out;
}

export function buildGifts(kit: Kit) {
  const group = new THREE.Group();
  const boxes = new Map<string, THREE.InstancedMesh>();
  const ribbons = new Map<string, THREE.InstancedMesh>();
  const blobTex = kit.tex(blobCanvas(), false);
  const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.85 });
  const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const blobs = new THREE.InstancedMesh(blobGeo, blobMat, MAX_GIFTS);
  blobs.count = 0;
  blobs.renderOrder = 1;
  group.add(blobs);

  const mesh = (map: Map<string, THREE.InstancedMesh>, key: string, geo: THREE.BufferGeometry, mat: THREE.Material) => {
    let m = map.get(key);
    if (!m) {
      m = new THREE.InstancedMesh(geo, mat, MAX_GIFTS);
      m.count = 0;
      m.frustumCulled = false;
      map.set(key, m);
      group.add(m);
    }
    return m;
  };

  let list: SceneGift[] = [];
  let placed: ReturnType<typeof layout> = [];
  // what each gift drew into, so a falling gift can be moved alone
  let refs: { box: THREE.InstancedMesh; bi: number; rib: THREE.InstancedMesh; ri: number; blob: number }[] = [];
  const drops = new Map<number, number>(); // seq → start time (s)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0);

  const place = (i: number, t: number) => {
    const at = placed[i], ref = refs[i], g = list[i];
    let y = at.y, yaw = at.yaw, tilt = 0, sq = 1;
    const t0 = drops.get(g.seq);
    if (t0 != null) {
      const k = Math.min(1, (t - t0) / 0.9);
      if (k >= 1) drops.delete(g.seq);
      // fall, then a small squash and settle
      const fall = Math.min(1, k / 0.62);
      y = at.y + (1 - fall * fall) * 1.6;
      yaw = at.yaw + (1 - fall) * 1.4;
      tilt = (1 - fall) * 0.4;
      if (k > 0.62) {
        const b = (k - 0.62) / 0.38;
        sq = 1 - 0.12 * Math.sin(b * Math.PI) * (1 - b);
      }
    }
    q.setFromAxisAngle(yAxis, yaw);
    if (tilt) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt));
    p.set(at.x, y, at.z);
    s.set(at.s * (2 - sq), at.s * sq, at.s * (2 - sq));
    m4.compose(p, q, s);
    ref.box.setMatrixAt(ref.bi, m4);
    ref.rib.setMatrixAt(ref.ri, m4);
    ref.box.instanceMatrix.needsUpdate = true;
    ref.rib.instanceMatrix.needsUpdate = true;
    if (ref.blob >= 0) {
      const [w, , d] = DIMS[g.shape as Shape];
      const lift = Math.max(0, y - at.y);
      const fade = 1 / (1 + lift * 2);
      m4.compose(p.set(at.x, MAT_TOP + 0.002, at.z), q.setFromAxisAngle(yAxis, at.yaw), s.set(w * at.s * 1.7 * fade, 1, d * at.s * 1.7 * fade));
      blobs.setMatrixAt(ref.blob, m4);
      blobs.instanceMatrix.needsUpdate = true;
    }
  };

  const rebuild = (t: number) => {
    for (const m of boxes.values()) m.count = 0;
    for (const m of ribbons.values()) m.count = 0;
    blobs.count = 0;
    placed = layout(list);
    refs = list.map((g, i) => {
      const box = mesh(boxes, `${g.shape}:${g.wrap}`, kit.boxGeo[g.shape], kit.wrapMats[g.wrap]);
      const rib = mesh(ribbons, `${g.shape}:${g.ribbon}`, kit.ribbonGeo[g.shape], kit.ribbonMats[g.ribbon]);
      const ref = { box, bi: box.count++, rib, ri: rib.count++, blob: placed[i].y <= MAT_TOP + 1e-6 ? blobs.count++ : -1 };
      return ref;
    });
    list.forEach((_, i) => place(i, t));
    for (const m of [...boxes.values(), ...ribbons.values()]) m.visible = m.count > 0;
  };

  return {
    group,
    set(gifts: SceneGift[], t: number) {
      const next = [...gifts].sort((a, b) => a.seq - b.seq).slice(0, MAX_GIFTS);
      const same = next.length === list.length && next.every((g, i) => list[i].seq === g.seq && list[i].wrap === g.wrap && list[i].shape === g.shape && list[i].ribbon === g.ribbon);
      if (same) return;
      list = next;
      rebuild(t);
    },
    drop(gift: SceneGift, t: number) {
      if (list.some((g) => g.seq === gift.seq)) return;
      drops.set(gift.seq, t);
      list = [...list, gift].sort((a, b) => a.seq - b.seq).slice(0, MAX_GIFTS);
      rebuild(t);
    },
    /** Moves the falling gifts; true while any are still moving. */
    tick(t: number) {
      if (!drops.size) return false;
      list.forEach((g, i) => drops.has(g.seq) && place(i, t));
      return true;
    },
    get count() {
      return list.length;
    },
    dispose() {
      blobMat.dispose();
      blobGeo.dispose();
      for (const m of [...boxes.values(), ...ribbons.values(), blobs]) m.dispose();
    },
  };
}
