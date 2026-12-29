import { useEffect, useRef, useState } from "react";

/**
 * Mesa seating a wedding, on a loop: the same recording of the real editor as Mesa's own page
 * (public/tools/mesa). It loads when the band first comes into view and plays only while it's
 * on screen. Reduced motion shows the finished plan, still.
 */
export default function MesaRecording() {
  const frame = useRef<HTMLSpanElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const [calm] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [load, setLoad] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = frame.current;
    if (!el || calm) return;
    // Phones hide this frame (they get SeatingArt), so there it never loads.
    const io = new IntersectionObserver(
      ([e]) => {
        setInView(e.isIntersecting);
        if (e.isIntersecting) setLoad(true);
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [calm]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (inView) void v.play().catch(() => {});
    else v.pause();
  }, [inView, load]);

  return (
    <span ref={frame} className="relative block aspect-[16/10] w-full overflow-hidden rounded-[10px]">
      <img
        src={calm ? "/tools/mesa/editor-1440.webp" : "/tools/mesa/editor-seating-poster.webp"}
        alt="Mesa’s editor seating every guest at a wedding"
        loading="lazy"
        className="block h-full w-full object-cover object-left-top"
      />
      {load ? <video ref={video} src="/tools/mesa/editor-seating.mp4" muted loop playsInline aria-hidden className="absolute inset-0 h-full w-full object-cover object-left-top" /> : null}
    </span>
  );
}
