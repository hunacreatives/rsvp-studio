// The picture in "How many guests fit at a round table?": three round tables from above, a chair
// for every guest. The 60- and 72-inch tops are drawn to scale; the lauriat one has its turntable.
const TABLES = [
  { name: "60-inch table", seats: 8, r: 30, chair: "#a9dcf0" },
  { name: "72-inch table", seats: 10, r: 36, chair: "#f6b3d3" },
  { name: "Lauriat table", seats: 12, r: 40, chair: "#f8c777", turntable: true },
];

export default function RoundTables() {
  return (
    // Decorative: the answer under it says the same in words.
    <div className="grid max-w-[520px] grid-cols-3 gap-2 pb-4 pt-1 text-center sm:gap-6" aria-hidden>
      {TABLES.map((t) => (
        <div key={t.name}>
          <svg viewBox="0 0 120 120" className="mx-auto block w-full max-w-[140px]">
            {Array.from({ length: t.seats }, (_, i) => (
              <rect key={i} x={53} y={60 - t.r - 14} width={14} height={11} rx={4.5} fill={t.chair} transform={`rotate(${(i * 360) / t.seats} 60 60)`} />
            ))}
            <circle cx={60} cy={60} r={t.r} fill="#fff" stroke="#d9d9cf" />
            {t.turntable ? <circle cx={60} cy={60} r={19} fill="#fff6e2" stroke="#eed9ae" /> : null}
            <text x={60} y={60} dy="0.35em" textAnchor="middle" fontSize={20} fontWeight={600} fill="var(--ink)" style={{ fontFamily: "var(--font-display)" }}>
              {t.seats}
            </text>
          </svg>
          <p className="mt-1 text-[13px] font-normal leading-small tracking-small text-[var(--ink)]">{t.name}</p>
          <p className="text-[12px] font-normal leading-caption tracking-caption text-[var(--slate)]">{t.seats} guests</p>
        </div>
      ))}
    </div>
  );
}
