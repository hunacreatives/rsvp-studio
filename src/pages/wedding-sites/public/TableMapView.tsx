// "Where is my table": the room from above with the guest's table marked, drawn from the
// name-free map Mesa saves (tools/seating/tableviews.ts), plus the 3D picture of that table
// when the hosts made pictures. Drawn like the model: cream board, white card room, the
// stage in basswood; the guest's table in ink, every other table a quiet outline.
import { sameTable, type TableMap } from "@/lib/tableMap";

const INK = "#1f1d1a";
const MUTED = "#8a8170";

export default function TableMapView({ map, label }: { map: TableMap; label: string }) {
  const mine = map.tables.find((t) => sameTable(t.label, label));
  if (!mine) return null;
  const { w, h } = map.room;
  const pad = Math.max(w, h) * 0.04;
  const font = Math.max(w, h) / 34;
  // a label only where it fits inside its thing, read level (Lora-ish italic, ~0.5 em a letter)
  const fits = (o: TableMap["objects"][number]) => {
    const across = Math.abs(Math.sin((o.rot * Math.PI) / 180)) > 0.7 ? o.h : o.w;
    const text = o.type === "entrance" ? "Entrance" : o.label;
    return o.type === "entrance" || text.length * font * 0.9 * 0.5 <= across * 0.9;
  };
  const obj = (type: string) => (type === "stage" || type === "dance" ? "#e6d4b2" : type === "entrance" || type === "exit" ? "none" : "#efece5");
  return (
    <figure style={{ margin: "16px 0 0" }}>
      <svg viewBox={`${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`} role="img" aria-label={`Where table ${label} is in the room`} style={{ width: "100%", height: "auto", display: "block", background: "#e4ddcf", borderRadius: 16 }}>
        {map.room.poly?.length ? (
          <path d={`M${map.room.poly.map(([x, y]) => `${x} ${y}`).join("L")}Z`} fill="#f6f4ef" stroke="#cfc7b7" strokeLinejoin="round" strokeWidth={Math.max(w, h) / 160} />
        ) : (
          <rect x={0} y={0} width={w} height={h} rx={6} fill="#f6f4ef" stroke="#cfc7b7" strokeWidth={Math.max(w, h) / 160} />
        )}
        {map.objects.map((o, i) => (
          <g key={i} transform={`translate(${o.x} ${o.y}) rotate(${o.rot})`}>
            {o.type === "cake" ? (
              <circle r={Math.min(o.w, o.h) / 2} fill="#fbfaf7" stroke="#d2cbbd" strokeWidth={3} />
            ) : o.type === "entrance" || o.type === "exit" ? (
              <path d={`M${-o.w / 2} 0H${o.w / 2}`} stroke="#f6f4ef" strokeWidth={Math.max(w, h) / 70} />
            ) : (
              <rect x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} rx={4} fill={obj(o.type)} stroke="#d2cbbd" strokeWidth={3} />
            )}
            {(o.type === "stage" || o.type === "dance" || o.type === "entrance" || o.type === "buffet") && fits(o) ? (
              <text transform={`rotate(${-o.rot})`} y={o.type === "entrance" ? -font * 0.9 : 0} textAnchor="middle" dominantBaseline="central" fontFamily="Georgia, serif" fontStyle="italic" fontSize={font * 0.9} fill={MUTED}>
                {o.type === "entrance" ? "Entrance" : o.label}
              </text>
            ) : null}
          </g>
        ))}
        {map.tables.map((t) => {
          const me = t === mine;
          const fill = me ? INK : "#fbfaf7";
          const stroke = me ? INK : "#cfc7b7";
          return (
            <g key={t.label} transform={`translate(${t.x} ${t.y}) rotate(${t.rot})`}>
              {t.r ? <circle r={t.r} fill={fill} stroke={stroke} strokeWidth={3} /> : <rect x={-t.w / 2} y={-t.h / 2} width={t.w} height={t.h} rx={8} fill={fill} stroke={stroke} strokeWidth={3} />}
              {me ? <circle r={(t.r || Math.max(t.w, t.h) / 2) + font * 0.9} fill="none" stroke="#c9a227" strokeWidth={font * 0.22} /> : null}
              <text transform={`rotate(${-t.rot})`} textAnchor="middle" dominantBaseline="central" fontFamily="Georgia, serif" fontSize={me ? font * 1.25 : font * 0.85} fill={me ? "#fff" : MUTED}>
                {t.label.length > 6 && !me ? "" : t.label}
              </text>
            </g>
          );
        })}
      </svg>
      {mine.img ? <img src={mine.img} alt={`Table ${label}, from the model of the room`} loading="lazy" style={{ width: "100%", height: "auto", display: "block", borderRadius: 16, marginTop: 10 }} /> : null}
    </figure>
  );
}
