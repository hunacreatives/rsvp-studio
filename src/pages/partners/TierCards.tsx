import { PARTNER_TIERS } from "./tiers";

// The one example, under the cards: our Custom website's starting price, less the client's 10% off.
const PRICE = 8000;
const PAID = PRICE * 0.9;
const peso = (n: number) => `₱${n.toLocaleString("en-PH")}`;
const earns = (rate: number) => peso((PAID * rate) / 100);

/** A stack of coins that grows with the tier: one, two, then three. */
function Coins({ count, face, edge }: { count: number; face: string; edge: string }) {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" className="-my-2 shrink-0" aria-hidden>
      {Array.from({ length: count }, (_, n) => {
        const y = 28 - n * 7.5;
        // Each coin sits a touch to one side, so the stack looks placed by hand.
        const x = 20 + [0, 1.6, -1][n];
        return (
          <g key={n}>
            <path d={`M${x - 13} ${y}v4.5c0 3 5.8 5.2 13 5.2s13-2.2 13-5.2V${y}z`} fill={edge} opacity=".9" />
            <ellipse cx={x} cy={y} rx="13" ry="5.2" fill={face} />
            <ellipse cx={x} cy={y} rx="8.6" ry="3" stroke="#fffdf8" strokeWidth="1.3" opacity=".85" />
          </g>
        );
      })}
    </svg>
  );
}

/** The three partner tiers as cards (/partners): the rate, what it's a share of, and when it starts. */
export default function TierCards() {
  const first = PARTNER_TIERS[0];
  const top = PARTNER_TIERS[PARTNER_TIERS.length - 1];
  return (
    <div>
      <ol className="grid gap-3 sm:grid-cols-3">
        {PARTNER_TIERS.map((t, i) => (
          <li key={t.id} className="rounded-[22px] p-6 md:p-7" style={{ background: t.bg, color: t.ink }}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[17px] font-medium leading-snug">{t.name}</p>
              <Coins count={i + 1} face={t.accent} edge={t.ink} />
            </div>
            <p className="mt-5 font-display text-[3.25rem] font-semibold leading-none tracking-[-0.02em] md:text-[3.75rem]">{t.rate}%</p>
            <p className="mt-2.5 text-[15px] leading-body">of what your client pays</p>
            <p className="mt-5 border-t pt-4 text-[15px] font-medium leading-body" style={{ borderColor: `${t.accent}66` }}>
              {t.at ? `After ${t.at} paying clients` : "From your first client"}
            </p>
          </li>
        ))}
      </ol>
      <p className="mx-auto mt-5 max-w-2xl text-balance text-center text-[14px] leading-small text-[var(--slate)]">
        For example, a client books our {peso(PRICE)} Custom website and pays {peso(PAID)} with your 10%&nbsp;off.
        You earn {earns(first.rate)} as {first.name}, or {earns(top.rate)} as&nbsp;{top.name}.
      </p>
    </div>
  );
}
