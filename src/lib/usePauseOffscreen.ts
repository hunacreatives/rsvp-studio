import { useEffect, type RefObject } from "react";

/**
 * Holds the looping CSS animations of every section (direct child) that's off screen, and lets them
 * carry on just before it scrolls in (`[data-offscreen]` in index.css). The home page has about a
 * hundred small loops; left running below the fold they kept the browser recalculating the layout
 * all the time, and the hero's moving cards and clips stuttered.
 */
export function usePauseOffscreen(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute("data-offscreen", !e.isIntersecting)), { rootMargin: "150px 0px" });
    const sections = [...el.children];
    sections.forEach((s) => io.observe(s));
    return () => {
      io.disconnect();
      sections.forEach((s) => s.removeAttribute("data-offscreen"));
    };
  }, [ref]);
}
