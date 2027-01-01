/** Jungle Safari's reply form (part of styles.ts). */
const ART = "/event-templates/into-the-wild/";
export const FORM_CSS = String.raw`
/* the reply's form */
.iw-replywrap{container-type:inline-size;max-width:460px;margin:0 auto;}
.iw-reply{position:relative;text-align:center;}
.iw-reply__by{margin-bottom:14px;}
/* the date on a line of its own */
.iw-reply__by span{display:block;}
.iw-reply .iw-reply__by{font-size:17px;line-height:1.25;}
.iw-choices{display:grid;gap:10px;}
.iw-choice{display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;padding:0 16px;border:1px solid var(--iw-line);border-radius:999px;background:rgba(255,255,255,.8);
  font-family:var(--iw-body);font-style:italic;font-weight:500;font-size:19px;color:var(--iw-ink);cursor:pointer;transition:background .25s,border-color .25s;-webkit-tap-highlight-color:transparent;}
.iw-choice i{flex:none;width:14px;height:14px;border-radius:50%;border:1px solid var(--iw-leaf);transition:background .25s,box-shadow .25s;}
.iw-choice:hover{border-color:var(--iw-leaf);}
.iw-choice.is-on{background:#e3efcf;border-color:var(--iw-leaf);}
.iw-choice.is-on i{background:var(--iw-leaf);box-shadow:inset 0 0 0 2.5px #e3efcf;}
.iw-fields{display:grid;gap:20px;margin-top:24px;text-align:left;}
.iw-line{display:grid;gap:2px;}
.iw-line>span,.iw-line__label{font:600 13px/1.5 var(--iw-sc);letter-spacing:.14em;color:var(--iw-soft);}
.iw-field{width:100%;min-height:44px;padding:8px 2px;border:0;border-bottom:1px solid var(--iw-line);border-radius:0;background:transparent;
  font-family:var(--iw-body);font-weight:500;font-size:20px;line-height:1.35;color:var(--iw-ink);outline:none;-webkit-appearance:none;appearance:none;transition:border-color .25s;}
.iw-field:focus{border-bottom-color:var(--iw-leaf);box-shadow:0 1px 0 var(--iw-leaf);}
/* the site's bold blue focus outline (index.css :focus-visible, !important) is too hard for the
   card: its fields show their own softer focus instead */
.iw-root .iw-field:focus-visible{outline:none !important;}
/* the message: a soft rounded box, a gentle glow round it while they write */
textarea.iw-field{resize:vertical;min-height:88px;padding:10px 14px;border:1px solid #cbd6a8;border-radius:14px;
  background:rgba(255,255,255,.55);font-size:18px;line-height:1.4;transition:border-color .25s,box-shadow .25s;}
/* the message box's resize handle (bottom right corner) in the leaf green, not the browser's grey (Chrome, Edge, Safari) */
textarea.iw-field::-webkit-resizer{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M11 3 3 11M11 7.5 7.5 11' stroke='%233f7a4c' stroke-width='1.5' stroke-linecap='round' fill='none'/%3E%3C/svg%3E") right 2px bottom 2px / 11px 11px no-repeat;}
textarea.iw-field:focus{border-color:#8fae6d;box-shadow:0 0 0 4px rgba(150,185,110,.28);}
.iw-field--box{border:1px solid #cbd6a8;border-radius:12px;padding:10px 14px;font-size:17px;line-height:1.5;background:rgba(255,255,255,.85);}
.iw-qlabel{display:block;margin-bottom:6px;}
.iw-count-pick .iw-line__label{display:block;}
.iw-counts{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;}
.iw-n{width:46px;height:46px;border-radius:50%;border:1px solid var(--iw-line);background:rgba(255,255,255,.8);display:inline-grid;place-items:center;padding:0;line-height:1;font-family:var(--iw-display);font-weight:600;font-size:19px;font-variant-numeric:lining-nums;color:var(--iw-ink);cursor:pointer;transition:background .2s,color .2s,border-color .2s;}
.iw-n.is-on{background:var(--iw-leaf);border-color:var(--iw-leaf);color:#fff;}
/* "More": a pill after 1-5, which opens a box to type the number of guests in */
.iw-n--more{width:auto;padding:0 18px;border-radius:999px;font:italic 500 17px/1 var(--iw-body);}
/* narrow phones: circles shrink a touch so 1-5 and "More" stay on one row */
.iw-counts{gap:clamp(5px,calc(1.6 * var(--iw-vw)),8px);}.iw-n{width:clamp(38px,calc(10.8 * var(--iw-vw)),46px);height:clamp(38px,calc(10.8 * var(--iw-vw)),46px);font-size:clamp(17px,calc(4.6 * var(--iw-vw)),19px);}.iw-n--more{width:auto;padding:0 clamp(11px,calc(3.2 * var(--iw-vw)),16px);font-size:clamp(15px,calc(4.1 * var(--iw-vw)),17px);}
.iw-count-type{margin-top:14px;}
.iw-count-type .iw-field{max-width:140px;}
.iw-count-type .iw-small{margin:4px 0 0;}
.iw-line>span,.iw-line__label{letter-spacing:0;font-size:14px;}
.iw-field{font-size:18px;}
.iw-choices{justify-content:center;gap:9px;}
.iw-choice{position:relative;width:206px;min-height:38px;gap:8px;padding:0 14px;font-style:normal;font-weight:700;font-size:15px;background:#fff;}
.iw-choice::after{content:"";position:absolute;inset:-4px 0;}
.iw-choice i{width:12px;height:12px;}
.iw-n--more{font-style:normal;font-weight:700;}
.iw-counts{gap:clamp(4px,calc(1.4 * var(--iw-vw)),7px);}.iw-n{width:clamp(32px,calc(9.7 * var(--iw-vw)),42px);height:clamp(32px,calc(9.7 * var(--iw-vw)),42px);}.iw-n--more{width:auto;padding:0 clamp(9px,calc(2.8 * var(--iw-vw)),14px);font-size:15px;}
/* the day to reply by, large; then the two answers, on wooden arrows */
.iw-reply .iw-reply__by{margin-bottom:16px;font-size:15px;line-height:1.15;color:var(--iw-soft);}
.iw-reply__by span+span{margin-top:2px;font:400 clamp(25px,calc(7.4 * var(--iw-vw)),32px)/1.05 var(--iw-display);letter-spacing:.01em;color:var(--iw-lava);}
.iw-choices{gap:calc(2.6 * var(--iw-vw));}
.iw-choice{--lean:1;width:calc(70 * var(--iw-vw));max-width:none;height:calc(16.6 * var(--iw-vw));min-height:0;justify-content:center;gap:7px;margin:0;padding:0 calc(6 * var(--iw-vw)) calc(1 * var(--iw-vw)) calc(3 * var(--iw-vw));border:0;border-radius:0;background:url(${ART}arrow-yes.webp?v=1) 50%/100% 100% no-repeat;color:#fffbe8;font:400 clamp(19px,calc(5.5 * var(--iw-vw)),24px)/1 var(--iw-display);letter-spacing:.01em;text-shadow:0 2px 0 rgba(40,24,8,.35);transition:transform .2s,opacity .2s;}
.iw-choice+.iw-choice{--lean:-1;padding:0 calc(3 * var(--iw-vw)) calc(1 * var(--iw-vw)) calc(6 * var(--iw-vw));background-image:url(${ART}arrow-no.webp?v=1);}
.iw-choice.is-on{background:url(${ART}arrow-yes.webp?v=1) 50%/100% 100% no-repeat;}.iw-choice+.iw-choice.is-on{background-image:url(${ART}arrow-no.webp?v=1);}
.iw-choice:hover,.iw-choice.is-on{transform:translateX(calc(var(--lean) * 4px));}
.iw-choice:active{transform:translateX(calc(var(--lean) * 6px));}
/* the one chosen has a paw print; the other steps back */
.iw-choice i{display:none;}
.iw-choice.is-on i{display:block;width:22px;height:22px;border:0;border-radius:0;box-shadow:none;background:#fffbe8;-webkit-mask:var(--paw) 50%/contain no-repeat;mask:var(--paw) 50%/contain no-repeat;--paw:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-20 -20 40 40'%3E%3Cpath d='M0-2c6 0 12 7 12 13 0 5-5 6-12 6S-12 16-12 11c0-6 6-13 12-13Z'/%3E%3Cellipse cx='-14' cy='-2' rx='4' ry='5.6'/%3E%3Cellipse cx='-5' cy='-11' rx='4.3' ry='6.4'/%3E%3Cellipse cx='6' cy='-11' rx='4.3' ry='6.4'/%3E%3Cellipse cx='15' cy='-2' rx='4' ry='5.6'/%3E%3C/svg%3E");}
.iw-choices:has(.is-on) .iw-choice:not(.is-on){opacity:.55;}
.iw-reply__star{width:92px;height:auto;margin:0 auto 10px;}
.iw-reply--done .iw-btn{margin-top:18px;}
.iw-reply__thanks{margin:2px 0 8px;font-family:var(--iw-display);line-height:1.1;font-weight:700;font-size:clamp(34px,11cqw,44px);color:var(--iw-ink);}
`;
