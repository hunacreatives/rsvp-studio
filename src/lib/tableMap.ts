// The name-free room map Mesa saves when seats are sent (wedding_sites.table_map,
// supabase/table-map.sql), as the guest's "Find your table" page reads it. Kept apart from
// Mesa so the public invite pages don't load the seating planner.
import { supabase } from "@/lib/supabase";

export type MapShape = "round" | "rect" | "head" | "sweetheart" | "ushape" | "lshape" | "cocktail";
export type MapTable = { label: string; shape: MapShape; x: number; y: number; rot: number; w: number; h: number; r: number; img?: string };
export type MapObject = { type: string; label: string; x: number; y: number; w: number; h: number; rot: number };
/** room.poly: an L or U room's outline (corners, cm); a plain room is just w × h. */
export type TableMap = { v: 1; room: { w: number; h: number; poly?: [number, number][] }; tables: MapTable[]; objects: MapObject[]; at: string };

/** The map, if the hosts saved one (null before the SQL runs, or without one). */
export async function loadTableMap(slug: string, password: string | null): Promise<TableMap | null> {
  const { data, error } = await supabase.rpc("get_table_map", { p_slug: slug, p_password: password });
  if (error || !data || (data as TableMap).v !== 1) return null;
  return data as TableMap;
}

/** "Table 4" and "4", "S1" and "s1" are the same table. */
export const sameTable = (a: string, b: string) => a.replace(/^table\s*/i, "").trim().toLowerCase() === b.replace(/^table\s*/i, "").trim().toLowerCase();
