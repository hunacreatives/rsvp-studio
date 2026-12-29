import FaqList from "@/components/FaqList";
import RoundTables from "./RoundTables";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/pages/home/components/Navbar";
import FooterSection from "@/pages/home/components/FooterSection";
import FeatureIcon, { FeatureIconStyles, type FeatureIconName } from "@/pages/home/components/FeatureIcon";
import { CharacterTrio } from "@/components/CharacterLoader";
import { Reveal } from "@/lib/Reveal";
import { PRESETS, buildLayout, seatByTableLabels, seatHonorees } from "./presets";
import StartFlow from "./StartFlow";
import { parseGuestText, SAMPLE_LIST } from "./parse";
import { planSeating } from "./autoseat";
import { CHAIR, emptyChart, roundRadius, seatPoint, type Category, type Chart, type ChartKind } from "./model";
import { boardSvg } from "./exporting";
import { open, readBackup } from "./store";
import Confetti from "./Confetti";
import { trackEvent } from "@/lib/analytics";
import { useLandOnHash } from "@/lib/useLandOnHash";
import { SEATING_FACTS, SEATING_FAQ, SEATING_H1, SEATING_LAYOUT, SEATING_NAME, SEATING_SUB } from "../../../../api/_lib/seating-copy";

// Mesa's page: the same family as Build Your Website (warm wash, the blue button), laid out
// like a product page: one idea per section, big type, big pictures of the real thing, a
// little confetti. For every kind of event. The form that starts a plan opens in a sheet.
// Words: api/_lib/seating-copy.ts (the server serves the same).

/** Copy with "\n" where a line should break: each phrase on its own line on wide screens,
 *  flowing normally (with orphan protection) on phones. */
function Lines({ text }: { text: string }) {
  const parts = text.split("\n");
  return (
    <>
      {parts.map((p, i) => (
        <span key={i} className="mesa-line">
          {p}
          {i < parts.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}

const CAT_FILL: Record<Category, string> = {
  vip: "#e6cf98",
  entourage: "#ddd0f0",
  bride: "#efcfbb",
  groom: "#c9d6f0",
  family: "#ecdcb6",
  friends: "#cbe3d3",
  work: "#c6e2ea",
  court: "#f0cdd9",
  kids: "#f3e2ab",
  other: "#e0dfe7",
};

/** The sample wedding, seated, with the order seats were filled (for the animation). */
function useSample() {
  return useMemo(() => {
    const parsed = parseGuestText(SAMPLE_LIST);
    const special = parsed.guests.filter((g) => ["vip", "entourage", "court"].includes(parsed.groups.find((x) => x.id === g.groupId)?.cat ?? "")).length;
    const chart: Chart = { ...emptyChart("wedding"), ...buildLayout("wedding", parsed.guests.length, 10, special), groups: parsed.groups, guests: parsed.guests, names: "Andrea & Miguel", title: "Andrea & Miguel" };
    seatHonorees(chart, "Andrea & Miguel");
    const moves = planSeating(chart).moves;
    for (const m of moves) Object.assign(chart.guests.find((g) => g.id === m.guestId)!, { tableId: m.tableId, seat: m.seat });
    return { chart, order: moves.map((m) => m.guestId), parsed };
  }, []);
}

/** The plan, with seats filling in one after another when `play` turns on. */
function PlanPicture({ chart, order, play = true, still = false }: { chart: Chart; order?: string[]; play?: boolean; still?: boolean }) {
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const total = order?.length ?? 0;
  const [n, setN] = useState(still || reduce || !order ? total : 0);
  useEffect(() => {
    if (still || reduce || !order || !play) return;
    let i = 0;
    const t = window.setInterval(() => {
      i += 1;
      setN(i);
      if (i >= total) window.clearInterval(t);
    }, 45);
    return () => window.clearInterval(t);
  }, [play, still, reduce, order, total]);
  const shown = useMemo(() => new Set(order ? order.slice(0, n) : []), [order, n]);
  const animated = useMemo(() => new Set(order ?? []), [order]);
  const cat = new Map(chart.groups.map((g) => [g.id, g.cat]));
  const bySeat = new Map(chart.guests.filter((g) => g.tableId).map((g) => [`${g.tableId}:${g.seat}`, g]));
  return (
    <svg viewBox={`-80 -80 ${chart.room.w + 160} ${chart.room.h + 160}`} className="block h-full w-full" role="img" aria-label="A seated wedding reception plan">
      <rect x={-80} y={-80} width={chart.room.w + 160} height={chart.room.h + 160} fill="#fbfaf6" />
      <rect x={0} y={0} width={chart.room.w} height={chart.room.h} rx={10} fill="#fffef9" stroke="#25265e" strokeWidth={5} />
      {chart.objects
        .filter((o) => o.type === "stage" || o.type === "dance")
        .map((o) => (
          <g key={o.id}>
            <rect x={o.x - o.w / 2} y={o.y - o.h / 2} width={o.w} height={o.h} rx={10} fill="#f1ede3" />
            <text x={o.x} y={o.y + 10} textAnchor="middle" fontSize={28} letterSpacing={5} fill="#8a8478" fontFamily="Inter, sans-serif" fontWeight={600}>
              {o.type === "stage" ? "STAGE" : "DANCE FLOOR"}
            </text>
          </g>
        ))}
      {chart.tables.map((t) => {
        const seats = Array.from({ length: t.seats }, (_, i) => {
          const g = bySeat.get(`${t.id}:${i}`);
          const on = !!g && (!animated.has(g.id) || shown.has(g.id));
          const [x, y] = seatPoint(t, i);
          const fill = on ? (t.shape === "head" ? "#b8913a" : CAT_FILL[(g!.groupId && cat.get(g!.groupId)) || "other"]) : "none";
          return <circle key={i} className={on && animated.has(g!.id) && !still ? "mesa-pop" : undefined} cx={x} cy={y} r={CHAIR} fill={fill} stroke={on ? "none" : "#d6d0c2"} strokeWidth={3} />;
        });
        return t.shape === "round" ? (
          <g key={t.id}>
            <circle cx={t.x} cy={t.y} r={roundRadius(t.seats)} fill="#fff" stroke="#25265e" strokeWidth={4} />
            <text x={t.x} y={t.y + 15} textAnchor="middle" fontSize={44} fontFamily="Lora, Georgia, serif" fontWeight={600} fill="#000727">
              {t.label}
            </text>
            {seats}
          </g>
        ) : (
          <g key={t.id}>
            <rect x={t.x - (t.w ?? 640) / 2} y={t.y - 38} width={t.w ?? 640} height={76} rx={12} fill="#fff" stroke="#25265e" strokeWidth={4} />
            <text x={t.x} y={t.y + 12} textAnchor="middle" fontSize={32} fontFamily="Lora, Georgia, serif" fontWeight={600} fill="#000727">
              Presidential
            </text>
            {seats}
          </g>
        );
      })}
    </svg>
  );
}

/** The editor seating a wedding, on a loop. A still of the empty room with reduced motion. */
function EditorRecording({ paused = false }: { paused?: boolean }) {
  const [reduce, setReduce] = useState(false);
  const video = useRef<HTMLVideoElement | null>(null);
  useEffect(() => setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (paused) v.pause();
    else void v.play().catch(() => {});
  }, [paused]);
  const cls = "block h-full w-full rounded-[10px] object-cover object-left-top";
  return reduce ? (
    <img src="/tools/mesa/editor-1440.webp" alt="Mesa’s editor: a wedding reception with every guest seated" className={cls} />
  ) : (
    <video ref={video} src="/tools/mesa/editor-seating.mp4" poster="/tools/mesa/editor-seating-poster.webp" autoPlay muted loop playsInline aria-label="Someone using Mesa: they seat the Friends group at table 5, press Seat everyone, then zoom in on the names" className={cls} />
  );
}

function Laptop({ children }: { children: ReactNode }) {
  return (
    <div className="mesa-laptop">
      <div className="mesa-screen">{children}</div>
      <div className="mesa-base" />
    </div>
  );
}

function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`mesa-phone ${className}`}>
      <div className="mesa-phone-screen">{children}</div>
    </div>
  );
}

function TableMath() {
  const [n, setN] = useState("200");
  const guests = Math.max(0, Math.min(3000, Math.round(Number(n) || 0)));
  const l = useMemo(() => (guests ? buildLayout("wedding", guests) : null), [guests]);
  const special = l ? l.tables.filter((t) => t.cat || t.shape === "head").length : 0;
  return (
    <div className="mt-6 flex flex-col items-start gap-4">
      <label className="flex items-center gap-3 text-[15px] opacity-85">
        For
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={3000}
          value={n}
          onChange={(e) => setN(e.target.value)}
          aria-label="Number of guests"
          className="h-14 w-32 rounded-2xl border-0 bg-white text-center font-display text-[28px] font-semibold text-[var(--ink)] outline-none focus:ring-4 focus:ring-white/40"
        />
        guests
      </label>
      <p className="font-display text-[clamp(2.2rem,4vw,3rem)] font-semibold leading-none tracking-[-0.02em]">{l ? `${l.tables.length} tables` : "—"}</p>
      <p className="text-[15px] leading-relaxed opacity-85">
        {l ? `${l.tables.length - special} guest tables of 10, including one spare, plus the presidential table, two for sponsors and two for the secondary sponsors and entourage.` : "Type how many guests you expect."}
      </p>
    </div>
  );
}

/** "Edited 5 minutes ago" / "yesterday" / "on 12 Oct". */
function editedAgo(ts: number): string {
  const min = Math.round((Date.now() - ts) / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} minute${min === 1 ? "" : "s"} ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr} hour${hr === 1 ? "" : "s"} ago`;
  const day = Math.round(hr / 24);
  if (day === 1) return "yesterday";
  if (day < 7) return `${day} days ago`;
  return `on ${new Date(ts).toLocaleDateString("en-PH", { day: "numeric", month: "short" })}`;
}

/** Shown when you arrive with a saved plan: carry on, start over, or close and look around. */
function WelcomeBack({ chart, onContinue, onFresh, onClose }: { chart: Chart; onContinue(): void; onFresh(): void; onClose(): void }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const seated = chart.guests.filter((g) => g.tableId).length;

  return (
    <div className="mesa-sheet-scrim" onClick={onClose} data-lenis-prevent>
      <div className="mesa-sheet mesa-sheet--small" role="dialog" aria-modal="true" aria-labelledby="mesa-back-h" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <h2 id="mesa-back-h" className="font-display text-[1.7rem] font-semibold leading-tight text-[var(--ink)]">
            Welcome back
          </h2>
          <button onClick={onClose} aria-label="Close and keep browsing" className="-mr-2 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--slate)] hover:bg-[var(--paper)]">
            <i className="ri-close-line text-xl" />
          </button>
        </div>
        <div className="mt-4 rounded-2xl border border-[var(--line)] bg-white px-4 py-3.5">
          <p className="font-semibold text-[var(--ink)]">{chart.title}</p>
          <p className="mt-0.5 text-[14px] text-[var(--slate)]">
            {chart.guests.length ? `${seated} of ${chart.guests.length} guests seated` : `${chart.tables.length} tables, no guests yet`} · edited {editedAgo(chart.updatedAt)}
          </p>
        </div>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row-reverse sm:justify-start">
          <button className="btn btn-primary whitespace-nowrap sm:flex-1 !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none" onClick={onContinue} autoFocus>
            Continue my plan
          </button>
          <button className="btn btn-ghost whitespace-nowrap sm:flex-1 !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none" onClick={onFresh}>
            Start from scratch
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StartScreen({
  onReady,
  current,
  onResume,
  welcomeBack = false,
  startEvent,
}: {
  onReady(autoSeat: boolean): void;
  current?: Chart | null;
  onResume?(): void;
  /** arrived with a saved plan: ask before doing anything */
  welcomeBack?: boolean;
  /** From the dashboard (?event=): the new-plan form opens on that event's guests. */
  startEvent?: string;
}) {
  const sample = useSample();
  useLandOnHash();
  const [sheet, setSheet] = useState(!!startEvent);
  const [asking, setAsking] = useState(welcomeBack && !startEvent);
  const board = useMemo(() => boardSvg(sample.chart), [sample]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Phones: the hero is exactly one screen below the top bar. Measure where it starts.
  const hero = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const set = () => {
      const el = hero.current;
      if (el) el.style.setProperty("--hero-top", `${el.getBoundingClientRect().top + window.scrollY}px`);
    };
    set();
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);

  const start = () => setSheet(true);

  const startButtons = (
    <div className="flex flex-col items-center justify-center gap-x-6 gap-y-2 sm:flex-row">
      {current ? (
        <>
          <button className="btn btn-primary w-full max-w-[280px] sm:w-auto !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none" onClick={onResume}>
            Continue your plan
          </button>
          <button className="text-link group inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium" onClick={start}>
            <span>Start a new one</span>
          </button>
        </>
      ) : (
        <>
          <button className="btn btn-primary w-full max-w-[280px] sm:w-auto !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none" onClick={start}>
            Start free
          </button>
          <a href="#how" className="text-link group hidden min-h-11 items-center gap-1.5 text-[15px] font-medium sm:inline-flex">
            <span>See how it works</span>
            <i className="ri-arrow-down-line" aria-hidden />
          </a>
        </>
      )}
    </div>
  );

  return (
    <>
      <Navbar />
      {/* While a sheet is open the page behind it holds still (mesa-hold): Safari's blur behind
          the sheet repaints whatever moves under it in dark patches. */}
      <main className={`mesa-page overflow-hidden${sheet || (asking && current) ? " mesa-hold" : ""}`}>
        {/* Hero: the Build page's warm wash, a string of banderitas, the name, the product. */}
        <section
          ref={hero}
          className="relative overflow-hidden pt-6 text-center md:pt-10 max-sm:flex max-sm:h-[max(calc(100svh-var(--hero-top,64px)),600px)] max-sm:flex-col"
          style={{ background: "linear-gradient(180deg, #fff1cc 0%, #fff8e6 45%, var(--warm-white) 80%)" }}
        >
          <Confetti />
          <div className="container-x mesa-hero-content max-sm:flex max-sm:min-h-0 max-sm:flex-1 max-sm:flex-col">
            {/* The same hero as the Build page: the name as the title, one line, the buttons. */}
            <h1 className="mx-auto max-w-3xl font-display font-semibold leading-[1.1] tracking-[-0.02em] text-[var(--ink)] text-balance" style={{ fontSize: "clamp(2.1rem, 5vw, 3.4rem)" }}>
              {/* SEATING_H1 ("Mesa by The RSVP Studio"), kept whole after the name on phones. */}
              {SEATING_NAME} <span className="whitespace-nowrap">{SEATING_H1.slice(SEATING_NAME.length + 1)}</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-[var(--slate)] text-balance text-[15px] leading-body md:text-[18px] md:tracking-body">
              <Lines text={SEATING_SUB} />
            </p>
            <div className="mt-7">{startButtons}</div>
            {/* The real thing: screenshots of Mesa itself (public/tools/mesa). */}
            {/* Phones: fills the rest of the screen; the phone below sizes to it. */}
            <div className="relative mx-auto mt-12 max-w-[820px] md:mt-14 max-sm:mb-7 max-sm:mt-7 max-sm:min-h-0 max-sm:w-full max-sm:flex-1 max-sm:[container-type:size]">
              <span className="mesa-wash w1" aria-hidden />
              <span className="mesa-wash w2" aria-hidden />
              <span className="mesa-wash w3" aria-hidden />
              {/* Phones get Mesa on a phone: the laptop screenshot is unreadable that small. */}
              <Phone className="mesa-phone-fit relative mx-auto sm:hidden">
                <img src="/tools/mesa/phone.webp" alt="Mesa on a phone, with every guest seated" className="block h-full w-full object-cover object-top" />
              </Phone>
              <div className="hidden sm:block">
                <Laptop>
                  {/* A scripted session in the real editor, with a visible cursor (public/tools/mesa). */}
                  <EditorRecording paused={sheet || (!!asking && !!current)} />
                </Laptop>
              </div>
              <Phone className="mesa-phone-hero hidden sm:block">
                <img src="/tools/mesa/phone.webp" alt="Mesa on a phone" className="block h-full w-full object-cover object-top" />
              </Phone>
              <div className="mesa-float mesa-float-why hidden md:block">
                <p className="mesa-why-name">Ninang Liza Cruz</p>
                <p className="mesa-why-table">Table S1 · Principal sponsors</p>
                <p className="mesa-why-line">
                  <b>Why here:</b> at the sponsors table, next to her household.
                </p>
              </div>
            </div>
            {/* Under the laptop. Phones: the facts repeat in "Everything's free" below. */}
            <p className="hidden pb-14 pt-8 text-[14px] text-[var(--slate)] sm:block md:pb-20 md:pt-10">{SEATING_FACTS}</p>
          </div>
        </section>

        {/* How it works: the three steps side by side, each with a small picture. */}
        <section id="how" className="-scroll-mt-6 sm:-scroll-mt-10 md:-scroll-mt-[76px] bg-[var(--warm-white)] py-12 sm:py-16 md:py-24">
          <div className="container-x">
            <Reveal className="text-center">
              <h2 className="mesa-h2 mx-auto">How it works</h2>
            </Reveal>
            <div className="mt-8 grid gap-4 sm:mt-12 sm:gap-5 md:grid-cols-3">
              <Reveal className="mesa-tile t1">
                <p className="mesa-tile-n">Step 1</p>
                <h3>Paste your list.</h3>
                <p>
                  <Lines text={"Straight from Viber, Notes or Excel.\nFamilies stay together;\nheadings become groups."} />
                </p>
                <div className="mesa-tile-pic">
                  <div className="mesa-bubbles">
                    {["BRIDE'S FAMILY", "Tito Boy & Tita Nora + 2 kids", "Lola Cora Santos", "FRIENDS", "Bianca Lopez +1", "Gabby Yap & Hans Ty"].map((l) => (
                      <span key={l} className={/^[A-Z' ]+$/.test(l) ? "head" : ""}>
                        {l}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>
              <Reveal className="mesa-tile t2" delay={0.06}>
                <p className="mesa-tile-n">Step 2</p>
                <h3>Tap Seat everyone.</h3>
                <p>
                  <Lines text={"Sponsors up front,\neach family on its own side,\nlolos and lolas away from the speakers."} />
                </p>
                <div className="mesa-tile-pic">
                  <div className="mesa-why">
                    <p className="mesa-why-name">Ninang Liza Cruz</p>
                    <p className="mesa-why-table">Table S1</p>
                    <p className="mesa-why-line">
                      <b>Why here:</b> at the sponsors table, next to her household.
                    </p>
                  </div>
                </div>
              </Reveal>
              <Reveal className="mesa-tile t3" delay={0.12}>
                <p className="mesa-tile-n">Step 3</p>
                <h3>Print or share.</h3>
                <p>
                  <Lines text={"An entrance board, the floor plan,\ntable lists for your caterer, or a link."} />
                </p>
                <div className="mesa-tile-pic">
                  <div className="mesa-poster" dangerouslySetInnerHTML={{ __html: board }} />
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* The Filipino reception, and your venue */}
        <section className="mesa-lilac py-12 sm:py-16 md:py-24">
          <div className="container-x grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
            <Reveal>
              <h2 className="mesa-h2">Made for the Filipino reception.</h2>
              <dl className="mt-6 grid gap-4 sm:mt-8">
                {SEATING_LAYOUT.slice(0, 4).map(([h, p]) => (
                  <div key={h}>
                    <dt className="text-[16px] font-semibold text-[var(--ink)]">{h}</dt>
                    <dd className="mt-0.5 text-[15px] leading-relaxed text-[var(--slate)]">
                      <Lines text={p} />
                    </dd>
                  </div>
                ))}
                <div>
                  <dt className="text-[16px] font-semibold text-[var(--ink)]">Your venue, to scale</dt>
                  <dd className="mt-0.5 text-[15px] leading-relaxed text-[var(--slate)]">
                    <Lines text={"Add the floor plan your venue sent and measure one line;\nMesa fits the tables around its walls and pillars."} />
                  </dd>
                </div>
              </dl>
            </Reveal>
            <Reveal delay={0.08}>
              <div className="mesa-frame">
                <PlanPicture chart={sample.chart} still />
              </div>
            </Reveal>
          </div>
        </section>

        {/* Everything's free */}
        <section className="bg-[var(--warm-white)] py-12 sm:py-16 md:py-24">
          <div className="container-x">
            <Reveal className="text-center">
              <h2 className="mesa-h2 mx-auto">Everything’s free.</h2>
            </Reveal>
            {/* the home page's "All included" icons, on white tiles, as on /contact */}
            <FeatureIconStyles />
            <dl className="mesa-specs mx-auto mt-8 max-w-[1140px] sm:mt-10">
              {[
                ["No guest limit", "300, 500, more.", "guests", "sky"],
                ["No sign-up to start", "Seat everyone first;\na free account to download.", "door", "sun"],
                ["Saves as you go", "In this browser,\nor your free account.", "cloud", "green"],
                ["Works on your phone", "Tap a group, then a table.", "phone", "coral"],
                ["Seating rules", "Who sits together,\nwho doesn’t.", "link", "lilac"],
                ["Any table", "Round, long, head, U, L,\nsweetheart, cocktail.", "table", "sky"],
                ["Downloads", "PDF, image, spreadsheet,\nentrance board.", "download", "sun"],
                ["Share links", "View-only,\nfor your coordinator.", "share", "green"],
              ].map(([h, p, icon, tint], i) => (
                <div key={h} className={`mesa-spec ${tint}`}>
                  <span className="mesa-icon" aria-hidden>
                    <FeatureIcon name={icon as FeatureIconName} delay={(i % 4) * 0.35} />
                  </span>
                  <dt>{h}</dt>
                  <dd>
                    <Lines text={p} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Questions, with the table calculator */}
        <section className="bg-[var(--paper)] py-12 sm:py-16 md:py-24">
          <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div className="mesa-calc">
              <h2 className="font-display text-[1.6rem] font-semibold">How many tables?</h2>
              <TableMath />
            </div>
            <div>
              <h2 className="font-display text-[1.6rem] font-semibold text-[var(--ink)]">Questions</h2>
              <FaqList className="mt-4" items={SEATING_FAQ.map(([q, a]) => ({ q, a, art: q === "How many guests fit at a round table?" ? <RoundTables /> : undefined }))} />
            </div>
          </div>
        </section>

        {/* Closing */}
        <section className="relative overflow-hidden py-12 text-center sm:py-16 md:py-24" style={{ background: "linear-gradient(0deg, #fff1cc 0%, #fff8e6 45%, var(--warm-white) 100%)" }}>
          <Confetti lite />
          <div className="container-x mesa-hero-content">
            <CharacterTrio className="mx-auto w-[150px] md:w-[180px]" />
            <h2 className="mesa-h2 mx-auto mt-8">Save everyone a seat.</h2>
            <p className="mesa-p mx-auto">
              Then let guests find their own table on your{" "}
              <Link to="/build" className="text-link font-medium">
                RSVP Studio website
              </Link>
              .
            </p>
            <div className="mt-8">{startButtons}</div>
          </div>
        </section>
      </main>
      <FooterSection />
      {sheet ? (
        <StartFlow
          current={current}
          startEvent={startEvent}
          onClose={() => setSheet(false)}
          onReady={onReady}
          onContinue={
            onResume
              ? () => {
                  setSheet(false);
                  onResume();
                }
              : undefined
          }
        />
      ) : null}
      {asking && current && !sheet ? (
        <WelcomeBack
          chart={current}
          onContinue={() => {
            setAsking(false);
            onResume?.();
          }}
          // The new-plan form already warns that it replaces this plan in this browser.
          onFresh={() => {
            setAsking(false);
            setSheet(true);
          }}
          onClose={() => setAsking(false)}
        />
      ) : null}
    </>
  );
}
