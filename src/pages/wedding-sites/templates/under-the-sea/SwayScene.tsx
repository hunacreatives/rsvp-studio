import { useEffect, useRef } from "react";

/** How far a white part of the map moves, in the picture's pixels (scripts/under-the-sea-chest.mjs has the same). */
const MOST = 18;
const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
// plants: a slow swell and a smaller, quicker one; the higher up and further across, the later, so a bend climbs each one.
// water: it ripples (most at the surface), sunbeams drift across it, and their light plays on the sand
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D pic,map;uniform vec2 size;uniform float t;
float net(vec2 p){p+=vec2(sin(p.y*1.3+t*.7),cos(p.x*1.1-t*.6))*.9;p+=vec2(sin(p.y*2.1-t*.5),cos(p.x*1.9+t*.8))*.45;
return pow(1.-abs(sin(p.x)*.5+cos(p.y)*.5),7.);}
void main(){vec2 q=v*size;vec3 m=texture2D(map,v).rgb;float far=m.r*${MOST.toFixed(1)};
float a=q.x*.011+q.y*.008;
float s=.78*sin(t*1.05+a)+.22*sin(t*2.3+a*1.9+1.);
float top=1.-smoothstep(60.,330.,q.y);
vec2 w=vec2(sin(q.y*.045+t*1.3)+.6*sin(q.y*.021-t*.8+q.x*.012),.7*sin(q.x*.03+t*1.1)+.5*sin(q.x*.013+q.y*.02-t*.9))*m.g*(2.4+7.*top);
vec3 c=texture2D(pic,(q-vec2(far*s,far*.12*s)-w)/size).rgb;
float u=q.x+q.y*.42;
float beam=pow(.5+.5*sin(u*.021+t*.23+.8*sin(u*.007-t*.17)),5.)+.6*pow(.5+.5*sin(u*.037-t*.31),7.);
c+=vec3(.9,1.,.96)*m.g*beam*.17*(1.-smoothstep(250.,950.,q.y));
c+=vec3(.9,1.,1.)*m.g*top*net(q*vec2(.02,.038))*.2;
c+=vec3(1.,.97,.86)*m.b*net(q*vec2(.024,.04))*.13;
gl_FragColor=vec4(c,1.);}`;

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });

/**
 * The painted scene, moving: its plants and corals sway, its water ripples and the light plays in it. Drawn over the still picture (the same size and crop), each part
 * moved as the map says. Rests while it's off the screen. Without WebGL the still picture under it shows.
 */
export default function SwayScene({ picture, map }: { picture: string; map: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let off = false, frame = 0, seen = true, last = 0;
    let gl: WebGLRenderingContext | null = null;
    const hide = () => {
      off = true;
      canvas.style.opacity = "0";
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
    });
    io.observe(canvas);
    canvas.addEventListener("webglcontextlost", hide);
    Promise.all([load(picture), load(map)])
      .then(([pic, far]) => {
        if (off) return;
        canvas.width = pic.naturalWidth;
        canvas.height = pic.naturalHeight;
        gl = canvas.getContext("webgl", { alpha: false, antialias: false });
        const prog = gl?.createProgram();
        if (!gl || !prog) return;
        const g = gl;
        for (const [kind, code] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) {
          const sh = g.createShader(kind);
          if (!sh) return;
          g.shaderSource(sh, code);
          g.compileShader(sh);
          g.attachShader(prog, sh);
        }
        g.bindAttribLocation(prog, 0, "p");
        g.linkProgram(prog);
        if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;
        g.useProgram(prog);
        g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
        g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
        g.enableVertexAttribArray(0);
        g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
        [pic, far].forEach((img, i) => {
          g.activeTexture(g.TEXTURE0 + i);
          g.bindTexture(g.TEXTURE_2D, g.createTexture());
          g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img);
          for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
        });
        g.uniform1i(g.getUniformLocation(prog, "pic"), 0);
        g.uniform1i(g.getUniformLocation(prog, "map"), 1);
        g.uniform2f(g.getUniformLocation(prog, "size"), canvas.width, canvas.height);
        g.viewport(0, 0, canvas.width, canvas.height);
        const time = g.getUniformLocation(prog, "t");
        const draw = (now: number) => {
          if (off) return;
          frame = requestAnimationFrame(draw);
          // thirty times a second is smooth enough for something this slow
          if (!seen || now - last < 30) return;
          last = now;
          g.uniform1f(time, now / 1000);
          g.drawArrays(g.TRIANGLES, 0, 3);
          canvas.style.opacity = "1";
        };
        frame = requestAnimationFrame(draw);
      })
      .catch(() => {});
    return () => {
      off = true;
      cancelAnimationFrame(frame);
      io.disconnect();
      canvas.removeEventListener("webglcontextlost", hide);
    };
  }, [picture, map]);
  return <canvas ref={ref} style={{ opacity: 0 }} />;
}
