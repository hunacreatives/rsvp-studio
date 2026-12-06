// The jci36 music button (Dec 6): "Viva La Vida" (The Regency Philharmonic Orchestra) from Spotify, behind a round button in the
// lower right, drawn in the invite's magenta and cream rather than Spotify green.
// - It shows once the envelope has opened (.revealed), so the intro stays untouched.
// - The first tap loads Spotify's player into a small card above the button and starts it; later taps
//   just show or hide the card (the music keeps playing while the card is hidden).
// - Spotify plays the whole song to listeners signed in to Spotify in that browser, and a 30-second
//   preview to everyone else: that's Spotify's rule for embedded players, not something the page sets.
// - Not added to port.py (the generator): page.ts already carries hand edits, see the git log.

const TRACK = "4XyRyG7V8HXi9XiT1007MY";   // Viva La Vida, The Regency Philharmonic Orchestra (instrumental)
const API = "https://open.spotify.com/embed/iframe-api/v1";

export const MUSIC_CSS = `
.jmusic{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));z-index:45;
  width:50px;height:50px;padding:0;border:0;border-radius:50%;background:var(--mag);color:var(--cream);cursor:pointer;
  display:grid;place-items:center;box-shadow:0 6px 18px rgba(120,10,60,.28),0 1px 3px rgba(120,10,60,.25);
  transition:opacity .8s ease 1.2s,transform .25s ease,box-shadow .25s ease;-webkit-tap-highlight-color:transparent}
.jmusic svg{width:28px;height:28px;display:block}
.jmusic:hover{transform:scale(1.06)}
.jmusic:focus-visible{outline:2px solid var(--mag);outline-offset:3px}
.jr:not(.revealed) .jmusic,.jr.locked .jmusic{opacity:0;pointer-events:none;transition-delay:0s}
/* playing: a soft ring breathes out from the button */
.jmusic::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid var(--mag);opacity:0;pointer-events:none}
@media (prefers-reduced-motion:no-preference){.jmusic.playing::after{animation:jring 2.2s ease-out infinite}}
.jmusic.playing{box-shadow:0 0 0 3px var(--cream),0 6px 18px rgba(120,10,60,.3)}
@keyframes jring{0%{opacity:.55;transform:scale(1)}100%{opacity:0;transform:scale(1.7)}}
.jmusicp{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:calc(max(18px,env(safe-area-inset-bottom)) + 62px);z-index:45;
  width:min(320px,calc(100vw - 36px));height:80px;border-radius:12px;overflow:hidden;background:var(--mag);
  box-shadow:0 10px 30px rgba(120,10,60,.28);transform-origin:100% 100%;
  transition:opacity .25s ease,transform .3s cubic-bezier(.2,.7,.2,1),visibility 0s linear .3s;
  opacity:0;transform:translateY(8px) scale(.96);visibility:hidden;pointer-events:none}
.jmusicp.on{opacity:1;transform:none;visibility:visible;pointer-events:auto;transition-delay:0s}
.jmusicp iframe{display:block;width:100%;height:80px;border:0}
.jr:not(.revealed) .jmusicp{display:none}
`;

// Spotify's mark, simplified: a disc with three sound arcs, in the invite's colours
const ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.6" fill="none" stroke="currentColor" stroke-width="1.5"/>
<path d="M6.6 9.3c3.6-1.1 7.7-.8 10.9 1M7.2 12.4c3-.8 6.3-.5 8.9 1M7.8 15.3c2.3-.6 4.8-.4 6.8.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;

type Controller = { play(): void; addListener(ev: string, fn: (e: { data: { isPaused: boolean } }) => void): void };
type SpotifyApi = { createController(el: HTMLElement, opts: object, cb: (c: Controller) => void): void };
declare global { interface Window { onSpotifyIframeApiReady?: (api: SpotifyApi) => void; __jciSpotify?: Promise<SpotifyApi> } }

function loadApi(): Promise<SpotifyApi> {
  if (window.__jciSpotify) return window.__jciSpotify;
  window.__jciSpotify = new Promise((resolve, reject) => {
    window.onSpotifyIframeApiReady = resolve;
    const s = document.createElement("script");
    s.src = API; s.async = true; s.onerror = reject;
    document.head.appendChild(s);
  });
  return window.__jciSpotify;
}

export function initMusic(root: ShadowRoot): void {
  const jr = root.querySelector(".jr");
  if (!jr) return;
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "jmusic"; btn.innerHTML = ICON;
  btn.setAttribute("aria-label", "Play music: Viva La Vida on Spotify");
  btn.setAttribute("aria-expanded", "false");
  const panel = document.createElement("div");
  panel.className = "jmusicp"; panel.id = "jmusicp";
  btn.setAttribute("aria-controls", "jmusicp");
  jr.append(panel, btn);

  let started = false;
  const show = (on: boolean) => { panel.classList.toggle("on", on); btn.setAttribute("aria-expanded", String(on)); };
  // if Spotify's script can't load, the plain embed still lets the guest press play
  const plain = () => {
    panel.innerHTML = `<iframe title="Viva La Vida on Spotify" src="https://open.spotify.com/embed/track/${TRACK}?utm_source=generator&theme=0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;
  };

  btn.addEventListener("click", () => {
    if (started) { show(!panel.classList.contains("on")); return; }
    started = true; show(true);
    const slot = document.createElement("div");
    panel.append(slot);
    let done = false;
    const fallback = setTimeout(() => { if (!done) { done = true; plain(); } }, 6000);
    loadApi().then((api) => {
      if (done) return;
      api.createController(slot, { uri: `spotify:track:${TRACK}`, width: "100%", height: 80 }, (c) => {
        done = true; clearTimeout(fallback);
        c.addListener("ready", () => { try { c.play(); } catch { /* the guest presses play in the card */ } });
        c.addListener("playback_update", (e) => btn.classList.toggle("playing", !e.data.isPaused));
        const f = panel.querySelector("iframe");
        if (f) f.title = "Viva La Vida on Spotify";
      });
    }).catch(() => { if (!done) { done = true; clearTimeout(fallback); plain(); } });
  });
}
