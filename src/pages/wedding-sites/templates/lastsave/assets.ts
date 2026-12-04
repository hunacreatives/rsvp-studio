import { createElement, type CSSProperties } from "react";
import { FRAMES } from "./frames";

export { FRAMES };
export type PieceName = keyof typeof FRAMES;

/** A Last Save render (public/event-templates/lastsave; made by ~/rsvp-teaser/lastsave). */
export const A = (name: string) => `/event-templates/lastsave/${name}.webp?v=1`;

/**
 * A rendered piece at true scale: `--ppm` (pixels per metre, set on the page) times its frame, with its
 * object's origin on --x/--y (set by the piece's class in styles.ts, or `at`). Its shadow comes with it.
 */
export function piece(name: PieceName, cls: string, at?: { x: string; y: string }) {
  const f = FRAMES[name];
  const style = {
    ["--ox" as string]: f.x0,
    ["--oy" as string]: f.y1,
    width: `calc(${(f.x1 - f.x0).toFixed(4)} * var(--ppm))`,
    ...(at ? { ["--x" as string]: at.x, ["--y" as string]: at.y } : {}),
  } as CSSProperties;
  return createElement("img", { className: `ls-pc ${cls}`, src: A(name), alt: "", "aria-hidden": true, draggable: false, style });
}
