// The Watercolor Collection on a computer (wide, with a mouse): the invitation in a phone on the right,
// the design's name, "Have us make this" and a QR code on the left, as Little Prince and Circus do
// (templates/little-prince, templates/circus). Loaded first in each design's <head>.
// The phone is an iframe of the same page (?phone), so its screen heights and its scroll are the phone's
// own and the invitation itself needs no changes. On a phone, inside a frame, or while filming or taking
// covers (?rec, ?cover) this does nothing. The QR codes (<slug>/qr.svg) open the live page:
// thersvpstudio.com/collections/<slug>.
(() => {
  const DESIGNS = {
    "opening-night": { name: "Opening Night", line: "The curtain rises on your names, then your day plays out in a paper theatre.", ink: "#2e2622", accent: "#a2575a", hover: "#8c484b" },
    "special-delivery": { name: "Special Delivery", line: "Break the wax seal, and your wedding day unfolds like a letter, scene by scene.", ink: "#2e2622", accent: "#9a2f2a", hover: "#822621" },
    "by-the-sea": { name: "By the Sea", line: "Set sail across paper waves to your wedding day, with replies sent in a bottle.", ink: "#24324a", accent: "#445d7b", hover: "#374d68" },
  };
  const slug = Object.keys(DESIGNS).find((s) => location.pathname.includes(s));
  const q = new URLSearchParams(location.search);
  if (!slug || window.self !== window.top || q.has("phone") || q.has("rec") || q.has("cover")) return;
  const DESK = "(min-width: 860px) and (hover: hover)";
  const mq = matchMedia(DESK);
  if (!mq.matches) {
    // a window made wide enough later: start again in the phone
    mq.addEventListener("change", () => mq.matches && location.reload());
    return;
  }
  const d = DESIGNS[slug], dir = `/watercolor/${slug}`;
  const ask = `/enquire?${new URLSearchParams({ service: "website", occasion: "wedding", design: "semi-custom", collection: d.name })}#start`;
  document.title = `${d.name} · The RSVP Studio`;
  // <plaintext> last: the rest of this file (the invitation) is then only text, never run or loaded here
  document.write(`
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Pinyon+Script&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;}
html,body{margin:0;height:100%;overflow:hidden;background:#efe8dc;}
.desk{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;gap:clamp(48px,8vw,140px);padding:0 24px;
  --ph:min(874px,92vh);color:${d.ink};background:#efe8dc url(${dir}/assets/page-paper.webp) center/900px repeat;
  font:500 18px/1.12 "Cormorant Garamond",Georgia,serif;-webkit-font-smoothing:antialiased;}
.desk p{margin:0;}
.desk__aside{max-width:392px;}
.desk .desk__name{margin:0 0 18px;font:400 55px/1.1 "Pinyon Script","Snell Roundhand",cursive;white-space:nowrap;color:${d.accent};}
.desk .desk__d{margin:-6px 0 22px;font-size:22px;text-wrap:balance;}
.desk__cta{display:inline-block;padding:12px 26px;border-radius:999px;background:${d.accent};color:#fff;font-weight:600;line-height:1.2;text-decoration:none;
  box-shadow:0 12px 30px -12px ${d.accent}99;transition:transform .2s ease,background-color .2s ease;}
.desk__cta:hover{background:${d.hover};}
@media (prefers-reduced-motion:no-preference){.desk__cta:hover{transform:translateY(-1px);}}
.desk__cta:focus-visible{outline:2px solid ${d.accent};outline-offset:3px;}
.desk__scan{display:flex;align-items:center;gap:18px;margin-top:32px;padding-top:28px;border-top:1px solid ${d.accent}40;}
.desk__scan img{display:block;flex:none;width:112px;height:112px;}
.desk .desk__k{font-size:19px;font-weight:600;line-height:1.25;color:${d.accent};}
.desk .desk__t{margin-top:4px;font-size:17px;}
.desk__phone{flex:none;width:calc(var(--ph) * 402 / 874);height:var(--ph);border-radius:44px;overflow:hidden;transform:translateZ(0);background:#efe8dc;
  box-shadow:0 0 0 1px rgba(70,50,35,.16),0 30px 80px -30px rgba(70,50,35,.5);}
/* always a real phone's screen (an iPhone 18 Pro's, 402 x 874), scaled to the frame (--k, below), so nothing is squeezed on a short laptop */
.desk__phone iframe{display:block;width:402px;height:874px;border:0;transform:scale(var(--k,1));transform-origin:0 0;}
/* the window made narrow: the invitation alone, filling it */
@media not all and (min-width:860px){.desk{padding:0;}.desk__aside{display:none;}.desk__phone{width:100%;height:100%;border-radius:0;box-shadow:none;}.desk__phone iframe{width:100%;height:100%;transform:none;}}
</style></head><body>
<div class="desk">
  <aside class="desk__aside">
    <p class="desk__name">${d.name}</p>
    <p class="desk__d">${d.line}</p>
    <a class="desk__cta" href="${ask}">Have us make this</a>
    <div class="desk__scan">
      <img src="${dir}/qr.svg" alt="QR code that opens this invitation">
      <div><p class="desk__k">Best opened on your phone</p><p class="desk__t">Scan the code with your camera, or explore it right here.</p></div>
    </div>
  </aside>
  <div class="desk__phone"><iframe src="${dir}/index.html?phone" title="${d.name}, the invitation"></iframe></div>
</div>
<plaintext hidden>`);
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelector("plaintext")?.remove();
    const frame = document.querySelector(".desk__phone iframe");
    const phone = frame.parentElement;
    const fit = () => phone.style.setProperty("--k", phone.clientHeight / 874);
    fit();
    addEventListener("resize", fit);
    // the arrow keys and the space bar scroll the invitation, and so does a scroll over the left side
    frame.addEventListener("load", () => frame.contentWindow.focus());
    addEventListener("wheel", (e) => frame.contentWindow.scrollBy({ top: e.deltaY }), { passive: true });
  });
})();
