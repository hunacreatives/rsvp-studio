// Last Save: one long walnut table seen from above, rendered in Blender, its light going from the
// 5 PM sunset (dinner) through dusk to night (the games). Every rendered piece sits at true scale
// (--ppm: pixels per metre of table) with its shadow; the words are UI on top, in a fine serif with
// a console mono for the small print. Phone layouts are container queries (the builder's preview
// is narrower than the window).
export const LAST_SAVE_CSS = `
.ls-root{
  --ink:#f1ebe1; --muted:rgba(241,235,225,.66); --line:rgba(241,235,225,.18); --red:#c43a43; --blue:#4a70c9;
  --ls-mono:"JetBrains Mono", ui-monospace, Menlo, monospace;
  container-type:inline-size; position:relative; background:#140e0b; color:var(--ink); font-family:var(--ls-sans);
  -webkit-font-smoothing:antialiased; overflow-x:clip;
}
.ls-root *{box-sizing:border-box}
.ls-root p,.ls-root h1,.ls-root h2,.ls-root dl,.ls-root dd,.ls-root ol{margin:0;padding:0}
.ls-page{--ppm:max(620px,80cqw);--tile:calc(.9 * var(--ppm));position:relative;z-index:0;overflow-x:clip}

/* the table: each section lays its light's tile over the one before, fading in over 480px, all
   aligned to the page (--top, set from the section's offset) so the grain runs on unbroken */
.ls-sec{position:relative}
.ls-sec::before{content:"";position:absolute;left:0;right:0;top:-480px;bottom:0;z-index:-1;pointer-events:none;
  background-image:var(--table);background-size:var(--tile);background-position:center calc(480px - var(--top,0px));
  -webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 480px);mask-image:linear-gradient(to bottom,transparent 0,#000 480px)}
.ls-sec:first-child::before{top:0;-webkit-mask-image:none;mask-image:none;background-position:center 0}
.ls-sunset{--table:url(/event-templates/lastsave/tile_sunset.webp?v=1)}
.ls-dusk{--table:url(/event-templates/lastsave/tile_dusk.webp?v=1)}
.ls-night{--table:url(/event-templates/lastsave/tile_night.webp?v=1)}

/* rendered pieces */
.ls-pc{position:absolute;left:calc(var(--x) + var(--ox) * var(--ppm));top:calc(var(--y) - var(--oy) * var(--ppm));pointer-events:none;user-select:none;-webkit-user-drag:none;max-width:none}

/* light */
.ls-wash{position:absolute;inset:0;pointer-events:none}
.ls-sunwash{background:linear-gradient(104deg,rgba(255,168,84,.22) 0%,rgba(255,150,80,.08) 38%,transparent 64%);mix-blend-mode:screen;
  -webkit-mask-image:linear-gradient(to bottom,#000 55%,transparent);mask-image:linear-gradient(to bottom,#000 55%,transparent)}
.ls-night > .ls-vig{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(8,5,3,.5),transparent 28%,transparent 72%,rgba(8,5,3,.5))}
.ls-teams > .ls-vig{top:-480px;-webkit-mask-image:linear-gradient(to bottom,transparent,#000 480px);mask-image:linear-gradient(to bottom,transparent,#000 480px)}
.ls-glow{position:absolute;width:calc(.62 * var(--ppm));aspect-ratio:1;left:calc(var(--x) - .31 * var(--ppm));top:calc(var(--y) - .31 * var(--ppm));
  background:radial-gradient(circle,rgba(255,158,70,.3) 0%,rgba(255,140,60,.12) 28%,transparent 62%);mix-blend-mode:screen;pointer-events:none}
.ls-motion .ls-glow{animation:ls-flicker 3.1s infinite}.ls-motion .ls-glow.b{animation-duration:2.6s;animation-delay:-.9s}
@keyframes ls-flicker{0%,100%{opacity:1;transform:scale(1)}18%{opacity:.86;transform:scale(.97)}31%{opacity:.97}47%{opacity:.82;transform:scale(1.02)}63%{opacity:1}79%{opacity:.9;transform:scale(.985)}}

/* type */
.ls-k{font-family:var(--ls-mono);font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:var(--muted)}
.ls-title{font-family:var(--ls-serif);font-weight:400;font-size:clamp(58px,7.6cqw,116px);line-height:.93;letter-spacing:-.015em;max-width:7.4em;text-wrap:balance;text-shadow:0 2px 40px rgba(0,0,0,.5)}
.ls-title em,.ls-h2 em{font-style:italic}
.ls-h2{font-family:var(--ls-serif);font-weight:400;font-size:clamp(40px,5cqw,64px);line-height:1;letter-spacing:-.01em;text-shadow:0 2px 30px rgba(0,0,0,.45)}
.ls-p{font-size:17px;line-height:1.6;max-width:30em;text-shadow:0 1px 14px rgba(0,0,0,.5)}
.ls-small{font-size:14px;line-height:1.6;color:var(--muted)}
.ls-col{position:relative;width:min(560px,100%);margin:0 auto}

/* 1. the load screen, at sunset */
.ls-hero{height:var(--hero-h,max(680px,100svh))}
.ls-hero .ls-ui{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;text-align:center;padding:14% 24px 5%}
.ls-hero .ls-k{margin-bottom:28px}
.ls-files{list-style:none;margin:clamp(36px,5%,60px) 0 0;width:min(440px,100%);display:grid;gap:10px;text-align:left}
.ls-file{position:relative;display:grid;grid-template-columns:44px 1fr auto;gap:3px 14px;align-items:center;padding:15px 18px 17px;border-radius:12px;
  font-family:var(--ls-mono);border:1px solid var(--line);background:rgba(18,11,7,.44);-webkit-backdrop-filter:blur(10px) saturate(1.1);backdrop-filter:blur(10px) saturate(1.1)}
.ls-file.is-on{border-color:rgba(241,235,225,.5)}
.ls-file.is-on::before{content:"";position:absolute;left:-20px;top:50%;border-style:solid;border-width:6px 0 6px 9px;border-color:transparent transparent transparent var(--ink);transform:translateY(-50%)}
.ls-file__no{font-size:21px}.ls-file__main{display:grid;gap:3px;min-width:0}.ls-file__main b{font-family:var(--ls-sans);font-weight:600;font-size:16px}
.ls-file__main span{font-size:11.5px;color:var(--muted);letter-spacing:.04em}
.ls-file__lv{font-size:11px;letter-spacing:.14em;color:var(--muted);align-self:start;padding-top:3px}
.ls-file__bar{grid-column:2/3;height:2px;background:var(--line);margin-top:9px;border-radius:2px;overflow:hidden}.ls-file__bar i{display:block;height:100%;width:100%;background:var(--ink)}
.ls-file__state{grid-column:3;align-self:end;justify-self:end;font-size:10px;line-height:1;letter-spacing:.18em;text-transform:uppercase;color:var(--muted)}
.ls-file.is-empty{border-style:dashed;background:rgba(18,11,7,.26);opacity:.72}
.ls-file.is-empty .ls-file__main b{font-family:var(--ls-mono);font-weight:400;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--muted)}
.ls-cue{margin-top:auto;display:grid;justify-items:center;gap:12px;font-family:var(--ls-mono);font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:var(--muted);text-decoration:none;padding:8px 16px;background:none;border:0;cursor:pointer}
.ls-cue i{display:block;width:1px;height:44px;background:linear-gradient(var(--ink),transparent);transform-origin:top}
.ls-motion .ls-cue i{animation:ls-cue 2.2s cubic-bezier(.6,0,.3,1) infinite}
@keyframes ls-cue{0%{transform:scaleY(0);opacity:1}55%{transform:scaleY(1);opacity:1}100%{transform:scaleY(1);opacity:0}}
/* the hero waits for the intro: it settles in, and the save bar fills, once the screen opens */
.ls-motion.ls-waiting .ls-hero .ls-ui{visibility:hidden}
.ls-motion.ls-ready .ls-hero .ls-ui > *{animation:ls-rise .9s cubic-bezier(.2,.7,.2,1) both}
.ls-motion.ls-ready .ls-hero .ls-ui > :nth-child(2){animation-delay:.08s}.ls-motion.ls-ready .ls-hero .ls-ui > :nth-child(3){animation-delay:.2s}.ls-motion.ls-ready .ls-hero .ls-ui > :nth-child(4){animation-delay:.5s}
.ls-motion.ls-ready .ls-file__bar i{animation:ls-fill 1.9s cubic-bezier(.45,.05,.3,1) .9s both}
@keyframes ls-rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes ls-fill{from{width:0}to{width:100%}}

/* 2. the details, at dusk */
.ls-details{padding:18vh 24px 20vh}
.ls-legs{margin-top:26px;display:grid}
.ls-leg{display:grid;grid-template-columns:44px 1fr auto;gap:6px 14px;align-items:baseline;padding:24px 0;border-top:1px solid var(--line)}
.ls-leg:last-child{border-bottom:1px solid var(--line)}
.ls-leg__n,.ls-leg__t{font-family:var(--ls-mono);font-size:13px;letter-spacing:.12em;color:var(--muted)}
.ls-leg .ls-h2{font-size:clamp(34px,4cqw,46px)}
.ls-leg .ls-p{grid-column:2;font-size:16px;color:var(--muted)}
.ls-venue{margin-top:44px;display:grid;gap:4px;justify-items:center;text-align:center}
.ls-venue__name{font-family:var(--ls-serif);font-weight:400;font-size:30px;line-height:1.1}

/* 3. teams */
.ls-teams{padding:calc(.36 * var(--ppm) + 60px) 24px 16vh;text-align:center}
.ls-teams .ls-col{display:grid;justify-items:center;gap:20px}
.ls-vs{font-size:clamp(64px,9cqw,120px);line-height:.92}
.ls-vs .r{color:var(--red)}.ls-vs .b{color:var(--blue)}.ls-vs em{font-size:.4em;color:var(--muted);vertical-align:.32em;padding:0 .14em}

/* 4. prizes */
.ls-prizes{padding:16vh 24px 18vh}
.ls-prizes .ls-col{margin-left:max(24px,calc(50% - 40px));width:min(520px,calc(100% - 48px))}
.ls-prizelist{margin-top:26px;display:grid}
.ls-prizelist > div{display:grid;gap:8px;padding:22px 0;border-top:1px solid var(--line)}.ls-prizelist > div:last-child{border-bottom:1px solid var(--line)}
.ls-prizelist dt{font-family:var(--ls-mono);font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--muted)}
.ls-prizelist dd{font-family:var(--ls-serif);font-size:clamp(24px,2.6cqw,30px);line-height:1.2}

/* gifts / FAQs, when a host adds them: plain words on the night table */
.ls-extra{padding:12vh 24px}
.ls-faq{display:grid;gap:6px;padding:18px 0;border-top:1px solid var(--line)}.ls-faq:last-child{border-bottom:1px solid var(--line)}
.ls-faq b{font-weight:600;font-size:16px}.ls-faq span{color:var(--muted);font-size:15.5px;line-height:1.6}
.ls-links{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}

/* 5. the reply, under the wheel */
.ls-rsvp{padding:40px 24px 14vh}
.ls-wheelbox{position:relative;height:calc(.62 * var(--ppm))}
.ls-wheel{position:absolute;inset:0}
.ls-wheel__rotor{position:absolute;left:calc(50% - .185 * var(--ppm));top:calc(50% - .185 * var(--ppm));max-width:none;will-change:transform}
.ls-wheel__ball{position:absolute;max-width:none;left:calc(50% + (var(--bx,0) + var(--ox)) * var(--ppm));top:calc(50% - (var(--by,0) + var(--oy)) * var(--ppm))}
.ls-form{display:grid;gap:8px;margin-top:22px}
.ls-form label{font-family:var(--ls-mono);font-size:11.5px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);margin-top:12px}
.ls-field{width:100%;font:inherit;font-size:16px;color:var(--ink);background:rgba(18,11,7,.5);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid var(--line);border-radius:10px;padding:13px 14px;outline:none}
.ls-field:focus{border-color:rgba(241,235,225,.6)}
textarea.ls-field{resize:vertical;min-height:84px}
.ls-pills{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ls-pill{appearance:none;cursor:pointer;min-height:50px;border-radius:10px;border:1px solid var(--line);background:rgba(18,11,7,.4);color:var(--ink);font:inherit;font-size:16px;font-weight:500}
.ls-pill.is-on{background:var(--ink);color:#140e0b;border-color:var(--ink)}
.ls-seats{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;padding:10px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.ls-seats__ctrl{display:flex;align-items:center;gap:14px;font-family:var(--ls-mono)}
.ls-seats__ctrl button{appearance:none;cursor:pointer;width:38px;height:38px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink);font-size:18px;line-height:1}
.ls-seats__ctrl button:disabled{opacity:.35;cursor:default}
.ls-error{color:#ff9a8f;font-size:14.5px;margin-top:6px}
.ls-btn{appearance:none;border:1px solid var(--ink);background:var(--ink);color:#140e0b;border-radius:999px;min-height:52px;padding:0 28px;font-family:var(--ls-mono);font-size:12.5px;letter-spacing:.2em;text-transform:uppercase;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
.ls-btn:disabled{opacity:.55;cursor:default}
.ls-btn--line{background:transparent;color:var(--ink);border-color:var(--line)}
.ls-form .ls-btn{margin-top:18px;width:100%}
.ls-result{display:grid;justify-items:center;text-align:center;gap:12px;margin-top:10px}
.ls-motion .ls-result{animation:ls-rise .7s cubic-bezier(.2,.7,.2,1) both}
.ls-team{font-family:var(--ls-serif);font-weight:400;font-size:clamp(64px,9cqw,104px);line-height:.92;letter-spacing:-.015em}
.ls-maker{margin-top:56px;text-align:center;font-size:12.5px;color:var(--muted)}

/* desktop placements (origins: % of the section, or metres of table) */
.ls-p-setL{--x:calc(.13 * var(--ppm));--y:60%}
.ls-p-setR{--x:calc(100% - .13 * var(--ppm));--y:30%}
.ls-p-off1{--x:calc(50% - .43 * var(--ppm));--y:15%}.ls-p-off2{--x:calc(50% - .345 * var(--ppm));--y:calc(15% + .075 * var(--ppm))}
.ls-p-pre{--x:calc(50% + .5 * var(--ppm));--y:38%}
.ls-p-teams{--x:50%;--y:calc(.17 * var(--ppm) + 30px)}
.ls-p-prizes{--x:calc(50% - .5 * var(--ppm));--y:42%}
.ls-p-v1{--x:calc(50% - .42 * var(--ppm));--y:calc(.42 * var(--ppm))}.ls-p-v2{--x:calc(50% + .43 * var(--ppm));--y:calc(.2 * var(--ppm))}

/* the gallery card: the load screen alone */
.ls-gallery .ls-hero{--hero-h:825px}

@container (max-width:600px){
  .ls-p-setL{--x:calc(-.05 * var(--ppm));--y:4%}
  .ls-p-setR{--x:calc(100% - .015 * var(--ppm));--y:89%}
  .ls-p-off1{--x:76%;--y:7%}.ls-p-off2{--x:calc(76% + .085 * var(--ppm));--y:calc(7% + .07 * var(--ppm))}
  .ls-hero .ls-ui{padding-top:25%}
  .ls-details{padding-top:calc(.3 * var(--ppm) + 40px)}
  .ls-p-pre{--x:34%;--y:calc(.15 * var(--ppm) + 20px)}
  .ls-prizes{padding-top:calc(.5 * var(--ppm) + 20px)}
  .ls-prizes .ls-col{margin:0 auto;width:100%}
  .ls-p-prizes{--x:calc(50% - .112 * var(--ppm));--y:calc(.2 * var(--ppm) + 20px)}
  .ls-p-v1{--x:9%;--y:calc(.06 * var(--ppm))}.ls-p-v2{--x:90%;--y:calc(.6 * var(--ppm))}
  .ls-file{grid-template-columns:36px 1fr auto;padding:13px 14px 15px}.ls-file.is-on::before{left:-15px}
}

/* ---- the intro: a console's start screen, then load the file ---- */
.ls-intro{position:fixed;inset:0;z-index:60;display:grid;place-items:center;color:var(--ink);font-family:var(--ls-mono);cursor:pointer;-webkit-tap-highlight-color:transparent}
.ls-intro .half{position:absolute;left:0;right:0;height:50.5%;background:#0b0908;transition:transform .95s cubic-bezier(.7,0,.2,1)}
.ls-intro .half.t{top:0}.ls-intro .half.b{bottom:0}
.ls-intro.open .half.t{transform:translateY(-101%)}.ls-intro.open .half.b{transform:translateY(101%)}
.ls-intro .stage{position:relative;display:grid;place-items:center;width:min(440px,calc(100% - 48px));transition:opacity .35s ease}
.ls-intro.open .stage{opacity:0}
.ls-in-start{font-size:13px;letter-spacing:.32em;text-transform:uppercase;animation:ls-blink 1.15s steps(1) infinite;transition:opacity .2s}
@keyframes ls-blink{50%{opacity:0}}
.ls-in-files{position:absolute;width:100%;display:grid;gap:10px;opacity:0;transform:translateY(8px);transition:opacity .3s ease,transform .4s ease;pointer-events:none}
.ls-intro.s1 .ls-in-start{opacity:0;animation:none}
.ls-intro.s1 .ls-in-files{opacity:1;transform:none}
.ls-in-file{position:relative;display:grid;grid-template-columns:44px 1fr auto;gap:3px 14px;align-items:center;height:64px;padding:0 18px;border:1px solid rgba(241,235,225,.16);border-radius:12px;transition:border-color .2s,background .2s}
.ls-in-file .no{font-size:21px}.ls-in-file b{font-family:var(--ls-sans);font-weight:600;font-size:16px}.ls-in-file .sub{display:block;font-size:11.5px;color:var(--muted);letter-spacing:.04em;margin-top:3px}
.ls-in-file.empty{border-style:dashed}.ls-in-file.empty b{font-family:var(--ls-mono);font-weight:400;font-size:12px;letter-spacing:.2em;color:var(--muted)}
.ls-in-cursor{position:absolute;left:-22px;top:26px;border-style:solid;border-width:6px 0 6px 9px;border-color:transparent transparent transparent var(--ink);transform:translateY(74px);transition:transform .28s cubic-bezier(.3,.7,.3,1)}
.ls-intro.s2 .ls-in-cursor{transform:none}
.ls-intro.s3 .ls-in-file.on{border-color:rgba(241,235,225,.7);background:rgba(241,235,225,.06);animation:ls-pick .32s ease 1}
@keyframes ls-pick{40%{background:rgba(241,235,225,.18)}}
.ls-in-load{display:flex;align-items:center;gap:14px;margin-top:14px;font-size:10.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted);opacity:0;transition:opacity .25s}
.ls-intro.s3 .ls-in-load{opacity:1}
.ls-in-load .b{flex:1;height:2px;background:rgba(241,235,225,.16);border-radius:2px;overflow:hidden}.ls-in-load .b i{display:block;height:100%;width:0;background:var(--ink)}
.ls-intro.s3 .ls-in-load .b i{width:100%;transition:width 1.25s cubic-bezier(.45,.05,.3,1) .1s}
.ls-in-skip{position:absolute;top:max(16px,env(safe-area-inset-top));right:16px;appearance:none;border:0;background:none;color:var(--muted);font:11px var(--ls-mono);letter-spacing:.2em;text-transform:uppercase;padding:10px;cursor:pointer;transition:opacity .3s}
.ls-intro.open .ls-in-skip{opacity:0}
`;
