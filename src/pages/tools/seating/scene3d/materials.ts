// Materials for "The Model". Albedos are the Blender look-test values: real white card reflects
// about 80%, so never the brand hex. Tiling is in model millimetres, so paper tooth and wood grain
// stay true to size. Textures: ambientCG Paper001 / Wood088 and Poly Haven ash_veneer (all CC0).
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const BASE = "/tools/mesa3d/";
const tl = new THREE.TextureLoader();
async function tex(file: string, srgb: boolean, aniso: number) {
  const t = await tl.loadAsync(BASE + file);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

export type Mats = Record<string, THREE.MeshStandardMaterial>;

export async function makeMaterials(renderer: THREE.WebGLRenderer) {
  const A = renderer.capabilities.getMaxAnisotropy();
  const [pN, aN, grain, plyC, plyN] = await Promise.all([
    tex("paper-normal.jpg", false, A),
    tex("wood-normal.jpg", false, A),
    tex("wood-grain.jpg", false, A), // 0.83..1 multiplier: the tint sets the wood's colour
    tex("ply-color.jpg", true, A),
    tex("ply-normal.jpg", false, A),
  ]);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();

  const card = (hex: string, tooth = 0.22) => new THREE.MeshPhysicalMaterial({
    color: hex, roughness: 0.9, specularIntensity: 0.5, normalMap: pN, normalScale: new THREE.Vector2(tooth, tooth),
    sheen: 0.08, sheenRoughness: 0.8, sheenColor: new THREE.Color("#ffffff"),
  });
  const wood = (tint: string, vc = true, bump = true) => new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tint).multiplyScalar(1.06), map: grain, normalMap: bump ? aN : null, normalScale: new THREE.Vector2(0.25, 0.25),
    roughness: 0.75, specularIntensity: 0.6, vertexColors: vc,
  });
  const M: Mats = {
    card: card("#e9e7e1"),
    board: card("#e6dfd2", 0.18),
    cloth: card("#ebe8e2", 0.06),
    plate: card("#eeece7", 0.08),
    foamBall: new THREE.MeshPhysicalMaterial({ color: "#eeeeea", roughness: 0.92, specularIntensity: 0.4 }),
    foam: new THREE.MeshStandardMaterial({ color: "#e3e4e2", roughness: 0.95 }),
    tent: new THREE.MeshPhysicalMaterial({ roughness: 0.85, specularIntensity: 0.5, side: THREE.DoubleSide, emissive: new THREE.Color(0.16, 0.15, 0.14) }),
    wood: wood("#d4bb8e"),
    // chairs: plain basswood, no grain bump and no burnt-edge tint: on parts this small both
    // break up into dark specks while the camera moves
    chair: wood("#d4bb8e", false, false),
    pig: wood("#b88956", false),
    score: new THREE.MeshStandardMaterial({ color: "#a58c68", roughness: 0.8 }),
    ply: new THREE.MeshStandardMaterial({ map: plyC, normalMap: plyN, normalScale: new THREE.Vector2(0.3, 0.3), roughness: 0.7 }),
    brass: new THREE.MeshPhysicalMaterial({ color: "#b8975a", metalness: 1, roughness: 0.5, envMap: env, envMapIntensity: 0.6 }),
    engrave: new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }),
    steel: new THREE.MeshStandardMaterial({ color: "#9a9ca0", metalness: 1, roughness: 0.35, envMap: env, envMapIntensity: 0.6 }),
    // clear acrylic without a transmission pass (that re-renders the scene every frame)
    acrylic: new THREE.MeshPhysicalMaterial({ color: "#f4f6f6", transparent: true, opacity: 0.28, roughness: 0.08, envMap: env, envMapIntensity: 0.6, depthWrite: false }),
    sweep: new THREE.MeshStandardMaterial({ color: "#878581", roughness: 0.95, side: THREE.DoubleSide }),
  };
  return { M, dispose: () => { for (const m of Object.values(M)) m.dispose(); for (const t of [pN, aN, grain, plyC, plyN, env]) t.dispose(); } };
}

/** The atlas feeds the place cards (and their faint glow: light through thin card). */
export function setAtlas(M: Mats, atlas: THREE.Texture) {
  M.tent.map = atlas;
  M.tent.emissiveMap = atlas;
  M.tent.needsUpdate = true;
}
