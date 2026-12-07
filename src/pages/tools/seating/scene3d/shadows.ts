// Soft shadows that look the same moving or still.
//
// The model doesn't move, so its lighting doesn't depend on the camera. At load we render a bank of
// depth maps once: 16 points across the 0.6 x 0.9 m softbox (key) and 24 fill directions (the
// studio dome, biased sideways, plus the bounce card). Every material then looks up all of them per
// pixel: the key is dimmed by the share of the softbox it can see (a real area-light penumbra), and
// fill is summed from every direction it can see (sky occlusion under tables and chairs).
// Rebuild with `bake()` whenever the layout changes (step 5 editing).
import * as THREE from 'three';


export type LightSample = { dir: THREE.Vector3; weight: THREE.Color };


const depthMat = new THREE.ShaderMaterial({
  vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvoid main(){\n#include <begin_vertex>\n#include <skinbase_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\n}',
  fragmentShader: 'void main(){ gl_FragColor = vec4(gl_FragCoord.z, 0.0, 0.0, 1.0); }',
  side: THREE.DoubleSide,
});

export class ShadowBank {
  key: THREE.WebGLArrayRenderTarget;
  fill: THREE.WebGLArrayRenderTarget;
  uniforms = {
    mKeyBank: { value: null as THREE.Texture | null },
    mFillBank: { value: null as THREE.Texture | null },
    mKeyM: { value: [] as THREE.Matrix4[] },
    mFillM: { value: [] as THREE.Matrix4[] },
    mFillDir: { value: [] as THREE.Vector3[] },
    mKeyDir: { value: [] as THREE.Vector3[] },
    mSideDir: { value: [] as THREE.Vector3[] },
    mSideCol: { value: new THREE.Color() },
    mRot: { value: 0 },          // spreads the taps; fixed while moving, turned per sample at rest
    mSpread: { value: new THREE.Vector2(0.0012, 0.0030) }, // world-space tap spread: key, fill (m)
    mFillCol: { value: [] as THREE.Color[] },
    mKeySize: { value: 2048 },
    mRange: { value: 1.1 },  // light-space depth range (m)
    mSpan: { value: 0.84 },  // light-space width (m)
    mFillSize: { value: 1024 },
  };

  /** side: shadowless light from 8 low directions, for walls (step 0's bounce off the white floor) */
  keyDirs: THREE.Vector3[];
  fills: LightSample[];

  constructor(keyDirs: THREE.Vector3[], fills: LightSample[], side: THREE.Color, keySize = 2048, fillSize = 1024) {
    this.keyDirs = keyDirs;
    this.fills = fills;
    this.uniforms.mSideCol.value = side;
    this.uniforms.mSideDir.value = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(Math.cos(i * Math.PI / 4), 0.26, Math.sin(i * Math.PI / 4)).normalize());
    const opt = { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false } as const;
    this.key = new THREE.WebGLArrayRenderTarget(keySize, keySize, keyDirs.length, opt);
    this.fill = new THREE.WebGLArrayRenderTarget(fillSize, fillSize, fills.length, opt);
    Object.assign(this.key.texture, opt); Object.assign(this.fill.texture, opt);
    this.uniforms.mKeyBank.value = this.key.texture;
    this.uniforms.mFillBank.value = this.fill.texture;
    this.uniforms.mKeySize.value = keySize;
    this.uniforms.mFillSize.value = fillSize;
    this.uniforms.mFillDir.value = fills.map((f) => f.dir.clone().normalize());
    this.uniforms.mKeyDir.value = keyDirs.map((d) => d.clone().normalize());
    this.uniforms.mFillCol.value = fills.map((f) => f.weight);
  }

  /** New light directions (same counts): a mood change. Call bake() after. */
  setLights(keyDirs: THREE.Vector3[], fills: LightSample[], side: THREE.Color) {
    this.keyDirs = keyDirs;
    this.fills = fills;
    this.uniforms.mSideCol.value = side;
    this.uniforms.mFillDir.value = fills.map((f) => f.dir.clone().normalize());
    this.uniforms.mKeyDir.value = keyDirs.map((d) => d.clone().normalize());
    this.uniforms.mFillCol.value = fills.map((f) => f.weight);
  }

  /** Render every depth map. `hide` = objects that shouldn't cast (glass, decals, the sweep). */
  /** radius: of a sphere (m, around the origin) that holds the whole model */
  bake(renderer: THREE.WebGLRenderer, scene: THREE.Scene, hide: THREE.Object3D[], radius: number) {
    const R = radius * 1.04, D = R + 0.3;
    const cam = new THREE.OrthographicCamera(-R, R, R, -R, D - R, D + R);
    this.uniforms.mRange.value = 2 * R;
    this.uniforms.mSpan.value = 2 * R;
    const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    const prev = { target: renderer.getRenderTarget(), clear: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(), tm: renderer.toneMapping };
    const vis = hide.map((o) => o.visible);
    hide.forEach((o) => (o.visible = false));
    const bg = scene.background, ov = scene.overrideMaterial;
    scene.background = null;
    scene.overrideMaterial = depthMat;
    renderer.setClearColor(0xffffff, 1);
    const run = (rt: THREE.WebGLArrayRenderTarget, dirs: THREE.Vector3[], out: THREE.Matrix4[]) => {
      out.length = 0;
      dirs.forEach((d, i) => {
        const dir = d.clone().normalize();
        cam.position.copy(dir).multiplyScalar(D);
        cam.up.set(0, 1, 0);
        if (Math.abs(dir.y) > 0.95) cam.up.set(0, 0, -1);
        cam.lookAt(0, 0, 0);
        cam.updateMatrixWorld();
        out.push(new THREE.Matrix4().multiplyMatrices(bias, cam.projectionMatrix).multiply(cam.matrixWorldInverse));
        renderer.setRenderTarget(rt, i);
        renderer.clear();
        renderer.render(scene, cam);
      });
    };
    run(this.key, this.keyDirs, this.uniforms.mKeyM.value);
    run(this.fill, this.fills.map((f) => f.dir), this.uniforms.mFillM.value);
    scene.background = bg;
    scene.overrideMaterial = ov;
    hide.forEach((o, i) => (o.visible = vis[i]));
    renderer.setRenderTarget(prev.target);
    renderer.setClearColor(prev.clear, prev.alpha);
  }

  /** Teach a three material to use the bank (its single DirectionalLight is the key). */
  patch(mat: THREE.Material) {
    const NK = this.keyDirs.length, NF = this.fills.length, U = this.uniforms;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMesaW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvMesaW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      const pars = `
varying vec3 vMesaW;
uniform float mRange;
uniform float mSpan;
uniform highp sampler2DArray mKeyBank;
uniform highp sampler2DArray mFillBank;
uniform mat4 mKeyM[${NK}];
uniform mat4 mFillM[${NF}];
uniform vec3 mFillDir[${NF}];
uniform vec3 mKeyDir[${NK}];
uniform vec3 mSideDir[8];
uniform vec3 mSideCol;
uniform float mRot;
uniform vec2 mSpread;
// each tap is nudged along a golden-angle spiral, so the bank's discrete shadow copies blend
vec2 mesaSpiral(int i, int n, float radius) {
  float r = radius * sqrt((float(i) + 0.5) / float(n));
  float a = float(i) * 2.39996323 + mRot;
  return vec2(cos(a), sin(a)) * r / mSpan;
}
uniform vec3 mFillCol[${NF}];
uniform float mKeySize;
uniform float mFillSize;
// depth bias that grows with how grazing the light is (a texel spans more depth on a slope)
float mesaBias(vec3 n, vec3 l, float texel) {
  float c = clamp(dot(n, l), 0.08, 1.0);
  return (0.0004 + texel * 1.5 * sqrt(1.0 - c * c) / c) / mRange;
}
// one fetch: fill shadows are soft and the spiral nudge already blends the copies
float mesaTap1(highp sampler2DArray bank, int layer, vec3 c, float bias, float size) {
  if (c.x <= 0.0 || c.y <= 0.0 || c.x >= 1.0 || c.y >= 1.0 || c.z >= 1.0) return 1.0;
  return step(c.z - bias, texelFetch(bank, ivec3(ivec2(c.xy * size), layer), 0).r);
}
// 2x2 bilinear PCF on one layer
float mesaTap(highp sampler2DArray bank, int layer, vec3 c, float bias, float size) {
  if (c.x <= 0.0 || c.y <= 0.0 || c.x >= 1.0 || c.y >= 1.0 || c.z >= 1.0) return 1.0;
  vec2 p = c.xy * size - 0.5;
  vec2 f = fract(p);
  ivec2 i0 = ivec2(floor(p));
  int mx = int(size) - 1;
  float z = c.z - bias;
  float s00 = step(z, texelFetch(bank, ivec3(clamp(i0, ivec2(0), ivec2(mx)), layer), 0).r);
  float s10 = step(z, texelFetch(bank, ivec3(clamp(i0 + ivec2(1, 0), ivec2(0), ivec2(mx)), layer), 0).r);
  float s01 = step(z, texelFetch(bank, ivec3(clamp(i0 + ivec2(0, 1), ivec2(0), ivec2(mx)), layer), 0).r);
  float s11 = step(z, texelFetch(bank, ivec3(clamp(i0 + ivec2(1, 1), ivec2(0), ivec2(mx)), layer), 0).r);
  return mix(mix(s00, s10, f.x), mix(s01, s11, f.x), f.y);
}
`;
      const compute = `
  vec3 mWN = inverseTransformDirection(normalize(vNormal) * faceDirection, viewMatrix);
  float mesaKeyVis = 0.0;
  {
    float tx = mSpan / mKeySize;
    vec4 wp = vec4(vMesaW + mWN * tx, 1.0);
    for (int i = 0; i < ${NK}; i++) {
      vec4 c = mKeyM[i] * wp;
      c.xy += mesaSpiral(i, ${NK}, mSpread.x);
      mesaKeyVis += mesaTap(mKeyBank, i, c.xyz, mesaBias(mWN, mKeyDir[i], tx), mKeySize);
    }
    mesaKeyVis /= ${NK}.0;
  }
  vec3 mesaFill = vec3(0.0);
  {
    float tx = mSpan / mFillSize;
    vec4 wp = vec4(vMesaW + mWN * tx, 1.0);
    for (int i = 0; i < ${NF}; i++) {
      vec3 lv = normalize((viewMatrix * vec4(mFillDir[i], 0.0)).xyz);
      float nd = dot(normal, lv);
      if (nd <= 0.0) continue;
      vec4 c = mFillM[i] * wp;
      c.xy += mesaSpiral(i, ${NF}, mSpread.y);
      mesaFill += mFillCol[i] * nd * mesaTap1(mFillBank, i, c.xyz, mesaBias(mWN, mFillDir[i], tx), mFillSize);
    }
    for (int i = 0; i < 8; i++) mesaFill += mSideCol * max(dot(normal, normalize((viewMatrix * vec4(mSideDir[i], 0.0)).xyz)), 0.0) / 8.0;
  }
`;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + pars)
        .replace('#include <lights_fragment_begin>', compute + THREE.ShaderChunk.lights_fragment_begin
          .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= mesaKeyVis;')
          + '\n#if defined( RE_IndirectDiffuse )\n\tirradiance += mesaFill;\n#endif\n')
        // cap highlights below the half-float ceiling (65504) of the render targets. (No isnan/isinf
        // here: on Chrome's Metal backend they halve the frame rate.)
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor.rgb = min(gl_FragColor.rgb, vec3(256.0));');
    };
    mat.customProgramCacheKey = () => `mesa-bank-${NK}-${NF}`;
    mat.needsUpdate = true;
  }
}
