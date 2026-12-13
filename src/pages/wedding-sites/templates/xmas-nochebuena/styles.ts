// The gift table. Phone layouts are container queries; the picture-specific numbers live on the
// children (.tb-hero/.tb-body), since a container query can't restyle the container itself.
export const TB_CSS = `
.tb-root{--ink:#2a120c;--gold:#7a5a22;--red:#7a1620;--paper:#f6f0e2;
  container-type:inline-size;position:relative;background:#1a0f0a;color:var(--ink);font-family:var(--tb-sans);-webkit-font-smoothing:antialiased;overflow-x:clip}
.tb-root *{box-sizing:border-box}
.tb-root.tb-page{min-height:100svh}
.tb-root p,.tb-root h1,.tb-root h2,.tb-root h3,.tb-root ol,.tb-root ul{margin:0;padding:0}
.tb-hero,.tb-body{--kx:var(--kx-w);--ky:var(--ky-w);--kw:var(--kw-w);--kh:var(--kh-w);--ar:var(--ar-w);--mm:calc(100cqw / var(--mmw-w))}

.tb-hero{position:relative;aspect-ratio:var(--ar);overflow:hidden}
.tb-pic{position:absolute;inset:0}
.tb-pic--tall{display:none}
.tb-base{position:absolute;inset:0;width:100%;height:100%;display:block}
/* each candle's light, added on top of the table with every candle out */
.tb-light{position:absolute;height:auto;display:block;pointer-events:none;mix-blend-mode:plus-lighter}
.tb-light.is-moving{opacity:0}
.tb-light.is-moving.is-lit{opacity:1;transition:opacity 1.2s cubic-bezier(.3,0,.2,1) calc(.5s + var(--i) * .95s);
  animation:tb-flicker var(--fd) ease-in-out calc(1.7s + var(--i) * .95s) infinite}
@keyframes tb-flicker{0%{filter:brightness(1)}18%{filter:brightness(.88)}31%{filter:brightness(1.05)}47%{filter:brightness(.93)}66%{filter:brightness(1.02)}82%{filter:brightness(.9)}100%{filter:brightness(1)}}

/* the menu card's words */
.tb-menu{position:absolute;z-index:2;left:calc(var(--kx) * 1%);top:calc(var(--ky) * 1%);width:calc(var(--kw) * 1%);height:calc(var(--kh) * 1%);
  --cw:calc(var(--kw) * 1cqw);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:calc(var(--cw) * .1);color:var(--ink)}
.tb-k{font-size:max(14px,calc(var(--cw) * .058));font-weight:600;color:var(--gold);margin-bottom:.5em!important}
.tb-title{font-family:var(--tb-serif);font-weight:500;font-size:calc(var(--cw) * .127);line-height:1.04;text-wrap:balance}
.tb-title em{font-style:italic;color:var(--red)}
.tb-title[data-len="mid"]{font-size:calc(var(--cw) * .118)}
.tb-title[data-len="long"]{font-size:calc(var(--cw) * .1)}
.tb-title[data-len="longer"]{font-size:calc(var(--cw) * .088)}
.tb-when{margin-top:.8em!important;font-size:max(14px,calc(var(--cw) * .062));font-weight:500;line-height:1.45}
.tb-when span{display:block}
.tb-nw{white-space:nowrap}
.tb-rule{display:block;width:60%;height:1px;background:var(--gold);opacity:.7;margin:calc(var(--cw) * .05) 0}
.tb-where{font-size:max(14px,calc(var(--cw) * .058));font-weight:500}

/* ── the rest of the table: the runner carries on down the linen ── */
.tb-body{position:relative;display:flex;flex-direction:column;align-items:center;gap:clamp(40px,5cqw,64px);padding:clamp(40px,5cqw,72px) 18px clamp(48px,6cqw,90px);
  background:var(--runner) 50% 0 / calc(285 * var(--mm)) calc(400 * var(--mm)) repeat-y,var(--linen) 50% 0 / calc(400 * var(--mm)) repeat}
.tb-body::before{content:"";position:absolute;inset:0 0 auto;height:160px;background:linear-gradient(rgba(10,5,3,.5),rgba(10,5,3,0));pointer-events:none}
.tb-slot{position:relative;width:min(470px,100%)}
.tb-paper{position:relative;z-index:1;width:min(470px,100%);padding:clamp(28px,3cqw,36px) clamp(24px,3cqw,34px);background:var(--paper) url(/event-templates/liham/paper.webp) 0 0/420px repeat;background-blend-mode:hard-light;color:var(--ink);
  box-shadow:inset 0 0 0 7px var(--paper),inset 0 0 0 8px rgba(122,90,34,.7),0 1px 1px rgba(0,0,0,.3),0 24px 36px -20px rgba(0,0,0,.7);transform:rotate(var(--r,0deg))}
.tb-slot>.tb-paper{width:100%}
.tb-night{--r:-.5deg}.tb-where-card{--r:.5deg}.tb-x{--r:-.4deg}.tb-faq{--r:.4deg}.tb-place{--r:-.3deg}
.tb-reveal{opacity:0;transform:translateY(18px) rotate(var(--r,0deg));transition:opacity .8s ease,transform .8s ease}
.tb-reveal.is-in{opacity:1;transform:rotate(var(--r,0deg))}
.tb-orn{text-align:center;color:var(--gold);font-size:14px;margin-bottom:4px!important}
.tb-h{font-family:var(--tb-serif);font-weight:500;font-size:28px;line-height:1.12;text-align:center}
.tb-h--s{font-size:20px;font-style:italic;color:var(--gold);margin-bottom:6px!important}
/* the night as courses on a menu: name, then its time under it */
.tb-courses{list-style:none;margin-top:18px!important;display:grid;gap:16px;text-align:center}
.tb-courses b{display:block;font-family:var(--tb-serif);font-weight:500;font-size:20px;line-height:1.25}
.tb-courses li>:last-child{display:block;margin-top:3px;font-size:15px;font-weight:600;letter-spacing:.04em;color:var(--gold)}
.tb-where-card{display:grid;grid-template-columns:1fr 1fr;gap:22px;text-align:center;font-size:16px;line-height:1.45}
.tb-where-card p:first-of-type{font-weight:600}
.tb-root .xk-addr{font-weight:400!important;color:#4d3328}
.tb-root .xk-links{display:block;margin-top:8px}

.tb-root .xk-x__h{font-family:var(--tb-serif);font-size:24px;line-height:1.15;text-align:center}
.tb-root .xk-x__budget{margin-top:10px!important;text-align:center;font-family:var(--tb-serif);font-size:24px;color:var(--red)}
.tb-root .xk-x__budget span{font-family:var(--tb-sans);font-size:15px;color:#4d3328}
.tb-root .xk-x__weeks{list-style:none;margin-top:12px!important;font-size:15px;line-height:1.7}
.tb-root .xk-x__weeks span{display:inline-block;min-width:64px;color:var(--gold);font-weight:600}
.tb-root .xk-x__p{margin-top:12px!important;font-size:15px;line-height:1.5;text-align:center}
.tb-faq h2{font-family:var(--tb-serif);font-weight:500;font-size:28px;text-align:center;margin-bottom:8px!important}
.tb-root .xk-faq{padding:14px 0;border-top:1px solid rgba(42,18,12,.15)}
.tb-root .xk-faq:first-of-type{border-top:0}
.tb-root .xk-faq h3{font-family:var(--tb-serif);font-weight:500;font-size:19px;line-height:1.3}
.tb-root .xk-faq p{margin-top:6px!important;font-size:15px;line-height:1.55;color:#3d241c}

.tb-by{text-align:center;font-size:14px;font-weight:600;color:var(--gold);margin-bottom:6px!important}
.tb-root .xk-reply__h{font-family:var(--tb-serif);font-weight:500;font-style:italic;font-size:30px;line-height:1.12;text-align:center;text-wrap:balance}
.tb-root .xk-form{display:grid;gap:16px;margin-top:20px}
.tb-root .xk-choices{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.tb-root .xk-choice{min-height:46px;padding:0 20px;border-radius:999px;border:1.5px solid rgba(42,18,12,.45);background:transparent;color:var(--ink);font:inherit;font-size:15px;font-weight:500;cursor:pointer}
.tb-root .xk-choice.is-on{background:var(--red);border-color:var(--red);color:#fff4e2}
.tb-root .xk-field{display:grid;gap:4px;font-size:14px;font-weight:600;color:#4d3328}
.tb-root .xk-line{width:100%;min-height:44px;border:0;border-bottom:1.5px solid rgba(42,18,12,.4);background:transparent;color:var(--ink);font:inherit;font-size:17px;padding:6px 2px;border-radius:0;outline:none}
.tb-root .xk-line:focus{border-bottom-color:var(--red)}
.tb-root .xk-more{display:grid;gap:14px;font-size:15px}
.tb-root .xk-count{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.4}
.tb-root .xk-count input{margin-top:3px;width:18px;height:18px;accent-color:var(--red)}
.tb-root .xk-count em{font-style:normal;color:var(--red);font-weight:600}
.tb-root .xk-btn{justify-self:center;display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 28px;border-radius:999px;border:0;background:var(--red);color:#fff4e2;font:inherit;font-size:16px;font-weight:600;text-decoration:none;cursor:pointer}
.tb-root .xk-btn:disabled{opacity:.55;cursor:default}
.tb-root .xk-error{color:#9b1c26;font-size:15px;text-align:center}
.tb-root .xk-dim{font-size:14px;color:#5a4036;text-align:center}
.tb-root .xk-link{justify-self:center;background:none;border:0;color:var(--ink);font:inherit;font-size:15px;text-decoration:underline;text-underline-offset:3px;cursor:pointer;margin-top:8px}
.tb-root .xk-done{display:grid;gap:10px;text-align:center;justify-items:center}
.tb-root .xk-done__k{font-size:14px;font-weight:600;color:var(--gold)}
.tb-root .xk-done h2{font-family:var(--tb-serif);font-weight:500;font-size:30px}
.tb-root .xk-done__p{font-size:16px;line-height:1.5}
.tb-root .xk-done__x{display:grid;gap:10px;justify-items:center;margin-top:6px;font-size:15px}
.tb-over{text-align:center;font-size:16px}

/* dishes on the cloth beside the cards, under them, never on the words */
.tb-dish{position:absolute;z-index:0;width:calc(var(--pw) * var(--mm));max-width:none;height:auto;pointer-events:none;top:-24px}
.tb-dish--r{right:calc(var(--pw) * var(--mm) * -.62)}
.tb-dish--l{left:calc(var(--pw) * var(--mm) * -.62)}
.tb-dish--low{top:auto;bottom:-40px}

.tb-foot{display:grid;justify-items:center;gap:12px;padding:22px 26px;border-radius:18px;background:rgba(26,15,10,.86);color:#f1e6d2;font-size:15px;text-align:center}
.tb-foot__made a{color:#fff;font-family:var(--tb-serif);font-style:italic;font-size:17px;text-decoration:none}
.tb-foot__cta{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(241,230,210,.45);color:#f1e6d2;font-size:14px;text-decoration:none}
.tb-foot__guest{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}
.tb-foot__guest a{color:#fff;font-weight:600}

@container (max-width:700px){
  .tb-hero,.tb-body{--kx:var(--kx-t);--ky:var(--ky-t);--kw:var(--kw-t);--kh:var(--kh-t);--ar:var(--ar-t);--mm:calc(100cqw / var(--mmw-t))}
  .tb-pic--wide{display:none}
  .tb-pic--tall{display:block}
  .tb-where-card{grid-template-columns:1fr}
}
@media (prefers-reduced-motion:reduce){.tb-root *{animation:none!important;transition:none!important}}
`;
