// One gift turning slowly, for the "choose your box" picker. Its own small renderer and kit.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { SceneGift } from "../looks";
import { DIMS, makeKit } from "./kit";
import { blobCanvas } from "./textures";

type Box = Omit<SceneGift, "seq">;

export function createGiftPreview(canvas: HTMLCanvasElement, gift: Box) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.7;
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight("#c8d2ff", "#3b2a1c", 0.8));
  const key = new THREE.DirectionalLight("#fff0d8", 2.2);
  key.position.set(1.5, 3, 2.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight("#8aa2ff", 1.2);
  rim.position.set(-2, 1.5, -2);
  scene.add(rim);

  const kit = makeKit(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const spin = new THREE.Group();
  scene.add(spin);
  const blobMat = new THREE.MeshBasicMaterial({ map: kit.tex(blobCanvas(), false), transparent: true, depthWrite: false, opacity: 0.6 });
  const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const blob = new THREE.Mesh(blobGeo, blobMat);
  scene.add(blob);
  let box: THREE.Mesh | null = null, rib: THREE.Mesh | null = null;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 20);

  const set = (g: Box) => {
    if (box) spin.remove(box);
    if (rib) spin.remove(rib);
    box = new THREE.Mesh(kit.boxGeo[g.shape], kit.wrapMats[g.wrap]);
    rib = new THREE.Mesh(kit.ribbonGeo[g.shape], kit.ribbonMats[g.ribbon]);
    spin.add(box, rib);
    const [w, h, d] = DIMS[g.shape];
    blob.scale.set(w * 1.8, 1, d * 1.8);
    const size = Math.max(w, h * 1.25, d);
    camera.position.set(0, h * 0.5 + size * 0.95, size * 2.75);
    camera.lookAt(0, h * 0.52, 0);
    wake();
  };

  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0, alive = true, visible = true, w = 0, h = 0;
  const t0 = performance.now();
  const resize = () => {
    const cw = Math.max(1, Math.round(canvas.clientWidth)), ch = Math.max(1, Math.round(canvas.clientHeight));
    if (cw === w && ch === h) return;
    w = cw;
    h = ch;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const loop = () => {
    raf = 0;
    if (!alive || !visible || document.hidden) return;
    resize();
    spin.rotation.y = reduced ? 0.6 : 0.6 + ((performance.now() - t0) / 1000) * 0.7;
    renderer.render(scene, camera);
    if (!reduced) raf = requestAnimationFrame(loop);
  };
  function wake() {
    if (!raf && alive) raf = requestAnimationFrame(loop);
  }
  const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => {
    visible = es.some((e) => e.isIntersecting);
    if (visible) wake();
  }) : null;
  io?.observe(canvas);
  const onVis = () => !document.hidden && wake();
  document.addEventListener("visibilitychange", onVis);
  set(gift);

  return {
    set,
    dispose() {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      kit.dispose();
      blobMat.dispose();
      blobGeo.dispose();
      envRT.dispose();
      renderer.dispose();
    },
  };
}

/** Each gift as a still picture (transparent, size × size), for the Christmas recap video. One renderer for all. */
export function giftStills(gifts: Box[], size = 720): HTMLCanvasElement[] {
  const gl = document.createElement("canvas");
  gl.width = gl.height = size;
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.75;
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight("#fff6e8", "#b9a58a", 0.9));
  const key = new THREE.DirectionalLight("#fff0d8", 2.4);
  key.position.set(1.5, 3, 2.5);
  scene.add(key);
  const kit = makeKit(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 20);
  const out = gifts.map((g) => {
    const box = new THREE.Mesh(kit.boxGeo[g.shape], kit.wrapMats[g.wrap]);
    const rib = new THREE.Mesh(kit.ribbonGeo[g.shape], kit.ribbonMats[g.ribbon]);
    const spin = new THREE.Group();
    spin.add(box, rib);
    spin.rotation.y = 0.62;
    scene.add(spin);
    const [w, h, d] = DIMS[g.shape];
    const sz = Math.max(w, h * 1.25, d);
    camera.position.set(0, h * 0.5 + sz * 0.9, sz * 2.6);
    camera.lookAt(0, h * 0.5, 0);
    renderer.render(scene, camera);
    const c = document.createElement("canvas");
    c.width = c.height = size;
    c.getContext("2d")!.drawImage(gl, 0, 0);
    scene.remove(spin);
    return c;
  });
  kit.dispose();
  envRT.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}
