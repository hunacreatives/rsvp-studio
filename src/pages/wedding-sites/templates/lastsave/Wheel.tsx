import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { A, FRAMES, piece } from "./assets";

// The team wheel, rendered in Blender as three layers seen from above: the bowl (still, with its
// shadow on the table), the rotor (cone, turret, 16 pockets, red then blue all the way round:
// pocket i is red when i is even) and the ivory ball. The page turns the rotor and rolls the ball.
//  - At rest the rotor drifts round slowly, the ball riding in a pocket.
//  - spin(team) runs about 6 s: the ball runs the track against the rotor, drops in, settles in a
//    pocket of that team's colour (the server already chose the team: this only shows it), then
//    rides the rotor as it slows. `instant` (reduced motion): straight to the result.
// Angles are the world's (counter-clockwise from +x, as rendered); the screen's y runs down.

const POCKETS = 16;
const STEP = 360 / POCKETS;
const TRACK = 0.212; // metres from the axis: the ball track
const SEAT = 0.155; // …and the pockets
const IDLE = 6; // degrees a second, at rest

export type WheelHandle = { spin: (team: 0 | 1) => Promise<void> };

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutQuad = (t: number) => 1 - (1 - t) * (1 - t);

const Wheel = forwardRef<WheelHandle, { instant: boolean; still: boolean }>(function Wheel({ instant, still }, ref) {
  const rotorRef = useRef<HTMLImageElement>(null);
  const ballRef = useRef<HTMLImageElement>(null);
  const state = useRef({ rotor: 0, pocket: 0, busy: false });

  const draw = (rotor: number, ballAngle: number, radius: number) => {
    const r = rotorRef.current;
    const b = ballRef.current;
    if (r) r.style.transform = `rotate(${-rotor}deg)`;
    if (b) {
      const a = (ballAngle * Math.PI) / 180;
      b.style.setProperty("--bx", String(Math.cos(a) * radius));
      b.style.setProperty("--by", String(Math.sin(a) * radius));
    }
  };
  const seated = (rotor: number, pocket: number) => draw(rotor, rotor + (pocket + 0.5) * STEP, SEAT);

  // at rest: a slow drift, the ball in its pocket
  useEffect(() => {
    seated(state.current.rotor, state.current.pocket);
    if (still) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const s = state.current;
      if (!s.busy) {
        s.rotor = (s.rotor + (IDLE * (now - last)) / 1000) % 360;
        seated(s.rotor, s.pocket);
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);

  useImperativeHandle(ref, () => ({
    spin: (team) =>
      new Promise<void>((resolve) => {
        const s = state.current;
        // one of that team's 8 pockets, at random
        const pocket = Math.floor(Math.random() * 8) * 2 + team;
        if (instant) {
          s.pocket = pocket;
          seated(s.rotor, pocket);
          resolve();
          return;
        }
        s.busy = true;
        const T = 6200; // the whole spin
        const LAND = 0.62; // the ball drops into its pocket at this point of it
        const r0 = s.rotor;
        const turn = 520 + Math.random() * 120; // how far the rotor turns
        const rotorAt = (u: number) => r0 + turn * easeOut(u);
        // where the ball has to be when it lands: on that pocket, wherever the rotor is by then
        const target = rotorAt(LAND) + (pocket + 0.5) * STEP;
        const b0 = r0 + (s.pocket + 0.5) * STEP;
        let run = b0 - target; // the ball runs the other way…
        while (run < 1080) run += 360; // …three-odd laps
        const t0 = performance.now();
        const frame = (now: number) => {
          const u = Math.min(1, (now - t0) / T);
          const rotor = rotorAt(u);
          if (u < LAND) {
            const v = u / LAND;
            const angle = b0 - run * easeOutQuad(v);
            // on the track, then off it in the last stretch: a drop, a bounce off the frets, in
            const drop = v < 0.72 ? 0 : (v - 0.72) / 0.28;
            const bounce = drop > 0.55 ? Math.sin(((drop - 0.55) / 0.45) * Math.PI) * 0.012 : 0;
            draw(rotor, angle, TRACK - (TRACK - SEAT) * easeOut(drop) + bounce);
          } else {
            seated(rotor, pocket);
          }
          if (u < 1) requestAnimationFrame(frame);
          else {
            s.rotor = rotor % 360;
            s.pocket = pocket;
            s.busy = false;
            resolve();
          }
        };
        requestAnimationFrame(frame);
      }),
  }));

  return (
    <div className="ls-wheel" aria-hidden>
      {piece("wheelbowl_night", "ls-wheel__bowl", { x: "50%", y: "50%" })}
      <img ref={rotorRef} className="ls-wheel__rotor" src={A("wheelrotor_night")} alt="" style={{ width: `calc(${FRAMES.wheelrotor_night.x1 - FRAMES.wheelrotor_night.x0} * var(--ppm))` }} />
      <img ref={ballRef} className="ls-wheel__ball" src={A("ball_night")} alt="" style={{ ["--ox" as string]: FRAMES.ball_night.x0, ["--oy" as string]: FRAMES.ball_night.y1, width: `calc(${FRAMES.ball_night.x1 - FRAMES.ball_night.x0} * var(--ppm))` }} />
    </div>
  );
});

export default Wheel;
