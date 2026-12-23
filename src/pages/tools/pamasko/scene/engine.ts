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
function fit(camera: THREE.PerspectiveCamera, aspect: number, margin: number) {
  camera.aspect = aspect;
  camera.fov = FOV;
  camera.updateProjectionMatrix();
  const dir = new THREE.Vector3(0, Math.sin(ELEVATION), Math.cos(ELEVATION));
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

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function createScene(canvas: HTMLCanvasElement, opts: { look: Look; gifts: SceneGift[]; onLost?: () => void; transparent?: boolean }): PamaskoScene {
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

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  const clock0 = performance.now();
  const now = () => (performance.now() - clock0) / 1000;

  // drag to turn
  let userYaw = 0, vel = 0, dragging = false, lastX = 0, lastT = 0, pointerId = -1;
  canvas.style.touchAction = "pan-y";
  const onDown = (e: PointerEvent) => {
    dragging = true;
    pointerId = e.pointerId;
    lastX = e.clientX;
    lastT = performance.now();
    vel = 0;
    wake();
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== pointerId) return;
    const w = canvas.clientWidth || 1;
    const dx = ((e.clientX - lastX) / w) * Math.PI * 1.4;
    const t = performance.now();
    vel = dx / Math.max(1, t - lastT);
    userYaw += dx;
    lastX = e.clientX;
    lastT = t;
    wake();
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    dragging = false;
    pointerId = -1;
    wake();
  };
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);

  // size
  let w = 0, h = 0;
  const resize = () => {
    const cw = Math.max(1, Math.round(canvas.clientWidth)), ch = Math.max(1, Math.round(canvas.clientHeight));
    if (cw === w && ch === h) return;
    w = cw;
    h = ch;
    renderer.setSize(w, h, false);
    // frame the tree in the lower part and keep empty sky above it, so the parol's glow fades out
    // well inside the canvas instead of being cut off by its top edge
    const pad = Math.round(h * TOP_SKY);
    camera.clearViewOffset();
    fit(camera, w / (h - pad), 0.05);
    if (pad) camera.setViewOffset(w, h - pad, 0, -pad, w, h);
    wake();
  };

  const pose = (t: number) => {
    const sway = reduced ? 0 : Math.sin((t * Math.PI * 2) / 22) * THREE.MathUtils.degToRad(18);
    turn.rotation.y = sway + userYaw;
    tree.parol.rotation.y = -turn.rotation.y; // the parol keeps facing us
    tree.twinkle(t, reduced);
    moveSparkles(t);
  };

  let raf = 0, visible = true, alive = true, frame = 0, needOnce = true;
  const loop = () => {
    raf = 0;
    if (!alive || !visible || document.hidden) return;
    const t = now();
    if (!dragging && Math.abs(vel) > 1e-5) {
      userYaw += vel * 16;
      vel *= 0.92;
    }
    const moving = gifts.tick(t);
    frame++;
    const skip = lowEnd && !dragging && !moving && frame % 2 === 1;
    if (!skip) {
      pose(t);
      renderer.render(scene, camera);
    }
    needOnce = false;
    if (!reduced || dragging || moving || Math.abs(vel) > 1e-5) raf = requestAnimationFrame(loop);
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
      wake();
    },
    renderStill(width, height, framing, padTop = 0, padBottom = 0) {
      const prevRatio = renderer.getPixelRatio();
      const t = now();
      const fullH = height + padTop + padBottom;
      renderer.setPixelRatio(1);
      renderer.setSize(width, fullH, false);
      camera.clearViewOffset();
      fit(camera, width / height, framing === "story" ? 0.03 : 0.07);
      if (padTop || padBottom) camera.setViewOffset(width, height, 0, -padTop, width, fullH);
      const yaw = turn.rotation.y;
      pose(t);
      // a still faces the front, a touch turned so the boxes read
      turn.rotation.y = THREE.MathUtils.degToRad(-8);
      tree.parol.rotation.y = -turn.rotation.y;
      const clear = renderer.getClearAlpha();
      renderer.setClearColor(0x000000, 0);
      renderer.render(scene, camera);
      if (padTop || padBottom) camera.clearViewOffset();
      const out = document.createElement("canvas");
      out.width = width;
      out.height = fullH;
      out.dataset.padTop = String(padTop);
      out.dataset.padBottom = String(padBottom);
      out.getContext("2d")!.drawImage(canvas, 0, 0, width, fullH);
      renderer.setClearColor(transparent ? 0x000000 : "#141a3a", transparent ? 0 : clear);
      turn.rotation.y = yaw;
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
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      tree.dispose();
      gifts.dispose();
      kit.dispose();
      [banigMat, edgeMat, floorMat, spMat].forEach((m) => m.dispose());
      [banigGeo, edgeGeo, floorGeo, spGeo].forEach((g) => g.dispose());
      envRT.dispose();
      renderer.dispose();
      tree = null as never;
    },
  };
}
