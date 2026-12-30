// Little Prince's stylesheet. One phone-sized layout everywhere: the cards sit in a pale watercolour sky
// with a little of it showing at the sides, and on a computer or tablet the whole page is that phone's
// column (at most 430px wide), centred in the sky. Sizes follow the column, not the window
// (--lp-vw / --lp-vmax: a hundredth of its width / of the larger of its width and the screen's height),
// so a laptop shows exactly what a phone does. Motion: the opening and the first card's entrance live under .lp-boot (published
// page and design preview, motion on); twinkles, swaying stars and drifting clouds under
// .lp-motion. The builder, the gallery card and reduced motion get neither: everything rests.
//

export const LP_CSS = `
.lp-root{
  --lp-blue:#6c91a3;--lp-blue-dp:#5d8194;--lp-peach:#bb866a;--lp-dots:#efc0aa;--lp-scallop:#c4dce2;--lp-line:#a9c6d1;
  --lp-sky:#e6f1f7;--lp-paper:#fffdf9;
  --lp-name:"Great Vibes","Snell Roundhand",cursive;--lp-script:"Great Vibes","Snell Roundhand",cursive;--lp-sc:"Cormorant SC","Cormorant Garamond",Georgia,serif;
  --lp-text:color-mix(in srgb,var(--lp-ink) 90%,#6c91a3);
  --lp-soft:color-mix(in srgb,var(--lp-ink) 66%,#ffffff);
  --lp-w:min(100vw,430px);--lp-vw:calc(var(--lp-w) / 100);--lp-vmax:calc(max(var(--lp-w),100vh) / 100);
  /* the sky left either side of each sheet of paper, inside the page's own 12px: 32px in all on a 390px phone */
  --lp-paper-x:calc(5.1 * var(--lp-vw));
  position:relative;overflow-x:clip;color:var(--lp-text);
  background:linear-gradient(180deg,#f3f8fb 0,#ecf4f8 40%,#e8f2f7 100%);
  font-family:var(--lp-body);font-weight:500;font-size:17px;line-height:1.6;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;
}
.lp-root *,.lp-root *::before,.lp-root *::after{box-sizing:border-box;}
/* the phone's column: everything but the sky round it */
.lp-col{position:relative;width:var(--lp-w);margin:0 auto;overflow-x:clip;box-shadow:0 0 0 1px rgba(108,145,163,.07),0 0 48px rgba(93,129,148,.14);}
.lp-gallery .lp-col{box-shadow:none;}
.lp-root img{max-width:none;}

/* ---------- type */
.lp-sc{margin:0;font-family:var(--lp-sc);font-weight:500;font-size:clamp(15px,calc(4.3 * var(--lp-vw)),19px);line-height:1.45;letter-spacing:.06em;color:var(--lp-text);white-space:pre-line;text-wrap:balance;}
.lp-sc--peach{color:var(--lp-peach);}
.lp-script{margin:0;font-family:var(--lp-script);font-weight:400;color:var(--lp-blue);}
.lp-kicker{margin:0;font:600 14px/1.5 var(--lp-sc);letter-spacing:.22em;color:var(--lp-peach);padding-left:.22em;}
.lp-h2{margin:.04em 0 0;font-family:var(--lp-script);font-weight:400;font-size:clamp(44px,calc(12 * var(--lp-vw)),60px);line-height:1.12;color:var(--lp-blue);text-wrap:balance;}
.lp-h2--sc{font:600 clamp(24px,calc(6.6 * var(--lp-vw)),30px)/1.02 var(--lp-sc);letter-spacing:.14em;padding-left:.14em;}
.lp-rule{display:flex;align-items:center;justify-content:center;gap:10px;width:min(220px,66%);margin:8px auto 0;}
.lp-rule i{flex:1;height:0;border-top:2.5px dotted var(--lp-dots);}
.lp-rule .lp-star{width:24px;height:auto;flex:none;}
/* section headings: as much room above the title (from the small label) as below it (to the dotted line);
   the line stays put, so letters that hang down (the f of Gifts, the J of Join) keep clear of the star */
/* titles that run to two lines (Will You / Join Us?) sit closer; the margins take back the room that tighter line spacing
   gives up above and below, so a one-line title is spaced exactly as before */
.lp-head .lp-h2{line-height:.96;margin:calc(.36em + 5px) 0 calc(.12em + 4.5px);}
.lp-head .lp-rule{margin-top:0;}
/* "The order of the day" is the longest small label: a touch smaller and tighter, so it keeps to one line */
.lp-sec--schedule .lp-head .lp-kicker{font-size:clamp(11px,calc(3.3 * var(--lp-vw)),14px);letter-spacing:.14em;padding-left:.14em;margin-inline:-12px;}
/* "Will You Join Us?" is the longest title: a touch smaller, and free to reach into the sheet's side padding
   (to 6px from its edges), so it stays on one line on every phone */
.lp-sec--rsvp .lp-head .lp-h2{font-size:clamp(30px,calc(10.1 * var(--lp-vw)),48px);margin-left:calc(6px - clamp(22px,calc(6.4 * var(--lp-vw)),40px));margin-right:calc(6px - clamp(22px,calc(6.4 * var(--lp-vw)),40px));}
.lp-p{margin:0;font-family:var(--lp-body);font-weight:500;font-size:17.5px;line-height:1.65;color:var(--lp-text);white-space:pre-line;}
.lp-p--lead{font-style:italic;font-size:clamp(19px,calc(5 * var(--lp-vw)),22px);line-height:1.55;max-width:32ch;margin:0 auto;}
/* on the paper notes and at the end, every paragraph is spaced as the letter's are (.lp-letter__p) */
.lp-paper .lp-p,.lp-end .lp-p{line-height:1.4;}
/* the italic intro lines (gifts, dress code) sit a little closer still */
.lp-p--lead,.lp-paper .lp-p--lead{line-height:1.28;}
/* the closing note, its letters a little closer */
.lp-end .lp-p{letter-spacing:-.015em;}
.lp-small{margin:10px 0 0;font:500 14.5px/1.5 var(--lp-body);color:var(--lp-soft);}
/* (the painted stars are square: their room is kept while they load, so nothing under a heading's star jumps down when it arrives) */
.lp-star{display:block;height:auto;aspect-ratio:1;}

/* ---------- the scalloped card (art.tsx draws the frame to its size) */
.lp-card{position:relative;isolation:isolate;padding:calc(var(--r) * 3.7 + 30px) calc(var(--r) * 3.7 + 20px);}
.lp-card__frame{position:absolute;inset:0;z-index:-1;pointer-events:none;filter:drop-shadow(0 8px 12px rgba(120,104,70,.13)) drop-shadow(0 1px 2px rgba(90,110,120,.12));}
.lp-card__frame:empty{background:var(--lp-paper);box-shadow:inset 0 0 0 calc(var(--r) * 1.55) var(--lp-scallop);}
.lp-card--sky>.lp-card__frame:empty{background:var(--lp-sky);}
.lp-frame{position:absolute;left:0;top:0;display:block;overflow:visible;}

/* ---------- buttons */
.lp-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 30px;border-radius:999px;border:1px solid var(--lp-blue);
  background:var(--lp-blue);color:#fff;font:600 15px/1 var(--lp-sc);letter-spacing:.16em;text-decoration:none;cursor:pointer;
  box-shadow:0 10px 22px -14px rgba(60,100,120,.75);transition:background .25s,border-color .25s,color .25s;-webkit-tap-highlight-color:transparent;}
.lp-btn:hover{background:var(--lp-blue-dp);border-color:var(--lp-blue-dp);}
.lp-btn:focus-visible,.lp-choice:focus-visible,.lp-n:focus-visible,.lp-cue:focus-visible{outline:2px solid var(--lp-blue);outline-offset:3px;}
.lp-btn:disabled{opacity:.6;cursor:default;}
.lp-btn--line{background:rgba(255,253,249,.75);color:var(--lp-blue-dp);border-color:var(--lp-line);box-shadow:none;}
.lp-btn--line:hover{background:#eef6fa;color:var(--lp-blue-dp);border-color:var(--lp-blue);}
.lp-btns{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:22px;}
/* the small one (the gift details, the registry stores): about the size of "Open in Maps" */
.lp-btn--sm{min-height:36px;padding:0 18px;font-size:12px;letter-spacing:.14em;}
.lp-btns:has(.lp-btn--sm){margin-top:18px;}

/* ---------- the first card */
.lp-hero{position:relative;display:flex;flex-direction:column;min-height:100svh;padding:14px 12px;}
.lp-card--hero{flex:1;display:flex;flex-direction:column;width:100%;max-width:600px;min-height:calc(100svh - 28px);margin:0 auto;padding:calc(var(--r) * 3.7);}
.lp-hero__hang{position:absolute;left:calc(var(--r) * 3.7);right:calc(var(--r) * 3.7);top:calc(var(--r) * 3.7);height:0;z-index:2;}
.lp-hang{position:absolute;top:0;display:flex;flex-direction:column;align-items:center;width:var(--s);margin-left:calc(var(--s) / -2);transform-origin:50% 0;}
.lp-hang i{display:block;width:1px;height:var(--l);background:linear-gradient(#d8c7a0,#cdb88c);}
.lp-hang img{display:block;width:var(--s);height:auto;margin-top:-3px;filter:drop-shadow(0 2px 2px rgba(150,120,60,.16));}
.lp-hero__words{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;padding:calc(44px + 3svh) 8px 0;text-align:center;}
.lp-nw{display:inline-block;white-space:nowrap;}
.lp-intro{font-size:clamp(15px,calc(4.3 * var(--lp-vw)),19px);}
.lp-join{margin-top:clamp(16px,2.4svh,24px);font-size:clamp(13.5px,calc(3.8 * var(--lp-vw)),16.5px);}
.lp-name{margin:.06em 0 0;padding:.06em .22em .1em;font-family:var(--lp-name);font-weight:400;font-size:calc(clamp(70px,calc(21 * var(--lp-vw)),124px) * var(--lp-name-k,1));line-height:1;color:var(--lp-blue);text-wrap:balance;}
/* his name, painted (here and in the plane scene): a watercolour blue that pools darker here and
   there, as brush-pen lettering does */
.lp-name,.lp-s3--name{background:linear-gradient(170deg,#86aabb 0%,#6c93a6 35%,#8fb2c2 55%,#5d8598 80%,#7ea3b5 100%);-webkit-background-clip:text;background-clip:text;color:transparent;caret-color:var(--lp-blue);}
.lp-when{margin-top:clamp(6px,1.2svh,12px);font-size:clamp(13px,calc(3.7 * var(--lp-vw)),16.5px);}
.lp-place{margin-top:2px;font-size:clamp(13px,calc(3.7 * var(--lp-vw)),16.5px);}
.lp-see{margin-top:clamp(6px,1.4svh,12px);font-size:clamp(28px,calc(7.6 * var(--lp-vw)),42px);line-height:1.15;}
.lp-hero__art{position:relative;z-index:0;flex:1 1 auto;min-height:clamp(210px,32svh,420px);margin-top:-3svh;overflow:hidden;}
.lp-hero__img{position:absolute;left:0;top:0;width:100%;height:104%;object-fit:cover;object-position:34% 100%;
  -webkit-mask:linear-gradient(180deg,transparent 0%,#000 30%);mask:linear-gradient(180deg,transparent 0%,#000 30%);}
.lp-hs{position:absolute;z-index:1;}
.lp-hs--a{width:22px;right:12%;top:30%;}
.lp-hs--b{width:15px;right:24%;top:52%;}
.lp-cloud{display:block;height:auto;pointer-events:none;}
.lp-hc{position:absolute;z-index:3;}
.lp-hc--l{left:-34px;bottom:13%;width:clamp(130px,calc(36 * var(--lp-vw)),220px);}
.lp-hc--r{right:-44px;top:60%;width:clamp(110px,calc(30 * var(--lp-vw)),190px);}
.lp-cue{position:absolute;left:0;right:0;bottom:24px;z-index:4;width:max-content;margin:0 auto;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 16px 6px calc(16px + .26em);
  border-radius:999px;background:rgba(255,253,249,.78);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);text-decoration:none;color:var(--lp-blue-dp);font:600 12px/1 var(--lp-sc);letter-spacing:.26em;}
.lp-cue i{display:block;width:7px;height:7px;border:solid currentColor;border-width:0 1.5px 1.5px 0;rotate:45deg;margin-left:-.26em;}

/* ---------- cards */
.lp-main{position:relative;padding:6px 12px 0;}
.lp-sec{position:relative;max-width:600px;margin:0 auto;padding:22px 0;}
.lp-sec__in{position:relative;z-index:1;max-width:460px;margin:0 auto;text-align:center;}
.lp-head{margin:0 0 clamp(22px,calc(6 * var(--lp-vw)),34px);}
.lp-sc-cloud{position:absolute;z-index:3;width:clamp(120px,calc(34 * var(--lp-vw)),200px);}
.lp-sc-cloud--l{left:-34px;top:-6px;}
.lp-sc-cloud--r{right:-40px;top:-4px;}
.lp-sec--faqs .lp-sc-cloud--l{left:calc(var(--lp-paper-x) - 40px);}
/* the programme's stars, off the top left corner of its note (twinkling, as .lp-tw) */
.lp-sc-stars{position:absolute;z-index:3;left:-8px;top:-40px;width:clamp(104px,calc(30 * var(--lp-vw)),150px);aspect-ratio:1;pointer-events:none;}
.lp-sc-stars .lp-star{position:absolute;}
/* these stay upright: they twinkle without the turn */
.lp-motion .lp-sc-stars .lp-tw{animation-name:lp-twinkle-flat;}
@keyframes lp-twinkle-flat{0%,100%{opacity:.35;transform:scale(.78)}50%{opacity:1;transform:scale(1)}}
.lp-sc-stars__a{left:14%;top:30%;width:34%;}
.lp-sc-stars__b{left:44%;top:16%;width:22%;}
.lp-sc-stars__c{left:40%;top:54%;width:17%;}
.lp-sec-planet{position:absolute;z-index:3;right:calc(var(--lp-paper-x) - 10px);top:4px;width:clamp(44px,calc(12 * var(--lp-vw)),66px);}
/* the reply card's moon sits on the right, like the letter's */

/* his photo: a little planet of his own */
.lp-portrait{margin:0 auto;width:min(calc(66 * var(--lp-vw)),290px);}
.lp-portrait__art{position:relative;width:100%;aspect-ratio:1;}
.lp-portrait__photo{position:absolute;inset:7%;z-index:1;border-radius:50%;overflow:hidden;isolation:isolate;background:radial-gradient(circle at 50% 38%,#f7fbfd,#d9eaf2);
  box-shadow:0 0 0 6px var(--lp-paper),0 0 0 8px var(--lp-scallop),0 22px 34px -18px rgba(70,110,130,.5);}
.lp-portrait__stand{position:absolute;inset:0;}
/* until his photo is in: the rose under its glass dome, painted as the moon scene has it (sitting above the hint) */
.lp-portrait__stand img{position:absolute;left:50%;top:42%;width:34%;height:auto;translate:-50% -50%;}
.lp-ring{position:absolute;left:-13%;right:-13%;top:41%;height:19%;border-radius:50%;border:2px solid #ecd08f;rotate:-13deg;pointer-events:none;}
.lp-ring--back{z-index:0;opacity:.75;}
.lp-ring--front{z-index:2;clip-path:inset(50% 0 0 0);}
.lp-portrait__star{position:absolute;z-index:3;}
.lp-portrait__star--a{width:clamp(30px,calc(9 * var(--lp-vw)),40px);right:1%;top:1%;rotate:12deg;}
.lp-portrait__star--b{width:clamp(18px,calc(5 * var(--lp-vw)),24px);left:3%;bottom:9%;rotate:-10deg;}
.lp-photo-hint{position:absolute;left:50%;top:78%;z-index:3;display:inline-flex;align-items:center;gap:7px;padding:9px 14px 9px 12px;border-radius:999px;background:rgba(255,253,249,.92);
  border:1px dashed var(--lp-blue);color:var(--lp-blue-dp);font:600 11.5px/1 var(--lp-sc);letter-spacing:.14em;white-space:nowrap;pointer-events:none;translate:-50% -50%;}
.lp-photo-hint svg{flex:none;display:block;}
.lp-photo-hint[data-add-photo]{pointer-events:auto;cursor:pointer;}
.lp-photo-hint--sm{top:50%;gap:5px;padding:7px 11px 7px 9px;font-size:10px;letter-spacing:.1em;}
/* his photo's sheet: stars off its top right corner (the programme's, mirrored) */
.lp-sc-stars--r{left:auto;right:-8px;scale:-1 1;}
/* "Little moments": snapshots taped to the sheet under his portrait, two by two, each at its own tilt
   (an odd last one centred under the others) */
.lp-album{margin-top:clamp(34px,calc(9 * var(--lp-vw)),48px);}
.lp-album__line{font-size:clamp(36px,calc(9.6 * var(--lp-vw)),44px);line-height:1.15;}
.lp-album__grid{display:grid;grid-template-columns:1fr 1fr;gap:clamp(22px,calc(6 * var(--lp-vw)),30px) clamp(14px,calc(4 * var(--lp-vw)),22px);max-width:380px;margin:clamp(20px,calc(5 * var(--lp-vw)),26px) auto 0;}
.lp-snap{position:relative;margin:0;padding:clamp(6px,calc(1.8 * var(--lp-vw)),9px) clamp(6px,calc(1.8 * var(--lp-vw)),9px) 0;background:#fff;rotate:-2.4deg;
  box-shadow:0 1px 2px rgba(60,80,95,.14),0 12px 20px -12px rgba(52,86,108,.42);}
.lp-snap:nth-child(4n+2){rotate:2deg;}
.lp-snap:nth-child(4n+3){rotate:1.6deg;}
.lp-snap:nth-child(4n+4){rotate:-1.8deg;}
.lp-snap:last-child:nth-child(odd){grid-column:1/-1;justify-self:center;width:calc(50% - clamp(7px,calc(2 * var(--lp-vw)),11px));}
/* more than four: three across, a short last row in the middle */
.lp-album__grid--three{--lp-sg:clamp(10px,calc(3 * var(--lp-vw)),16px);display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(18px,calc(5 * var(--lp-vw)),26px) var(--lp-sg);}
.lp-album__grid--three .lp-snap,.lp-album__grid--three .lp-snap:last-child:nth-child(odd){flex:none;width:calc((100% - 2 * var(--lp-sg)) / 3 - .1px);}
.lp-album__grid--three .lp-snap{padding:5px 5px 0;}
.lp-album__grid--three .lp-snap::before{width:36px;height:14px;top:-7px;}
.lp-album__grid--three .lp-snap figcaption{min-height:32px;padding-inline:0;font-size:clamp(14px,calc(4.6 * var(--lp-vw)),21px);}
/* a snapshot that opens (shared/PhotoViewer.tsx) */
button.lp-snap__photo{display:block;width:100%;margin:0;padding:0;border:0;font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;}
button.lp-snap__photo:focus-visible,.lp-portrait__photo--opens:focus-visible{outline:2px solid var(--lp-blue-dp);outline-offset:3px;}
.lp-snap--opens,.lp-portrait__photo--opens{cursor:pointer;}
.lp-snap--opens{transition:scale .25s ease;}
@media (hover:hover) and (prefers-reduced-motion:no-preference){.lp-snap--opens:hover{scale:1.04;}}
/* its tape, peach and dusty blue in turn, like the sheets' */
.lp-snap::before{content:"";position:absolute;z-index:2;left:50%;top:-9px;width:clamp(40px,calc(12 * var(--lp-vw)),54px);height:18px;translate:-50% 0;rotate:-3deg;
  background:linear-gradient(rgba(255,255,255,.28),rgba(255,255,255,0)),rgba(232,178,150,.66);box-shadow:0 1px 2px rgba(120,80,60,.12);
  clip-path:polygon(0 0,100% 0,96% 25%,100% 50%,96% 75%,100% 100%,0 100%,4% 75%,0 50%,4% 25%);}
.lp-snap:nth-child(even)::before{rotate:4deg;background:linear-gradient(rgba(255,255,255,.28),rgba(255,255,255,0)),rgba(170,195,212,.66);}
.lp-snap__photo{position:relative;aspect-ratio:4/5;overflow:hidden;isolation:isolate;background:radial-gradient(circle at 50% 38%,#f7fbfd,#d9eaf2);}
.lp-snap__photo>img{display:block;width:100%;height:100%;object-fit:cover;}
.lp-snap__photo--art>img{position:absolute;left:50%;top:50%;width:52%;height:auto;object-fit:contain;translate:-50% -50%;}
.lp-snap figcaption{display:flex;align-items:center;justify-content:center;min-height:clamp(34px,calc(9.4 * var(--lp-vw)),42px);padding:2px 4px 4px;
  font-family:var(--lp-script);font-size:clamp(19px,calc(5.2 * var(--lp-vw)),23px);line-height:1.1;color:var(--lp-blue);text-align:center;}
.lp-snap--empty[data-add-photo]{cursor:pointer;}
.lp-snap--empty[data-add-photo] .lp-photo-hint{pointer-events:none;}
.lp-portrait figcaption{display:flex;flex-direction:column;align-items:center;margin-top:clamp(22px,calc(5 * var(--lp-vw)),30px);}
.lp-turning{margin-top:6px;font:500 16px/1.4 var(--lp-sc);letter-spacing:.18em;color:var(--lp-text);padding-left:.18em;}
.lp-one{display:flex;align-items:center;justify-content:center;gap:clamp(12px,calc(3.4 * var(--lp-vw)),18px);margin-top:4px;font-family:var(--lp-display);font-weight:500;font-size:clamp(56px,calc(16 * var(--lp-vw)),84px);line-height:1;letter-spacing:.16em;color:var(--lp-blue);}
/* a long word (SEVENTEEN) shrinks to the sheet */
.lp-one[style]{font-size:min(calc(16 * var(--lp-vw)),calc(68 * var(--lp-vw) / var(--lp-n)));letter-spacing:.08em;margin-inline:-12%;}
.lp-one[style] i{display:none;}
.lp-one>span{padding-left:.16em;}
.lp-one i{display:block;width:clamp(28px,calc(9 * var(--lp-vw)),54px);height:0;border-top:2.5px dotted var(--lp-dots);}

/* the celebration */
.lp-cal{margin:0 auto;}
.lp-cal__month{margin:0;font:600 15px/1 var(--lp-sc);letter-spacing:.4em;color:var(--lp-peach);padding-left:.4em;}
.lp-cal__row{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:clamp(12px,calc(4 * var(--lp-vw)),22px);max-width:400px;margin:14px auto 0;}
.lp-cal__row span{padding:10px 0;border-top:2.5px dotted var(--lp-dots);border-bottom:2.5px dotted var(--lp-dots);font:600 13.5px/1 var(--lp-sc);letter-spacing:.16em;color:var(--lp-text);padding-left:.16em;}
.lp-cal__row b{font-family:var(--lp-display);font-weight:500;font-size:clamp(66px,calc(18 * var(--lp-vw)),94px);line-height:.9;color:var(--lp-blue);}
.lp-cal__time{margin:12px 0 0;font-family:var(--lp-body);font-style:italic;font-weight:500;font-size:clamp(19px,calc(5 * var(--lp-vw)),22px);color:var(--lp-text);}
.lp-venue{margin:clamp(34px,calc(8 * var(--lp-vw)),48px) auto 0;max-width:420px;}
.lp-venue__name{margin:8px 0 4px;font-family:var(--lp-display);font-weight:600;font-size:clamp(24px,calc(6.4 * var(--lp-vw)),30px);line-height:1.2;color:var(--lp-ink);}
.lp-links{margin-top:14px;}
.lp-countwrap{margin:clamp(36px,calc(8 * var(--lp-vw)),50px) auto 0;}
.lp-count{display:flex;justify-content:center;gap:clamp(10px,calc(3 * var(--lp-vw)),16px);margin-top:16px;}
.lp-count__cell{width:clamp(62px,calc(17 * var(--lp-vw)),78px);aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border-radius:50%;
  background:rgba(255,253,249,.85);outline:2.5px dotted var(--lp-dots);outline-offset:4px;}
.lp-count__n{font-family:var(--lp-display);font-weight:600;font-size:clamp(24px,calc(6.6 * var(--lp-vw)),31px);line-height:1;color:var(--lp-blue);font-variant-numeric:lining-nums tabular-nums;}
.lp-count__l{font:600 10.5px/1 var(--lp-sc);letter-spacing:.1em;color:var(--lp-soft);}
.lp-count__sep{display:none;}
.lp-count[aria-label^="It"] .lp-count__cell{width:auto;aspect-ratio:auto;padding:18px 32px;border-radius:999px;}

/* the letter */
.lp-letter__body{margin-top:20px;}
.lp-letter__p{margin:0 0 14px;font-family:var(--lp-body);font-style:italic;font-weight:500;font-size:clamp(18px,calc(4.8 * var(--lp-vw)),20px);line-height:1.4;color:var(--lp-text);white-space:pre-line;}
.lp-sign{margin-top:24px;font-size:clamp(32px,calc(8.6 * var(--lp-vw)),40px);line-height:1.2;}
/* the note: the plane scene's sky, edge to edge behind a sheet of writing paper */
.lp-sec--letter{padding:clamp(56px,calc(12 * var(--lp-vw)),88px) var(--lp-paper-x) clamp(64px,calc(14 * var(--lp-vw)),96px);}
.lp-paper .lp-sign{text-wrap:balance;white-space:pre-line;}
.lp-notesky{position:absolute;z-index:0;top:0;bottom:0;left:50%;width:calc(100 * var(--lp-vw));translate:-50% 0;overflow:hidden;pointer-events:none;
  -webkit-mask-image:linear-gradient(to bottom,transparent,#000 9%,#000 90%,transparent);mask-image:linear-gradient(to bottom,transparent,#000 9%,#000 90%,transparent);}
.lp-notesky__wash{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
/* the drifting clouds (CloudDrift): far ones small, pale and slow, near ones bigger, softer and quicker.
   Still, each rests where it starts; in motion each crosses the whole sky and comes round again. */
.lp-drift{position:absolute;left:calc(var(--ph) * 100%);top:var(--y);width:var(--w);height:auto;translate:-50% -50%;--t:150s;}
.lp-drift--0{opacity:.5;}
.lp-drift--1{opacity:.78;--t:95s;}
.lp-drift--2{opacity:.88;--t:58s;}
.lp-drift--flip{scale:-1 1;}
.lp-motion .lp-drift{left:0;translate:0 -50%;animation:lp-cross var(--t) linear calc(var(--ph) * var(--t) * -1) infinite;}
@keyframes lp-cross{from{transform:translateX(-100%)}to{transform:translateX(calc(100 * var(--lp-vw)))}}
/* and the sheets of paper float on it, rising and settling */
.lp-motion .lp-paper{animation:lp-float 7s ease-in-out infinite alternate;}
.lp-motion .lp-slot:nth-child(odd) .lp-paper{animation-duration:8.5s;animation-delay:-3s;}
@keyframes lp-float{from{translate:0 0}to{translate:0 -9px}}
.lp-sec--letter .lp-sec-planet{top:clamp(24px,calc(7 * var(--lp-vw)),44px);right:calc(var(--lp-paper-x) - 14px);}
/* what to wear through the reply card: the note's sky again, one wash edge to edge under all of them
   (fading in from the page's pale sky and back out before the ending), each section's clouds behind its card */
.lp-cloudland{position:relative;isolation:isolate;padding:clamp(40px,calc(9 * var(--lp-vw)),72px) 0 clamp(48px,calc(10 * var(--lp-vw)),80px);}
.lp-cloudland__wash{position:absolute;z-index:0;top:0;bottom:0;left:50%;width:calc(100 * var(--lp-vw));translate:-50% 0;overflow:hidden;pointer-events:none;background:#eef6fa;
  -webkit-mask-image:linear-gradient(to bottom,transparent,#000 clamp(80px,calc(14 * var(--lp-vw)),160px),#000 calc(100% - clamp(80px,calc(14 * var(--lp-vw)),160px)),transparent);
  mask-image:linear-gradient(to bottom,transparent,#000 clamp(80px,calc(14 * var(--lp-vw)),160px),#000 calc(100% - clamp(80px,calc(14 * var(--lp-vw)),160px)),transparent);}
.lp-cloudland__wash img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
.lp-cloudsky{position:absolute;z-index:0;top:calc(-1 * var(--up,0px));bottom:calc(-1 * var(--dn,0px));left:50%;width:calc(100 * var(--lp-vw));translate:-50% 0;pointer-events:none;}
.lp-cloudsky__in{position:absolute;left:0;right:0;top:var(--up,0px);bottom:var(--dn,0px);}
.lp-cloudland .lp-card{z-index:1;}
/* their cards: the note's sheet of writing paper (.lp-paper), a little wider, tilted each way in turn */
.lp-paper.lp-paper--sec{margin:0 var(--lp-paper-x);}
.lp-paper--sec{max-width:540px;padding:clamp(40px,calc(10 * var(--lp-vw)),56px) clamp(20px,calc(6 * var(--lp-vw)),44px) clamp(34px,calc(8 * var(--lp-vw)),48px);}
/* the notes tilt left, right, then sit straight, and again down the page; each tape leans against its note */
.lp-sec--letter .lp-paper,.lp-sec--registry .lp-paper{rotate:-1.4deg;}
.lp-sec--dress .lp-paper,.lp-sec--faqs .lp-paper,.lp-sec--portrait .lp-paper{rotate:1.4deg;}
.lp-sec--portrait .lp-paper__tape{rotate:-4deg;background:linear-gradient(rgba(255,255,255,.28),rgba(255,255,255,0)),rgba(170,195,212,.62);}
/* his photo's sheet: room above it for the stars off its corner */
.lp-sec--portrait{padding-top:clamp(24px,calc(6 * var(--lp-vw)),36px);}
.lp-sec--schedule .lp-paper,.lp-sec--rsvp .lp-paper{rotate:none;}
:is(.lp-sec--dress,.lp-sec--faqs) .lp-paper__tape{rotate:-4deg;}
:is(.lp-sec--schedule,.lp-sec--rsvp) .lp-paper__tape{rotate:-1.5deg;}
/* the tapes alternate down the page: the letter's orange (.lp-paper__tape), then dusty blue, orange, ... */
.lp-sec--dress .lp-paper__tape,.lp-sec--registry .lp-paper__tape,.lp-sec--rsvp .lp-paper__tape{background:linear-gradient(rgba(255,255,255,.28),rgba(255,255,255,0)),rgba(170,195,212,.62);}
/* the little prince waving, standing on the dress-code note's top edge (12 frames in one strip, waved
   back and forth; still, he holds his hand up mid-wave). The section leaves him room above the note. */
.lp-sec--dress{padding-top:clamp(72px,calc(19 * var(--lp-vw)),100px);}
.lp-waver{position:absolute;z-index:2;right:clamp(14px,calc(5 * var(--lp-vw)),30px);bottom:calc(100% - clamp(42px,calc(11 * var(--lp-vw)),52px));width:clamp(80px,calc(22 * var(--lp-vw)),112px);aspect-ratio:212/325;
  background-repeat:no-repeat;background-size:1200% 100%;background-position:45.4545% 0;pointer-events:none;filter:drop-shadow(0 5px 4px rgba(60,90,110,.16));}
.lp-motion .lp-waver{animation:lp-wave 1.5s steps(12,jump-none) infinite alternate;}
@keyframes lp-wave{from{background-position:0 0}to{background-position:100% 0}}
/* the first and last sections clouds fade with the wash, so none spill past the wash (their
   layer reaches well past the inner side, so the mask never cuts a cloud drifting over the next card) */
.lp-cloudland>.lp-slot:nth-child(2) .lp-cloudsky{--dn:calc(80 * var(--lp-vmax));-webkit-mask-image:linear-gradient(to bottom,transparent,#000 140px);mask-image:linear-gradient(to bottom,transparent,#000 140px);}
.lp-cloudland>.lp-slot:last-child .lp-cloudsky{--up:calc(80 * var(--lp-vmax));-webkit-mask-image:linear-gradient(to top,transparent,#000 120px);mask-image:linear-gradient(to top,transparent,#000 120px);}
.lp-cloudland>.lp-slot:nth-child(2):last-child .lp-cloudsky{--up:0px;--dn:0px;-webkit-mask-image:linear-gradient(to bottom,transparent,#000 140px,#000 calc(100% - 120px),transparent);mask-image:linear-gradient(to bottom,transparent,#000 140px,#000 calc(100% - 120px),transparent);}
.lp-paper{position:relative;z-index:1;max-width:460px;margin:0 auto;padding:clamp(40px,calc(10 * var(--lp-vw)),52px) clamp(22px,calc(6.4 * var(--lp-vw)),40px) clamp(30px,calc(8 * var(--lp-vw)),42px);text-align:center;
  rotate:-1.2deg;border-radius:3px 2px 4px 3px;
  background:
    radial-gradient(120% 90% at 50% 40%,transparent 60%,rgba(214,196,168,.22)),
    /* watercolour paper: cold-press tooth on the cream (assets.ts: paper), the plain cream until it loads */
    var(--lp-paper-img) 0 0/340px 340px,
    #fffcf5;
  box-shadow:0 1px 1px rgba(70,80,90,.08),0 2px 4px rgba(70,90,105,.1),0 18px 34px -10px rgba(52,86,108,.32);}
.lp-paper__tape{position:absolute;left:50%;top:-13px;width:104px;height:28px;translate:-50% 0;rotate:3deg;
  background:linear-gradient(rgba(255,255,255,.28),rgba(255,255,255,0)),rgba(232,178,150,.62);box-shadow:0 1px 2px rgba(120,80,60,.12);
  clip-path:polygon(0 0,100% 0,97% 18%,100% 36%,97% 54%,100% 72%,97% 88%,100% 100%,0 100%,3% 82%,0 64%,3% 46%,0 28%,3% 12%);}

/* what to wear */
.lp-palette{margin:clamp(26px,calc(6 * var(--lp-vw)),36px) auto 0;}
/* always one row: up to six stars, shrinking to share the sheet's width */
.lp-palette__stars{display:flex;justify-content:center;gap:clamp(6px,calc(2.4 * var(--lp-vw)),12px);margin-bottom:clamp(16px,calc(4 * var(--lp-vw)),22px);}
.lp-tstar{position:relative;display:block;flex:0 1 auto;min-width:0;width:clamp(48px,calc(13 * var(--lp-vw)),60px);aspect-ratio:1;}
.lp-tstar i{position:absolute;inset:0;background:var(--c);-webkit-mask:var(--lp-star-img) center/contain no-repeat;mask:var(--lp-star-img) center/contain no-repeat;}
.lp-tstar::after{content:"";position:absolute;inset:0;background:var(--lp-star-shade) center/contain no-repeat;}
.lp-palette__stars--edit,.lp-palette .lp-small[data-site-open]{cursor:pointer;}
.lp-palette__stars--edit .lp-tstar{transition:transform .25s ease;}
.lp-palette__stars--edit:hover .lp-tstar{transform:translateY(-2px) rotate(-6deg);}

/* the programme */
.lp-prog{position:relative;list-style:none;margin:0 auto;padding:0;max-width:420px;text-align:left;}
/* the line down the stars: drawn as a column of dots (a dotted border this thin didn't show on phones),
   one length per item, from its star to the next one, so it stops at the last star */
.lp-prog li:not(:last-child)::before{content:"";position:absolute;left:12px;top:14px;bottom:-14px;width:4px;
  background:radial-gradient(circle,var(--lp-dots) 1.35px,transparent 1.75px) center top / 4px 7px repeat-y;}
.lp-prog li{position:relative;display:grid;gap:2px;padding:0 0 26px 48px;}
.lp-prog li:last-child{padding-bottom:0;}
.lp-prog__star{position:absolute;left:0;top:-1px;width:28px;}
.lp-prog__time{font:600 13.5px/1.5 var(--lp-sc);letter-spacing:.14em;color:var(--lp-peach);}
.lp-prog__what{font-family:var(--lp-display);font-weight:600;font-size:clamp(20px,calc(5.4 * var(--lp-vw)),23px);line-height:1.25;color:var(--lp-ink);}
.lp-prog__note{margin:0;font:500 16.5px/1.4 var(--lp-body);color:var(--lp-soft);}

/* gifts, questions */
.lp-cash{margin:24px auto 0;max-width:440px;text-align:left;}
.lp-cash:focus{outline:none;}
/* the number to copy: its old-style figures (9, 7, 5 hang below the line) sat low in the pill, so it's lifted
   to as much room above as below (the pill is the shared gift card's, styled inline: hence !important) */
.lp-cash button{padding-bottom:5px !important;}
/* centred like the rest of the cards; balanced wrapping so an answer doesn't leave a word or two alone on its last line */
.lp-faqs{display:grid;max-width:480px;margin:0 auto;text-align:center;}
.lp-faq b,.lp-faq p{text-wrap:balance;}
.lp-faq{padding:18px 0;border-bottom:2.5px dotted rgba(239,192,170,.8);}
/* dotted lines only between the questions, none above the first or under the last */
.lp-faq:first-child{padding-top:6px;}
.lp-faq:last-child{border-bottom:0;padding-bottom:6px;}
.lp-faq b{display:block;margin-bottom:4px;font-family:var(--lp-display);font-weight:600;font-size:clamp(19px,calc(5 * var(--lp-vw)),22px);line-height:1.3;color:var(--lp-ink);}

/* the reply */
.lp-replywrap{container-type:inline-size;max-width:460px;margin:0 auto;}
.lp-reply{position:relative;text-align:center;}
.lp-reply__by{margin-bottom:18px;}
.lp-choices{display:grid;gap:10px;}
@container (min-width:400px){.lp-choices{grid-template-columns:1fr 1fr;}}
.lp-choice{display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;padding:0 16px;border:1px solid var(--lp-line);border-radius:999px;background:rgba(255,253,249,.8);
  font-family:var(--lp-body);font-style:italic;font-weight:500;font-size:19px;color:var(--lp-ink);cursor:pointer;transition:background .25s,border-color .25s;-webkit-tap-highlight-color:transparent;}
.lp-choice i{flex:none;width:14px;height:14px;border-radius:50%;border:1px solid var(--lp-blue);transition:background .25s,box-shadow .25s;}
.lp-choice:hover{border-color:var(--lp-blue);}
.lp-choice.is-on{background:#dfedf4;border-color:var(--lp-blue);}
.lp-choice.is-on i{background:var(--lp-blue);box-shadow:inset 0 0 0 2.5px #dfedf4;}
.lp-fields{display:grid;gap:20px;margin-top:24px;text-align:left;}
.lp-line{display:grid;gap:2px;}
.lp-line>span,.lp-line__label{font:600 13px/1.5 var(--lp-sc);letter-spacing:.14em;color:var(--lp-soft);}
.lp-field{width:100%;min-height:44px;padding:8px 2px;border:0;border-bottom:1px solid var(--lp-line);border-radius:0;background:transparent;
  font-family:var(--lp-body);font-weight:500;font-size:20px;line-height:1.35;color:var(--lp-ink);outline:none;-webkit-appearance:none;appearance:none;transition:border-color .25s;}
.lp-field:focus{border-bottom-color:var(--lp-blue);box-shadow:0 1px 0 var(--lp-blue);}
/* the site's bold blue focus outline (index.css :focus-visible, !important) is too hard for the
   card: its fields show their own softer focus instead */
.lp-root .lp-field:focus-visible{outline:none !important;}
/* the message: a soft rounded box, a gentle glow round it while they write */
textarea.lp-field{resize:vertical;min-height:88px;padding:10px 14px;border:1px solid rgba(169,198,209,.75);border-radius:14px;
  background:rgba(255,255,255,.55);font-size:18px;line-height:1.4;transition:border-color .25s,box-shadow .25s;}
/* the message box's resize handle (bottom right corner) in the theme's blue, not the browser's grey (Chrome, Edge, Safari) */
textarea.lp-field::-webkit-resizer{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M11 3 3 11M11 7.5 7.5 11' stroke='%236c91a3' stroke-width='1.5' stroke-linecap='round' fill='none'/%3E%3C/svg%3E") right 2px bottom 2px / 11px 11px no-repeat;}
textarea.lp-field:focus{border-color:rgba(108,145,163,.6);box-shadow:0 0 0 4px rgba(169,203,216,.28);}
.lp-field--box{border:1px solid #bcd3dc;border-radius:12px;padding:10px 14px;font-size:17px;line-height:1.5;background:rgba(255,253,249,.85);}
.lp-qlabel{display:block;margin-bottom:6px;}
.lp-count-pick .lp-line__label{display:block;}
.lp-counts{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;}
.lp-n{width:46px;height:46px;border-radius:50%;border:1px solid var(--lp-line);background:rgba(255,253,249,.8);display:inline-grid;place-items:center;padding:0;line-height:1;font-family:var(--lp-display);font-weight:600;font-size:19px;font-variant-numeric:lining-nums;color:var(--lp-ink);cursor:pointer;transition:background .2s,color .2s,border-color .2s;}
.lp-n.is-on{background:var(--lp-blue);border-color:var(--lp-blue);color:#fff;}
/* "More": a pill after 1-5, which opens a box to type the number of guests in */
.lp-n--more{width:auto;padding:0 18px;border-radius:999px;font:italic 500 17px/1 var(--lp-body);}
/* narrow phones: circles shrink a touch so 1-5 and "More" stay on one row */
.lp-counts{gap:clamp(5px,calc(1.6 * var(--lp-vw)),8px);}.lp-n{width:clamp(38px,calc(10.8 * var(--lp-vw)),46px);height:clamp(38px,calc(10.8 * var(--lp-vw)),46px);font-size:clamp(17px,calc(4.6 * var(--lp-vw)),19px);}.lp-n--more{width:auto;padding:0 clamp(11px,calc(3.2 * var(--lp-vw)),16px);font-size:clamp(15px,calc(4.1 * var(--lp-vw)),17px);}
.lp-count-type{margin-top:14px;}
.lp-count-type .lp-field{max-width:140px;}
.lp-count-type .lp-small{margin:4px 0 0;}
.lp-error{margin:0;font:500 15px/1.5 var(--lp-body);color:#a8473a;}
.lp-fields .lp-btn{width:100%;margin-top:4px;}
.lp-reply--done{padding:6px 0;}
.lp-reply__star{width:56px;margin:0 auto 8px;}
.lp-reply__thanks{margin:4px 0 8px;font-family:var(--lp-script);font-weight:400;font-size:clamp(48px,13cqw,62px);line-height:1.1;color:var(--lp-blue);}
.lp-reply--done .lp-btn{margin-top:20px;}

/* ---------- the moon and the rose */

/* ---------- the end */
/* tucked up under the last card (its sky fades in from clear, so it laps over the clouds' empty bottom without an edge) */
.lp-end{position:relative;overflow:hidden;margin-top:calc(-1 * clamp(24px,calc(6 * var(--lp-vw)),56px));padding:clamp(20px,calc(5 * var(--lp-vw)),40px) 22px 0;text-align:center;
  background:linear-gradient(180deg,rgba(230,241,247,0) 0%,#e4f0f6 22%,#d6e8f1 100%);}
.lp-end__sky{position:absolute;inset:0;pointer-events:none;}
.lp-tw{position:absolute;}
.lp-e1{left:12%;top:50%;width:22px;}.lp-e2{right:13%;top:56%;width:28px;}.lp-e3{left:24%;top:70%;width:15px;}.lp-e4{right:6%;top:7%;width:18px;}
.lp-end__cloud{position:absolute;width:clamp(150px,calc(40 * var(--lp-vw)),300px);}
.lp-end__cloud--l{left:-60px;bottom:16%;}
.lp-end__cloud--r{right:-70px;bottom:28%;}
.lp-end__words{position:relative;z-index:2;max-width:480px;margin:0 auto;}
.lp-end__line{margin:0 0 14px;font-size:clamp(42px,calc(11.4 * var(--lp-vw)),62px);line-height:1.12;text-wrap:balance;}
.lp-end__sign{margin-top:16px;color:var(--lp-peach);}
/* the moon's crest along the foot of the page, the rose on top (1812 x 931) */
.lp-moonflower{display:block;width:min(calc(100% + 44px),620px);height:auto;aspect-ratio:1812/931;margin:clamp(24px,calc(6 * var(--lp-vw)),40px) 0 0;position:relative;left:50%;translate:-50% 0;pointer-events:none;}
/* the credit sits in the middle of its band: 2px less above than below, as the line box has 2px more room over the letters than under the underline */
.lp-end__maker{position:relative;z-index:3;margin:0 -22px;padding:16px 16px 18px;background:rgba(255,253,249,.85);}
.lp-maker{margin:0;font:500 14px/1.6 var(--lp-body);color:var(--lp-soft);}

/* ---------- the opening */
/* Blank paper first; the prelude paints the sky onto it. */
.lp-cover{position:fixed;inset:0 max(0px,calc(50% - var(--lp-w) / 2));z-index:60;overflow:hidden;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent;background:#ecf4f8;}
/* the prompt under him, once he's in focus: soft gold, breathing; gone as soon as we fly through */
.lp-cover__go{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + clamp(28px,7svh,56px));z-index:5;margin:0 auto;width:max-content;max-width:calc(86 * var(--lp-vw));text-align:center;
  padding:9px 18px 8px calc(18px + .24em);border-radius:999px;background:rgba(255,253,249,.62);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);
  color:#a9822c;font:600 clamp(12px,calc(3.4 * var(--lp-vw)),14px)/1.2 var(--lp-sc);letter-spacing:.24em;pointer-events:none;}

/* the prelude: the wash, the soft yellow lights, the painted stars and the child on his moon, on
   depth layers (far: the wash, the lights and the small stars; mid; scene; near: the big stars) */
.lp-pre{position:absolute;inset:0;pointer-events:none;}
.lp-cam{position:absolute;inset:0;}
/* 8.svg's wash is very pale; deepened a little so it reads as the film's light blue */
.lp-pre__wash{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(2.1) brightness(.95) contrast(1.06);}
.lp-pre__blob{position:absolute;border-radius:50%;background:#f2d76a;filter:blur(6px);opacity:.8;}
.lp-pre__blob--1{left:16%;top:77%;width:clamp(26px,calc(7.4 * var(--lp-vw)),48px);aspect-ratio:1;}
.lp-pre__blob--2{left:56%;top:8%;width:clamp(18px,calc(5 * var(--lp-vw)),32px);aspect-ratio:1;}
.lp-pre__blob--3{left:5%;top:27%;width:clamp(12px,calc(3.4 * var(--lp-vw)),22px);aspect-ratio:1;filter:blur(4px);}
.lp-pre__blob--4{right:8%;top:67%;width:clamp(32px,calc(9 * var(--lp-vw)),58px);aspect-ratio:1;filter:blur(9px);}
.lp-pre__blob--5{left:40%;top:52%;width:clamp(12px,calc(3 * var(--lp-vw)),20px);aspect-ratio:1;filter:blur(4px);opacity:.6;}
/* small moons far off, out of focus (each sets its own softness --b and faintness --o) */
.lp-pre__moon{position:absolute;height:auto;filter:blur(var(--b));opacity:var(--o);}
.lp-boot .lp-pre__moon{opacity:0;animation:lp-fadein 1.4s ease var(--at) forwards;}
/* the painted stars (after 9.svg's), each drawing itself in a golden watercolour line the colour
   of its painted rim (no black line: 9.svg has none), with a lighter second pass that doesn't
   quite sit on the first */
.lp-sketch__dot{fill:#cfa646;fill-opacity:.75;opacity:0;}
.lp-sketch{position:absolute;z-index:3;display:block;aspect-ratio:1;pointer-events:none;}
.lp-sketch__fill{position:absolute;inset:0;width:100%;height:100%;}
.lp-sketch__line{position:absolute;inset:0;width:100%;height:100%;overflow:visible;}
.lp-sketch__line path{fill:none;stroke-linejoin:round;stroke-linecap:round;}
.lp-sketch__main{stroke:#cfa646;stroke-opacity:.72;stroke-width:calc(var(--sw,7) * .75);}
.lp-sketch__pass{stroke:#d6b052;stroke-opacity:.38;stroke-width:calc(var(--sw,7) * .5);}

/* the child on his moon (9.svg), each layer where the painting has it (% of its 621 × 873.4 box) */
.lp-child{position:absolute;aspect-ratio:621/873.4;}
.lp-child img,.lp-child__aura{position:absolute;display:block;height:auto;}
.lp-child__moon{left:0;top:31.96%;width:100%;}
.lp-child__dome{left:56.7%;top:23.63%;width:11.64%;}
.lp-child__kid{left:27.84%;top:0;width:37.22%;transform-origin:50% 100%;}
.lp-child__star{left:58.36%;top:8.22%;width:9.68%;}
.lp-child__spark--l{left:54.97%;top:8.57%;width:3.49%;}
.lp-child__spark--r{left:67.65%;top:10.05%;width:4.48%;}
/* the asteroid's soft blue aura, as in the film */
.lp-child__aura{left:-14%;top:24%;width:128%;aspect-ratio:1;border-radius:50%;
  background:radial-gradient(closest-side,rgba(132,184,220,.9) 0%,rgba(156,200,230,.62) 52%,rgba(184,216,238,.25) 76%,rgba(196,224,240,0) 100%);filter:blur(8px);}
.lp-child--cover{left:50%;top:57%;width:min(calc(64 * var(--lp-vw)),calc(50svh * .711),380px);translate:-50% -50%;}

/* ---------- motion */
@keyframes lp-rise{0%{opacity:0;transform:translateY(16px)}100%{opacity:1;transform:none}}
@keyframes lp-twinkle{0%,100%{opacity:.35;transform:scale(.78) rotate(0)}50%{opacity:1;transform:scale(1) rotate(14deg)}}
@keyframes lp-sway{0%,100%{rotate:-4deg}50%{rotate:4deg}}
@keyframes lp-drift{0%,100%{translate:0 0}50%{translate:14px -6px}}
@keyframes lp-bob{0%,100%{translate:0 0}50%{translate:0 -8px}}
@keyframes lp-pulse{0%,100%{opacity:.5}50%{opacity:1}}
@keyframes lp-glow{0%,100%{opacity:.55;scale:1}50%{opacity:.85;scale:1.06}}
@keyframes lp-out{0%{opacity:1}100%{opacity:0;visibility:hidden}}
@keyframes lp-spin{to{rotate:360deg}}
@keyframes lp-pop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}

/* The prelude, after the anniversary film's first seconds (times from the page opening):
     0.1s   a dot: the pen touches the paper
     0.45s  a star draws itself on the blank paper, slowly, the pen easing off at each point like
            a hand, then going round once more lightly; the yellow soaks in behind the line
     1.4s   a pale blue watercolour wash spreads out from behind it to fill the page
     1.65s  soft, out-of-focus yellow lights drift in
     2.05s  a second, smaller star sketches itself in at the top right
     2.45s+ more stars sketch themselves in, one after another, near and far, each one of the
            five painted stars
     2.9s   the camera pushes in: each depth layer grows at its own rate (parallax), and the near
            stars slide out of focus as they come towards us
     3.95s  the child on his moon comes out of the blur in the middle, in a soft blue aura; then
            the star in his hand glows, its sparkles twinkle, the moon turns slowly under him
   A tap and we fly on through to the invitation. */
@keyframes lp-ink{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
/* a hand's pace: easing into each of the five points and off again, never quite even */
@keyframes lp-hand{0%{stroke-dashoffset:1}15%{stroke-dashoffset:.82}19%{stroke-dashoffset:.8}34%{stroke-dashoffset:.62}39%{stroke-dashoffset:.6}53%{stroke-dashoffset:.41}57%{stroke-dashoffset:.39}73%{stroke-dashoffset:.21}77%{stroke-dashoffset:.19}92%{stroke-dashoffset:.03}100%{stroke-dashoffset:0}}
/* the yellow soaks out from the middle of the star, as wet paint does */
@keyframes lp-soak{from{clip-path:circle(0% at 50% 48%);opacity:.35}to{clip-path:circle(75% at 50% 48%);opacity:1}}
@keyframes lp-bleed{from{-webkit-mask-size:0% 0%;mask-size:0% 0%}to{-webkit-mask-size:520% 520%;mask-size:520% 520%}}
@keyframes lp-blob{0%{opacity:0;translate:0 26px;scale:.5}100%{opacity:var(--o,.8);translate:0 0;scale:1}}
@keyframes lp-fadein{from{opacity:0}to{opacity:var(--o,1)}}
.lp-boot .lp-sketch__dot{animation:lp-fadein .2s ease calc(var(--at) - .35s) forwards;}
.lp-boot .lp-sketch__line path{stroke-dasharray:1;stroke-dashoffset:1;}
.lp-boot .lp-sketch__main{animation:lp-hand var(--ink) ease-in-out var(--at) forwards;}
.lp-boot .lp-sketch__pass{animation:lp-ink calc(var(--ink) * .6) cubic-bezier(.3,.1,.5,1) calc(var(--at) + var(--ink) * .8) forwards;}
.lp-boot .lp-sketch__fill{clip-path:circle(0% at 50% 48%);opacity:.35;animation:lp-soak calc(var(--ink) * 1.3) cubic-bezier(.3,.2,.3,1) calc(var(--at) + var(--ink) * .3) forwards;}
.lp-boot .lp-pre__wash{-webkit-mask:radial-gradient(closest-side,#000 45%,rgba(0,0,0,.55) 70%,transparent 100%) 12% 44% / 0% 0% no-repeat;mask:radial-gradient(closest-side,#000 45%,rgba(0,0,0,.55) 70%,transparent 100%) 12% 44% / 0% 0% no-repeat;
  animation:lp-bleed 1.8s cubic-bezier(.3,.1,.3,1) 1.4s forwards;}
.lp-boot .lp-pre__blob{opacity:0;animation:lp-blob 1.25s cubic-bezier(.2,.7,.3,1) 1.65s forwards,lp-drift 8s ease-in-out 2.9s infinite;}
.lp-boot .lp-pre__blob--2{animation-delay:1.8s,3.05s;}
.lp-boot .lp-pre__blob--3{animation-delay:1.75s,3.1s;}
.lp-boot .lp-pre__blob--4{animation-delay:1.95s,3.2s;}
.lp-boot .lp-pre__blob--5{--o:.6;animation-delay:2.1s,3.3s;}
@keyframes lp-cam{to{scale:var(--zf)}}
@keyframes lp-defocus{to{filter:blur(var(--bl))}}
@keyframes lp-focus{from{opacity:0;filter:blur(14px);scale:.84}to{opacity:1;filter:blur(0);scale:1}}
@keyframes lp-through{
  0%{transform:scale(1) translate(0,0);filter:blur(0);animation-timing-function:cubic-bezier(.35,0,.55,1)}
  55%{transform:scale(1.6) translate(calc(3 * var(--lp-vw)),8svh);filter:blur(0);animation-timing-function:cubic-bezier(.55,0,.8,.45)}
  100%{transform:scale(3.4) translate(calc(4 * var(--lp-vw)),10svh);filter:blur(5px)}}
@keyframes lp-starglow{0%,100%{filter:drop-shadow(0 0 2px rgba(255,232,140,.5));scale:1}50%{filter:drop-shadow(0 0 9px rgba(255,226,120,.95));scale:1.07}}
@keyframes lp-lean{0%,100%{rotate:-.8deg}50%{rotate:.8deg}}
.lp-cam--far{--zf:1.08;}
.lp-cam--mid{--zf:1.26;--bl:1px;}
.lp-cam--scene{--zf:1.14;}
.lp-cam--near{--zf:1.42;--bl:5px;}
.lp-boot .lp-cam{animation:lp-cam 4.6s cubic-bezier(.45,0,.3,1) 2.9s forwards;will-change:scale;}
.lp-boot :is(.lp-cam--mid,.lp-cam--near){animation:lp-cam 4.6s cubic-bezier(.45,0,.3,1) 2.9s forwards,lp-defocus 3.5s ease-in 3.5s forwards;}
.lp-boot .lp-child--cover{opacity:0;animation:lp-focus 2s cubic-bezier(.25,.6,.3,1) 3.95s forwards;}
.lp-boot .lp-child--cover .lp-child__aura{animation:lp-glow 4s ease-in-out 5.9s infinite;}
.lp-boot .lp-child--cover .lp-child__star{animation:lp-starglow 2.8s ease-in-out 5.6s infinite;}
.lp-boot .lp-child--cover .lp-child__spark{opacity:.45;animation:lp-pulse 1.6s ease-in-out 5.6s infinite;}
.lp-boot .lp-child--cover .lp-child__spark--r{animation-delay:6.3s;}
.lp-boot .lp-child--cover .lp-child__kid{animation:lp-lean 5s ease-in-out 5.9s infinite;}
.lp-boot .lp-child--cover .lp-child__moon{animation:lp-spin 180s linear infinite;will-change:rotate;}
/* the tap: the camera zooms in and pans toward him (his face and the star in his hand, a little left
   of and above the middle), bringing him to the centre as it rushes in */
.lp-opening .lp-pre{transform-origin:50% 50%;animation:lp-through 1.7s .05s both;}
/* the moon turns, slowly: once every three minutes */
/* 5-6.4s: the plane. Him and the fox in the propeller plane (eight frames, the propeller turning)
   fly in from the right on the flight's sky, and the invitation's words come up around it one line
   after another. Then it waits for the guest: from here on their scroll runs it (--lp-p, 0 to 1 over
   the runway, set as they scroll). Scrolling on, the camera pans on: the plane and the words slide
   away to the left, the stars drift past (the near ones faster). */
.lp-scene3{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(4px,1.6svh,20px);
  padding:calc(env(safe-area-inset-top,0px) + 3svh) 14px calc(env(safe-area-inset-bottom,0px) + 7svh);text-align:center;pointer-events:none;visibility:hidden;
}
.lp-boot.lp-opening .lp-scene3{visibility:visible;}
.lp-scene3__words{display:flex;flex-direction:column;align-items:center;}
/* the words, in Cormorant Garamond like a printed storybook page: upright for the telling, italic
   for the warm lines, his name large in italic; old-style figures in the date; a soft glow of sky
   behind them where a cloud drifts past */
.lp-s3{margin:0;font-family:"Cormorant Garamond","Cormorant",Garamond,Georgia,serif;font-weight:500;line-height:1.3;letter-spacing:.005em;color:#3f5a6a;white-space:pre-line;text-wrap:balance;
  font-variant-numeric:oldstyle-nums;text-shadow:0 0 14px rgba(240,247,251,.85),0 0 3px rgba(240,247,251,.7);}
.lp-s3--intro{font-size:clamp(17px,calc(4.7 * var(--lp-vw)),22px);line-height:1.25;}
.lp-s3--join{margin-top:clamp(16px,2.4svh,24px);line-height:1.2;font-style:italic;font-size:clamp(14px,calc(3.8 * var(--lp-vw)),17px);color:#a8765c;}
/* his name (painted, with the card's) */
.lp-s3--name{margin:20px 0;padding:.06em .22em .1em;font-family:var(--lp-name);font-style:normal;font-weight:400;font-size:calc(clamp(60px,calc(18 * var(--lp-vw)),108px) * var(--lp-name-k,1));line-height:1;letter-spacing:0;
  color:transparent;text-shadow:none;filter:drop-shadow(0 0 10px rgba(240,247,251,.9));}
.lp-s3--when{font-size:clamp(15px,calc(4 * var(--lp-vw)),18px);font-weight:600;letter-spacing:.01em;}
.lp-s3--place{margin-top:2px;font-style:italic;font-size:clamp(15px,calc(4 * var(--lp-vw)),18px);color:#a8765c;}
/* the map button under the place: a soft pill on the sky, tappable even though the scene around it
   lets the scroll through */
.lp-s3__map{position:relative;margin-top:clamp(12px,2svh,18px);display:inline-flex;align-items:center;gap:5px;min-height:34px;padding:0 14px;border:1px solid rgba(86,120,138,.45);border-radius:999px;
  background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);box-shadow:0 4px 14px rgba(63,90,106,.12);
  font:600 14px/1 "Cormorant Garamond","Cormorant",Garamond,Georgia,serif;letter-spacing:.02em;color:#3f5a6a;text-decoration:none;pointer-events:auto;-webkit-tap-highlight-color:transparent;}
/* small to look at, but still a full fingertip to tap */
.lp-s3__map::after{content:"";position:absolute;inset:-5px -4px;}
/* the countdown under it, the card's own ("Until the big day", the dotted circles), a little smaller here */
.lp-s3__count{margin-top:clamp(14px,2.4svh,22px);}
.lp-s3__count .lp-count{margin-top:10px;gap:clamp(8px,calc(2.4 * var(--lp-vw)),14px);}
.lp-s3__count .lp-count__cell{width:clamp(52px,calc(13.5 * var(--lp-vw)),64px);background-color:rgba(255,255,255,.55);}
.lp-s3__count .lp-count__n{font-size:clamp(19px,calc(5.2 * var(--lp-vw)),24px);}
.lp-s3__count .lp-count__l{font-size:9.5px;}
.lp-s3__map:hover{background:rgba(255,255,255,.85);}
.lp-s3__map:focus-visible{outline:2px solid #56788a;outline-offset:3px;}
.lp-s3--see{margin-top:clamp(10px,1.8svh,18px);font-style:italic;font-size:clamp(21px,calc(6 * var(--lp-vw)),28px);color:#56788a;}
.lp-scene3__words>*{opacity:0;}
.lp-boot.lp-opening .lp-scene3__words>*{animation:lp-rise 1.1s cubic-bezier(.2,.7,.2,1) calc(5.7s + var(--i,0) * .14s) both;}
.lp-plane{position:relative;flex:none;width:min(calc(56 * var(--lp-vw)),26svh,380px);aspect-ratio:415/385;}
.lp-boot.lp-opening .lp-plane{animation:lp-plane-in 1.3s cubic-bezier(.2,.7,.3,1) 5s both;}
/* it flies in from the right (it faces left, nose and propeller first), climbing a little */
@keyframes lp-plane-in{from{translate:calc(110 * var(--lp-vw)) 16svh;rotate:8deg}to{translate:0 0;rotate:0deg}}
.lp-plane__img{display:block;width:100%;height:100%;background:var(--lp-plane-img) 0 0/800% 100% no-repeat;}
.lp-boot .lp-plane__img{animation:lp-flap .5s steps(8,jump-none) infinite,lp-hover 1.4s ease-in-out infinite alternate;}
/* scrolling on, the scene leaves diagonally, up and to the right: the words drift right as they go up,
   and the plane flies off up and to the right, faster than the page carries it */
.lp-reading .lp-scene3__words{transform:translateX(calc(var(--lp-p,0) * calc(35 * var(--lp-vw))));}
.lp-reading .lp-plane{transform:translate(calc(var(--lp-p,0) * calc(65 * var(--lp-vw))),calc(var(--lp-p,0) * -55svh)) rotate(calc(var(--lp-p,0) * -8deg));}
.lp-scene3__more{position:absolute;z-index:7;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);pointer-events:none;text-shadow:0 0 8px rgba(255,255,255,.9);display:flex;flex-direction:column;align-items:center;gap:2px;
  font:600 11px/1 var(--lp-sc);letter-spacing:.22em;padding-left:.22em;text-transform:uppercase;color:var(--lp-blue);opacity:0;}
.lp-boot.lp-opening .lp-scene3__more{animation:lp-fadein .8s ease 7.3s forwards;}
.lp-scene3__more svg{animation:lp-nudge 1.6s ease-in-out infinite;}
@keyframes lp-nudge{0%,100%{translate:0 0}50%{translate:0 4px}}
/* the plane scene's sky (from 4.6s, as the flock leaves): clouds stream past left to right on three
   depths, over and over, so the plane is flying through them; the near ones pass low in front of it.
   Scrolling on, each depth slides away at its own speed (the far ones least). */
.lp-sky3{position:absolute;inset:0;z-index:3;overflow:hidden;pointer-events:none;opacity:0;}
/* the near ones melt away at the foot of the scene, so its edge never shows against the pale sky below */
.lp-sky3--front{z-index:6;-webkit-mask:linear-gradient(to bottom,#000 62%,transparent 97%);mask:linear-gradient(to bottom,#000 62%,transparent 97%);}
.lp-boot.lp-opening .lp-sky3{animation:lp-fadein .9s ease 4.6s both;}
/* scrolling on, each depth goes up and right at its own speed as the scene leaves: the far ones lag
   behind, the near ones race ahead */
.lp-sky3__pan{position:absolute;inset:0;transform:translate(calc(var(--lp-p,0) * var(--drift)),calc(var(--lp-p,0) * var(--rise)));}
.lp-sky3__pan--deep{--rise:45svh;--drift:calc(8 * var(--lp-vw));}
.lp-sky3__pan--far{--rise:35svh;--drift:calc(18 * var(--lp-vw));}
.lp-sky3__pan--mid{--rise:15svh;--drift:calc(38 * var(--lp-vw));}
.lp-sky3__pan--near{--rise:-40svh;--drift:calc(80 * var(--lp-vw));}
.lp-sky3__c{position:absolute;right:100%;top:var(--y);width:var(--w);height:auto;margin-top:calc(var(--w) * -.32);opacity:var(--o);filter:blur(var(--b));}
.lp-sky3__c--flip{scale:-1 1;}
.lp-boot .lp-sky3__c{animation:lp-stream var(--d) linear calc(var(--d) * var(--ph) * -1) infinite;will-change:translate;}
/* left to right: the plane flies left, so the sky goes by the other way */
@keyframes lp-stream{to{translate:calc(calc(100 * var(--lp-vw)) + 100%) 0}}
/* Scrolling on (from the plane scene, the guest's scroll runs it): the plane scene is the page's first
   screen, so it goes up and out of the top as they scroll, drifting off to the right as it goes (it turns from a fixed cover into a block
   at the top of the page as the plane settles, at scroll 0, so nothing jumps), its depths each rising
   at their own speed (--lp-p, 0 to 1 over that first screen). Its sky fades to cloud-white at the
   bottom, and below it is more of that pale sky until the cloud wall comes up over it. Scrolling back
   up brings the plane back down. */
.lp-root{--lp-run:100svh;}
.lp-runway{position:relative;height:var(--lp-run);}
.lp-boot .lp-hero{position:absolute;width:1px;height:1px;min-height:0;padding:0;overflow:hidden;clip-path:inset(50%);}
.lp-opening .lp-cover{pointer-events:none;}
.lp-reading .lp-cover{position:absolute;inset:0 0 auto 0;height:var(--lp-run);}
/* once the plane scene is gone off the top, everything in it rests (!important: the opening's own rules,
   later and as specific, set its birds and the rest running, so without it they flapped on unseen) */
.lp-root[data-landed] .lp-cover *{animation-play-state:paused !important;}
/* and any part of the page well off the screen rests too (the template marks it: its drifting clouds,
   stars and floating paper picked up again before it comes back into view) */
.lp-root [data-lp-still] *{animation-play-state:paused !important;}
.lp-fog{position:absolute;left:0;right:0;bottom:0;z-index:3;height:24svh;pointer-events:none;opacity:0;
  background:linear-gradient(to bottom,rgba(237,243,248,0) 0%,rgba(237,243,248,.75) 55%,#edf3f8 100%);}
.lp-boot.lp-opening .lp-fog{animation:lp-fadein .9s ease 4.6s both;}
.lp-bank{position:absolute;z-index:59;left:0;right:0;top:100%;height:100svh;pointer-events:none;background:#edf3f8;}
.lp-boot .lp-main{padding-top:0;margin-top:calc(calc(17 * var(--lp-vmax)) - 44svh);}
/* the letter takes taps only once it's up (the script's flag: a frame late does no harm here) */
.lp-reading:not([data-covered]) .lp-main{pointer-events:none;}
/* the swap under the clouds, where the browser can't run it on the scroll itself (below): on the script's flag */
@supports not (animation-timeline: scroll()){
  .lp-root[data-covered] .lp-bank{opacity:0;}
  .lp-root[data-covered] .lp-scene3__more{visibility:hidden;}
  .lp-root[data-covered] .lp-main{z-index:61;}
  .lp-root[data-covered] .lp-scene3{visibility:hidden;}
  .lp-reading:not([data-covered]) .lp-main{opacity:0;}
  .lp-root[data-covered] .lp-cover{-webkit-mask-image:linear-gradient(to bottom,#000 75%,transparent);mask-image:linear-gradient(to bottom,#000 75%,transparent);}
}
/* Then, scrolling on, the cloud transition: a wall of clouds rises from the bottom of the screen
   (--lp-v, 0 to 1 over one screen of scrolling), covers it all (v about .45 to .55:
   its heart is a cloud-white fill), and carries on up and off the top, the invitation's cards there
   behind it. Two depths: the wall itself, some of it soft, and big blurred clouds in front of it
   rising faster. Scrolling back up runs it back down. */
.lp-veil{position:fixed;inset:0 max(0px,calc(50% - var(--lp-w) / 2));z-index:62;overflow:hidden;pointer-events:none;visibility:hidden;}
.lp-reading .lp-veil{visibility:visible;}
.lp-veil__layer{position:absolute;left:0;right:0;top:0;height:190svh;will-change:transform;
  transform:translateY(calc(var(--from) + var(--lp-v,0) * (var(--to) - var(--from))));}
/* (where the scroll drives it, it starts below the screen, as the script's v = 0 has it) */
/* Where the browser can, the scroll itself drives all of it, with no script: the plane scene leaving
   (over its screen of scrolling, 0 to 100svh), the clouds (from 30% to 52% of it: VEIL_FROM, VEIL_SPAN)
   and the swap under them, halfway, as they cover the screen. Only transform and opacity, with plain
   keyframes, so the browser runs them on the compositor, in step with the finger, even while the page
   is busy; z-index and visibility (and the script's flag, a frame or more behind on a phone) made the
   swap lag the scroll, so a quick scroll back up went by with no clouds, then cut to the plane. The
   letter sits above the plane scene the whole time, unseen until the swap; the plane scene and the
   pale sky under it fade out at the same moment, so the two never disagree in either direction.
   They start on data-sd, set two frames after the plane scene is reached, not with it: then the page has
   only just become scrollable (it's held still through the opening), and animations started on a scroll
   the browser isn't yet running itself stay on the page's own thread for good. (Until then the plane
   scene is as it is at the top of the page, which it is.) */
@supports (animation-timeline: scroll()){
  .lp-root[data-sd] :is(.lp-veil__layer,.lp-main,.lp-scene3,.lp-bank,.lp-cover){animation-timeline:scroll(root block);animation-range:0px 3000svh;animation-fill-mode:both;}
  .lp-root[data-sd] .lp-veil__layer--back{animation-name:lp-veil-back;animation-timing-function:linear;}
  .lp-root[data-sd] .lp-veil__layer--near{animation-name:lp-veil-near;animation-timing-function:linear;}
  .lp-root[data-sd] .lp-main{z-index:61;animation-name:lp-swap-in;}
  .lp-root[data-sd] :is(.lp-scene3,.lp-bank){animation-name:lp-swap-out;}
  /* "Scroll down" is still fading in (its own opacity), so it goes with a step of its scale instead */
  .lp-boot[data-sd] .lp-scene3__more{animation:lp-fadein .8s ease 7.3s forwards,lp-swap-gone linear both;animation-timeline:auto,scroll(root block);animation-range:normal,0px 3000svh;}
  .lp-root[data-sd] .lp-cover{animation-name:lp-swap-mask;}
  /* the plane scene going up and away: the words drift right, the plane climbs off, each depth of sky at its own speed */
  .lp-root[data-sd] :is(.lp-scene3__words,.lp-plane,.lp-sky3__pan){animation-timeline:scroll(root block);animation-range:0px 3000svh;animation-fill-mode:both;animation-timing-function:linear;animation-duration:auto;animation-delay:0s;animation-iteration-count:1;}
  .lp-root[data-sd] .lp-scene3__words{animation-name:lp-p-words;}
  .lp-boot[data-sd] .lp-plane{animation:lp-p-plane linear both;animation-timeline:scroll(root block);animation-range:0px 3000svh;}
  .lp-root[data-sd] .lp-sky3__pan--deep{animation-name:lp-p-deep;}
  .lp-root[data-sd] .lp-sky3__pan--far{animation-name:lp-p-far;}
  .lp-root[data-sd] .lp-sky3__pan--mid{animation-name:lp-p-mid;}
  .lp-root[data-sd] .lp-sky3__pan--near{animation-name:lp-p-near;}
  /* the flight's sky behind it: its own drift (still finishing) and the scroll's */
  .lp-boot[data-sd] .lp-fly__sky--far{animation:lp-skyrun 9.4s linear 1s both,lp-p-flyfar linear both;animation-timeline:auto,scroll(root block);animation-range:normal,0px 3000svh;}
  .lp-boot[data-sd] .lp-fly__sky--near{animation:lp-skyrun 9.4s linear 1s both,lp-p-flynear linear both;animation-timeline:auto,scroll(root block);animation-range:normal,0px 3000svh;}
  /* these follow the scroll, so they don't rest with the rest of the plane scene once it's gone */
  .lp-root[data-landed] .lp-cover :is(.lp-scene3,.lp-scene3__more,.lp-scene3__words,.lp-plane,.lp-sky3__pan,.lp-fly__sky){animation-play-state:running !important;}
}
/* (all on the one range, the whole page, 0 to 3000svh: so 30svh is 1%, 41svh, where the clouds cover the
   screen and the swap happens, 1.36667%, 52svh 1.73333%, and the plane scene's screen, 100svh, 3.33333%;
   after that, each holds still. On a range of its own an animation finished once the scroll went past it,
   and the browser took it off its fast path; coming back to it from far down the page, it waited on the
   page's thread to be put back, and a quick scroll up went by with no clouds.) */
@keyframes lp-veil-back{0%,1%{transform:translateY(100svh)}1.73333%,100%{transform:translateY(-205svh)}}
@keyframes lp-veil-near{0%,1%{transform:translateY(150svh)}1.73333%,100%{transform:translateY(-265svh)}}
@keyframes lp-swap-in{0%{opacity:0;animation-timing-function:step-end}1.36667%,100%{opacity:1}}
@keyframes lp-swap-out{0%{opacity:1;animation-timing-function:step-end}1.36667%,100%{opacity:0}}
@keyframes lp-swap-gone{0%{scale:1;animation-timing-function:step-end}1.36667%,100%{scale:0}}
@keyframes lp-swap-mask{0%{-webkit-mask-image:none;mask-image:none;animation-timing-function:step-end}1.36667%,100%{-webkit-mask-image:linear-gradient(to bottom,#000 75%,transparent);mask-image:linear-gradient(to bottom,#000 75%,transparent)}}
@keyframes lp-p-words{0%{transform:translateX(0)}3.33333%,100%{transform:translateX(calc(35 * var(--lp-vw)))}}
@keyframes lp-p-plane{0%{transform:translate(0,0) rotate(0deg)}3.33333%,100%{transform:translate(calc(65 * var(--lp-vw)),-55svh) rotate(-8deg)}}
@keyframes lp-p-deep{0%{transform:translate(0,0)}3.33333%,100%{transform:translate(calc(8 * var(--lp-vw)),45svh)}}
@keyframes lp-p-far{0%{transform:translate(0,0)}3.33333%,100%{transform:translate(calc(18 * var(--lp-vw)),35svh)}}
@keyframes lp-p-mid{0%{transform:translate(0,0)}3.33333%,100%{transform:translate(calc(38 * var(--lp-vw)),15svh)}}
@keyframes lp-p-near{0%{transform:translate(0,0)}3.33333%,100%{transform:translate(calc(80 * var(--lp-vw)),-40svh)}}
@keyframes lp-p-flyfar{0%{transform:translate(0,0)}3.33333%,100%{transform:translate(calc(8 * var(--lp-vw)),40svh)}}
@keyframes lp-p-flynear{0%{transform:translate(0,0)}3.33333%,100%{transform:translate(calc(20 * var(--lp-vw)),22svh)}}
/* (both end well clear of the top, so it can stay up after: hiding it and showing it again on the
   way back up made a phone redraw it, and the clouds blinked out) */
.lp-veil__layer--back{--from:100svh;--to:-205svh;}
.lp-veil__layer--near{--from:150svh;--to:-265svh;}
.lp-veil__fill{position:absolute;left:0;right:0;top:36svh;height:108svh;background:#edf3f8;}
.lp-veil__c{position:absolute;left:var(--x);top:var(--y);width:var(--w);height:auto;translate:-50% -50%;rotate:var(--r,0deg);opacity:var(--o,1);}
.lp-veil__c--flip{scale:-1 1;}
.lp-root[data-landed] .lp-main{transform:none;translate:none;}

/* ---------- the flight, after the tap (timings from the tap) */
/* a painted bird, its wings flapping: one wingbeat in fourteen frames (bird_frame_01-14), stepped
   through; it lifts a little on each downstroke */
.lp-bird{display:block;aspect-ratio:326/260;background:var(--lp-bird-img) 0 0/1400% 100% no-repeat;pointer-events:none;}
@keyframes lp-flap{from{background-position-x:0%}to{background-position-x:100%}}
@keyframes lp-beat{0%,100%{transform:translateY(0)}60%{transform:translateY(-6%)}}
/* 0-1.9s: the swoop. Birds streaked with speed stream up out of the lower foreground at the left
   and away to the upper right (his way), in front of everything, as the camera zooms in and pans
   toward him. Each sets off in its turn (--at) and crosses in its own time (--d, the nearer ones
   faster), from just off the left edge to just past the right; on the way it swoops: in low,
   skimming, then climbing steeply away (--rise), its body tilting up with the climb so the streak
   trails along its flight (steeper on a tall phone screen, where the climb is steeper). The nearest
   are softly out of focus (--b). */
.lp-swoop{position:absolute;inset:0;z-index:5;overflow:hidden;pointer-events:none;--climb:-26deg;}
.lp-swoop{--climb:-40deg;}
.lp-bird--swoop{position:absolute;right:100%;width:calc(clamp(170px,calc(56 * var(--lp-vw)),380px) * var(--s));aspect-ratio:415/260;background-image:var(--lp-bird-blur);filter:blur(var(--b));will-change:translate,transform;}
.lp-boot.lp-opening .lp-bird--swoop{animation:
  lp-flap var(--fl) steps(14,jump-none) var(--fd) infinite,
  lp-swoop-x var(--d) cubic-bezier(.3,.15,.7,.85) var(--at) both,
  lp-swoop-y var(--d) linear var(--at) both;}
@keyframes lp-swoop-x{from{translate:0 0}to{translate:calc(calc(100 * var(--lp-vw)) + 100%) 0}}
@keyframes lp-swoop-y{
  0%{transform:translateY(0) rotate(2deg);animation-timing-function:cubic-bezier(.3,.4,.6,1)}
  14%{transform:translateY(1.5svh) rotate(-10deg);animation-timing-function:cubic-bezier(.4,0,.7,.9)}
  100%{transform:translateY(var(--rise)) rotate(var(--climb))}}
/* 1-5s: the camera on him. It starts close (scaled up around where he flies to: 12.svg has him low
   and left in the picture), holds while he soars, then pulls back (2.4-4.2s) to show the flock
   around him; everything in the shot, the birds too, grows smaller with it. */
.lp-shot{position:absolute;inset:0;z-index:3;pointer-events:none;--W:min(calc(92 * var(--lp-vw)),62svh,600px);transform-origin:calc(calc(64 * var(--lp-vw)) - var(--W) * .2) calc(44svh + var(--W) * .2);}
.lp-boot.lp-opening .lp-shot{animation:lp-shot 4s 1s both;will-change:scale;}
/* 4.3-5.8s: the flock flies off to the upper right with him */
.lp-boot.lp-opening .lp-flock{animation:lp-flyoff 1.5s cubic-bezier(.5,0,.8,.5) 4.3s both;}
@keyframes lp-flyoff{to{transform:translate(calc(90 * var(--lp-vw)),-75svh)}}
@keyframes lp-shot{0%{scale:1.8;animation-timing-function:linear}35%{scale:1.7;animation-timing-function:cubic-bezier(.45,0,.3,1)}80%{scale:1}100%{scale:.97}}
/* the flock that flies with him (times from the sky opening, 1s after the tap): three already on the
   wing (they fade in), six gliding in from the left one after another, then all nine flying on with
   him until they all fly off together. Each has its own lane, size, wingbeat, glide and climb (set on the bird).
   Softly out of focus (a touch more while the camera is close), so he stays the one we watch. */
.lp-flock{position:absolute;inset:0;z-index:3;overflow:hidden;pointer-events:none;}
.lp-bird--flock{position:absolute;left:0;width:calc(clamp(104px,calc(34 * var(--lp-vw)),230px) * var(--s));translate:var(--x0) 0;rotate:var(--tilt);opacity:0;filter:blur(1.3px);will-change:translate;}
.lp-boot.lp-opening .lp-bird--flock{animation:
  lp-flap var(--fl) steps(14,jump-none) var(--fd) infinite,
  lp-beat var(--fl) ease-in-out var(--fd) infinite,
  lp-glide var(--gl) ease-in-out var(--fd) infinite alternate,
  lp-path calc(5.2s - var(--at)) var(--ease) calc(var(--at) + 1s) both,
  lp-fadein .5s ease 1s both;}
@keyframes lp-path{from{translate:var(--x0) 0}to{translate:var(--x1) var(--dy)}}
@keyframes lp-glide{from{rotate:calc(var(--tilt) - 3deg)}to{rotate:calc(var(--tilt) + 3deg)}}
/* 1-1.6s: the light blue sky opens over the push-through */
.lp-fly{position:absolute;inset:0;z-index:2;overflow:hidden;opacity:0;pointer-events:none;
  background:radial-gradient(130% 90% at 72% 16%,#eef6fa 0%,#d2e6f1 42%,#b2d2e6 100%);}
.lp-boot.lp-opening .lp-fly{animation:lp-fadein .6s ease 1s both;}
.lp-fly__wash{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.5;mix-blend-mode:multiply;}
/* the stars and the ringed planet drift down and left as he climbs up and right (near ones faster) */
.lp-fly__sky{position:absolute;inset:-14%;}
.lp-fly__sky--far{--sx:calc(-6 * var(--lp-vw));--sy:8svh;}
.lp-fly__sky--near{--sx:calc(-18 * var(--lp-vw));--sy:22svh;}
.lp-boot.lp-opening .lp-fly__sky{animation:lp-skyrun 9.4s linear 1s both;transform:translate(calc(var(--lp-p,0) * var(--drift,calc(0 * var(--lp-vw)))),calc(var(--lp-p,0) * var(--rise,0svh)));}
.lp-fly__sky--far{--rise:40svh;--drift:calc(8 * var(--lp-vw));}
.lp-fly__sky--near{--rise:22svh;--drift:calc(20 * var(--lp-vw));}
@keyframes lp-skyrun{from{translate:0 0}to{translate:var(--sx) var(--sy)}}
.lp-fly__star{position:absolute;height:auto;}
.lp-boot .lp-fly__star{animation:lp-twinkle 2.4s ease-in-out infinite;}
/* the ringed planet goes as the plane comes in, so it never crosses the words */
.lp-boot.lp-opening .lp-ringed{animation:lp-out .8s ease 5.1s both;}
.lp-ringed{position:absolute;left:70%;top:24%;width:clamp(46px,calc(13 * var(--lp-vw)),90px);aspect-ratio:1;rotate:-16deg;}
.lp-ringed img{position:absolute;inset:0;width:100%;height:100%;}
.lp-ringed__ring{position:absolute;left:-45%;top:12%;width:190%;height:76%;overflow:visible;}
.lp-ringed__ring path{fill:none;stroke:#e6c06f;stroke-opacity:.85;stroke-width:3.4;stroke-linecap:round;}
.lp-ringed__ring--back path{stroke-opacity:.5;}
/* 1-5.9s: he soars up out of the lower left into the close shot and settles (12.svg has him low and
   left, his birds up and right, so the picture sits right of centre), then flies off to the upper right */
.lp-fly__prince{position:absolute;z-index:4;left:50%;top:50%;opacity:0;width:min(calc(92 * var(--lp-vw)),62svh,600px);aspect-ratio:337/325;translate:-50% -50%;}
/* ...and once he has flown off, he's gone (nothing of him left at the corner behind the plane) */
/* (no will-change: with it, browsers drew him once at the flight's small start and stretched that, so he blurred) */
.lp-boot.lp-opening .lp-fly__prince{opacity:1;animation:lp-soar 4.4s 1s both,lp-out .3s ease 5.3s both;}
@keyframes lp-soar{
  0%{transform:translate(calc(-46 * var(--lp-vw)),62svh) scale(.8) rotate(-9deg);animation-timing-function:cubic-bezier(.2,.6,.35,1)}
  22%{transform:translate(calc(14 * var(--lp-vw)),-6svh) scale(1) rotate(-2deg);animation-timing-function:ease-in-out}
  74%{transform:translate(calc(17 * var(--lp-vw)),-10svh) scale(1.02) rotate(0deg);animation-timing-function:cubic-bezier(.45,0,.75,.5)}
  100%{transform:translate(calc(110 * var(--lp-vw)),-110svh) scale(1.15) rotate(5deg)}}
.lp-fly__img{display:block;width:100%;height:100%;background:var(--lp-fly-img) 0 0/1200% 100% no-repeat;}
@keyframes lp-hover{from{translate:0 0}to{translate:0 -5%}}
.lp-boot .lp-fly__img{animation:lp-flap 1s steps(12,jump-none) infinite,lp-hover 1.5s ease-in-out infinite alternate;}
.lp-boot .lp-cover__go{opacity:0;animation:lp-fadein 1.2s ease 6s forwards,lp-pulse 2.8s ease-in-out 7.2s infinite;}
.lp-boot.lp-opening .lp-cover__go{animation:lp-out .35s ease both;}
.lp-boot .lp-hero [data-h]{opacity:0;}
.lp-boot:is(.lp-opening,.lp-open) .lp-hero [data-h]{animation:lp-rise 1.1s cubic-bezier(.2,.7,.2,1) calc(9.6s + var(--i,0) * .12s) both;}
.lp-motion .lp-tw,.lp-motion .lp-hs,.lp-motion .lp-portrait__star{animation:lp-twinkle 3.6s ease-in-out infinite;}
.lp-motion .lp-c2,.lp-motion .lp-e2,.lp-motion .lp-hs--b,.lp-motion .lp-portrait__star--b{animation-delay:-1.2s;}
.lp-motion .lp-c3,.lp-motion .lp-e3{animation-delay:-2.1s;animation-duration:4.2s;}
.lp-motion .lp-c4,.lp-motion .lp-e4{animation-delay:-.7s;animation-duration:3s;}
.lp-motion .lp-c5{animation-delay:-2.8s;}
.lp-motion .lp-hang{animation:lp-sway 4.6s ease-in-out infinite;}
.lp-motion .lp-hc,.lp-motion .lp-sc-cloud,.lp-motion .lp-end__cloud{animation:lp-drift 9s ease-in-out infinite;}
.lp-motion .lp-hc--r,.lp-motion .lp-sc-cloud--r,.lp-motion .lp-end__cloud--r{animation-duration:11s;animation-delay:-4s;}
.lp-motion .lp-sec-planet{animation:lp-bob 6s ease-in-out infinite;}
.lp-motion .lp-reply--done .lp-reply__star{animation:lp-pop .8s cubic-bezier(.3,1.4,.5,1) both;}
@media (prefers-reduced-motion:reduce){.lp-root *{animation:none!important;transition:none!important;}}

/* the gallery card: the first card in a 4:3 frame */
.lp-gallery .lp-hero{min-height:0;aspect-ratio:4/3;padding:22px;}
.lp-gallery .lp-card--hero{min-height:0;height:100%;}
.lp-gallery .lp-hero__art{min-height:0;margin-top:-10px;}
.lp-gallery .lp-hero__words{padding-top:40px;}
.lp-gallery .lp-name{font-size:100px;}
.lp-gallery .lp-hero__img{object-position:34% 92%;-webkit-mask:linear-gradient(180deg,transparent 0%,#000 16%);mask:linear-gradient(180deg,transparent 0%,#000 16%);}

/* the builder: no screen-height first card */
.lp-editor .lp-hero{min-height:min(100svh,920px);}
.lp-editor .lp-card--hero{min-height:min(calc(100svh - 28px),892px);}
`;
