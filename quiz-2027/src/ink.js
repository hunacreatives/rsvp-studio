// Draws the characters straight onto a canvas, so a story can be made as a real video on the phone.
const INKC=new Map,meas=document.createElementNS('http://www.w3.org/2000/svg','path');
function inkSvg(x,svg,cx,ground,w,{sx=1,sy=1,rot=0}={}){x.save();x.translate(cx,ground);x.rotate(rot);x.scale(w/400*sx,w/400*sy);x.translate(-200,-400);x.lineCap='round';x.lineJoin='round';
 const at=s=>{const o={};for(const m of s.matchAll(/([\w-]+)="([^"]*)"/g))o[m[1]]=m[2];return o},tf=s=>{for(const m of s.matchAll(/(\w+)\(([^)]*)\)/g)){const n=m[2].trim().split(/[\s,]+/).map(Number);if(m[1]=='translate')x.translate(n[0],n[1]||0);else if(m[1]=='scale')x.scale(n[0],n[1]??n[0]);else{const r=n[0]*Math.PI/180;if(n.length>2){x.translate(n[1],n[2]);x.rotate(r);x.translate(-n[1],-n[2])}else x.rotate(r)}}};
 const re=/<(\/?)(path|ellipse|g|text)\b([^>]*?)\/?>([^<]*)/g;let m;
 while(m=re.exec(svg)){if(m[1]){if(m[2]=='g')x.restore();continue}const a=at(m[3]);x.save();if(a.transform)tf(a.transform);if(a.opacity!=null)x.globalAlpha*=Math.max(0,Math.min(1,+a.opacity));if(m[2]=='g')continue;
  if(m[2]=='text'){x.font=`700 ${a['font-size']}px Lora`;x.textAlign='center';x.fillStyle=a.fill;x.fillText(m[4],+a.x||0,+a.y||0)}
  else{let p;if(m[2]=='path')p=new Path2D(a.d);else{p=new Path2D;p.ellipse(+a.cx,+a.cy,Math.max(0,+a.rx),Math.max(0,+a.ry),0,0,Math.PI*2)}
   if(a.fill!='none'){x.fillStyle=a.fill||'#000';x.fill(p)}
   if(a.stroke){x.strokeStyle=a.stroke;x.lineWidth=+(a['stroke-width']||1);if(a['stroke-linecap'])x.lineCap=a['stroke-linecap'];if(a['stroke-dasharray']){let k=1;if(a.pathLength){meas.setAttribute('d',a.d);k=meas.getTotalLength()/+a.pathLength}x.setLineDash(a['stroke-dasharray'].split(/[\s,]+/).map(v=>v*k));x.lineDashOffset=+(a['stroke-dashoffset']||0)*k}x.stroke(p)}}
  x.restore()}
 x.restore()}
const DG={0:'M0-92A72 92 0 1 1-.1-92Z',1:'M-34-62L8-92V92',2:'M-68-48A68 62 0 1 1 48 10L-62 92H78',3:'M-60-92H56L-10-16A54 54 0 1 1-62 58',4:'M34 92V-92L-74 42H78',5:'M62-92H-40L-50-12A60 56 0 1 1-60 58',6:'M18-98L-49.1-2.4M0-28A60 60 0 1 0 .1-28Z',7:'M-76-92H70L-22 118',8:'M0-92A44 42 0 1 0 .1-92ZM0-8A56 50 0 1 0 .1-8Z',9:'M-18 98L49.1 2.4M0 28A60 60 0 1 0-.1 28Z'};
// ---- the story itself: 1080 x 1920, a function of time. Text stays out of the top 250 px and the bottom 250 px, where the apps put their own buttons
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),outC=k=>1-(1-cl(k))**4,back=k=>{k=cl(k);const c=1.9;return 1+(c+1)*(k-1)**3+c*(k-1)**2};
function linesFor(x,s,size,w){x.font=`700 ${size}px Lora`;if(s.includes('\n')){const p=s.split('\n');return[p[0],...linesFor(x,p[1],size,w)]}const L=[''];for(const q of s.split(' ')){const t=(L[L.length-1]+' '+q).trim();if(L[L.length-1]&&x.measureText(t).width>w)L.push(q);else L[L.length-1]=t}return L}
function big(x,s,y,t,c,{size=208,w=920,max=3,left=80}={}){let L;for(;size>70;size-=6){L=linesFor(x,s,size,w);x.font=`700 ${size}px Lora`;if(L.length<=max&&L.every(l=>x.measureText(l).width<=w)&&(L.length<3||size<=170))break}const lh=size*1.0;
 L.forEach((l,i)=>{const k=outC((t-i*.1)/.55);if(k<=0)return;x.save();x.beginPath();x.rect(0,y+i*lh-size*.06,1080,lh*1.22);x.clip();x.fillStyle=c;x.textAlign='left';x.font=`700 ${size}px Lora`;x.fillText(l,left,y+i*lh+size*.82+(1-k)*size*1.2);x.restore()});return y+L.length*lh}
function small(x,s,y,z,t,c,w=600,left=84,wd=920){const k=outC(t/.5);if(k<=0)return;x.save();x.globalAlpha=k;x.fillStyle=c;x.textAlign='left';x.font=`${w} ${z}px Lora`;while(x.measureText(s).width>wd)x.font=`${w} ${--z}px Lora`;x.fillText(s,left+(1-k)*-40,y);x.restore()}
function party(x,t,cx,cy){if(t<0||t>2.4)return;for(let i=0;i<54;i++){const a=-Math.PI/2+(i/53-.5)*2.7,v=900+700*Math.abs(Math.sin(i*7.3)),px=cx+Math.cos(a)*v*(1-Math.exp(-2.2*t))*.62,py=cy+Math.sin(a)*v*(1-Math.exp(-2.2*t))*.72+560*t*t*.62;x.save();x.globalAlpha=cl((2.4-t)*1.6);x.translate(px,py);x.rotate(i+t*(3+i%5));x.scale(1,Math.cos(t*7+i));x.fillStyle=['#fa6414','#ffffff','#88daff','#ffd36b','#4fb573','#a271c7','#ff8d7a'][i%7];x.fillRect(-15,-10,30,20);x.restore()}}
// how high each drawing reaches (0 is the top), so it never covers the words above it
const HIGH={"Online Shopper":25,"Patient One":20,"Famous One":40,"Free One":2,"Learner":3,"Worrier":10,"Fun One":17,"Overthinker":22,"Lost One":22,"Coffee One":27,"Calm One":28,"One in Love":32,"One Who Says No":32,"Night Owl":34,"Dancer":34,"One Who Always Says Yes":36,"Dreamer":36,"Broke One":40,"Rested One":42,"Happy One":43,"Strong One":44,"Traveler":45,"Tired One":46,"Brave One":47,"Kind One":59,"Grumpy One":65,"Cook":66,"Creative One":67,"Offline One":72,"Lucky One":75,"Group Chat Ghost":78,"Homebody":78,"Rich One":78,"New One":79,"Busy One":85,"Early One":85,"Healthy One":92,"Last-Minute One":95,"Helper":98,"Loud One":100,"Boss":100,"Confident One":100,"Planner":102,"Survivor":111,"Runner":111,"Focused One":113,"Proud One":120,"One Who Speaks Up":122,"Funny One":125,"Scroller":127,"Gardener":131,"Crier":138,"Snacker":142,"Quiet One":146},room=(n,G,y,W)=>Math.min(W,(G-y)*400/(400-(HIGH[n]??150)));
// The story. sc: two scenes [{bg,lead,title,sub,who:[name]}], end:{h,line}
// 2026 stands there. They jump on the year and the 6 becomes a 7. We fly through the 0 into 2027, where the new one is waiting. A changing shadow asks who is next.
// Clean on purpose (Francis: "minimal but more wow"): flat colour, one big move at a time, no rays, rings or fireworks behind anything.
// Seconds: LEAP they jump, STOMP they hit the 6, FLY through the 0, LAND we are there, FEET the new one lands, ENDS the last card.
// Before FLY only the first character is needed, from FLY to LAND only the two colours, after LAND only the second one:
// that is how quiz-2027/make-story.mjs can make every piece ahead of time, and a phone only has to join three of them
const LEAP=2.6,STOMP=3.45,FLY=4.2,LAND=4.9,FEET=5.35,ENDS=8,storyLen=()=>11.2,TAU=Math.PI*2;
const rgb_=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mix=(a,b,k)=>{const q=rgb_(b);return'#'+rgb_(a).map((v,i)=>Math.round(v+(q[i]-v)*k).toString(16).padStart(2,'0')).join('')},inkOf=c=>c=='#25265e'?'#ffffff':'#25265e',easeIn=k=>cl(k)**3,inOut=k=>{k=cl(k);return k<.5?4*k**3:1-(2-2*k)**3/2};
// the year, in the numbers of the quiz. roll: how far the 6 has turned into a 7. hop: seconds since the stomp, the other numbers jump one after the other
function year_(x,c,roll,hop){x.strokeStyle=c;x.lineWidth=46;x.lineCap='butt';x.lineJoin='miter';[2,0,2].forEach((d,i)=>{const q=(hop-(2-i)*.07)/.36;x.save();x.translate((i-1.5)*184,q>0&&q<1?-Math.sin(q*Math.PI)*46:0);x.stroke(new Path2D(DG[d]));x.restore()});
 x.save();x.translate(1.5*184,0);if(roll<=0)x.stroke(new Path2D(DG[6]));else if(roll>=1)x.stroke(new Path2D(DG[7]));else{x.beginPath();x.rect(-110,-126,220,252);x.clip();for(const[d,o]of[[6,roll],[7,roll-1]]){x.save();x.translate(0,o*262);x.stroke(new Path2D(DG[d]));x.restore()}}x.restore()}
// a title whose letters jump up one after the other. Same size and lines as big()
function pop(x,s,y,t,c,{size=208,w=920,max=3,left=80}={}){let L;for(;size>70;size-=6){L=linesFor(x,s,size,w);x.font=`700 ${size}px Lora`;if(L.length<=max&&L.every(l=>x.measureText(l).width<=w)&&(L.length<3||size<=170))break}let n=0;x.fillStyle=c;
 L.forEach((l,i)=>{const by=y+i*size+size*.82,all=(t-(n+l.length)*.035)/.42;if(all>=1){x.textAlign='left';x.fillText(l,left,by);n+=l.length;return}[...l].forEach((q,j)=>{const k=(t-n++*.035)/.42;if(k<=0||q==' ')return;const a=x.measureText(l.slice(0,j)).width,b=x.measureText(l.slice(0,j+1)).width,z=back(k);x.save();x.translate(left+(a+b)/2,by);x.scale(z,z);x.textAlign='center';x.fillText(q,0,0);x.restore()})});return y+L.length*size}
const titleEnd=(x,s,y)=>big(x,s,y,-9,'#000');
// a character that turns around its own middle. In the air it has no shadow on the ground
const AIR=/<ellipse[^>]*fill="#15132b"[^>]*opacity="\.14"[^>]*>/g,flip=(x,n,t,cx,G,W,rot,o,air)=>{const h=W*.42,q=C(n).draw(t);inkSvg(x,air?q.replace(AIR,''):q,cx-Math.sin(rot)*h,G-h+Math.cos(rot)*h,W,{...o,rot})};
const PAPER=['#fa6414','#ffffff','#ffd36b','#4fb573','#a271c7','#ff8d7a','#88daff'];
// one burst of paper from both sides when we arrive, and then it is over
function paper(x,t,bg){if(t<0||t>2.6)return;const P=PAPER.filter(c=>c!=bg);for(let i=0;i<34;i++){const L=i%2,r=v=>{const q=Math.sin(i*v+v)*43758.5;return q-Math.floor(q)},q=t-r(3.1)*.1;if(q<0)continue;const v=1700+r(7.7)*1500,a=-Math.PI/2+(L?-1:1)*(.1+r(9.1)*.5),d=(1-Math.exp(-2.1*q))/2.1,px=(L?1110:-30)+Math.cos(a)*v*d,py=1600+Math.sin(a)*v*d+400*q*q;
  if(py>1960)continue;x.save();x.translate(px,py);x.rotate(i+q*(2+i%4));x.scale(1,Math.cos(q*6+i));x.fillStyle=P[i%P.length];const w=20+r(1.3)*9;if(i%4==0){x.beginPath();x.arc(0,0,w*.62,0,7);x.fill()}else x.fillRect(-w,-w*.62,w*2,w*1.24);x.restore()}}
const land=t=>t<0||t>.55?[1,1]:[1+.2*Math.exp(-7*t)*Math.cos(t*20),1-.24*Math.exp(-7*t)*Math.cos(t*20)];
// the shadow of somebody else: one flat colour
const shadow=(n,t,c)=>C(n).draw(t).replace(/(fill|stroke)="#[0-9a-fA-F]+"/g,`$1="${c}"`).replace(/ opacity="[^"]*"/g,'').replace(/<text[^>]*>[^<]*<\/text>/g,'');
const NEXT_=['Cook','Traveler','Healthy One','Boss','Lucky One','Creative One','Rich One','Happy One','Brave One','Kind One'];
function drawStory(x,S,t){const[A,B]=S.sc,a=A.who[0],b=B.who[0],ca=inkOf(A.bg),cb=inkOf(B.bg); // a navy world needs a white 0 around it
 const hit=t-STOMP,down=t-LAND,feet=t-FEET,YC=1010,YK=1.2,X0=560,X6=X0+1.5*184*YK,Z=X0-92*YK,FAR=24,roll=hit<=0?0:outC(hit/.34),shake=hit>0&&hit<.35?Math.sin(hit*70)*14*(1-hit/.35):0;
 const fl=inOut((t-FLY)/(LAND-FLY)),cam=(FAR/YK)**fl; // how close the camera is to the 0
 // 2027, as big as the hole in the 0 lets us see it
 const world=()=>{x.fillStyle=B.bg;x.fillRect(-9000,-9000,20000,20000);const e=outC((t-ENDS)/.7);if(down<0)return;paper(x,feet,B.bg);
  small(x,SITE,286,42,down+.02,cb,600);small(x,B.lead,392,62,down-.03,cb);pop(x,B.title,424,down-.1,cb);
  const yb=titleEnd(x,B.title,424)+44,W1=room(b,1650,yb,940),W2=room(b,1262,yb-34,470),u=cl(down/(FEET-LAND)),air=u<1,[sx,sy]=air?[.95,1.07]:land(feet),q=C(b).draw(Math.max(0,down)+1.3);
  if(e>0){const y=1920-e*700;x.fillStyle='#ffffff';x.beginPath();x.moveTo(0,y+70);x.lineTo(1080,y-60);x.lineTo(1080,1980);x.lineTo(0,1980);x.fill()}
  inkSvg(x,air?q.replace(AIR,''):q,lerp(540,775,e),lerp(1650+(1-u)*(W1+300)-4*300*u*(1-u),1262,e),lerp(W1,W2,e),{sx,sy});
  const g=t-ENDS-.35;if(g>0){const N=NEXT_.filter(n=>n!=b),i=Math.floor(g/.55),r=g-i*.55,n=N[i%N.length],z=i||g>.45?[1+.1*Math.exp(-9*r)*Math.cos(r*22),1-.12*Math.exp(-9*r)*Math.cos(r*22)]:[back(g/.45),back(g/.45)],W=room(n,1290,yb-24,430);inkSvg(x,shadow(n,t,B.bg=='#25265e'?'#5557a0':mix(B.bg,'#25265e',.3)),290,1290,W,{sx:z[0],sy:z[1]});
   const v=back((g-.15)/.4);if(g>.15){x.save();x.translate(290,1290-W*.36);x.scale(v,v);x.fillStyle='#ffffff';x.textAlign='center';x.font='700 '+Math.round(W*.36)+'px Lora';x.fillText('?',0,W*.12);x.restore()}}
  if(e>0){const q=t-ENDS-.25;pop(x,S.end.h,1330,q,'#25265e',{size:118,max:1});small(x,SITE,1528,62,q-.45,'#fa6414',700);small(x,S.end.line,1612,46,q-.6,'#5a5b85',500)}};
 if(t>=LAND){world();return}
 x.save();x.translate(0,shake);x.fillStyle=A.bg;x.fillRect(0,-40,1080,2000);
 // the camera: the 0 stays under it and comes closer
 x.translate(lerp(Z,540,fl),lerp(YC,960,fl));x.scale(cam,cam);x.translate(-Z,-YC);
 // the year stands behind them, then comes to the front when they jump
 const f=inOut((t-LEAP-.1)/.6),yk=lerp(1.3+t*.02,YK,f),seen=outC((t-FLY+.02)/.22);
 x.save();x.translate(X0,lerp(1290,YC,f));x.scale(yk,yk);
 // the hole in the 0 is a window
 if(seen>0){const hop=(hit-.07)/.36,h=hop>0&&hop<1?-Math.sin(hop*Math.PI)*46:0;x.save();x.beginPath();x.ellipse(-92,h,56*seen,76*seen,0,0,TAU);x.clip();x.translate(-92,h);const w=1/(YK*(FAR/YK));x.scale(w,w);x.translate(-540,-960);world();x.restore()}
 year_(x,mix(mix(A.bg,ca,.13),B.bg==ca?mix(ca,'#ffffff',cl((t-FLY)/.2)):ca,f),roll,hit);x.restore();
 const up=easeIn((t-LEAP)/.45);if(up<1){x.save();x.translate(0,-up*1250);small(x,SITE,286,42,9,ca,600);small(x,A.lead,392,62,9,ca);const y=big(x,A.title,424,9,ca);if(A.sub)small(x,A.sub,y+70,54,9,ca,500);x.restore()}
 const yb=titleEnd(x,A.title,424)+(A.sub?110:44),W0=room(a,1650,yb,940),j=cl((t-LEAP)/(STOMP-LEAP)),dip=t>LEAP-.4&&j<=.12?Math.sin(cl((t-LEAP+.4)/.5)*Math.PI):0,k=cl((j-.12)/.88),top=YC-116*YK;
 const W=lerp(W0,390,inOut(k)),cx=lerp(540,X6,k),G=lerp(1650,top,k)-4*430*k*(1-k),[sx,sy]=hit>0?land(hit):[1+dip*.13,1-dip*.19],off=Math.max(0,hit-.2);
 // after the hit they bounce away. The ghost must not fade out in the middle of its jump
 if(off<1)flip(x,a,a=='Group Chat Ghost'?t*.25+1.05:t+1.05,cx+off*260,G-off*2300,W,k>0&&k<1?inOut(k)*TAU:off*2.4,{sx,sy},k>0);
 x.restore()}
// ---- the photo for a story: before and after. Words stay clear of the top and bottom, where the apps put their own buttons
// rows: [[small words, character, title]] first the top half, then the bottom half
function drawPhoto(x,[[l1,a],[l2,m]]){const p=C(a).bg;let q=C(m).bg;if(p==q)q=altBg(m,p);const half=(y0,y1,c)=>{x.fillStyle=c;x.beginPath();x.moveTo(0,y0);x.lineTo(1080,y1);x.lineTo(1080,1920);x.lineTo(0,1920);x.fill()},on=c=>c=='#25265e'?'#fff':'#25265e';
 x.fillStyle=p;x.fillRect(0,0,1080,1920);half(830,740,q);half(1500,1410,'#fff');
 const W=476,lay=z=>[a,m].map(n=>linesFor(x,n.length>13?'The '+n:'The\n'+n,z,W));let z=116,L;for(;z>70;z-=4){L=lay(z);x.font=`700 ${z}px Lora`;if(L.every(q=>q.length<=(z>96?2:3)&&q.every(l=>x.measureText(l).width<=W)))break}
 const row=(l,T,y,c)=>{x.textAlign='left';x.fillStyle=c;x.font='600 50px Lora';x.fillText(l,84,y);x.font=`700 ${z}px Lora`;T.forEach((s,i)=>x.fillText(s,84,y+24+z*(i+.9)))};
 row(l1,L[0],T3(L[0],340),on(p));row(l2,L[1],T3(L[1],980),on(q));
 inkSvg(x,C(a).draw(1.4),812,770,room(a,770,235,480));inkSvg(x,C(m).draw(1.4),812,1440,room(m,1440,800,500));
 x.fillStyle='#25265e';x.font='700 84px Lora';x.fillText('Who will you be?',84,1625);x.fillStyle='#c9480a';x.font='700 46px Lora';x.fillText('Try it: '+SITE,84,1700)}
const T3=(L,y)=>L.length>2?y-34:y;
function makePhoto(R){const c=document.createElement('canvas');c.width=1080;c.height=1920;drawPhoto(c.getContext('2d',{alpha:false}),R);const u=c.toDataURL('image/jpeg',.94),b=atob(u.slice(u.indexOf(',')+1)),B=new Uint8Array(b.length);for(let i=0;i<b.length;i++)B[i]=b.charCodeAt(i);return{u,f:new File([B],'my-2027.jpg',{type:'image/jpeg'})}}
// ---- the story video. quiz-2027/make-story.mjs made every piece already: a phone gets its three pieces and the music and puts them in one file.
// It takes a moment, and it is equally sharp everywhere. If the pieces do not arrive, makeVideo below draws the whole video on the phone, without music.
const V_='v1',H_='01640028ffe1001d67640028acb20088078f2f80b502020140000003004000000f03c60c9201000568ebccb22c',bins=new Map,hex_=c=>c.slice(1);
const piecesOf=S=>{const[A,B]=S.sc;return['a-'+slug(A.who[0]),`t-${hex_(A.bg)}-${hex_(B.bg)}`,`b-${slug(B.who[0])}-${hex_(B.bg)}`]};
const bin_=n=>{if(!bins.has(n)){const p=(async()=>{const c=new AbortController,t=setTimeout(()=>c.abort(),25000);try{const r=await fetch(`/2027/${V_}/${n}.bin`,{signal:c.signal});if(!r.ok)throw Error('no '+n);const b=await r.arrayBuffer(),v=new DataView(b),N=v.getUint32(0),F=[];if(!N||N>2000)throw Error('not a piece: '+n);
 let o=4+4*N;for(let i=0;i<N;i++){const z=v.getUint32(4+4*i);F.push(new Uint8Array(b,o,z));o+=z}if(o!=b.byteLength)throw Error('half a piece: '+n);return F}finally{clearTimeout(t)}})();p.catch(()=>bins.delete(n));bins.set(n,p)}return bins.get(n)};
// asks for the pieces before they are needed. When it fails, the story page asks again
const ahead=L=>{if(LIVE)for(const n of L)bin_(n).catch(()=>{})};
async function joinVideo(S,onP){let k=0;const[a,t,b,m]=await Promise.all([...piecesOf(S),'music'].map(n=>bin_(n).then(F=>{onP?.(++k/4);return F}))),F=30,mux=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget,video:{codec:'avc',width:1080,height:1920,frameRate:F},audio:{codec:'aac',numberOfChannels:2,sampleRate:48000},fastStart:'in-memory'});
 const us=(i,r)=>Math.round(i*1e6/r),vm={decoderConfig:{codec:'avc1.640028',codedWidth:1080,codedHeight:1920,description:new Uint8Array(H_.match(/../g).map(q=>parseInt(q,16))),colorSpace:{primaries:'bt709',transfer:'iec61966-2-1',matrix:'bt709',fullRange:false}}},am={decoderConfig:{codec:'mp4a.40.2',numberOfChannels:2,sampleRate:48000,description:new Uint8Array([17,144])}};
 [...a,...t,...b].forEach((d,i)=>mux.addVideoChunkRaw(d,(d[4]&31)==5?'key':'delta',us(i,F),us(1,F),i?undefined:vm));m.forEach((d,i)=>mux.addAudioChunkRaw(d,'key',us(i*1024,48000),us(1024,48000),i?undefined:am));mux.finalize();return new File([mux.target.buffer],'my-2027.mp4',{type:'video/mp4'})}
// every piece there is, for make-story.mjs: its name, a story that shows it, and its frames
function pieces(){const F=30,cut=[0,Math.round(FLY*F),Math.round(LAND*F),storyLen()*F],o=new Map;for(const r of R26)for(let m=0;m<A27.length;m++){const S=storyWith(r[0],m);piecesOf(S).forEach((name,i)=>o.has(name)||o.set(name,{name,S,from:cut[i],to:Math.round(cut[i+1])}))}return[...o.values()]}
// ---- frames -> mp4 file, on the phone
const letters=()=>Promise.race([Promise.all(['700 60px Lora','600 60px Lora','500 60px Lora'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,3000))]).catch(()=>{});
// Safari labels its videos "full range" when the picture inside is not. An app that believes the label shows white as grey, so the story looks hazy.
// The truth is one bit in the stream's own header: is it full range? null when we cannot read it
function fullRange(desc){try{const u=ArrayBuffer.isView(desc)?new Uint8Array(desc.buffer,desc.byteOffset,desc.byteLength):new Uint8Array(desc),raw=u.subarray(9,8+(u[6]<<8|u[7])),B=[];for(let i=0,z=0;i<raw.length;i++){if(z>1&&raw[i]==3){z=0;continue}z=raw[i]?0:z+1;B.push(raw[i])}
 let p=24;const bit=()=>{if(p>=B.length*8)throw 0;return B[p>>3]>>7-(p++&7)&1},bits=n=>{let v=0;while(n--)v=v*2+bit();return v},ue=()=>{let n=0;while(!bit())n++;return 2**n-1+bits(n)};
 ue();if([100,110,122,244].includes(B[0])){if(ue()==3)bit();ue();ue();bit();if(bit())return null}ue();const poc=ue();if(poc==1)return null;if(!poc)ue();ue();bit();ue();ue();if(!bit())bit();bit();if(bit())for(let i=4;i--;)ue();
 if(!bit())return false;if(bit()&&bits(8)==255)bits(32);if(bit())bit();if(!bit())return false;bits(3);return!!bit()}catch{return null}}
const honest=m=>{const d=m?.decoderConfig,c=d?.colorSpace;if(!c?.fullRange||!d.description||fullRange(d.description)!==false)return m;return{...m,decoderConfig:{codec:d.codec,codedWidth:d.codedWidth,codedHeight:d.codedHeight,description:d.description,colorSpace:{primaries:c.primaries,transfer:c.transfer,matrix:c.matrix,fullRange:false}}}};
async function makeVideo(S,onP,stop){await letters();
 const cv=document.createElement('canvas');cv.width=1080;cv.height=1920;const x=cv.getContext('2d',{alpha:false}),F=30,N=Math.round(storyLen(S)*F);
 // "quality" is sharper and faster, but Safari (every browser on an iPhone) only hands back frames in realtime mode. If a phone goes quiet, try the next way instead of waiting forever
 const ua=navigator.userAgent,safari=/AppleWebKit/.test(ua)&&!/Chrome\//.test(ua);
 if(window.VideoEncoder&&window.VideoFrame)for(const latencyMode of safari?['realtime','quality']:['quality','realtime']){let conf=null;for(const codec of['avc1.640028','avc1.4d0028','avc1.42e028','avc1.42001f'])try{const c={codec,width:1080,height:1920,bitrate:12e6,framerate:F,latencyMode,avc:{format:'avc'}};if((await VideoEncoder.isConfigSupported(c)).supported){conf=c;break}}catch{}
  if(!conf)continue;const mux=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget,video:{codec:'avc',width:1080,height:1920,frameRate:F},fastStart:'in-memory'});let bad=null,out=0,seen=performance.now();const enc=new VideoEncoder({output:(c,m)=>{out++;seen=performance.now();mux.addVideoChunk(c,honest(m))},error:e=>bad=e}),shut=()=>{try{enc.close()}catch{}};
  try{enc.configure(conf);seen=performance.now();for(let i=0;i<N;i++){if(stop?.())return shut(),null;if(bad)throw bad;drawStory(x,S,i/F);const f=new VideoFrame(cv,{timestamp:Math.round(i*1e6/F),duration:Math.round(1e6/F)});enc.encode(f,{keyFrame:i%60==0});f.close();onP?.((i+1)/N);await new Promise(r=>setTimeout(r,0));
    while(i+1-out>10){if(bad)throw bad;if(stop?.())return shut(),null;if(document.hidden)seen=performance.now();if(performance.now()-seen>4000)throw Error('no frames came back');await new Promise(r=>setTimeout(r,8))}}
   if(await Promise.race([enc.flush().then(()=>1),new Promise(r=>setTimeout(()=>r(0),5000))])!=1)throw Error('did not finish');if(out<N*.9)throw Error('frames missing');shut();mux.finalize();return new File([mux.target.buffer],'my-2027.mp4',{type:'video/mp4'})}catch(e){console.warn('video, '+latencyMode,e);shut()}}
 // older phones: record it in real time. Only mp4, because Instagram does not take the other kind: those phones share the photo
 if(window.MediaRecorder&&cv.captureStream){const type=['video/mp4;codecs=avc1','video/mp4'].find(q=>MediaRecorder.isTypeSupported(q));if(type){drawStory(x,S,0);const rec=new MediaRecorder(cv.captureStream(F),{mimeType:type,videoBitsPerSecond:12e6}),B=[];rec.ondataavailable=e=>B.push(e.data);const end=new Promise(r=>rec.onstop=r);rec.start(500);const t0=performance.now(),L=storyLen(S);await new Promise(r=>{const tick=()=>{const t=(performance.now()-t0)/1000;if(t>=L||stop?.())return r();drawStory(x,S,t);onP?.(t/L);requestAnimationFrame(tick)};tick()});rec.stop();await end;if(stop?.())return null;const m=type.split(';')[0];return new File(B,'my-2027.mp4',{type:m})}}
 throw Error('no video on this phone')}
