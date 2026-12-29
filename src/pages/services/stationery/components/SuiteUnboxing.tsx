import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";

// A suite, unboxed: the envelope sits alone with the invitation tucked inside; the
// invitation lifts out and both settle, the cards slide out from behind it, and the
// illustrations rise in. It ends on exactly the original flat-lay.
//
// Each suite's layers are cut from its photo (public/services/stationery/<suite>): full-canvas
// transparent images sharing one coordinate system. Parts hidden in the photo (under another
// piece) were rebuilt, so any piece can move. "pocket" is the envelope's front, drawn in front
// of the invitation while it's still inside.

type Layer = { name: string; z: number; role: "env" | "pocket" | "inv" | "card" | "tile"; cx: number; cy: number };
type Pose = { x: number; y: number; scale: number; rot: number };
type Suite = {
  dir: string;
  w: number;
  h: number;
  alt: string;
  layers: Layer[];
  /** Where the envelope sits (centre, % of the canvas) and how big, at the start. */
  env: { x: number; y: number; scale: number };
  /** The invitation tucked in, then lifted clear of the pocket. */
  inv: { start: Pose; lift: Pose };
};

const L = (name: string, z: number, role: Layer["role"], cx: number, cy: number): Layer => ({ name, z, role, cx, cy });

const SUITES: Record<"essential" | "signature" | "heirloom", Suite> = {
  essential: {
    dir: "/services/stationery/essential",
    w: 1048,
    h: 1017,
    alt: "The Essential suite: a Mediterranean watercolour invitation, entourage card, details card, monogram and three illustrations, with a blue envelope lined in watercolour stripes",
    layers: [
      // a soft blue envelope lined with watercolour stripes, open, so the liner shows
      L("envelope-blue", 1, "env", 26.2, 43.5),
      L("pocket-blue", 50, "pocket", 26.2, 43.5),
      L("med-monogram", 1, "tile", 15.94, 85.84),
      L("med-garden", 1, "tile", 36.07, 86.04),
      L("med-lemons", 1, "tile", 56.87, 85.84),
      L("med-still", 1, "tile", 77.10, 86.23),
      L("med-details", 3, "card", 83.78, 22.22),
      L("med-entourage", 3, "card", 83.59, 59.59),
      L("med-invitation", 4, "inv", 49.33, 40.02),
    ],
    env: { x: 50, y: 56, scale: 1.12 },
    inv: { start: { x: 50.5, y: 66, scale: 0.6, rot: 0 }, lift: { x: 50.5, y: 33, scale: 0.7, rot: 1 } },
  },
  signature: {
    dir: "/services/stationery/signature",
    w: 1146,
    h: 1002,
    alt: "The Signature suite: a tropical watercolour invitation, entourage, details, map and RSVP cards, a monogrammed belly band and five illustrations, with a plum envelope lined in tropical flowers, leaves and birds",
    layers: [
      L("trop-envelope", 1, "env", 23.12, 34.93),
      L("trop-palm", 1, "tile", 85.95, 32.93),
      L("trop-band", 2, "card", 68.94, 11.18),
      L("trop-details", 3, "card", 68.59, 33.73),
      L("trop-map", 3, "card", 66.49, 64.67),
      L("trop-entourage", 4, "card", 86.04, 58.08),
      L("trop-rsvp", 3, "card", 43.37, 69.66),
      L("trop-invitation", 4, "inv", 43.63, 32.73),
      L("trop-bouquet", 2, "tile", 14.83, 69.86),
      L("trop-peacock", 5, "tile", 21.82, 88.32),
      L("trop-hornbill", 5, "tile", 52.36, 88.82),
      L("trop-orchids", 2, "tile", 82.02, 88.02),
      L("trop-pocket", 50, "pocket", 23.12, 34.93),
    ],
    env: { x: 50, y: 52, scale: 1.2 },
    inv: { start: { x: 50, y: 64, scale: 0.7, rot: 0 }, lift: { x: 50, y: 32, scale: 0.75, rot: 1 } },
  },
  heirloom: {
    dir: "/services/stationery/heirloom",
    w: 1200,
    h: 1010,
    alt: "The Heirloom suite: a Moroccan courtyard in watercolour, with a save the date, gatefold invitation, entourage, details, map, fan timeline, RSVP, menu, bar card, place card, table number, favor tag, welcome sign, seating chart and thank you card, and a sage green envelope lined in blue tiles",
    layers: [
      L("riad-envelope", 1, "env", 50, 25.94),
      L("riad-welcome", 3, "card", 12.5, 18.22),
      L("riad-map", 2, "card", 28.83, 17.03),
      L("riad-fan", 3, "card", 82.67, 12.87),
      L("riad-thanks", 3, "card", 90.5, 66.93),
      L("riad-details", 2, "card", 10.17, 47.52),
      L("riad-invitation", 4, "inv", 50, 49.7),
      L("riad-menu", 5, "card", 49.33, 78.81),
      L("riad-place", 3, "card", 72.83, 32.28),
      L("riad-rsvp", 3, "card", 10.5, 80.4),
      L("riad-lantern", 5, "card", 26.83, 42.57),
      L("riad-entourage", 3, "card", 29, 81.39),
      L("riad-bar", 5, "card", 74, 53.96),
      L("riad-seating", 3, "card", 71.5, 81.78),
      L("riad-savedate", 4, "card", 90.17, 38.81),
      L("riad-tag", 6, "card", 95.17, 85.94),
      L("riad-cat", 6, "tile", 87.5, 92.57),
      L("riad-roses", 6, "tile", 26.5, 60.1),
      L("riad-blooms", 6, "tile", 65.58, 94.85),
      L("riad-pocket", 50, "pocket", 50, 25.94),
    ],
    env: { x: 50, y: 52, scale: 1.3 },
    inv: { start: { x: 50, y: 64, scale: 0.8, rot: -2 }, lift: { x: 50, y: 31, scale: 0.88, rot: 1 } },
  },
};

export default function SuiteUnboxing({ suite }: { suite: keyof typeof SUITES }) {
  const S = SUITES[suite];
  const box = useRef<HTMLDivElement | null>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);

  // The opening pose is set before the first paint, so the finished picture never flashes.
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !box.current) return;
    const q = gsap.utils.selector(box);
    const one = (n: string) => q(`[data-l="${n}"]`);
    const env = S.layers.find((l) => l.role === "env")!;
    const inv = S.layers.find((l) => l.role === "inv")!;
    const pocket = one(S.layers.find((l) => l.role === "pocket")!.name);
    const envEls = [...one(env.name), ...pocket];
    const invEl = one(inv.name);
    const cards = S.layers.filter((l) => l.role === "card").sort((a, b) => a.z - b.z || Math.hypot(a.cx - inv.cx, a.cy - inv.cy) - Math.hypot(b.cx - inv.cx, b.cy - inv.cy));
    const tiles = S.layers.filter((l) => l.role === "tile").sort((a, b) => a.cx - b.cx);
    // Every layer is the full canvas, so xPercent / yPercent are % of the canvas.
    const pose = (l: Layer, p: Pose) => ({ xPercent: p.x - l.cx, yPercent: p.y - l.cy, scale: p.scale, rotation: p.rot, transformOrigin: `${l.cx}% ${l.cy}%` });
    const ctx = gsap.context(() => {
      gsap.set(envEls, { xPercent: S.env.x - env.cx, yPercent: S.env.y - env.cy, scale: S.env.scale, transformOrigin: `${env.cx}% ${env.cy}%` });
      gsap.set(invEl, { ...pose(inv, S.inv.start), zIndex: 450 });
      cards.forEach((c) => gsap.set(one(c.name), { xPercent: (inv.cx - c.cx) * 0.18, yPercent: (inv.cy - c.cy) * 0.18, opacity: 0 }));
      gsap.set(tiles.flatMap((t) => one(t.name)), { yPercent: 6, opacity: 0 });
      const t = gsap.timeline({ paused: true, defaults: { ease: "power3.inOut" } });
      // Out of the envelope, growing a little; once clear of the pocket it comes in front.
      t.to(invEl, { ...pose(inv, S.inv.lift), duration: 0.9, ease: "power2.out" }, 0.45)
        .set(invEl, { zIndex: 550 }, 1.35)
        // Both settle into the flat-lay; then the pocket (the same pixels as the envelope)
        // steps away and the invitation takes its own place in the stack.
        .to(envEls, { xPercent: 0, yPercent: 0, scale: 1, duration: 0.95 }, 1.3)
        .to(invEl, { xPercent: 0, yPercent: 0, scale: 1, rotation: 0, duration: 0.95 }, 1.35)
        .set(pocket, { autoAlpha: 0 }, 2.3)
        .set(invEl, { zIndex: inv.z * 10 }, 2.3);
      // The cards slide out from behind the invitation, lower ones first, then the illustrations.
      const step = Math.min(0.12, 0.9 / Math.max(cards.length, 1));
      cards.forEach((c, i) => t.to(one(c.name), { xPercent: 0, yPercent: 0, opacity: 1, duration: 0.8, ease: "power3.out" }, 1.95 + i * step));
      t.to(tiles.flatMap((x) => one(x.name)), { yPercent: 0, opacity: 1, duration: 0.65, ease: "power2.out", stagger: Math.min(0.12, 0.8 / tiles.length) }, 1.95 + cards.length * step + 0.1);
      tl.current = t;
    }, box);
    return () => ctx.revert();
  }, [S]);

  // Plays when the picture is well into view.
  useEffect(() => {
    const el = box.current;
    if (!el || !tl.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          tl.current?.play();
          io.disconnect();
        }
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [S]);

  return (
    <div ref={box} className="relative isolate w-full" style={{ aspectRatio: `${S.w} / ${S.h}` }} role="img" aria-label={S.alt}>
      {S.layers.map((l) => (
        <img
          key={l.name}
          data-l={l.name}
          src={`${S.dir}/${l.name}.webp`}
          alt=""
          aria-hidden
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full select-none will-change-transform"
          style={{ zIndex: l.z * 10 }}
        />
      ))}
    </div>
  );
}
