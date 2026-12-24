// Pamasko's 3D tree for phones: the tree (./tree), its gifts (./gifts) on a round banig, drifting
// gold sparkles, all on a transparent canvas over the page's night sky.
//
// Cheap on purpose (Messenger and Instagram's in-app browsers on mid Android phones): no shadow
// maps (the banig carries the tree's shadow, each gift a soft blob), one small PMREM room for
// reflections, the pixel ratio capped, and nothing drawn while the canvas is off screen or the
// tab hidden. Low-end phones draw every other frame unless someone is dragging.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Look, SceneGift } from "../looks";
import { buildGifts, MAT_RADIUS, MAT_TOP } from "./gifts";
import { makeKit } from "./kit";
import { banigCanvas, blobCanvas, rng, sparkleCanvas } from "./textures";
import { buildTree, PAROL_REACH, PAROL_Y, pointsGlowMaterial } from "./tree";

export interface PamaskoScene {
  setLook(look: Look): void;
  setGifts(gifts: SceneGift[]): void;
  dropGift(gift: SceneGift): void;
  /** A bright wave up the lights and the parol blooming (a tap does this too). */
  shimmer(): void;
  /** padTop: extra sky above the framed area (px) so the parol's glow fades out instead of being cut;
   *  the canvas is then height + padTop tall, and carries data-pad-top. */
  renderStill(width: number, height: number, framing: "story" | "square" | "wide", padTop?: number, padBottom?: number): HTMLCanvasElement;
  dispose(): void;
}

const FOV = 30;
/** The share of the live canvas's height kept as sky above the framed tree. */
const TOP_SKY = 0.16;
const ELEVATION = THREE.MathUtils.degToRad(15);
/** What the camera keeps in frame: the banig and everything on it, up to the parol's tails. */
const CONTENT = new THREE.Box3(new THREE.Vector3(-MAT_RADIUS, -0.02, -MAT_RADIUS), new THREE.Vector3(MAT_RADIUS, PAROL_Y + PAROL_REACH, MAT_RADIUS));
const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? CONTENT.max.x : CONTENT.min.x, i & 2 ? CONTENT.max.y : CONTENT.min.y, i & 4 ? CONTENT.max.z : CONTENT.min.z));
// the banig's rim, so the round edge (not the box's corners) decides the width
const RIM = Array.from({ length: 48 }, (_, i) => {
  const a = (i / 48) * Math.PI * 2;
  return new THREE.Vector3(Math.cos(a) * MAT_RADIUS, 0, Math.sin(a) * MAT_RADIUS);
});
const FIT_POINTS = [...RIM, ...CORNERS.filter((c) => c.y > 1).map((c) => new THREE.Vector3(0, c.y, 0)), new THREE.Vector3(0.45, PAROL_Y, 0), new THREE.Vector3(-0.45, PAROL_Y, 0)];

/** Waits, without blocking the page, for the shaders of everything in `scene` to finish compiling
 *  (KHR_parallel_shader_compile where the GPU has it). The same as three's compileAsync, except that
 *  it stops checking once `alive()` turns false: three's own check keeps polling after the scene is
 *  disposed or the context is lost, then throws reading `isReady` of a material whose program is gone. */
function compileInBackground(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, alive: () => boolean): Promise<void> {
  const pending = renderer.compile(scene, camera);
  return new Promise((resolve) => {
    const check = () => {
      if (!alive()) return resolve();
      for (const material of pending) {
        const program = (renderer.properties.get(material) as { currentProgram?: { isReady(): boolean } }).currentProgram;
        if (!program || program.isReady()) pending.delete(material);
      }
      if (pending.size === 0) resolve();
      else window.setTimeout(check, 10);
    };
    if (renderer.extensions.has("KHR_parallel_shader_compile")) check();
    else window.setTimeout(check, 10);
  });
}

/** Places the camera so the tree and banig fill the frame, `margin` (0…1 of the half-frame) free. */
function fit(camera: THREE.PerspectiveCamera, aspect: number, margin: number, elevation = ELEVATION) {
  camera.aspect = aspect;
  camera.fov = FOV;
  camera.updateProjectionMatrix();
  const dir = new THREE.Vector3(0, Math.sin(elevation), Math.cos(elevation));
  let target = new THREE.Vector3(0, 1.25, 0);
  const v = new THREE.Vector3();
  const extent = (dist: number) => {
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    let minX = 1, maxX = -1, minY = 1, maxY = -1;
    for (const p of FIT_POINTS) {
      v.copy(p).project(camera);
      minX = Math.min(minX, v.x);
      maxX = Math.max(maxX, v.x);
      minY = Math.min(minY, v.y);
      maxY = Math.max(maxY, v.y);
    }
    return { minX, maxX, minY, maxY };
  };
  for (let pass = 0; pass < 2; pass++) {
    let lo = 2, hi = 60;
    for (let i = 0; i < 28; i++) {
      const mid = (lo + hi) / 2;
      const e = extent(mid);
      const over = Math.max(e.maxX, -e.minX, (e.maxY - e.minY) / 2) > 1 - margin;
      if (over) lo = mid;
      else hi = mid;
    }
    const e = extent(hi);
    // centre vertically: move the target along the camera's up by the frame offset
    const off = (e.maxY + e.minY) / 2;
    const dist = hi;
    const halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * dist;
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    target = target.clone().addScaledVector(up, off * halfH);
    extent(dist);
  }
}

/** A soft round flake of gold foil (coloured per flake). */
function foilCanvas() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.9)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return c;
}

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function createScene(canvas: HTMLCanvasElement, opts: { look: Look; gifts: SceneGift[]; onLost?: () => void; transparent?: boolean; /** turn, tilt, pinch to zoom, two fingers to pan (the page then scrolls from elsewhere) */ interactive?: boolean; /** px at the canvas's foot kept clear of the tree (where the page's panel overlaps and the canvas fades) */ padBottom?: number }): PamaskoScene {
  const transparent = opts.transparent ?? true;
  const lowEnd = (navigator.hardwareConcurrency ?? 8) <= 4;
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: transparent, preserveDrawingBuffer: false, powerPreference: "default" });
  const dprCap = lowEnd ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  if (transparent) renderer.setClearColor(0x000000, 0);
  else renderer.setClearColor("#141a3a", 1);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  // the reflections' room: smaller on slow phones (it's soft light, the size barely shows)
  const envRT = pmrem.fromScene(room, 0.04, 0.1, 100, { size: lowEnd ? 128 : 256 });
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.55;
  room.dispose?.();
  pmrem.dispose();

  // night light: a warm key from the front, a cool moonlit rim from behind, a warm bounce off the banig
  scene.add(new THREE.HemisphereLight("#b9c6ff", "#3b2a1c", 0.7));
  const key = new THREE.DirectionalLight("#fff0d8", 2.1);
  key.position.set(2.2, 4.2, 4.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight("#8aa2ff", 1.6);
  rim.position.set(-3.5, 3, -4);
  scene.add(rim);
  const bounce = new THREE.PointLight("#ffb25e", 2.4, 4.5, 1.4);
  bounce.position.set(0, 0.5, 1.9);
  scene.add(bounce);

  const kit = makeKit(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const world = new THREE.Group();
  scene.add(world);

  // the banig, its woven rim, and a soft shadow under it (on the night sky itself)
  const banigTex = kit.tex(banigCanvas(), false);
  const banigMat = new THREE.MeshStandardMaterial({ map: banigTex, roughness: 0.88, metalness: 0 });
  const banigGeo = new THREE.CircleGeometry(MAT_RADIUS, 96).rotateX(-Math.PI / 2);
  const banig = new THREE.Mesh(banigGeo, banigMat);
  banig.position.y = MAT_TOP;
  const edgeGeo = new THREE.CylinderGeometry(MAT_RADIUS, MAT_RADIUS * 1.006, MAT_TOP, 96, 1, true).translate(0, MAT_TOP / 2, 0);
  const edgeMat = new THREE.MeshStandardMaterial({ color: "#8a6236", roughness: 0.9 });
  const edge = new THREE.Mesh(edgeGeo, edgeMat);
  const floorTex = kit.tex(blobCanvas(), false);
  const floorMat = new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, depthWrite: false, opacity: transparent ? 0.2 : 0.55, color: "#2a2416" });
  const floorGeo = new THREE.PlaneGeometry(MAT_RADIUS * (transparent ? 2.5 : 3.1), MAT_RADIUS * (transparent ? 2.5 : 3.1)).rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -0.01;
  floor.renderOrder = -1;
  world.add(floor);

  // the tree turns (sway and drag); the banig and gifts turn with it
  const turn = new THREE.Group();
  world.add(turn);
  turn.add(banig, edge);
  let tree = buildTree(kit, opts.look);
  turn.add(tree.group);
  const gifts = buildGifts(kit);
  turn.add(gifts.group);

  // drifting gold sparkles
  const SP = 64;
  const r = rng(77);
  const spPos = new Float32Array(SP * 3), spCol = new Float32Array(SP * 4);
  const spSeed = Array.from({ length: SP }, () => ({ a: r() * Math.PI * 2, rad: 0.5 + r() * 1.9, y: r() * 3.4, sp: 0.04 + r() * 0.08, ph: r() * 6.28, tw: 1 + r() * 2.5 }));
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute("color", new THREE.BufferAttribute(spCol, 4));
  const spTex = kit.tex(sparkleCanvas(), false);
  const spMat = pointsGlowMaterial(spTex, 0.085);
  const sparkles = new THREE.Points(spGeo, spMat);
  sparkles.frustumCulled = false;
  world.add(sparkles);
  const moveSparkles = (t: number) => {
    spSeed.forEach((s, i) => {
      const y = (s.y + (reduced ? 0 : t * s.sp)) % 3.5;
      const a = s.a + (reduced ? 0 : t * 0.03);
      spPos[i * 3] = Math.cos(a) * s.rad + Math.sin(t * 0.3 + s.ph) * 0.05;
      spPos[i * 3 + 1] = y;
      spPos[i * 3 + 2] = Math.sin(a) * s.rad;
      const fade = Math.min(1, y / 0.4, (3.5 - y) / 0.6);
      const tw = reduced ? 0.7 : 0.35 + 0.65 * Math.max(0, Math.sin(t * s.tw + s.ph));
      spCol[i * 4] = 1;
      spCol[i * 4 + 1] = 0.82;
      spCol[i * 4 + 2] = 0.5;
      spCol[i * 4 + 3] = fade * tw * 0.9;
    });
    spGeo.getAttribute("position").needsUpdate = true;
    spGeo.getAttribute("color").needsUpdate = true;
  };

  // gold glitter: flakes drifting down that catch the light as they turn, and a burst from the
  // parol when someone taps the tree (normal blending, so it reads on the white page)
  const FALL = lowEnd ? 34 : 56, BURST = 44, FN = FALL + BURST;
  const fPos = new Float32Array(FN * 3), fCol = new Float32Array(FN * 4);
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
  fGeo.setAttribute("color", new THREE.BufferAttribute(fCol, 4));
  const fTex = kit.tex(foilCanvas(), false);
  const fMat = new THREE.PointsMaterial({ map: fTex, size: 0.15, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
  const foil = new THREE.Points(fGeo, fMat);
  foil.frustumCulled = false;
  world.add(foil);
  const fr = rng(1225);
  const flakes = Array.from({ length: FALL }, () => ({ a: fr() * Math.PI * 2, rad: 0.4 + Math.sqrt(fr()) * 2.5, y: fr() * 4.6, sp: 0.1 + fr() * 0.13, sway: 0.04 + fr() * 0.08, ph: fr() * 6.28, spin: 1.2 + fr() * 2.6 }));
  const burst = Array.from({ length: BURST }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t0: -99, life: 1, spin: 2 + fr() * 4, ph: fr() * 6.28 }));
  // linear colours (the renderer outputs sRGB): deep gold in shadow, pale gold catching the light
  const DARK = [0.46, 0.27, 0.06], BRIGHT = [1, 0.88, 0.6];
  const shade = (i: number, k: number, alpha: number) => {
    fCol[i * 4] = DARK[0] + (BRIGHT[0] - DARK[0]) * k;
    fCol[i * 4 + 1] = DARK[1] + (BRIGHT[1] - DARK[1]) * k;
    fCol[i * 4 + 2] = DARK[2] + (BRIGHT[2] - DARK[2]) * k;
    fCol[i * 4 + 3] = alpha;
  };
  const moveFoil = (t: number) => {
    flakes.forEach((f, i) => {
      if (reduced) return shade(i, 0, 0);
      const y = 4.4 - ((f.y + t * f.sp) % 4.6);
      const ang = f.a + t * 0.02;
      fPos[i * 3] = Math.cos(ang) * f.rad + Math.sin(t * 0.7 + f.ph) * f.sway;
      fPos[i * 3 + 1] = y;
      fPos[i * 3 + 2] = Math.sin(ang) * f.rad;
      const fade = Math.max(0, Math.min(1, (4.4 - y) / 0.6, (y + 0.2) / 0.5));
      const k = Math.abs(Math.sin(t * f.spin + f.ph)) ** 3;
      shade(i, k, fade * (0.5 + 0.45 * k));
    });
    let any = false;
    burst.forEach((b, j) => {
      const i = FALL + j;
      const age = t - b.t0;
      if (age < 0 || age > b.life) return shade(i, 0, 0);
      any = true;
      const e = (1 - Math.exp(-2.4 * age)) / 2.4;
      fPos[i * 3] = b.p.x + b.v.x * e;
      fPos[i * 3 + 1] = b.p.y + b.v.y * e - 0.3 * age * age;
      fPos[i * 3 + 2] = b.p.z + b.v.z * e;
      const k = Math.abs(Math.sin(age * b.spin * 3 + b.ph)) ** 2;
      shade(i, 0.45 + 0.55 * k, (1 - age / b.life) ** 1.4);
    });
    fGeo.getAttribute("position").needsUpdate = true;
    fGeo.getAttribute("color").needsUpdate = true;
    return any;
  };
  const parolAt = new THREE.Vector3();
  const emit = (t: number) => {
    tree.parol.getWorldPosition(parolAt);
    for (const b of burst) {
      const th = Math.random() * Math.PI * 2, z = Math.random() * 2 - 1, rr = Math.sqrt(1 - z * z), sp = 0.8 + Math.random() * 1.3;
      b.p.copy(parolAt);
      b.v.set(Math.cos(th) * rr * sp, z * sp * 0.8 + 0.5, Math.sin(th) * rr * sp);
      b.t0 = t + Math.random() * 0.08;
      b.life = 1.1 + Math.random() * 1.1;
    }
  };

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  const clock0 = performance.now();
  const now = () => (performance.now() - clock0) / 1000;

  // the lights: on the first frame they come on from the bottom up and the parol blooms; then a
  // soft shimmer runs up them now and then; a tap sends a bright one and a burst of glitter
  let introAt = -1, waveAt = -99, waveAmp = 0, flareAt = -99, burstAt = -1, nextAuto = 12;
  const startWave = (amp: number, withBurst: boolean, delay = 0) => {
    const t = now() + delay;
    if (t - waveAt < 0.6 && amp <= waveAmp) return;
    waveAt = t;
    waveAmp = amp;
    flareAt = t + 0.95;
    if (withBurst && !reduced) burstAt = flareAt - 0.05;
    wake();
  };
  const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const flareOf = (t: number) => {
    const a = t - flareAt;
    return a < 0 ? 0 : Math.min(1, a * 10) * Math.exp(-a * 2);
  };

  // touch. Every tree: drag sideways to turn it, tap to make it shimmer; one finger up/down scrolls
  // the page as anywhere else. The page's own tree (interactive) also pinches to zoom (ctrl/⌘ +
  // wheel on a computer), tilts with two fingers up/down (with the mouse: drag up/down), pans with
  // two fingers once zoomed in, and double-tap zooms in or back.
  const interactive = !!opts.interactive;
  const MIN_PITCH = THREE.MathUtils.degToRad(2), MAX_PITCH = THREE.MathUtils.degToRad(50);
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  let userYaw = 0, vel = 0, dragging = false;
  let pitch = ELEVATION, pitchGoal = ELEVATION, zoom = 1, zoomGoal = 1, panX = 0, panY = 0, panGoalX = 0, panGoalY = 0;
  const pointers = new Map<number, { x: number; y: number }>();
  let lastX = 0, lastY = 0, lastT = 0, pinchD = 0, midX = 0, midY = 0, downAt = 0, moved = 0, lastTap = 0, lastTapX = 0, lastTapY = 0;
  canvas.style.touchAction = "pan-y";
  const fromCentre = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    const k = canvas.clientWidth / Math.max(1, r.width); // the backdrop is scaled while the page scrolls
    return [(x - r.left - r.width / 2) * k, (y - r.top - r.height / 2) * k] as const;
  };
  const clampPan = (z: number, x: number, y: number) => {
    const mx = Math.max(0, (z - 1) * w * 0.5), my = Math.max(0, (z - 1) * h * 0.5);
    return [clamp(x, -mx, mx), clamp(y, -my, my)] as const;
  };
  /** Zoom to z1, keeping what's under (fx, fy) (px from the canvas's centre) where it is. */
  const zoomAbout = (z1: number, fx: number, fy: number) => {
    const r = z1 / zoom;
    panX = panX * r - fx * (r - 1);
    panY = panY * r - fy * (r - 1);
    zoom = z1;
  };
  const settle = () => {
    zoomGoal = clamp(zoom, 1, 4);
    [panGoalX, panGoalY] = clampPan(zoomGoal, (panX * zoomGoal) / zoom, (panY * zoomGoal) / zoom);
    pitchGoal = pitch;
  };
  const two = () => {
    const [a, b] = [...pointers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const onDown = (e: PointerEvent) => {
    if (pointers.size >= 2 || (e.pointerType === "mouse" && e.button !== 0)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    vel = 0;
    if (pointers.size === 1) {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = downAt = performance.now();
      moved = 0;
    } else {
      const p = two();
      pinchD = p.d;
      midX = p.x;
      midY = p.y;
      moved = 99;
    }
    wake();
  };
  const onMove = (e: PointerEvent) => {
    const pt = pointers.get(e.pointerId);
    if (!pt) return;
    pt.x = e.clientX;
    pt.y = e.clientY;
    if (pointers.size >= 2) {
      if (!interactive) return;
      const p = two();
      const [fx, fy] = fromCentre(p.x, p.y);
      const k = canvas.clientWidth / Math.max(1, canvas.getBoundingClientRect().width);
      // not zoomed in there's nothing to pan to: two fingers up/down tilt the tree instead
      if (zoom < 1.15) pitchGoal = pitch = clamp(pitch + ((p.y - midY) / (canvas.clientHeight || 1)) * 1.5, MIN_PITCH, MAX_PITCH);
      else panY += (p.y - midY) * k;
      panX += (p.x - midX) * k;
      zoomAbout(clamp(zoom * (p.d / Math.max(1, pinchD)), 0.8, 4.6), fx, fy);
      pinchD = p.d;
      midX = p.x;
      midY = p.y;
      zoomGoal = zoom;
      panGoalX = panX;
      panGoalY = panY;
      wake();
      return;
    }
    if (!dragging) return;
    const cw = canvas.clientWidth || 1, ch = canvas.clientHeight || 1;
    const dx = ((e.clientX - lastX) / cw) * Math.PI * 1.4;
    const t = performance.now();
    vel = dx / Math.max(1, t - lastT);
    userYaw += dx;
    // a finger's up/down is the page's scroll (touch-action: pan-y); the mouse's tilts
    if (interactive && e.pointerType === "mouse") pitchGoal = pitch = clamp(pitch + ((e.clientY - lastY) / ch) * 1.5, MIN_PITCH, MAX_PITCH);
    moved += Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY);
    lastX = e.clientX;
    lastY = e.clientY;
    lastT = t;
    wake();
  };
  const onUp = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size === 1) {
      // a pinch became a drag: carry on from the finger still down
      const [p] = [...pointers.values()];
      lastX = p.x;
      lastY = p.y;
      lastT = performance.now();
      vel = 0;
    } else if (pointers.size === 0) {
      dragging = false;
      if (interactive) settle();
      const tNow = performance.now();
      if (e.type === "pointerup" && moved < 10 && tNow - downAt < 350) {
        vel = 0;
        if (interactive && tNow - lastTap < 330 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 40) {
          lastTap = 0;
          if (zoomGoal > 1.05 || Math.abs(pitchGoal - ELEVATION) > 0.03) {
            zoomGoal = 1;
            panGoalX = panGoalY = 0;
            pitchGoal = ELEVATION;
          } else {
            const [fx, fy] = fromCentre(e.clientX, e.clientY);
            zoomGoal = 2.2;
            [panGoalX, panGoalY] = clampPan(2.2, -fx * 1.2, -fy * 1.2);
          }
        } else {
          lastTap = tNow;
          lastTapX = e.clientX;
          lastTapY = e.clientY;
          startWave(1, true);
        }
      }
    }
    wake();
  };
  const onWheel = (e: WheelEvent) => {
    if (!interactive || !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    const [fx, fy] = fromCentre(e.clientX, e.clientY);
    zoomAbout(clamp(zoom * Math.exp(-e.deltaY * 0.01), 1, 4), fx, fy);
    [panX, panY] = clampPan(zoom, panX, panY);
    zoomGoal = zoom;
    panGoalX = panX;
    panGoalY = panY;
    wake();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  // two fingers on the tree are the tree's, never the page's scroll or zoom (pan-y alone can't say so)
  const onTouch = (e: TouchEvent) => {
    if (interactive && e.touches.length >= 2 && e.cancelable) e.preventDefault();
  };
  const onGesture = (e: Event) => interactive && e.preventDefault(); // iOS page pinch-zoom
  canvas.addEventListener("touchstart", onTouch, { passive: false });
  canvas.addEventListener("touchmove", onTouch, { passive: false });
  canvas.addEventListener("gesturestart", onGesture);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  /** Eases zoom, pan and tilt to where they're going (after a pinch lets go, or a double-tap). */
  const ease = (dt: number) => {
    if (pointers.size) return false;
    const k = 1 - Math.exp(-dt * 11);
    let busy = false;
    const step = (cur: number, goal: number, eps: number) => {
      if (Math.abs(goal - cur) < eps) return goal;
      busy = true;
      return cur + (goal - cur) * k;
    };
    zoom = step(zoom, zoomGoal, 1e-3);
    panX = step(panX, panGoalX, 0.2);
    panY = step(panY, panGoalY, 0.2);
    pitch = step(pitch, pitchGoal, 1e-3);
    return busy;
  };

  // size, framing and the view (the top sky pad, then zoom and pan as a window on the frame)
  let w = 0, h = 0, framedPitch = NaN, framedPad = -1;
  const foot = Math.max(0, opts.padBottom ?? 0);
  const view = () => {
    const pad = Math.round(h * TOP_SKY);
    const below = Math.min(foot, Math.round(h * 0.2));
    if (!(Math.abs(pitch - framedPitch) < 0.002) || pad !== framedPad) {
      camera.clearViewOffset();
      fit(camera, w / (h - pad - below), foot ? 0.08 : 0.05, pitch);
      framedPitch = pitch;
      framedPad = pad;
    }
    // points (glows, sparkles, glitter) are sized by the canvas, not the view window: grow them with it
    spMat.size = 0.085 * zoom;
    fMat.size = 0.15 * zoom;
    tree.glowScale(zoom);
    const cx = w / 2 - panX / zoom, cy = -pad + h / 2 - panY / zoom;
    camera.setViewOffset(w, h - pad - below, cx - w / (2 * zoom), cy - h / (2 * zoom), w / zoom, h / zoom);
  };
  const resize = () => {
    const cw = Math.max(1, Math.round(canvas.clientWidth)), ch = Math.max(1, Math.round(canvas.clientHeight));
    if (cw === w && ch === h) return;
    w = cw;
    h = ch;
    renderer.setSize(w, h, false);
    // frame the tree in the lower part and keep empty sky above it, so the parol's glow fades out
    // well inside the canvas instead of being cut off by its top edge
    framedPitch = NaN;
    view();
    wake();
  };

  tree.parol.rotation.order = "YXZ";
  const pose = (t: number) => {
    const sway = reduced ? 0 : Math.sin((t * Math.PI * 2) / 22) * THREE.MathUtils.degToRad(18);
    turn.rotation.y = sway + userYaw;
    tree.parol.rotation.y = -turn.rotation.y; // the parol keeps facing us
    tree.parol.rotation.x = -(pitch - ELEVATION) * 0.8;
    const lit = introAt < 0 ? 0 : reduced ? 1 : smooth((t - introAt) / 1.9);
    const age = t - waveAt;
    const on = age >= 0 && age < 1.35;
    const wave = on ? smooth(age / 1.1) * 1.2 - 0.08 : 0;
    const amp = on ? waveAmp * Math.min(1, age * 8) * (age > 1.1 ? 1 - (age - 1.1) / 0.25 : 1) : 0;
    tree.twinkle(t, reduced, lit, wave, amp);
    tree.flare(reduced ? 0 : flareOf(t));
    moveSparkles(t);
    return moveFoil(t);
  };

  let raf = 0, visible = true, alive = true, frame = 0, needOnce = true, last = 0;
  const loop = () => {
    raf = 0;
    if (!alive || !visible || document.hidden) return;
    const t = now();
    const dt = Math.min(0.05, last ? t - last : 1 / 60);
    last = t;
    if (introAt < 0) {
      introAt = t + 0.15;
      flareAt = introAt + 1.75;
      burstAt = reduced ? -1 : flareAt - 0.05;
      nextAuto = introAt + 12;
    }
    if (!dragging && Math.abs(vel) > 1e-5) {
      userYaw += vel * 16;
      vel *= 0.92;
    }
    if (!reduced && t > nextAuto) {
      startWave(0.55, false);
      nextAuto = t + 11 + Math.random() * 5;
    }
    if (burstAt > 0 && t >= burstAt) {
      burstAt = -1;
      emit(t);
    }
    const easing = ease(dt);
    view();
    const moving = gifts.tick(t);
    const fx = t - waveAt < 3.4 || t - introAt < 3.5 || burstAt > 0;
    frame++;
    let bursting = false;
    const skip = lowEnd && !dragging && !moving && !easing && frame % 2 === 1;
    if (!skip) {
      bursting = pose(t);
      renderer.render(scene, camera);
    }
    needOnce = false;
    if (!reduced || dragging || pointers.size || moving || easing || fx || bursting || Math.abs(vel) > 1e-5) raf = requestAnimationFrame(loop);
  };
  function wake() {
    if (!raf && alive) raf = requestAnimationFrame(loop);
  }

  const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => {
    visible = es.some((e) => e.isIntersecting);
    if (visible) wake();
  }) : null;
  io?.observe(canvas);
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  ro?.observe(canvas);
  const onVis = () => !document.hidden && wake();
  document.addEventListener("visibilitychange", onVis);
  const onLost = (e: Event) => {
    e.preventDefault();
    alive = false;
    opts.onLost?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  gifts.set(opts.gifts, now());
  resize();
  // shaders compile in the background where the GPU allows it (KHR_parallel_shader_compile),
  // so the first frame doesn't freeze the page; then the first frame
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    if (needOnce) wake();
  };
  compileInBackground(renderer, scene, camera, () => alive).then(start, start);
  window.setTimeout(start, 1500); // never wait longer than that

  return {
    setLook(look) {
      tree.setLook(look);
      wake();
    },
    setGifts(list) {
      gifts.set(list, now());
      wake();
    },
    dropGift(gift) {
      gifts.drop(gift, now());
      startWave(1, true, 0.9); // once it has landed
    },
    shimmer() {
      startWave(1, true);
    },
    renderStill(width, height, framing, padTop = 0, padBottom = 0) {
      const prevRatio = renderer.getPixelRatio();
      const t = now();
      const fullH = height + padTop + padBottom;
      // drawn at twice the size and scaled down, so the edges, lights and ribbons come out clean
      renderer.setPixelRatio(2);
      renderer.setSize(width, fullH, false);
      camera.clearViewOffset();
      fit(camera, width / height, framing === "story" ? 0.03 : 0.07);
      if (padTop || padBottom) camera.setViewOffset(width, height, 0, -padTop, width, fullH);
      const yaw = turn.rotation.y;
      pose(t);
      // a still faces the front, a touch turned so the boxes read, every light on and no glitter
      turn.rotation.y = THREE.MathUtils.degToRad(-8);
      tree.parol.rotation.y = -turn.rotation.y;
      tree.parol.rotation.x = 0;
      tree.twinkle(t, false);
      tree.flare(0);
      foil.visible = false;
      spMat.size = 0.085;
      tree.glowScale(1);
      const clear = renderer.getClearAlpha();
      renderer.setClearColor(0x000000, 0);
      renderer.render(scene, camera);
      if (padTop || padBottom) camera.clearViewOffset();
      const out = document.createElement("canvas");
      out.width = width;
      out.height = fullH;
      out.dataset.padTop = String(padTop);
      out.dataset.padBottom = String(padBottom);
      const og = out.getContext("2d")!;
      og.imageSmoothingQuality = "high";
      og.drawImage(canvas, 0, 0, width, fullH);
      renderer.setClearColor(transparent ? 0x000000 : "#141a3a", transparent ? 0 : clear);
      turn.rotation.y = yaw;
      foil.visible = true;
      renderer.setPixelRatio(prevRatio);
      w = 0;
      h = 0;
      resize();
      pose(t);
      renderer.render(scene, camera);
      return out;
    },
    dispose() {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      ro?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("touchstart", onTouch);
      canvas.removeEventListener("touchmove", onTouch);
      canvas.removeEventListener("gesturestart", onGesture);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      tree.dispose();
      gifts.dispose();
      kit.dispose();
      [banigMat, edgeMat, floorMat, spMat, fMat].forEach((m) => m.dispose());
      [banigGeo, edgeGeo, floorGeo, spGeo, fGeo].forEach((g) => g.dispose());
      envRT.dispose();
      renderer.dispose();
      tree = null as never;
    },
  };
}
