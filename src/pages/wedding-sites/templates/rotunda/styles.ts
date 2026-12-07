// Rotunda's CSS. Sizes are in cqw of the phone-sized page (.rt-page is the container), so the
// invitation is the same drawing on any phone and inside the desktop phone frame.
export const ROTUNDA_CSS = `
.rt{--rt-ink:#3a4335;--rt-paper:#fcf9f4;color:var(--rt-ink);background:var(--rt-paper) url(/event-templates/rotunda/paper.jpg) repeat;background-size:475px auto;font-family:Montserrat,"Helvetica Neue",Arial,sans-serif}
.rt *{box-sizing:border-box}
.rt p,.rt h1,.rt h2,.rt h3{margin:0}
.rt--full{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
.rt-page{position:relative;width:100%;container-type:inline-size;overflow:hidden}
.rt--full .rt-page{width:100vw;height:100svh}
.rt-card{position:relative;width:100%;overflow:hidden}
.rt--full .rt-card,.rt--full .rt-rs{position:absolute;left:0;top:0;width:100%;height:100%;transition:transform 1.5s cubic-bezier(.65,0,.35,1)}
.rt--full .rt-rs{transform:translateY(100%);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.rt--full .rt-rs::-webkit-scrollbar{display:none}
.rt-page.is-replying .rt-card{transform:translateY(-100%)}
.rt-page.is-replying .rt-rs{transform:none}
.rt-paint{position:absolute;left:0;top:0;width:100%;aspect-ratio:1024/1536;mix-blend-mode:multiply;display:block}
.rt-sky{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.rt-sky img,.rt-sky div{position:absolute;left:0;top:0;mix-blend-mode:multiply;will-change:transform;opacity:.92}
.rt-words{position:relative;z-index:2;text-align:center;padding:14cqw 6cqw 0}
.rt-caps{font:500 3cqw/1.6 Montserrat,sans-serif;letter-spacing:.2em;text-transform:uppercase}
.rt-names{font:400 13.4cqw/1.05 'Ms Madi',cursive;margin:3cqw 0 2.6cqw;white-space:nowrap}
.rt-date{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:4cqw;margin:2.4cqw auto;max-width:74cqw}
.rt-date__side{border-block:1px solid currentColor;padding:1.5cqw 0;font:500 3.1cqw Montserrat,sans-serif;letter-spacing:.16em;text-transform:uppercase;min-height:1em}
.rt-date__num{font:400 10.5cqw/1 Montserrat,sans-serif}
.rt-venue{margin-top:3cqw;font-size:2.7cqw;color:inherit;text-decoration:none;display:inline-block}
.rt-script{font:400 6.6cqw 'Ms Madi',cursive;margin-top:1.4cqw}
.rt-link{display:inline-block;margin-top:3.2cqw;font:500 2.7cqw Montserrat,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:inherit;text-decoration:none;border:0;border-bottom:1px solid currentColor;padding:0 0 .6cqw;background:none;cursor:pointer}
.rt-after{margin-top:3cqw;font:500 2.7cqw/1.7 Montserrat,sans-serif;letter-spacing:.16em;text-transform:uppercase}
/* the words arrive in order once the paint is going */
.rt--moving .rt-in{opacity:0;transform:translateY(1.2cqw);transition:opacity 1.1s ease,transform 1.1s ease}
.rt--moving.is-go .rt-in{opacity:1;transform:none}
.rt--moving .rt-names.rt-in{transform:none;clip-path:inset(-20% 100% -40% 0);transition:clip-path 2.2s cubic-bezier(.45,.05,.3,1),opacity .3s}
.rt--moving.is-go .rt-names.rt-in{clip-path:inset(-20% -5% -40% 0)}
/* the opening */
.rt-cover{position:absolute;inset:0;z-index:5;overflow:hidden;cursor:pointer}
.rt-cover img{position:absolute;left:0;top:0;will-change:transform}
.rt-enter{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;background:none;border:0;color:var(--rt-ink);cursor:pointer;
  font:500 3.4cqw Montserrat,sans-serif;letter-spacing:.42em;text-transform:uppercase;padding:2cqw 1cqw 1.4cqw 1.4cqw;transition:opacity .5s}
.rt-enter::after{content:"";display:block;height:1px;background:currentColor;margin-top:1.4cqw;transform-origin:left;animation:rt-rule 2.8s ease-in-out infinite}
@keyframes rt-rule{0%,100%{transform:scaleX(.35);opacity:.5}50%{transform:scaleX(1);opacity:1}}
.rt-cover.is-open .rt-enter{opacity:0}
/* the reply */
.rt-rs{position:relative;text-align:center;padding-bottom:16cqw}
.rt-back{position:absolute;left:0;right:0;top:4cqw;z-index:2;margin:auto;width:max-content;background:none;border:0;color:var(--rt-ink);cursor:pointer;font:500 2.5cqw Montserrat,sans-serif;letter-spacing:.24em;text-transform:uppercase;opacity:.7;padding:2cqw}
.rt-rpaint{display:block;width:100%;aspect-ratio:1024/800;mix-blend-mode:multiply}
.rt-lock{margin-top:-2cqw;padding:0 7cqw}
.rt-kick{font:500 3cqw/1.6 Montserrat,sans-serif;letter-spacing:.32em;text-transform:uppercase}
.rt-rs h2{font:400 11cqw/1.1 'Ms Madi',cursive;margin:1.5cqw 0 2cqw}
.rt-by{font:500 2.7cqw Montserrat,sans-serif;letter-spacing:.2em;text-transform:uppercase;opacity:.8}
.rt-orn{width:30cqw;height:1px;background:currentColor;margin:5cqw auto;position:relative;opacity:.6}
.rt-orn::after{content:"";position:absolute;left:50%;top:50%;width:1.6cqw;height:1.6cqw;border:1px solid currentColor;background:var(--rt-paper);transform:translate(-50%,-50%) rotate(45deg)}
.rt-form{display:grid;gap:6cqw;padding:0 9cqw;text-align:left}
.rt-f label,.rt-label{display:block;font:500 2.5cqw Montserrat,sans-serif;letter-spacing:.24em;text-transform:uppercase;opacity:.75;margin-bottom:1.4cqw}
.rt-f input,.rt-f textarea,.rt-input{width:100%;font:400 16px/1.4 Montserrat,sans-serif;color:var(--rt-ink);background:transparent;border:0;border-bottom:1px solid rgba(58,67,53,.45);padding:1.4cqw 0;outline:none;border-radius:0}
.rt-f textarea{resize:none;min-height:16cqw}
.rt-f input:focus,.rt-f textarea:focus{border-bottom-color:var(--rt-ink)}
.rt-choice{display:grid;grid-template-columns:1fr 1fr;gap:3cqw}
.rt-choice button{font:400 6.4cqw/1 'Ms Madi',cursive;color:var(--rt-ink);background:transparent;border:1px solid rgba(58,67,53,.35);padding:3.4cqw 1cqw 2.6cqw;cursor:pointer;transition:border-color .3s,background .3s}
.rt-choice button[aria-pressed=true]{border-color:var(--rt-ink);background:rgba(58,67,53,.06)}
.rt-count{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(58,67,53,.45);padding:1cqw 0}
.rt-count button{width:9cqw;height:9cqw;min-width:36px;min-height:36px;border:1px solid rgba(58,67,53,.35);background:transparent;color:var(--rt-ink);font:400 5cqw/1 Montserrat,sans-serif;cursor:pointer;border-radius:50%}
.rt-count button:disabled{opacity:.3;cursor:default}
.rt-count output{font:400 6cqw Montserrat,sans-serif}
.rt-send{justify-self:center;margin-top:2cqw;font:500 3cqw Montserrat,sans-serif;letter-spacing:.32em;text-transform:uppercase;color:var(--rt-paper);background:var(--rt-ink);border:0;padding:4cqw 10cqw;cursor:pointer}
.rt-send:disabled{opacity:.7;cursor:default}
.rt-error{color:#8a3b34;font-size:13px}
.rt-small{font:400 3cqw/1.6 Montserrat,sans-serif;opacity:.8;text-align:center}
.rt-thanks{padding:4cqw 8cqw 0;display:grid;gap:2cqw;justify-items:center}
.rt-thanks h3{font:400 11cqw/1.1 'Ms Madi',cursive;margin-bottom:1cqw}
.rt-textbtn{margin-top:3cqw;background:none;border:0;border-bottom:1px solid currentColor;color:inherit;font:500 2.6cqw Montserrat,sans-serif;letter-spacing:.2em;text-transform:uppercase;padding:0 0 .6cqw;cursor:pointer}
.rt-credit{margin:12cqw 8cqw 0;font:400 2.8cqw/1.7 Montserrat,sans-serif;opacity:.7;text-align:center}
.rt-credit a{color:inherit}
/* desktop: the invitation is made for a phone; it sits on the right, the left says so */
.rt--desk{justify-content:center;gap:clamp(48px,8vw,140px)}
.rt--desk .rt-page{width:calc(min(880px,92svh) * 390 / 844);height:min(880px,92svh);border-radius:44px;box-shadow:0 0 0 1px rgba(58,67,53,.18),0 30px 80px -30px rgba(58,67,53,.35);background:var(--rt-paper) url(/event-templates/rotunda/paper.jpg) repeat;background-size:475px auto}
.rt-aside{max-width:340px;text-align:left}
.rt-aside .rt-n{font:400 64px/1.05 'Ms Madi',cursive;margin-bottom:18px}
.rt-aside .rt-k{font:500 12px/1.8 Montserrat,sans-serif;letter-spacing:.28em;text-transform:uppercase}
.rt-aside .rt-t{font:400 15px/1.7 Montserrat,sans-serif;margin:14px 0 26px;opacity:.85}
.rt-aside img{width:148px;height:148px;display:block;mix-blend-mode:multiply}
/* builder + gallery: everything rests in place, the reply follows the invitation */
.rt--flow .rt-page{max-width:480px;margin:0 auto}
.rt--flow .rt-back,.rt--flow .rt-cover{display:none}
@media (prefers-reduced-motion:reduce){.rt *{transition:none!important;animation:none!important}}
`;
