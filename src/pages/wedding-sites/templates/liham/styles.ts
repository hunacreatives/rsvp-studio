// Liham's stylesheet. Everything on the desk is placed in millimetres: --k is px per mm (the
// letter, 170 mm wide, is --pw on screen). The stage is the letter's first page, in the page flow;
// the envelope, the seal and the page are placed from its centre (x right, y up, as in Blender).
//  .is-closed: the sealed envelope in the middle of the first screen.
//  .is-opening: the seal pops off onto the desk, the flap folds back over its hinge, the folded
//   letter slides out of the pocket, the envelope is set aside and the letter unfolds (~3.5 s).
//  .is-open: the first page, the envelope at its top left, the seal on the desk; the rest below.
// .lh--motion gates the animation.

const A = "/event-templates/liham/";

export const LIHAM_CSS = `
.lh{--pw:min(88vw,500px);--k:calc(var(--pw) / 170);position:relative;min-height:100%;overflow-x:clip;color:var(--lh-ink);font-family:var(--lh-serif);-webkit-font-smoothing:antialiased;
  background:url("${A}desk.webp") 0 0/calc(900 * var(--k)) calc(900 * var(--k)) repeat,#c9ab8c;}
.lh *{box-sizing:border-box;}
.lh p,.lh h1,.lh h2,.lh li{text-wrap:pretty;}
.lh-hint{opacity:.5;font-style:italic;}

/* ---------- the desk, the envelope, the seal, the first page ---------- */
.lh-hero{position:relative;display:flex;flex-direction:column;align-items:center;padding:max(calc(50svh - 118 * var(--k)),calc(40 * var(--k))) 0 4svh;overflow:clip;}
.is-closed .lh-hero,.is-opening .lh-hero{min-height:100svh;}
/* the window light: brighter top-left, falling off to the bottom-right, as in the renders */
.lh-hero::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:30;background:radial-gradient(120% 90% at 10% 0%,rgba(255,250,240,.35),transparent 60%),radial-gradient(110% 90% at 100% 100%,rgba(40,25,10,.16),transparent 65%);mix-blend-mode:soft-light;}
.lh-stage{position:relative;flex:none;width:var(--pw);height:calc(236 * var(--k));
  --ex:0;--ey:0;--er:1.5deg;--sx:.39;--sy:-15;--sr:1.5deg;--py:59;--pr:1.5deg;}
.is-open .lh-stage,.is-opening .lh-stage{--ex:-96;--ey:150;--er:-10deg;--sx:60;--sy:144;--sr:-24deg;--py:0;--pr:1deg;}
.is-closed .lh-stage{cursor:pointer;}

/* a group's frame, placed by its origin: (--ox, --oy) mm from the stage centre, turned --or */
.lh-frame{position:absolute;width:calc(var(--fw) * var(--k));height:calc(var(--fh) * var(--k));
  left:calc(50% + (var(--fcx) - var(--fw) / 2) * var(--k));top:calc(50% - (var(--fcy) + var(--fh) / 2) * var(--k));
  transform-origin:calc((var(--fw) / 2 - var(--fcx)) * var(--k)) calc((var(--fh) / 2 + var(--fcy)) * var(--k));
  transform:translate(calc(var(--ox,0) * var(--k)),calc(var(--oy,0) * var(--k) * -1)) rotate(var(--or,0deg));pointer-events:none;}
.lh-piece{position:absolute;}
.lh-piece__fill{position:absolute;inset:0;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;}
/* the letter's stock: the grey fibre tile, hard-light over the paper colour (inside one background,
   so it holds up in the 3D fold); --k-sized so page 1 and the later pages share one grain */
.lh-piece--paper .lh-piece__fill,.lh-back,.lh-sheet{background-image:url("${A}paper.webp");background-size:calc(450 * var(--k)) calc(450 * var(--k));background-blend-mode:hard-light;}
.lh-piece img,.lh-sh{position:absolute;user-select:none;-webkit-user-drag:none;pointer-events:none;}
.lh-piece img{inset:0;width:100%;height:100%;}

/* the envelope: every layer is its own frame (the letter goes between them), all moving together */
.lh-env{--ox:var(--ex);--oy:var(--ey);--or:var(--er);}
.lh-env--sh{z-index:1;} .lh-env--opensh{z-index:2;} .lh-env--open{z-index:3;} .lh-env--front{z-index:4;}
.lh-env--flaps{z-index:6;} .lh-env--top{z-index:7;}
/* the names on the back of the envelope, 42 mm under its middle (the frame's top is 165 mm above it) */
.lh-env__names{position:absolute;left:0;right:0;top:calc((165 + 42) * var(--k));transform:translateY(-50%);margin:0;text-align:center;white-space:nowrap;font-family:var(--lh-script);font-size:calc(9.5 * var(--k));line-height:1;color:var(--lh-page-ink);opacity:.9;}
/* the flap turns over its hinge, the envelope's top edge (98.5 mm down the frame) */
.lh-flap{position:absolute;inset:0;transform-origin:50% calc(98.5 * var(--k));}
.lh-flap--top{transform:perspective(calc(700 * var(--k))) rotateX(0deg);}
.lh-flap--open{transform:perspective(calc(700 * var(--k))) rotateX(-90deg);}
.lh-env--opensh{opacity:0;}
.is-open .lh-flap--top,.is-opening .lh-flap--top{transform:perspective(calc(700 * var(--k))) rotateX(90deg);visibility:hidden;}
.is-open .lh-flap--open,.is-opening .lh-flap--open{transform:perspective(calc(700 * var(--k))) rotateX(0deg);}
.is-open .lh-env--opensh,.is-opening .lh-env--opensh{opacity:1;}
.is-open .lh-env--top .lh-sh,.is-opening .lh-env--top .lh-sh{opacity:0;}

/* the wax seal and its shadow (the shadow doesn't turn: the light stays where it is) */
.lh-seal,.lh-sealsh{--ox:var(--sx);--oy:var(--sy);z-index:12;}
.lh-seal{--or:var(--sr);}
.lh-sealsh{z-index:11;}
.lh-mono{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);margin:0;white-space:nowrap;font-family:var(--lh-serif);font-style:italic;font-weight:500;font-size:calc(10.5 * var(--k));line-height:1;letter-spacing:-.02em;
  color:var(--lh-wax);text-shadow:calc(var(--k) * -.12) calc(var(--k) * -.12) 0 rgba(0,0,0,.5),calc(var(--k) * .1) calc(var(--k) * .12) 0 rgba(255,215,205,.3);pointer-events:auto;}
.lh-mono__amp{font-size:.7em;}
.lh-seal__hit{position:absolute;left:14%;top:14%;width:72%;height:72%;border:none;border-radius:50%;background:none;padding:0;cursor:pointer;pointer-events:auto;}
.lh-seal__hit:focus-visible{outline:2px solid var(--lh-ink);outline-offset:4px;}

/* the first page: two halves on a fold. Folded (in the envelope), the top half lies over the
   bottom half, showing its back; open, it turns up over the fold. */
.lh-page{position:absolute;inset:0;z-index:5;transform:translate(0,calc(var(--py) * var(--k) * -1)) rotate(var(--pr));perspective:calc(900 * var(--k));}
.is-open .lh-page{z-index:10;}
.lh-page > .lh-frame{--ox:0;--oy:0;opacity:0;}
.is-open .lh-page > .lh-frame{opacity:1;}
.lh-half{position:absolute;left:0;width:100%;height:50%;}
.lh-half--top{top:0;transform-origin:50% 100%;transform-style:preserve-3d;transform:rotateX(-180deg);}
.is-open .lh-half--top{transform:rotateX(0deg);}
.lh-half--bottom{top:50%;overflow:hidden;}
.lh-face,.lh-back{position:absolute;inset:0;-webkit-backface-visibility:hidden;backface-visibility:hidden;}
.lh-face{overflow:hidden;}
.lh-back{transform:rotateX(180deg);background-color:var(--lh-paper);box-shadow:inset 0 0 0 .5px rgba(60,40,20,.12);}
.lh-half .lh-frame{--ox:0;--oy:0;left:calc(-13 * var(--k));top:calc(-13 * var(--k));transform:none;}
.lh-half--bottom .lh-frame{top:calc(-131 * var(--k));}
.lh-face .lh-frame{top:calc(-13 * var(--k));}

/* the words, printed on the page (each half is its own box; --fit shrinks them to fit) */
.lh-words{--fit:1;position:absolute;inset:0;}
.lh-block{position:absolute;left:9%;right:9%;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;container-type:size;color:var(--lh-page-ink);text-align:center;}
.lh-block--top{top:16%;bottom:6%;}
.lh-block--bottom{top:8%;bottom:14%;}
.lh-block p,.lh-block h1{margin:0;}
.lh-kicker{font-size:calc(3.4cqw * var(--fit) * 1.35);letter-spacing:.24em;text-transform:uppercase;font-weight:500;}
.lh-names{display:flex;flex-direction:column;align-items:center;margin:calc(5cqh * var(--fit)) 0 0 !important;font-family:var(--lh-script);font-weight:400;font-size:calc(21cqw * var(--fit));line-height:1;}
.lh-names span{display:block;}
.lh-names__and{font-family:var(--lh-serif);font-style:italic;font-size:.34em;line-height:1.5;}
.lh-invite{font-style:italic;font-size:calc(4.3cqw * var(--fit) * 1.3);line-height:1.45;}
.lh-date{margin-top:calc(6cqh * var(--fit)) !important;font-size:calc(3.5cqw * var(--fit) * 1.3);letter-spacing:.2em;text-transform:uppercase;line-height:1.6;font-weight:500;}
.lh-time{display:block;margin-top:.25em;font-style:italic;text-transform:none;letter-spacing:.01em;font-size:1.22em;font-weight:400;}
.lh-venue{margin-top:calc(6cqh * var(--fit)) !important;font-size:calc(4.6cqw * var(--fit) * 1.3);line-height:1.3;}
.lh-town{font-size:calc(2.9cqw * var(--fit) * 1.3);letter-spacing:.24em;text-transform:uppercase;font-weight:500;margin-top:.3em !important;}
.lh-reception{margin-top:calc(4cqh * var(--fit)) !important;font-family:var(--lh-script);font-size:calc(7cqw * var(--fit));line-height:1.1;}

/* just under the sealed envelope (its bottom edge is 51.5 mm above the stage's) */
.lh-open{position:relative;z-index:20;margin-top:calc(-38 * var(--k));min-height:44px;padding:8px 18px;border:none;background:none;font-family:var(--lh-serif);font-size:13px;font-weight:600;letter-spacing:.26em;text-transform:uppercase;color:var(--lh-desk-ink);cursor:pointer;}
.lh-open::after{content:"";display:block;width:34px;height:1px;margin:8px auto 0;background:currentColor;opacity:.5;}

/* arriving (published page): the envelope settles onto the desk, then the line under it */
.lh--full.lh--motion.is-closed .lh-stage{animation:lh-arrive 1.2s cubic-bezier(.2,.7,.25,1) both;}
.lh--full.lh--motion.is-closed .lh-open{animation:lh-fade .9s 1s ease-out both;}
@keyframes lh-arrive{from{opacity:0;transform:translateY(16px) scale(.99);}to{opacity:1;transform:none;}}
@keyframes lh-fade{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:none;}}

/* opening, step by step */
.lh--motion.is-opening .lh-seal{animation:lh-seal 1s cubic-bezier(.45,0,.25,1) both;}
.lh--motion.is-opening .lh-sealsh{animation:lh-sealsh 1s cubic-bezier(.45,0,.25,1) both;}
@keyframes lh-seal{
  0%{transform:translate(calc(.39 * var(--k)),calc(15 * var(--k))) rotate(1.5deg);}
  22%{transform:translate(calc(.39 * var(--k)),calc(13 * var(--k))) rotate(-4deg) scale(1.12);}
  100%{transform:translate(calc(var(--sx) * var(--k)),calc(var(--sy) * var(--k) * -1)) rotate(var(--sr));}}
@keyframes lh-sealsh{
  0%{transform:translate(calc(.39 * var(--k)),calc(15 * var(--k)));opacity:1;}
  22%{transform:translate(calc(2.4 * var(--k)),calc(17 * var(--k))) scale(1.1);opacity:.55;}
  100%{transform:translate(calc(var(--sx) * var(--k)),calc(var(--sy) * var(--k) * -1));opacity:1;}}
.lh--motion .lh-flap--top{transition:transform .4s .25s cubic-bezier(.5,0,.9,.6),visibility 0s .65s;}
.lh--motion .lh-flap--open{transition:transform .45s .65s cubic-bezier(.1,.4,.4,1);}
.lh--motion .lh-env--top .lh-sh{transition:opacity .25s .25s;}
.lh--motion .lh-env--opensh{transition:opacity .3s .9s;}
.lh--motion .lh-open{transition:opacity .3s;}
.is-opening .lh-open{opacity:0;pointer-events:none;}
/* the letter slides out of the pocket (under the back flaps), then comes over everything */
.lh--motion.is-opening .lh-page{animation:lh-letter 2.65s both;}
@keyframes lh-letter{
  0%,40%{transform:translate(0,calc(-59 * var(--k))) rotate(1.5deg);z-index:5;animation-timing-function:cubic-bezier(.4,0,.3,1);}
  65%{transform:translate(0,calc(-190 * var(--k))) rotate(1.5deg);z-index:5;animation-timing-function:cubic-bezier(.45,0,.25,1);}
  65.1%{z-index:10;}
  100%{transform:translate(0,0) rotate(1deg);z-index:10;}}
/* the envelope is set aside as the letter comes down */
.lh--motion.is-opening .lh-env{animation:lh-aside .95s 1.72s cubic-bezier(.45,0,.25,1) both;}
@keyframes lh-aside{
  from{transform:translate(0,0) rotate(1.5deg);}
  to{transform:translate(calc(var(--ex) * var(--k)),calc(var(--ey) * var(--k) * -1)) rotate(var(--er));}}
/* and unfolds */
.lh--motion.is-opening .lh-half--top{animation:lh-unfold .75s 2.7s cubic-bezier(.35,0,.25,1) both;}
@keyframes lh-unfold{from{transform:rotateX(-180deg);}to{transform:rotateX(0deg);}}
.lh--motion.is-opening .lh-half--bottom{box-shadow:1px 2px 3px rgba(40,25,10,.18),3px 8px 14px rgba(40,25,10,.12);}

/* under the first page: the way there, the countdown, the reply */
.lh-under{position:relative;z-index:20;display:flex;flex-direction:column;align-items:center;gap:16px;margin-top:calc(14 * var(--k));padding:0 16px;text-align:center;color:var(--lh-desk-ink);}
.lh--motion.is-open .lh-under{animation:lh-fade .8s ease-out both;}
.lh-count{display:flex;align-items:flex-start;justify-content:center;gap:10px;}
.lh-count__cell{display:flex;flex-direction:column;align-items:center;min-width:46px;}
.lh-count__n{font-size:30px;line-height:1;font-weight:500;font-variant-numeric:lining-nums tabular-nums;}
.lh-count__l{margin-top:6px;font-size:10.5px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;opacity:.85;}
.lh-count__sep{font-size:24px;line-height:1.1;opacity:.4;}
.lh-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 28px;border:1px solid var(--lh-page-ink);background:var(--lh-page-ink);color:var(--lh-paper);font-family:var(--lh-serif);font-size:14px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;text-decoration:none;cursor:pointer;}
.lh-under .lh-btn{border-color:var(--lh-desk-ink);background:var(--lh-desk-ink);color:#fbf6ec;}
.lh-btn--line{background:transparent;color:inherit;}
.lh-btn--wide{width:100%;margin-top:6px;}
.lh-btn:disabled{opacity:.55;cursor:default;}

/* ---------- the rest of the letter, page by page down the desk ---------- */
.lh-after{position:relative;display:flex;flex-direction:column;align-items:center;gap:clamp(30px,6vw,44px);padding:clamp(28px,6vw,48px) 16px 56px;}
.lh--motion.is-open.lh--full .lh-after{animation:lh-fade .9s .15s ease-out both;}
.lh-sheet{position:relative;container-type:inline-size;width:var(--pw);max-width:100%;padding:clamp(40px,11cqw,60px) clamp(24px,9cqw,52px) clamp(30px,8cqw,44px);rotate:var(--tilt,0deg);
  background-color:var(--lh-paper);color:var(--lh-page-ink);text-align:center;
  box-shadow:0 .5px 1px rgba(40,25,10,.22),2px 5px 8px rgba(40,25,10,.12),6px 16px 26px rgba(40,25,10,.1);}
.lh-sheet__n{margin:clamp(22px,6cqw,30px) 0 0;font-size:12px;letter-spacing:.2em;opacity:.55;}
.lh-title{margin:0;font-family:var(--lh-script);font-weight:400;font-size:clamp(40px,12cqw,56px);line-height:1.1;}
.lh-rule{display:block;width:44px;height:1px;margin:14px auto 22px;background:currentColor;opacity:.4;}
.lh-text{margin:0 auto 12px;max-width:32em;font-size:clamp(17px,4.6cqw,19px);line-height:1.55;}
.lh-text--soft{opacity:.75;font-style:italic;}
.lh-item{margin:0 0 20px;}
.lh-item:last-child{margin-bottom:0;}
.lh-item__title{margin:0 0 4px;font-size:13px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;}
.lh-item__title a{color:inherit;text-underline-offset:3px;}
.lh-day{list-style:none;margin:0;padding:0;}
.lh-day li{display:flex;flex-direction:column;align-items:center;padding:12px 0;}
.lh-day li + li{border-top:1px solid color-mix(in srgb,var(--lh-page-ink) 14%,transparent);}
.lh-day__time{font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;opacity:.75;}
.lh-day__what{margin-top:3px;font-size:clamp(19px,5cqw,22px);}
.lh-day__what em{display:block;font-size:.8em;opacity:.75;}
.lh-swatches{display:flex;justify-content:center;gap:10px;margin-top:6px;}
.lh-swatches span{width:30px;height:30px;border-radius:50%;box-shadow:0 0 0 3px rgba(255,255,255,.85),0 1px 3px 2px rgba(40,25,10,.18);}
.lh-links{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:6px 0 10px;}
.lh-closing{margin:8px 0 0;font-family:var(--lh-script);font-size:clamp(34px,9vw,46px);text-align:center;color:var(--lh-desk-ink);}
.lh-credit{margin:0;font-size:12px;opacity:.75;text-align:center;color:var(--lh-desk-ink);}

/* the photos: prints on the desk, upright ones in pairs, wide ones on their own */
.lh-photos{width:min(100%,560px);text-align:center;color:var(--lh-desk-ink);}
.lh-pile{display:flex;flex-direction:column;gap:clamp(18px,5vw,28px);padding-top:4px;}
.lh-pile__row{display:flex;justify-content:center;align-items:flex-start;gap:6%;}
.lh-pile__print{container-type:inline-size;flex:none;width:47%;margin:0;padding:var(--pb) var(--pb) 0;background:#fbfaf6;rotate:var(--tilt,0deg);box-shadow:0 1px 1.5px rgba(40,25,10,.22),2px 8px 14px rgba(40,25,10,.16);}
.lh-pile__print.is-wide{width:100%;padding:var(--pbw) var(--pbw) 0;}
.lh-pile__photo{position:relative;aspect-ratio:4 / 5;overflow:hidden;background:color-mix(in srgb,var(--lh-paper) 60%,#fff);}
.lh-pile__print.is-wide .lh-pile__photo{aspect-ratio:3 / 2;}
.lh-pile__photo.photo-slot--empty{display:flex;align-items:center;justify-content:center;color:var(--lh-page-ink);font-size:13px;}
.lh .photo-slot--empty .photo-slot__label{display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 10px;text-align:center;line-height:1.3;}
.lh-pile__cap{display:none;align-items:center;justify-content:center;height:13cqw;padding:0 4%;font-family:var(--lh-script);font-size:10cqw;line-height:1;color:var(--lh-page-ink);white-space:nowrap;overflow:hidden;}
.lh-pile__row.has-note .lh-pile__cap{display:flex;}
.lh-pile__row:not(.has-note) .lh-pile__print{padding-bottom:var(--pb);}
.lh-pile__row:not(.has-note) .lh-pile__print.is-wide{padding-bottom:var(--pbw);}
.lh-pile__print.is-wide .lh-pile__cap{height:7cqw;font-size:5.2cqw;}
.lh--border-thin{--pb:2.6%;--pbw:1.6%;}
.lh--border-classic{--pb:5.5%;--pbw:3.2%;}
.lh--border-classic .lh-pile__cap{display:flex;height:19cqw;font-size:11cqw;}
.lh--border-classic .lh-pile__print.is-wide .lh-pile__cap{height:9.5cqw;font-size:5.4cqw;}
.lh--border-classic .lh-pile__row .lh-pile__print{padding-bottom:0;}
.lh--border-none{--pb:0%;--pbw:0%;}
.lh--border-none .lh-pile__print{background:none;box-shadow:none;}
.lh--border-none .lh-pile__photo{box-shadow:0 1px 1.5px rgba(40,25,10,.22),2px 8px 14px rgba(40,25,10,.16);}
.lh--border-none .lh-pile__cap{height:auto;padding:10px 4% 0;}

/* the reply card: a smaller card of the same stock */
.lh-reply{width:min(var(--pw),430px);}
.lh-form{display:flex;flex-direction:column;gap:20px;margin-top:6px;text-align:left;}
.lh-form label{display:block;margin-bottom:4px;font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;opacity:.8;}
.lh-field{width:100%;padding:8px 2px;border:none;border-bottom:1px solid color-mix(in srgb,var(--lh-page-ink) 38%,transparent);border-radius:0;background:transparent;font-family:var(--lh-serif);font-size:19px;color:var(--lh-page-ink);}
.lh-field:focus{outline:none;border-bottom-color:var(--lh-page-ink);}
.lh-field::placeholder{color:color-mix(in srgb,var(--lh-page-ink) 45%,transparent);font-style:italic;}
textarea.lh-field{resize:vertical;}
.lh-choice{display:flex;flex-direction:column;gap:6px;}
.lh-choice__opt{display:flex;align-items:center;gap:12px;min-height:48px;padding:4px 0;border:none;background:none;font-family:var(--lh-script);font-size:clamp(26px,7.4cqw,32px);color:var(--lh-page-ink);cursor:pointer;text-align:left;}
.lh-tick{flex:none;width:20px;height:20px;border:1px solid var(--lh-page-ink);border-radius:50%;position:relative;}
.lh-choice__opt.is-picked .lh-tick::after{content:"";position:absolute;inset:4px;border-radius:50%;background:var(--lh-page-ink);}
.lh-count2{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;}
.lh-count2__n{width:44px;height:44px;border:1px solid color-mix(in srgb,var(--lh-page-ink) 40%,transparent);border-radius:50%;background:transparent;font-family:var(--lh-serif);font-size:18px;color:var(--lh-page-ink);cursor:pointer;}
.lh-count2__n.is-picked{background:var(--lh-page-ink);border-color:var(--lh-page-ink);color:var(--lh-paper);}
.lh-error{margin:0;font-size:15px;color:#9a2b2b;}
.lh-done{display:flex;flex-direction:column;align-items:center;}

/* the gallery card: the sealed envelope */
.lh--gallery{--pw:400px;}
.lh--gallery .lh-hero{min-height:825px;padding-top:calc(412px - 118 * var(--k));}

@media (prefers-reduced-motion:reduce){.lh *{animation:none !important;transition:none !important;}}
`;
