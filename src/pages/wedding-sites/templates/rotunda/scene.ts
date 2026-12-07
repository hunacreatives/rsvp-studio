// Rotunda's moving watercolour, outside React. One painting (ChatGPT watercolour, Dec 8 2026) drawn
// in WebGL with painted motion maps (assets made by ~/rsvp-teaser/rotunda/v2/prep.py):
//  - the cypresses are their own layer over a tree-less plate and lean with the wind from the base;
//  - shrubs, urn flowers and the garland bend as a whole, each bloom bobs as one solid piece
//    (never a fine warp: that read as "bubbles");
//  - the veil lifts through 22 morphed in-betweens of three painted keyframes, with the gusts;
//  - the painting washes in back to front with a wet front.
// One wind drives everything (gust): it pushes left, builds, peaks and eases. Clouds (the
// painting's own wash + a painted sheet of six) drift left; swallows flap (5 painted frames) and glide.
// The reply table is a second, smaller painting with the same wind. The opening is a bank of the
// same clouds that parts on Enter.

export const ASSETS = "/event-templates/rotunda/";

const META = {
  W: 1024,
  H: 1536,
  flap: { n: 5, w: 300, h: 229 },
  veil: { n: 22, cols: 5, rows: 5, box: [0.048828125, 0.6184895833333334, 0.595703125, 0.33203125] as [number, number, number, number] },
  reply: { W: 1024, H: 800 },
};
/** Where the scene starts inside the painting (its top is empty paper for the words). */
export const SCENE = 0.37;

const VS = `attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;

const HERO_FS = `precision mediump float;
uniform sampler2D uImg, uMot, uOrd, uBase, uVS; uniform float uVf, uG, uT, uRev; uniform vec4 uVbox; uniform vec3 uVgrid; uniform vec2 uPx; varying vec2 v;
vec3 strip(sampler2D T, vec4 box, vec3 grid, float f, vec2 p, vec3 fallback){
  vec2 bu = (p - box.xy) / box.zw;
  if (f < 0. || bu.x <= 0. || bu.y <= 0. || bu.x >= 1. || bu.y >= 1.) return fallback;
  float f0 = floor(f), f1 = min(f0 + 1., grid.z - 1.);
  vec2 g = grid.xy, c0 = vec2(mod(f0, g.x), floor(f0 / g.x)), c1 = vec2(mod(f1, g.x), floor(f1 / g.x));
  vec3 r = mix(texture2D(T, (c0 + bu) / g).rgb, texture2D(T, (c1 + bu) / g).rgb, f - f0);
  float e = smoothstep(0., .04, bu.x) * smoothstep(0., .04, bu.y) * smoothstep(0., .04, 1. - bu.x) * smoothstep(0., .04, 1. - bu.y);
  return mix(fallback, r, e);
}
void main(){
  vec4 mo = vec4(texture2D(uMot, v).rgb, texture2D(uOrd, v).g);
  float bend = -uG*1.1 + sin(uT*2.2 + v.x*4.)*.3 + sin(uT*3.4 + v.x*2.3)*.12;
  float p = mo.g;
  vec2 bob = step(.05, p) * vec2(sin(uT*2.4 + p*40.) - uG*.9, cos(uT*1.9 + p*27.)*.6);
  float lean = -uG*1.2 + sin(uT*2.6 + v.x*5.)*.35;
  float vl = -uG*.8 + sin(uT*2. + v.x*9.)*.4;
  vec2 d = (vec2(mo.r*bend*3.4 + mo.b*lean*2.2 + mo.a*vl*1.2, mo.a*cos(uT*.9+v.x*8.)*.8) + bob*1.7) * uPx;
  vec3 c = texture2D(uBase, v - d).rgb;
  vec3 b0 = c;
  c += strip(uVS, uVbox, uVgrid, uVf, v - d, b0) - b0;
  bool left = v.x < .5;
  float top = left ? 660./1536. : 595./1536., bot = left ? 1150./1536. : 1160./1536.;
  float hgt = pow(clamp((bot - v.y) / (bot - top), 0., 1.), 1.7);
  float s = -(.25 + .75*uG) + (left ? sin(uT*2.3)*.16 + sin(uT*3.7+1.)*.07 : sin(uT*2.1+1.7)*.16 + sin(uT*3.3)*.07);
  vec2 tv = v - vec2(s * hgt * 24., -abs(s) * hgt * hgt * 3.) * uPx;
  vec3 tc = texture2D(uImg, tv).rgb; float ta = texture2D(uOrd, tv).b;
  c = mix(c, tc, ta);
  float o = texture2D(uOrd, v).r;
  float k = smoothstep(o - .07, o, uRev);
  float wet = k * (1. - k) * 4.;
  gl_FragColor = vec4(1. - (1. - c) * k * (1. + .55 * wet), 1.);
}`;

const REPLY_FS = `precision mediump float; uniform sampler2D uI, uM, uO; uniform float uT, uR, uG; uniform vec2 uPx; varying vec2 v;
void main(){
  vec3 mo = texture2D(uM, v).rgb;
  float bend = -uG*1.1 + sin(uT*2.2 + v.x*4.)*.3 + sin(uT*3.4 + v.x*2.3)*.12;
  vec2 bob = step(.05, mo.g) * vec2(sin(uT*2.4 + mo.g*40.) - uG*.9, cos(uT*1.9 + mo.g*27.)*.6);
  vec2 cl = vec2(-uG*1.3 + sin(uT*2.9 + v.y*5.)*.45, sin(uT*2.5 + v.x*4.)*.35);
  vec2 d = (vec2(mo.r*bend*4.) + bob*1.6 + mo.b*cl*6.) * uPx;
  vec3 col = texture2D(uI, v - d).rgb;
  float o = texture2D(uO, v).r, k = smoothstep(o - .08, o, uR), wet = k * (1. - k) * 4.;
  gl_FragColor = vec4(1. - (1. - col) * k * (1. + .5 * wet), 1.);
}`;

/** The wind: gusts from the right (0 calm … 1 strongest), building once the paint is down. */
export function gust(t: number) {
  if (t < 4.5) return 0;
  const T = 2 * Math.PI, w = Math.min(1, (t - 4.5) / 2.5);
  const g = 0.45 + 0.32 * Math.sin((t * T) / 8 - 1.2) + 0.17 * Math.sin((t * T) / 3.3 + 1) + 0.08 * Math.sin((t * T) / 1.6);
  return Math.max(0, Math.min(1, g)) * w;
}

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.decoding = "async";
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });

type Uni = (n: string) => WebGLUniformLocation | null;
function makeGL(canvas: HTMLCanvasElement, fs: string) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const sh = (t: number, s: string) => {
    const o = gl.createShader(t)!;
    gl.shaderSource(o, s);
    gl.compileShader(o);
    return o;
  };
  const pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(pr, "p");
  gl.enableVertexAttribArray(ap);
  gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  // the maps' channels are data: no premultiplying, no colour management
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const U: Uni = (n) => gl.getUniformLocation(pr, n);
  const tex = (unit: number, img: HTMLImageElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  const fit = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1400 / r.width);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const draw = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return { gl, U, tex, fit, draw };
}

// the sky clouds (src -1 = the painting's own wash, 0..5 = the cloud sheet; k = width share of the card)
const SKY = [
  { src: -1, y: 0.0, k: 0.4, o: 0.9, v: 28, flip: false, x: 0.5 },
  { src: 0, y: 0.08, k: 0.42, o: 0.75, v: 40, flip: false, x: 0.02 },
  { src: 2, y: 0.2, k: 0.55, o: 0.7, v: 33, flip: false, x: 0.7 },
  { src: 3, y: 0.31, k: 0.38, o: 0.6, v: 50, flip: false, x: 0.22 },
  { src: 4, y: 0.41, k: 0.4, o: 0.65, v: 37, flip: true, x: -0.15 },
  { src: 1, y: 0.52, k: 0.24, o: 0.55, v: 58, flip: false, x: 0.58 },
  { src: 5, y: 0.6, k: 0.34, o: 0.5, v: 46, flip: true, x: 0.92 },
];
const SEQ = [0, 1, 2, 3, 4, 3, 2, 1];

export type SceneEls = {
  card: HTMLElement;
  words: HTMLElement;
  paint: HTMLCanvasElement;
  sky: HTMLElement;
  rpaint: HTMLCanvasElement | null;
  cover: HTMLElement | null;
  replyLink: () => HTMLElement | null;
};

/**
 * Starts the scene. `moving` false (builder, gallery card, reduced motion): both paintings are
 * drawn once, finished and still, with no cover. Returns the controls and a cleanup.
 */
export function startScene(els: SceneEls, opts: { moving: boolean; flow: boolean; onEntered?: () => void }) {
  const { moving, flow } = opts;
  let dead = false;
  const rafs = new Set<number>();
  const timers = new Set<number>();
  const raf = (f: (time: number) => void) => {
    const id = requestAnimationFrame((n) => {
      rafs.delete(id);
      if (!dead) f(n);
    });
    rafs.add(id);
  };
  const later = (f: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (!dead) f();
    }, ms);
    timers.add(id);
  };
  let t0 = 0; // when the invitation began (Enter)
  const now = () => (t0 ? (performance.now() - t0) / 1000 : 0);

  // ------------------------------------------------------------ layout: the words end just above the scene
  const layout = () => {
    const W = els.card.clientWidth;
    if (!W) return;
    const paintH = (W * META.H) / META.W, gap = W * 0.07, minPad = W * 0.12;
    els.words.style.paddingTop = "0px";
    const h = els.words.offsetHeight;
    const vh = flow ? Math.max(W * 1.9, minPad + h + gap + paintH * (1 - SCENE)) : els.card.clientHeight;
    const sceneTop = Math.max(minPad + h + gap, vh - paintH * (1 - SCENE));
    els.words.style.paddingTop = `${Math.max(minPad, sceneTop - gap - h)}px`;
    els.paint.style.top = `${sceneTop - paintH * SCENE}px`;
    if (flow) els.card.style.height = `${sceneTop + paintH * (1 - SCENE)}px`;
  };
  layout();

  // ------------------------------------------------------------ the hero painting
  const hero = makeGL(els.paint, HERO_FS);
  let heroReady = false;
  let begun = false;
  let vEase = 0, lastT = 0;
  const heroFrame = () => {
    if (!hero) return;
    const t = now(), dt = Math.max(0, t - lastT);
    lastT = t;
    const u = Math.min(t / 4.5, 1), e = u * u * (3 - 2 * u);
    const g = moving ? gust(t) : 0;
    vEase += (g - vEase) * Math.min(1, dt / 1.1);
    hero.gl.uniform1f(hero.U("uT"), moving ? t : 0);
    hero.gl.uniform1f(hero.U("uRev"), !moving ? 1.2 : begun ? -0.06 + 1.26 * e : -0.1);
    hero.gl.uniform1f(hero.U("uG"), g);
    hero.gl.uniform1f(hero.U("uVf"), moving && begun ? Math.min(1, Math.max(0, (vEase - 0.15) / 0.75)) * (META.veil.n - 1) : -1);
    hero.draw();
  };
  if (hero)
    Promise.all(["paint.webp", "motion.png", "order.png", "base.webp", "veilstrip.webp"].map((f) => loadImg(ASSETS + f)))
      .then(([img, mot, ord, base, vs]) => {
        if (dead) return;
        hero.tex(0, img);
        hero.tex(1, mot);
        hero.tex(2, ord);
        hero.tex(3, base);
        hero.tex(4, vs);
        const { gl, U } = hero;
        gl.uniform1i(U("uImg"), 0);
        gl.uniform1i(U("uMot"), 1);
        gl.uniform1i(U("uOrd"), 2);
        gl.uniform1i(U("uBase"), 3);
        gl.uniform1i(U("uVS"), 4);
        gl.uniform4f(U("uVbox"), ...META.veil.box);
        gl.uniform3f(U("uVgrid"), META.veil.cols, META.veil.rows, META.veil.n);
        gl.uniform2f(U("uPx"), 1 / META.W, 1 / META.H);
        hero.fit();
        heroReady = true;
        heroFrame();
        if (begun && moving) loopHero();
      })
      .catch(() => {});
  const loopHero = () => {
    const tick = () => {
      if (!document.hidden) heroFrame();
      raf(tick);
    };
    raf(tick);
  };

  // ------------------------------------------------------------ the reply table
  const reply = els.rpaint ? makeGL(els.rpaint, REPLY_FS) : null;
  let replyShown = 0, replyVisible = !moving;
  if (reply)
    Promise.all(["r_paint.webp", "r_motion.png", "r_order.png"].map((f) => loadImg(ASSETS + f)))
      .then(([i, m, o]) => {
        if (dead) return;
        reply.tex(0, i);
        reply.tex(1, m);
        reply.tex(2, o);
        const { gl, U } = reply;
        gl.uniform1i(U("uI"), 0);
        gl.uniform1i(U("uM"), 1);
        gl.uniform1i(U("uO"), 2);
        gl.uniform2f(U("uPx"), 1 / META.reply.W, 1 / META.reply.H);
        reply.fit();
        const frame = () => {
          const t = now();
          const u = replyShown ? Math.min(Math.max(0, performance.now() - replyShown) / 3200, 1) : 0, e = u * u * (3 - 2 * u);
          gl.uniform1f(U("uT"), moving ? t : 0);
          gl.uniform1f(U("uR"), !moving ? 1.2 : -0.08 + 1.28 * e);
          gl.uniform1f(U("uG"), moving ? gust(t) : 0);
          reply.draw();
        };
        frame();
        if (moving) {
          const tick = () => {
            if (replyVisible && !document.hidden) frame();
            raf(tick);
          };
          raf(tick);
        }
      })
      .catch(() => {});

  // ------------------------------------------------------------ sky clouds, drifting left with the wind
  const skyEls: HTMLImageElement[] = [];
  const startSky = () => {
    SKY.forEach((c) => {
      const i = new Image();
      i.src = ASSETS + (c.src < 0 ? "cloud.webp" : `cloud${c.src}.webp`);
      i.alt = "";
      i.style.opacity = String(c.o);
      els.sky.prepend(i);
      skyEls.push(i);
    });
    const s0 = performance.now();
    const step = (n: number) => {
      const W = els.card.clientWidth, r = els.paint.getBoundingClientRect(), k = els.card.getBoundingClientRect();
      const skyH = r.top - k.top + r.height * 0.4, t = (n - s0) / 1000;
      SKY.forEach((c, i) => {
        const w = W * c.k, span = W + w * 1.3;
        const x = ((((c.x * W - (t * W) / c.v) % span) + span) % span) - w * 1.15;
        skyEls[i].style.width = `${w}px`;
        skyEls[i].style.transform = `translate(${x}px,${c.y * skyH - w * 0.1}px) scale(${c.flip ? -1 : 1},${0.85 + 0.15 * c.k})`;
      });
      if (moving) raf(step);
    };
    raf(step);
  };

  // ------------------------------------------------------------ swallows: 5 painted wing frames, beats then a glide
  const startBirds = () => {
    const F = META.flap;
    const fly = () => {
      if (document.hidden) return later(fly, 3000);
      const W = els.card.clientWidth, H = els.card.clientHeight;
      const w = W * (0.1 + Math.random() * 0.05), h = (w * F.h) / F.w;
      const el = document.createElement("div");
      el.style.cssText = `width:${w}px;height:${h}px;background:url(${ASSETS}flap.webp) 0 0/${F.n * 100}% 100% no-repeat`;
      els.sky.appendChild(el);
      const kTop = els.card.getBoundingClientRect().top;
      const link = els.replyLink();
      const band = (link ? link.getBoundingClientRect().bottom - kTop : H * 0.45) + h * 0.5;
      const top = els.paint.getBoundingClientRect().top - kTop + els.paint.clientHeight * 0.4;
      const ltr = Math.random() < 0.55, y0 = band + Math.random() * Math.max(10, top - band), y1 = y0 + (Math.random() - 0.5) * (top - band) * 0.5;
      const dur = 8000 + Math.random() * 4000, ph0 = Math.random() * 6.28;
      const fps = 17 + Math.random() * 4, beats = 2 + Math.floor(Math.random() * 3), glide = 0.9 + Math.random() * 0.8;
      const s0 = performance.now();
      let last = -1;
      const step = (n: number) => {
        const u = (n - s0) / dur, t = (n - s0) / 1000;
        if (u >= 1) return el.remove();
        const flapT = (beats * SEQ.length) / fps, tc = t % (flapT + glide);
        const fi = tc < flapT ? SEQ[Math.floor(tc * fps) % SEQ.length] : 2;
        if (fi !== last) {
          el.style.backgroundPosition = `${(fi * 100) / (F.n - 1)}% 0`;
          last = fi;
        }
        const lift = tc < flapT ? -Math.sin(((tc * fps) / SEQ.length) * 2 * Math.PI) * h * 0.05 : ((tc - flapT) / glide) * h * 0.06;
        const x = ltr ? -w + (W + 2 * w) * u : W + w - (W + 2 * w) * u;
        const y = y0 + (y1 - y0) * u + Math.sin(u * 7 + ph0) * H * 0.006 + lift;
        el.style.transform = `translate(${x - w / 2}px,${y - h / 2}px) scaleX(${ltr ? 1 : -1}) rotate(${Math.cos(u * 7 + ph0) * 3}deg)`;
        raf(step);
      };
      raf(step);
      later(fly, dur * 0.7 + Math.random() * 4000);
    };
    later(fly, 4800);
  };

  // ------------------------------------------------------------ the opening: a bank of clouds that parts on Enter
  let opened = 0;
  const begin = () => {
    if (begun) return;
    begun = true;
    t0 = performance.now();
    opts.onEntered?.();
    if (heroReady && moving) loopHero();
    if (moving) {
      startSky();
      startBirds();
    }
  };
  const cover = els.cover;
  if (cover && moving) {
    const SRC = ["cloud_a.webp", ...[0, 1, 2, 3, 4, 5].map((i) => `cloud${i}_a.webp`)];
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const items: { cx: number; cy: number; k: number; o: number; flip: boolean; src: string; d: number }[] = [];
    for (let r = 0; r < 7; r++)
      for (let c = 0; c < 3; c++) {
        const cx = (c + 0.5) / 3 + rnd(-0.12, 0.12), cy = (r + 0.5) / 7 + rnd(-0.05, 0.05);
        if (Math.abs(cx - 0.5) < 0.2 && Math.abs(cy - 0.5) < 0.07) continue; // a calm clearing for the word
        items.push({ cx, cy, k: rnd(0.75, 1.25), o: rnd(0.4, 0.62), flip: Math.random() < 0.5, src: SRC[Math.floor(Math.random() * SRC.length)], d: rnd(-1, 1) });
      }
    for (let i = 0; i < 10; i++) items.push({ cx: rnd(0, 1), cy: rnd(0, 1), k: rnd(0.6, 1), o: rnd(0.25, 0.42), flip: Math.random() < 0.5, src: SRC[Math.floor(Math.random() * SRC.length)], d: rnd(-1, 1) });
    const imgs = items.map((it) => {
      const i = new Image();
      i.src = ASSETS + it.src;
      i.alt = "";
      i.style.opacity = String(it.o);
      cover.prepend(i);
      return i;
    });
    const s0 = performance.now();
    const place = (n: number) => {
      const w0 = cover.clientWidth, h0 = cover.clientHeight, t = (n - s0) / 1000;
      const p = opened ? Math.min(1, (n - opened) / 2600) : 0;
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      items.forEach((it, i) => {
        const w = w0 * it.k, side = it.cx < 0.5 ? -1 : 1;
        const drift = Math.sin(t * 0.25 + it.d * 3) * w0 * 0.02;
        const x = it.cx * w0 - w / 2 + drift + side * e * w0 * (0.75 + Math.abs(it.d) * 0.4);
        const y = it.cy * h0 - w * 0.25 - e * h0 * 0.06 * (1 - it.cy);
        imgs[i].style.width = `${w}px`;
        imgs[i].style.transform = `translate(${x}px,${y}px) scale(${(it.flip ? -1 : 1) * (1 + e * 0.25)},${1 + e * 0.25})`;
      });
      if (p < 1) raf(place);
      else cover.style.display = "none";
    };
    raf(place);
  } else {
    begin();
  }
  const enter = () => {
    if (opened || !cover || !moving) return;
    opened = performance.now();
    cover.classList.add("is-open");
    later(begin, 650); // the painting begins as the clouds clear
  };

  // ------------------------------------------------------------ resize
  const onResize = () => {
    layout();
    hero?.fit();
    reply?.fit();
    if (heroReady && !moving) heroFrame();
  };
  window.addEventListener("resize", onResize);
  document.fonts?.ready.then(() => !dead && onResize());

  return {
    enter,
    relayout: onResize,
    /** The reply table came into view (or left it): it washes in on its first arrival. */
    replyOpen(open: boolean) {
      if (open) {
        replyVisible = true;
        if (!replyShown) replyShown = performance.now() + 150;
      } else later(() => (replyVisible = !moving), 1600);
    },
    destroy() {
      dead = true;
      rafs.forEach(cancelAnimationFrame);
      timers.forEach(clearTimeout);
      window.removeEventListener("resize", onResize);
      skyEls.forEach((e) => e.remove());
      els.sky.querySelectorAll("div").forEach((e) => e.remove());
      cover?.querySelectorAll("img").forEach((e) => e.remove());
      // no loseContext(): React may mount the same canvas again (StrictMode), and a lost context never comes back
    },
  };
}
