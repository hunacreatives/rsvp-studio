// Flat, bendy character rig. Every character is a pure function of time: draw(t) -> svg string.
const INK='#15132b',{sin,cos,PI,abs,min,max,floor}=Math,f1=n=>(+n).toFixed(1),lerp=(a,b,k)=>a+(b-a)*k,sm=k=>k*k*(3-2*k);
const key=(p,ks)=>{for(let i=1;i<ks.length;i++)if(p<=ks[i][0]){const[a,x]=ks[i-1],[b,y]=ks[i];return lerp(x,y,sm((p-a)/(b-a||1)))}return ks[ks.length-1][1]};
const el=(d,f,e='')=>`<path d="${d}" fill="${f}" ${e}/>`,ln=(d,c,w=8,e='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${e}/>`;
const ov=(x,y,rx,ry,f,e='')=>`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${f}" ${e}/>`,ci=(x,y,r,f,e)=>ov(x,y,r,r,f,e);
const g=(tr,s,e='')=>`<g transform="${tr}" ${e}>${s}</g>`,mv=(x,y,a=0,sx=1,sy=sx)=>`translate(${f1(x)} ${f1(y)}) rotate(${f1(a)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`;
// spine: local x right, local y negative going up from the hip
function spine(X,Y,H,{lean=0,bend=0,sq=1}={}){const sx=1/Math.sqrt(sq);
 const c=u=>{const b=abs(bend)<1e-3?1e-3:bend,k=b/H,a=lean+k*u;return[(cos(lean)-cos(a))/k*sq,-(sin(a)-sin(lean))/k*sq,a]};
 const at=(x,y)=>{const[cx,cy,a]=c(-y);x*=sx;return[X+cx+x*cos(a),Y+cy+x*sin(a),a]};
 const warp=d=>{const T=d.match(/[MLCQZ]|-?\d*\.?\d+/g);let o='',i=0,cur=[0,0],cmd='';const n=()=>+T[i++];
  while(i<T.length){if(/[A-Z]/.test(T[i]))cmd=T[i++];if(cmd=='Z'){o+='Z';continue}
   const q=cmd=='C'?3:cmd=='Q'?2:1,ps=[];for(let j=0;j<q;j++)ps.push([n(),n()]);
   if(cmd=='L'){const e=ps[0];ps.unshift([lerp(cur[0],e[0],1/3),lerp(cur[1],e[1],1/3)],[lerp(cur[0],e[0],2/3),lerp(cur[1],e[1],2/3)])}
   cur=ps[ps.length-1];o+=(cmd=='L'?'C':cmd)+ps.map(p=>{const w=at(...p);return f1(w[0])+' '+f1(w[1])}).join(' ');if(cmd=='M')cmd='L'}return o};
 return{at,warp,on:(x,y,s,sc=1)=>{const p=at(x,y);return g(mv(p[0],p[1],p[2]*180/PI,sc),s)}}}
const limb=(a,b,k,c,w=20)=>{const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;return ln(`M${f1(a[0])} ${f1(a[1])}Q${f1(mx-dy/L*k)} ${f1(my+dx/L*k)} ${f1(b[0])} ${f1(b[1])}`,c,w)};
const mitt=(p,a,c,f=1,k=1)=>g(mv(p[0],p[1],a,f*k,k),ov(0,-4,16,18,c)+g('rotate(52 13 3)',ov(14,-1,6.5,10,c)));const hand=mitt;
const open=(p,a,c,f=1)=>mitt(p,a,c,-f,1.12);
const fist=(p,c)=>ov(p[0],p[1],18,17,c);
const shoe=(x,y,d,c,sole='#fff',a=0,h=20)=>g(mv(x,y,a,d,1),el(`M-14 -${h}H10V-16C14 -10 22 -12 30 -8C36 -5 36 0 36 0H-14Z`,c)+el('M-16 -5H36C38 -5 38 4 34 4H-14C-18 4 -18 -5 -16 -5Z',sole));
const eye=(x,y,r,{lx=0,ly=0,lid=0,low=0,c='#000',pr=.46,ry=1}={})=>{const L=(k,s)=>{if(k<=0.01)return'';if(k>=.99)k=.99;const h=-1+2*k,q=r+1.5,w=Math.sqrt(q*q-h*h*r*r)/r;return el(`M${f1(-w*r)} ${f1(s*h*r)}A${q} ${q} 0 ${k>.5?1:0} ${s>0?1:0} ${f1(w*r)} ${f1(s*h*r)}Z`,c)+ln(`M${f1(-w*r-1)} ${f1(s*h*r)}H${f1(w*r+1)}`,INK,5)};
 return g(mv(x,y,0,1,ry),ci(0,0,r,'#fff')+ci(lx*r*(1-pr)*.85,ly*r*(1-pr)*.85,r*pr,INK)+L(lid,1)+L(low,-1))};
const blink=(t,T=3.7,o=0)=>{const p=((t+o)%T)/T;return p>.96?sin((p-.96)/.04*PI):0};
const shade=(x,w,k=1)=>ov(x,404,w*k,9*k,'#15132b','opacity=".14"');
const wrap=s=>`<svg viewBox="0 0 400 430" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;

const FIVE=[
{name:'The Tired One',old:'The Tired One',bg:'#ffd36b',T:6.4,draw(t){const p=(t%6.4)/6.4,c='#a271c7',d='#8c5ab3';
 const bend=key(p,[[0,.42],[.2,.5],[.3,.44],[.56,1.12],[.6,1.14],[.635,-.12],[.67,.04],[.74,.02],[1,.42]]),lid=key(p,[[0,.56],[.2,.66],[.3,.6],[.5,1],[.6,1],[.63,0],[.74,0],[.86,.4],[1,.56]]),jolt=key(p,[[0,0],[.6,0],[.635,1],[.76,1],[.84,0],[1,0]]);
 const hop=key(p,[[0,0],[.605,0],[.63,12],[.66,0],[1,0]]),Y=352-hop,s=spine(182,Y,214,{bend,lean:-.06,sq:1+jolt*.05-sin(p*PI*6)*.012});
 const body='M-62 -4C-68 -60 -54 -130 -53 -190C-53 -208 -44 -214 -26 -215C0 -217 18 -216 34 -213C50 -210 56 -202 56 -186C56 -130 72 -64 68 -4C66 12 52 14 2 14C-50 14 -60 10 -62 -4Z';
 const sL=s.at(-50,-112),sR=s.at(58,lerp(-84,-106,jolt)),drag=(1-jolt),hL=[lerp(74,sL[0]-46,jolt),lerp(384,sL[1]+30,jolt)],hR=[lerp(max(262,sR[0]+22),sR[0]+50,jolt),lerp(388,sR[1]+22,jolt)];
 const tip=bend*26+jolt*-60,cap=el(`M-60 8C-58 -44 -6 -72 40 -52C72 -38 ${f1(92+tip*.2)} ${f1(-20+tip*.7)} ${f1(100-tip*.2)} ${f1(26+tip)}C84 ${f1(2+tip*.4)} 74 -6 60 6Z`,'#88daff')+ln('M-20 -46Q-4 -30 2 -4M30 -54Q46 -34 42 -8','#4fb4e6',11)+ci(100-tip*.2,34+tip,15,'#fff')+el('M-66 -6C-66 -14 -60 -16 -54 -16H56C64 -16 66 -12 66 -4C66 6 64 10 56 10H-56C-64 10 -66 4 -66 -6Z','#fff');
 const m=lid>.93?ov(4,-92,9,7+sin(t*2.4)*3,INK):jolt>.5?ov(4,-90,11,13,INK):ln('M-12 -88Q4 -100 20 -88',INK,7);
 const face=eye(-22,-144,21,{lid:max(lid,blink(t)*.98),c:d,ly:.35*drag,lx:.1,pr:lerp(.46,.3,jolt)})+eye(28,-144,21,{lid:max(lid,blink(t)*.98),c:d,ly:.35*drag,lx:.1,pr:lerp(.46,.3,jolt)})+ln('M-38 -114Q-22 -106 -8 -113M14 -113Q28 -106 44 -114',d,5);
 const F=s.at(0,-120);const zz=[0,1,2].map(i=>{const q=(p-.4-i*.05)/.24;if(q<0||q>1)return'';const o=min(1,q*5,(1-q)*4);return g(mv(F[0]+96+i*16+q*24,F[1]-64-q*70,-8+i*8,.7+i*.28),ln('M-10 -11H10L-10 11H10',INK,6),`opacity="${o.toFixed(2)}"`)}).join('');
 return wrap(shade(186,92)+limb([156,Y-4],[152,388],0,d,24)+limb([212,Y-4],[218,388],0,d,24)+ov(212,394,24,10,d)+g(mv(146,400),el('M-34 0C-36 -16 -20 -24 -4 -24C14 -24 26 -14 26 0C26 6 -34 6 -34 0Z','#f8add2')+el('M-36 -2H27V6H-32C-36 6 -37 0 -36 -2Z','#d982ad'))
 +limb(sL,hL,14*drag+jolt*-14,d,25)+hand(hL,jolt>.5?-70:160,d,jolt>.5?1:-1)+el(s.warp(body),c)+s.on(4,0,'')+g((a=>mv(a[0],a[1],a[2]*180/PI))(s.at(0,-120)),g('translate(0 120)',face+m))+s.on(2,-206,cap)+limb(sR,hR,-12*drag+jolt*14,d,25)+hand(hR,jolt>.5?70:190,d,jolt>.5?-1:1)+zz)}},

{name:'The Overthinker',old:'The Overthinker',bg:'#88daff',T:6,draw(t){const p=(t%6)/6,c='#f5a52f',d='#e58d1a';
 const tilt=sin(t*1.05)*5,look=t*2.1,pop=key(p,[[0,0],[.86,0],[.9,1],[1,0]]),s=spine(200,362,60,{bend:tilt/90,sq:1+sin(t*2.1)*.02});
 const N=s.at(0,-50),head='M-62 2C-104 -18 -122 -66 -116 -108C-108 -164 -52 -186 0 -186C52 -186 108 -164 116 -108C122 -66 104 -18 62 2C38 14 -38 14 -62 2Z';
 const br=sin(t*2.1)*5,lx=cos(look),ly=sin(look)*.8,face=eye(-40,-78,30,{lx,ly,lid:blink(t),c:d,pr:.4})+eye(42,-76,22,{lx,ly,lid:max(.24,blink(t)),c:d,pr:.45})+ln(`M-70 ${f1(-124-br)}Q-44 ${f1(-138-br)} -18 ${f1(-122-br)}`,INK,9)+ln(`M22 ${f1(-108+br*.5)}L62 ${f1(-114+br*.5)}`,INK,9)+g(mv(sin(t*1.6)*5,-28),ln('M-16 2Q-8 -6 0 0T16 -2',INK,7));
 const n=floor(key(p,[[0,4],[.8,44],[1,44]])),pts=[];for(let i=0;i<n;i++){const a=i*1.13,q=.45+.55*abs(sin(i*.77+.4));pts.push([i?200+cos(a)*50*q+sin(i*2.3)*9:200,i?60+sin(a*1.31)*32*q+cos(i*1.9)*6:100])}
 const scr=p<.88?ln('M'+pts.map((q,i)=>{const z=pts[min(i+1,pts.length-1)];return(i?'Q':'')+f1(q[0])+' '+f1(q[1])+(i?' '+f1((q[0]+z[0])/2)+' '+f1((q[1]+z[1])/2):'')}).join(''),INK,5):[...Array(8)].map((_,i)=>{const a=i*PI/4+.3,r=lerp(18,56,(p-.88)/.12);return ln(`M${f1(200+cos(a)*r)} ${f1(56+sin(a)*r*.6)}l${f1(cos(a)*9)} ${f1(sin(a)*6)}`,INK,6,`opacity="${f1(1-(p-.88)/.12)}"`)}).join('');
 const tr=mv(N[0],N[1],tilt),tp=abs(sin(t*4.2))*5,R=a=>{const r=tilt*PI/180;return[N[0]+a[0]*cos(r)-a[1]*sin(r),N[1]+a[0]*sin(r)+a[1]*cos(r)]},ch=R([58,-6-tp]);
 return wrap(shade(200,74)+limb([184,362],[180,390],2,d,18)+limb([216,362],[220,390],-2,d,18)+shoe(178,398,-1,'#e5484d')+shoe(222,398,1,'#e5484d')
 +limb(s.at(-28,-36),[150,372],-14,'#2f978f',22)+mitt([149,372],186,d,-1,.8)+el(s.warp('M-32 -52L32 -52C40 -30 40 -14 36 4C34 12 -34 12 -36 4C-40 -14 -40 -30 -32 -52Z'),'#3fb8af')+ln(s.warp('M-34 -24L34 -24')+s.warp('M-34 -6L34 -6'),'#fff',7)
 +g(tr,el(head,c)+face)+limb(s.at(30,-34),[ch[0]+2,ch[1]+10],-26,'#2f978f',22)+g(mv(ch[0]+4,ch[1]+6,-14),mitt([2,2],-20,d,-1,.95))+scr)}},

{name:'The Group Chat Ghost',old:'The Group Chat Ghost',bg:'#3fb8af',T:7,draw(t){const p=(t%7)/7,c='#e4daff',d='#c6b3f5';
 const vis=key(p,[[0,1],[.46,1],[.58,0],[.76,0],[.86,1],[1,1]]),ev=key(p,[[0,1],[.56,1],[.64,0],[.72,0],[.76,1],[1,1]]),fl=sin(t*1.8)*8,Y=300+fl,s=spine(182,Y,220,{bend:sin(t*1.8-.8)*.07,lean:key(p,[[0,0],[.3,0],[.42,-.12],[.86,0],[1,0]])});
 const w=i=>sin(t*3.2+i*1.25)*8,body=`M-78 -110C-80 -176 -44 -214 0 -214C46 -214 82 -176 80 -110C80 -60 84 -10 ${f1(92+w(0))} 44C${f1(96+w(0))} 62 ${f1(74+w(1))} 66 ${f1(64+w(1))} 48C${f1(56+w(1))} 34 ${f1(44+w(2))} 34 ${f1(36+w(2))} 50C${f1(26+w(2))} 72 ${f1(8+w(2))} 70 ${f1(0+w(3))} 50C${f1(-8+w(3))} 34 ${f1(-22+w(3))} 34 ${f1(-30+w(3))} 50C${f1(-42+w(4))} 72 ${f1(-62+w(4))} 64 ${f1(-68+w(4))} 44C-78 0 -78 -60 -78 -110Z`;
 const lx=key(p,[[0,.7],[.3,.8],[.36,-.9],[.5,-.9],[.56,.2],[.76,.2],[.8,.95],[1,.7]]),ly=key(p,[[0,.7],[.3,.7],[.36,-.35],[.5,-.35],[.76,.6],[1,.7]]),wide=key(p,[[0,.85],[.26,.85],[.3,1.12],[.5,1.05],[.76,.6],[.9,.85],[1,.85]]);
 const E=eye(-24,-140,21,{lx,ly,lid:blink(t),c:d,ry:1.25*wide})+eye(30,-140,21,{lx,ly,lid:blink(t),c:d,ry:1.25*wide}),wh=p>.36&&p<.56;
 const M=wh?ci(-4,-96,8,INK)+ci(-4,-96,3.2,c):ln('M-6 -96Q4 -90 14 -96',INK,7);
 const msgs=[.04,.12,.2,.27].filter(x=>p>x&&p<.93),buzz=[.04,.12,.2,.27].some(x=>p>x&&p<x+.035)?sin(t*70)*3.5:0,hp=[288+buzz,214+fl*.6];
 const ph=g(mv(hp[0],hp[1],8+buzz),el('M-38 -58C-38 -66 -32 -70 -26 -70H26C32 -70 38 -66 38 -58V58C38 66 32 70 26 70H-26C-32 70 -38 66 -38 58Z',INK)+el('M-31 -58H31V58H-31Z','#fff')+msgs.map((x,i)=>{const k=min(1,(p-x)/.02),w=[42,30,46,36][i];return g(mv(-25,-40+i*26,0,k),el(`M8 -9H${w}C${w+10} -9 ${w+10} 9 ${w} 9H0V0C0 -6 3 -9 8 -9Z`,['#fa6414','#f8add2','#44a565','#ffb52e'][i]))}).join('')+(msgs.length?g(mv(34,-66,-8,1+(abs(buzz)>.5?.12:0)),ci(0,0,19,'#e5484d')+`<text x="0" y="7.5" font-size="22" fill="#fff" class="n">${[1,12,48,99][msgs.length-1]}</text>`):''));
 const A=s.at(70,-84),H=[hp[0]-34,hp[1]+34],B=s.at(-72,-84);
 return wrap(shade(182,64,.75+fl*-.01)+`<g opacity="${vis.toFixed(2)}">`+limb(B,wh?[B[0]-34,B[1]-14]:[B[0]-26,B[1]+44],wh?16:12,d,25)+el(s.warp(body),c)+ov(...s.at(-54,-104).slice(0,2),11,7,'#f8add2')+ov(...s.at(60,-104).slice(0,2),11,7,'#f8add2')+s.on(0,-120,g('translate(0 120)',M))+`</g><g opacity="${ev.toFixed(2)}">`+s.on(0,-120,g('translate(0 120)',E))+`</g>`+ph+`<g opacity="${vis.toFixed(2)}">`+limb(A,H,10,d,25)+mitt([H[0]+6,H[1]],70,d,-1,.95)+'</g>')}},

{name:'The Brave One',old:'The Brave One',bg:'#c9b6f2',T:4.8,draw(t){const p=(t%4.8)/4.8,c='#6fcbf7',d='#45aee6';
 const up=key(p,[[0,0],[.44,0],[.5,-.12],[.58,1],[.82,1],[.92,0],[1,0]]),hop=key(p,[[0,0],[.5,0],[.57,26],[.64,0],[1,0]]),cr=key(p,[[0,0],[.44,0],[.5,1],[.55,0],[.62,0],[.66,.6],[.74,0],[1,0]]),Y=322-hop+cr*10;
 const s=spine(200,Y,200,{lean:-.03,bend:-.05+up*.03,sq:1+sin(t*2.6)*.018-cr*.07+hop*.002});
 const body='M-40 14C-50 14 -52 8 -55 0L-101 -104C-106 -118 -104 -124 -94 -132L-16 -194C-6 -202 6 -202 16 -194L94 -132C104 -124 106 -118 101 -104L55 0C52 8 50 14 40 14Z';
 const W=(i,k)=>sin(t*6.5-i*1.1)*k*(1+up*.5),a=s.at(-84,-128),b=s.at(84,-128),y0=a[1],cape=`M${f1(a[0])} ${f1(a[1])}C${f1(a[0]-40)} ${f1(y0+60+W(0,6))} ${f1(a[0]-52+W(1,8))} ${f1(y0+110)} ${f1(26+W(2,10))} ${f1(y0+176+W(2,8)-up*18)}C${f1(48+W(2,8))} ${f1(y0+166)} ${f1(62)} ${f1(y0+190+W(3,10))} ${f1(84+W(3,8))} ${f1(y0+192+W(3,7))}C${f1(108)} ${f1(y0+180+W(4,8))} ${f1(130)} ${f1(y0+200+W(4,8))} ${f1(158+W(4,5))} ${f1(y0+196+W(5,5))}L${f1(b[0])} ${f1(b[1])}Z`;
 const br=up>.5?-3:0,face=eye(-34,-112,21,{lx:.25,ly:-.15-up*.5,lid:blink(t),c:d,pr:.52})+eye(34,-112,21,{lx:.25,ly:-.15-up*.5,lid:blink(t),c:d,pr:.52})+ln(`M-56 ${-144+br}Q-36 ${-150+br} -18 ${-140+br}M56 ${-144+br}Q36 ${-150+br} 18 ${-140+br}`,INK,10);
 const o=lerp(1,1.35,max(0,up)),mouth=g(mv(2,-76,0,1,o),el('M-30 -4C-12 4 14 4 34 -8C32 16 18 26 2 26C-14 26 -28 14 -30 -4Z',INK)+el('M-24 -2C-8 4 12 4 28 -5C27 2 25 6 23 8C10 12 -10 12 -20 8C-22 5 -23 2 -24 -2Z','#fff'));
 const sL=s.at(-88,-112),sR=s.at(88,-112),hL=s.at(-56,-22),r0=s.at(56,-22),k=max(0,up),hR=[lerp(r0[0],sR[0]+22,k)+sin(k*PI)*62,lerp(r0[1],sR[1]-112,k)];
 const leg=(x,o)=>limb([200+x,Y+6],[200+x*1.25,372-hop],o,d,24)+g(mv(200+x*1.25,398-hop),el('M-16 -40H16V-14C22 -10 32 -10 34 0H-16Z'.replace(/x/,''),'#fa6414')+el('M-19 -46H19V-32H-19Z','#ffd36b')+el('M-18 -4H35V5H-16C-19 5 -20 -4 -18 -4Z','#b84205'),'');
 const kn=sin(t*30)*1.6*(p<.4?1:0);
 return wrap(shade(200,86,1-hop*.008)+el(cape,'#fa6414')+g('',leg(-28,kn)+leg(28,-kn))+el(s.warp(body),c)+s.on(0,-100,g('translate(0 100)',face+mouth))+ci(a[0]+8,a[1]+2,11,'#ffd36b')+ci(b[0]-8,b[1]+2,11,'#ffd36b')+limb(sL,hL,46,d,25)+fist(hL,d)+limb(sR,hR,lerp(-46,-6,k),d,25)+fist(hR,d))}},

{name:'The Happy One',old:'The Happy One',bg:'#ff8d7a',T:1.5,draw(t){const T=1.5,p=(t%T)/T,n=floor(t/T)%2?1:-1,c='#ffd36b',d='#ffb42e';
 const h=p>.22&&p<.78?sin((p-.22)/.56*PI):0,hop=h*58,cr=key(p,[[0,.5],[.14,1],[.24,0],[.76,0],[.86,.8],[1,.5]]),Y=318-hop+cr*24,sq=1-cr*.12+(h>0&&h<.75?.07:0),sway=n*h*9,sx=1/Math.sqrt(sq);
 const cy=Y-92*sq,tr=mv(200,cy,sway,sx,sq),pet=(R,c,o)=>[...Array(9)].map((_,i)=>{const a=i*40+o;return g(`rotate(${f1(a)})`,ov(0,-R*.72,31,36,c))}).join('');
 const lau=1+sin(t*15)*.05,face=ln('M-46 -10Q-31 -34 -16 -10M16 -10Q31 -34 46 -10',INK,10)+ov(-52,10,12,8,'#ff8d7a')+ov(52,10,12,8,'#ff8d7a')+g(mv(0,8,0,1,lau),el('M-34 0H34C36 34 18 46 0 46C-18 46 -36 34 -34 0Z',INK)+el('M-28 0H28V7C28 10 -28 10 -28 7Z','#fff')+el('M-20 36C-14 22 14 22 20 36C12 44 6 46 0 46C-6 46 -12 44 -20 36Z','#e5484d'));
 const r=sway*PI/180,R=(x,y)=>[200+(x*cos(r)-y*sin(r))*sx,cy+(x*sin(r)+y*cos(r))*sq],wv=sin(t*13)*8,sL=R(-78,18),sR=R(78,18),up=lerp(1,.35,cr),hL=[sL[0]-44-wv,sL[1]-96*up],hR=[sR[0]+44+wv,sR[1]-96*up];
 const fy=398-hop*.86,k=h*18,leg=(q,x)=>{const f=[200+x*1.1+q*k*.9,fy-(q==n?k:0)];return limb([200+x,Y-12],[f[0],f[1]-10],q*(cr*16+k*.5),d,20)+shoe(f[0],f[1],q,'#e5484d','#fff',q*-k*1.2)};
 return wrap(shade(200,82,1-h*.35)+leg(-1,-26)+leg(1,26)+limb(sL,hL,-22,d,24)+limb(sR,hR,22,d,24)+open(hL,-22-wv,d,-1)+open(hR,22+wv,d,1)+g(tr,pet(92,c,sin(t*4.2)*4)+ci(0,0,72,'#ffbf3d')+face))}}
];
