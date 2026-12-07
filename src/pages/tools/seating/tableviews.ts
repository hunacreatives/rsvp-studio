// "Find your table", with the room: when seats are sent, Mesa saves a name-free floor plan of the
// room to the event's website (wedding_sites.table_map, supabase/table-map.sql) and, from a
// computer, a picture of each table rendered from the 3D model with blank place cards. Guests
// who look up their table on their phone see where it is (FindTablePage). No guest names leave
// the plan: the finder itself only answers close name matches.
import { supabase } from "@/lib/supabase";
import { uploadEventImage } from "@/pages/wedding-sites/content/uploadEventImage";
import { dims, isRound, topRadius, type Chart } from "./model";
import { roomPoly } from "./room";

import type { MapObject, MapTable, TableMap } from "@/lib/tableMap";
export type { MapObject, MapTable, TableMap };

/** The room without its people: table shapes and labels, the stage and the rest (cm). */
export function tableMapOf(chart: Chart): TableMap {
  return {
    v: 1,
    room: { w: chart.room.w, h: chart.room.h, ...(chart.room.cuts?.length ? { poly: roomPoly(chart.room) } : {}) },
    tables: chart.tables.filter((t) => t.label).map((t) => {
      const { w, h } = isRound(t) ? { w: 0, h: 0 } : dims(t);
      return { label: t.label, shape: t.shape, x: Math.round(t.x), y: Math.round(t.y), rot: t.rot, w: Math.round(w), h: Math.round(h), r: isRound(t) ? topRadius(t) : 0 };
    }),
    objects: chart.objects.filter((o) => o.type !== "pillar").map((o) => ({ type: o.type, label: o.label, x: Math.round(o.x), y: Math.round(o.y), w: Math.round(o.w), h: Math.round(o.h), rot: o.rot })),
    at: new Date().toISOString(),
  };
}

/** Pictures need a computer that can run the 3D model. */
export const canDrawPictures = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: fine) and (min-width: 900px)").matches && !!document.createElement("canvas").getContext("webgl2");

/** Render one picture per table off screen (blank place cards), ~1–2 s each. */
async function drawPictures(chart: Chart, onProgress?: (done: number, total: number) => void): Promise<Map<string, Blob>> {
  const { MesaEngine } = await import("./scene3d/engine");
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:-12000px;top:0;width:960px;height:720px;pointer-events:none";
  const cv = document.createElement("canvas");
  box.appendChild(cv);
  document.body.appendChild(box);
  const e = new MesaEngine(cv, { blankNames: true, dpr: 1, maxSamples: 96 });
  const out = new Map<string, Blob>();
  try {
    await e.init();
    e.setChart(chart);
    const tables = chart.tables.filter((t) => t.label);
    for (let i = 0; i < tables.length; i++) {
      onProgress?.(i, tables.length);
      const b = await e.still(tables[i].id);
      if (b) out.set(tables[i].id, b);
    }
    onProgress?.(tables.length, tables.length);
  } finally {
    e.dispose();
    box.remove();
  }
  return out;
}

/** Save the map (and, if asked and possible, a picture per table) to the event's website. */
export async function publishTableMap(eventId: string, chart: Chart, opts: { pictures: boolean; onProgress?: (done: number, total: number) => void }) {
  const map = tableMapOf(chart);
  if (opts.pictures && canDrawPictures()) {
    const pics = await drawPictures(chart, opts.onProgress);
    const byId = new Map(chart.tables.map((t) => [t.id, t.label]));
    const stamp = Date.now().toString(36);
    let k = 0;
    for (const [id, blob] of pics) {
      const label = byId.get(id);
      if (!label) continue;
      const file = new File([blob], `table-${stamp}-${k++}.jpg`, { type: "image/jpeg" });
      const asset = await uploadEventImage(file, eventId).catch(() => null);
      const t = map.tables.find((x) => x.label === label);
      if (asset && t) t.img = asset.masterUrl;
    }
  }
  const { error } = await supabase.from("wedding_sites").update({ table_map: map }).eq("event_id", eventId);
  // Before supabase/table-map.sql runs the column doesn't exist: the seats still went out.
  if (error) throw new Error("map");
  return map;
}
