import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Land on the section a link names (/build#pricing): the router doesn't scroll to hashes.
 * Pictures and designs still loading above it push the section down, so it's held in place
 * for a few seconds, or until the visitor scrolls. How much space sits above the heading is
 * the section's own scroll-mt, on top of the 80px every jump gets (scroll-padding in index.css).
 */
export function useLandOnHash() {
  const { hash, key } = useLocation();
  useEffect(() => {
    const id = decodeURIComponent(hash.slice(1));
    if (!id) return;
    const land = () => document.getElementById(id)?.scrollIntoView({ behavior: "instant", block: "start" });
    const input = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    const watch = new ResizeObserver(land);
    const stop = () => {
      watch.disconnect();
      window.clearTimeout(end);
      input.forEach((e) => window.removeEventListener(e, stop));
    };
    // After ScrollToTop (a parent effect), which runs once this page has rendered.
    const start = window.setTimeout(() => {
      land();
      watch.observe(document.body);
    }, 0);
    const end = window.setTimeout(stop, 5000);
    input.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    return () => {
      window.clearTimeout(start);
      stop();
    };
  }, [hash, key]);
}
