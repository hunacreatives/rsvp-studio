// Raffle night. Phone layouts are container queries; picture numbers are set on the children,
// since a container query can't restyle the container itself.
export const RF_CSS = `
.rf-root{--ink:#1c1a2e;--gold:#b8913a;--wine:#7a1f3d;--cream:#f8e7c4;
  container-type:inline-size;position:relative;background:#0b0708;color:var(--ink);font-family:var(--rf-sans);-webkit-font-smoothing:antialiased;overflow-x:clip}
.rf-root *{box-sizing:border-box}
.rf-root.rf-page{min-height:100svh}
.rf-root p,.rf-root h1,.rf-root h2,.rf-root h3,.rf-root ol,.rf-root ul{margin:0;padding:0}
.rf-hero,.rf-body{--ar:var(--ar-w);--top:9%;--bulb:1.4cqw}

.rf-hero{position:relative;aspect-ratio:var(--ar);overflow:hidden}
.rf-pic{position:absolute;inset:0}
.rf-pic--tall{display:none}
.rf-base{position:absolute;inset:0;width:100%;height:100%;display:block}
/* the drum's turn: a rendered clip of its corner of the picture, its edges feathered into the still */
.rf-spin{position:absolute;object-fit:fill;opacity:0;transition:opacity .25s ease;
  -webkit-mask-image:linear-gradient(to right,transparent,#000 5%,#000 95%,transparent),linear-gradient(to bottom,transparent,#000 5%,#000 95%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent,#000 5%,#000 95%,transparent),linear-gradient(to bottom,transparent,#000 5%,#000 95%,transparent);mask-composite:intersect}
.rf-spin.is-on{opacity:1}
/* the fringe catches the light: a slow sheen across the backdrop */
.rf-shimmer{position:absolute;inset:0;pointer-events:none;mix-blend-mode:overlay;opacity:.55;
  background:linear-gradient(100deg,transparent 30%,rgba(255,220,150,.55) 45%,transparent 60%) no-repeat;background-size:60% 100%;
  animation:rf-sheen 7.5s ease-in-out infinite;-webkit-mask-image:linear-gradient(transparent 6%,#000 22%,#000 70%,transparent 88%);mask-image:linear-gradient(transparent 6%,#000 22%,#000 70%,transparent 88%)}
@keyframes rf-sheen{0%{background-position:-80% 0}60%,100%{background-position:180% 0}}
.rf-haze{position:absolute;inset:-10%;pointer-events:none;mix-blend-mode:screen;opacity:.22;
  background:radial-gradient(30% 22% at 30% 55%,rgba(255,230,200,.5),transparent 70%),radial-gradient(28% 20% at 70% 45%,rgba(230,210,255,.4),transparent 70%);animation:rf-drift 16s ease-in-out infinite alternate}
@keyframes rf-drift{0%{transform:translate(-3%,1%)}100%{transform:translate(3%,-1.5%)}}
/* the marquee bulbs chase along the valance */
.rf-bulb{position:absolute;width:var(--bulb);aspect-ratio:1;translate:-50% -50%;border-radius:50%;pointer-events:none;mix-blend-mode:screen;
  background:radial-gradient(closest-side,rgba(255,220,150,.95),rgba(255,180,90,0));opacity:.15;animation:rf-chase 1.8s linear calc(var(--i) * .3s) infinite}
@keyframes rf-chase{0%,100%{opacity:.12}12%{opacity:.95}30%{opacity:.25}}

/* the name in the dark above the drum, a soft shadow pool behind it so it always reads */
.rf-top{position:absolute;z-index:2;left:0;right:0;top:var(--top);text-align:center;color:var(--cream);padding:0 6%}
.rf-top::before{content:"";position:absolute;inset:-60px 0 -50px;z-index:-1;background:radial-gradient(closest-side,rgba(8,5,4,.86),rgba(8,5,4,.55) 60%,rgba(8,5,4,0))}
.rf-k{font-size:clamp(14px,1.2cqw,17px);font-weight:600;color:#f3c56b;margin-bottom:.5em!important}
.rf-title{font-family:"Playfair Display",var(--rf-serif);font-weight:600;font-size:clamp(34px,4.6cqw,72px);line-height:1.02;text-wrap:balance;text-shadow:0 0 22px rgba(255,190,100,.4),0 2px 0 rgba(0,0,0,.4)}
.rf-title em{font-style:italic;color:#fde3ad}
.rf-title[data-len="long"]{font-size:clamp(30px,3.8cqw,60px)}
.rf-title[data-len="longer"]{font-size:clamp(28px,3.4cqw,54px)}
.rf-when{margin-top:.8em!important;font-size:clamp(16px,1.4cqw,20px);font-weight:500;line-height:1.5;text-shadow:0 1px 8px rgba(0,0,0,.7)}
.rf-nw{white-space:nowrap}
.rf-where{display:block}

/* ── the curtain below: the programme, the prize card, the ticket ── */
.rf-body{position:relative;display:flex;flex-direction:column;align-items:center;gap:clamp(40px,5cqw,64px);padding:clamp(44px,5cqw,72px) 18px clamp(48px,6cqw,90px);
  background:var(--curtain) 50% 0 / 480px repeat}
.rf-body::before{content:"";position:absolute;inset:0 0 auto;height:180px;background:linear-gradient(#0b0708,rgba(11,7,8,0));pointer-events:none}
.rf-reveal{opacity:0;transform:translateY(18px) rotate(var(--r,0deg));transition:opacity .8s ease,transform .8s ease}
.rf-reveal.is-in{opacity:1;transform:rotate(var(--r,0deg))}
.rf-bill,.rf-card,.rf-prize{position:relative;z-index:1;width:min(520px,100%);background:#f6efdf;color:var(--ink);transform:rotate(var(--r,0deg))}
.rf-bill{padding:clamp(30px,4cqw,46px) clamp(24px,4cqw,44px);border:2px solid var(--gold);box-shadow:0 0 0 8px #f6efdf,0 0 0 10px var(--gold),0 34px 60px -30px rgba(0,0,0,.9);text-align:center;--r:-.4deg}
.rf-bill__title{font-family:Oswald,var(--rf-sans);font-weight:600;text-transform:uppercase;font-size:clamp(30px,4cqw,44px);line-height:1;letter-spacing:.02em;text-wrap:balance}
.rf-lineup{list-style:none;margin-top:22px!important;display:grid;gap:12px;text-align:left}
.rf-lineup li{display:flex;align-items:baseline;gap:10px;font-size:18px}
.rf-lineup b{font-weight:600}
.rf-lineup i{flex:1;border-bottom:2px dotted rgba(28,26,46,.35);transform:translateY(-4px)}
.rf-lineup li>:last-child{font-family:Oswald,var(--rf-sans);font-size:16px;letter-spacing:.04em;color:var(--wine);white-space:nowrap}
.rf-bill__foot{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:22px;padding-top:18px;border-top:1px solid rgba(184,145,58,.6);text-align:left;font-size:16px;line-height:1.45}
.rf-foot__k{font-family:Oswald,var(--rf-sans);font-weight:600;font-size:15px;letter-spacing:.08em;text-transform:uppercase;color:var(--wine);margin-bottom:4px!important}
.rf-bill__foot p:first-of-type{font-weight:600}
.rf-root .xk-addr{font-weight:400!important;color:#4a4660}
.rf-root .xk-links{display:block;margin-top:8px}
.rf-root .xk-links *{text-align:left;justify-content:flex-start}

.rf-prize{padding:30px 28px;text-align:center;border:2px solid var(--gold);box-shadow:0 0 0 6px #f6efdf,0 0 0 7px var(--gold),0 28px 50px -30px rgba(0,0,0,.9);--r:.6deg}
.rf-root .xk-x__h{font-family:Oswald,var(--rf-sans);font-weight:600;text-transform:uppercase;font-size:26px;line-height:1.1}
.rf-root .xk-x__budget{margin-top:10px!important;font-family:"Playfair Display",var(--rf-serif);font-size:26px;color:var(--wine)}
.rf-root .xk-x__budget span{font-family:var(--rf-sans);font-size:15px;color:#4a4660}
.rf-root .xk-x__weeks{list-style:none;margin-top:12px!important;font-size:15px;line-height:1.7}
.rf-root .xk-x__weeks span{display:inline-block;min-width:64px;color:var(--wine);font-weight:600}
.rf-root .xk-x__p{margin-top:12px!important;font-size:15px;line-height:1.5}
.rf-card{padding:clamp(26px,3cqw,34px) clamp(22px,3cqw,32px);box-shadow:0 28px 50px -30px rgba(0,0,0,.9);--r:-.3deg}
.rf-faq h2{font-family:Oswald,var(--rf-sans);font-weight:600;text-transform:uppercase;font-size:28px;text-align:center;margin-bottom:8px!important}
.rf-root .xk-faq{padding:14px 0;border-top:1px solid rgba(28,26,46,.15)}
.rf-root .xk-faq:first-of-type{border-top:0}
.rf-root .xk-faq h3{font-size:17px;font-weight:600;line-height:1.3}
.rf-root .xk-faq p{margin-top:6px!important;font-size:15px;line-height:1.55;color:#36334c}
.rf-over{text-align:center;font-size:16px}

/* the reply: a red raffle ticket; a yes tears the stub off and it drops a little */
.rf-ticket{position:relative;z-index:1;display:flex;width:min(560px,100%);filter:drop-shadow(0 28px 34px rgba(0,0,0,.6))}
.rf-ticket__main{flex:1;min-width:0;background:#a8222a;color:#fff6ea;padding:clamp(26px,4cqw,40px);border-radius:14px 0 0 14px}
.rf-ticket__k{font-size:14px;font-weight:600;color:#ffd27a;margin-bottom:6px!important}
.rf-root .xk-reply__h{font-family:Oswald,var(--rf-sans);font-weight:600;text-transform:uppercase;font-size:clamp(30px,4cqw,40px);line-height:1.02;letter-spacing:.01em}
.rf-ticket__stub{flex:none;width:clamp(78px,14cqw,120px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:#e8bf5a;color:#4a0f1c;border-radius:0 14px 14px 0;border-left:3px dashed rgba(74,15,28,.4);transform-origin:0 0;transition:transform .9s cubic-bezier(.3,1.4,.4,1)}
.rf-ticket__stub span{font-family:Oswald,var(--rf-sans);font-weight:600;font-size:14px;letter-spacing:.2em}
.rf-ticket__stub b{font-family:Oswald,var(--rf-sans);font-size:clamp(26px,3.4cqw,34px);writing-mode:vertical-rl;transform:rotate(180deg);letter-spacing:.08em}
.rf-ticket.is-torn .rf-ticket__stub{transform:translate(10px,22px) rotate(7deg)}
.rf-root .xk-form{display:grid;gap:16px;margin-top:20px}
.rf-root .xk-choices{display:flex;gap:10px;flex-wrap:wrap}
.rf-root .xk-choice{min-height:46px;padding:0 20px;border-radius:999px;border:1.5px solid rgba(255,246,234,.6);background:transparent;color:#fff6ea;font:inherit;font-size:15px;font-weight:500;cursor:pointer}
.rf-root .xk-choice.is-on{background:#fff6ea;border-color:#fff6ea;color:#7a1220}
.rf-root .xk-field{display:grid;gap:4px;font-size:14px;font-weight:600;color:#ffe9cf}
.rf-root .xk-line{width:100%;min-height:44px;border:0;border-bottom:1.5px solid rgba(255,246,234,.7);background:transparent;color:#fff;font:inherit;font-size:17px;padding:6px 2px;border-radius:0;outline:none}
.rf-root .xk-line:focus{border-bottom-color:#ffd27a}
.rf-root .xk-more{display:grid;gap:14px;font-size:15px}
.rf-root .xk-count{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.4}
.rf-root .xk-count input{margin-top:3px;width:18px;height:18px;accent-color:#e8bf5a}
.rf-root .xk-count em{font-style:normal;color:#ffd27a;font-weight:600}
.rf-root .xk-btn{justify-self:start;display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 28px;border-radius:999px;border:0;background:#e8bf5a;color:#4a0f1c;font:inherit;font-size:16px;font-weight:600;text-decoration:none;cursor:pointer}
.rf-root .xk-btn:disabled{opacity:.6;cursor:default}
.rf-root .xk-error{color:#ffe3a3;font-weight:600;font-size:15px}
.rf-root .xk-dim{font-size:14px;color:#ffe9cf}
.rf-root .xk-link{justify-self:start;background:none;border:0;color:#fff6ea;font:inherit;font-size:15px;text-decoration:underline;text-underline-offset:3px;cursor:pointer;margin-top:8px}
.rf-root .xk-done{display:grid;gap:10px}
.rf-root .xk-done__k{font-size:14px;font-weight:600;color:#ffd27a}
.rf-root .xk-done h2{font-family:Oswald,var(--rf-sans);font-weight:600;text-transform:uppercase;font-size:34px}
.rf-root .xk-done__p{font-size:16px;line-height:1.5}
.rf-root .xk-done__x{display:grid;gap:10px;margin-top:6px;font-size:15px}

.rf-foot{display:grid;justify-items:center;gap:12px;padding:22px 26px;border-radius:18px;background:rgba(11,7,8,.86);color:#efe6d2;font-size:15px;text-align:center}
.rf-foot__made a{color:#fff;font-family:"Playfair Display",var(--rf-serif);font-style:italic;font-size:17px;text-decoration:none}
.rf-foot__cta{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(239,230,210,.45);color:#efe6d2;font-size:14px;text-decoration:none}
.rf-foot__guest{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}
.rf-foot__guest a{color:#fff;font-weight:600}

@container (max-width:700px){
  .rf-hero,.rf-body{--ar:var(--ar-t);--top:13%;--bulb:5cqw}
  .rf-pic--wide{display:none}
  .rf-pic--tall{display:block}
  .rf-title{font-size:clamp(34px,11cqw,46px)}
  .rf-title[data-len="long"]{font-size:9cqw}
  .rf-title[data-len="longer"]{font-size:8cqw}
  .rf-dot{display:none}
  .rf-when .rf-nw{display:block}
  .rf-bill__foot{grid-template-columns:1fr}
  .rf-body{background-size:360px}
}
@media (prefers-reduced-motion:reduce){.rf-root *{animation:none!important;transition:none!important}}
`;
