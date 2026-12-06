// The jci36 music (Dec 6): "Viva La Vida" (The Regency Philharmonic Orchestra), with a round button in
// the lower right drawn in the invite's magenta and cream rather than Spotify green.
// - Plays by itself when the guest taps the seal (Francis: "plays automatically", on iPhones too).
//   Browsers only allow sound after a tap, and the seal is everyone's first tap.
// - What plays is Spotify's own 30-second preview of the track, looping, in a plain audio element on
//   this page: that's the only way it starts on iPhones, where Safari won't let a page start Spotify's
//   player (it wants a tap inside the player itself). Francis chose this knowing it plays Spotify's
//   clip outside Spotify's player and that Spotify may change or remove the link.
// - If the clip stops loading, it falls back to Spotify's player (the Dec 6 first version): it starts on
//   the seal tap where the browser allows it, and otherwise the button opens the player to press play.
// - The button pauses and resumes; a ring pulses while it plays. It pauses while the tab is hidden.
// - Not added to port.py (the generator): page.ts already carries hand edits, see the git log.

const TRACK = "4XyRyG7V8HXi9XiT1007MY";   // Viva La Vida, The Regency Philharmonic Orchestra (instrumental)
// Spotify's 30-second preview of TRACK ("audioPreview" in open.spotify.com/embed/track/<TRACK>)
const CLIP = "https://p.scdn.co/mp3-preview/f3ce5d36a064dfed25c0db828855459005adbc53";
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
/* the fallback: Spotify's player, loaded out of sight, shown only when the guest needs to press play in it */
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
  const panel = document.createElement("div");
  panel.className = "jmusicp"; panel.id = "jmusicp";
  jr.append(panel, btn);

  let playing = false, want = false;
  const setPlaying = (on: boolean) => {
    playing = on;
    btn.classList.toggle("playing", on);
    btn.setAttribute("aria-label", on ? "Pause the music (Viva La Vida)" : "Play the music (Viva La Vida)");
  };
  setPlaying(false);

  // ---- the clip: a plain audio element, so the seal tap itself starts it (iPhones included)
  const audio = new Audio();
  audio.loop = true; audio.preload = "auto";
  jr.append(audio);   // in the page, so leaving the invite (it's removed) stops the music
  let clipOk = true;
  const loadClip = () => { if (!audio.src) { audio.src = CLIP; audio.load(); } };
  audio.addEventListener("playing", () => setPlaying(true));
  audio.addEventListener("pause", () => setPlaying(false));
  audio.addEventListener("error", () => {
    if (!clipOk) return;
    clipOk = false; setPlaying(false);
    spotify.load();
    if (want) spotify.play();
  });
  const playClip = () => { loadClip(); audio.play().catch(() => {}); };   // called inside the tap, never later

  // ---- the fallback: Spotify's player (needs a tap inside it on some phones)
  const spotify = (() => {
    const slot = document.createElement("div");
    panel.append(slot);
    let ctrl: Controller | null = null, ready = false, started = false, plain = false, loading = false;
    const show = (on: boolean) => { panel.classList.toggle("on", on); btn.setAttribute("aria-expanded", String(on)); };
    const usePlain = () => {
      if (ctrl || plain) return;
      plain = true;
      panel.innerHTML = `<iframe title="Viva La Vida on Spotify" src="https://open.spotify.com/embed/track/${TRACK}?utm_source=generator" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;
    };
    const load = () => {
      if (loading) return;
      loading = true;
      btn.setAttribute("aria-controls", "jmusicp");
      const fallback = setTimeout(usePlain, 10000);
      loadApi().then((api) => {
        if (plain) return;
        api.createController(slot, { uri: `spotify:track:${TRACK}`, width: "100%", height: 80 }, (c) => {
          ctrl = c; clearTimeout(fallback);
          const f = panel.querySelector("iframe");
          if (f) f.title = "Viva La Vida on Spotify";
          c.addListener("ready", () => { ready = true; if (want && !started) { started = true; c.play(); } });
          c.addListener("playback_update", (e) => setPlaying(!e.data.isPaused));
        });
      }).catch(() => { clearTimeout(fallback); usePlain(); });
    };
    const play = () => { load(); if (ctrl && ready && !started) { started = true; ctrl.play(); } };
    const tap = () => {
      if (plain || panel.classList.contains("on")) { show(!panel.classList.contains("on")); return; }
      if (!started) play(); else ctrl?.togglePlay();
      if (!playing) setTimeout(() => { if (!playing) show(true); }, 1500);
    };
    return { load, play, tap };
  })();

  // ---- the seal tap starts it
  const start = () => {
    if (want) return;
    want = true;
    if (clipOk) playClip(); else spotify.play();
  };
  if (autoplay) {
    setTimeout(loadClip, 1200);   // buffer while the guest looks at the envelope (its picture loads first)
    root.getElementById("opener")?.addEventListener("click", start, { once: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      removeEventListener("keydown", onKey);
      start();
    };
    addEventListener("keydown", onKey);
  }

  btn.addEventListener("click", () => {
    want = true;
    if (!clipOk) { spotify.tap(); return; }
    if (audio.paused) playClip(); else audio.pause();
  });

  // quiet while the guest is in another tab or app; back on when they return (if it was playing)
  let resume = false;
  document.addEventListener("visibilitychange", () => {
    if (!clipOk) return;
    if (document.hidden) { resume = !audio.paused; audio.pause(); }
    else if (resume) { resume = false; audio.play().catch(() => {}); }
  });
}
