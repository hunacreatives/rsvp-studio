// Castle's stylesheet. Mobile first: one column like a printed card, the first page fitted to
// the phone's screen; from 900px the first page sets her photo and her words side by side.
// Motion: the envelope and the first page's entrance live under .cs-boot (the published page
// and design preview with motion on); twinkles and butterflies under .cs-motion. The builder,
// the gallery card and reduced motion get neither: everything rests in place.

const tile = (w: number, h: number, body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`)}`;

/** A light paper tooth, multiplied over every colour of the page. */
const GRAIN = tile(
  240,
  240,
  '<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="12" stitchTiles="stitch"/><feDiffuseLighting lighting-color="#fff" surfaceScale="1.1"><feDistantLight azimuth="225" elevation="62"/></feDiffuseLighting><feComponentTransfer><feFuncR type="linear" slope=".16" intercept=".86"/><feFuncG type="linear" slope=".16" intercept=".86"/><feFuncB type="linear" slope=".16" intercept=".86"/></feComponentTransfer></filter><rect width="100%" height="100%" filter="url(#g)"/>',
);

export const CASTLE_CSS = `
.cs-root{
  --cs-ivory:#fcf8f3;--cs-paper:#fffdf9;--cs-pink:#f8d7dd;--cs-pink-lt:#fcebee;--cs-pink-dp:#eeb9c4;
  --cs-rose:#c47a88;--cs-rose-dp:#a85f6e;--cs-champagne:#eadcc6;--cs-gold:#a8865a;--cs-gold-lt:#cdb48a;
  --cs-script:"Pinyon Script","Snell Roundhand",cursive;
  --cs-text:color-mix(in srgb,var(--cs-ink) 88%,var(--cs-rose-dp));
  --cs-soft:color-mix(in srgb,var(--cs-ink) 62%,var(--cs-ivory));
  --cs-edge:46px;
  position:relative;overflow-x:clip;background:var(--cs-ivory);color:var(--cs-text);
  font-family:var(--cs-body);font-weight:300;font-size:16px;line-height:1.6;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;
}
.cs-root *,.cs-root *::before,.cs-root *::after{box-sizing:border-box;}
.cs-root::after{content:"";position:absolute;inset:0;background:url("${GRAIN}");mix-blend-mode:multiply;opacity:.55;pointer-events:none;z-index:40;}
.cs-root svg{overflow:visible;}

/* ---------- type */
.cs-kicker{margin:0;font:500 11px/1.5 var(--cs-body);letter-spacing:.34em;text-transform:uppercase;color:var(--cs-gold);padding-left:.34em;}
.cs-kicker--soft{color:var(--cs-soft);letter-spacing:.28em;padding-left:.28em;}
.cs-h2{margin:.28em 0 0;font-family:var(--cs-display);font-weight:500;font-size:clamp(34px,8.4vw,52px);line-height:1.05;letter-spacing:.005em;color:var(--cs-ink);text-wrap:balance;}
.cs-h2--small{font-size:clamp(27px,6.4vw,36px);}
.cs-p{margin:0;font:300 15.5px/1.75 var(--cs-body);color:var(--cs-text);white-space:pre-line;}
.cs-p--lead{font-family:var(--cs-display);font-style:italic;font-weight:500;font-size:clamp(19px,4.6vw,22px);line-height:1.55;max-width:34ch;margin:0 auto;}
.cs-small{margin:10px 0 0;font:400 12.5px/1.6 var(--cs-body);color:var(--cs-soft);}
.cs-sign{margin:14px 0 0;font-family:var(--cs-script);font-size:clamp(28px,7vw,36px);line-height:1.2;color:var(--cs-rose-dp);}
.cs-rule{display:flex;align-items:center;justify-content:center;gap:12px;width:min(250px,70%);margin:16px auto 0;}
.cs-rule i{flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--cs-gold-lt));}
.cs-rule i:last-child{background:linear-gradient(270deg,transparent,var(--cs-gold-lt));}
.cs-rule .cs-crown{width:30px;height:auto;flex:none;}
.cs-crown{display:block;}

/* ---------- buttons */
.cs-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 30px;border-radius:999px;border:1px solid var(--cs-rose);
  background:var(--cs-rose);color:#fff;font:500 11.5px/1 var(--cs-body);letter-spacing:.24em;text-transform:uppercase;text-decoration:none;cursor:pointer;
  box-shadow:0 10px 24px -14px rgba(168,95,110,.7);transition:background .25s,border-color .25s,color .25s,transform .25s;-webkit-tap-highlight-color:transparent;}
.cs-btn:hover{background:var(--cs-rose-dp);border-color:var(--cs-rose-dp);}
.cs-btn:focus-visible,.cs-choice:focus-visible,.cs-n:focus-visible,.cs-cue:focus-visible{outline:2px solid var(--cs-rose);outline-offset:3px;}
.cs-btn:disabled{opacity:.6;cursor:default;}
.cs-btn--line{background:transparent;color:var(--cs-rose-dp);border-color:var(--cs-gold-lt);box-shadow:none;}
.cs-btn--line:hover{background:var(--cs-pink-lt);color:var(--cs-rose-dp);border-color:var(--cs-rose);}
.cs-btns{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:22px;}

/* ---------- the first page */
.cs-hero{position:relative;overflow:hidden;min-height:100svh;display:flex;flex-direction:column;justify-content:center;
  padding:clamp(24px,5svh,56px) 20px clamp(78px,11svh,110px);
  background:linear-gradient(180deg,rgba(252,248,243,0) 82%,var(--cs-ivory) 100%),radial-gradient(130% 62% at 50% 0%,#fbe3e8 0%,rgba(251,227,232,0) 72%),radial-gradient(60% 40% at 0% 100%,rgba(248,215,221,.55),rgba(248,215,221,0) 70%),radial-gradient(60% 40% at 100% 100%,rgba(248,215,221,.55),rgba(248,215,221,0) 70%),var(--cs-ivory);}
.cs-hero__sky{position:absolute;inset:0;pointer-events:none;z-index:1;}
.cs-hero__sky .cs-spark{position:absolute;}
.cs-s1{left:12%;top:9%;}.cs-s2{left:84%;top:13%;}.cs-s3{left:7%;top:46%;}.cs-s4{left:91%;top:52%;}.cs-s5{left:76%;top:5%;}
.cs-hero__grid{position:relative;z-index:2;display:grid;justify-items:center;gap:clamp(12px,2.6svh,24px);width:100%;max-width:1120px;margin:0 auto;}
.cs-hero__art{--aw:clamp(176px,min(62vw,calc((100svh - 470px) / 1.75)),300px);position:relative;width:var(--aw);margin-top:calc(var(--aw) * .44);}
.cs-hero__castle{position:absolute;left:50%;top:calc(var(--aw) * -.56);width:calc(var(--aw) * 1.42);transform:translateX(-50%);z-index:0;pointer-events:none;}
.cs-hero__castle .cs-castle,.cs-end__castle .cs-castle{display:block;width:100%;height:auto;}
.cs-hero__castle>div,.cs-end__castle>div,.cs-sec__flora>div,.cs-cover__fl>div{will-change:translate;}
.cs-arch{position:relative;z-index:2;width:100%;aspect-ratio:3/4;}
.cs-arch__frame{position:absolute;inset:0;border-radius:999px 999px 8px 8px;background:var(--cs-paper);
  box-shadow:0 0 0 1px var(--cs-gold-lt),0 0 0 6px var(--cs-paper),0 0 0 7px rgba(168,134,90,.5),0 30px 60px -28px rgba(168,95,110,.55),0 8px 18px -10px rgba(168,95,110,.35);}
.cs-arch__photo{position:absolute;inset:9px;border-radius:999px 999px 4px 4px;overflow:hidden;background:var(--cs-pink-lt);isolation:isolate;}
.cs-arch__photo::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(168,134,90,.45),inset 0 0 30px rgba(168,95,110,.12);pointer-events:none;}
.cs-vignette{display:block;width:100%;height:100%;}
/* where her photo goes (samples and the builder only) */
.cs-photo-hint{position:absolute;left:50%;z-index:3;display:inline-flex;align-items:center;gap:8px;padding:10px 16px 10px 14px;border-radius:999px;background:rgba(255,253,249,.9);border:1px dashed var(--cs-rose);
  box-shadow:0 6px 16px -8px rgba(168,95,110,.45);color:var(--cs-rose-dp);font:500 10.5px/1 var(--cs-body);letter-spacing:.18em;text-transform:uppercase;white-space:nowrap;pointer-events:none;
  -webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);}
.cs-photo-hint svg{flex:none;display:block;}
.cs-photo-hint[data-add-photo]{pointer-events:auto;cursor:pointer;}
.cs-photo-hint--arch,.cs-photo-hint--portrait{top:50%;transform:translate(-50%,-50%);}
.cs-arch__bow{position:absolute;left:50%;top:calc(var(--aw) * -.1);width:46%;height:auto;transform:translateX(-50%);z-index:4;filter:drop-shadow(0 4px 6px rgba(168,95,110,.18));}
.cs-arch__spray{position:absolute;bottom:-14%;width:74%;height:auto;z-index:3;pointer-events:none;}
.cs-arch__spray--l{left:-36%;}
.cs-arch__spray--r{right:-36%;transform:scaleX(-1);}
.cs-hero__text{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;margin-top:clamp(6px,1.6svh,14px);}
.cs-once{margin:0;font-family:var(--cs-display);font-style:italic;font-weight:500;font-size:clamp(20px,5vw,26px);color:var(--cs-gold);letter-spacing:.01em;}
.cs-name{margin:.02em 0 0;padding:0 .14em;font-family:var(--cs-script);font-weight:400;font-size:calc(clamp(62px,17.5vw,118px) * var(--cs-name-k,1));line-height:1.08;
  color:color-mix(in srgb,var(--cs-rose-dp) 78%,var(--cs-ink));text-wrap:balance;}
.cs-turning{margin:.3em 0 0;font:500 11.5px/1.5 var(--cs-body);letter-spacing:.32em;text-transform:uppercase;color:var(--cs-text);padding-left:.32em;}
.cs-one{display:flex;align-items:center;justify-content:center;gap:clamp(12px,3vw,20px);margin:.06em 0 0;font-family:var(--cs-display);font-weight:500;
  font-size:clamp(52px,14vw,88px);line-height:1;letter-spacing:.2em;color:var(--cs-rose-dp);}
.cs-one>span{padding-left:.2em;}
.cs-one i{display:block;width:clamp(30px,9vw,58px);height:1px;background:var(--cs-gold-lt);}
.cs-when{margin:clamp(8px,1.6svh,14px) 0 0;font-family:var(--cs-display);font-style:italic;font-weight:500;font-size:clamp(18px,4.4vw,22px);color:var(--cs-ink);}
.cs-invite{margin:6px 0 0;max-width:32ch;font:300 14.5px/1.65 var(--cs-body);color:var(--cs-soft);}
.cs-hero__corner{position:absolute;bottom:-24px;width:clamp(200px,28vw,380px);height:auto;z-index:1;pointer-events:none;display:none;}
.cs-hero__corner--l{left:-60px;}
.cs-hero__corner--r{right:-60px;transform:scaleX(-1);}
.cs-cue{position:absolute;left:0;right:0;bottom:clamp(14px,3svh,26px);width:max-content;margin:0 auto;z-index:3;display:flex;flex-direction:column;align-items:center;gap:8px;
  text-decoration:none;color:var(--cs-gold);font:500 10.5px/1 var(--cs-body);letter-spacing:.3em;text-transform:uppercase;padding:6px 6px 0 calc(6px + .3em);}
.cs-cue i{display:block;width:1px;height:34px;background:linear-gradient(var(--cs-gold-lt),transparent);transform-origin:top;}

/* ---------- sections */
.cs-main{position:relative;}
.cs-sec{position:relative;overflow:hidden;padding:clamp(76px,12vw,124px) 22px;}
.cs-sec--wash{padding-top:calc(clamp(76px,12vw,124px) + var(--cs-edge));padding-bottom:calc(clamp(76px,12vw,124px) + var(--cs-edge));
  background:linear-gradient(transparent calc(var(--cs-edge) - 12px),var(--cs-pink-lt) calc(var(--cs-edge) - 12px),var(--cs-pink-lt) calc(100% - var(--cs-edge) + 12px),transparent calc(100% - var(--cs-edge) + 12px));}
.cs-sec--wash+.cs-sec,.cs-slot:has(.cs-sec--wash)+.cs-slot .cs-sec{padding-top:clamp(60px,10vw,104px);}
.cs-edge{position:absolute;left:0;top:0;width:100%;height:var(--cs-edge);pointer-events:none;z-index:0;}
.cs-edge--bottom{top:auto;bottom:0;transform:scaleY(-1);}
.cs-sec__in{position:relative;z-index:2;max-width:620px;margin:0 auto;text-align:center;}
.cs-head{margin:0 0 clamp(28px,6vw,46px);}
.cs-sec__flora{position:absolute;width:clamp(150px,30vw,340px);z-index:1;pointer-events:none;opacity:.9;}
.cs-sec__flora .cs-spray{display:block;width:100%;height:auto;}
.cs-sec__flora--l{left:-64px;top:calc(var(--cs-edge) + 8px);transform:rotate(-14deg);}
.cs-sec__flora--r{right:-64px;bottom:calc(var(--cs-edge) + 6px);transform:scaleX(-1) rotate(-10deg);}
.cs-deco{position:absolute;z-index:1;}
.cs-deco--a{left:7%;top:5%;}.cs-deco--b{right:10%;top:38%;}.cs-deco--c{left:12%;bottom:18%;}

/* the celebration */
/* her portrait: the photo clipped to the oval under the gilded frame (art.tsx PORTRAIT) */
.cs-portrait{margin:0 auto clamp(40px,8vw,60px);width:min(76vw,320px);}
.cs-portrait__art{position:relative;width:100%;aspect-ratio:300/380;}
.cs-portrait__photo{position:absolute;left:15.333%;top:12.105%;width:69.333%;height:73.684%;border-radius:50%;overflow:hidden;background:var(--cs-pink-lt);isolation:isolate;}
.cs-portrait__photo::after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 26px rgba(168,95,110,.18);pointer-events:none;}
.cs-pstand{display:block;width:100%;height:100%;}
.cs-pframe{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;filter:drop-shadow(0 18px 26px rgba(168,95,110,.16));}
.cs-portrait__bow{position:absolute;left:50%;top:-7%;width:36%;height:auto;transform:translateX(-50%);z-index:2;filter:drop-shadow(0 3px 5px rgba(168,95,110,.18));}
.cs-portrait__spray{position:absolute;bottom:-4%;width:56%;height:auto;z-index:2;pointer-events:none;}
.cs-portrait__spray--l{left:-10%;}
.cs-portrait__spray--r{right:-10%;transform:scaleX(-1);}
.cs-portrait figcaption{display:flex;flex-direction:column;align-items:center;gap:2px;margin-top:clamp(14px,3vw,22px);}
.cs-portrait__name{font-family:var(--cs-script);font-size:clamp(34px,9vw,46px);line-height:1.15;color:var(--cs-rose-dp);}
.cs-cal{margin:0 auto;}
.cs-cal__month{margin:0;font:500 13px/1 var(--cs-body);letter-spacing:.42em;text-transform:uppercase;color:var(--cs-rose-dp);padding-left:.42em;}
.cs-cal__row{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:clamp(12px,4vw,24px);max-width:430px;margin:14px auto 0;}
.cs-cal__row span{padding:10px 0;border-top:1px solid var(--cs-gold-lt);border-bottom:1px solid var(--cs-gold-lt);font:400 11.5px/1 var(--cs-body);letter-spacing:.26em;text-transform:uppercase;color:var(--cs-text);padding-left:.26em;}
.cs-cal__row b{font-family:var(--cs-display);font-weight:500;font-size:clamp(68px,18vw,96px);line-height:.9;color:var(--cs-ink);}
.cs-cal__time{margin:14px 0 0;font-family:var(--cs-display);font-style:italic;font-weight:500;font-size:clamp(19px,4.6vw,22px);color:var(--cs-ink);}
.cs-venue{margin:clamp(38px,8vw,56px) auto 0;max-width:440px;}
.cs-venue__name{margin:10px 0 4px;font-family:var(--cs-display);font-weight:500;font-size:clamp(25px,6vw,32px);line-height:1.2;color:var(--cs-ink);}
.cs-links{margin-top:16px;}
.cs-countwrap{margin:clamp(40px,8vw,60px) auto 0;}
.cs-count{display:flex;justify-content:center;gap:clamp(8px,2.4vw,14px);margin-top:16px;}
.cs-count__cell{width:clamp(66px,19vw,88px);aspect-ratio:3/4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:0;text-align:center;
  border:1px solid var(--cs-gold-lt);border-radius:999px 999px 6px 6px;background:rgba(255,253,249,.75);box-shadow:inset 0 0 0 4px rgba(255,253,249,.9),inset 0 0 0 5px rgba(205,180,138,.35);}
.cs-count__n{font-family:var(--cs-display);font-weight:500;font-size:clamp(26px,7vw,36px);line-height:1;color:var(--cs-ink);font-variant-numeric:lining-nums tabular-nums;}
.cs-count__l{font:500 8.5px/1 var(--cs-body);letter-spacing:.16em;text-transform:uppercase;color:var(--cs-soft);margin-right:-.16em;}
.cs-count__sep{display:none;}
.cs-count[aria-label^="It"] .cs-count__cell{width:auto;aspect-ratio:auto;padding:22px 34px;border-radius:999px;}

/* the letter */
.cs-letterwrap{container-type:inline-size;max-width:540px;margin:0 auto;}
.cs-root .st-paper__sheet{filter:drop-shadow(0 1px 1px rgba(150,80,95,.14)) drop-shadow(0 14px 22px rgba(150,80,95,.12)) drop-shadow(0 34px 48px rgba(150,80,95,.1));}
.cs-root .st-paper__body :is(p,h1,h2,h3,li,label,em){mix-blend-mode:normal;text-shadow:none;}
/* a finer, lighter tooth than the shared paper's (it's made for cards on dark velvet) */
.cs-root .st-paper__sheet>path:nth-of-type(2){opacity:.16;}
.cs-root .st-paper__sheet>path:nth-of-type(3){opacity:.06;}
.cs-letter .st-paper__body{padding:clamp(40px,9cqw,56px) clamp(24px,8cqw,52px) clamp(36px,8cqw,50px);}
.cs-letter__crown{width:38px;height:auto;margin:0 auto 4px;}
.cs-letter__body{margin-top:18px;}
.cs-letter__p{margin:0 0 14px;font-family:var(--cs-display);font-style:italic;font-weight:500;font-size:clamp(18px,4.6cqw,20.5px);line-height:1.62;color:var(--cs-text);white-space:pre-line;}

/* royal attire */
.cs-looks{display:flex;justify-content:center;align-items:flex-end;gap:clamp(18px,7vw,64px);margin:clamp(26px,6vw,40px) auto 0;}
.cs-looks figure{margin:0;width:clamp(118px,32vw,170px);}
.cs-sketch{display:block;width:100%;height:auto;}
.cs-looks figcaption{margin-top:10px;font:500 10.5px/1.5 var(--cs-body);letter-spacing:.24em;text-transform:uppercase;color:var(--cs-soft);padding-left:.24em;}
.cs-palette{margin:clamp(28px,6vw,40px) auto 0;}
.cs-palette__bows{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 10px;margin-bottom:10px;}
.cs-palette .cs-bow{width:clamp(54px,14vw,70px);height:auto;}
.cs-palette__bows--edit,.cs-palette .cs-small[data-site-open]{cursor:pointer;}
.cs-palette__bows--edit .cs-bow{transition:transform .25s ease;}
.cs-palette__bows--edit:hover .cs-bow{transform:translateY(-2px);}

/* the programme */
.cs-prog{position:relative;list-style:none;margin:0 auto;padding:0;max-width:440px;text-align:left;}
.cs-prog::before{content:"";position:absolute;left:13px;top:12px;bottom:18px;width:1px;background:linear-gradient(var(--cs-gold-lt),rgba(205,180,138,.25));}
.cs-prog li{position:relative;display:grid;gap:3px;padding:0 0 28px 50px;}
.cs-prog li:last-child{padding-bottom:0;}
.cs-prog__dot{position:absolute;left:0;top:0;width:27px;height:27px;display:grid;place-items:center;border-radius:50%;border:1px solid var(--cs-gold-lt);background:var(--cs-pink-lt);}
.cs-sec:not(.cs-sec--wash) .cs-prog__dot{background:var(--cs-ivory);}
.cs-prog__time{font:500 11px/1.6 var(--cs-body);letter-spacing:.22em;text-transform:uppercase;color:var(--cs-rose-dp);}
.cs-prog__what{font-family:var(--cs-display);font-weight:500;font-size:clamp(21px,5vw,24px);line-height:1.25;color:var(--cs-ink);}
.cs-prog__note{margin:0;font:300 14.5px/1.6 var(--cs-body);color:var(--cs-soft);}

/* gifts, questions */
.cs-cash{margin:24px auto 0;max-width:460px;text-align:left;}
.cs-faqs{display:grid;gap:0;max-width:520px;margin:0 auto;text-align:left;}
.cs-faq{padding:20px 0;border-bottom:1px solid rgba(205,180,138,.45);}
.cs-faq:first-child{border-top:1px solid rgba(205,180,138,.45);}
.cs-faq b{display:block;margin-bottom:4px;font-family:var(--cs-display);font-weight:600;font-size:clamp(19px,4.6vw,22px);line-height:1.3;color:var(--cs-ink);}

/* the reply */
.cs-replywrap{container-type:inline-size;max-width:520px;margin:0 auto;}
.cs-replycard .st-paper__body{padding:clamp(30px,8cqw,46px) clamp(20px,7cqw,44px) clamp(30px,8cqw,42px);}
.cs-reply{position:relative;text-align:center;}
.cs-reply>.cs-kicker{margin-bottom:18px;}
.cs-choices{display:grid;gap:10px;}
@container (min-width:420px){.cs-choices{grid-template-columns:1fr 1fr;}}
.cs-choice{display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;padding:0 16px;border:1px solid var(--cs-gold-lt);border-radius:999px;background:rgba(255,253,249,.6);
  font-family:var(--cs-display);font-style:italic;font-weight:500;font-size:19px;color:var(--cs-ink);cursor:pointer;transition:background .25s,border-color .25s;-webkit-tap-highlight-color:transparent;}
.cs-choice i{flex:none;width:14px;height:14px;border-radius:50%;border:1px solid var(--cs-gold);transition:background .25s,box-shadow .25s;}
.cs-choice:hover{border-color:var(--cs-rose);}
.cs-choice.is-on{background:var(--cs-pink);border-color:var(--cs-rose);}
.cs-choice.is-on i{background:var(--cs-rose);border-color:var(--cs-rose);box-shadow:inset 0 0 0 2.5px var(--cs-pink);}
.cs-fields{display:grid;gap:20px;margin-top:24px;text-align:left;}
.cs-line{display:grid;gap:2px;}
.cs-line>span,.cs-line__label{font:500 10.5px/1.5 var(--cs-body);letter-spacing:.22em;text-transform:uppercase;color:var(--cs-soft);}
.cs-field{width:100%;min-height:44px;padding:8px 2px;border:0;border-bottom:1px solid rgba(168,134,90,.55);border-radius:0;background:transparent;
  font-family:var(--cs-display);font-weight:500;font-size:20px;line-height:1.35;color:var(--cs-ink);outline:none;-webkit-appearance:none;appearance:none;transition:border-color .25s;}
.cs-field:focus{border-bottom-color:var(--cs-rose);box-shadow:0 1px 0 var(--cs-rose);}
textarea.cs-field{resize:vertical;min-height:72px;}
.cs-field--box{border:1px solid rgba(168,134,90,.45);border-radius:12px;padding:10px 14px;font:400 16px/1.5 var(--cs-body);background:rgba(255,253,249,.7);}
.cs-qlabel{display:block;margin-bottom:6px;}
.cs-count .cs-line__label{display:block;}
.cs-counts{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;}
.cs-n{width:46px;height:46px;border-radius:50%;border:1px solid var(--cs-gold-lt);background:rgba(255,253,249,.6);font-family:var(--cs-display);font-weight:600;font-size:19px;color:var(--cs-ink);cursor:pointer;transition:background .2s,color .2s,border-color .2s;}
.cs-n.is-on{background:var(--cs-rose);border-color:var(--cs-rose);color:#fff;}
.cs-error{margin:0;font:400 14px/1.5 var(--cs-body);color:#a3344a;}
.cs-fields .cs-btn{width:100%;margin-top:4px;}
.cs-reply--done{padding:6px 0;}
.cs-reply__crown{width:54px;height:auto;margin:0 auto 10px;}
.cs-reply__thanks{margin:6px 0 8px;font-family:var(--cs-script);font-weight:400;font-size:clamp(46px,13cqw,60px);line-height:1.1;color:var(--cs-rose-dp);}
.cs-reply--done .cs-btn{margin-top:20px;}

/* ---------- the end */
.cs-end{position:relative;overflow:hidden;padding:clamp(84px,14vw,130px) 22px 0;text-align:center;background:linear-gradient(180deg,var(--cs-ivory) 0%,#fae6ea 42%,#f3d6de 100%);}
.cs-end__sky{position:absolute;inset:0;pointer-events:none;}
.cs-end__sky .cs-spark{position:absolute;}
.cs-e1{left:10%;top:12%;}.cs-e2{left:24%;top:30%;}.cs-e3{right:14%;top:16%;}.cs-e4{right:26%;top:36%;}.cs-e5{left:50%;top:6%;}.cs-e6{right:7%;top:48%;}
.cs-end__words{position:relative;z-index:3;max-width:520px;margin:0 auto;}
.cs-end__line{margin:0 0 18px;font-family:var(--cs-script);font-size:clamp(42px,11vw,70px);line-height:1.12;color:var(--cs-rose-dp);text-wrap:balance;}
.cs-end__art{position:relative;margin:clamp(18px,5vw,40px) -22px 0;}
.cs-end__castle{position:relative;left:50%;width:min(128%,820px);transform:translateX(-50%);margin-bottom:-4px;}
.cs-end__spray{position:absolute;bottom:-22px;width:clamp(170px,36vw,340px);height:auto;z-index:2;}
.cs-end__spray--l{left:-46px;}
.cs-end__spray--r{right:-46px;transform:scaleX(-1);}
.cs-end__maker{position:relative;z-index:3;padding:10px 16px 22px;background:#f3d6de;}
.cs-maker{margin:0;font:400 12px/1.6 var(--cs-body);color:var(--cs-soft);}

/* ---------- butterflies and sparkles */
.cs-fly{position:absolute;z-index:3;display:block;width:clamp(28px,6vw,38px);pointer-events:none;}
.cs-fly svg{display:block;width:100%;height:auto;}
.cs-fly__l,.cs-fly__r{transform-box:view-box;transform-origin:30px 25px;}
.cs-fly--a{right:8%;top:calc(var(--cs-edge) + 4%);transform:rotate(14deg);}
.cs-fly--b{right:9%;top:calc(var(--cs-edge) + 20px);transform:rotate(-12deg);}
.cs-fly--c{left:8%;bottom:calc(var(--cs-edge) + 40px);width:24px;transform:rotate(18deg);}
.cs-fly--d{right:7%;top:calc(var(--cs-edge) + 26px);transform:rotate(10deg);}
.cs-fly--e{left:26%;bottom:62%;transform:rotate(-8deg);}
.cs-spark{display:block;}

/* ---------- the envelope */
.cs-cover{position:absolute;left:0;right:0;top:0;height:100svh;min-height:540px;z-index:60;display:grid;place-items:center;overflow:hidden;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent;
  background:radial-gradient(90% 60% at 50% 42%,#fff 0%,rgba(255,255,255,0) 70%),radial-gradient(130% 80% at 50% 100%,#f9dfe4 0%,rgba(249,223,228,0) 70%),var(--cs-ivory);}
.cs-cover__fl{position:absolute;width:clamp(200px,44vw,420px);pointer-events:none;opacity:.95;}
.cs-cover__fl .cs-spray{display:block;width:100%;height:auto;}
.cs-cover__fl--tl{left:-70px;top:-30px;transform:scaleY(-1) rotate(-8deg);}
.cs-cover__fl--br{right:-70px;bottom:-30px;transform:scaleX(-1) rotate(-6deg);}
.cs-cover>.cs-spark{position:absolute;}
.cs-c1{left:18%;top:22%;}.cs-c2{right:16%;top:30%;}.cs-c3{right:24%;bottom:20%;}
.cs-cover__in{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;width:min(84vw,430px);}
.cs-cover__crown{width:40px;height:auto;}
.cs-cover__kicker{margin:10px 0 clamp(56px,11svh,104px);font:500 11.5px/1.5 var(--cs-body);letter-spacing:.42em;text-transform:uppercase;color:var(--cs-gold);padding-left:.42em;text-align:center;}
.cs-env{position:relative;width:100%;aspect-ratio:400/272;perspective:1400px;}
.cs-env__back,.cs-env__pocket,.cs-env__flap{position:absolute;inset:0;}
.cs-env__svg,.cs-env__face{display:block;width:100%;height:100%;}
.cs-env__back{z-index:1;filter:drop-shadow(0 2px 3px rgba(150,80,95,.2)) drop-shadow(0 22px 34px rgba(150,80,95,.22));}
.cs-env__card{position:absolute;left:6%;right:6%;top:5%;bottom:4%;z-index:2;display:flex;flex-direction:column;align-items:center;padding-top:6%;text-align:center;
  border-radius:2px;background:var(--cs-paper);box-shadow:0 1px 2px rgba(150,80,95,.18),inset 0 0 0 5px var(--cs-paper),inset 0 0 0 6px rgba(205,180,138,.6);}
.cs-mini__crown{width:12%;height:auto;}
.cs-mini__once{margin:4% 0 0;font-family:var(--cs-display);font-style:italic;font-weight:500;font-size:clamp(13px,3.6vw,17px);color:var(--cs-gold);}
.cs-mini__name{margin:0;font-family:var(--cs-script);font-size:clamp(30px,9vw,44px);line-height:1.15;color:var(--cs-rose-dp);}
.cs-env__pocket{z-index:3;}
.cs-env__flap{z-index:4;transform-origin:50% 0;transform-style:preserve-3d;}
.cs-env__face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;}
/* the liner faces the other way: turned on its vertical axis, so the hinge stays at the top */
.cs-env__face--in{transform:rotateY(180deg);}
.cs-env__seal{position:absolute;left:50%;top:56%;width:25%;z-index:5;transform:translate(-50%,-50%);}
.cs-seal{display:block;width:100%;height:auto;}
.cs-cover__go{margin:clamp(26px,5svh,40px) 0 0;font:500 11px/1.5 var(--cs-body);letter-spacing:.34em;text-transform:uppercase;color:var(--cs-rose-dp);padding-left:.34em;}

/* ---------- motion */
@keyframes cs-breathe{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.045)}}
@keyframes cs-pulse{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes cs-seal{0%{transform:translate(-50%,-50%) scale(1);opacity:1}30%{transform:translate(-50%,-52%) scale(1.12);opacity:1}100%{transform:translate(-50%,-30%) scale(.78) rotate(12deg);opacity:0}}
@keyframes cs-flap{0%{transform:rotateX(0);z-index:4}49%{z-index:4}51%{z-index:1}100%{transform:rotateX(180deg);z-index:1}}
@keyframes cs-card{0%{transform:none}100%{transform:translateY(-64%)}}
@keyframes cs-coverout{0%{opacity:1;transform:none}100%{opacity:0;transform:scale(1.04);visibility:hidden}}
@keyframes cs-rise{0%{opacity:0;transform:translateY(18px)}100%{opacity:1;transform:none}}
@keyframes cs-fadein{0%{opacity:0}100%{opacity:1}}
@keyframes cs-twinkle{0%,100%{opacity:.25;transform:scale(.7) rotate(0)}50%{opacity:1;transform:scale(1) rotate(20deg)}}
@keyframes cs-flapwing{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.32)}}
@keyframes cs-drift{0%,100%{translate:0 0}50%{translate:6px -10px}}
@keyframes cs-cue{0%{transform:scaleY(0);opacity:1}70%{transform:scaleY(1);opacity:1}100%{transform:scaleY(1);opacity:0}}
@keyframes cs-pop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.1);opacity:1}100%{transform:scale(1)}}

.cs-boot .cs-env__seal{animation:cs-breathe 2.6s ease-in-out infinite;}
.cs-boot .cs-cover__go{animation:cs-pulse 2.6s ease-in-out infinite;}
.cs-opening .cs-env__seal{animation:cs-seal .62s cubic-bezier(.3,1.3,.5,1) both;}
.cs-opening .cs-env__flap{animation:cs-flap 1s cubic-bezier(.45,0,.3,1) .32s both;}
.cs-opening .cs-env__card{animation:cs-card 1.25s cubic-bezier(.2,.75,.25,1) 1.1s both;}
.cs-opening :is(.cs-cover__kicker,.cs-cover__go,.cs-cover__crown){animation:none;opacity:0;transition:opacity .45s ease;}
.cs-opening .cs-cover{animation:cs-coverout .95s ease 2.3s forwards;pointer-events:none;}
.cs-boot .cs-hero [data-h]{opacity:0;}
.cs-boot:is(.cs-opening,.cs-open) .cs-hero [data-h]{animation:cs-rise 1.15s cubic-bezier(.2,.7,.2,1) calc(2.45s + var(--i,0) * .13s) both;}
.cs-boot .cs-hero__castle{opacity:0;}
.cs-boot:is(.cs-opening,.cs-open) .cs-hero__castle{animation:cs-fadein 1.8s ease 2.3s both;}
.cs-motion .cs-spark{animation:cs-twinkle 3.6s ease-in-out infinite;}
.cs-motion .cs-s2,.cs-motion .cs-e2,.cs-motion .cs-c2,.cs-motion .cs-deco--b{animation-delay:-1.2s;}
.cs-motion .cs-s3,.cs-motion .cs-e3,.cs-motion .cs-c3,.cs-motion .cs-deco--c{animation-delay:-2.1s;}
.cs-motion .cs-s4,.cs-motion .cs-e4{animation-delay:-.6s;animation-duration:4.2s;}
.cs-motion .cs-s5,.cs-motion .cs-e5{animation-delay:-2.8s;animation-duration:3s;}
.cs-motion .cs-e6{animation-delay:-1.7s;}
.cs-motion .cs-prog__dot .cs-spark{animation:none;}
.cs-motion .cs-fly{animation:cs-drift 7s ease-in-out infinite;}
.cs-motion .cs-fly--b,.cs-motion .cs-fly--e{animation-duration:9s;animation-delay:-3s;}
.cs-motion .cs-fly__l,.cs-motion .cs-fly__r{animation:cs-flapwing 1.5s ease-in-out infinite;}
.cs-motion .cs-fly--c .cs-fly__l,.cs-motion .cs-fly--c .cs-fly__r{animation-duration:1.9s;}
.cs-motion .cs-cue i{animation:cs-cue 2.4s ease-in-out infinite;}
.cs-motion .cs-reply--done .cs-reply__crown{animation:cs-pop .8s cubic-bezier(.3,1.4,.5,1) both;}
@media (prefers-reduced-motion:reduce){.cs-root *{animation:none!important;transition:none!important;}}

/* ---------- wider screens */
@media (min-width:700px){
  .cs-hero__corner{display:block;}
  .cs-sec__flora--l{left:-30px;}
  .cs-sec__flora--r{right:-30px;}
}
@media (min-width:900px){
  .cs-hero{padding:clamp(40px,6svh,72px) 48px clamp(80px,10svh,104px);}
  .cs-hero__grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;column-gap:clamp(32px,5vw,72px);}
  .cs-hero__art{--aw:clamp(250px,min(29vw,calc((100svh - 190px) / 1.78)),380px);justify-self:end;margin-right:clamp(20px,4vw,60px);}
  .cs-hero__text{margin-top:0;}
  .cs-name{font-size:calc(clamp(84px,8.6vw,132px) * var(--cs-name-k,1));}
  .cs-one{font-size:clamp(70px,6.4vw,96px);}
  .cs-sec__in{max-width:680px;}
}

/* the gallery card: the first page in a 4:3 frame */
.cs-gallery .cs-hero{min-height:0;aspect-ratio:4/3;padding-top:24px;padding-bottom:24px;}
.cs-gallery .cs-hero__art{--aw:300px;}
@media (min-width:900px){.cs-gallery .cs-hero__art{--aw:330px;}}

/* the builder: no screen-height first page */
.cs-editor .cs-hero{min-height:min(100svh,920px);}
`;
