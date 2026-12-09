// Scrapbook's styles: one album page the whole way down, with Blender-rendered paper pieces
// (see Kit.tsx) and real pressed flowers. Colours and fonts are the palette/pairing's (CSS
// variables set by the template). The display font is the script accent and the names; the body
// font carries headings and text. Phones first.
//
// The piece engine (.sbk): each rendered piece is sized in real millimetres times --k (CSS px
// per mm, scaled from the container width). Its shadow (_sh), fill (_m mask the page colours) and
// light overlay (_lt) line up because every file was cropped from the same stage; KIT_META holds
// the boxes.

const KIT = "/event-templates/scrapbook/kit";

export const SB_CSS = `
.sb{position:relative;isolation:isolate;color:var(--sb-ink);font-family:var(--sb-body);min-height:100svh;overflow-x:clip;container-type:inline-size;-webkit-font-smoothing:antialiased;
  --cream:#fbf8f2;--pageEdge:color-mix(in srgb,var(--sb-ink) 10%,#000);
  background-color:var(--sb-bg);background-image:url(${KIT}/page.webp);background-size:300px;background-blend-mode:hard-light}
.sb *{box-sizing:border-box}
.sb p,.sb li{text-wrap:pretty}
.sb h1,.sb h2{text-wrap:balance}
.sb-cover,.sb-page,.sb-rsvp,.sb-foot{--k:clamp(1.85px,0.52cqw,3.05px)}
.sb-hand{margin:0;font-family:var(--sb-display);font-size:clamp(1.5rem,5.5cqw,2rem);line-height:1.1;color:var(--sb-ink)}
.sb-small{font-size:14px;color:var(--sb-text2)}

/* ---------- the rendered-piece engine ---------- */
.sbk{position:relative;width:calc(var(--bw)*var(--k)/10*var(--s,1));height:calc(var(--bh)*var(--k)/10*var(--s,1));transform:rotate(var(--tilt,0deg));
  --pad:calc(var(--bw)*var(--k)/10*var(--s,1)*0.052)}
.sbk__sh{position:absolute;left:calc(var(--bx)*var(--k)/-10*var(--s,1));top:calc(var(--by)*var(--k)/-10*var(--s,1));
  width:calc(var(--sw)*var(--k)/10*var(--s,1));height:calc(var(--shh)*var(--k)/10*var(--s,1));pointer-events:none}
.sbk__fill{position:absolute;inset:0;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}
.sbk__lt,.sbk__img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.sbk__photo{position:absolute;inset:var(--pad);overflow:hidden;background:#e9e2d4}
.sbk__photo .sb-print__img,.sbk__photo .sb-print__img img,.sbk__photo .photo-slot--empty{width:100%;height:100%}
.sbk__photo img{filter:saturate(.95) contrast(1.02) sepia(.05)}
.sb-collage>.sbk{position:absolute}
.sbk--corner{position:absolute;transform:translate(-50%,-50%) rotate(var(--tilt,0deg));z-index:3}
.sbk--tape{position:absolute;z-index:3;
  transform:translate(-50%,-50%) translate(calc(var(--bh)*var(--k)/10*var(--offx,0)),calc(var(--bh)*var(--k)/10*var(--offy,0))) rotate(var(--tilt,0deg))}
.sbk--clip{position:absolute;z-index:4}

/* washi patterns, filling the tape's torn shape (under its rendered light overlay) */
.sb-wash{background-color:color-mix(in srgb,var(--sb-ink) 15%,#efe4d2)}
.sb-wash--blush{background-color:color-mix(in srgb,var(--sb-ink) 22%,#efe4d2)}
.sb-wash--kraft{background-color:color-mix(in srgb,#8a5a33 70%,#efe4d2)}
.sb-wash--grid{background-image:
  repeating-linear-gradient(0deg,transparent 0 7px,color-mix(in srgb,var(--sb-ink) 28%,transparent) 7px 8px),
  repeating-linear-gradient(90deg,transparent 0 7px,color-mix(in srgb,var(--sb-ink) 28%,transparent) 7px 8px);
  background-color:color-mix(in srgb,var(--sb-ink) 7%,#efe6d6)}
.sb-wash--dots{background-image:radial-gradient(circle,color-mix(in srgb,var(--sb-ink) 50%,transparent) 1.4px,transparent 1.8px);
  background-size:9px 9px;background-color:#efe6d6}
.sb-wash--stripe{background-image:repeating-linear-gradient(90deg,color-mix(in srgb,var(--sb-ink) 30%,transparent) 0 4px,transparent 4px 10px);
  background-color:#efe6d6}

/* ---------- the cover (a full-screen intro; the rest opens on tap) ---------- */
.sb-cover{display:grid;gap:26px;max-width:1180px;min-height:100svh;align-content:center;margin:0 auto;padding:clamp(40px,7cqw,76px) 22px}
.sb-cover__hint{margin-top:14px;font-size:11px;font-weight:600;letter-spacing:.26em;text-transform:uppercase;color:var(--sb-text2);opacity:.75}
.sb-book--opening{animation:sb-open 1s cubic-bezier(.2,.8,.2,1) both}
@keyframes sb-open{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
.sb-cover__words{display:grid;justify-items:center;gap:14px;text-align:center}
.sb-names{margin:0;font-family:var(--sb-display);font-weight:400;font-size:clamp(3.8rem,19cqw,7.4rem);line-height:.92;color:var(--sb-ink)}
.sb-names__n{display:block;animation:sb-ink 1.2s cubic-bezier(.2,.8,.2,1) both}
.sb-names em{display:block;margin:.02em 0;font-style:normal;font-size:.46em;color:var(--sb-text2)}
@keyframes sb-ink{from{opacity:0;filter:blur(6px);transform:translateY(14px)}to{opacity:1;filter:none;transform:none}}
.sb-cover__line{margin:0;font-size:12px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:var(--sb-text2)}
.sb-in{animation:sb-rise .9s cubic-bezier(.2,.8,.2,1) both}
@keyframes sb-rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}

.sb-collage{position:relative}
.sb-collage--cover{width:min(100%,430px);margin:0 auto;aspect-ratio:1/1.04}
.sb-cover__p1{left:6%;top:4%;z-index:2}
.sb-cover__p2{right:2%;bottom:6%;z-index:1}
.sb-cover__mail{position:absolute;right:4%;top:0;z-index:3}
.sb-cover__fl{position:absolute;left:-5%;bottom:-1%;width:30%;z-index:5}
.sb-drop{animation:sb-drop 1.1s cubic-bezier(.2,.9,.25,1.05) both}
@keyframes sb-drop{from{opacity:0;transform:translateY(-34px) rotate(calc(var(--tilt,0deg) + 8deg)) scale(1.05)}to{opacity:1;transform:rotate(var(--tilt,0deg))}}

/* tickets (cover save-the-date + schedule): die-cut cardstock, a torn-off stub */
.sb-ticket{display:flex;align-items:stretch;max-width:100%;transform:rotate(var(--tilt,0deg));
  filter:drop-shadow(0 2px 2px rgba(50,22,10,.18)) drop-shadow(0 16px 20px rgba(50,22,10,.16))}
.sb-ticket__in{flex:1;min-width:0;position:relative;background:var(--cream);
  border:1px solid color-mix(in srgb,var(--sb-ink) 22%,transparent);border-right:0;border-radius:9px 0 0 9px}
.sb-ticket__main{display:grid;gap:5px;padding:15px clamp(16px,4cqw,24px);text-align:left}
.sb-ticket__stub{position:relative;display:grid;place-content:center;justify-items:center;gap:2px;flex:none;min-width:74px;padding:12px 16px;text-align:center;
  background:var(--sb-ink);color:var(--sb-bg);border-radius:0 9px 9px 0}
/* the perforation between main and stub */
.sb-ticket__stub::before{content:"";position:absolute;left:0;top:7px;bottom:7px;border-left:2px dashed color-mix(in srgb,var(--sb-bg) 55%,transparent)}
.sb-ticket__stub::after{content:"";position:absolute;left:-7px;top:-8px;bottom:-8px;width:14px;
  background:radial-gradient(circle 7px at 0 0,transparent 6px,var(--sb-ink) 6px) left/14px 14px repeat-y;
  -webkit-mask:radial-gradient(circle 7px at 0 50%,transparent 6.5px,#000 7px) left/14px 14px repeat-y;mask:radial-gradient(circle 7px at 0 50%,transparent 6.5px,#000 7px) left/14px 14px repeat-y;display:none}
.sb-ticket__k{overflow-wrap:anywhere;font-size:10.5px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:var(--sb-text2)}
.sb-ticket__d{font-size:clamp(1.3rem,5cqw,1.7rem);font-weight:600;letter-spacing:.07em;font-variant-numeric:tabular-nums}
.sb-ticket__no{font-size:9.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;opacity:.85}
.sb-ticket__day{font-size:2rem;line-height:1;font-weight:600}
.sb-ticket__time{font-size:1.1rem;line-height:1;font-weight:600;font-variant-numeric:tabular-nums}
.sb-cover__ticket{margin-top:6px}

/* countdown */
.sb-count{display:flex;gap:16px;justify-content:center;margin-top:2px}
.sb-count__cell{display:grid;justify-items:center}
.sb-count__n{font-family:var(--sb-body);font-size:clamp(1.5rem,5.5cqw,2rem);font-weight:500;line-height:1;font-variant-numeric:tabular-nums}
.sb-count__l{font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--sb-text2)}
.sb-count__sep{display:none}

.sb-btn{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 30px;margin-top:6px;border:1px solid var(--sb-ink);border-radius:999px;background:var(--sb-ink);color:var(--sb-bg);
  font-family:var(--sb-body);font-size:13px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;text-decoration:none;cursor:pointer;transition:background .3s,color .3s}
.sb-btn:hover{background:transparent;color:var(--sb-ink)}
.sb-btn--block{width:100%;margin-top:6px}

@container (min-width:900px){
  .sb-cover{grid-template-columns:1.02fr 1fr;align-items:center;gap:48px;padding-left:40px;padding-right:40px}
  .sb-cover__words{order:-1;justify-items:start;text-align:left}
  .sb-names em{margin-left:.5em}
  .sb-count{justify-content:flex-start}
  .sb-cover__ticket,.sb-cover__words .sb-btn{align-self:start}
}

/* ---------- pages ---------- */
.sb-page{max-width:1120px;margin:0 auto;padding:clamp(54px,9cqw,104px) 22px}
.sb-head{display:grid;justify-items:center;gap:2px;margin-bottom:clamp(30px,5cqw,48px);text-align:center}
.sb-head--left{justify-items:start;text-align:left}
.sb-head h2{margin:0;font-family:var(--sb-body);font-weight:500;font-size:clamp(2.1rem,8cqw,3.4rem);line-height:1;letter-spacing:-.01em}

/* prints as blocks (story, album) */
.sb-print{margin:0}
.sb-print .sb-print__img img,.sb-print__img img{display:block}

/* real pressed flowers */
.sb-flower{position:absolute;display:block;pointer-events:none;transform:rotate(var(--tilt,0deg));
  filter:drop-shadow(0 1px 1px rgba(60,40,20,.3)) drop-shadow(0 6px 8px rgba(60,40,20,.14))}

/* ---------- story ---------- */
.sb-story{display:grid;gap:30px}
.sb-collage--story{width:min(100%,430px);margin:0 auto;aspect-ratio:1/0.92}
.sb-story__p1{left:0;top:2%;z-index:2}
.sb-story__p2{right:0;bottom:2%;z-index:3}
.sb-story__fl{left:28%;bottom:-4%;width:36%;z-index:1}
.sb-story__text .sb-head{margin-bottom:18px}
.sb-letter{--tilt:.6deg}
.sb-letter__clip{left:13%;top:-30px}
.sb-sign{margin-top:8px;text-align:right}
@container (min-width:900px){.sb-story{grid-template-columns:1fr 1fr;align-items:center;gap:60px}}

.sb-people{margin:60px auto 0;text-align:center}
.sb-people ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:22px;margin:20px 0 0;padding:0;list-style:none}
.sb-people li{display:grid;justify-items:center;gap:2px}
.sb-people b{font-size:1.15rem;font-weight:600}
.sb-people span{font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--sb-text2)}
.sb-people__photo{width:84px;height:84px;margin-bottom:8px;overflow:hidden;border-radius:50%;border:4px solid var(--cream)}

/* ---------- a 9-slice paper sheet (deckle note / cardstock) ---------- */
/* the torn/cut edge is a border-image; the drop-shadow follows its real shape (not a box). */
.sb-sheet{position:relative;transform:rotate(var(--tilt,0deg));
  filter:drop-shadow(0 2px 2px rgba(50,22,10,.14)) drop-shadow(0 18px 24px rgba(50,22,10,.16))}
.sb-sheet__in{position:relative}
.sb-sheet--note{border:solid transparent;border-width:calc(52 * var(--k) / 7);
  border-image:url(${KIT}/note.webp) 52 fill / calc(52 * var(--k) / 7) round}
.sb-sheet--card{border:solid transparent;border-width:calc(44 * var(--k) / 7);
  border-image:url(${KIT}/card.webp) 44 fill / calc(44 * var(--k) / 7) round}
.sb-sheet__in{padding:clamp(14px,3.5cqw,30px) clamp(16px,4cqw,34px)}

.sb-letter>.sb-sheet__in{padding-top:clamp(34px,5.5cqw,50px)}
.sb-letter p{margin:0 0 14px;font-size:17px;line-height:1.8}
.sb-letter .sb-sign{font-family:var(--sb-display);font-size:1.7rem}

/* ---------- the day: tickets pinned down a thread ---------- */
.sb-day-wrap{position:relative;max-width:660px;margin:0 auto}
.sb-day{position:relative;display:grid;gap:20px;margin:0;padding:0;list-style:none}
.sb-day>li{position:relative}
.sb-day__label{font-size:1.2rem;font-weight:600}
.sb-day__desc{margin:3px 0 0;font-size:15px;line-height:1.6;color:var(--sb-text2)}
.sb-day__where{margin:3px 0 0;font-size:13px;letter-spacing:.04em;color:var(--sb-text2)}
.sb-day .sb-ticket{width:100%}
.sb-day .sb-ticket__stub{min-width:84px}
.sb-day__fl{right:-6%;top:-4%;width:120px;z-index:4}
.sb-adds{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin:22px 0 0}

/* ---------- the postcard ---------- */
.sb-postcard{max-width:820px;margin:0 auto}
.sb-postcard>.sb-sheet__in{display:grid;padding:clamp(6px,1.4cqw,12px)}
.sb-postcard__photo{aspect-ratio:4/3;overflow:hidden;background:#e9e2d4}
.sb-postcard__back{position:relative;padding:22px 20px 24px;
  background-image:repeating-linear-gradient(transparent 0 32px,color-mix(in srgb,var(--sb-ink) 14%,transparent) 32px 33px);background-position:0 54px}
.sb-postcard__stamp{position:absolute;right:14px;top:10px}
.sb-postcard__name{margin:0;padding-right:104px;font-size:clamp(1.5rem,5cqw,2rem);font-weight:600;line-height:1.1}
.sb-postcard__addr{margin:6px 0 0;padding-right:104px;font-size:16px;color:var(--sb-text2)}
.sb-postmark{position:absolute;right:46px;top:108px;display:grid;justify-items:center;gap:1px;width:120px;padding:7px 4px;border:1.5px solid color-mix(in srgb,var(--sb-ink) 55%,transparent);border-radius:50%;aspect-ratio:1;place-content:center;
  color:color-mix(in srgb,var(--sb-ink) 72%,transparent);transform:rotate(-13deg);pointer-events:none;text-align:center}
.sb-postmark span{font-size:8.5px;font-weight:700;letter-spacing:.12em}
.sb-postmark b{font-size:10px;font-weight:700;letter-spacing:.06em}
@container (min-width:860px){.sb-postcard>.sb-sheet__in{grid-template-columns:1.05fr 1fr}.sb-postcard__back{display:flex;flex-direction:column;justify-content:center;padding:34px 30px}}

/* the stamp piece */
.sb-stamp__in{position:absolute;inset:14%;overflow:hidden;display:grid;place-items:center;background:var(--sb-ink)}
.sb-stamp__in .sb-print__img,.sb-stamp__in .sb-print__img img{width:100%;height:100%;object-fit:cover}
.sb-stamp__in>span{color:var(--sb-bg);font-weight:700;font-size:14px;letter-spacing:.06em}
.sb-cover__stamp{display:inline-block}

/* ---------- travel & stay: index cards ---------- */
.sb-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(248px,1fr));gap:26px}
.sb-cards__cell{display:flex}
.sb-index{width:100%;--tilt:0deg}
.sb-index>.sb-sheet__in{display:grid;gap:5px;padding-top:clamp(22px,4cqw,30px)}
.sb-index .sb-hand{font-size:1.3rem}
.sb-index b{font-size:1.15rem;font-weight:600}
.sb-index p{margin:0;font-size:15px;line-height:1.7}
.sb-index__tape{position:absolute;left:50%;top:calc(-12px);transform:translateX(-50%);z-index:3}
.sb-link{display:inline-flex;align-items:center;min-height:40px;color:var(--sb-ink);font-weight:600;font-size:14px}

/* ---------- entourage ---------- */
.sb-ent{position:relative;max-width:820px;margin:0 auto}
.sb-ent__fl{left:-5%;top:-4%;width:120px;z-index:4}
.sb-ent__sheet{--tilt:.4deg}

/* ---------- the album ---------- */
.sb-album-wrap{position:relative}
.sb-album{display:grid;grid-template-columns:repeat(2,1fr);gap:30px 20px;align-items:start;justify-items:center}
.sb-album__cell{display:grid;place-items:center;width:100%}
.sb-album__cell:nth-child(even){margin-top:26px}
.sb-album__fl1{left:-4%;top:10%;width:110px;z-index:4}
.sb-album__fl2{right:-5%;bottom:4%;width:150px;z-index:4}
@container (min-width:860px){
  .sb-album{grid-template-columns:repeat(3,1fr);gap:48px 40px}
  .sb-album__cell:nth-child(even){margin-top:0}
  .sb-album__cell:nth-child(3n+2){margin-top:44px}
}

/* ---------- gifts: kraft tags on twine ---------- */
.sb-gifts{max-width:680px;margin:0 auto;text-align:center}
.sb-tags{display:flex;flex-wrap:wrap;justify-content:center;gap:16px 34px}
.sb-giftag{position:relative;display:inline-block;text-decoration:none;transition:transform .3s}
.sb-giftag:hover{transform:translateY(-3px)}
.sb-giftag__tag{--tilt:0deg}
.sb-giftag__txt{position:absolute;left:11%;right:11%;top:40%;bottom:11%;display:grid;place-items:center;text-align:center;
  color:#fbf4e8;font-family:var(--sb-body);font-weight:600;font-size:clamp(15px,2.2cqw,18px);line-height:1.3;letter-spacing:.01em;overflow-wrap:anywhere}
.sb-cash{max-width:520px;margin:30px auto 0;--tilt:-.4deg}

/* ---------- questions on a card ---------- */
.sb-notebook{max-width:720px;margin:0 auto}
.sb-notebook>.sb-sheet__in{padding:4px clamp(6px,3cqw,22px)}
.sb-notebook details{border-bottom:1px solid color-mix(in srgb,var(--sb-ink) 14%,transparent)}
.sb-notebook details:last-child{border-bottom:0}
.sb-notebook summary{display:flex;justify-content:space-between;gap:14px;min-height:56px;align-items:center;list-style:none;cursor:pointer;font-family:var(--sb-body);font-style:italic;font-weight:600;font-size:clamp(1.1rem,4cqw,1.3rem)}
.sb-notebook summary::-webkit-details-marker{display:none}
.sb-notebook summary .sb-faq__x{flex:none;font-family:var(--sb-body);font-size:22px;font-style:normal;font-weight:300;transition:transform .3s}
.sb-notebook details[open] summary .sb-faq__x{transform:rotate(45deg)}
.sb-notebook summary>:first-child{min-width:0;overflow-wrap:anywhere}
.sb-notebook p{margin:0 0 14px;font-size:16px;line-height:1.95;color:var(--sb-text2)}

/* ---------- rsvp ---------- */
.sb-rsvp{position:relative;max-width:540px;margin:0 auto}
.sb-rsvp__fl{right:-7%;top:-10%;width:22%;z-index:4}
.sb-rsvp__card{--tilt:-.6deg}
.sb-rsvp__clip{right:16%;top:-28px}
/* room for the clip at the top edge */
.sb-rsvp__card>.sb-sheet__in{padding-top:clamp(34px,5.5cqw,50px)}
.sb-rsvp__h{margin:2px 0 22px;font-family:var(--sb-body);font-weight:500;font-size:clamp(1.9rem,7cqw,2.6rem);line-height:1.05}
.sb-field{width:100%;min-height:50px;padding:12px 14px;border:1px solid color-mix(in srgb,var(--sb-ink) 30%,transparent);border-radius:6px;background:rgba(255,255,255,.6);color:var(--sb-ink);font-family:var(--sb-body)}
.sb-field:focus{outline:2px solid var(--sb-ink);outline-offset:1px}
.sb-choice{cursor:pointer;font-weight:600}
.sb-choice.is-on{background:var(--sb-ink);border-color:var(--sb-ink);color:var(--sb-bg)}

/* ---------- footer ---------- */
.sb-foot{padding:48px 22px 34px;text-align:center;background:var(--sb-ink);color:var(--sb-bg)}
.sb-foot .sb-hand{color:var(--sb-bg);opacity:.85}
.sb-foot__names{margin:4px 0 14px;font-family:var(--sb-display);font-size:clamp(2.2rem,8cqw,3.2rem);line-height:1}
.sb-foot__credit{margin:0;font-size:13px;opacity:.85}

/* ---------- reveals (shared/reveal.ts) ---------- */
.rv-on [data-reveal]{opacity:0;transform:translateY(22px) rotate(var(--tilt,0deg));transition:opacity .9s ease,transform 1s cubic-bezier(.2,.8,.2,1)}
.rv-on [data-reveal].is-in{opacity:1;transform:rotate(var(--tilt,0deg))}
.rv-on .sb-print[data-reveal]{transform:translateY(-28px) rotate(calc(var(--tilt,0deg) + 6deg)) scale(1.04)}
.rv-on .sb-print[data-reveal].is-in{transform:rotate(var(--tilt,0deg))}

/* photo placeholders (builder only) */
.photo-slot--empty{display:grid;place-items:center;width:100%;height:100%;min-height:120px;background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--sb-ink) 6%,#efe6d6) 0 12px,color-mix(in srgb,var(--sb-ink) 10%,#efe6d6) 12px 24px);color:var(--sb-text2)}
.photo-slot__label{display:grid;justify-items:center;gap:8px;font-size:13px;font-weight:600}

@media (prefers-reduced-motion:reduce){.sb *{animation:none!important;transition:none!important}}
`;
