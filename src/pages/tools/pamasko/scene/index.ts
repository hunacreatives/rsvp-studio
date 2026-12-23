// Pamasko's 3D scene. This file pulls in three.js: pages should load it lazily (TreeCanvas, or a
// dynamic import), and take colours from ./palette, which has no three.js in it.
export { createScene, webglAvailable, type PamaskoScene } from "./engine";
export { createGiftPreview, giftStills } from "./preview";
export { SKY } from "./palette";
export { MAX_GIFTS } from "./gifts";
