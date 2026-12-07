// The plan as a 1:50 model you can turn around (laptops and desktops; phones keep the 2D plan).
// Tap a table to open it in the Inspector; drag one to move it (hovering pulses its outline). The
// first visits show it: one table lifts, slides over and glides back, with a one-line caption.
// Views: the whole room, from the front, one table, and "Walk in" (the dive from above down to a
// guest's eye level at the door). Day or evening light, a hands-off tour, and Save picture.
import { useEffect, useRef, useState } from "react";
import { occupancy, type Chart } from "../model";
import { MesaEngine, type Mood, type ViewName } from "./engine";
import { coupleTable } from "./build";

type Props = {
  chart: Chart;
  /** the table selected in the editor, if any */
  tableId: string | null;
  onPickTable(id: string | null): void;
  /** a table dragged in 3D (how far, plan cm); the plan moves it and the model follows */
  onMoveTable?(id: string, dx: number, dy: number): void;
};

const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

// The first-visit nudge (a table shows it can move): up to three visits, until they move one.
const NUDGE = "seating:3d-nudge";
const nudgeState = (): { n: number; done: boolean } => {
  try { return { n: 0, done: false, ...JSON.parse(localStorage.getItem(NUDGE) || "{}") }; } catch { return { n: 0, done: true }; }
};
const saveNudge = (v: { n: number; done: boolean }) => { try { localStorage.setItem(NUDGE, JSON.stringify(v)); } catch { /* private window: it just shows again */ } };

export default function Scene3D({ chart, tableId, onPickTable, onMoveTable }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<MesaEngine | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<ViewName | null>("tilt");
  const [mood, setMoodState] = useState<Mood>("day");
  const [touring, setTouring] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hint, setHint] = useState(false);
  const tour = useRef(0); // bumps to cancel a running tour
  const pick = useRef(onPickTable);
  pick.current = onPickTable;
  const move = useRef(onMoveTable);
  move.current = onMoveTable;
  const latest = useRef(chart);
  latest.current = chart;

  useEffect(() => {
    if (!host.current) return;
    let alive = true;
    let e: MesaEngine;
    // a fresh canvas per engine: dispose() gives its WebGL context back for good
    const cv = document.createElement("canvas");
    cv.setAttribute("aria-label", "The seating plan as a 3D model");
    host.current.appendChild(cv);
    try {
      e = new MesaEngine(cv, {
        onPick: (id) => pick.current(id),
        onMoveTable: move.current
          ? (id, dx, dy) => {
              saveNudge({ ...nudgeState(), done: true }); // they've found it: no more nudges
              setHint(false);
              move.current?.(id, dx, dy);
            }
          : undefined,
      });
    } catch (err) {
      console.error("Mesa 3D", err);
      cv.remove();
      setFailed(true);
      return;
    }
    engine.current = e;
    if (import.meta.env.DEV) (window as unknown as { __mesa3d?: MesaEngine }).__mesa3d = e; // for the audit scripts
    e.init()
      .then(() => {
        if (!alive) return;
        e.setChart(latest.current);
        e.view("tilt", undefined, true);
        setReady(true);
        // once the model has settled, show (up to three visits) that tables can be moved
        const st = nudgeState();
        if (!move.current || st.done || st.n >= 3 || !latest.current.tables.some((t) => !t.fixed)) return;
        void e.whenSettled().then(async () => {
          await wait(500);
          if (!alive || engine.current !== e) return;
          saveNudge({ ...nudgeState(), n: st.n + 1 });
          setHint(true);
          await e.demo();
          await wait(6000);
          if (alive) setHint(false);
        });
      })
      .catch((err) => {
        console.error("Mesa 3D", err);
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
      tour.current++;
      e.dispose();
      cv.remove();
      engine.current = null;
    };
  }, []);

  // rebuild when the plan changes (a beat later, so a burst of edits rebuilds once)
  const first = useRef(true);
  useEffect(() => {
    if (!ready) return;
    if (first.current) { first.current = false; return; }
    const t = window.setTimeout(() => engine.current?.setChart(chart), 250);
    return () => window.clearTimeout(t);
  }, [chart, ready]);

  // the table open in the editor holds its outline
  useEffect(() => {
    if (ready) engine.current?.setSelected(tableId);
  }, [tableId, ready]);

  // a table picked on the plan or in the list: go and look at it
  useEffect(() => {
    if (!ready || !tableId) return;
    tour.current++;
    setTouring(false);
    engine.current?.view("table", tableId);
    setView("table");
  }, [tableId, ready]);

  const go = (v: ViewName) => {
    tour.current++;
    setTouring(false);
    setView(v);
    // the walk-in is the slow dive from wherever the camera is down to eye level
    engine.current?.view(v, v === "table" ? tableId : undefined, false, v === "eye" ? 3200 : 1500);
  };

  const setMood = (m: Mood) => {
    setMoodState(m);
    engine.current?.setMood(m);
  };

  // A hands-off tour: the room from above, the front, the couple, the fullest tables, then walk in.
  const play = async () => {
    const e = engine.current;
    if (!e) return;
    const my = ++tour.current;
    setTouring(true);
    const c = latest.current;
    const seated = occupancy(c);
    const couple = coupleTable(c);
    const fullest = c.tables.filter((t) => t.id !== couple?.id).sort((a, b) => (seated.get(b.id)?.length ?? 0) - (seated.get(a.id)?.length ?? 0)).slice(0, 3);
    const steps: [ViewName, string | null | undefined, number][] = [
      ["room", undefined, 1800],
      ["tilt", undefined, 2200],
      ...(couple ? [["table", couple.id, 2000] as [ViewName, string, number]] : []),
      ...fullest.map((t) => ["table", t.id, 1800] as [ViewName, string, number]),
      ["room", undefined, 2000],
      ["eye", undefined, 3400],
    ];
    for (const [v, id, dur] of steps) {
      if (tour.current !== my) return;
      setView(v === "table" && id !== couple?.id ? null : v);
      e.view(v, id, false, dur);
      await wait(dur + 2600); // the move, then a beat to settle and look
    }
    if (tour.current === my) setTouring(false);
  };
  const stop = () => {
    tour.current++;
    setTouring(false);
  };

  const save = async () => {
    const e = engine.current;
    if (!e || saving) return;
    setSaving(true);
    try {
      await e.whenSettled();
      const url = e.snapshot();
      if (url) {
        const a = document.createElement("a");
        a.href = url;
        a.download = `${(latest.current.names || latest.current.title || "Seating plan").replace(/[\\/:*?"<>|]/g, "")} - Mesa model.png`;
        a.click();
      }
    } finally {
      setSaving(false);
    }
  };

  // the table button names the table it flies to: the selected one, else the couple's
  const t = chart.tables.find((x) => x.id === tableId) ?? coupleTable(chart) ?? chart.tables[0];
  const tableName = !t ? "A table" : /^[A-Za-z]{0,2}\d{1,3}$/.test(t.label) ? `Table ${t.label}` : t.label || "A table";

  return (
    <div
      className="sp-3d"
      data-ready={ready || undefined}
      onPointerDownCapture={() => {
        if (hint) { setHint(false); engine.current?.cancelDemo(); }
      }}
      onPointerDown={() => touring && stop()}
    >
      <div ref={host} className="sp-3d__host" />
      {failed ? (
        <p className="sp-3d__note">3D needs a computer with WebGL 2. The plan is still here in 2D.</p>
      ) : !ready ? (
        <p className="sp-3d__note">Building the model…</p>
      ) : (
        <>
          {hint ? (
            <p className="sp-float sp-3d__hint" role="note">
              Drag a table to move it. Drag the floor to look around.
            </p>
          ) : null}
          <div className="sp-float sp-3d__views" role="group" aria-label="Views">
            <button aria-pressed={view === "room"} onClick={() => go("room")}>Whole room</button>
            <button aria-pressed={view === "tilt"} onClick={() => go("tilt")}>From the front</button>
            {t ? <button aria-pressed={view === "table"} onClick={() => go("table")}>{tableName}</button> : null}
            <button aria-pressed={view === "eye"} onClick={() => go("eye")} title="From above down to a guest’s eye level at the door">Walk in</button>
          </div>
          <div className="sp-float sp-3d__side" onPointerDown={(e) => e.stopPropagation()}>
            <div className="sp-3d__seg" role="group" aria-label="Light">
              <button aria-pressed={mood === "day"} onClick={() => setMood("day")}>Day</button>
              <button aria-pressed={mood === "evening"} onClick={() => setMood("evening")}>Evening</button>
            </div>
            <span className="sp-3d__div" />
            <button onClick={() => (touring ? stop() : play())} aria-pressed={touring}>{touring ? "Stop tour" : "Tour"}</button>
            <button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save picture"}</button>
          </div>
        </>
      )}
    </div>
  );
}
