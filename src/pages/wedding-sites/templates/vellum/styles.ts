// Vellum's stylesheet. The stage is the render's frame (168 x 232 mm, the card 127 x 178 mm in
// its middle); --cw is the card's width on screen and everything on the stage is in % of it.
// .is-closed: tied (the vellum frosts the words); .is-opening: the bow lifts, the band slides off
// both sides, the vellum lifts away; .is-open: the card alone. .vl--motion gates the animation.

const A = "/event-templates/vellum/";

export const VELLUM_CSS = `
.vl{--cw:min(86vw,420px,calc(68svh * .7135));position:relative;min-height:100%;overflow-x:clip;color:var(--vl-ink);font-family:var(--vl-serif);-webkit-font-smoothing:antialiased;
  background-color:var(--vl-bg);background-image:url("${A}linen.webp");background-size:560px 560px;background-blend-mode:hard-light;}
.vl *{box-sizing:border-box;}
.vl p,.vl h1,.vl h2,.vl li{text-wrap:pretty;}
.vl-hint{opacity:.5;font-style:italic;}

/* ---------- the tied invitation ---------- */
/* the card sits at the same height tied and open (centred on the first screen), so nothing jumps when it opens */
.vl-hero{position:relative;display:flex;flex-direction:column;align-items:center;padding:max(3svh,calc((100svh - var(--cw) / .7135) / 2 - 4svh)) 0 4svh;overflow:clip;}
.is-closed .vl-hero,.is-opening .vl-hero{min-height:100svh;}
/* the room's light: brighter top-left (the window), falling off to the bottom-right, as in the renders */
.vl-hero::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 90% at 12% 0%,rgba(255,252,244,.5),transparent 60%),radial-gradient(110% 90% at 100% 100%,rgba(40,30,20,.22),transparent 65%);mix-blend-mode:soft-light;}
.vl-stage{position:relative;flex:none;width:calc(var(--cw) / .75595);aspect-ratio:168/232;margin-block:calc(var(--cw) * -.19);}
.is-closed .vl-stage{cursor:pointer;}
.vl-lit{position:absolute;isolation:isolate;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;pointer-events:none;}
.vl-lit img{position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:hard-light;user-select:none;-webkit-user-drag:none;}
.vl-sh{position:absolute;pointer-events:none;user-select:none;-webkit-user-drag:none;}

/* the words, printed on the card (ink sinks into the cotton: multiply) */
.vl-face{--fit:1;position:absolute;left:12.202%;top:11.638%;width:75.595%;height:76.724%;container-type:size;color:var(--vl-card-ink);text-align:center;mix-blend-mode:multiply;}
.vl-face__block{position:absolute;left:6%;right:6%;display:flex;flex-direction:column;align-items:center;overflow:hidden;}
.vl-face__block--top{top:5.5%;height:57%;justify-content:center;}
.vl-face__block--bottom{top:68.5%;height:26%;justify-content:center;}
.vl-face p,.vl-face h1{margin:0;}
.vl-face__line{font-style:italic;font-weight:500;font-size:calc(5.7cqw * var(--fit));line-height:1.3;}
.vl-face__names{display:flex;flex-direction:column;align-items:center;margin:calc(2.2cqw * var(--fit)) 0 calc(2.4cqw * var(--fit)) !important;font-family:var(--vl-script);font-weight:400;font-size:calc(17cqw * var(--fit));line-height:.98;letter-spacing:.005em;}
.vl-face__names span{display:block;}
.vl-face__amp{font-size:.5em;line-height:1.2;opacity:.8;}
.vl-face__date{margin-top:calc(3.6cqw * var(--fit)) !important;font-size:calc(4.6cqw * var(--fit));letter-spacing:.12em;text-transform:uppercase;font-weight:600;}
.vl-face__venue{font-size:calc(4.6cqw * var(--fit));letter-spacing:.12em;text-transform:uppercase;font-weight:600;}
.vl-face__script{margin-top:calc(1.6cqw * var(--fit)) !important;font-family:var(--vl-script);font-size:calc(9.4cqw * var(--fit));line-height:1.1;}

/* the vellum jacket: frosted over the words, the render's light and lifted corner on top */
.vl-veil{position:absolute;inset:0;pointer-events:none;}
.vl-veil > .vl-sh{opacity:.5;}
.vl-veil__sheet{position:absolute;inset:0;transform-origin:20% 90%;}
.vl-frost{position:absolute;-webkit-backdrop-filter:blur(calc(var(--cw) * .0048)) brightness(1.04);backdrop-filter:blur(calc(var(--cw) * .0048)) brightness(1.04);background:rgba(238,242,246,.34);box-shadow:inset 0 0 0 1px rgba(255,255,255,.6),0 0 0 .6px rgba(50,60,75,.22),1px 1.5px 2px rgba(40,30,20,.12);}
.vl-veil__shade{position:absolute;user-select:none;-webkit-user-drag:none;}
.vl-band,.vl-bow{position:absolute;inset:0;pointer-events:none;}
.vl-bow__hit{position:absolute;left:30%;top:52%;width:40%;height:22%;border:none;background:none;padding:0;cursor:pointer;pointer-events:auto;border-radius:40%;}
.vl-bow__hit:focus-visible{outline:2px solid var(--vl-ink);outline-offset:4px;}
.vl-untie{position:relative;margin-top:2.6svh;min-height:44px;padding:8px 18px;border:none;background:none;font-family:var(--vl-serif);font-style:italic;font-size:clamp(17px,4.4vw,20px);color:var(--vl-ink);cursor:pointer;}
.vl-untie::after{content:"";display:block;width:34px;height:1px;margin:8px auto 0;background:currentColor;opacity:.5;}

/* arriving (published page): the card settles onto the cloth, then the line under it */
.vl--full.vl--motion.is-closed .vl-stage{animation:vl-arrive 1.3s cubic-bezier(.2,.7,.25,1) both;}
.vl--full.vl--motion.is-closed .vl-untie{animation:vl-fade .9s 1.1s ease-out both;}
@keyframes vl-arrive{from{opacity:0;transform:translateY(18px) scale(.985);}to{opacity:1;transform:none;}}
@keyframes vl-fade{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:none;}}

/* untying: the bow lifts off, the band slides away both sides, then the vellum is lifted away */
.vl--motion .vl-bow{transition:transform .75s cubic-bezier(.5,0,.7,.2),opacity .45s .3s ease-in;transform-origin:50% 62%;}
.vl--motion .vl-bow > .vl-sh{transition:transform .6s ease-in,opacity .35s ease-in;}
.vl--motion .vl-band{transition:transform 1s .2s cubic-bezier(.6,0,.3,1),opacity .35s .85s;}
.vl--motion .vl-veil__sheet{transition:transform 1.25s .75s cubic-bezier(.55,.05,.3,1);}
.vl--motion .vl-veil > .vl-sh{transition:opacity .45s .7s,transform .9s .7s ease-in;}
.vl--motion .vl-untie{transition:opacity .3s;}
.is-opening .vl-bow{transform:translateY(-5%) scale(1.14) rotate(-7deg);opacity:0;}
.is-opening .vl-bow > .vl-sh{transform:translate(3%,4%);opacity:0;}
.is-opening .vl-band--l{transform:translateX(-82%);opacity:0;}
.is-opening .vl-band--r{transform:translateX(82%);opacity:0;}
.is-opening .vl-veil__sheet{transform:translate(6%,-118%) rotate(5deg);}
.is-opening .vl-veil > .vl-sh{opacity:0;transform:translate(2%,2%);}
.is-opening .vl-untie{opacity:0;}

/* under the card: the way there, the countdown, the reply */
.vl-under{position:relative;display:flex;flex-direction:column;align-items:center;gap:16px;margin-top:3svh;padding:0 16px;text-align:center;}
.vl--motion.is-open .vl-under{animation:vl-fade .8s ease-out both;}
.vl-count{display:flex;align-items:flex-start;justify-content:center;gap:10px;}
.vl-count__cell{display:flex;flex-direction:column;align-items:center;min-width:46px;}
.vl-count__n{font-size:30px;line-height:1;font-weight:500;font-variant-numeric:lining-nums tabular-nums;}
.vl-count__l{margin-top:6px;font-size:10.5px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;opacity:.85;}
.vl-count__sep{font-size:24px;line-height:1.1;opacity:.4;}
.vl-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 28px;border:1px solid var(--vl-ink);background:var(--vl-ink);color:var(--vl-bg);font-family:var(--vl-serif);font-size:14px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;text-decoration:none;cursor:pointer;}
.vl-insert .vl-btn{border-color:var(--vl-card-ink);background:var(--vl-card-ink);color:var(--vl-paper);}
.vl-btn--line,.vl-insert .vl-btn--line{background:transparent;color:inherit;}
.vl-btn--wide{width:100%;margin-top:6px;}
.vl-btn:disabled{opacity:.55;cursor:default;}

/* ---------- down the tablecloth ---------- */
.vl-after{position:relative;display:flex;flex-direction:column;align-items:center;gap:clamp(30px,6vw,44px);padding:clamp(28px,6vw,48px) 16px 56px;}
.vl--motion.is-open.vl--full .vl-after{animation:vl-fade .9s .15s ease-out both;}
.vl-print{margin:0;width:min(80%,400px);padding:3.6% 3.6% 3.6%;background:#fbfaf6;rotate:-1deg;box-shadow:0 1px 1.5px rgba(40,30,20,.2),4px 12px 18px rgba(40,30,20,.16);}
/* the photos: an album laid on the cloth. Upright photos as equal 4:5 prints in even pairs, wide
   ones full width at 3:2; every print the same white border with a strip under the photo for a
   handwritten note; even gaps, no overlaps, only a whisper of tilt */
.vl-photos{width:min(100%,560px);text-align:center;}
.vl-photos > .vl-title{color:var(--vl-ink);}
.vl-pile{display:flex;flex-direction:column;gap:clamp(18px,5vw,28px);padding-top:4px;}
.vl-pile__row{display:flex;justify-content:center;align-items:flex-start;gap:6%;}
.vl-pile__print{container-type:inline-size;flex:none;width:47%;margin:0;padding:var(--pb) var(--pb) 0;background:#fbfaf6;rotate:var(--tilt,0deg);box-shadow:0 1px 1.5px rgba(40,30,20,.2),2px 8px 14px rgba(40,30,20,.14);}
.vl-pile__print.is-wide{width:100%;padding:var(--pbw) var(--pbw) 0;}
.vl-pile__photo{position:relative;aspect-ratio:4 / 5;overflow:hidden;background:color-mix(in srgb,var(--vl-bg) 60%,#fff);}
.vl-pile__print.is-wide .vl-pile__photo{aspect-ratio:3 / 2;}
.vl-pile__photo.photo-slot--empty{display:flex;align-items:center;justify-content:center;color:var(--vl-ink);font-size:13px;}
.vl .photo-slot--empty .photo-slot__label{display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 10px;text-align:center;line-height:1.3;}
/* the strip under the photo, for a note: as tall as the bottom border (no note: just the border);
   in a row where any print has a note, every print gets the strip, so the pair lines up */
.vl-pile__cap{display:none;align-items:center;justify-content:center;height:13cqw;padding:0 4%;font-family:var(--vl-script);font-size:10cqw;line-height:1;color:var(--vl-ink);white-space:nowrap;overflow:hidden;}
.vl-pile__row.has-note .vl-pile__cap{display:flex;}
.vl-pile__row:not(.has-note) .vl-pile__print{padding-bottom:var(--pb);}
.vl-pile__row:not(.has-note) .vl-pile__print.is-wide{padding-bottom:var(--pbw);}
.vl-pile__print.is-wide .vl-pile__cap{height:7cqw;font-size:5.2cqw;}
/* the three borders */
.vl--border-thin{--pb:2.6%;--pbw:1.6%;}
.vl--border-classic{--pb:5.5%;--pbw:3.2%;}
.vl--border-classic .vl-pile__cap{display:flex;height:19cqw;font-size:11cqw;}
.vl--border-classic .vl-pile__print.is-wide .vl-pile__cap{height:9.5cqw;font-size:5.4cqw;}
.vl--border-classic .vl-pile__row .vl-pile__print{padding-bottom:0;}
.vl--border-none{--pb:0%;--pbw:0%;}
.vl--border-none .vl-pile__print{background:none;box-shadow:none;}
.vl--border-none .vl-pile__photo{box-shadow:0 1px 1.5px rgba(40,30,20,.22),2px 8px 14px rgba(40,30,20,.16);}
.vl--border-none .vl-pile__cap{height:auto;padding:10px 4% 0;}
.vl--border-none .vl-print{padding:0;background:none;box-shadow:none;}
.vl--border-none .vl-print__photo{box-shadow:0 1px 1.5px rgba(40,30,20,.22),3px 10px 16px rgba(40,30,20,.16);}
.vl--border-thin .vl-print{padding:2%;}
.vl-insert{position:relative;width:min(100%,520px);transform:rotate(var(--tilt,0deg));filter:drop-shadow(0 1px 1px rgba(40,30,20,.2)) drop-shadow(3px 10px 12px rgba(40,30,20,.14));}
.vl-insert__paper{container-type:inline-size;padding:clamp(36px,9cqw,52px) clamp(22px,7cqw,44px) clamp(32px,8cqw,46px);background:url("${A}paper.webp") 0 0/256px 256px,var(--vl-paper);background-blend-mode:hard-light,normal;color:var(--vl-card-ink);text-align:center;}
.vl-title{margin:0;font-family:var(--vl-script);font-weight:400;font-size:clamp(40px,12cqw,58px);line-height:1.05;}
.vl-rule{display:block;width:108px;height:10px;margin:10px auto 20px;opacity:.75;}
.vl-text{margin:0 auto 12px;max-width:32em;font-size:clamp(17px,4.6cqw,19px);line-height:1.55;}
.vl-text--soft{opacity:.75;font-style:italic;}
.vl-item{margin:0 0 20px;}
.vl-item:last-child{margin-bottom:0;}
.vl-item__title{margin:0 0 4px;font-size:13px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;}
.vl-item__title a{color:inherit;text-underline-offset:3px;}
.vl-day{list-style:none;margin:0;padding:0;}
.vl-day li{display:flex;flex-direction:column;align-items:center;padding:12px 0;}
.vl-day li + li{border-top:1px solid color-mix(in srgb,var(--vl-card-ink) 14%,transparent);}
.vl-day__time{font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;opacity:.75;}
.vl-day__what{margin-top:3px;font-size:clamp(19px,5cqw,22px);}
.vl-day__what em{display:block;font-size:.8em;opacity:.75;}
.vl-swatches{display:flex;justify-content:center;gap:10px;margin-top:6px;}
.vl-swatches span{width:30px;height:30px;border-radius:50%;box-shadow:0 0 0 3px rgba(255,255,255,.85),0 1px 3px 2px rgba(40,30,20,.18);}
.vl-links{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:6px 0 10px;}
.vl-closing{margin:8px 0 0;font-family:var(--vl-script);font-size:clamp(34px,9vw,46px);text-align:center;}
.vl-credit{margin:0;font-size:12px;opacity:.7;text-align:center;}

/* the reply card */
.vl-form{display:flex;flex-direction:column;gap:20px;margin-top:6px;text-align:left;}
.vl-form label{display:block;margin-bottom:4px;font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;opacity:.8;}
.vl-field{width:100%;padding:8px 2px;border:none;border-bottom:1px solid color-mix(in srgb,var(--vl-card-ink) 38%,transparent);border-radius:0;background:transparent;font-family:var(--vl-serif);font-size:19px;color:var(--vl-card-ink);}
.vl-field:focus{outline:none;border-bottom-color:var(--vl-card-ink);}
.vl-field::placeholder{color:color-mix(in srgb,var(--vl-card-ink) 45%,transparent);font-style:italic;}
textarea.vl-field{resize:vertical;}
.vl-choice{display:flex;flex-direction:column;gap:6px;}
.vl-choice__opt{display:flex;align-items:center;gap:12px;min-height:48px;padding:4px 0;border:none;background:none;font-family:var(--vl-script);font-size:clamp(26px,7.4cqw,32px);color:var(--vl-card-ink);cursor:pointer;text-align:left;}
.vl-tick{flex:none;width:20px;height:20px;border:1px solid var(--vl-card-ink);border-radius:50%;position:relative;}
.vl-choice__opt.is-picked .vl-tick::after{content:"";position:absolute;inset:4px;border-radius:50%;background:var(--vl-card-ink);}
.vl-count2{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;}
.vl-count2__n{width:44px;height:44px;border:1px solid color-mix(in srgb,var(--vl-card-ink) 40%,transparent);border-radius:50%;background:transparent;font-family:var(--vl-serif);font-size:18px;color:var(--vl-card-ink);cursor:pointer;}
.vl-count2__n.is-picked{background:var(--vl-card-ink);border-color:var(--vl-card-ink);color:var(--vl-paper);}
.vl-error{margin:0;font-size:15px;color:#9a2b2b;}
.vl-done{display:flex;flex-direction:column;align-items:center;}

/* the gallery card: the tied invitation, sized to the card */
.vl--gallery{--cw:430px;}
.vl--gallery .vl-hero{min-height:825px;padding-top:110px;}

@media (prefers-reduced-motion:reduce){.vl *{animation:none !important;transition:none !important;}}
`;
