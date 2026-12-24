// The tree: seven scalloped felt tiers with stitched edges, a short trunk, capiz discs and red and
// gold balls pinned to the lobes, a spiral of warm twinkling lights on a fine wire, and a glowing
// parol on top. Everything sits in one group that the engine turns; the parol turns back so it
// always faces the viewer, as a lantern hung in a window does.
import * as THREE from "three";
import type { Look } from "../looks";
import { PAROL_COLORS } from "./palette";
import { capizCanvas, feltCanvas, glowCanvas, parolCanvas, rng, tailCanvas } from "./textures";
import type { Kit } from "./kit";

interface Tier { yb: number; h: number; rb: number; rt: number; k: number; d: number }

/** Bottom to top. yb: the edge's height between lobes; h: up to the tier's top; rb/rt: radii. */
export const TIERS: Tier[] = Array.from({ length: 7 }, (_, i) => {
  const t = i / 6;
  const rb = 0.98 * (1 - t) + 0.27 * t;
  const top = i === 6;
  return { yb: 0.46 + i * 0.295, h: top ? 0.5 : 0.44, rb, rt: top ? 0.012 : rb * 0.4, k: 13 - i, d: 0.05 + 0.06 * rb };
});
export const TREE_TOP = TIERS[6].yb + TIERS[6].h;
export const PAROL_Y = TREE_TOP + 0.3;
/** How far the parol (rays included) reaches above PAROL_Y. */
export const PAROL_REACH = 0.34;

const lobeAt = (k: number, theta: number) => Math.pow(Math.abs(Math.sin((k * theta) / 2)), 0.55);

function tierGeometry(p: Tier) {
  const segU = p.k * 10, segV = 12;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const w = Math.pow(v, 2.2);
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const th = u * Math.PI * 2;
      const lobe = lobeAt(p.k, th);
      let r = p.rt + (p.rb - p.rt) * v + 0.045 * p.rb * Math.sin(Math.PI * v);
      r += 0.07 * p.rb * lobe * w;
      const y = p.yb + p.h * (1 - v) - p.d * lobe * w;
      pos.push(r * Math.cos(th), y, r * Math.sin(th));
      uv.push(u * p.k, 1 - v);
    }
  }
  for (let iv = 0; iv < segV; iv++) for (let iu = 0; iu < segU; iu++) {
    const a = iv * (segU + 1) + iu, b = a + segU + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The tree's outer radius at a height (ignoring lobes), for the lights. */
function surfaceRadius(y: number) {
  let best = 0;
  for (const t of TIERS) {
    if (y < t.yb - t.d * 0.4 || y > t.yb + t.h) continue;
    const v = Math.min(1, (t.yb + t.h - y) / t.h);
    best = Math.max(best, t.rt + (t.rb - t.rt) * v + 0.045 * t.rb * Math.sin(Math.PI * v));
  }
  return best;
}

function starShape(R: number, r: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r : R;
    const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

export function glowMaterial(map: THREE.Texture, color: THREE.ColorRepresentation, opacity = 1) {
  // additive over the tree, but a correct premultiplied alpha over a transparent background
  return new THREE.SpriteMaterial({
    map,
    color,
    opacity,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
}

export function pointsGlowMaterial(map: THREE.Texture, size: number) {
  return new THREE.PointsMaterial({
    map,
    size,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
}

export function buildTree(kit: Kit, look: Look) {
  const group = new THREE.Group();
  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  // felt
  const feltMat = keep(
    new THREE.MeshPhysicalMaterial({
      map: kit.tex(feltCanvas(look.tree)),
      roughness: 0.95,
      sheen: 1,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color("#ffffff").multiplyScalar(0.22),
      side: THREE.DoubleSide,
    }),
  );
  for (const t of TIERS) group.add(new THREE.Mesh(keep(tierGeometry(t)), feltMat));
  const trunk = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.085, 0.11, 0.5, 16)), keep(new THREE.MeshStandardMaterial({ color: "#4a2f1d", roughness: 0.9 })));
  trunk.position.y = 0.25;
  group.add(trunk);

  // ornaments on the lobes
  const r = rng(2026);
  type Orn = { pos: THREE.Vector3; out: THREE.Vector3; s: number };
  const capiz: Orn[] = [], red: Orn[] = [], gold: Orn[] = [];
  TIERS.forEach((t, ti) => {
    if (ti === 6) return;
    for (let j = 0; j < t.k; j++) {
      if ((j + ti) % 2 === 1 && ti > 0) continue;
      const th = ((j + 0.5) / t.k) * Math.PI * 2 + (ti % 2 ? 0.08 : -0.05);
      const v = 0.82;
      const w = Math.pow(v, 2.2);
      const lobe = lobeAt(t.k, th);
      const rad = t.rt + (t.rb - t.rt) * v + 0.045 * t.rb * Math.sin(Math.PI * v) + 0.07 * t.rb * lobe * w;
      const s = 0.85 + 0.25 * t.rb + r() * 0.15;
      const out = new THREE.Vector3(Math.cos(th), 0.28, Math.sin(th)).normalize();
      const pos = new THREE.Vector3(Math.cos(th) * rad, t.yb + t.h * (1 - v) - t.d * lobe * w - 0.015, Math.sin(th) * rad).addScaledVector(out, 0.045 * s);
      const pick = (j * 7 + ti * 3) % 3;
      (pick === 0 ? capiz : pick === 1 ? red : gold).push({ pos, out, s });
    }
  });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const capizMat = keep(new THREE.MeshPhysicalMaterial({ map: kit.tex(capizCanvas(), false), roughness: 0.25, iridescence: 1, iridescenceIOR: 1.3, iridescenceThicknessRange: [250, 650], transparent: true, opacity: 0.9, emissive: "#ffcf8a", emissiveIntensity: 0.08 }));
  const capizMesh = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.06, 0.06, 0.007, 28)), capizMat, capiz.length);
  const rimGeo = keep(new THREE.TorusGeometry(0.061, 0.0055, 6, 32));
  rimGeo.rotateX(Math.PI / 2);
  const rimMesh = new THREE.InstancedMesh(rimGeo, keep(new THREE.MeshStandardMaterial({ color: "#d9b25e", metalness: 0.9, roughness: 0.3 })), capiz.length);
  capiz.forEach((o, i) => {
    q.setFromUnitVectors(up, o.out);
    m4.compose(o.pos, q, sc.setScalar(o.s));
    capizMesh.setMatrixAt(i, m4);
    rimMesh.setMatrixAt(i, m4);
  });
  group.add(capizMesh, rimMesh);
  const ballGeo = keep(new THREE.SphereGeometry(0.052, 20, 14));
  const capGeo = keep(new THREE.CylinderGeometry(0.014, 0.014, 0.022, 10));
  const capMat = keep(new THREE.MeshStandardMaterial({ color: "#d9b25e", metalness: 0.9, roughness: 0.3 }));
  const balls = (list: Orn[], mat: THREE.Material) => {
    const mesh = new THREE.InstancedMesh(ballGeo, mat, list.length);
    const caps = new THREE.InstancedMesh(capGeo, capMat, list.length);
    list.forEach((o, i) => {
      m4.compose(o.pos, q.identity(), sc.setScalar(o.s));
      mesh.setMatrixAt(i, m4);
      m4.compose(o.pos.clone().add(new THREE.Vector3(0, 0.055 * o.s, 0)), q.identity(), sc.setScalar(o.s));
      caps.setMatrixAt(i, m4);
    });
    group.add(mesh, caps);
  };
  balls(red, keep(new THREE.MeshPhysicalMaterial({ color: "#a3162a", roughness: 0.18, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08 })));
  balls(gold, keep(new THREE.MeshStandardMaterial({ color: "#e0b45c", roughness: 0.22, metalness: 1 })));

  // the lights: a spiral from the top tier down, on a fine wire
  const N = 104, turns = 5.2, y0 = TREE_TOP - 0.22, y1 = 0.52;
  const lightPos: THREE.Vector3[] = [];
  const wirePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 400; i++) {
    const s = i / 400;
    const y = y0 + (y1 - y0) * s;
    const th = s * turns * Math.PI * 2;
    const rad = surfaceRadius(y) + 0.03;
    wirePts.push(new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad));
  }
  const curve = new THREE.CatmullRomCurve3(wirePts);
  const lengths = curve.getSpacedPoints(N - 1);
  lengths.forEach((p) => lightPos.push(p.clone().multiplyScalar(1).setY(p.y - 0.008)));
  const wire = new THREE.Mesh(keep(new THREE.TubeGeometry(curve, 600, 0.0042, 4, false)), keep(new THREE.MeshStandardMaterial({ color: "#2a2217", roughness: 0.6, metalness: 0.3 })));
  group.add(wire);
  const bulbMat = keep(new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }));
  const bulbs = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(0.021, 10, 8)), bulbMat, N);
  lightPos.forEach((p, i) => {
    m4.compose(p, q.identity(), sc.setScalar(1));
    bulbs.setMatrixAt(i, m4);
    bulbs.setColorAt(i, new THREE.Color("#ffd98f"));
  });
  group.add(bulbs);
  const glowGeo = keep(new THREE.BufferGeometry());
  glowGeo.setAttribute("position", new THREE.Float32BufferAttribute(lightPos.flatMap((p) => [p.x, p.y, p.z]), 3));
  const glowCol = new Float32Array(N * 4);
  glowGeo.setAttribute("color", new THREE.BufferAttribute(glowCol, 4));
  const glowTex = kit.tex(glowCanvas(), false);
  const glowMat = keep(pointsGlowMaterial(glowTex, 0.27));
  const glows = new THREE.Points(glowGeo, glowMat);
  group.add(glows);
  const phase = Array.from({ length: N }, () => [r() * Math.PI * 2, 0.8 + r() * 1.8, 0.85 + r() * 0.3] as const);
  const bulbBase = new THREE.Color("#ffd98f");
  const tmp = new THREE.Color();
  const white = new THREE.Color("#fff6e0");
  /** lit: 0…1, how far up the string the lights have come on (bottom first); wave: where a bright
   *  shimmer is on its way up (0 bottom, 1 top), waveAmp how bright. */
  const twinkle = (t: number, still: boolean, lit = 1, wave = 0, waveAmp = 0) => {
    const front = lit * 1.25 - 0.12;
    for (let i = 0; i < N; i++) {
      const [ph, sp, warm] = phase[i];
      const u = 1 - i / (N - 1);
      const on = lit >= 1 ? 1 : Math.min(1, Math.max(0, (front - u) / 0.12)) ** 2;
      const w = waveAmp > 0 ? waveAmp * Math.exp(-(((u - wave) / 0.075) ** 2)) : 0;
      const b = still ? 0.92 : 0.7 + 0.3 * (0.5 + 0.5 * Math.sin(t * sp + ph)) ** 2;
      tmp.copy(bulbBase).multiplyScalar(0.1 + (0.45 + 0.75 * b) * on).lerp(white, Math.min(1, w) * 0.7).multiplyScalar(1 + w * 0.7);
      bulbs.setColorAt(i, tmp);
      glowCol[i * 4] = 1 + w * 0.6;
      glowCol[i * 4 + 1] = 0.74 * warm + w * 0.5;
      glowCol[i * 4 + 2] = 0.4 * warm + w * 0.35;
      glowCol[i * 4 + 3] = (0.38 + 0.6 * b) * on + Math.min(1, w);
    }
    bulbs.instanceColor!.needsUpdate = true;
    (glowGeo.getAttribute("color") as THREE.BufferAttribute).needsUpdate = true;
  };
  twinkle(0, true);

  // the parol
  const parol = new THREE.Group();
  parol.position.y = PAROL_Y;
  const R = 0.2;
  const starGeo = keep(new THREE.ExtrudeGeometry(starShape(R, R * 0.43), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 }));
  starGeo.translate(0, 0, -0.0175);
  const parolMap = kit.tex(parolCanvas(look.parol), false);
  parolMap.repeat.set(1 / (2 * R), 1 / (2 * R));
  parolMap.offset.set(0.5, 0.5);
  const pc = PAROL_COLORS[look.parol];
  const faceMat = keep(new THREE.MeshStandardMaterial({ map: parolMap, emissiveMap: parolMap, emissive: "#ffffff", emissiveIntensity: 1.15, roughness: 0.5, toneMapped: false }));
  const frameMat = keep(new THREE.MeshStandardMaterial({ color: pc.frame, roughness: 0.45, metalness: 0.5 }));
  parol.add(new THREE.Mesh(starGeo, [faceMat, frameMat]));
  const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(R * 1.22, 0.009, 8, 64)), frameMat);
  parol.add(ring);
  const tailMat = keep(
    new THREE.MeshStandardMaterial({ color: pc.tail, emissive: pc.tail, emissiveIntensity: 0.6, roughness: 0.7, side: THREE.DoubleSide, alphaMap: kit.tex(tailCanvas(), false), alphaTest: 0.5 }),
  );
  // a sunburst of short rays round the ring, long and short in turn
  const rays: number[] = [];
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2 + Math.PI / 20;
    const r0 = R * 1.3, r1 = R * (i % 2 ? 1.47 : 1.62), half = 0.032 / (i % 2 ? 1.4 : 1);
    const ax = Math.cos(ang), ay = Math.sin(ang), px = -ay, py = ax;
    rays.push(ax * r0 + px * half, ay * r0 + py * half, 0, ax * r0 - px * half, ay * r0 - py * half, 0, ax * r1, ay * r1, 0);
  }
  const rayGeo = keep(new THREE.BufferGeometry());
  rayGeo.setAttribute("position", new THREE.Float32BufferAttribute(rays, 3));
  rayGeo.computeVertexNormals();
  const rayMat = keep(new THREE.MeshStandardMaterial({ color: pc.tail, emissive: pc.tail, emissiveIntensity: 0.7, roughness: 0.6, side: THREE.DoubleSide }));
  parol.add(new THREE.Mesh(rayGeo, rayMat));
  // the two paper tails, from the two lower points, fringed at the end, hanging and splayed a little
  const tailGeo = keep(new THREE.PlaneGeometry(0.046, 0.32, 1, 14));
  {
    const p = tailGeo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) - 0.16; // hang from the top edge
      const s = -y / 0.32;
      p.setXYZ(i, p.getX(i) * (1 - 0.25 * s) + Math.sin(s * Math.PI * 1.5) * 0.012, y, 0.012 * Math.sin(s * Math.PI));
    }
    tailGeo.computeVertexNormals();
  }
  for (const side of [-1, 1]) {
    const pt = Math.PI / 2 + ((side < 0 ? 2 : 3) * 2 * Math.PI) / 5; // the two bottom points: 234° and 306°
    for (const k of [0, 1]) {
      const tail = new THREE.Mesh(tailGeo, tailMat);
      tail.position.set(Math.cos(pt) * R * 0.92 + side * k * 0.022, Math.sin(pt) * R * 0.92 + 0.01, 0.024 + k * 0.004);
      tail.rotation.z = side * (0.1 + k * 0.12);
      tail.scale.y = k ? 0.82 : 1;
      parol.add(tail);
    }
  }
  const halo = new THREE.Sprite(keep(glowMaterial(glowTex, pc.glow, 0.85)));
  halo.scale.setScalar(1.25);
  halo.position.z = -0.06;
  halo.renderOrder = 2;
  parol.add(halo);
  const halo2 = new THREE.Sprite(keep(glowMaterial(glowTex, pc.glow, 0.35)));
  halo2.scale.setScalar(2.6);
  halo2.position.z = -0.1;
  halo2.renderOrder = 2;
  parol.add(halo2);
  const parolLight = new THREE.PointLight(pc.glow, 2.2, 3.2, 1.6);
  parolLight.position.set(0, -0.15, 0.35);
  parol.add(parolLight);
  group.add(parol);
  const stem = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.009, 0.012, 0.2, 8)), frameMat);
  stem.position.y = TREE_TOP + 0.06;
  group.add(stem);

  /** The parol blooms: f 0 (rest) … 1 (full flare). */
  const flare = (f: number) => {
    halo.scale.setScalar(1.25 * (1 + 0.3 * f));
    (halo.material as THREE.SpriteMaterial).opacity = 0.85 * (1 + 0.6 * f);
    halo2.scale.setScalar(2.6 * (1 + 0.45 * f));
    (halo2.material as THREE.SpriteMaterial).opacity = 0.35 * (1 + 1.4 * f);
    parolLight.intensity = 2.2 * (1 + 1.2 * f);
    faceMat.emissiveIntensity = 1.15 * (1 + 0.45 * f);
  };

  return {
    group,
    parol,
    twinkle,
    flare,
    /** Points don't grow with a zoomed view window; the engine scales their glow with its zoom. */
    glowScale(z: number) {
      glowMat.size = 0.27 * z;
    },
    setLook(next: Look) {
      const felt = kit.tex(feltCanvas(next.tree));
      feltMat.map = felt;
      feltMat.needsUpdate = true;
      const pm = kit.tex(parolCanvas(next.parol), false);
      pm.repeat.copy(parolMap.repeat);
      pm.offset.copy(parolMap.offset);
      faceMat.map = pm;
      faceMat.emissiveMap = pm;
      faceMat.needsUpdate = true;
      const c = PAROL_COLORS[next.parol];
      frameMat.color.set(c.frame);
      tailMat.color.set(c.tail);
      tailMat.emissive.set(c.tail);
      rayMat.color.set(c.tail);
      rayMat.emissive.set(c.tail);
      (halo.material as THREE.SpriteMaterial).color.set(c.glow);
      (halo2.material as THREE.SpriteMaterial).color.set(c.glow);
      parolLight.color.set(c.glow);
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
