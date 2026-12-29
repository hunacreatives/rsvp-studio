import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { lenisRef } from "@/lib/lenis";
import {
  FeatureIconStyles,
  MusicIcon,
  type MusicTint,
} from "@/pages/home/components/FeatureIcon";

/*
 * Silver device mockups for the case studies, drawn in CSS (no product photos): a 14-inch
 * MacBook Pro-style laptop (thin black bezels, the notch, a light menu bar, the aluminium base with
 * its thumb scoop) and an iPhone (silver band, Dynamic Island, side buttons). Each screen shows the
 * live site at that device's own size, so the layout is the one guests really get.
 *
 * Every detail is sized in container units (cqw: 1% of the device's width), so a device keeps its
 * proportions at any size. Pass the device's width as a CSS length.
 */

type DeviceType = "laptop" | "phone";

// The screens' sizes in CSS pixels: a 14" MacBook Pro's default (1512×982, less its 24px menu bar)
// and an iPhone 17 Pro (402×874).
const SCREEN: Record<DeviceType, { width: number; height: number }> = {
  laptop: { width: 1512, height: 958 },
  phone: { width: 402, height: 874 },
};

// Touch screens' "Tap to explore": a white pill (no frosted blur: see the iframe filter), its little moving glyph drawn in index.css.
const HINT =
  "inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-white py-2 pl-3 pr-3.5 text-[12px] leading-none tracking-caption text-[var(--ink)] shadow-[0_8px_24px_-10px_rgba(0,7,39,0.4)] ring-1 ring-black/[0.06]";

/**
 * For a site with music. A site from another domain can't be muted from here, so a screen asks
 * before it's used, and only the one the visitor says yes to is live: when another screen takes
 * over, this one reloads, which stops its music (no two songs at once). "Not now" opens the site
 * too: at `quietSrc` when it has one, the site past its cover with no music.
 */
export type Sound = {
  live: boolean;
  onLive: () => void;
  tint?: MusicTint;
  quietSrc?: string;
};

// Brushed aluminium, catching the light along its edges.
const SILVER =
  "linear-gradient(135deg, #f3f4f6 0%, #c9ccd1 26%, #eef0f2 52%, #b6b9bf 78%, #e4e6e9 100%)";

// Wheel events inside a cross-origin iframe chain to the page once the embedded site can't scroll
// further (or never scrolls, like an intro screen), and CSS overscroll-behavior on the <iframe>
// can't stop that. So while a mouse is over a screen, freeze the page scroll itself.
// gutter: stable keeps the scrollbar's space so nothing shifts sideways.
function lockPageScroll(locked: boolean) {
  const root = document.documentElement.style;
  if (locked) {
    lenisRef.current?.stop();
    root.overflow = "hidden";
    root.scrollbarGutter = "stable";
  } else {
    root.overflow = "";
    root.scrollbarGutter = "";
    lenisRef.current?.start();
  }
}

/** The live site, scaled to fill the screen it's given. */
function LiveScreen({
  type,
  src,
  title,
  sound,
  children,
}: {
  type: DeviceType;
  src: string;
  title: string;
  sound?: Sound;
  children?: ReactNode;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0);
  const { width, height } = SCREEN[type];
  // Touch screens: a swipe that starts on an embedded site scrolls the site, not the page, so a
  // big screen could trap the visitor. Keep it still until they tap "Tap to explore", and offer
  // "Done" to hand scrolling back.
  const [isTouch] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(hover: none)").matches,
  );
  const [exploring, setExploring] = useState(false);
  // Too small to use by touch (the laptop on a phone): just a picture.
  const tooSmall = scale > 0 && scale < 0.3;
  // A site with music waits behind a question until the visitor says yes on this screen.
  const gated = !!sound && !sound.live;
  const [asking, setAsking] = useState(false);
  const [frameKey, setFrameKey] = useState(0);
  const [quiet, setQuiet] = useState(false);
  const wasLive = useRef(false);
  const hasSound = !!sound;
  const live = !!sound?.live;
  useEffect(() => {
    if (!hasSound) return;
    if (wasLive.current && !live) {
      setFrameKey((k) => k + 1); // another screen took over: reload this one, which stops its music
      setExploring(false);
      setQuiet(false);
    }
    wasLive.current = live;
  }, [hasSound, live]);
  const openSite = () => {
    setAsking(false);
    setExploring(true);
    sound?.onLive();
  };
  const openQuietly = () => {
    openSite();
    if (!sound?.quietSrc) return;
    setQuiet(true);
    setFrameKey((k) => k + 1); // a fresh frame, so the change of address stays out of the Back button
  };

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) =>
      setScale(entries[0].contentRect.width / width),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Release the lock if we navigate away mid-hover.
  useEffect(() => () => lockPageScroll(false), []);

  return (
    <div
      ref={wrapRef}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse" || gated) return;
        lockPageScroll(true);
      }}
      onPointerLeave={() => lockPageScroll(false)}
      className="relative w-full overflow-hidden bg-white"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {scale > 0 && (
        <iframe
          key={frameKey}
          src={quiet && sound?.quietSrc ? sound.quietSrc : src}
          title={title}
          width={width}
          height={height}
          className="absolute left-0 top-0"
          style={{
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            border: 0,
            // While the music question is open the site blurs behind it: a filter on the iframe
            // itself (a backdrop blur over it renders wrongly). Divided by the scale, so the blur
            // looks the same on the laptop and the phone.
            filter: asking ? `blur(${(7 / scale).toFixed(1)}px)` : undefined,
            transition: "filter 0.35s cubic-bezier(0.32, 0.72, 0, 1)",
            pointerEvents:
              gated || (isTouch && !exploring) || (isTouch && tooSmall)
                ? "none"
                : undefined,
          }}
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        />
      )}
      {children}
      {gated && scale > 0 && !tooSmall && (
        <>
          {/* the first click (or tap) asks instead of starting the music */}
          <button
            type="button"
            onClick={() => setAsking(true)}
            aria-label={`${title}: this site comes with music`}
            className={`absolute inset-0 z-20 flex items-end justify-center pb-[7%] ${asking ? "pointer-events-none" : ""}`}
          >
            {isTouch && !asking && (
              <span className={HINT}>
                <span className="tap-dot" aria-hidden />
                Tap to explore
              </span>
            )}
          </button>
          {/* Only there while open. No backdrop blur here: over a scaled cross-origin iframe Chrome
              draws one wrongly, as a dark band across the screen; the iframe blurs itself instead. */}
          {asking && (
            <div
              role="dialog"
              aria-label="This site comes with music"
              className="sound-ask absolute inset-0 z-30 flex items-center justify-center bg-white/15 p-[6%]"
              onClick={(e) => e.target === e.currentTarget && setAsking(false)}
            >
              <div className="w-full max-w-[17rem] rounded-[18px] bg-white px-3.5 pb-3.5 pt-5 text-center shadow-[0_6px_20px_-12px_rgba(0,7,39,0.18)] ring-1 ring-black/[0.05]">
                {/* the home page's "Music & Media" icon, in this site's colours */}
                <FeatureIconStyles />
                <MusicIcon
                  tint={sound?.tint}
                  className="mx-auto block text-[40px]"
                />
                <p className="mt-1.5 font-display text-[15px] font-semibold leading-snug text-[var(--ink)]">
                  This one comes with music
                </p>
                <p className="mt-0.5 text-[12px] leading-caption tracking-caption text-[var(--slate)]">
                  Want to hear it as guests do?
                </p>
                <button
                  type="button"
                  onClick={openSite}
                  className="btn btn-primary mt-3.5 w-full whitespace-nowrap !px-3 !py-[8px] !text-[12.5px] !font-normal !normal-case !tracking-normal !shadow-none"
                >
                  Play with sound
                </button>
                <button
                  type="button"
                  onClick={openQuietly}
                  className="text-link mt-1 min-h-9 w-full text-[13px]"
                >
                  Not now
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {!gated &&
        isTouch &&
        scale > 0 &&
        !tooSmall &&
        (exploring ? (
          <button
            type="button"
            onClick={() => {
              setExploring(false);
              if (sound) {
                setFrameKey((k) => k + 1);
                wasLive.current = false;
              }
            }}
            className="absolute right-3 top-[12%] z-20 inline-flex min-h-[36px] items-center rounded-full bg-black/75 px-4 text-[13px] text-white"
          >
            Done
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setExploring(true)}
            aria-label={`Tap to explore ${title}`}
            className="absolute inset-0 z-20 flex items-end justify-center pb-[7%]"
          >
            <span className={HINT}>
              <span className="tap-dot" aria-hidden />
              Tap to explore
            </span>
          </button>
        ))}
    </div>
  );
}

function MacBook({
  src,
  title,
  sound,
}: {
  src: string;
  title: string;
  sound?: Sound;
}) {
  return (
    <div className="relative" style={{ containerType: "inline-size" }}>
      {/* the lid: an aluminium rim around a black glass bezel */}
      <div
        className="relative rounded-t-[2.6cqw] rounded-b-[0.6cqw] p-[0.42cqw] shadow-[0_0_0_0.08cqw_rgba(0,0,0,0.12)]"
        style={{ background: SILVER }}
      >
        <div className="rounded-t-[2.3cqw] rounded-b-[0.35cqw] bg-[#0a0a0b] px-[1.05cqw] pb-[1.35cqw] pt-[1.05cqw]">
          <div className="relative overflow-hidden rounded-t-[1.1cqw] rounded-b-[0.15cqw]">
            {/* the menu bar, the notch dipping into it (the camera inside) */}
            <div className="relative h-[1.54cqw] border-b border-black/[0.06] bg-[#ececee]">
              <span className="absolute left-1/2 top-0 h-full w-[8.6cqw] -translate-x-1/2 rounded-b-[0.7cqw] bg-[#0a0a0b]">
                <span className="absolute left-1/2 top-1/2 h-[0.42cqw] w-[0.42cqw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1d2330] ring-[0.08cqw] ring-[#2b3140]" />
              </span>
            </div>
            <LiveScreen type="laptop" src={src} title={title} sound={sound} />
          </div>
        </div>
      </div>
      {/* the hinge, then the base seen from the front: a little wider, its thumb scoop in the middle */}
      <div className="mx-auto h-[0.5cqw] w-[96%] bg-gradient-to-b from-[#3a3b3e] to-[#8d9095]" />
      <div
        className="relative -mx-[6.5cqw] h-[2.1cqw]"
        style={{
          background:
            "linear-gradient(to bottom, #f1f2f4 0%, #d8dadd 28%, #b4b7bc 70%, #8f9297 100%)",
          borderRadius: "0 0 7cqw 7cqw / 0 0 2cqw 2cqw",
        }}
      >
        <span
          className="absolute left-1/2 top-0 h-[0.85cqw] w-[15cqw] -translate-x-1/2 rounded-b-[1.2cqw]"
          style={{ background: "linear-gradient(to bottom, #b9bcc1, #dcdee1)" }}
        />
      </div>
      {/* its shadow on the table */}
      <div
        aria-hidden
        className="mx-auto -mt-[0.4cqw] h-[2.4cqw] w-[104%] -translate-x-[2%] rounded-[50%] bg-black/25 blur-[1.4cqw]"
      />
    </div>
  );
}

function IPhone({
  src,
  title,
  sound,
}: {
  src: string;
  title: string;
  sound?: Sound;
}) {
  const button = (
    side: "left" | "right",
    top: string,
    height: string,
  ): CSSProperties => ({
    position: "absolute",
    [side]: "-0.9cqw",
    top,
    height,
    width: "1.3cqw",
    borderRadius: side === "left" ? "0.6cqw 0 0 0.6cqw" : "0 0.6cqw 0.6cqw 0",
    background:
      side === "left"
        ? "linear-gradient(to right, #a9adb3, #e3e5e8)"
        : "linear-gradient(to left, #a9adb3, #e3e5e8)",
  });
  return (
    <div className="relative" style={{ containerType: "inline-size" }}>
      {/* the Action button and volume on the left, the side button on the right */}
      <span aria-hidden style={button("left", "17%", "6.5%")} />
      <span aria-hidden style={button("left", "26%", "10.5%")} />
      <span aria-hidden style={button("left", "38.5%", "10.5%")} />
      <span aria-hidden style={button("right", "28%", "15%")} />
      {/* the silver band, the black bezel, the screen with the Dynamic Island over it */}
      <div
        className="relative rounded-[17cqw] p-[1.9cqw] shadow-[0_3.5cqw_9cqw_-3cqw_rgba(0,7,39,0.45)]"
        style={{ background: SILVER }}
      >
        <div className="rounded-[15.1cqw] bg-[#0a0a0b] p-[2.6cqw]">
          <div
            className="relative overflow-hidden rounded-[12.4cqw]"
            style={{ transform: "translateZ(0)" }}
          >
            <LiveScreen type="phone" src={src} title={title} sound={sound}>
              <span
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-[2.4cqw] z-10 h-[8.4cqw] w-[28.4cqw] -translate-x-1/2 rounded-full bg-[#0a0a0b]"
              />
            </LiveScreen>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DeviceFrame({
  type,
  src,
  title,
  width,
  className = "",
  style,
  sound,
}: {
  type: DeviceType;
  src: string;
  title: string;
  /** the whole device's width, as a CSS length */
  width: string;
  className?: string;
  style?: CSSProperties;
  /** for a site with music: whether this screen is the one playing, and how to make it so */
  sound?: Sound;
}) {
  return (
    <div className={className} style={{ width, ...style }}>
      {type === "laptop" ? (
        <MacBook src={src} title={title} sound={sound} />
      ) : (
        <IPhone src={src} title={title} sound={sound} />
      )}
    </div>
  );
}
