// The Christmas party invites (Office desk, The gift table, Raffle night): a paper theatre rendered
// in Blender (~/rsvp-teaser/bunot/invites.py), the party's name in the scene's calm sky, then the
// night with cream paper cards. Each design sets its colours and the name's place (looks.ts) as
// variables on .xd-root. Phone layouts are container queries (the builder's preview is narrower).
export const XMAS_CSS = `
.xd-root{
  --paper:#fbf4e4; --paper-ink:#1f2a3d; --muted:rgba(31,42,61,.66);
  --cream:#fbf3e2; --cream-muted:rgba(251,243,226,.72); --red:#c8302f;
  container-type:inline-size; position:relative; background:var(--night2); color:var(--cream);
  display:flex; flex-direction:column;
  font-family:var(--xd-sans); -webkit-font-smoothing:antialiased; overflow-x:clip;
}
.xd-root *{box-sizing:border-box}
.xd-root.xv-page{min-height:100svh}
.xd-root p,.xd-root h1,.xd-root h2,.xd-root h3,.xd-root dl,.xd-root dd,.xd-root ol,.xd-root ul{margin:0;padding:0}

/* the hero: the render, the name in its sky, snow over it all */
.xd-hero{position:relative;overflow:hidden;aspect-ratio:16/9;background:var(--night)}
.xd-hero picture img,.xd-hero>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.xd-sky{position:absolute;left:50%;top:var(--sky-top);bottom:var(--sky-bottom);width:min(var(--sky-w),860px);transform:translateX(-50%);text-align:center;z-index:2;display:flex;flex-direction:column;justify-content:center;align-items:center}
.xd-k{font-size:clamp(13px,1.1cqw,15px);letter-spacing:.3em;text-transform:uppercase;color:var(--gold);font-weight:600;text-shadow:0 1px 10px rgba(10,14,32,.75)}
.xd-title{margin-top:.45em!important;font-family:var(--xd-serif);font-weight:600;font-size:clamp(32px,5cqw,78px);line-height:1.02;letter-spacing:-.01em;color:var(--cream);text-wrap:balance;text-shadow:0 2px 24px rgba(10,14,32,.55)}
.xd-title em{font-style:italic;color:#ffe3a3}
/* a long name steps down, so it stays in its box */
.xd-title[data-len="long"]{font-size:clamp(28px,3.8cqw,60px)}
.xd-title[data-len="longer"]{font-size:clamp(26px,3.6cqw,54px)}
.xd-when{margin-top:.75em!important;font-size:clamp(17px,1.6cqw,24px);font-weight:500;color:var(--cream);letter-spacing:.01em;line-height:1.35;text-wrap:balance;text-shadow:0 2px 16px rgba(10,14,32,.6)}
.xd-nw{white-space:nowrap}
.xd-hero>.xd-hero-tall{display:none}
.xd-where{display:block;margin-top:.2em;font-size:.8em;font-weight:500;color:var(--cream)}
.xd-cta{display:inline-flex;align-items:center;justify-content:center;margin-top:1.4em;min-height:46px;padding:0 24px;border-radius:999px;background:var(--gold);color:#2a1d05;font-weight:600;font-size:15px;text-decoration:none;border:0;cursor:pointer}
.xd-flake{position:absolute;top:-4%;border-radius:50%;background:#fff;pointer-events:none;z-index:1;animation:xd-fall var(--d) linear var(--dl) infinite;opacity:var(--o)}
@keyframes xd-fall{0%{top:-4%;transform:translateX(0)}50%{transform:translateX(var(--s))}100%{top:104%;transform:translateX(0)}}
@container (max-width:700px){
  .xd-hero{aspect-ratio:4/5}
  .xd-sky{top:var(--sky-top-m);bottom:var(--sky-bottom-m);width:var(--sky-w-m)}
  .xd-title{font-size:clamp(28px,9cqw,48px)}
  .xd-k{font-size:13px;letter-spacing:.24em}
  .xd-title[data-len="mid"]{font-size:8cqw}
  .xd-title[data-len="long"]{font-size:7cqw}
  .xd-title[data-len="longer"]{font-size:6cqw}
  .xd-when{font-size:18px}
  .xd-dot{display:none}
  .xd-hero>.xd-hero-wide{display:none}
  .xd-hero>.xd-hero-tall{display:block}
  .xd-at{display:block}
}

/* ── below the theatre ──────────────────────────────────────────────────── */
.xv-body{position:relative;flex:1;padding:clamp(48px,7cqw,100px) 18px clamp(56px,8cqw,110px);background:linear-gradient(180deg,var(--night0) 0%,var(--night) 30%,var(--night2) 100%)}
.xv-body > *{max-width:980px;margin-left:auto;margin-right:auto}
.xv-dim{color:rgba(31,42,61,.6);font-size:13px}
.xv-links{display:block;margin-top:6px}
/* the sign-off: one ornament, one line, one quiet button; then the page simply ends on the night */
.xv-foot{display:grid;justify-items:center;gap:12px;margin-top:clamp(64px,9cqw,110px)!important;padding-top:28px;text-align:center;color:var(--cream-muted);font-size:14px}
.xv-foot__orn{color:var(--gold);font-size:14px;letter-spacing:.4em;opacity:.9}
.xv-foot__made a{color:var(--cream);font-family:var(--xd-serif);font-style:italic;font-size:16px;text-decoration:none}
.xv-foot__cta{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(251,243,226,.35);color:var(--cream);font-size:13px;letter-spacing:.04em;text-decoration:none}
.xv-foot__cta:hover{border-color:var(--gold);color:var(--gold)}
.xv-foot__guest{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}
.xv-foot__guest a{color:var(--cream);font-weight:600;text-decoration:underline;text-underline-offset:3px}
.xd-reveal{opacity:0;transform:translateY(16px) rotate(var(--r,0deg));transition:opacity .7s ease,transform .7s ease}
.xd-reveal.is-in{opacity:1;transform:rotate(var(--r,0deg))}

/* the exchange: a gift tag on a string (desk, table) */
.xv-tag{position:relative;width:min(380px,100%);margin:clamp(36px,5cqw,64px) auto 0;padding:34px 28px 26px 48px;background:#f6e8c7;color:#3a2a14;
  clip-path:polygon(28px 0,100% 0,100% 100%,28px 100%,0 50%);box-shadow:0 18px 30px -18px rgba(0,0,0,.6);--r:-2deg;transform:rotate(-2deg)}
.xv-tag::before{content:"";position:absolute;left:18px;top:50%;width:12px;height:12px;margin-top:-6px;border-radius:50%;background:var(--night);box-shadow:inset 0 0 0 2px rgba(0,0,0,.15)}
.xv-tag::after{content:"";position:absolute;left:-60px;top:50%;width:84px;height:2px;background:#c9302f;transform:rotate(-14deg);transform-origin:right center}
.xv-tag__k{font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:#9b6f1f;font-weight:600}
.xv-tag__h{margin-top:8px!important;font-family:var(--xd-serif);font-size:24px;line-height:1.15;font-weight:600;text-wrap:balance}
.xv-tag__budget{margin-top:10px!important;font-family:"Caveat",cursive;font-size:30px;line-height:1;color:#a8262f}
.xv-tag__budget span{font-size:22px;color:#6b5330}
.xv-tag__wk{margin-top:12px!important;font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#9b6f1f;font-weight:600}
.xv-tag__weeks{list-style:none;margin-top:4px!important;font-size:14px;line-height:1.7}
.xv-tag__weeks span{display:inline-block;min-width:56px;color:#8a7350}
.xv-tag__p{margin-top:12px!important;font-size:14px;line-height:1.5;color:#5b4528}

/* FAQ: a paper card, like everything else on the page */
.xv-faq{margin-top:clamp(40px,5cqw,70px)!important;max-width:560px!important;color:#1f2a3d;background:#fbf4e4;padding:clamp(26px,4cqw,40px);box-shadow:0 26px 44px -26px rgba(0,0,0,.75);--r:.6deg;transform:rotate(.6deg)}
.xv-faq h2{font-family:var(--xd-serif);font-size:26px;font-weight:600}
.xv-faq__item{padding:16px 0;border-top:1px solid rgba(31,42,61,.14)}
.xv-faq__item h3{font-size:16px;font-weight:600}
.xv-faq__item p{margin-top:6px!important;color:rgba(31,42,61,.78);line-height:1.6}
.xv-table .xv-faq{border:6px double #c9a13d;outline:1px solid #c9a13d;outline-offset:-14px;transform:none;color:#3a2a14}
.xv-raffle .xv-faq{background:#f6efdf;border:2px solid #b8913a;box-shadow:0 0 0 8px #f6efdf,0 0 0 10px #b8913a,0 34px 60px -30px rgba(0,0,0,.85);transform:none;width:calc(100% - 24px)}
.xv-desk .xv-faq{border-top:14px solid #3a4a6b}

/* the reply, shared bits: fields are lines written on the paper, never boxes */
#rsvp{margin-top:clamp(40px,6cqw,80px)}
.xv-form{display:grid;gap:14px;margin-top:18px}
.xv-line{width:100%;min-height:46px;padding:10px 2px 8px;border:0;border-bottom:1.5px solid currentColor;background:transparent;font:inherit;font-size:17px;color:inherit;outline:none;border-radius:0}
.xv-line::placeholder{color:currentColor;opacity:.42}
.xv-line:focus{border-bottom-width:2.5px}
.xv-more label{font-size:13px;opacity:.7}
.xv-choices{display:flex;gap:8px;flex-wrap:wrap}
.xv-choice{min-height:44px;padding:0 18px;border-radius:999px;border:1.5px solid currentColor;background:transparent;font:inherit;font-size:15px;font-weight:500;color:inherit;cursor:pointer;opacity:.75}
.xv-choice.is-on{opacity:1;background:var(--choice-on,#1f2a3d);border-color:var(--choice-on,#1f2a3d);color:var(--choice-on-ink,#fbf3e2)}
.xv-count{display:flex;gap:10px;align-items:center;min-height:44px;font-size:15px;cursor:pointer}
.xv-count input{flex:none;width:20px;height:20px;accent-color:var(--green)}
.xv-count em{font-style:normal;opacity:.7}
.xv-btn{justify-self:start;min-height:50px;padding:0 28px;border-radius:999px;border:0;background:var(--green);color:#fbf3e2;font:inherit;font-weight:600;font-size:16px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
.xv-btn:disabled{opacity:.55;cursor:default}
.xv-btn--gold{background:var(--gold);color:#2a1d05;margin-top:12px}
.xv-link{background:none;border:0;padding:8px 0;min-height:44px;font:inherit;font-size:14px;color:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;margin-top:10px}
.xv-error{color:#b13a2b;font-size:14px}
.xv-reply__h{font-family:var(--xd-serif);font-weight:600;font-size:clamp(28px,3.6cqw,40px);line-height:1.08;text-wrap:balance}
.xv-done h2{font-family:var(--xd-serif);font-weight:600;font-size:clamp(30px,4cqw,44px);line-height:1.05;margin-top:6px!important}
.xv-done__k{font-size:12px;letter-spacing:.24em;text-transform:uppercase;opacity:.7}
.xv-done__p{margin-top:10px!important;font-size:16px;line-height:1.55;opacity:.85}
.xv-done__x{margin-top:16px;padding-top:14px;border-top:1px dashed currentColor}
.xv-over{text-align:center;color:var(--cream);margin-top:60px}
.xv-over h2{font-family:var(--xd-serif);font-size:44px;margin-top:8px!important}

/* ── Office desk: the party on a desk ─────────────────────────────────────── */
.xv-desk .xv-body{background:
  repeating-linear-gradient(92deg,rgba(0,0,0,.05) 0 2px,transparent 2px 22px),
  linear-gradient(180deg,#2a1b12 0%,#6e4a33 8%,#7a5238 60%,#6a452f 100%)}
.dk-spread{display:grid;grid-template-columns:auto auto;justify-content:center;gap:clamp(22px,4cqw,48px);align-items:start;max-width:980px;margin:0 auto}
.dk-cal{--r:-3deg;transform:rotate(-3deg);width:clamp(170px,22cqw,230px);background:#fbf7ef;border-radius:10px;box-shadow:0 24px 40px -22px rgba(0,0,0,.7);text-align:center;padding:0 0 18px;color:#1f2a3d;position:relative}
.dk-cal__rings{position:absolute;top:-10px;left:0;right:0;display:flex;justify-content:space-around;padding:0 30%}
.dk-cal__rings i{width:10px;height:22px;border-radius:6px;background:#9aa0ad;box-shadow:inset 0 0 0 2px #6d7380}
.dk-cal__mo{display:block;background:#c8302f;color:#fff;border-radius:10px 10px 0 0;padding:16px 0 10px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;font-size:14px}
.dk-cal__day{display:block;font-family:var(--xd-serif);font-size:clamp(72px,10cqw,110px);line-height:1;margin-top:8px}
.dk-cal__wd{display:block;font-size:15px;color:#5b6478;margin-top:4px}
.dk-notes{display:flex;flex-wrap:wrap;gap:18px;align-content:flex-start;padding-top:8px}
.dk-note{width:clamp(170px,20cqw,220px);min-height:150px;padding:28px 18px 18px;color:#2a2a2a;box-shadow:0 16px 24px -16px rgba(0,0,0,.6);position:relative;font-size:15px;line-height:1.4}
.dk-note::before{content:"";position:absolute;top:-9px;left:50%;width:70px;height:20px;margin-left:-35px;background:rgba(255,255,255,.45);transform:rotate(-3deg)}
.dk-note__k{display:block;font-size:11px;letter-spacing:.22em;text-transform:uppercase;opacity:.6;margin-bottom:6px}
.dk-note .xv-links{margin-top:10px}
.dk-note b{display:block;font-family:"Caveat",cursive;font-weight:600;font-size:26px;line-height:1.05}
.dk-note .xv-dim{display:block;margin-top:4px;color:rgba(0,0,0,.55)}
.dk-note--y{background:#ffe680;--r:2deg;transform:rotate(2deg)}
.dk-note--p{background:#ffc4cf;--r:-1.5deg;transform:rotate(-1.5deg)}
.dk-note--g{background:#c5ecd2;--r:2.5deg;transform:rotate(2.5deg)}
.dk-pad{grid-column:1 / -1;justify-self:center;width:min(520px,100%);margin-top:8px;padding:26px 28px 24px 56px;color:#1f2a3d;--r:1deg;transform:rotate(1deg);
  background:linear-gradient(90deg,transparent 40px,rgba(200,48,47,.45) 40px 42px,transparent 42px),repeating-linear-gradient(180deg,#fffdf6 0 33px,#bcd3ea 33px 34px);box-shadow:0 20px 34px -22px rgba(0,0,0,.7);border-top:14px solid #3a4a6b}
.dk-pad__h{font-family:"Caveat",cursive;font-size:30px;font-weight:700;line-height:34px;height:34px;margin:0!important}
.dk-pad ul{list-style:none}
.dk-pad li{display:flex;align-items:flex-end;gap:12px;height:34px;padding-bottom:4px;font-size:17px}
.dk-pad li i{flex:none;width:14px;height:14px;border:1.5px solid #3a4a6b;border-radius:3px;transform:translateY(2px)}
.dk-pad li b{flex:1;font-family:"Caveat",cursive;font-size:24px;font-weight:600}
.dk-pad li span{font-size:13px;color:#5b6478}
.xv-desk .xv-tag{margin-top:clamp(44px,6cqw,70px)}
.xv-desk .xv-tag::before{background:#6e4a33}
.dk-memo{max-width:560px;margin:0 auto;background:#fffdf7;color:#1f2a3d;padding:clamp(28px,4cqw,48px);box-shadow:0 26px 44px -26px rgba(0,0,0,.75);--r:-.6deg;transform:rotate(-.6deg)}
.dk-memo__brand{font-family:var(--xd-serif);font-size:clamp(40px,6cqw,64px);font-weight:700;letter-spacing:.04em;text-transform:uppercase;line-height:1;margin-bottom:18px!important;padding-bottom:14px;border-bottom:1px solid rgba(31,42,61,.14);color:#1f2a3d}
.dk-memo .xv-reply__h{margin-bottom:8px!important}
.dk-cal__time{display:block;margin-top:6px;font-family:"Caveat",cursive;font-size:26px;font-weight:600;color:#c8302f}
.dk-memo .xv-reply__h{font-size:clamp(22px,2.6cqw,28px);font-family:var(--xd-sans);font-weight:600}
.dk-memo__lines{display:grid;gap:4px}
.dk-memo__lines > div{display:grid;grid-template-columns:72px 1fr;align-items:center;gap:10px;min-height:52px;border-bottom:1px solid rgba(31,42,61,.14)}
.dk-memo__lines dt{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#5b6478;font-weight:600}
.dk-memo__lines dd{font-size:17px}
.dk-memo .xv-line{border-bottom:0;min-height:44px;font-family:"Caveat",cursive;font-size:26px;color:#1d3a8a}
.dk-memo .xv-choices{padding:6px 0}
.xv-desk{--choice-on:#1f4d3d}
.xd-root .dk-memo input.xv-line{font-size:26px!important}
.xd-root .tb-place input.xv-line{font-size:20px!important}
@container (max-width:640px){
  .dk-spread{grid-template-columns:1fr;justify-items:center}
  .dk-notes{justify-content:center}
  .dk-note{width:calc(50% - 10px);min-height:130px}
}

/* ── The gift table: a Noche Buena menu card ──────────────────────────────── */
.xv-table .xv-body{background:
  radial-gradient(60% 50% at 50% 0%,rgba(226,176,74,.12),transparent 70%),
  repeating-linear-gradient(90deg,#1b3a31 0 34px,#1d3d34 34px 36px)}
.tb-table{display:grid;justify-items:center}
.tb-menu{width:min(560px,100%);text-align:center;color:#3a2a14;background:#fbf4e4 url("/tools/bunot/paper.webp") center/280px;padding:clamp(34px,5cqw,56px) clamp(26px,5cqw,56px);
  box-shadow:0 30px 50px -30px rgba(0,0,0,.8);outline:1px solid #c9a13d;outline-offset:-14px;border:6px double #c9a13d}
.tb-orn{color:#a8262f;letter-spacing:.5em;font-size:14px}
.tb-k{margin-top:14px!important;font-size:12px;letter-spacing:.36em;text-transform:uppercase;color:#8a6a2a;font-weight:600}
.tb-date{margin-top:10px!important;font-family:var(--xd-serif);font-style:italic;font-weight:500;font-size:clamp(28px,4cqw,40px);line-height:1.1;text-wrap:balance}
.tb-time{margin-top:6px!important;font-size:15px;color:#6b5330}
.tb-rule{display:flex;align-items:center;gap:12px;color:#c9a13d;margin:22px auto;max-width:240px;font-size:12px}
.tb-rule i{flex:1;height:1px;background:#c9a13d}
.tb-courses{list-style:none;display:grid;gap:14px}
.tb-courses li{display:grid;gap:2px}
.tb-courses b{font-family:var(--xd-serif);font-size:21px;font-weight:600}
.tb-courses span{font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:#8a6a2a}
.tb-where{font-size:16px;line-height:1.5}
.tb-where p:first-child{font-family:var(--xd-serif);font-size:20px;font-weight:600}
.tb-wear{margin-top:12px!important;font-size:15px;color:#3a2a14}
.tb-wear__k{display:block;font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:#8a6a2a;font-weight:600;margin-bottom:2px}
.xv-table .xv-tag{margin-top:clamp(40px,6cqw,64px);background:#fbe0d6}
.xv-table .xv-tag::before{background:#1b3a31}
.tb-place{position:relative;max-width:560px;margin:0 auto;padding:clamp(40px,5cqw,56px) clamp(26px,5cqw,52px) clamp(30px,4cqw,44px);background:#fbf4e4;color:#3a2a14;text-align:center;
  box-shadow:0 34px 40px -30px rgba(0,0,0,.85);border-radius:4px}
.tb-place__fold{position:absolute;left:0;right:0;top:0;height:1px;background:rgba(0,0,0,.12)}
.tb-place .xv-reply__h{font-style:italic;font-weight:500}
.tb-place .xv-form{justify-items:center;text-align:center}
.tb-place .xv-line{text-align:center;max-width:360px;font-family:var(--xd-serif);font-size:20px;color:#3a2a14}
.tb-place .xv-choices{justify-content:center}
.tb-place .xv-btn{justify-self:center;background:#a8262f;margin-top:10px}
.tb-place .xv-count{justify-content:center}
.xv-table{--choice-on:#a8262f}

/* ── Raffle night: a theatre programme ────────────────────────────────────── */
.xv-raffle .xv-body{background:
  radial-gradient(50% 40% at 50% 0%,rgba(255,236,190,.14),transparent 70%),
  linear-gradient(180deg,var(--night0),var(--night) 40%,#1a1336 100%)}
.rf-house{display:grid;justify-items:center;gap:clamp(36px,5cqw,60px)}
.rf-bill{width:min(560px,calc(100% - 24px));background:#f6efdf;color:#1c1a2e;padding:clamp(30px,5cqw,52px) clamp(24px,5cqw,52px);border:2px solid #b8913a;box-shadow:0 0 0 8px #f6efdf,0 0 0 10px #b8913a,0 34px 60px -30px rgba(0,0,0,.85);text-align:center}
.rf-bill__top{font-family:"Oswald",var(--xd-sans);font-size:13px;letter-spacing:.42em;text-transform:uppercase;color:#7a1f3d}
.rf-bill__top span{color:#b8913a}
.rf-bill__title{margin-top:10px!important;font-family:"Oswald",var(--xd-sans);font-weight:600;text-transform:uppercase;font-size:clamp(30px,5cqw,52px);line-height:1;letter-spacing:.02em;text-wrap:balance}
.rf-bill__date{margin-top:12px!important;font-size:15px;color:#5a5470;padding-bottom:18px;border-bottom:1px solid rgba(184,145,58,.6)}
.rf-lineup{list-style:none;margin-top:18px!important;display:grid;gap:12px;text-align:left}
.rf-lineup li{display:flex;align-items:baseline;gap:10px;font-size:18px}
.rf-lineup b{font-weight:600}
.rf-lineup i{flex:1;border-bottom:2px dotted rgba(28,26,46,.35);transform:translateY(-4px)}
.rf-lineup span{font-family:"Oswald",var(--xd-sans);font-size:15px;letter-spacing:.06em;color:#7a1f3d}
.rf-bill__foot{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:22px;padding-top:18px;border-top:1px solid rgba(184,145,58,.6);text-align:left;font-size:15px}
.rf-foot__k{display:block;font-family:"Oswald",var(--xd-sans);font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:#b8913a;margin-bottom:4px}
.rf-bill__foot p:first-of-type{font-weight:600}
.rf-bill__foot .xv-links,.rf-bill__foot .xv-links *{text-align:left;justify-content:flex-start}
.rf-prize{width:min(480px,calc(100% - 24px));text-align:center;color:#1c1a2e;padding:30px 28px;background:#f6efdf;border:2px solid #b8913a;box-shadow:0 0 0 6px #f6efdf,0 0 0 7px #b8913a,0 28px 50px -30px rgba(0,0,0,.85);--r:-1deg;transform:rotate(-1deg)}
.rf-prize .xv-tag__k{color:#7a1f3d;font-family:"Oswald",var(--xd-sans);letter-spacing:.36em}
.rf-prize .xv-tag__budget{color:#7a1f3d}
.rf-prize .xv-tag__budget span,.rf-prize .xv-tag__weeks span,.rf-prize .xv-tag__p{color:#5a5470}
.rf-ticket{display:flex;max-width:600px;margin:0 auto;filter:drop-shadow(0 28px 34px rgba(0,0,0,.6))}
.rf-ticket__main{flex:1;min-width:0;background:#c8302f;color:#fff4e8;padding:clamp(26px,4cqw,40px);border-radius:14px 0 0 14px;
  -webkit-mask:radial-gradient(circle 12px at 100% 0,transparent 98%,#000) top right/100% 51% no-repeat,radial-gradient(circle 12px at 100% 100%,transparent 98%,#000) bottom right/100% 51% no-repeat;
  mask:radial-gradient(circle 12px at 100% 0,transparent 98%,#000) top right/100% 51% no-repeat,radial-gradient(circle 12px at 100% 100%,transparent 98%,#000) bottom right/100% 51% no-repeat}
.rf-ticket__k{font-family:"Oswald",var(--xd-sans);font-size:13px;letter-spacing:.32em;text-transform:uppercase;color:#ffd27a}
.rf-ticket__k span{color:#fff4e8;opacity:.8}
.rf-ticket .xv-reply__h{margin-top:8px!important;font-family:"Oswald",var(--xd-sans);text-transform:uppercase;letter-spacing:.02em}
.rf-ticket__stub{flex:none;width:clamp(92px,14cqw,130px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:#e8bf5a;color:#5a1020;border-radius:0 14px 14px 0;border-left:3px dashed rgba(90,16,32,.35);
  -webkit-mask:radial-gradient(circle 12px at 0 0,transparent 98%,#000) top left/100% 51% no-repeat,radial-gradient(circle 12px at 0 100%,transparent 98%,#000) bottom left/100% 51% no-repeat;
  mask:radial-gradient(circle 12px at 0 0,transparent 98%,#000) top left/100% 51% no-repeat,radial-gradient(circle 12px at 0 100%,transparent 98%,#000) bottom left/100% 51% no-repeat}
.rf-ticket__stub span{font-family:"Oswald",var(--xd-sans);font-size:12px;letter-spacing:.3em}
.rf-ticket__stub b{font-family:"Oswald",var(--xd-sans);font-size:clamp(24px,3.4cqw,34px);writing-mode:vertical-rl;transform:rotate(180deg);letter-spacing:.08em}
.rf-ticket .xv-line{border-bottom-color:rgba(255,244,232,.7)}
.rf-ticket .xv-line::placeholder{opacity:.72}
.rf-ticket .xv-error{color:#ffe3a3;font-weight:600}
.rf-ticket .xv-dim{color:rgba(255,244,232,.82)}
.rf-prize .xv-tag__wk{color:#7a1f3d}
.rf-ticket .xv-btn{background:#e8bf5a;color:#4a0f1c}
.rf-ticket .xv-count input{accent-color:#e8bf5a}
.xv-raffle{--choice-on:#fff4e8;--choice-on-ink:#c8302f}
@container (max-width:560px){
  .rf-bill__foot{grid-template-columns:1fr}
  .rf-ticket__stub{width:70px}
}
@media (prefers-reduced-motion:reduce){.xd-flake{display:none}.xd-reveal{opacity:1;transform:rotate(var(--r,0deg));transition:none}}
`;
