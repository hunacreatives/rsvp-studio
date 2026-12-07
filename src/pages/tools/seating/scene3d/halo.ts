// The table outline (hover pulses it, the selected table holds it) and the soft shadow under a
// lifted table. Each is drawn once per table, top down, from the table's outline grown to take in
// its chairs: white on black, read as a mask. The outline is never part of the model's image: it
// is laid over the finished frame (engine.ts), so the picture keeps refining underneath it.
import * as THREE from "three";
import type { Built } from "./build";

type BT = Built["tables"][number];
export type Foot = { w: number; h: number; cx: number; cy: number; tex: THREE.CanvasTexture };

/** chairs reach about 75 cm (15 model mm) out from a table's edge; cocktail tables have none */
const reach = (t: BT) => (t.chairs ? 15 : 4);

function draw(t: BT, pad: number, paint: (g: CanvasRenderingContext2D, grown: (d: number, ink: string) => void, k: number) => void): Foot {
  const xs = t.foot.map((p) => p[0]), ys = t.foot.map((p) => p[1]);
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  const w = x1 - x0, h = y1 - y0, k = Math.min(8, 1536 / Math.max(w, h)); // px per model mm
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(w * k);
  cv.height = Math.ceil(h * k);
  const g = cv.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, cv.width, cv.height);
  // the outline grown by d mm: filled, plus a round-joined stroke 2d wide (model y runs up)
  const grown = (d: number, ink: string) => {
    g.fillStyle = g.strokeStyle = ink;
    g.beginPath();
    t.foot.forEach(([x, y], i) => (i ? g.lineTo((x - x0) * k, (y1 - y) * k) : g.moveTo((x - x0) * k, (y1 - y) * k)));
    g.closePath();
    g.fill();
    if (d > 0) { g.lineWidth = 2 * d * k; g.lineJoin = "round"; g.stroke(); }
  };
  paint(g, grown, k);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  return { w, h, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, tex };
}

/** A 5 cm line around the table and its chairs, a soft glow outside it, a faint wash inside. */
export function haloFoot(t: BT): Foot {
  const d = reach(t), line = 1.0;
  return draw(t, d + 8, (g, grown, k) => {
    g.filter = `blur(${2.6 * k}px)`;
    grown(d + line + 0.6, "rgba(255,255,255,0.5)");
    g.filter = "none";
    grown(d + line, "#000");
    g.filter = `blur(${0.12 * k}px)`;
    grown(d + line, "#fff");
    g.filter = `blur(${0.3 * k}px)`;
    grown(d, "rgb(26,26,26)");
  });
}

/** The soft shadow a table and its chairs throw on the board while lifted. */
export function liftFoot(t: BT): Foot {
  const d = t.chairs ? 10 : 2;
  return draw(t, d + 12, (g, grown, k) => {
    g.filter = `blur(${3.5 * k}px)`;
    grown(d, "#fff");
  });
}

/** The outline's material: tinted, masked, and hidden wherever something in the model stands
 *  in front of it (read from a depth pass of the model, same camera). */
export function haloMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      tMask: { value: null }, tDepth: { value: null }, color: { value: new THREE.Vector3() } /* display (sRGB) values: drawn straight to the screen */, strength: { value: 0 },
      res: { value: new THREE.Vector2(1, 1) }, near: { value: 0.005 }, far: { value: 40 },
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      #include <packing>
      uniform sampler2D tMask, tDepth; uniform vec3 color; uniform float strength, near, far; uniform vec2 res;
      varying vec2 vUv;
      void main(){
        float m = texture2D(tMask, vUv).r * strength;
        if (m < 0.004) discard;
        float sz = perspectiveDepthToViewZ(texture2D(tDepth, gl_FragCoord.xy / res).x, near, far);
        float fz = perspectiveDepthToViewZ(gl_FragCoord.z, near, far);
        m *= 1.0 - smoothstep(0.0003, 0.0009, sz - fz); // a chair, a table or a wall in front
        m *= smoothstep(-0.0012, -0.0006, sz - fz);     // nothing under it (past a stage's edge)
        gl_FragColor = vec4(color, m);
      }`,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  });
}
