// The page's music: a soft loop of our own recap track (public/pamasko/tree-music.m4a, four bars cut
// so the end runs into the start). Browsers only let a page make sound from inside a tap, so it
// starts on the visitor's first tap, click or key anywhere on a Pamasko page, unless they muted it
// (remembered). Web Audio, so the loop has no gap; one player for the visit, so it carries on from
// the landing page to a tree, and stops when they leave Pamasko. It fades out while the tab is
// hidden or another video plays with sound.
import { useSyncExternalStore } from "react";

// AAC first (gapless in every browser that has it); MP3 where it doesn't (Chromium builds without AAC)
const SRCS = ["/pamasko/tree-music.m4a", "/pamasko/tree-music.mp3"];
const VOLUME = 0.34;
const MUTED = "pk-music-off";

let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
let source: AudioBufferSourceNode | null = null;
let buffer: Promise<AudioBuffer | null> | null = null;
let on = false;
let others = 0; // other media playing with sound
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function subscribe(f: () => void) {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}

export function useMusic() {
  return useSyncExternalStore(subscribe, () => on, () => false);
}

function load(c: AudioContext) {
  buffer ??= (async () => {
    for (const src of SRCS) {
      try {
        const r = await fetch(src);
        if (!r.ok) continue;
        return await c.decodeAudioData(await r.arrayBuffer());
      } catch {
        /* try the next format */
      }
    }
    buffer = null;
    return null;
  })();
  return buffer;
}

/** The loop's exact length: four bars at 112 bpm, as cut (376,879 samples at 44.1 kHz). */
const LOOP = 8.546009;
/** Where the loop starts and ends in the decoded file. Browsers drop the encoder's padding, so it
 *  starts at 0; where one didn't, the loop starts at the first sound and runs exactly LOOP long. */
function bounds(b: AudioBuffer): [number, number] {
  if (Math.abs(b.duration - LOOP) < 0.003) return [0, Math.min(b.duration, LOOP)];
  const d = b.getChannelData(0);
  let a = 0;
  while (a < d.length && Math.abs(d[a]) < 1e-3) a++;
  const start = a / b.sampleRate;
  return [start, Math.min(b.duration, start + LOOP)];
}

function fade(to: number, seconds: number) {
  if (!ctx || !gain) return;
  const t = ctx.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setValueAtTime(gain.gain.value, t);
  gain.gain.linearRampToValueAtTime(to, t + seconds);
}

/** Start the audio engine. A phone with no free audio output refuses ("Failed to start the audio
 *  device"); that's not an error: the music stays off and the next tap tries again. */
function wakeUp(c: AudioContext) {
  c.resume().catch(() => undefined);
}

function audible() {
  return on && others === 0 && !document.hidden;
}

let rest = 0;
function apply() {
  if (!ctx) return;
  window.clearTimeout(rest);
  if (audible()) {
    wakeUp(ctx);
    fade(VOLUME, 1.2);
  } else {
    fade(0, 0.35);
    // once it's faded, stop the audio engine too (battery; and on iPhones other apps' music comes back)
    rest = window.setTimeout(() => {
      if (!audible()) ctx?.suspend().catch(() => undefined);
    }, 450);
    if (!on) session("auto");
  }
}

function session(type: "playback" | "auto") {
  try {
    const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (s) s.type = type;
  } catch {
    /* older browsers */
  }
}

let watching = false;
function watch() {
  if (watching) return;
  watching = true;
  document.addEventListener("visibilitychange", apply);
  // play/pause don't bubble; catch them on the way down
  const playing = new Set<HTMLMediaElement>();
  const sync = () => {
    others = [...playing].filter((m) => !m.muted && !m.paused).length;
    apply();
  };
  document.addEventListener("play", (e) => {
    if (e.target instanceof HTMLMediaElement) {
      playing.add(e.target);
      sync();
    }
  }, true);
  for (const type of ["pause", "ended", "emptied", "volumechange"])
    document.addEventListener(type, (e) => {
      if (!(e.target instanceof HTMLMediaElement)) return;
      if (e.target.paused || e.target.ended) playing.delete(e.target);
      sync();
    }, true);
}

const muted = () => {
  try {
    return localStorage.getItem(MUTED) === "1";
  } catch {
    return false;
  }
};
const remember = (off: boolean) => {
  try {
    if (off) localStorage.setItem(MUTED, "1");
    else localStorage.removeItem(MUTED);
  } catch {
    /* private mode */
  }
};

/** The speaker button. Call from the tap itself: phones only let a page make sound from inside one. */
export function toggleMusic() {
  if (on) {
    on = false;
    remember(true);
    emit();
    apply();
    return;
  }
  remember(false);
  // asked for: on iPhones, play even with the ring switch on silent, as a video would
  session("playback");
  start();
}

// the first tap anywhere starts it (the speaker button handles its own tap)
const FIRST = ["pointerup", "touchend", "click", "keydown"] as const;
let armed = false;
const onFirst = (e: Event) => {
  if (e.target instanceof Element && e.target.closest("[data-music]")) return;
  if (muted()) return disarm();
  if (!on) start();
  else if (ctx && ctx.state !== "running") wakeUp(ctx);
  // some browsers only unlock sound on a click or touchend, not the pointerup before it: keep
  // listening until it's actually playing
  if (ctx?.state === "running") disarm();
  else ctx?.addEventListener("statechange", () => ctx?.state === "running" && disarm(), { once: true });
};
function disarm() {
  if (!armed) return;
  armed = false;
  for (const t of FIRST) document.removeEventListener(t, onFirst, true);
}

let pages = 0;
/** A Pamasko page is showing: arm the first-tap start. Returns the cleanup for when it goes. */
export function musicPage() {
  pages++;
  if (!armed && !on && !muted()) {
    armed = true;
    for (const t of FIRST) document.addEventListener(t, onFirst, true);
  }
  return () => {
    pages--;
    // leaving Pamasko, not just going from the landing page to a tree (which shows no header while
    // it loads): stop
    window.setTimeout(() => {
      if (pages > 0 || window.location.pathname.startsWith("/pamasko")) return;
      disarm();
      if (on) {
        on = false;
        emit();
        apply();
      }
    }, 400);
  };
}

function start() {
  on = true;
  emit();
  watch();
  if (!ctx) {
    const AC = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) {
      on = false;
      emit();
      return;
    }
    ctx = new AC();
    gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
  }
  wakeUp(ctx);
  if (source) {
    apply();
    return;
  }
  const c = ctx;
  void load(c).then((b) => {
    if (!b || source || !gain) {
      if (!b) {
        on = false;
        emit();
      }
      return;
    }
    const [a, z] = bounds(b);
    source = c.createBufferSource();
    source.buffer = b;
    source.loop = true;
    source.loopStart = a;
    source.loopEnd = z;
    source.connect(gain);
    source.start(0, a);
    apply();
  });
}
