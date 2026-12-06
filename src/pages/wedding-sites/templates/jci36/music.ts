// The jci36 music (Dec 6): "Viva La Vida" (The Regency Philharmonic Orchestra) from Spotify, with a
// round button in the lower right drawn in the invite's magenta and cream rather than Spotify green.
// - Plays by itself when the guest taps the seal (Francis: "plays automatically"). Browsers don't let
//   sound start before the visitor has tapped something, and the seal is everyone's first tap, so
//   Spotify's player loads quietly while the envelope waits and starts the song on that tap.
// - The button shows once the envelope has opened (.revealed): a ring pulses while the song plays, and
//   a tap pauses or resumes it. If the browser still won't let the page start it (some iPhones), the
//   tap opens Spotify's own small player above the button so the guest can press play there.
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
/* Spotify's player: loaded out of sight (it has to exist to play), shown only when the guest needs it */
.jmusicp{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:calc(max(18px,env(safe-area-inset-bottom)) + 62px);z-index:45;
  width:min(320px,calc(100vw - 36px));height:80px;border-radius:12px;overflow:hidden;background:var(--mag);
  box-shadow:0 10px 30px rgba(120,10,60,.28);transform-origin:100% 100%;
  transition:opacity .25s ease,transform .3s cubic-bezier(.2,.7,.2,1),visibility 0s linear .3s;
  opacity:0;transform:translateY(8px) scale(.96);visibility:hidden;pointer-events:none}
.jmusicp.on{opacity:1;transform:none;visibility:visible;pointer-events:auto;transition-delay:0s}
.jmusicp iframe{display:block;width:100%;height:80px;border:0}
`;

// Spotify's mark, simplified: a disc with three sound arcs, in the invite's colours
const ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.6" fill="none" stroke="currentColor" stroke-width="1.5"/>
<path d="M6.6 9.3c3.6-1.1 7.7-.8 10.9 1M7.2 12.4c3-.8 6.3-.5 8.9 1M7.8 15.3c2.3-.6 4.8-.4 6.8.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;

type Controller = { play(): void; togglePlay(): void; addListener(ev: string, fn: (e: { data: { isPaused: boolean } }) => void): void };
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

/** autoplay: start the song on the guest's tap on the seal (the live invite; not the builder preview). */
export function initMusic(root: ShadowRoot, { autoplay }: { autoplay: boolean }): void {
  const jr = root.querySelector(".jr");
  if (!jr) return;
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "jmusic"; btn.innerHTML = ICON;
  btn.setAttribute("aria-controls", "jmusicp");
  const panel = document.createElement("div");
  panel.className = "jmusicp"; panel.id = "jmusicp";
  const slot = document.createElement("div");
  panel.append(slot);
  jr.append(panel, btn);

  let ctrl: Controller | null = null, ready = false, want = false, started = false, playing = false, plain = false, loading = false;
  const label = () => btn.setAttribute("aria-label", playing ? "Pause the music (Viva La Vida)" : "Play the music (Viva La Vida)");
  const show = (on: boolean) => { panel.classList.toggle("on", on); btn.setAttribute("aria-expanded", String(on)); };
  label(); show(false);

  // if Spotify's script can't load, the plain embed still lets the guest press play
  const usePlain = () => {
    if (ctrl || plain) return;
    plain = true;
    panel.innerHTML = `<iframe title="Viva La Vida on Spotify" src="https://open.spotify.com/embed/track/${TRACK}?utm_source=generator" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;
  };
  const load = () => {
    if (loading) return;
    loading = true;
    const fallback = setTimeout(usePlain, 10000);
    loadApi().then((api) => {
      if (plain) return;
      api.createController(slot, { uri: `spotify:track:${TRACK}`, width: "100%", height: 80 }, (c) => {
        ctrl = c; clearTimeout(fallback);
        const f = panel.querySelector("iframe");
        if (f) f.title = "Viva La Vida on Spotify";
        c.addListener("ready", () => { ready = true; if (want && !started) { started = true; c.play(); } });
        c.addListener("playback_update", (e) => { playing = !e.data.isPaused; btn.classList.toggle("playing", playing); label(); });
      });
    }).catch(() => { clearTimeout(fallback); usePlain(); });
  };
  const play = () => {
    want = true; load();
    if (ctrl && ready && !started) { started = true; ctrl.play(); }
  };

  if (autoplay) {
    // load while the guest looks at the envelope (after its own picture has had the line to itself)
    setTimeout(load, 1200);
    const op = root.getElementById("opener");
    const onTap = () => { if (!want) play(); };
    op?.addEventListener("click", onTap, { once: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      removeEventListener("keydown", onKey);
      onTap();
    };
    addEventListener("keydown", onKey);
  }

  btn.addEventListener("click", () => {
    if (plain || panel.classList.contains("on")) { show(!panel.classList.contains("on")); return; }
    if (!started) play(); else ctrl?.togglePlay();
    // the browser wouldn't let the page start it: hand the guest Spotify's own play button
    if (!playing) setTimeout(() => { if (!playing) show(true); }, 1500);
  });
}
