// Media Noche. Phone layouts are container queries (the builder's preview is narrower than the
// window). Sizes on the round card follow the card (--d = its diameter), with a 14px floor for
// small text; everything below sits on cream paper so it stays easy to read on the dots.
export const MN_CSS = `
.mn-root{
  --ink:#1b2140; --gold:#6e5220; --cream:#f3ecdc; --navy:#070a1c;
  container-type:inline-size; position:relative; background:var(--navy); color:var(--ink);
  font-family:var(--mn-sans); -webkit-font-smoothing:antialiased; overflow-x:clip;
}
.mn-root *{box-sizing:border-box}
/* the picture-specific numbers: wide by default, the phone set below (set on the children, since a
   container query can't restyle the container itself) */
.mn-hero,.mn-body{--cx:var(--cx-w);--cy:var(--cy-w);--cr:var(--cr-w);--tile-s:var(--tile-w);--hh:var(--hh-w);--mm:calc(100cqw / 1150)}
.mn-root.mn-page{min-height:100svh}
.mn-root p,.mn-root h1,.mn-root h2,.mn-root h3,.mn-root ol,.mn-root ul{margin:0;padding:0}

/* ── the hero: the cloth, the twelve fruits, the round card ── */
.mn-hero{position:relative;aspect-ratio:1150/720;overflow:hidden}
.mn-pic{position:absolute;inset:0}
.mn-pic--tall{display:none}
.mn-bg{position:absolute;inset:0;width:100%;height:100%;display:block}
.mn-fruit{position:absolute;height:auto;display:block;pointer-events:none}
/* the opening: each fruit drops onto its hour, twelve o'clock first, clockwise */
.mn-fruit.is-moving{opacity:0;transform:translateY(-7%) scale(1.16)}
.mn-fruit.is-moving.is-down{opacity:1;transform:none;
  transition:opacity .32s ease calc(.25s + var(--i) * .17s),transform .62s cubic-bezier(.22,1.1,.36,1.18) calc(.25s + var(--i) * .17s)}
/* the hanging lamp sways: its pool of light drifts a little over the table */
.mn-lamp{position:absolute;width:130%;aspect-ratio:1;translate:-50% -50%;border-radius:50%;pointer-events:none;
  background:radial-gradient(closest-side,rgba(255,214,150,.34),rgba(255,200,130,.12) 45%,rgba(255,200,130,0) 70%);mix-blend-mode:soft-light}
.mn-root.is-moving .mn-lamp{animation:mn-sway 9s ease-in-out infinite alternate}
@keyframes mn-sway{0%{transform:translate(-2.2%,-1%)}100%{transform:translate(2.2%,1.2%)}}
/* a coin catching the light now and then */
.mn-glint{position:absolute;width:16px;height:16px;translate:-50% -50%;pointer-events:none;opacity:0}
.mn-glint::before,.mn-glint::after{content:"";position:absolute;left:50%;top:50%;width:100%;height:2px;translate:-50% -50%;border-radius:2px;background:radial-gradient(closest-side,#fff,rgba(255,236,190,.7) 40%,rgba(255,236,190,0))}
.mn-glint::after{rotate:90deg}
.mn-root.is-moving .mn-glint{animation:mn-glint 7s ease-in-out var(--d) infinite}
@keyframes mn-glint{0%,82%,100%{opacity:0;transform:scale(.3) rotate(0)}88%{opacity:.95;transform:scale(1) rotate(20deg)}94%{opacity:0;transform:scale(.4) rotate(40deg)}}

.mn-card{position:absolute;z-index:2;left:calc((var(--cx) - var(--cr)) * 1%);top:calc(var(--cy) * 1%);width:calc(var(--cr) * 2%);aspect-ratio:1;translate:0 -50%;
  --d:calc(var(--cr) * 2cqw);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:calc(var(--d) * .13);color:var(--ink)}
.mn-card.is-moving{opacity:0}
.mn-card.is-moving.is-in{opacity:1;transition:opacity 1s ease 2.4s}
.mn-k{font-size:max(14px,calc(var(--d) * .063));font-weight:600;color:var(--gold);letter-spacing:.02em;margin-bottom:.4em!important}
.mn-title{font-family:var(--mn-serif);font-weight:500;font-size:calc(var(--d) * .128);line-height:1.04;letter-spacing:-.005em;text-wrap:balance}
.mn-title em{font-style:italic}
.mn-title[data-len="mid"]{font-size:calc(var(--d) * .118)}
.mn-title[data-len="long"]{font-size:calc(var(--d) * .1)}
.mn-title[data-len="longer"]{font-size:calc(var(--d) * .088)}
.mn-when{margin-top:.6em!important;font-size:max(14px,calc(var(--d) * .066));font-weight:500;line-height:1.4}
.mn-when span{display:block}
.mn-count{margin-top:.5em!important;font-family:var(--mn-serif);font-style:italic;font-size:max(14px,calc(var(--d) * .068));color:var(--gold)}

/* ── the rest of the table: the same cloth (a seamless tile lined up with the hero's dots) ── */
.mn-body{position:relative;display:flex;flex-direction:column;align-items:center;gap:clamp(40px,5cqw,64px);padding:clamp(40px,5cqw,72px) 18px clamp(48px,6cqw,90px);
  background:var(--tile) calc(50cqw) calc(var(--hh) * -.5) / var(--tile-s) repeat}
/* the lamp's light ends where the hero does: a soft shade so the seam never shows */
.mn-body::before{content:"";position:absolute;left:0;right:0;top:0;height:160px;background:linear-gradient(rgba(4,6,18,.18),rgba(4,6,18,0));pointer-events:none}
.mn-slot{position:relative;width:min(470px,100%)}
.mn-paper{position:relative;z-index:1;width:min(470px,100%);padding:clamp(26px,3cqw,34px) clamp(22px,3cqw,32px);color:var(--ink);
  background:var(--cream) url(/event-templates/liham/paper.webp) 0 0/420px repeat;background-blend-mode:hard-light;border-radius:2px;
  box-shadow:0 1px 1px rgba(0,0,0,.3),0 24px 36px -20px rgba(0,0,0,.75);transform:rotate(var(--r,0deg))}
.mn-slot>.mn-paper{width:100%}
.mn-night{--r:-.7deg}.mn-where{--r:.6deg}.mn-x{--r:-.4deg}.mn-faq{--r:.5deg}.mn-reply{--r:-.3deg}
.mn-reveal{opacity:0;transform:translateY(18px) rotate(var(--r,0deg));transition:opacity .8s ease,transform .8s ease}
.mn-reveal.is-in{opacity:1;transform:rotate(var(--r,0deg))}
.mn-h{font-family:var(--mn-serif);font-weight:500;font-size:28px;line-height:1.1;text-align:center}
.mn-h--s{font-size:20px;font-style:italic;text-align:left;margin-bottom:6px!important;color:var(--gold)}

.mn-sched{list-style:none;margin-top:18px!important;display:grid;gap:2px}
.mn-sched li{display:grid;grid-template-columns:92px 1fr;align-items:baseline;gap:12px;padding:10px 0;border-top:1px solid rgba(27,33,64,.16)}
.mn-sched li:first-child{border-top:0}
.mn-sched li>:first-child{font-weight:600;font-size:15px;color:var(--gold);white-space:nowrap}
.mn-sched b{font-family:var(--mn-serif);font-weight:500;font-size:19px;line-height:1.25}

.mn-where{display:grid;grid-template-columns:1fr 1fr;gap:22px;font-size:16px;line-height:1.45}
.mn-where b,.mn-where p:first-of-type{font-weight:600}
.mn-root .xk-addr{font-weight:400!important;color:#3d4361}
.mn-root .xk-links{display:block;margin-top:8px}

.mn-root .xk-x__h{font-family:var(--mn-serif);font-size:24px;line-height:1.15;text-align:center}
.mn-root .xk-x__budget{margin-top:10px!important;text-align:center;font-family:var(--mn-serif);font-size:24px;color:#7a1a22}
.mn-root .xk-x__budget span{font-family:var(--mn-sans);font-size:15px;color:#3d4361}
.mn-root .xk-x__weeks{list-style:none;margin-top:12px!important;font-size:15px;line-height:1.7}
.mn-root .xk-x__weeks span{display:inline-block;min-width:64px;color:var(--gold);font-weight:600}
.mn-root .xk-x__p{margin-top:12px!important;font-size:15px;line-height:1.5;text-align:center}

.mn-faq h2{font-family:var(--mn-serif);font-weight:500;font-size:28px;text-align:center;margin-bottom:8px!important}
.mn-root .xk-faq{padding:14px 0;border-top:1px solid rgba(27,33,64,.16)}
.mn-root .xk-faq:first-of-type{border-top:0}
.mn-root .xk-faq h3{font-family:var(--mn-serif);font-weight:500;font-size:19px;line-height:1.3}
.mn-root .xk-faq p{margin-top:6px!important;font-size:15px;line-height:1.55;color:#2d3352}

/* the reply */
.mn-by{text-align:center;font-size:14px;font-weight:600;color:var(--gold);margin-bottom:6px!important}
.mn-root .xk-reply__h{font-family:var(--mn-serif);font-weight:500;font-size:28px;line-height:1.12;text-align:center;text-wrap:balance}
.mn-root .xk-form{display:grid;gap:16px;margin-top:20px}
.mn-root .xk-choices{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.mn-root .xk-choice{min-height:46px;padding:0 20px;border-radius:999px;border:1.5px solid rgba(27,33,64,.45);background:transparent;color:var(--ink);font:inherit;font-size:15px;font-weight:500;cursor:pointer}
.mn-root .xk-choice.is-on{background:var(--ink);border-color:var(--ink);color:#f6e7c4}
.mn-root .xk-field{display:grid;gap:4px;font-size:14px;font-weight:600;color:#3d4361}
.mn-root .xk-line{width:100%;min-height:44px;border:0;border-bottom:1.5px solid rgba(27,33,64,.4);background:transparent;color:var(--ink);font:inherit;font-size:17px;padding:6px 2px;border-radius:0;outline:none}
.mn-root .xk-line:focus{border-bottom-color:var(--ink)}
.mn-root .xk-more{display:grid;gap:14px;font-size:15px}
.mn-root .xk-count{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.4}
.mn-root .xk-count input{margin-top:3px;width:18px;height:18px;accent-color:var(--ink)}
.mn-root .xk-count em{font-style:normal;color:var(--gold);font-weight:600}
.mn-root .xk-btn{justify-self:center;display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 28px;border-radius:999px;border:0;background:var(--ink);color:#f6e7c4;font:inherit;font-size:16px;font-weight:600;text-decoration:none;cursor:pointer}
.mn-root .xk-btn:disabled{opacity:.55;cursor:default}
.mn-root .xk-error{color:#9b1c26;font-size:15px;text-align:center}
.mn-root .xk-dim{font-size:14px;color:#4a5070;text-align:center}
.mn-root .xk-link{justify-self:center;background:none;border:0;color:var(--ink);font:inherit;font-size:15px;text-decoration:underline;text-underline-offset:3px;cursor:pointer;margin-top:8px}
.mn-root .xk-done{display:grid;gap:10px;text-align:center;justify-items:center}
.mn-root .xk-done__k{font-size:14px;font-weight:600;color:var(--gold)}
.mn-root .xk-done h2{font-family:var(--mn-serif);font-weight:500;font-size:30px}
.mn-root .xk-done__p{font-size:16px;line-height:1.5}
.mn-root .xk-done__x{display:grid;gap:10px;justify-items:center;margin-top:6px;font-size:15px}
.mn-over{text-align:center;font-size:16px}

/* grapes, coins and a torotot lie on the cloth beside the cards (under them, never on the words) */
.mn-prop{position:absolute;z-index:0;width:calc(var(--pw) * var(--mm));height:auto;pointer-events:none}
.mn-prop--grapes{right:calc(var(--pw) * var(--mm) * -.7);top:-30px}
.mn-prop--coins{left:calc(var(--pw) * var(--mm) * -.62);bottom:-40px}
.mn-prop--torotot{right:calc(var(--pw) * var(--mm) * -.45);top:-50px}

/* the sign-off sits on a dark patch of cloth so it reads over the dots */
.mn-foot{display:grid;justify-items:center;gap:12px;padding:22px 26px;border-radius:18px;background:rgba(7,10,28,.86);color:#efe6d2;font-size:15px;text-align:center}
.mn-foot__made a{color:#fff;font-family:var(--mn-serif);font-style:italic;font-size:17px;text-decoration:none}
.mn-foot__cta{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(239,230,210,.45);color:#efe6d2;font-size:14px;text-decoration:none}
.mn-foot__guest{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}
.mn-foot__guest a{color:#fff;font-weight:600}

@container (max-width:700px){
  .mn-hero,.mn-body{--cx:var(--cx-t);--cy:var(--cy-t);--cr:var(--cr-t);--tile-s:var(--tile-t);--hh:var(--hh-t);--mm:calc(100cqw / 390)}
  .mn-hero{aspect-ratio:390/844}
  .mn-pic--wide{display:none}
  .mn-pic--tall{display:block}
  .mn-where{grid-template-columns:1fr}
}
@media (prefers-reduced-motion:reduce){.mn-root *{animation:none!important;transition:none!important}}
`;
