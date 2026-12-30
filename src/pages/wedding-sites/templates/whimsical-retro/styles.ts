// Whimsical Retro's stylesheet. Sizes go by the page's own width (container units), so the builder's scaled
// preview matches the published page. The opening screen sits outside that container and goes by the
// window. Each band sets --band (its colour), --on (its text) and --acc / --acc2 (flowers, ribbons).

const svg = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const WAVE = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 24" preserveAspectRatio="none"><path d="M0 24V20C22 20 38 1 60 1S98 20 120 20V24Z"/></svg>`);

/** A scalloped edge all round: a row of circles behind a plain middle. */
const scallop = (r: string) =>
  `--r:${r};-webkit-mask:linear-gradient(#000 0 0) center/calc(100% - 1.3*var(--r)) calc(100% - 1.3*var(--r)) no-repeat,radial-gradient(farthest-side,#000 97%,#0000) 0 0/calc(2*var(--r)) calc(2*var(--r)) round;mask:linear-gradient(#000 0 0) center/calc(100% - 1.3*var(--r)) calc(100% - 1.3*var(--r)) no-repeat,radial-gradient(farthest-side,#000 97%,#0000) 0 0/calc(2*var(--r)) calc(2*var(--r)) round;`;

export const WHIMSICAL_RETRO_CSS = `
.sq-root { position: relative; background: var(--sq-paper); color: var(--sq-ink); font-family: var(--sq-sans); }
.sq { container: sq / inline-size; position: relative; overflow: hidden; overflow: clip; font-size: 17px; line-height: 1.55; -webkit-font-smoothing: antialiased; }
.sq *, .sq-open * { box-sizing: border-box; }
.sq p, .sq h1, .sq h2, .sq h3, .sq ul, .sq figure { margin: 0; padding: 0; }
.sq ul { list-style: none; }
.sq a { color: inherit; }

/* ---- bands: a colour with a wavy top edge that laps over the band before it */
.sq-band { --w: clamp(18px, 3.4cqw, 42px); position: relative; margin-top: calc(var(--w) * -1); color: var(--on); padding: calc(var(--w) + clamp(56px, 8cqw, 104px)) clamp(22px, 6cqw, 88px) calc(var(--w) + clamp(56px, 8cqw, 104px)); }
.sq-band__bg { position: absolute; inset: 0; background: var(--band); overflow: hidden;
  -webkit-mask: ${WAVE} 0 0 / calc(var(--w) * 5) var(--w) round no-repeat, linear-gradient(#000 0 0) 0 calc(var(--w) - 1px) / 100% 100% no-repeat;
  mask: ${WAVE} 0 0 / calc(var(--w) * 5) var(--w) round no-repeat, linear-gradient(#000 0 0) 0 calc(var(--w) - 1px) / 100% 100% no-repeat; }
.sq-band--flat { margin-top: 0; }
.sq-band--flat > .sq-band__bg { -webkit-mask: none; mask: none; }
.sq-band__in { position: relative; max-width: 1080px; margin: 0 auto; text-align: center; }
.sq-stripes { position: absolute; inset: 0; display: block; }

.sq-title { font-family: var(--sq-script); font-weight: 400; font-size: clamp(46px, 7.4cqw, 88px); line-height: 1; rotate: -3deg; margin-bottom: clamp(20px, 3cqw, 36px) !important; text-wrap: balance; overflow-wrap: anywhere; }
.sq-text { max-width: 34em; margin-inline: auto !important; text-wrap: pretty; white-space: pre-line; }
.sq-text + .sq-text { margin-top: 1em !important; }
.sq-sign { font-family: var(--sq-script); font-size: 30px; line-height: 1.1; margin-top: 22px !important; }
.sq-sub { font-family: var(--sq-script); font-size: clamp(28px, 3.4cqw, 36px); line-height: 1.1; font-weight: 400; }
.sq-small { font-size: 15px; }
.sq-hint { opacity: .5; }

.sq-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 10px 28px; border: 2px solid var(--on); border-radius: 999px; background: var(--on); color: var(--band); font: 500 16px/1.2 var(--sq-sans); text-decoration: none; cursor: pointer; transition: rotate .3s ease, scale .3s ease; }
.sq a.sq-btn { color: var(--band); }
.sq-btn--line, .sq a.sq-btn--line { background: transparent; color: var(--on); }
@media (hover: hover) { .sq-btn:hover { rotate: -1.5deg; scale: 1.03; } }
.sq-btn:focus-visible, .sq-choice button:focus-visible, .sq-count2 button:focus-visible, .sq-open__hit:focus-visible { outline: 3px solid var(--acc, currentColor); outline-offset: 3px; }
.sq-btn[disabled] { opacity: .6; cursor: default; }

/* ---- flowers and ribbons */
.sq-flower { display: block; overflow: visible; pointer-events: none; }
.sq-band .sq-flower, .sq-hero .sq-flower { position: absolute; }
.sq--motion .sq-flower--turn { animation: sq-turn 26s linear infinite; }
.sq--motion .sq-flower--turn:nth-of-type(even) { animation-direction: reverse; }
@keyframes sq-turn { to { transform: rotate(360deg); } }
.sq-ribbon { position: absolute; inset: 0; pointer-events: none; display: block; }
.sq-ribbon svg { display: block; overflow: visible; }
.rv-on .sq-ribbon path { stroke-dasharray: 1 1; stroke-dashoffset: 1; }
.rv-on .is-in > .sq-ribbon path { stroke-dashoffset: 0; transition: stroke-dashoffset 2.6s cubic-bezier(.45,.05,.3,1) .25s; }

.sq-band__flowers .sq-flower:nth-child(1) { left: clamp(14px, 5cqw, 84px); top: calc(var(--w) + clamp(6px, 6.4cqw - 20px, 92px)); }
.sq-band__flowers .sq-flower:nth-child(2) { right: clamp(14px, 6cqw, 100px); bottom: calc(var(--w) + clamp(4px, 5.4cqw - 18px, 80px)); }
.sq-band__flowers .sq-flower { width: clamp(42px, 5.4cqw, 78px); height: auto; }
.sq-band__flowers .sq-flower:nth-child(3) { right: clamp(18px, 9cqw, 150px); top: calc(var(--w) + clamp(12px, 3cqw, 44px)); width: clamp(38px, 4.6cqw, 66px); }
.sq-band__flowers .sq-flower:nth-child(4) { left: clamp(20px, 8cqw, 130px); bottom: calc(var(--w) + clamp(10px, 3cqw, 48px)); width: clamp(34px, 4cqw, 58px); }
.sq-band__flowers .sq-flower:nth-child(5) { left: clamp(-34px, -2.4cqw, -22px); top: 50%; }
.sq-band__flowers .sq-flower:nth-child(6) { right: clamp(-34px, -2.4cqw, -22px); top: 40%; }
.sq-flower.is-wide { display: none; }
.sq-swatches path { stroke: var(--on); stroke-width: 2.5; }

/* ---- hero */
.sq-hero { position: relative; background: var(--band); color: var(--on); text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: max(440px, 46cqw); padding: 136px 20px 150px; overflow: hidden; }
.sq--full .sq-hero { min-height: min(84svh, 860px); }
.sq-hero__kicker { font-weight: 500; font-size: clamp(15px, 1.6cqw, 19px); margin-bottom: clamp(18px, 2.4cqw, 30px) !important; }
.sq-hero__names { font-family: var(--sq-script); font-weight: 400; font-size: min(25cqw, calc(176cqw / var(--len)), 196px); line-height: .86; rotate: -5deg; }
.sq-hero__names > span { display: block; white-space: nowrap; }
.sq-hero__names .sq-amp { font-size: .62em; line-height: 1; margin: .06em 0 .1em; }
.sq-hero__names.is-one { text-wrap: balance; }
.sq-hero__facts { margin-top: clamp(34px, 4cqw, 52px); font-size: clamp(17px, 1.9cqw, 21px); font-weight: 500; line-height: 1.4; }
.sq-hero__facts .sq-sub { margin-top: 6px; }

/* ---- the message and the heart */
.sq-two { display: grid; gap: clamp(36px, 6cqw, 84px); align-items: center; justify-items: center; }
.sq-two__words { width: 100%; }
.sq-heart { position: relative; width: min(74cqw, 400px); aspect-ratio: 100 / 95; }
.sq-heart__mount { position: absolute; inset: -5%; width: 110%; height: 110%; rotate: -7deg; }
.sq-heart__photo { position: absolute; inset: 0; rotate: 4deg; }
.sq-heart__photo > * { width: 100%; height: 100%; overflow: hidden; }
.sq--motion .sq-heart { animation: sq-sway 7s ease-in-out infinite; }
@keyframes sq-sway { 0%, 100% { rotate: -1.6deg; } 50% { rotate: 1.8deg; } }

/* empty photo frames (builder only) */
.sq .photo-slot--empty { display: grid; place-items: center; background: color-mix(in srgb, var(--sq-paper) 78%, var(--sq-ink)); color: var(--sq-ink); }
.sq .photo-slot__label { display: grid; justify-items: center; gap: 4px; padding: 10px; font: 500 15px/1.3 var(--sq-sans); text-align: center; }

/* ---- countdown: straight stripes behind a scalloped plaque */
.sq-days { position: relative; z-index: 1; padding: clamp(30px, 4.5cqw, 54px) 14px; border-block: clamp(8px, 1cqw, 13px) solid var(--sq-ink); display: grid; place-items: center;
  background: repeating-linear-gradient(90deg, var(--sq-ink) 0 var(--s), var(--sq-b) var(--s) calc(var(--s) * 2)); --s: clamp(20px, 3.2cqw, 42px); }
.sq-plaque { position: relative; padding: clamp(30px, 3.4cqw, 44px) clamp(24px, 5cqw, 72px); text-align: center; color: var(--sq-ink); max-width: 100%; }
.sq-plaque__bg { position: absolute; inset: 0; background: var(--sq-paper); ${scallop("clamp(11px, 1.5cqw, 17px)")} }
.sq-plaque > :not(.sq-plaque__bg) { position: relative; }
.sq-count { display: flex; justify-content: center; gap: clamp(12px, 3cqw, 38px); margin-top: 14px; }
.sq-count__cell { display: grid; min-width: clamp(50px, 7cqw, 96px); }
.sq-count__n { font-family: var(--sq-chunk); font-size: clamp(32px, 5.6cqw, 68px); line-height: 1.05; font-variant-numeric: tabular-nums; }
.sq-count__l { font-size: clamp(13px, 1.4cqw, 16px); }
.sq-count__sep { display: none; }

/* ---- story and venue photos */
.sq-frame { position: relative; width: min(66cqw, 360px); aspect-ratio: 4 / 5; }
.sq-frame__photo { width: 100%; height: 100%; border-radius: 15% / 12%; overflow: hidden; }
.sq-oval { position: relative; width: min(76cqw, 470px); aspect-ratio: 3 / 2; margin: 0 auto clamp(44px, 5cqw, 64px); }
.sq-oval__photo { width: 100%; height: 100%; border-radius: 50%; overflow: hidden; }
.sq-where { display: grid; gap: 4px; justify-items: center; }
.sq-where__date { font-weight: 500; font-size: clamp(19px, 2.2cqw, 23px); }
.sq-where .sq-sub { margin-top: 14px; font-size: clamp(32px, 4.4cqw, 46px); }

/* ---- the day: a scalloped card on wavy stripes, a ribbon round it */
.sq-band--day { padding-inline: clamp(24px, 6cqw, 88px); }
.sq-card { position: relative; max-width: 720px; margin: 0 auto; color: var(--sq-paper); padding: clamp(58px, 8cqw, 92px) clamp(24px, 7cqw, 84px) clamp(62px, 8cqw, 96px); }
.sq-card__bg { position: absolute; inset: 0; background: var(--sq-ink); ${scallop("clamp(20px, 3.2cqw, 34px)")} }
.sq-card > :not(.sq-card__bg):not(.sq-ribbon):not(.sq-flower) { position: relative; }
.sq-card > .sq-ribbon { inset: 0; }
.sq-day { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(30px, 4.4cqw, 48px) 14px; }
.sq-day > li { display: grid; justify-items: center; align-content: start; gap: 2px; min-width: 0; }
.sq-day > li:last-child:nth-child(odd) { grid-column: 1 / -1; }
.sq-day .sq-icon { width: clamp(66px, 10cqw, 92px); height: auto; margin-bottom: 8px; }
.sq-day__time { font-weight: 500; font-size: 16px; }
.sq-day .sq-sub { font-size: clamp(25px, 3.6cqw, 34px); max-width: 100%; overflow-wrap: anywhere; }
.sq-day__note { font-size: 15px; line-height: 1.4; max-width: 16em; opacity: .86; }

.sq-swatches { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 26px; }
.sq-lead { display: block; margin: 0 auto 14px; width: clamp(84px, 9cqw, 108px); height: auto; }

/* ---- stay and travel */
.sq-places { display: grid; gap: clamp(34px, 4cqw, 48px) 40px; justify-content: center; }
.sq-place { max-width: 25em; margin: 0 auto; display: grid; gap: 6px; justify-items: center; align-content: start; }
.sq-place .sq-btn { margin-top: 10px; }
.sq-places + .sq-places { margin-top: clamp(38px, 5cqw, 56px); }

/* ---- photos: instant prints inside a curly ribbon */
.sq-prints { position: relative; max-width: 980px; margin: 0 auto; padding: clamp(40px, 6cqw, 76px) clamp(18px, 5cqw, 64px); }
.sq-prints__list { display: flex; flex-wrap: wrap; justify-content: center; gap: clamp(16px, 2.6cqw, 30px); }
.sq-print { width: min(calc(50% - 8px), 246px); background: #fffdf8; color: #2c2024; padding: clamp(7px, 1cqw, 11px) clamp(7px, 1cqw, 11px) 0; box-shadow: 0 10px 22px -12px rgba(30, 10, 15, .5); }
.sq-print__turn { rotate: var(--tilt); transition: rotate .4s ease, scale .4s ease; }
@media (hover: hover) { .sq-print__turn:hover { rotate: 0deg; scale: 1.03; } }
.sq-print__photo { aspect-ratio: 1 / 1.08; overflow: hidden; }
.sq-print figcaption { min-height: clamp(38px, 5cqw, 54px); display: grid; place-items: center; padding: 5px 2px 7px; font-family: var(--sq-script); font-size: clamp(18px, 2.2cqw, 23px); line-height: 1.1; }

.sq-links { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-top: 26px; }
.sq-faqs { display: grid; gap: clamp(26px, 3.4cqw, 40px) 56px; text-align: center; }
.sq-faqs h3 { font: 600 18px/1.35 var(--sq-sans); margin-bottom: 6px; }
.sq-faqs > div { max-width: 30em; margin: 0 auto; }

/* ---- the reply */
.sq-reply { max-width: 520px; margin: 0 auto; }
.sq-form { display: grid; gap: 22px; text-align: left; margin-top: 30px; }
.sq-form label, .sq-form legend { display: block; font-weight: 500; font-size: 16px; margin-bottom: 8px; padding: 0; }
.sq-form fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
.sq-field { width: 100%; min-height: 50px; padding: 11px 16px; border: 1.5px solid color-mix(in srgb, var(--on) 62%, transparent); border-radius: 14px; background: color-mix(in srgb, var(--on) 8%, transparent); color: var(--on); font: 400 17px/1.4 var(--sq-sans); }
textarea.sq-field { display: block; resize: vertical; }
select.sq-field option { color: #222; background: #fff; }
.sq-field::placeholder { color: var(--on); opacity: .62; }
.sq-field:focus-visible { outline: 3px solid var(--acc); outline-offset: 2px; }
.sq-choice { display: grid; gap: 10px; }
.sq-choice button, .sq-count2 button { min-height: 50px; padding: 10px 18px; border: 1.5px solid color-mix(in srgb, var(--on) 62%, transparent); border-radius: 14px; background: transparent; color: var(--on); font: 400 17px/1.3 var(--sq-sans); text-align: left; cursor: pointer; transition: background .2s, color .2s; }
.sq-count2 { display: flex; flex-wrap: wrap; gap: 8px; }
.sq-count2 button { min-width: 50px; padding: 8px; text-align: center; border-radius: 999px; }
.sq-choice button[aria-pressed="true"], .sq-count2 button[aria-checked="true"] { background: var(--acc); border-color: var(--acc); color: var(--on-acc); }
.sq-error { padding: 12px 16px !important; border-radius: 14px; background: var(--sq-paper); color: #8c1d18; }
.sq-reply .sq-btn { width: 100%; }

/* ---- the last picture */
.sq-end { position: relative; max-width: 1080px; margin: 0 auto; border-radius: clamp(26px, 4cqw, 48px); overflow: hidden; aspect-ratio: 4 / 5; color: #fff; }
.sq-end__photo { position: absolute; inset: 0; }
.sq-end__photo > * { width: 100%; height: 100%; }
.sq-end.has-photo::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, rgba(24, 8, 12, .74), rgba(24, 8, 12, .22) 58%, rgba(24, 8, 12, .05)); pointer-events: none; }
.sq-end__words { position: absolute; z-index: 1; inset: auto 0 0; padding: 0 22px clamp(34px, 5cqw, 60px); }
.sq-end:not(.has-photo) { aspect-ratio: auto; overflow: visible; color: inherit; }
.sq-end:not(.has-photo) .sq-end__words { position: static; padding-bottom: 0; }
.sq-end__words .sq-title { margin-bottom: 12px !important; }
.sq-credit { margin-top: clamp(34px, 4cqw, 52px) !important; font-size: 14px; }

@container sq (min-width: 760px) {
  .sq-hero { padding-block: 88px 110px; }
  .sq-flower.is-wide { display: block; }
  .sq-end { aspect-ratio: 16 / 9; }
  .sq-two.has-photo { grid-template-columns: 1.1fr .9fr; }
  .sq-two.has-photo.is-flipped { grid-template-columns: .9fr 1.1fr; }
  .sq-two.has-photo.is-flipped > :first-child { order: 2; }
  .sq-day { grid-template-columns: repeat(2, 1fr); }
  .sq-places:has(> :nth-child(2)) { grid-template-columns: repeat(2, minmax(0, 25em)); }
  .sq-faqs:has(> :nth-child(2)) { grid-template-columns: 1fr 1fr; }
  .sq-faqs > div:last-child:nth-child(odd) { grid-column: 1 / -1; }
  .sq-choice { grid-template-columns: 1fr 1fr; }
}

/* ---- the opening: a striped curtain, the envelope, then the stripes part */
.sq-open { position: fixed; inset: 0; z-index: 60; overflow: hidden; display: grid; place-items: center; font-family: var(--sq-sans); color: var(--sq-ink); }
.sq-open__stripes { position: absolute; inset: 0; display: flex; }
.sq-open__stripes i { flex: 1; margin-right: -1px; background: var(--sq-ink); }
.sq-open__stripes i:nth-child(even) { background: var(--sq-paper); }
.sq-open__mid { position: relative; display: grid; justify-items: center; --e: min(78vw, 48svh, 380px); }
.sq-open__plaque { position: relative; text-align: center; width: min(88vw, 60svh, 480px); padding: clamp(34px, 6svh, 58px) 26px calc(var(--e) * .2 + 30px); }
.sq-open__plaque > :not(.sq-open__bg) { position: relative; }
.sq-open__bg { position: absolute; inset: 0; background: var(--sq-b); ${scallop("clamp(15px, 2.4svh, 22px)")} }
.sq-open p { margin: 0; }
.sq-open__kicker { font-weight: 500; font-size: 17px; }
.sq-open__from { font-family: var(--sq-script); font-size: 30px; line-height: 1.2; }
.sq-open__names { font-family: var(--sq-chunk); font-size: min(calc(118vw / var(--len)), calc(80svh / var(--len)), 15vw, 74px); line-height: 1; margin-top: 8px !important; }
.sq-open__names span { display: block; white-space: nowrap; }
.sq-open__names .sq-amp { font-family: var(--sq-script); font-size: .62em; line-height: .9; }
.sq-open__hit { position: relative; border: 0; background: none; padding: 0; margin-top: calc(var(--e) * -.2); cursor: pointer; color: var(--sq-ink); display: grid; justify-items: center; font: 500 17px/1.2 var(--sq-sans); border-radius: 12px; }
.sq-open__tap { margin-top: 22px; padding: 12px 24px; border-radius: 999px; background: var(--sq-a); color: var(--sq-on-a); }
.sq-env { --sq-env: color-mix(in srgb, var(--sq-paper) 78%, #fff); --sq-flap: color-mix(in srgb, var(--sq-paper) 92%, #6b4a30); position: relative; display: block; width: var(--e); aspect-ratio: 320 / 210; perspective: 900px; filter: drop-shadow(0 16px 18px rgba(30, 8, 14, .34)); }
.sq-env > * { position: absolute; }
.sq-env__card { z-index: 2; }
.sq-env__front { z-index: 3; }
.sq-env__flap { z-index: 4; }
.sq-env__seal { z-index: 5; }
.sq-env__back { inset: 0; border-radius: 9px; background: color-mix(in srgb, var(--sq-paper) 80%, #6b4a30); }
.sq-env__card { left: 6%; right: 6%; top: 6%; bottom: 8%; border-radius: 6px; background: var(--sq-c); color: var(--sq-on-c); display: grid; justify-items: center; padding-top: 7%; }
.sq-env__card > span { font-family: var(--sq-script); font-size: calc(var(--e) * .15); line-height: 1; }
.sq-env__front { inset: 0; width: 100%; height: 100%; }
.sq-env__flap { left: 0; right: 0; top: 0; height: 65%; transform-origin: 50% 0; filter: drop-shadow(0 3px 3px rgba(60, 25, 20, .22)); }
.sq-env__flap svg { display: block; width: 100%; height: 100%; }
.sq-env__seal { width: 19%; left: 40.5%; top: 47%; filter: drop-shadow(0 3px 3px rgba(40, 10, 16, .4)); }
.sq--motion .sq-env, .sq-open.is-waiting .sq-env { animation: sq-nudge 3.6s ease-in-out infinite; }
@keyframes sq-nudge { 0%, 62%, 100% { rotate: -1.5deg; } 70% { rotate: 2.4deg; } 78% { rotate: -3deg; } 86% { rotate: 1.4deg; } }

.sq-open.is-opening { pointer-events: none; }
.is-opening .sq-env__seal { animation: sq-pop .42s ease-in both; }
.is-opening .sq-env__flap { animation: sq-flap .62s cubic-bezier(.5,.05,.3,1) .26s both; }
.is-opening .sq-env__card { animation: sq-rise .8s cubic-bezier(.2,.9,.3,1.15) .74s both; }
.is-opening .sq-open__tap { opacity: 0; transition: opacity .2s; }
.is-opening .sq-open__mid { animation: sq-away .5s ease-in 1.62s both; }
.is-opening .sq-open__stripes i { animation: sq-up .95s cubic-bezier(.7,0,.25,1) calc(1.85s + var(--i) * .05s) both; }
.is-opening .sq-open__stripes i:nth-child(even) { animation-name: sq-down; }
@keyframes sq-pop { 40% { scale: 1.16; } 100% { scale: 0; opacity: 0; } }
@keyframes sq-flap { from { transform: rotateX(0); z-index: 4; } 55% { z-index: 4; } 56% { z-index: 1; } to { transform: rotateX(180deg); z-index: 1; } }
@keyframes sq-rise { to { transform: translateY(-46%); } }
@keyframes sq-away { to { transform: scale(1.1); opacity: 0; } }
@keyframes sq-up { to { transform: translateY(-101%); } }
@keyframes sq-down { to { transform: translateY(101%); } }
@media (max-width: 700px) { .sq-open__stripes i:nth-child(n + 8) { display: none; } }
@media (prefers-reduced-motion: reduce) { .sq *, .sq-open * { animation: none !important; } }
`;
