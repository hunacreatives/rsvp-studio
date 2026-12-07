// Mesa 3D renderer: the plan as a photographed 1:50 model. Desktop only (phones keep the 2D plan).
//
// Lighting is precomputed once per plan (shadows.ts): one softbox key, a studio dome and a bounce
// card, baked into banks of depth maps every material reads, so the model lights the same whether
// the camera moves or rests. While the viewer drags, each frame is one MSAA render at ~70%
// resolution; once they stop, full-resolution samples accumulate for clean edges and real depth of
// field. Tone mapping is AgX (picked Dec 7 2026), applied once on the averaged image.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import type { Chart } from "../model";
import { buildChart, FLOOR_Z, TABLE_H, type Built } from "./build";
import { buildAtlas, loadFonts, plateText, type Atlas } from "./atlas";
import { makeMaterials, setAtlas, type Mats } from "./materials";
import { ShadowBank, type LightSample } from "./shadows";
import { quad } from "./geo";
import { haloFoot, haloMaterial, liftFoot, type Foot } from "./halo";

const MM = 0.001;
/** model frame (x east, y north, z up; metres) -> three world (y up) */
const W3 = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y);
const LOOK = { maxSamples: 256, moveScale: 0.7 };
/** a picked-up table rises 2 mm (10 cm of room) */
const LIFT_MM = 2;
/** the outline: Mesa yellow for tables you can move, warm grey for locked ones (display sRGB) */
const HALO = { free: new THREE.Vector3(1, 0.784, 0), fixed: new THREE.Vector3(0.48, 0.45, 0.4) };
/** the first-visit nudge, ms: pulse, lift, slide over, hold, slide back, set down, end */
const DEMO = { lift: 1600, out: 1900, hold: 2700, back: 3100, drop: 3900, end: 4200, slide: 6 };
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Light presets, both white light (no coloured gels): the studio softbox by day, and a low,
 *  warm lamp from the front left for evening. az/el in degrees, model frame (az from east). */
export type Mood = "day" | "evening";
const MOODS: Record<Mood, { az: number; el: number; box: number; key: number; color: [number, number, number]; fill: [number, number, number]; sky: number; bounce: number; bounceAz: number; side: number; exposure: number }> = {
  day: { az: 135, el: 45, box: 1, key: 7.5, color: [1.0, 0.93, 0.85], fill: [1.0, 0.93, 0.85], sky: 0.9, bounce: 0.7, bounceAz: -45, side: 0.6, exposure: 1.9 },
  evening: { az: -135, el: 24, box: 0.4, key: 10, color: [1.0, 0.78, 0.56], fill: [1.0, 0.88, 0.76], sky: 0.2, bounce: 0.15, bounceAz: 45, side: 0.2, exposure: 1.6 },
};

export type ViewName = "room" | "tilt" | "table" | "eye";
export type EngineOpts = {
  onPick?(tableId: string | null): void;
  onSettled?(): void;
  /** guest-facing pictures: place cards left blank (no names ever leave the host's plan) */
  blankNames?: boolean;
  /** device pixel ratio cap (pictures render at exactly their size: 1) */
  dpr?: number;
  /** samples per settled frame (fewer for batches of pictures) */
  maxSamples?: number;
  /** drag tables in 3D: called on drop with how far it moved (plan cm) */
  onMoveTable?(tableId: string, dx: number, dy: number): void;
};
type Preset = { pos: THREE.Vector3; target: THREE.Vector3; focus: THREE.Vector3; lens: number; fstop: number };

export class MesaEngine {
  private renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  private root = new THREE.Group();
  private extras = new THREE.Group(); // per-plan things outside the merged buckets (pigs, plate, decal)
  private picks = new THREE.Group();
  private camera = new THREE.PerspectiveCamera(20, 1, 0.005, 40);
  private controls: OrbitControls;
  private M!: Mats;
  private disposeMats?: () => void;
  private bank!: ShadowBank;
  private atlas?: Atlas;
  private built?: Built;
  private pig?: THREE.Object3D;
  private sweep!: THREE.Mesh;
  private noCast: THREE.Object3D[] = [];
  private presets: Record<string, Preset> = {};
  private radius = 0.4;
  private lens = 100;
  private fstop = 22;
  private focus: THREE.Vector3 | null = null;
  private tween: { from: Preset; to: Preset; t0: number; dur: number } | null = null;
  private n = 0;
  private lastMove = 0;
  private raf = 0;
  private pw = 1;
  private ph = 1;
  private rtSample: THREE.WebGLRenderTarget;
  private rtMove: THREE.WebGLRenderTarget;
  private acc: THREE.WebGLRenderTarget[];
  private fsBlend: FullScreenQuad;
  private fsShow: FullScreenQuad;
  private blendMat: THREE.ShaderMaterial;
  private showMat: THREE.ShaderMaterial;
  private ro: ResizeObserver;
  private down: { x: number; y: number } | null = null;
  private disposed = false;

  private canvas: HTMLCanvasElement;
  private opts: EngineOpts;
  private maxSamples: number;

  constructor(canvas: HTMLCanvasElement, opts: EngineOpts = {}) {
    this.canvas = canvas;
    this.opts = opts;
    this.maxSamples = opts.maxSamples ?? LOOK.maxSamples;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: true }));
    r.setPixelRatio(Math.min(devicePixelRatio, opts.dpr ?? 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.AgXToneMapping;
    this.scene.background = new THREE.Color("#878581");
    this.root.rotation.x = -Math.PI / 2;
    this.root.scale.setScalar(MM);
    this.extras.rotation.x = -Math.PI / 2;
    this.extras.scale.setScalar(MM);
    this.picks.rotation.x = -Math.PI / 2;
    this.picks.scale.setScalar(MM);
    this.scene.add(this.root, this.extras, this.picks);
    this.overRoot.rotation.x = -Math.PI / 2;
    this.overRoot.scale.setScalar(MM);
    this.over.add(this.overRoot);

    const c = (this.controls = new OrbitControls(this.camera, canvas));
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.maxPolarAngle = THREE.MathUtils.degToRad(84);
    c.zoomSpeed = 0.7;
    c.rotateSpeed = 0.6;
    c.screenSpacePanning = false;
    c.addEventListener("change", () => this.reset());
    c.addEventListener("start", () => { this.focus = null; this.tween = null; });

    const hp = { type: THREE.HalfFloatType, depthBuffer: true, samples: 4 } as const;
    const fp = { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const;
    this.rtSample = new THREE.WebGLRenderTarget(1, 1, hp);
    this.rtMove = new THREE.WebGLRenderTarget(1, 1, { ...hp, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.acc = [new THREE.WebGLRenderTarget(1, 1, fp), new THREE.WebGLRenderTarget(1, 1, fp)];
    this.rtDepth = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1) });
    const vs = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
    this.blendMat = new THREE.ShaderMaterial({
      uniforms: { tCur: { value: null }, tPrev: { value: null }, w: { value: 1 } }, vertexShader: vs,
      fragmentShader: "uniform sampler2D tCur, tPrev; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = mix(texture2D(tPrev, vUv), texture2D(tCur, vUv), w); }",
      toneMapped: false, depthTest: false, depthWrite: false,
    });
    this.showMat = new THREE.ShaderMaterial({
      uniforms: { tAcc: { value: null } }, vertexShader: vs,
      fragmentShader: "uniform sampler2D tAcc; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tAcc, vUv).rgb, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
      depthTest: false, depthWrite: false,
    });
    this.fsBlend = new FullScreenQuad(this.blendMat);
    this.fsShow = new FullScreenQuad(this.showMat);

    canvas.addEventListener("pointerdown", this.onDown, { capture: true });
    canvas.addEventListener("pointermove", this.onMove);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointerleave", this.onLeave);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas.parentElement ?? canvas);
  }

  async init() {
    await loadFonts();
    const { M, dispose } = await makeMaterials(this.renderer);
    this.M = M;
    this.disposeMats = dispose;
    this.setupLights();
    this.sweep = makeSweep(M.sweep);
    this.scene.add(this.sweep);
    this.noCast.push(this.sweep);
    try {
      const gl = await new GLTFLoader().loadAsync("/tools/mesa3d/lechon.glb");
      this.pig = gl.scene;
      this.pig.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = M.pig; m.castShadow = m.receiveShadow = true; } });
    } catch { /* the lechon is a nicety */ }
    for (const m of Object.values(M)) if (m.isMeshStandardMaterial) this.bank.patch(m);
    this.resize();
    this.loop();
  }

  private key!: THREE.DirectionalLight;
  private mood: Mood = "day";
  private settledWaiters: (() => void)[] = [];

  private lights(m: (typeof MOODS)[Mood]) {
    const d = THREE.MathUtils.degToRad;
    const keyC = W3(Math.cos(d(m.az)) * Math.cos(d(m.el)), Math.sin(d(m.az)) * Math.cos(d(m.el)), Math.sin(d(m.el)));
    const basis = (c: THREE.Vector3) => {
      const f = c.clone().negate().normalize();
      const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
      return { r, u: new THREE.Vector3().crossVectors(r, f).normalize() };
    };
    const K = basis(keyC);
    const bnC = W3(Math.cos(d(m.bounceAz)) * 0.8, Math.sin(d(m.bounceAz)) * 0.8, 0.35);
    const Bn = basis(bnC);
    const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
    const keyDirs = Array.from({ length: 16 }, (_, k) => keyC.clone().addScaledVector(K.r, (halton(k + 1, 2) - 0.5) * 0.6 * m.box).addScaledVector(K.u, (halton(k + 1, 3) - 0.5) * 0.9 * m.box));
    const fillCol = new THREE.Color(...m.fill);
    const LOOK = m;
    const NF = 24, pb = LOOK.bounce / (LOOK.bounce + LOOK.sky);
    const fills: LightSample[] = Array.from({ length: NF }, (_, k) => {
      const h = (b: number) => halton(k + 1, b);
      if (h(5) < pb) return { dir: bnC.clone().addScaledVector(Bn.r, (h(2) - 0.5) * 0.5).addScaledVector(Bn.u, (h(3) - 0.5) * 0.7), weight: fillCol.clone().multiplyScalar(LOOK.bounce / pb / NF) };
      const r = Math.sqrt(h(2)), phi = 2 * Math.PI * h(3);
      return { dir: new THREE.Vector3(r * Math.cos(phi), Math.sqrt(Math.max(0.02, 1 - r * r)), r * Math.sin(phi)), weight: fillCol.clone().multiplyScalar(LOOK.sky / (1 - pb) / NF) };
    });
    return { keyC, keyDirs, fills, side: fillCol.clone().multiplyScalar(LOOK.side) };
  }

  private setupLights() {
    const m = MOODS[this.mood];
    const L = this.lights(m);
    this.key = new THREE.DirectionalLight(0xffffff, m.key);
    this.key.position.copy(L.keyC);
    this.key.color.setRGB(...m.color);
    this.scene.add(this.key, this.key.target);
    this.renderer.toneMappingExposure = m.exposure;
    this.bank = new ShadowBank(L.keyDirs, L.fills, L.side, 2048);
  }

  /** Switch the light: day (the studio softbox) or evening (a low, warm lamp). Re-bakes. */
  setMood(mood: Mood) {
    if (mood === this.mood || !this.bank) return;
    this.mood = mood;
    const m = MOODS[mood];
    const L = this.lights(m);
    this.key.position.copy(L.keyC);
    this.key.intensity = m.key;
    this.key.color.setRGB(...m.color);
    this.renderer.toneMappingExposure = m.exposure;
    this.bank.setLights(L.keyDirs, L.fills, L.side);
    if (this.built) this.bank.bake(this.renderer, this.scene, this.noCast, this.radius);
    this.reset();
  }

  /** Resolves once the image has settled (all samples in): for Save picture. */
  whenSettled(): Promise<void> {
    if (this.n >= this.maxSamples && !this.tween) return Promise.resolve();
    return new Promise((r) => this.settledWaiters.push(r));
  }

  /** Build (or rebuild) the model from a plan. */
  setChart(chart: Chart) {
    if (this.disposed || !this.M) return;
    const M = this.M;
    this.atlas = buildAtlas(chart, this.renderer.capabilities.getMaxAnisotropy(), this.atlas, this.opts.blankNames);
    setAtlas(M, this.atlas.tex);
    for (const g of [this.root, this.extras, this.picks]) {
      for (const o of [...g.children]) {
        g.remove(o);
        o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && m.geometry) m.geometry.dispose(); });
      }
    }
    this.pickMeshes = [];
    this.drag = null;
    this.endDemo(false);
    this.lift = null;
    this.dropLiftShadow();
    this.clearHalos();
    this.hover = null;
    this.noCast = [this.sweep];
    const b = (this.built = buildChart(chart, this.atlas));
    for (const [name, bucket] of Object.entries(b.B)) {
      const mat = M[name];
      if (!mat || !bucket.parts.length) continue;
      const m = bucket.mesh(mat, name !== "acrylic")!;
      m.name = name;
      bucket.dispose();
      this.root.add(m);
      if (name === "acrylic") this.noCast.push(m);
    }
    // each table as its own group (its pieces merged per material), so it can be dragged alone;
    // its pick proxy rides along on layer 1 (never drawn)
    const proxies = new Map(b.picks.map((pk) => [pk.id, pk.geo]));
    for (const tp of b.tableParts) {
      const g = new THREE.Group();
      g.userData.tableId = tp.id;
      g.userData.fixed = tp.fixed;
      for (const [name, bucket] of Object.entries(tp.B)) {
        const mat = M[name];
        if (!mat || !bucket.parts.length) continue;
        const m = bucket.mesh(mat, name !== "acrylic")!;
        bucket.dispose();
        g.add(m);
        if (name === "acrylic") this.noCast.push(m);
      }
      const geo = proxies.get(tp.id);
      if (geo) {
        const pm = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
        pm.layers.set(1);
        pm.userData.tableId = tp.id;
        g.add(pm);
        this.pickMeshes.push(pm);
      }
      this.root.add(g);
    }
    // engraving on the brass plate
    const p = b.plate;
    const engr = M.engrave;
    engr.map?.dispose();
    engr.map = plateText(p.w, p.h, p.lines, this.renderer.capabilities.getMaxAnisotropy());
    engr.needsUpdate = true;
    const eng = new THREE.Mesh(quad([[p.x0, p.y0, p.z], [p.x0 + p.w, p.y0, p.z], [p.x0 + p.w, p.y0 + p.h, p.z], [p.x0, p.y0 + p.h, p.z]], [[0, 0], [1, 0], [1, 1], [0, 1]]), engr);
    this.extras.add(eng);
    this.noCast.push(eng);
    // contact shadow under the board, where it meets the sweep
    const deco = contactShadow(b.board.w * MM, b.board.h * MM);
    this.scene.children.filter((o) => o.userData.contact).forEach((o) => { this.scene.remove(o); disposeMesh(o as THREE.Mesh); });
    deco.userData.contact = true;
    this.scene.add(deco);
    this.noCast.push(deco);
    // lechon on each lechon table
    this.scene.children.filter((o) => o.userData.pig).forEach((o) => this.scene.remove(o));
    if (this.pig) for (const pg of b.pigs) this.scene.add(placePig(this.pig, pg));
    // the sweep grows with very large rooms
    const s = Math.max(1, (Math.max(b.board.w, b.board.h) / 600) * 1.1);
    this.sweep.scale.setScalar(s);
    this.radius = Math.hypot(b.board.w, b.board.h) * MM * 0.5 + 0.08;
    this.bank.bake(this.renderer, this.scene, this.noCast, this.radius);
    this.makePresets();
    this.reset();
  }

  private makePresets() {
    const b = this.built!;
    const d = THREE.MathUtils.degToRad;
    const bw = b.board.w * MM, bh = b.board.h * MM;
    const floor = FLOOR_Z * MM, top = (FLOOR_Z + TABLE_H) * MM;
    const sph = (c: THREE.Vector3, el: number, az: number, dist: number) => c.clone().add(new THREE.Vector3(Math.cos(d(az)) * Math.cos(d(el)) * dist, Math.sin(d(az)) * Math.cos(d(el)) * dist, Math.sin(d(el)) * dist));
    const toW = (v: THREE.Vector3) => W3(v.x, v.y, v.z);
    // whole room, from above (85 mm)
    const dTop = Math.max((bw / 2) * 1.08 / (18 / 85), (bh / 2) * 1.1 / (13.5 / 85));
    const c = new THREE.Vector3(0, 0, floor);
    this.presets.room = { pos: toW(c.clone().add(new THREE.Vector3(0, -Math.sin(d(3)) * dTop, dTop))), target: toW(c), focus: toW(c.clone().add(new THREE.Vector3(0, 0, 0.012))), lens: 85, fstop: 16 };
    // tilted in from the front, towards the couple's table (100 mm)
    const RW = b.room.x1 - b.room.x0, RH = b.room.y1 - b.room.y0;
    // between the couple's table and the nearest other table (the look-test composition), else
    // the middle of the room's far half
    const ct = b.tables.find((t) => t.couple);
    const near = ct ? b.tables.filter((t) => t !== ct).sort((p, q) => Math.hypot(p.x - ct.x, p.y - ct.y) - Math.hypot(q.x - ct.x, q.y - ct.y))[0] : undefined;
    const aim = ct && near
      ? new THREE.Vector3(((ct.x + near.x) / 2) * MM, ((ct.y + near.y) / 2) * MM, top)
      : new THREE.Vector3(((b.room.x0 + b.room.x1) / 2) * MM, (b.room.y0 + RH * 0.6) * MM, top);
    const dTilt = THREE.MathUtils.clamp(0.62 * (RW / 522), 0.2, 3.5);
    this.presets.tilt = { pos: toW(sph(aim, 35, -100, dTilt)), target: toW(aim), focus: toW(aim), lens: 100, fstop: 22 };
    this.presets.table = this.tablePreset(ct?.id ?? b.tables[0]?.id ?? null);
    // eye level: a guest just inside the main door (1.55 m eye height), looking at the couple's
    // table (or the stage, or the far wall), on a 30 mm lens
    const look = ct ? new THREE.Vector3(ct.x, ct.y, FLOOR_Z + 20) : b.stage ? new THREE.Vector3(b.stage.x, b.stage.y, FLOOR_Z + 20) : new THREE.Vector3(0, b.room.y1, FLOOR_Z + 20);
    const eye = new THREE.Vector3(b.entry.x, b.entry.y + 28, FLOOR_Z + 31); // 1.4 m into the room
    this.presets.eye = { pos: toW(eye.clone().multiplyScalar(MM)), target: toW(look.clone().multiplyScalar(MM)), focus: toW(look.clone().multiplyScalar(MM)), lens: 30, fstop: 16 };
    this.controls.maxDistance = dTop * 1.6;
    this.controls.minDistance = 0.06;
  }

  private tablePreset(id: string | null): Preset {
    const b = this.built!;
    const t = b.tables.find((x) => x.id === id) ?? b.tables.find((x) => x.couple) ?? b.tables[0];
    if (!t) return this.presets.room;
    const d = THREE.MathUtils.degToRad;
    const hero = new THREE.Vector3(t.x * MM, t.y * MM, (FLOOR_Z + TABLE_H) * MM);
    const k = t.r / 29;
    const dist = 0.215 * k;
    const pos = hero.clone().add(new THREE.Vector3(Math.cos(d(-96)) * Math.cos(d(52)) * dist, Math.sin(d(-96)) * Math.cos(d(52)) * dist, Math.sin(d(52)) * dist));
    return { pos: W3(pos.x, pos.y, pos.z), target: W3(hero.x, hero.y + 0.001 * k, hero.z), focus: W3(hero.x, hero.y - 0.013 * k, hero.z + 0.002), lens: 100, fstop: 32 };
  }

  /** A guest's "where is my table" picture: the table sharp, with enough of the room around it
   *  (the stage, the dance floor, the neighbours) to find it. JPEG, once the image settles. */
  async still(tableId: string, quality = 0.88): Promise<Blob | null> {
    const t = this.built?.tables.find((x) => x.id === tableId);
    if (!t) return null;
    const d = THREE.MathUtils.degToRad;
    const hero = new THREE.Vector3(t.x * MM, t.y * MM, (FLOOR_Z + TABLE_H) * MM);
    const dist = 0.215 * (t.r / 29) * 2.7;
    const pos = hero.clone().add(new THREE.Vector3(Math.cos(d(-98)) * Math.cos(d(40)) * dist, Math.sin(d(-98)) * Math.cos(d(40)) * dist, Math.sin(d(40)) * dist));
    const at = W3(hero.x, hero.y, hero.z);
    this.tween = null;
    this.camera.position.copy(W3(pos.x, pos.y, pos.z));
    this.controls.target.copy(at);
    this.setLens(100);
    this.fstop = 22;
    this.focus = at.clone();
    this.controls.update();
    this.reset();
    this.lastMove = 0; // start refining at once, no "moving" frames
    await this.whenSettled();
    return new Promise((r) => this.canvas.toBlob((b) => r(b), "image/jpeg", quality));
  }

  /** Fly to a named view; "table" takes a table id (defaults to the couple's table). */
  view(name: ViewName, tableId?: string | null, instant = false, dur = 1500) {
    if (!this.built) return;
    this.cancelDemo();
    const to = name === "table" && tableId !== undefined ? this.tablePreset(tableId) : this.presets[name];
    if (!to) return;
    this.fstop = to.fstop;
    if (instant) {
      this.camera.position.copy(to.pos);
      this.controls.target.copy(to.target);
      this.setLens(to.lens);
      this.focus = to.focus.clone();
      this.controls.update();
      this.reset();
      return;
    }
    const from: Preset = { pos: this.camera.position.clone(), target: this.controls.target.clone(), focus: (this.focus ?? this.controls.target).clone(), lens: this.lens, fstop: this.fstop };
    this.tween = { from, to, t0: performance.now(), dur };
    this.focus = null;
  }

  /** The current settled frame as a PNG (for "Save picture"). */
  snapshot(): string | null {
    if (this.n < this.maxSamples) return null;
    this.show(this.acc[0].texture); // the model alone: no outline in the picture
    this.overDrawn = false;
    return this.canvas.toDataURL("image/png");
  }

  private setLens(mm: number) {
    this.lens = mm;
    const asp = this.camera.aspect;
    this.camera.filmGauge = asp > 4 / 3 ? 27 * asp : 36; // a 36 x 27 frame, cropped to the window
    this.camera.setFocalLength(mm);
    this.camera.updateProjectionMatrix();
  }

  private resize = () => {
    const el = this.canvas.parentElement ?? this.canvas;
    const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight);
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = w + "px";
    this.canvas.style.height = h + "px";
    const v = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.pw = v.x; this.ph = v.y;
    this.rtSample.setSize(this.pw, this.ph);
    this.acc[0].setSize(this.pw, this.ph);
    this.acc[1].setSize(this.pw, this.ph);
    this.rtDepth.setSize(this.pw, this.ph);
    this.rtMove.setSize(Math.round(this.pw * LOOK.moveScale), Math.round(this.ph * LOOK.moveScale));
    this.camera.aspect = this.pw / this.ph;
    this.setLens(this.lens);
    this.reset();
  };

  private reset() { this.n = 0; this.lastMove = performance.now(); this.depthStale = true; }

  // ---- picking and dragging tables
  private pickMeshes: THREE.Mesh[] = [];
  private drag: { id: string; group: THREE.Object3D; start: THREE.Vector3; orig: THREE.Vector3; moved: boolean; baked: boolean; pointer: number } | null = null;
  private ray = new THREE.Raycaster();
  private floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(FLOOR_Z + 0.4) * MM);

  private aim(e: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), this.camera);
    this.ray.layers.set(1);
  }
  private tableAt(e: PointerEvent) {
    this.aim(e);
    const hit = this.ray.intersectObjects(this.pickMeshes, false)[0];
    return hit ? (hit.object.parent as THREE.Object3D) : null;
  }
  private floorAt(e: PointerEvent) {
    this.aim(e);
    return this.ray.ray.intersectPlane(this.floorPlane, new THREE.Vector3());
  }

  // capture phase: runs before OrbitControls, so a press on a table moves the table, not the view
  private onDown = (e: PointerEvent) => {
    this.down = { x: e.clientX, y: e.clientY };
    this.cancelDemo();
    if (e.button !== 0 || !this.opts.onMoveTable) return;
    const g = this.tableAt(e);
    const start = g && !g.userData.fixed ? this.floorAt(e) : null;
    if (!g || !start) return;
    this.drag = { id: g.userData.tableId, group: g, start, orig: g.position.clone(), moved: false, baked: false, pointer: e.pointerId };
    this.controls.enabled = false;
    this.canvas.setPointerCapture(e.pointerId);
    this.canvas.style.cursor = "grabbing";
  };
  private onMove = (e: PointerEvent) => {
    const d = this.drag;
    if (!d) {
      if (!this.opts.onMoveTable) return;
      // hovering a table pulses its outline; turning the view clears it
      const g = e.buttons === 0 ? this.tableAt(e) : null;
      if (e.buttons === 0) this.canvas.style.cursor = g ? (g.userData.fixed ? "not-allowed" : "grab") : "";
      const id = (g?.userData.tableId as string | undefined) ?? null;
      if (id !== (this.hover?.id ?? null)) this.hover = id ? { id, t0: performance.now() } : null;
      return;
    }
    const p = this.floorAt(e);
    if (!p) return;
    // world metres -> model mm (model y is north = -world z); snap to 10 cm of room (2 mm) unless Alt
    let dx = (p.x - d.start.x) / MM, dy = -(p.z - d.start.z) / MM;
    if (!e.altKey) { dx = Math.round(dx / 2) * 2; dy = Math.round(dy / 2) * 2; }
    if (Math.hypot(dx, dy) > 0.5) d.moved = true;
    // once it really moves: light the room without it, so its old shadow doesn't stay behind
    // (the drop rebuilds everything, shadows included)
    if (d.moved && !d.baked) {
      d.baked = true;
      this.bank.bake(this.renderer, this.scene, [...this.noCast, d.group], this.radius);
      this.startLift(d.group, d.id, d.orig.z, 1);
    }
    d.group.position.x = d.orig.x + dx;
    d.group.position.y = d.orig.y + dy;
    this.reset();
  };
  private onUp = (e: PointerEvent) => {
    const d = this.drag;
    if (d) {
      this.drag = null;
      this.controls.enabled = true;
      this.canvas.style.cursor = "";
      if (this.canvas.hasPointerCapture(d.pointer)) this.canvas.releasePointerCapture(d.pointer);
      if (this.lift?.group === d.group) this.startLift(d.group, d.id, d.orig.z, 0); // set it down
      if (d.moved) {
        // back to plan centimetres (1 cm = 0.2 mm; plan y runs down = -model y). The plan
        // rebuilds the model (and its shadows) from the moved table.
        const dx = (d.group.position.x - d.orig.x) / 0.2, dy = -(d.group.position.y - d.orig.y) / 0.2;
        this.opts.onMoveTable?.(d.id, Math.round(dx), Math.round(dy));
        this.down = null;
        return;
      }
    }
    if (!this.down || Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 5) return;
    this.down = null;
    const g = this.tableAt(e);
    this.opts.onPick?.((g?.userData.tableId as string) ?? null);
  };

  private onLeave = () => {
    if (!this.drag) { this.hover = null; this.canvas.style.cursor = ""; }
  };

  // ---- the table outline, the lift, and the first-visit nudge
  private over = new THREE.Scene();
  private overRoot = new THREE.Group();
  private rtDepth: THREE.WebGLRenderTarget;
  private depthMat = new THREE.MeshBasicMaterial({ colorWrite: false });
  private depthStale = true;
  private overDrawn = false;
  private halos = new Map<string, { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; foot: Foot }>();
  private hover: { id: string; t0: number } | null = null;
  private selected: string | null = null;
  private lift: { group: THREE.Object3D; id: string; base: number; from: number; to: number; t0: number; v: number } | null = null;
  private liftShadow: THREE.Mesh | null = null;
  private demoRun: { id: string; group: THREE.Object3D; orig: THREE.Vector3; dir: THREE.Vector2; t0: number; baked: boolean; dropped: boolean; done(): void } | null = null;

  /** The table open in the editor: its outline holds steady. */
  setSelected(id: string | null) { this.selected = id; }

  private groupOf(id: string) { return (this.pickMeshes.find((m) => m.userData.tableId === id)?.parent as THREE.Object3D | undefined) ?? null; }

  private halo(id: string) {
    let h = this.halos.get(id);
    if (h) return h;
    const t = this.built?.tables.find((x) => x.id === id);
    if (!t) return null;
    const foot = haloFoot(t);
    const mat = haloMaterial();
    mat.uniforms.tMask.value = foot.tex;
    mat.uniforms.tDepth.value = this.rtDepth.depthTexture;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(foot.w, foot.h), mat);
    mesh.position.set(foot.cx, foot.cy, t.z + 0.05);
    mesh.userData.z = t.z + 0.05;
    this.overRoot.add(mesh);
    h = { mesh, mat, foot };
    this.halos.set(id, h);
    return h;
  }
  private clearHalos() {
    for (const h of this.halos.values()) { this.overRoot.remove(h.mesh); h.mesh.geometry.dispose(); h.mat.dispose(); h.foot.tex.dispose(); }
    this.halos.clear();
  }

  private wantOver() { return !!(this.hover || this.selected || this.drag || this.demoRun); }

  /** Which outlines show and how strongly: dragging and the open table hold steady, hovering
   *  pulses (about 1.6 s a breath), the nudge pulses and then holds while its table moves. */
  private setOver(now: number) {
    const show = new Map<string, number>();
    const pulse = (t0: number) => 0.25 + 0.75 * (0.5 - 0.5 * Math.cos(((now - t0) / 1600) * 2 * Math.PI));
    if (this.selected) show.set(this.selected, 0.85);
    if (this.hover && this.hover.id !== this.drag?.id) show.set(this.hover.id, Math.max(show.get(this.hover.id) ?? 0, pulse(this.hover.t0)));
    if (this.drag) show.set(this.drag.id, 1);
    const D = this.demoRun;
    if (D) {
      const t = now - D.t0;
      show.set(D.id, (t < DEMO.lift ? pulse(D.t0) : 1) * THREE.MathUtils.clamp((DEMO.end - t) / 300, 0, 1));
    }
    for (const [id, h] of this.halos) h.mesh.visible = show.has(id);
    let any = false;
    for (const [id, s] of show) {
      const h = this.halo(id);
      const g = this.groupOf(id);
      if (!h || !g || s <= 0) { if (h) h.mesh.visible = false; continue; }
      any = true;
      h.mesh.visible = true;
      h.mesh.position.set(h.foot.cx + g.position.x, h.foot.cy + g.position.y, h.mesh.userData.z); // stays on the board when lifted
      h.mat.uniforms.strength.value = s;
      (h.mat.uniforms.color.value as THREE.Vector3).copy(g.userData.fixed ? HALO.fixed : HALO.free);
    }
    return any;
  }

  /** Lay the outline over the frame on screen, hidden where the model stands in front of it. */
  private drawOver(now: number) {
    if (this.opts.blankNames || !this.wantOver() || !this.setOver(now)) return false;
    const r = this.renderer;
    if (this.depthStale) {
      this.scene.overrideMaterial = this.depthMat;
      r.setRenderTarget(this.rtDepth);
      r.render(this.scene, this.camera);
      this.scene.overrideMaterial = null;
      this.depthStale = false;
    }
    for (const h of this.halos.values()) {
      h.mat.uniforms.res.value.set(this.pw, this.ph);
      h.mat.uniforms.near.value = this.camera.near;
      h.mat.uniforms.far.value = this.camera.far;
    }
    r.setRenderTarget(null);
    r.autoClear = false;
    r.render(this.over, this.camera);
    r.autoClear = true;
    return true;
  }

  /** Pick a table up (to = 1) or set it down (to = 0), with its soft shadow on the board. */
  private startLift(group: THREE.Object3D, id: string, base: number, to: number) {
    const v = this.lift?.group === group ? this.lift.v : 0;
    this.lift = { group, id, base, from: v, to, t0: performance.now(), v };
    if (to && !this.liftShadow) {
      const t = this.built?.tables.find((x) => x.id === id);
      if (!t) return;
      const f = liftFoot(t);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: f.tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.position.set(f.cx, f.cy, t.z + 0.08);
      m.userData.c = new THREE.Vector2(f.cx, f.cy);
      m.renderOrder = 1;
      this.extras.add(m);
      this.noCast.push(m);
      this.liftShadow = m;
    }
  }
  private dropLiftShadow() {
    const m = this.liftShadow;
    if (!m) return;
    this.extras.remove(m);
    this.noCast = this.noCast.filter((o) => o !== m);
    const mat = m.material as THREE.MeshBasicMaterial;
    mat.alphaMap?.dispose();
    mat.dispose();
    m.geometry.dispose();
    this.liftShadow = null;
  }

  private animate(now: number) {
    const D = this.demoRun;
    if (D) {
      const t = now - D.t0;
      if (t >= DEMO.lift && !D.baked) {
        D.baked = true;
        this.bank.bake(this.renderer, this.scene, [...this.noCast, D.group], this.radius);
        this.startLift(D.group, D.id, D.orig.z, 1);
      }
      if (t >= DEMO.drop && !D.dropped) { D.dropped = true; this.startLift(D.group, D.id, D.orig.z, 0); }
      const s = t < DEMO.out ? 0 : t < DEMO.hold ? ease((t - DEMO.out) / (DEMO.hold - DEMO.out)) : t < DEMO.back ? 1 : t < DEMO.drop ? 1 - ease((t - DEMO.back) / (DEMO.drop - DEMO.back)) : 0;
      D.group.position.x = D.orig.x + D.dir.x * DEMO.slide * s;
      D.group.position.y = D.orig.y + D.dir.y * DEMO.slide * s;
      if (t > DEMO.out && t < DEMO.drop + 50) this.reset();
      if (t >= DEMO.end) this.endDemo(true);
    }
    const L = this.lift;
    if (L) {
      const k = Math.min(1, (now - L.t0) / (L.to ? 160 : 200));
      // up: eases out; down: falls (eases in), a small drop onto the board
      L.v = L.from + (L.to - L.from) * (L.to > L.from ? 1 - Math.pow(1 - k, 3) : k * k);
      L.group.position.z = L.base + LIFT_MM * L.v;
      const m = this.liftShadow;
      if (m) {
        (m.material as THREE.MeshBasicMaterial).opacity = 0.3 * L.v;
        m.position.x = m.userData.c.x + L.group.position.x;
        m.position.y = m.userData.c.y + L.group.position.y;
      }
      if (k < 1) this.reset();
      else if (!L.to) { this.lift = null; this.dropLiftShadow(); this.reset(); }
    }
  }

  /** First visit: one table pulses, lifts, slides 30 cm over and glides back, to show tables move.
   *  The plan never changes. Resolves when it ends; any press, view change or rebuild stops it. */
  demo(): Promise<void> {
    const b = this.built;
    if (!b || this.demoRun || this.drag || !this.opts.onMoveTable) return Promise.resolve();
    // a guest table on the floor, nearest the middle of the view (not the couple's long table)
    const v = new THREE.Vector3();
    const off = (t: Built["tables"][number]) => { v.copy(W3(t.x * MM, t.y * MM, t.z * MM)).project(this.camera); return Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.8 && v.z < 1 ? Math.hypot(v.x, v.y * 0.7) : Infinity; };
    const free = b.tables.filter((t) => !this.groupOf(t.id)?.userData.fixed && off(t) < Infinity);
    const best = (list: typeof free) => list.sort((p, q) => off(p) - off(q))[0];
    const t = best(free.filter((x) => x.chairs && !x.couple && x.z < FLOOR_Z + 1)) ?? best(free);
    const group = t && this.groupOf(t.id);
    if (!t || !group) return Promise.resolve();
    // across the screen (the clearest motion to see): the camera's right, laid on the board
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const dir = new THREE.Vector2(right.x, -right.z);
    if (dir.length() < 0.1) dir.set(1, 0);
    dir.normalize();
    return new Promise((done) => {
      this.demoRun = { id: t.id, group, orig: group.position.clone(), dir, t0: performance.now(), baked: false, dropped: false, done };
    });
  }
  cancelDemo() { if (this.demoRun) this.endDemo(true); }
  private endDemo(restore: boolean) {
    const D = this.demoRun;
    if (!D) return;
    this.demoRun = null;
    if (restore) {
      D.group.position.copy(D.orig);
      if (this.lift?.group === D.group) { this.lift = null; this.dropLiftShadow(); }
      if (D.baked) this.bank.bake(this.renderer, this.scene, this.noCast, this.radius);
      this.reset();
    }
    D.done();
  }

  private halton(i: number, b: number) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }

  private sample(k: number) {
    const h = (b: number) => this.halton(k + 1, b);
    const cam = this.camera;
    this.bank.uniforms.mRot.value = h(29) * 2 * Math.PI;
    const savePos = cam.position.clone(), saveQ = cam.quaternion.clone();
    // sub-pixel jitter + a point on the lens aperture (depth of field), focus plane held still
    let ox = h(2) - 0.5, oy = h(3) - 0.5;
    const f = this.focus ?? this.controls.target;
    cam.clearViewOffset();
    cam.updateMatrixWorld();
    const n0 = f.clone().project(cam);
    const ap = (this.lens * MM) / (2 * this.fstop);
    const r = ap * Math.sqrt(h(19)), a = 2 * Math.PI * h(23);
    cam.position.add(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), 0).applyQuaternion(cam.quaternion));
    cam.updateMatrixWorld();
    const n1 = f.clone().project(cam);
    ox += ((n1.x - n0.x) * this.pw) / 2;
    oy -= ((n1.y - n0.y) * this.ph) / 2;
    cam.setViewOffset(this.pw, this.ph, ox, oy, this.pw, this.ph);
    cam.updateMatrixWorld();
    this.renderer.setRenderTarget(this.rtSample);
    this.renderer.render(this.scene, cam);
    cam.clearViewOffset();
    cam.position.copy(savePos);
    cam.quaternion.copy(saveQ);
    cam.updateMatrixWorld();
    this.blendMat.uniforms.tCur.value = this.rtSample.texture;
    this.blendMat.uniforms.tPrev.value = this.acc[0].texture;
    this.blendMat.uniforms.w.value = 1 / (this.n + 1);
    this.renderer.setRenderTarget(this.acc[1]);
    this.fsBlend.render(this.renderer);
    this.acc = [this.acc[1], this.acc[0]];
    this.n++;
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    if (!this.built) return;
    const now = performance.now();
    if (this.tween) {
      const tw = this.tween;
      const t = Math.min(1, (now - tw.t0) / tw.dur);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      this.camera.position.lerpVectors(tw.from.pos, tw.to.pos, e);
      this.controls.target.lerpVectors(tw.from.target, tw.to.target, e);
      this.setLens(tw.from.lens + (tw.to.lens - tw.from.lens) * e);
      this.reset();
      if (t >= 1) { this.focus = tw.to.focus.clone(); this.tween = null; }
    }
    this.animate(now);
    this.controls.update();
    if (now - this.lastMove < 120) {
      // moving: one quick frame, same lighting, fixed shadow-tap pattern
      this.n = 0;
      this.bank.uniforms.mRot.value = 0;
      this.renderer.setRenderTarget(this.rtMove);
      this.renderer.render(this.scene, this.camera);
      this.show(this.rtMove.texture);
      this.overDrawn = this.drawOver(now);
      return;
    }
    if (this.n >= this.maxSamples) {
      // settled: only the outline moves (laid over the finished frame, so nothing re-renders)
      if (this.overDrawn || this.wantOver()) {
        this.show(this.acc[0].texture);
        this.overDrawn = this.drawOver(now);
      }
      return;
    }
    for (let s = 0; s < 4 && this.n < this.maxSamples; s++) this.sample(this.n);
    this.show(this.acc[0].texture);
    this.overDrawn = this.drawOver(now);
    if (this.n >= this.maxSamples) {
      this.opts.onSettled?.();
      for (const w of this.settledWaiters.splice(0)) w();
    }
  };

  private show(t: THREE.Texture) {
    this.showMat.uniforms.tAcc.value = t;
    this.renderer.setRenderTarget(null);
    this.fsShow.render(this.renderer);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.removeEventListener("pointerdown", this.onDown, { capture: true });
    this.canvas.removeEventListener("pointermove", this.onMove);
    this.canvas.removeEventListener("pointerup", this.onUp);
    this.canvas.removeEventListener("pointerleave", this.onLeave);
    this.endDemo(false);
    this.clearHalos();
    this.dropLiftShadow();
    this.depthMat.dispose();
    this.rtDepth.depthTexture?.dispose();
    this.rtDepth.dispose();
    this.controls.dispose();
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry?.dispose(); });
    this.disposeMats?.();
    this.atlas?.tex.dispose();
    this.bank?.key.dispose();
    this.bank?.fill.dispose();
    for (const rt of [this.rtSample, this.rtMove, ...this.acc]) rt.dispose();
    this.fsBlend.dispose();
    this.fsShow.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss(); // browsers cap live WebGL contexts; give this one back
  }
}

function disposeMesh(m: THREE.Mesh) {
  m.geometry?.dispose();
  const mat = m.material as THREE.MeshBasicMaterial;
  mat.alphaMap?.dispose();
  mat.dispose();
}

/** Warm-grey cyc: floor and a curved back, model frame metres. */
function makeSweep(mat: THREE.Material) {
  const R = 0.5, pts: [number, number][] = [[-1.6, 0]];
  for (let i = 0; i < 13; i++) { const a = THREE.MathUtils.degToRad(-90 + i * 7.5); pts.push([0.9 + R * Math.cos(a), R + R * Math.sin(a)]); }
  pts.push([1.4, 1.5]);
  const pos: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ya, za] = pts[i], [yb, zb] = pts[i + 1];
    const v = [W3(-1.6, ya, za), W3(1.6, ya, za), W3(1.6, yb, zb), W3(-1.6, yb, zb)];
    for (const k of [0, 1, 2, 0, 2, 3]) pos.push(v[k].x, v[k].y, v[k].z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}

/** A soft, blurred shadow where the board meets the sweep (Cycles got it from bounce light). */
function contactShadow(bw: number, bh: number) {
  const mW = bw + 0.2, mH = bh + 0.2, k = Math.min(1600, 2048 / mW);
  const cv = document.createElement("canvas");
  cv.width = Math.round(mW * k); cv.height = Math.round(mH * k);
  const g = cv.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, cv.width, cv.height); // alphaMap reads green: white = shadow
  const rect = (blurMM: number, alpha: number, dx: number, dy: number, grow: number) => {
    g.filter = `blur(${(blurMM / 1000) * k}px)`;
    g.fillStyle = `rgba(255,255,255,${alpha})`;
    g.fillRect(((mW - bw) / 2 - grow + dx) * k, ((mH - bh) / 2 - grow + dy) * k, (bw + 2 * grow) * k, (bh + 2 * grow) * k);
  };
  rect(30, 0.5, 0.012, 0.012, 0.004);
  rect(5, 0.9, 0.003, 0.003, 0.001);
  const tex = new THREE.CanvasTexture(cv);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(mW, mH), new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: tex, transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.0002;
  m.renderOrder = 1;
  return m;
}

/** The CC0 pig (Quaternius), carved in toasted basswood, lying along its table. */
function placePig(src: THREE.Object3D, p: Built["pigs"][number]) {
  const o = src.clone();
  const holder = new THREE.Group();
  holder.add(o);
  let bb = new THREE.Box3().setFromObject(o);
  const size = bb.getSize(new THREE.Vector3());
  if (size.x > size.z) o.rotation.y = Math.PI / 2; // nose along local z
  o.updateMatrixWorld(true);
  bb = new THREE.Box3().setFromObject(o);
  const sz = bb.getSize(new THREE.Vector3());
  const s = (p.len * MM) / Math.max(sz.x, sz.z);
  o.scale.multiplyScalar(s);
  o.updateMatrixWorld(true);
  bb = new THREE.Box3().setFromObject(o);
  const c = bb.getCenter(new THREE.Vector3());
  o.position.sub(new THREE.Vector3(c.x, bb.min.y, c.z));
  const at = W3(p.x * MM, p.y * MM, p.z * MM);
  holder.position.copy(at);
  holder.rotation.y = p.yaw;
  holder.userData.pig = true;
  return holder;
}
