// Videoke night. Phone layouts are container queries; the picture-specific numbers are set on the
// children (.vk-hero/.vk-body), since a container query can't restyle the container itself. Words
// on the TV are outlined in navy like real videoke lyrics, so they read on any part of the backdrop.
export const VK_CSS = `
.vk-root{--ink:#17181f;--blue:#1d3c8f;--red:#b3121b;--paper:#f4f0e6;
  container-type:inline-size;position:relative;background:#120c08;color:var(--ink);font-family:var(--vk-sans);-webkit-font-smoothing:antialiased;overflow-x:clip}
.vk-root *{box-sizing:border-box}
.vk-root.vk-page{min-height:100svh}
.vk-root p,.vk-root h1,.vk-root h2,.vk-root h3,.vk-root ol,.vk-root ul{margin:0;padding:0}
.vk-hero,.vk-body{--sx:var(--sx-w);--sy:var(--sy-w);--sw:var(--sw-w);--sh:var(--sh-w);--ar:var(--ar-w);--tw:1.1cqw;--ledk:.38}

.vk-hero{position:relative;aspect-ratio:var(--ar);overflow:hidden}
.vk-pic{position:absolute;inset:0}
.vk-pic--tall{display:none}
.vk-bg{position:absolute;inset:0;width:100%;height:100%;display:block}
/* the LED: red segments on the box's dark window (its height is % of the picture's height; the
   font follows the picture's width, so it is set from the LED's share of the frame) */
.vk-led{position:absolute;display:flex;align-items:center;justify-content:flex-start;padding-left:3%;overflow:hidden;
  font-family:Oswald,var(--vk-sans);font-weight:600;letter-spacing:.12em;color:#ff3b2b;text-shadow:0 0 4px rgba(255,59,43,.8);
  font-size:calc(var(--lh) * var(--ledk))}
/* the Christmas lights: each bulb's glow breathes on its own beat */
.vk-twinkle{position:absolute;width:var(--tw);aspect-ratio:1;translate:-50% -50%;border-radius:50%;pointer-events:none;mix-blend-mode:screen;
  background:radial-gradient(closest-side,var(--c),transparent);opacity:.35;animation:vk-tw var(--d) ease-in-out var(--dl) infinite alternate}
@keyframes vk-tw{0%{opacity:.12;transform:scale(.8)}100%{opacity:.85;transform:scale(1.25)}}
.vk-parol{position:absolute;aspect-ratio:1;translate:-50% -50%;border-radius:50%;pointer-events:none;mix-blend-mode:screen;
  background:radial-gradient(closest-side,rgba(255,120,80,.42),rgba(255,120,80,0));animation:vk-breathe 5.5s ease-in-out var(--dl) infinite alternate}
@keyframes vk-breathe{0%{opacity:.35}100%{opacity:.9}}

/* the TV screen */
.vk-screen{position:absolute;z-index:2;left:calc(var(--sx) * 1%);top:calc(var(--sy) * 1%);width:calc(var(--sw) * 1%);height:calc(var(--sh) * 1%);
  --s:calc(var(--sw) * 1cqw);overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;
  padding:0 calc(var(--s) * .06);color:#fff;background:#0b1c63}
.vk-scenic{position:absolute;inset:-20%;z-index:-1;
  background:radial-gradient(40% 50% at 25% 70%,rgba(80,150,255,.55),transparent 70%),radial-gradient(35% 45% at 78% 30%,rgba(255,120,190,.35),transparent 70%),radial-gradient(50% 40% at 60% 90%,rgba(70,220,200,.28),transparent 70%),linear-gradient(180deg,#0a1650,#123a9a)}
.vk-root.is-moving .vk-scenic{animation:vk-drift 18s ease-in-out infinite alternate}
@keyframes vk-drift{0%{transform:translate(-4%,-3%) scale(1)}100%{transform:translate(4%,3%) scale(1.08)}}
.vk-no,.vk-res{position:absolute;top:calc(var(--s) * .035);font-family:Oswald,var(--vk-sans);font-weight:600;font-size:max(14px,calc(var(--s) * .044));letter-spacing:.06em;
  -webkit-text-stroke:3px #0a1440;paint-order:stroke fill;text-transform:uppercase}
.vk-no{left:calc(var(--s) * .035)}
.vk-res{right:calc(var(--s) * .035);color:#ffd23a}
.vk-lyric{width:100%}
.vk-title{position:relative;font-family:var(--vk-sans);font-weight:700;font-size:calc(var(--s) * .088);line-height:1.12;text-wrap:balance;letter-spacing:.005em;
  color:#fff;-webkit-text-stroke:calc(var(--s) * .014) #0a1440;paint-order:stroke fill}
.vk-lyric[data-len="mid"] .vk-title{font-size:calc(var(--s) * .08)}
.vk-lyric[data-len="long"] .vk-title{font-size:calc(var(--s) * .068)}
.vk-lyric[data-len="longer"] .vk-title{font-size:calc(var(--s) * .058)}
.vk-title__base{display:block}
/* the sung part: the same words in yellow, wiping in left to right */
.vk-title__sung{position:absolute;inset:0;display:block;color:#ffd23a;clip-path:inset(0 100% 0 0);animation:vk-sing 9s linear .8s infinite}
@keyframes vk-sing{0%{clip-path:inset(0 100% 0 0)}55%{clip-path:inset(0 0 0 0)}88%{clip-path:inset(0 0 0 0);opacity:1}96%{opacity:0;clip-path:inset(0 0 0 0)}97%{clip-path:inset(0 100% 0 0);opacity:0}100%{clip-path:inset(0 100% 0 0);opacity:1}}
.vk-nw{white-space:nowrap}
.vk-sub{margin-top:calc(var(--s) * .04)!important;font-weight:600;font-size:max(14px,calc(var(--s) * .046));line-height:1.35;text-wrap:balance;
  -webkit-text-stroke:3px #0a1440;paint-order:stroke fill}

/* ── the coffee table: the rest of the page ── */
.vk-body{position:relative;display:flex;flex-direction:column;align-items:center;gap:clamp(36px,5cqw,60px);padding:clamp(44px,5cqw,72px) 18px clamp(48px,6cqw,90px);
  background:var(--wood) 0 0/720px repeat}
.vk-body::before{content:"";position:absolute;inset:0 0 auto;height:140px;background:linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,0));pointer-events:none}
.vk-reveal{opacity:0;transform:translateY(18px) rotate(var(--r,0deg));transition:opacity .8s ease,transform .8s ease}
.vk-reveal.is-in{opacity:1;transform:rotate(var(--r,0deg))}
.vk-card,.vk-book{position:relative;z-index:1;width:min(480px,100%);background:var(--paper);color:var(--ink);border-radius:3px;
  box-shadow:0 1px 1px rgba(0,0,0,.35),0 26px 40px -22px rgba(0,0,0,.85);transform:rotate(var(--r,0deg))}
.vk-card{padding:clamp(24px,3cqw,32px) clamp(22px,3cqw,30px)}
.vk-where{--r:.6deg}.vk-x{--r:-.5deg}.vk-faq{--r:.4deg}.vk-reply{--r:-.3deg}.vk-book{--r:-.6deg}
.vk-h{font-family:var(--vk-serif);font-weight:500;font-size:28px;line-height:1.12;text-align:center}
.vk-h--s{font-size:20px;font-style:italic;text-align:left;color:var(--blue);margin-bottom:6px!important}

/* the song book page */
.vk-book{padding:0 0 22px;overflow:hidden}
.vk-book__bar{display:grid;grid-template-columns:80px 1fr auto;gap:12px;padding:10px 22px;background:var(--blue);color:#fff;font-family:Oswald,var(--vk-sans);font-weight:600;font-size:14px;letter-spacing:.08em;text-transform:uppercase}
.vk-book .vk-h{margin:22px 22px 8px!important}
.vk-lineup{list-style:none;padding:0 22px!important}
.vk-lineup li{display:grid;grid-template-columns:80px 1fr auto;gap:12px;align-items:baseline;padding:11px 0;border-top:1px dashed rgba(23,24,31,.25)}
.vk-lineup li:first-child{border-top:0}
.vk-lineup__no{font-family:Oswald,var(--vk-sans);font-weight:600;font-size:17px;color:var(--red);letter-spacing:.04em}
.vk-lineup b{font-size:17px;font-weight:600;line-height:1.3}
.vk-lineup li>:last-child{font-size:15px;color:#3b3d4d;white-space:nowrap}

.vk-where{display:grid;grid-template-columns:1fr 1fr;gap:22px;font-size:16px;line-height:1.45}
.vk-where p:first-of-type{font-weight:600}
.vk-root .xk-addr{font-weight:400!important;color:#3b3d4d}
.vk-root .xk-links{display:block;margin-top:8px}

.vk-root .xk-x__h{font-family:var(--vk-serif);font-size:24px;line-height:1.15;text-align:center}
.vk-root .xk-x__budget{margin-top:10px!important;text-align:center;font-family:var(--vk-serif);font-size:24px;color:var(--red)}
.vk-root .xk-x__budget span{font-family:var(--vk-sans);font-size:15px;color:#3b3d4d}
.vk-root .xk-x__weeks{list-style:none;margin-top:12px!important;font-size:15px;line-height:1.7}
.vk-root .xk-x__weeks span{display:inline-block;min-width:64px;color:var(--blue);font-weight:600}
.vk-root .xk-x__p{margin-top:12px!important;font-size:15px;line-height:1.5;text-align:center}
.vk-faq h2{font-family:var(--vk-serif);font-weight:500;font-size:28px;text-align:center;margin-bottom:8px!important}
.vk-root .xk-faq{padding:14px 0;border-top:1px solid rgba(23,24,31,.15)}
.vk-root .xk-faq:first-of-type{border-top:0}
.vk-root .xk-faq h3{font-size:17px;font-weight:600;line-height:1.3}
.vk-root .xk-faq p{margin-top:6px!important;font-size:15px;line-height:1.55;color:#33354a}

/* the reply, and the score after a yes */
.vk-slot{position:relative;width:min(480px,100%)}
.vk-slot>.vk-card{width:100%}
.vk-mic{position:absolute;z-index:0;width:calc(var(--pw) * 1px * .9);max-width:none;left:calc(var(--pw) * -.5px);top:-80px;pointer-events:none}
.vk-by{text-align:center;font-size:14px;font-weight:600;color:var(--blue);margin-bottom:6px!important}
.vk-root .xk-reply__h{font-family:var(--vk-serif);font-weight:500;font-size:28px;line-height:1.12;text-align:center;text-wrap:balance}
.vk-root .xk-form{display:grid;gap:16px;margin-top:20px}
.vk-root .xk-choices{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.vk-root .xk-choice{min-height:46px;padding:0 20px;border-radius:999px;border:1.5px solid rgba(23,24,31,.45);background:transparent;color:var(--ink);font:inherit;font-size:15px;font-weight:500;cursor:pointer}
.vk-root .xk-choice.is-on{background:var(--blue);border-color:var(--blue);color:#fff}
.vk-root .xk-field{display:grid;gap:4px;font-size:14px;font-weight:600;color:#3b3d4d}
.vk-root .xk-line{width:100%;min-height:44px;border:0;border-bottom:1.5px solid rgba(23,24,31,.4);background:transparent;color:var(--ink);font:inherit;font-size:17px;padding:6px 2px;border-radius:0;outline:none}
.vk-root .xk-line:focus{border-bottom-color:var(--blue)}
.vk-root .xk-more{display:grid;gap:14px;font-size:15px}
.vk-root .xk-count{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.4}
.vk-root .xk-count input{margin-top:3px;width:18px;height:18px;accent-color:var(--blue)}
.vk-root .xk-count em{font-style:normal;color:var(--red);font-weight:600}
.vk-root .xk-btn{justify-self:center;display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 28px;border-radius:999px;border:0;background:var(--blue);color:#fff;font:inherit;font-size:16px;font-weight:600;text-decoration:none;cursor:pointer}
.vk-root .xk-btn:disabled{opacity:.55;cursor:default}
.vk-root .xk-error{color:#a3121b;font-size:15px;text-align:center}
.vk-root .xk-dim{font-size:14px;color:#4b4d5e;text-align:center}
.vk-root .xk-link{justify-self:center;background:none;border:0;color:var(--ink);font:inherit;font-size:15px;text-decoration:underline;text-underline-offset:3px;cursor:pointer;margin-top:8px}
.vk-root .xk-done{display:grid;gap:10px;text-align:center;justify-items:center}
.vk-root .xk-done__k{font-size:14px;font-weight:600;color:var(--blue)}
.vk-root .xk-done h2{font-family:var(--vk-serif);font-weight:500;font-size:30px}
.vk-root .xk-done__p{font-size:16px;line-height:1.5}
.vk-root .xk-done__x{display:grid;gap:10px;justify-items:center;margin-top:6px;font-size:15px}
.vk-score{display:grid;justify-items:center;gap:2px;margin:0 auto 18px;padding:12px 26px 10px;width:max-content;border-radius:10px;background:#0d0d12;box-shadow:inset 0 0 0 2px #26262e}
.vk-score__k{font-family:Oswald,var(--vk-sans);font-weight:600;font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:#ffb1aa}
.vk-score b{font-family:Oswald,var(--vk-sans);font-weight:600;font-size:64px;line-height:1;color:#ff4034;text-shadow:0 0 14px rgba(255,64,52,.55);font-variant-numeric:tabular-nums}
.vk-over{text-align:center;font-size:16px}

.vk-foot{display:grid;justify-items:center;gap:12px;padding:22px 26px;border-radius:18px;background:rgba(10,7,5,.82);color:#efe6d2;font-size:15px;text-align:center}
.vk-foot__made a{color:#fff;font-family:var(--vk-serif);font-style:italic;font-size:17px;text-decoration:none}
.vk-foot__cta{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(239,230,210,.45);color:#efe6d2;font-size:14px;text-decoration:none}
.vk-foot__guest{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}
.vk-foot__guest a{color:#fff;font-weight:600}

@container (max-width:700px){
  .vk-hero,.vk-body{--sx:var(--sx-t);--sy:var(--sy-t);--sw:var(--sw-t);--sh:var(--sh-t);--ar:var(--ar-t);--tw:3.4cqw;--ledk:1.3}
  .vk-pic--wide{display:none}
  .vk-pic--tall{display:block}
  .vk-where{grid-template-columns:1fr}
  .vk-body{background-size:420px}
}
@media (prefers-reduced-motion:reduce){.vk-root *{animation:none!important;transition:none!important}}
`;
