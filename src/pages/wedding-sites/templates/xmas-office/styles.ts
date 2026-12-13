// Office desk. Phone layouts are container queries; picture numbers are set on the children, since
// a container query can't restyle the container itself. Words on the envelope are sized from the
// envelope's own width (--e) with a 14px floor, and multiply onto the kraft like real ink.
export const DK_CSS = `
.dk-root{--ink:#1c1a17;--kraft-ink:#17161a;--stamp:#140d24;--pen:#081040;--paper:#fbf8f0;
  container-type:inline-size;position:relative;background:#2a170c;color:var(--ink);font-family:var(--dk-sans);-webkit-font-smoothing:antialiased;overflow-x:clip}
.dk-root *{box-sizing:border-box}
.dk-root.dk-page{min-height:100svh}
.dk-root p,.dk-root h1,.dk-root h2,.dk-root h3,.dk-root ol,.dk-root ul{margin:0;padding:0}
.dk-hero,.dk-body{--ex:var(--ex-w);--ey:var(--ey-w);--ew:var(--ew-w);--eh:var(--eh-w);--er:var(--er-w);--ar:var(--ar-w);--tw:1.2cqw}

.dk-hero{position:relative;aspect-ratio:var(--ar);overflow:hidden}
.dk-pic{position:absolute;inset:0}
.dk-pic--tall{display:none}
.dk-base{position:absolute;inset:0;width:100%;height:100%;display:block}
/* the envelope opening: a rendered clip of its corner of the picture, feathered into the still;
   it stays on its last frame (the envelope open) */
.dk-open{position:absolute;object-fit:fill;opacity:0;transition:opacity .2s ease;
  -webkit-mask-image:linear-gradient(to right,transparent,#000 5%,#000 95%,transparent),linear-gradient(to bottom,transparent,#000 5%,#000 95%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent,#000 5%,#000 95%,transparent),linear-gradient(to bottom,transparent,#000 5%,#000 95%,transparent);mask-composite:intersect}
.dk-open.is-on{opacity:1}
.dk-twinkle{position:absolute;width:var(--tw);aspect-ratio:1;translate:-50% -50%;border-radius:50%;pointer-events:none;mix-blend-mode:screen;
  background:radial-gradient(closest-side,var(--c),transparent);animation:dk-tw var(--d) ease-in-out var(--dl) infinite alternate}
@keyframes dk-tw{0%{opacity:.1;transform:scale(.8)}100%{opacity:.8;transform:scale(1.3)}}
/* steam off the coffee: three soft wisps rising and fading */
.dk-steam{position:absolute;width:calc(var(--tw) * 4);height:calc(var(--tw) * 7);translate:-50% -100%;pointer-events:none;mix-blend-mode:screen}
.dk-steam i{position:absolute;bottom:0;left:35%;width:30%;height:60%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,250,240,.32),rgba(255,250,240,0));filter:blur(3px);opacity:0;animation:dk-rise 4.2s ease-out infinite}
.dk-steam i:nth-child(2){left:15%;animation-delay:1.4s}
.dk-steam i:nth-child(3){left:55%;animation-delay:2.8s}
@keyframes dk-rise{0%{transform:translateY(0) scale(.6);opacity:0}25%{opacity:.9}100%{transform:translateY(-110%) translateX(10%) scale(1.4);opacity:0}}

/* the words on the envelope */
.dk-env{position:absolute;z-index:2;left:calc(var(--ex) * 1%);top:calc(var(--ey) * 1%);width:calc(var(--ew) * 1%);height:calc(var(--eh) * 1%);translate:-50% -50%;rotate:var(--er);
  --e:calc(var(--ew) * 1cqw);pointer-events:none}
.dk-env>*{position:absolute;pointer-events:auto;mix-blend-mode:multiply}
.dk-marker{left:7.5%;right:7.5%;top:17%;font-family:"Permanent Marker",var(--dk-sans);font-weight:400;font-size:calc(var(--e) * .092);line-height:1.08;color:var(--kraft-ink);opacity:.92;text-wrap:balance}
.dk-marker[data-len="long"]{font-size:calc(var(--e) * .08)}
.dk-marker[data-len="longer"]{font-size:calc(var(--e) * .068)}
.dk-route{left:0;right:0;top:55.4%;font-family:Caveat,cursive;font-weight:700;font-size:max(15px,calc(var(--e) * .072));line-height:1;color:var(--pen);white-space:nowrap}
.dk-route__to{position:absolute;left:9%}
.dk-route__dept{position:absolute;left:64%}
.dk-stamp{right:4%;top:70%;rotate:-7deg;text-align:center;font-family:"Special Elite",monospace;font-size:max(14px,calc(var(--e) * .05));line-height:1.2;color:var(--stamp);
  border:2.5px solid var(--stamp);border-radius:4px;padding:.35em .6em .3em;opacity:.84;max-width:62%}
.dk-stamp b{display:block;font-weight:400;font-size:max(18px,calc(var(--e) * .075));letter-spacing:.06em}

/* ── the rest of the desk ── */
.dk-body{position:relative;display:flex;flex-direction:column;align-items:center;gap:clamp(40px,5cqw,64px);padding:clamp(44px,5cqw,72px) 18px clamp(48px,6cqw,90px);
  background:var(--wood) 0 0/760px repeat}
.dk-body::before{content:"";position:absolute;inset:0 0 auto;height:120px;background:linear-gradient(rgba(20,10,4,.4),rgba(20,10,4,0));pointer-events:none}
.dk-reveal{opacity:0;transform:translateY(18px) rotate(var(--r,0deg));transition:opacity .8s ease,transform .8s ease}
.dk-reveal.is-in{opacity:1;transform:rotate(var(--r,0deg))}
.dk-spread{position:relative;width:min(760px,100%);display:grid;grid-template-columns:200px 1fr;gap:28px 30px;align-items:start}
.dk-cal{position:relative;z-index:1;background:var(--paper);border-radius:6px;padding:0 0 16px;text-align:center;box-shadow:0 2px 2px rgba(0,0,0,.25),0 20px 30px -16px rgba(0,0,0,.6);--r:-2deg;transform:rotate(-2deg);overflow:hidden}
.dk-cal__mo{display:block;background:#b3212b;color:#fff;font-weight:600;font-size:15px;letter-spacing:.12em;text-transform:uppercase;padding:9px 0}
.dk-cal__day{display:block;font-family:var(--dk-serif);font-weight:600;font-size:76px;line-height:1;margin-top:10px}
.dk-cal__wd{display:block;font-size:16px;font-weight:500;color:#45403a}
.dk-cal__time{display:block;margin-top:6px;font-family:Caveat,cursive;font-weight:700;font-size:26px;color:#b3212b}
.dk-notes{display:grid;grid-template-columns:1fr 1fr;gap:20px}
.dk-note{position:relative;z-index:1;padding:20px 18px 22px;min-height:150px;font-size:16px;line-height:1.4;box-shadow:0 2px 2px rgba(0,0,0,.18),0 18px 26px -16px rgba(0,0,0,.55)}
.dk-note--y{background:#f9df6e;--r:1.5deg;transform:rotate(1.5deg)}
.dk-note--g{background:#b9e6c9;--r:-1deg;transform:rotate(-1deg)}
.dk-note__k{font-family:Caveat,cursive;font-weight:700;font-size:24px;line-height:1;margin-bottom:8px!important;color:#3a3020}
.dk-note p:first-of-type{font-weight:600}
.dk-root .xk-addr{font-weight:400!important;color:#3a3020}
.dk-root .xk-links{display:block;margin-top:8px}
.dk-root .xk-links *{text-align:left;justify-content:flex-start}
.dk-pad{position:relative;z-index:1;grid-column:1/-1;background:#fffdf6 repeating-linear-gradient(transparent 0 33px,rgba(70,110,180,.25) 33px 34px);padding:18px 24px 20px 56px;box-shadow:0 2px 2px rgba(0,0,0,.2),0 22px 30px -18px rgba(0,0,0,.6);--r:.5deg;transform:rotate(.5deg)}
.dk-pad::before{content:"";position:absolute;left:40px;top:0;bottom:0;width:1.5px;background:rgba(200,60,60,.55)}
.dk-pad__h{font-family:Caveat,cursive;font-weight:700;font-size:30px;line-height:1.1;color:#1c2a5a}
.dk-pad ul{list-style:none;margin-top:6px!important}
.dk-pad li{display:grid;grid-template-columns:20px 1fr auto;gap:10px;align-items:baseline;padding:5px 0;min-height:34px}
.dk-pad li i{width:15px;height:15px;border:1.5px solid #46505e;border-radius:3px;transform:translateY(2px)}
.dk-pad li b{font-family:Caveat,cursive;font-weight:700;font-size:25px;line-height:1.1;color:#1c2a5a}
.dk-pad li>:last-child{font-size:15px;font-weight:500;color:#45403a;white-space:nowrap}
.dk-slot{position:relative;width:min(470px,100%)}
.dk-tag,.dk-paper{position:relative;z-index:1;width:100%;color:var(--ink)}
.dk-tag{background:#f3dfb5;padding:30px 28px 26px 50px;clip-path:polygon(28px 0,100% 0,100% 100%,28px 100%,0 50%);--r:-1.5deg;transform:rotate(-1.5deg);box-shadow:0 20px 30px -18px rgba(0,0,0,.6)}
.dk-root .xk-x__h{font-family:var(--dk-serif);font-size:24px;line-height:1.15;font-weight:500}
.dk-root .xk-x__budget{margin-top:10px!important;font-family:Caveat,cursive;font-weight:700;font-size:32px;line-height:1;color:#a8262f}
.dk-root .xk-x__budget span{font-size:22px;color:#5e4a2c}
.dk-root .xk-x__weeks{list-style:none;margin-top:12px!important;font-size:15px;line-height:1.7}
.dk-root .xk-x__weeks span{display:inline-block;min-width:64px;color:#7a5a1e;font-weight:600}
.dk-root .xk-x__p{margin-top:12px!important;font-size:15px;line-height:1.5;color:#4a3a22}
.dk-paper{width:min(470px,100%);background:var(--paper);padding:clamp(24px,3cqw,32px) clamp(22px,3cqw,30px);box-shadow:0 2px 2px rgba(0,0,0,.2),0 24px 34px -20px rgba(0,0,0,.65);transform:rotate(var(--r,0deg))}
.dk-slot>.dk-paper{width:100%}
.dk-faq{--r:.6deg}.dk-memo{--r:-.4deg}
.dk-faq h2,.dk-h{font-family:var(--dk-serif);font-weight:500;font-size:28px;text-align:center;margin-bottom:8px!important}
.dk-root .xk-faq{padding:14px 0;border-top:1px solid rgba(28,26,23,.15)}
.dk-root .xk-faq:first-of-type{border-top:0}
.dk-root .xk-faq h3{font-size:17px;font-weight:600;line-height:1.3}
.dk-root .xk-faq p{margin-top:6px!important;font-size:15px;line-height:1.55;color:#3c3832}
.dk-over{text-align:center;font-size:16px}

/* the reply: an office memo */
.dk-memo__brand{font-family:var(--dk-serif);font-weight:600;font-size:40px;letter-spacing:.04em;line-height:1;padding-bottom:10px;border-bottom:2px solid var(--ink);margin-bottom:14px!important}
.dk-memo__to{font-size:16px;padding-bottom:10px;border-bottom:1px solid rgba(28,26,23,.2);margin-bottom:12px!important}
.dk-memo__to span{display:inline-block;min-width:44px;font-weight:600;color:#5a544a}
.dk-memo__by{font-size:14px;font-weight:600;color:#5a544a;margin-bottom:4px!important}
.dk-root .xk-reply__h{font-size:22px;font-weight:600;line-height:1.25}
.dk-root .xk-form{display:grid;gap:16px;margin-top:16px}
.dk-root .xk-choices{display:flex;gap:10px;flex-wrap:wrap}
.dk-root .xk-choice{min-height:46px;padding:0 20px;border-radius:999px;border:1.5px solid rgba(28,26,23,.45);background:transparent;color:var(--ink);font:inherit;font-size:15px;font-weight:500;cursor:pointer}
.dk-root .xk-choice.is-on{background:#1f4d3d;border-color:#1f4d3d;color:#fff}
.dk-root .xk-field{display:grid;gap:4px;font-size:14px;font-weight:600;color:#5a544a}
.dk-root .xk-line{width:100%;min-height:44px;border:0;border-bottom:1.5px solid rgba(28,26,23,.4);background:transparent;color:var(--ink);font:inherit;font-size:17px;padding:6px 2px;border-radius:0;outline:none}
.dk-root .xk-line:focus{border-bottom-color:#1f4d3d}
.dk-root .xk-more{display:grid;gap:14px;font-size:15px}
.dk-root .xk-count{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.4}
.dk-root .xk-count input{margin-top:3px;width:18px;height:18px;accent-color:#1f4d3d}
.dk-root .xk-count em{font-style:normal;color:#a8262f;font-weight:600}
.dk-root .xk-btn{justify-self:start;display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 28px;border-radius:999px;border:0;background:#1f4d3d;color:#fff;font:inherit;font-size:16px;font-weight:600;text-decoration:none;cursor:pointer}
.dk-root .xk-btn:disabled{opacity:.55;cursor:default}
.dk-root .xk-error{color:#9b1c26;font-size:15px}
.dk-root .xk-dim{font-size:14px;color:#5a544a}
.dk-root .xk-link{justify-self:start;background:none;border:0;color:var(--ink);font:inherit;font-size:15px;text-decoration:underline;text-underline-offset:3px;cursor:pointer;margin-top:8px}
.dk-root .xk-done{display:grid;gap:10px}
.dk-root .xk-done__k{font-size:14px;font-weight:600;color:#1f4d3d}
.dk-root .xk-done h2{font-family:var(--dk-serif);font-weight:500;font-size:30px}
.dk-root .xk-done__p{font-size:16px;line-height:1.5}
.dk-root .xk-done__x{display:grid;gap:10px;margin-top:6px;font-size:15px}

/* desk things beside the papers, under them */
.dk-thing{position:absolute;z-index:0;width:calc(var(--pw) * 1px * var(--k,1));max-width:none;height:auto;pointer-events:none}
.dk-thing--plant{left:-120px;bottom:-60px}
.dk-thing--cane{right:-90px;top:-20px}
.dk-thing--stapler{right:-110px;bottom:-30px}

.dk-foot{display:grid;justify-items:center;gap:12px;padding:22px 26px;border-radius:18px;background:rgba(30,16,8,.84);color:#f1e6d2;font-size:15px;text-align:center}
.dk-foot__made a{color:#fff;font-family:var(--dk-serif);font-style:italic;font-size:17px;text-decoration:none}
.dk-foot__cta{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(241,230,210,.45);color:#f1e6d2;font-size:14px;text-decoration:none}
.dk-foot__guest{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}
.dk-foot__guest a{color:#fff;font-weight:600}

@container (max-width:700px){
  .dk-hero,.dk-body{--ex:var(--ex-t);--ey:var(--ey-t);--ew:var(--ew-t);--eh:var(--eh-t);--er:var(--er-t);--ar:var(--ar-t);--tw:3.4cqw}
  .dk-pic--wide{display:none}
  .dk-pic--tall{display:block}
  .dk-spread{grid-template-columns:1fr;gap:24px}
  .dk-cal{width:180px;justify-self:center}
  .dk-notes{grid-template-columns:1fr 1fr;gap:14px}
  .dk-note{min-height:0;padding:16px 14px 18px}
  .dk-body{background-size:520px}
  .dk-thing{--k:.7}
}
@media (prefers-reduced-motion:reduce){.dk-root *{animation:none!important;transition:none!important}}
`;
