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
// ---- the story itself: 1080 x 1920, a function of time. Text stays out of the top 250 px and the bottom 250 px, where the apps put their own buttons
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),outC=k=>1-(1-cl(k))**4,back=k=>{k=cl(k);const c=1.9;return 1+(c+1)*(k-1)**3+c*(k-1)**2},SHOT=2.9;
function linesFor(x,s,size,w){x.font=`700 ${size}px Lora`;if(s.includes('\n')){const p=s.split('\n');return[p[0],...linesFor(x,p[1],size,w)]}const L=[''];for(const q of s.split(' ')){const t=(L[L.length-1]+' '+q).trim();if(L[L.length-1]&&x.measureText(t).width>w)L.push(q);else L[L.length-1]=t}return L}
function big(x,s,y,t,c,{size=208,w=920,max=3,left=80}={}){let L;for(;size>70;size-=6){L=linesFor(x,s,size,w);x.font=`700 ${size}px Lora`;if(L.length<=max&&L.every(l=>x.measureText(l).width<=w)&&(L.length<3||size<=170))break}const lh=size*1.0;
 L.forEach((l,i)=>{const k=outC((t-i*.1)/.55);if(k<=0)return;x.save();x.beginPath();x.rect(0,y+i*lh-size*.06,1080,lh*1.22);x.clip();x.fillStyle=c;x.textAlign='left';x.font=`700 ${size}px Lora`;x.fillText(l,left,y+i*lh+size*.82+(1-k)*size*1.2);x.restore()});return y+L.length*lh}
function small(x,s,y,z,t,c,w=600,left=84,wd=920){const k=outC(t/.5);if(k<=0)return;x.save();x.globalAlpha=k;x.fillStyle=c;x.textAlign='left';x.font=`${w} ${z}px Lora`;while(x.measureText(s).width>wd)x.font=`${w} ${--z}px Lora`;x.fillText(s,left+(1-k)*-40,y);x.restore()}
function party(x,t,cx,cy){if(t<0||t>2.4)return;for(let i=0;i<54;i++){const a=-Math.PI/2+(i/53-.5)*2.7,v=900+700*Math.abs(Math.sin(i*7.3)),px=cx+Math.cos(a)*v*(1-Math.exp(-2.2*t))*.62,py=cy+Math.sin(a)*v*(1-Math.exp(-2.2*t))*.72+560*t*t*.62;x.save();x.globalAlpha=cl((2.4-t)*1.6);x.translate(px,py);x.rotate(i+t*(3+i%5));x.scale(1,Math.cos(t*7+i));x.fillStyle=['#fa6414','#ffffff','#88daff','#ffd36b','#4fb573','#a271c7','#ff8d7a'][i%7];x.fillRect(-15,-10,30,20);x.restore()}}
// how high each drawing reaches (0 is the top), so it never covers the words above it
const HIGH={"Online Shopper":25,"Patient One":20,"Famous One":40,"Free One":2,"Learner":3,"Worrier":10,"Fun One":17,"Overthinker":22,"Lost One":22,"Coffee One":27,"Calm One":28,"One in Love":32,"One Who Says No":32,"Night Owl":34,"Dancer":34,"One Who Always Says Yes":36,"Dreamer":36,"Broke One":40,"Rested One":42,"Happy One":43,"Strong One":44,"Traveler":45,"Tired One":46,"Brave One":47,"Kind One":59,"Grumpy One":65,"Cook":66,"Creative One":67,"Offline One":72,"Lucky One":75,"Group Chat Ghost":78,"Homebody":78,"Rich One":78,"New One":79,"Busy One":85,"Early One":85,"Healthy One":92,"Last-Minute One":95,"Helper":98,"Loud One":100,"Boss":100,"Confident One":100,"Planner":102,"Survivor":111,"Runner":111,"Focused One":113,"Proud One":120,"One Who Speaks Up":122,"Funny One":125,"Scroller":127,"Gardener":131,"Crier":138,"Snacker":142,"Quiet One":146},room=(n,G,y,W)=>Math.min(W,(G-y)*400/(400-(HIGH[n]??150)));
// sc: scenes [{bg,lead,title,sub,who,party}], end:{h,line}
function drawStory(x,S,t){const n=S.sc.length,endAt=n*SHOT+(S.hold||0);let yEnd=0;
 S.sc.forEach((s,i)=>{const t0=i*SHOT,q=t-t0+(i?0:1.05);if(q<0&&i)return;const c=s.bg=='#25265e'?'#fff':'#25265e';x.save();if(i){const k=outC(q/.6),y=1920-k*2150;x.beginPath();x.moveTo(0,y+230);x.lineTo(1080,y);x.lineTo(1080,1920);x.lineTo(0,1920);x.closePath();x.clip()}
  x.fillStyle=s.bg;x.fillRect(0,0,1080,1920);const d=i?.22:.05;small(x,SITE,286,42,9,c,600);small(x,s.lead,392,62,q-d,c);let y=big(x,s.title,424,q-d-.1,c);if(s.sub)small(x,s.sub,y+70,54,q-d-.45,c,500);const yb=yEnd=y+(s.sub?110:44);
  const last=i==n-1,e=last?outC((t-endAt)/.7):0,W=s.who.length>1?600:lerp(940,520,e),G=lerp(s.who.length>1?1560:1650,1262,e);
  if(s.party)party(x,q-.62,540,1250);
  if(!e)s.who.forEach((w,j)=>{const k=q-d-.28-j*.16,b=back(k/.55),up=(1-b)*900,la=cl((k-.36)/.28),sq=la>0&&la<1?Math.sin(la*Math.PI)*.1:0;if(k<=0)return;const cx=s.who.length>1?(j?785:295):lerp(540,770,e);inkSvg(x,C(w).draw(q+1+j*.7),cx,G+up,room(w,G,yb,W),{sx:1+sq,sy:1-sq})});
  x.restore()});
 const e=outC((t-endAt)/.7);if(e>0){const y=1920-e*700;x.fillStyle='#fff';x.beginPath();x.moveTo(0,y+70);x.lineTo(1080,y-60);x.lineTo(1080,1920);x.lineTo(0,1920);x.fill();
  // the character stands in front of the sheet
  const s=S.sc[n-1];s.who.forEach((w,j)=>{const two=s.who.length>1,W=lerp(room(w,two?1560:1650,yEnd,two?600:940),room(w,1262,yEnd-10,two?430:520),e),G=lerp(s.who.length>1?1560:1650,1262,e),cx=s.who.length>1?(j?785:295):lerp(540,770,e);inkSvg(x,C(w).draw(t-(n-1)*SHOT+1+j*.7),cx,G,W)});
  const q=t-endAt-.25;big(x,S.end.h,1330,q,'#25265e',{size:118,max:1});small(x,SITE,1528,62,q-.2,'#fa6414',700);small(x,S.end.line,1612,46,q-.3,'#5a5b85',500)}}
const storyLen=S=>S.sc.length*SHOT+(S.hold||0)+2.9;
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
// ---- frames -> mp4 file, on the phone
const letters=()=>Promise.race([Promise.all(['700 60px Lora','600 60px Lora','500 60px Lora'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,3000))]).catch(()=>{});
async function makeVideo(S,onP,stop){await letters();
 const cv=document.createElement('canvas');cv.width=1080;cv.height=1920;const x=cv.getContext('2d',{alpha:false}),F=30,N=Math.round(storyLen(S)*F);
 // Safari only hands back frames in realtime mode, so that goes first. If a phone goes quiet, try the next way instead of waiting forever
 if(window.VideoEncoder&&window.VideoFrame)for(const latencyMode of['realtime','quality']){let conf=null;for(const codec of['avc1.640028','avc1.4d0028','avc1.42e028','avc1.42001f'])try{const c={codec,width:1080,height:1920,bitrate:7e6,framerate:F,latencyMode,avc:{format:'avc'}};if((await VideoEncoder.isConfigSupported(c)).supported){conf=c;break}}catch{}
  if(!conf)continue;const mux=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget,video:{codec:'avc',width:1080,height:1920,frameRate:F},fastStart:'in-memory'});let bad=null,out=0,seen=performance.now();const enc=new VideoEncoder({output:(c,m)=>{out++;seen=performance.now();mux.addVideoChunk(c,m)},error:e=>bad=e}),shut=()=>{try{enc.close()}catch{}};
  try{enc.configure(conf);seen=performance.now();for(let i=0;i<N;i++){if(stop?.())return shut(),null;if(bad)throw bad;drawStory(x,S,i/F);const f=new VideoFrame(cv,{timestamp:Math.round(i*1e6/F),duration:Math.round(1e6/F)});enc.encode(f,{keyFrame:i%60==0});f.close();onP?.((i+1)/N);await new Promise(r=>setTimeout(r,0));
    while(i+1-out>10){if(bad)throw bad;if(stop?.())return shut(),null;if(document.hidden)seen=performance.now();if(performance.now()-seen>4000)throw Error('no frames came back');await new Promise(r=>setTimeout(r,8))}}
   if(await Promise.race([enc.flush().then(()=>1),new Promise(r=>setTimeout(()=>r(0),5000))])!=1)throw Error('did not finish');if(out<N*.9)throw Error('frames missing');shut();mux.finalize();return new File([mux.target.buffer],'my-2027.mp4',{type:'video/mp4'})}catch(e){console.warn('video, '+latencyMode,e);shut()}}
 // older phones: record it in real time. Only mp4, because Instagram does not take the other kind: those phones share the photo
 if(window.MediaRecorder&&cv.captureStream){const type=['video/mp4;codecs=avc1','video/mp4'].find(q=>MediaRecorder.isTypeSupported(q));if(type){drawStory(x,S,0);const rec=new MediaRecorder(cv.captureStream(F),{mimeType:type,videoBitsPerSecond:7e6}),B=[];rec.ondataavailable=e=>B.push(e.data);const end=new Promise(r=>rec.onstop=r);rec.start(500);const t0=performance.now(),L=storyLen(S);await new Promise(r=>{const tick=()=>{const t=(performance.now()-t0)/1000;if(t>=L||stop?.())return r();drawStory(x,S,t);onP?.(t/L);requestAnimationFrame(tick)};tick()});rec.stop();await end;if(stop?.())return null;const m=type.split(';')[0];return new File(B,'my-2027.mp4',{type:m})}}
 throw Error('no video on this phone')}
