// Little Prince's painted pieces (public/event-templates/little-prince), cut out of the artwork the
// design was drawn from: the moon, the rose under its glass dome, the little prince on his
// asteroid, two grey planets, a star, a cloud, and the sky's pale
// watercolour wash (8.svg: the painting's sky with the prince painted out). The stars are painted
// after 9.svg's, with a faint cold-press paper tooth (ambientCG Paper001, CC0).

const A = "/event-templates/little-prince/";
export const ART = {
  moon: `${A}moon.webp?v=1`,
  dome: `${A}dome.webp?v=1`,
  prince: `${A}prince.webp?v=1`,
  planetA: `${A}planet-a.webp?v=1`,
  planetB: `${A}planet-b.webp?v=1`,
  // five painted stars in 9.svg's watercolour, each drawn a little differently (star = the first)
  star: `${A}star-1.webp?v=1`,
  stars: [1, 2, 3, 4, 5].map((n) => `${A}star-${n}.webp?v=1`),
  // the first star's painting as shading alone (black, see-through where it's light), laid over a
  // colour for his colour stars: the same as multiplying the grey star over it, without a blend mode
  // (iPhone Safari skipped the blend, and the stars came out flat and glaring)
  starShade: `${A}star-shade.webp?v=1`,
  // 9.svg's own star (its notched point mended), in the child's hand
  handStar: `${A}star.webp?v=3`,
  cloud: `${A}cloud.webp?v=1`,
  wash: `${A}wash.webp?v=1`,
  // the paper notes' sheet: their cream with the stars' cold-press tooth (ambientCG Paper001, CC0) worked in,
  // a warm brown in the hollows; one opaque tile, so it needs no blend mode
  paper: `${A}paper-tooth.webp?v=2`,
  // 9.svg, layer by layer: the child on the moon reaching for a star, the rose under its dome
  sceneMoon: `${A}scene-moon.webp?v=1`,
  sceneChild: `${A}scene-child.webp?v=1`,
  sceneDome: `${A}scene-dome.webp?v=1`,
  sceneSparkL: `${A}scene-spark-l.webp?v=1`,
  sceneSparkR: `${A}scene-spark-r.webp?v=1`,
  // the flight after the tap: him carried up by seven birds on strings, the birds beating their
  // wings and his cape rippling (02 Little Prince Flying/PNG, flight_frame_01-12, lifted off their
  // paper, the pockets between the strings too, and laid in one strip), and one bird's wingbeat in fourteen frames (01 Birds/SVG/bird_frame_01-14)
  // in one strip, lined up on the beak
  // (redrawn at 2.75x the frames' own size with a sharper resize, 927 x 894 a frame, so he's crisp
  // on a phone's screen)
  flying: `${A}flying-anim.webp?v=2`,
  birdFlap: `${A}bird-flap.webp?v=3`,
  // the same fourteen frames with a speed streak trailing behind (motion blur), for the swoop at the tap
  birdBlur: `${A}bird-blur.webp?v=7`,
  // the plane scene: him and the fox in the propeller plane, its propeller turning (03 Little Prince
  // Propeler/PNG, propeller_frame_01-08, lifted off their paper and laid in one strip), and the soft
  // watercolour cloud (Clouds.svg) the wipe on to the invitation is made of
  planeProp: `${A}plane-prop.webp?v=3`,
  cloudSoft: `${A}cloud-soft.webp?v=1`,
  // the ending: the moon's crest with the rose under its glass dome on top (05 Moon and Flower/Moon and
  // Flower.svg, its two masked paintings put together off their white, trimmed: 1812 x 931)
  moonFlower: `${A}moon-flower.webp?v=1`,
  // the same cloud already blurred (padded 40px a side so the blur isn't cut off: 720 wide for the
  // cloud's 640), for the soft ones, so phones don't have to blur them as they move
  cloudBlur: `${A}cloud-blur.webp?v=1`,
  // him in his crown and cape, waving (04 Little Prince Waving/PNG, wave_frame_01-12, lifted off their
  // paper, cropped to one box so he stays put, and laid in one strip), standing on the dress-code note
  wave: `${A}wave.webp?v=1`,
  // his crown on its own, for the photo snapshots' samples (12. Birthday - Little Prince.png: lifted off
  // the paper and his hair by its gold, stood upright)
  crown: `${A}crown.webp?v=1`,
};
