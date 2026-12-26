/* eslint-disable */
// @ts-nocheck
// Ported 1:1 from the approved draft (~/rsvp-renders/yearend/draft/confetti.js).
// Live foil confetti: a few thousand pieces that gather into words. WebGL2, no library.
// World units are CSS pixels of the canvas, y down, z towards the viewer.
const hex=h=>{h=h.replace('#','');return [0,2,4].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4})};
const VS=`#version 300 es
precision highp float;
layout(location=0) in vec2 q;            // the piece's own corner, -1..1
layout(location=1) in vec4 pos;          // x y z size
layout(location=2) in vec3 rot;          // yaw, tumble, roll
layout(location=3) in vec4 look;         // aspect, round, curl, foil
layout(location=4) in vec3 ca;
layout(location=5) in vec3 cb;
uniform vec2 res; uniform float mixc; uniform float shadow;
out vec2 uv; out vec3 N; out vec3 T; out vec4 vlook; out vec3 col; out float vz; out vec2 sp; out float big;
void main(){
  float cy=cos(rot.x),sy=sin(rot.x),ct=cos(rot.y),st=sin(rot.y),cr=cos(rot.z),sr=sin(rot.z);
  mat3 Y=mat3(cy,sy,0.,-sy,cy,0.,0.,0.,1.),X=mat3(1.,0.,0.,0.,ct,st,0.,-st,ct),Z=mat3(cr,0.,-sr,0.,1.,0.,sr,0.,cr);
  mat3 M=Y*X*Z;
  vec2 half_=vec2(look.x,1.)*pos.w;
  vec3 l=vec3(q*half_,0.); l.z+=look.z*q.x*q.x*pos.w*.5;
  uv=q; big=1.; vlook=look; vz=pos.z; col=mix(ca,cb,mixc);
  vec3 w;
  if(shadow>.5){
    float soft=1.6+pos.z*.10; big=1.+soft/max(pos.w,1.);
    vec3 s=M*vec3(q*half_,0.); vec2 e=length(q)>0.?q*soft:q; 
    w=vec3(pos.xy+s.xy+mat2(cy,sy,-sy,cy)*e+vec2(1.1+pos.z*.34,1.9+pos.z*.62),0.);
  } else w=vec3(pos.xy,pos.z)+M*l;
  N=M*normalize(vec3(-look.z*q.x*1.1,0.,1.)); T=M*vec3(1.,0.,0.);
  float per=1./(1.-w.z/1500.); vec2 c=res*.5; vec2 o=c+(w.xy-c)*per; sp=o/res;
  gl_Position=vec4(o.x/res.x*2.-1.,1.-o.y/res.y*2.,shadow>.5?.98:(.5-w.z/1400.),1.);
}`;
const FS=`#version 300 es
precision highp float;
in vec2 uv; in vec3 N; in vec3 T; in vec4 vlook; in vec3 col; in float vz; in vec2 sp; in float big;
uniform float shadow,t,mixc; uniform vec2 light; uniform vec3 shc;
out vec4 o;
float box(vec2 p,vec2 c,vec2 h,float s){vec2 d=abs(p-c)-h;return smoothstep(s,-s,max(d.x,d.y));}
// a small studio: one tall window, one strip, a warm floor
vec3 room(vec3 r){
  vec2 p=r.xy/(abs(r.z)+.35);
  p-=light;
  float w=box(p,vec2(-.55,-.55),vec2(.34,.52),.16), s=box(p,vec2(.85,-.1),vec2(.10,.95),.10), g=box(p,vec2(.1,1.25),vec2(1.2,.3),.5);
  float up=smoothstep(1.1,-1.3,r.y);
  return vec3(.30,.285,.255)+up*vec3(.62,.60,.56)+w*vec3(3.0,2.85,2.55)+s*vec3(1.5,1.5,1.55)+g*vec3(.55,.42,.28);
}
void main(){
  float d;
  if(shadow>.5){
    vec2 a=abs(uv); d=vlook.y>.5?length(uv):max(a.x,a.y);
    float rd=length(uv); d=mix(d,rd,clamp((big-1.)*.8,0.,1.)); float k=smoothstep(1.,mix(.55,.0,clamp((big-1.)*.5,0.,1.)),d); o=vec4(shc,1.)*(k*.62/(1.+vz*.03)); return;
  }
  if(vlook.y>.5){ d=length(uv); float aa=fwidth(d); if(d>1.) discard; }
  vec3 n=normalize(N); if(n.z<0.) n=-n;
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  vec3 e=room(r+vec3((sp.x-.5)*.75+(sp.y-.5)*.35,(sp.y-.45)*.25,0.)*abs(r.z));
  float dif=clamp(dot(n,normalize(vec3(-.45,-.65,.75))),0.,1.);
  vec3 foil=col*e*1.12+max(e-1.5,0.)*.30;
  vec3 pap=col*(.38+.78*dif)+vec3(.02)*e;
  vec3 c=mix(pap,foil,vlook.w);
  c=c/(1.+max(max(c.r,c.g),c.b)*.22)*1.12;
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}`;
export const DARK=['#d9b26c','#d9b26c','#d2a95f','#dfbd80','#d9b26c','#c79a4c','#e6cb98','#d9b26c','#f0ede3','#bcc1a6'];
export const LIGHT=['#485245','#485245','#3d473b','#566151','#485245','#333529','#bca274','#4d5849','#c79a4c','#949b84'];

export function confetti(canvas,{count=5200,reduced=false,onFrame}={}){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'}); if(!gl) return null;
  const sh=(ty,s)=>{const x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
  const U=n=>gl.getUniformLocation(pr,n),u={res:U('res'),mixc:U('mixc'),shadow:U('shadow'),light:U('light'),shc:U('shc'),t:U('t')};
  const N=count,P=new Float32Array(N*4),V=new Float32Array(N*3),R=new Float32Array(N*3),W=new Float32Array(N),G=new Float32Array(N*4),L=new Float32Array(N*4),CA=new Float32Array(N*3),CB=new Float32Array(N*3),D=new Float32Array(N),S=new Float32Array(N*4),base=new Float32Array(N),loose=new Uint8Array(N);
  let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<N;i++){const k=rnd(),kind=rnd();base[i]=.8+.45*rnd();
    L.set(kind<.5?[1,1,0,1]:kind<.8?[1.9,0,.5+rnd()*.5,1]:[1.15,0,.25,1],i*4); const c=Math.floor(k*DARK.length);L[i*4+3]=(c>=8&&rnd()<.8)?0:1;
    CA.set(hex(DARK[c]),i*3);CB.set(hex(LIGHT[c]),i*3);
    S.set([rnd()*6.283,(rnd()-.5)*.5,(rnd()-.5)*.5,rnd()],i*4);R.set([S[i*4],rnd()*6,0],i*3);
  }
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const buf=(loc,data,size,div,usage)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,usage);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(loc,div);return b};
  // a strip of 6 columns, so a curled piece really bends
  const q=[];for(let i=0;i<6;i++){const a=-1+i/3,b=-1+(i+1)/3;q.push(a,-1,b,-1,a,1,a,1,b,-1,b,1)}
  buf(0,new Float32Array(q),2,0,gl.STATIC_DRAW);const bp=buf(1,P,4,1,gl.DYNAMIC_DRAW),br=buf(2,R,3,1,gl.DYNAMIC_DRAW);buf(3,L,4,1,gl.STATIC_DRAW);buf(4,CA,3,1,gl.STATIC_DRAW);buf(5,CB,3,1,gl.STATIC_DRAW);
  let w=0,h=0,mixc=0,mixTo=0,clock=0,since=0,anchor=()=>0,lastA=0,shape=null,unit=3,lx=0,ly=0,lt=[0,0],ptr=null,raf=0,last=0,dead=false,paused=false,vort=0;
  const size=()=>{const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,r.width<700?2.5:2);w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);gl.viewport(0,0,canvas.width,canvas.height)};
  size();
  /** Points spread evenly inside what `draw` paints (in canvas px), n of them. */
  function points(draw,n){
    const c=document.createElement('canvas'),k=2;c.width=w*k;const H=draw.height;c.height=H*k;const x=c.getContext('2d',{willReadFrequently:true});x.scale(k,k);x.fillStyle='#000';draw(x);
    const im=x.getImageData(0,0,c.width,c.height).data,on=(a,b)=>{a=a*k|0;b=b*k|0;return a>=0&&b>=0&&a<c.width&&b<c.height&&im[(b*c.width+a)*4+3]>110};
    let area=0;for(let i=3;i<im.length;i+=4)if(im[i]>110)area++;area/=k*k;
    const run=s=>{const o=[];const dy=s*.866;let row=0;for(let b=0;b<H;b+=dy,row++)for(let a=(row%2)*s/2;a<w;a+=s)if(on(a,b))o.push(a,b);return o};
    let s=Math.sqrt(area/n/.866),o=run(s);for(let i=0;i<7&&o.length/2>n;i++){s*=1.012;o=run(s)}
    const out=[];for(let i=0;i<o.length;i+=2){const a=o[i]+(rnd()-.5)*s*.5,b=o[i+1]+(rnd()-.5)*s*.5,r=s*.95;let e=0;for(let j=0;j<8;j++)if(!on(a+Math.cos(j*.785)*r,b+Math.sin(j*.785)*r))e++;if(!on(a,b))out.push(o[i],o[i+1],.62);else out.push(a,b,e?.74:1)}
    return {pts:out,s};
  }
  /** Sends every piece to a new shape. how: 'rain' | 'gust' | 'burst' | 'set' */
  function to(sh_,how='gust'){
    vort=how==='gust'?1:0;shape=sh_;anchor=sh_.anchor||(()=>0);lastA=anchor();since=0;
    const spare=Math.round(N*(sh_.spare??.03)),ex=sh_.extra||[],got=sh_.draw?points(sh_.draw,N-spare-ex.length/3):{pts:sh_.pts,s:sh_.s||6},s=got.s,pts=ex.length?got.pts.concat(ex):got.pts;unit=Math.max(1.5,s*(sh_.k||.8));
    const m=pts.length/3,ord=Array.from({length:N},(_,i)=>i),tg=Array.from({length:m},(_,i)=>i);
    // neighbours stay loosely together, so the swarm moves in sheets, not as noise
    const key=(x,y)=>x+y*.35+(rnd()-.5)*w*.28;
    if(how!=='set'){const ko=ord.map(i=>key(P[i*4],P[i*4+1])),kt=tg.map(i=>key(pts[i*3],pts[i*3+1]));ord.sort((a,b)=>ko[a]-ko[b]);tg.sort((a,b)=>kt[a]-kt[b])}
    // the ones left over are spread through the line, not all at one end
    const over=N-m;let e=0,ti=0;
    for(let k=0;k<N;k++){const i=ord[k];
      if(ti<m&&Math.floor((k+1)*over/N)===e){const j=tg[ti++];loose[i]=0;G[i*4]=pts[j*3];G[i*4+1]=pts[j*3+1];G[i*4+2]=rnd()*3;G[i*4+3]=unit*base[i]*pts[j*3+2]*(L[i*4]>1.5?.62:.92)}
      else{e++;loose[i]=1;G[i*4]=rnd()*w;G[i*4+1]=0;G[i*4+2]=8+rnd()*60;G[i*4+3]=Math.min(unit,3.4)*base[i]*.9}
      const nx=G[i*4]/w,ny=G[i*4+1]/h;
      if(how==='rain'){P[i*4]=G[i*4]+(rnd()-.5)*w*.5;P[i*4+1]=-20-rnd()*h*1.25;P[i*4+2]=rnd()*150;P[i*4+3]=G[i*4+3];V[i*3]=0;V[i*3+1]=350+rnd()*350;V[i*3+2]=0;D[i]=.3+nx*.75+rnd()*.35}
      else if(how==='set'){P[i*4]=G[i*4];P[i*4+1]=loose[i]?rnd()*h:G[i*4+1]+lastA;P[i*4+2]=G[i*4+2];P[i*4+3]=G[i*4+3];V[i*3]=V[i*3+1]=V[i*3+2]=0;D[i]=0;R[i*3+1]=0;W[i]=0}
      else if(how==='rise'){const c=(P[i*4]/w-.5);V[i*3]+=-c*w*(.5+rnd()*.7)+(rnd()-.5)*w*.5;V[i*3+1]+=-h*(1+rnd()*1.15);V[i*3+2]+=rnd()<.02?900+rnd()*700:60+rnd()*260;D[i]=.5+nx*.4+rnd()*.3}
      else if(how==='burst'){const a=-1.57+(rnd()-.5)*1.9,f=500+rnd()*1100;V[i*3]+=Math.cos(a)*f;V[i*3+1]+=Math.sin(a)*f;V[i*3+2]+=(rnd()-.3)*600;D[i]=.75+rnd()*.5}
      else{const a=Math.atan2((P[i*4+1]-h*.45)/h,(P[i*4]-w*.5)/w)+(rnd()-.5)*.8,f=.7+rnd()*.7;V[i*3]+=-Math.sin(a)*w*1.7*f;V[i*3+1]+=Math.cos(a)*h*.5*f-h*.1;V[i*3+2]+=rnd()<.025?1500+rnd()*900:80+rnd()*330;D[i]=.62+(a+3.1416)/6.283*.35+nx*.25+rnd()*.15}
    }
    if(how==='rain'||how==='set')mixc=mixTo;
  }
  function step(dt){
    clock+=dt;since+=dt;const A=anchor(),dA=A-lastA;lastA=A;mixc+=(mixTo-mixc)*(1-Math.exp(-dt*4.5));
    for(let i=0;i<N;i++){const a=i*4,b=i*3;let x=P[a],y=P[a+1],z=P[a+2],vx=V[b],vy=V[b+1],vz=V[b+2];
      if(loose[i]&&since>D[i]){ // these keep falling, slowly, for as long as the page is open
        const f=S[a+3]*6.28;vx+=((Math.sin(clock*.9+f)*26)-vx)*dt*1.6;vy+=((60+S[a+3]*60)-vy)*dt*1.3;vz+=((G[a+2]-z)*.8-vz)*dt*2;y+=dA*.55;
        if(y>h+30){y=h+30;vy=0}if(x<-20)x=w+15;else if(x>w+20)x=-15;W[i]+=((1.3+S[a+3]*1.9)-W[i])*dt*2;R[b+1]+=W[i]*dt;R[b+2]+=(Math.sin(clock*1.1+f)*.6-R[b+2])*dt*2;R[b]+=dt*.35;
      }else{
        const g=since-D[i],on=g<=0?0:Math.min(1,g/.7),e=on*on*(3-2*on);y+=dA*(.35+.65*e);
        const gx=G[a],gy=G[a+1]+A,gz=G[a+2];
        // the air it flies through
        const f=1-e,k1=.0075,nx=Math.sin(y*k1+clock*1.7)+Math.sin((x+y)*.011-clock*1.1),ny=Math.cos(x*k1-clock*1.4)+Math.sin((x-y)*.009+clock*.9);
        const K=95*e,C=(17*e+1.7);
        const ox=(x-w*.5)/(w*.36),oy=(y-h*.45)/(h*.23),od=Math.sqrt(ox*ox+oy*oy)+.001,pull=(od-1)*f*vort,sw=f*vort;
        vx+=((gx-x)*K-vx*C+nx*300*f+(-oy/od*w*4.2)*sw-ox/od*pull*w*7)*dt;vy+=((gy-y)*K-vy*C+(ny*260+150*(1-vort))*f+(ox/od*h*2.1)*sw-oy/od*pull*h*9)*dt;vz+=((gz-z)*K*.8-vz*C+(60-z)*3*f)*dt;
        if(ptr){const dx=x-ptr.x,dy=y-ptr.y,d2=dx*dx+dy*dy,rr=ptr.r*ptr.r;if(d2<rr){const d=Math.sqrt(d2)||1,p=(1-d/ptr.r);const F=p*p*5200*ptr.s;vx+=(dx/d*F-dy/d*F*.35+ptr.vx*p*7)*dt;vy+=(dy/d*F+dx/d*F*.35+ptr.vy*p*7)*dt;vz+=p*3000*ptr.s*dt}}
        const sp=Math.sqrt(vx*vx+vy*vy+vz*vz);
        // it tumbles as fast as it flies, and lands flat with a small lean of its own
        const want=Math.min(16,sp*.03);if(sp>45){W[i]+=(want-W[i])*Math.min(1,dt*7);R[b+1]+=W[i]*dt}else{const t0=Math.round(R[b+1]/3.14159)*3.14159+S[a+1];W[i]+=((t0-R[b+1])*60-W[i]*13)*dt;R[b+1]+=W[i]*dt}
        const tr=sp>45?Math.sin(clock*5+S[a+3]*6)*.7:S[a+2];R[b+2]+=(tr-R[b+2])*Math.min(1,dt*6);R[b]+=(S[a]-R[b])*dt*2+(sp>45?dt*1.5:0);
        if(z<0){z=0;if(vz<0)vz=0}
      }
      P[a]=x+vx*dt;P[a+1]=y+vy*dt;P[a+2]=Math.min(1050,z+vz*dt);V[b]=vx;V[b+1]=vy;V[b+2]=vz;P[a+3]+=(G[a+3]-P[a+3])*Math.min(1,dt*3.5);
    }
    if(ptr){ptr.s*=Math.exp(-dt*(ptr.down?1.2:5));ptr.vx*=.9;ptr.vy*=.9;if(ptr.s<.02)ptr=null}
    lx+=(lt[0]-lx)*dt*3;ly+=(lt[1]-ly)*dt*3;
  }
  function draw(){
    gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.bufferSubData(gl.ARRAY_BUFFER,0,P);gl.bindBuffer(gl.ARRAY_BUFFER,br);gl.bufferSubData(gl.ARRAY_BUFFER,0,R);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(u.res,w,h);gl.uniform1f(u.mixc,mixc);
    gl.uniform2f(u.light,Math.sin(clock*.32+.4)*.42+.05,.05);
    const s=[.055,.065,.05].map((v,i)=>v*(1-mixc)+[.22,.19,.14][i]*mixc);gl.uniform3f(u.shc,...s);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.uniform1f(u.shadow,1);gl.blendEquation(gl.MAX);gl.drawArraysInstanced(gl.TRIANGLES,0,36,N);gl.blendEquation(gl.FUNC_ADD);
    gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.uniform1f(u.shadow,0);gl.drawArraysInstanced(gl.TRIANGLES,0,36,N);
  }
  function frame(now){if(dead)return;raf=requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000||.016);last=now;if(document.hidden||paused)return;const n=dt>.02?Math.min(3,Math.ceil(dt/.0167)):1;for(let i=0;i<n;i++)step(dt/n);draw();onFrame&&onFrame()}
  return {
    to,step,draw,N,get w(){return w},get h(){return h},resize(){size()},start(){last=performance.now();raf=requestAnimationFrame(frame)},
    pause(v){paused=v},tone(v,now){mixTo=v;if(now)mixc=v},light(x,y){lt=[x,y]},
    touch(x,y,vx,vy,down){const r=Math.min(120,w*.2);ptr={x,y,vx,vy,r,s:Math.min(1,(ptr?ptr.s:0)+.35),down}},
    stop(){dead=true;cancelAnimationFrame(raf);gl.getExtension('WEBGL_lose_context')?.loseContext()},
  };
}
