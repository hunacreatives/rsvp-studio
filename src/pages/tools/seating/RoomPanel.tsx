// The room, picked (tap its wall line or its size label): how big it is, typed in, and the way to
// the venue's floor plan. Dragging the handles on its walls does the same on the plan.
import { LenField } from "./Inspector";
import { resizeRoom, tablesOutside, type Chart } from "./model";
import { roomShape, shapeRoom, shapeTurn, type RoomShape } from "./room";
import { commit } from "./store";
import type { Units } from "./units";

const SHAPES: [RoomShape, string, string][] = [
  ["rect", "Rectangle", "M4 6h22v18H4z"],
  ["l", "L-shape", "M4 6h12v8h10v10H4z"],
  ["u", "U-shape", "M4 6h7v9h8V6h7v18H4z"],
];

const X = (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
    <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export default function RoomPanel({ chart, units, onClose, onFitTables, onVenue }: { chart: Chart; units: Units; onClose(): void; onFitTables(): void; onVenue(): void }) {
  const { w, h } = chart.room;
  const out = tablesOutside(chart);
  const shape = roomShape(chart.room);
  const reshape = (s: RoomShape, turn: number) => commit((c) => (c.room = shapeRoom(c.room, s, turn)));
  // typed sizes grow or shrink the room from its right and bottom walls
  const set = (k: "w" | "h", v: number) => commit((c) => resizeRoom(c, { x0: 0, y0: 0, x1: k === "w" ? v : c.room.w, y1: k === "h" ? v : c.room.h }));
  return (
    <div className="sp-float sp-insp" role="dialog" aria-label="Room">
      <h3>
        Room
        <button className="sp-ib" aria-label="Close" onClick={onClose}>
          {X}
        </button>
      </h3>
      <div className="sp-dims">
        <LenField label="Width" size cm={w} units={units} min={300} max={20000} onSet={(v) => set("w", v)} />
        <LenField label="Depth" size cm={h} units={units} min={300} max={20000} onSet={(v) => set("h", v)} />
      </div>
      <div className="sp-shapes sp-roomshapes" role="group" aria-label="Shape">
        {SHAPES.map(([k, label, d]) => (
          <button key={k} aria-pressed={shape === k} onClick={() => shape !== k && reshape(k, 0)} title={label}>
            <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
              <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
            <span>{label}</span>
          </button>
        ))}
        {shape !== "rect" ? (
          <button onClick={() => reshape(shape, shapeTurn(chart.room) + 1)} title={shape === "l" ? "Move the cut-away corner round the room" : "Move the notch round the room"}>
            <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
              <path d="M21.5 10.5A8 8 0 1 0 23 17M22 5v6h-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Turn</span>
          </button>
        ) : null}
      </div>
      <p className="sp-room-tip">{shape === "rect" ? "Or drag the handles on the walls." : "Drag the handles on the walls, and on the inner walls to size the cut-away part."} ⌘Z undoes it.</p>
      {out ? (
        <div className="sp-note sp-note--reply">
          <span className="sp-note__t">{out === 1 ? "1 table is" : `${out} tables are`} outside the walls.</span>{" "}
          <button className="sp-link" onClick={onFitTables}>
            Fit the tables to the room
          </button>
        </div>
      ) : null}
      <button className="sp-link soft" style={{ alignSelf: "flex-start" }} onClick={onVenue}>
        {chart.bg ? "The venue’s floor plan" : "Add the venue’s floor plan"}
      </button>
    </div>
  );
}
