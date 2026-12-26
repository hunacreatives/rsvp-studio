const SANS = '"Instrument Sans",system-ui,sans-serif';
// Scoped to .ye (the Suralta year-end invite). Values are the approved draft's.
export const CSS = `
.ye{position:relative;background:#20271f;color:#f0ede3;font:400 17px/1.55 ${SANS};-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;overflow-x:clip}
.ye *{box-sizing:border-box;margin:0}
.ye h1,.ye h2,.ye .sf{font-family:"Young Serif",Georgia,serif;font-weight:400;letter-spacing:-.01em;line-height:1.1;color:inherit}
.ye p,.ye label{color:inherit}
.ye-bg{position:sticky;top:0;height:100vh;height:100lvh;margin-bottom:-100vh;margin-bottom:-100lvh;background:#20271f;overflow:hidden;pointer-events:none}
.ye-bg>*,.ye-lit canvas,.ye-off img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
@property --ye-r{syntax:'<percentage>';inherits:false;initial-value:0%}
.ye-lit{--ye-r:0%;-webkit-mask-image:radial-gradient(circle at 50% 84%,#000 var(--ye-r),transparent calc(var(--ye-r) + 26%));mask-image:radial-gradient(circle at 50% 84%,#000 var(--ye-r),transparent calc(var(--ye-r) + 26%));transition:--ye-r 2.6s cubic-bezier(.3,.1,.3,1)}
.ye.lights .ye-lit{--ye-r:130%}
.ye.lit .ye-lit{-webkit-mask-image:none;mask-image:none;transition:none}.ye.lit .ye-off{display:none}
.ye-sh{background:linear-gradient(rgba(24,30,22,.62),rgba(24,30,22,.52) 34%,rgba(24,30,22,0) 56%)}
.ye-dim{background:linear-gradient(rgba(24,30,22,.5),rgba(24,30,22,.62) 30%,rgba(24,30,22,.62) 62%,rgba(24,30,22,.5) 80%,rgba(24,30,22,.6));opacity:0;transition:opacity .9s ease}
.ye.at .ye-dim{opacity:1}.ye.sent .ye-dim{opacity:.5}
.ye section{position:relative;text-align:center;padding:0 26px}
.ye .vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ye.nogl .ye-top .vh{position:absolute;left:0;right:0;width:auto;height:auto;clip-path:none;top:calc(var(--ny)*1%);transform:translateY(-50%);font-size:23vw;color:#dfbd80}
.ye.nogl .ye-top .vh span{display:none}
@media(min-width:700px){.ye.nogl .ye-top .vh{font-size:150px}}
.ye-top{height:100vh;height:100svh;min-height:560px;overflow:clip}
.ye-gold,.ye-gold2,.ye-gold canvas,.ye-gold2 canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.ye-gold2{-webkit-mask-image:linear-gradient(transparent,#000 6%);mask-image:linear-gradient(transparent,#000 6%)}
.ye-a,.ye-b{position:absolute;left:26px;right:26px}
.ye-a{top:calc(var(--ny,27)*1% - var(--nh,100px)*.5 - 26px);transform:translateY(-100%)}
.ye-b{top:calc(var(--ny,27)*1% + var(--nh,100px)*.5 + 24px)}
.ye-a .sf{font-size:clamp(21px,5.6vw,30px);line-height:1.24}.ye-a p+p{margin-top:22px;color:#d5d6c8}
.ye-b .sf{font-size:clamp(34px,9.6vw,60px)}.ye-b .w{margin-top:28px;font-size:18px}
.ye .in{opacity:0;transition:opacity 1.4s ease}.ye.on .in{opacity:1}
.ye-info{height:100vh;height:100svh;min-height:480px}
.ye-info>div{padding-top:13vh;padding-top:13svh;opacity:0;transition:opacity .6s ease}.ye.mid .ye-info>div{opacity:1}
.ye-info .sf,.ye-rsvp h2,.ye-top .sf{text-shadow:0 1px 18px rgba(20,26,18,.55)}
.ye-info .l{color:#d5d6c8;margin-bottom:8px}.ye-info .sf{font-size:clamp(32px,8.6vw,48px)}
.ye-row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:32px}
.ye-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 24px;border-radius:99px;border:0;background:#f0ede3;color:#333529;font:500 16px ${SANS};cursor:pointer;text-decoration:none}
.ye-btn[disabled]{opacity:.7;cursor:default}
.ye-btn.o{background:none;color:#f0ede3;box-shadow:inset 0 0 0 1.2px rgba(240,237,227,.6)}
.ye button:focus-visible,.ye a:focus-visible{outline:2px solid #dfbd80;outline-offset:3px}
.ye-rsvp{min-height:100vh;min-height:100svh;padding-top:clamp(36px,6.5vh,80px)!important;padding-bottom:calc(158px + env(safe-area-inset-bottom))!important;overflow:clip}
.ye-f{position:relative;opacity:0;transition:opacity .7s ease}.ye.at .ye-f{opacity:1}
.ye.sent .ye-f{opacity:0!important;visibility:hidden;transition:opacity .5s,visibility 0s .5s}
.ye-rsvp h2{font-size:clamp(32px,9.2vw,60px)}
.ye-by{margin-top:8px!important;font-size:16px;color:#d5d6c8!important}
.ye-rsvp form{width:min(100%,400px);margin:24px auto 0;text-align:left;display:grid;gap:18px}
.ye-rsvp label,.ye-n>span{font-weight:500;font-size:15px}.ye-n>span{white-space:nowrap}
.ye-rsvp input:not(.ye-hp){width:100%;height:44px;padding:0;border:0;border-bottom:1.2px solid rgba(240,237,227,.6);background:none;border-radius:0;font:400 19px ${SANS};color:#f0ede3;outline:0;box-shadow:none}
.ye-rsvp input:not(.ye-hp):focus{border-bottom-color:#dfbd80;box-shadow:0 1px 0 #dfbd80}
.ye-rsvp input::placeholder{color:#bcc1a6;opacity:1}
.ye-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.ye-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ye-pick{min-height:52px;border-radius:99px;border:0;padding:0 8px;background:none;box-shadow:inset 0 0 0 1.2px rgba(240,237,227,.6);font:500 16px ${SANS};color:#f0ede3;cursor:pointer}
.ye-pick[aria-pressed=true]{background:#bca274;box-shadow:none;color:#2b2d22}
.ye-n{display:flex;align-items:center;justify-content:space-between;gap:12px}
.ye-n>div{display:flex;align-items:center;gap:6px}
.ye-n output{min-width:34px;text-align:center;font-size:20px;font-weight:500}
.ye-n button{width:46px;height:46px;border-radius:50%;border:0;background:none;box-shadow:inset 0 0 0 1.2px rgba(240,237,227,.6);color:#f0ede3;font:400 24px/1 ${SANS};cursor:pointer}
.ye-n button[disabled]{opacity:.35}
.ye-err{font-size:16px;color:#ffd9b8!important}
.ye-end{position:absolute;left:26px;right:26px;top:var(--ey,45%);opacity:0;visibility:hidden;font-size:19px}
.ye.ended .ye-end{opacity:1;visibility:visible;transition:opacity 1.2s ease}
.ye-end p+p{margin-top:6px;font-size:16px;color:#d5d6c8}
.ye-end h2+p{margin-top:14px}
.ye-link{appearance:none;border:0;background:none;color:#f0ede3;font:500 16px ${SANS};text-decoration:underline;text-underline-offset:4px;cursor:pointer;padding:12px 8px;margin-top:8px!important}
.ye-foot{position:absolute;left:20px;right:20px;bottom:calc(14px + env(safe-area-inset-bottom));font-size:17px;line-height:1.4;text-shadow:0 0 10px #20271f}
.ye-foot a{color:inherit;font-weight:600;text-underline-offset:4px}
.ye-foot .logo{display:block;width:max-content;margin:8px auto 2px;padding:2px 8px}
.ye-foot .logo img{display:block;height:46px;width:auto;filter:drop-shadow(0 0 8px rgba(24,30,22,.7))}
.ye-foot .more a{display:inline-block;padding:9px 6px;text-decoration:underline;text-decoration-thickness:1px}
@media(min-width:700px) and (min-aspect-ratio:4/5){
.ye-dim{background:linear-gradient(rgba(24,30,22,.5),rgba(24,30,22,.5) 34%,rgba(24,30,22,0) 62%,rgba(24,30,22,.35) 88%)}
.ye-a p+p{margin-top:14px}.ye-a{margin-top:6px!important}.ye-b{margin-top:-8px!important}.ye-b .sf{font-size:44px}.ye-b .w{margin-top:14px}
.ye-info>div{padding-top:11svh}.ye-rsvp{padding-top:4.5svh!important}.ye-rsvp h2{font-size:44px}
.ye-rsvp form{width:690px;margin-top:16px;grid-template-columns:1fr 1fr;gap:16px 28px}
.ye-fe{order:1}.ye-two{order:2}.ye-n{order:3}.ye-rsvp form .ye-btn{order:4}.ye-err{order:5;grid-column:1/-1;text-align:center}
.ye-rsvp form.going .ye-btn{grid-column:1/-1;justify-self:center;width:306px}
.ye-foot .logo img{height:50px}}
`;
