import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./desk-demo.css";

/**
 * The coordinator dashboard at work, on a loop (/partners): a client is added, replies come in, an
 * event is handed over. Drawn after the real one (account/portal/components/CoordinatorDesk.tsx and
 * ClientList.tsx) with sample clients; keep its words in step. Plays only while it's on screen.
 * Reduced motion shows the finished dashboard, still.
 */

// How long each beat holds, in ms.
const BEATS = [
  1000, // 0 four clients
  900, // 1 the pointer goes to "Add a client"
  280, // 2 press
  1400, // 3 the new client is in the list
  900, // 4 a reply
  1100, // 5 another
  950, // 6 the pointer goes to "Hand over"
  280, // 7 press
  3200, // 8 hand-over sent
  450, // 9 fades, and starts again
];
const DONE = 8;

const NAV = [
  ["ri-home-4-line", "Home"],
  ["ri-folder-3-line", "Events"],
  ["ri-team-line", "Clients"],
  ["ri-file-list-3-line", "Billing"],
  ["ri-user-3-line", "Account"],
  ["ri-inbox-2-line", "Messages"],
];

const CLIENTS = [
  { name: "Mia & Leo", when: "Oct 29 · 4 days" },
  { name: "Bea’s debut", when: "Oct 31 · 6 days" },
  { name: "Cruz 50th anniversary", when: "Dec 12 · 48 days" },
  { name: "Andrea & Miguel", when: "Jan 8, 2027 · 75 days" },
  { name: "Tan family lauriat", when: "Feb 22, 2027 · 120 days" },
];

export default function DeskDemo() {
  const frame = useRef<HTMLDivElement | null>(null);
  const add = useRef<HTMLSpanElement | null>(null);
  const hand = useRef<HTMLSpanElement | null>(null);
  const [calm] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [beat, setBeat] = useState(calm ? DONE : 0);
  const [inView, setInView] = useState(false);
  const [at, setAt] = useState({ x: 62, y: 88 });

  useEffect(() => {
    const el = frame.current;
    if (!el || calm) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [calm]);

  useEffect(() => {
    if (calm || !inView) return;
    const t = setTimeout(() => setBeat((b) => (b + 1) % BEATS.length), BEATS[beat]);
    return () => clearTimeout(t);
  }, [beat, inView, calm]);

  // The pointer goes to the real place of what it presses, whatever the size.
  useLayoutEffect(() => {
    const target = beat === 1 ? add.current : beat === 6 ? hand.current : null;
    const box = frame.current?.getBoundingClientRect();
    if (beat === 0) setAt({ x: 62, y: 88 });
    if (!target || !box) return;
    const r = target.getBoundingClientRect();
    setAt({ x: ((r.left + r.width * 0.6 - box.left) / box.width) * 100, y: ((r.top + r.height * 0.6 - box.top) / box.height) * 100 });
  }, [beat]);

  const added = beat >= 3;
  const replied = beat >= 5 ? 7 : beat === 4 ? 6 : 5;
  const sent = beat >= 8;

  return (
    <div
      ref={frame}
      role="img"
      aria-label="The coordinator dashboard: a client is added, replies come in, and an event is handed over to its host"
      className={`dk ${beat === 9 ? "dk-out" : ""}`}
    >
      <div className="dk-in" aria-hidden>
        <div className="dk-side">
          {NAV.map(([icon, label], i) => (
            <span key={label} className={i === 0 ? "on" : ""}>
              <i className={icon} /> {label}
            </span>
          ))}
          <hr />
          <span>
            <i className="ri-question-line" /> Help &amp; Support
          </span>
          <span className="quiet">
            <i className="ri-logout-box-r-line" /> Log out
          </span>
        </div>

        <div className="dk-main">
          <p className="dk-title">Welcome, coordinator</p>
          <p className="dk-sub">Set up each client’s event, then hand it over when they’re ready. You stay on to&nbsp;help.</p>
          <div className="dk-head">
            <p>
              Your clients <span>· <b key={added ? 6 : 5} className={beat === 3 ? "dk-tick" : ""}>{added ? 6 : 5}</b></span>
            </p>
            <span ref={add} className={`dk-add ${beat === 2 ? "press" : ""}`}>
              <i className="ri-add-line" /> Add a client
            </span>
          </div>
          <div className="dk-tools">
            <span className="dk-search">
              <i className="ri-search-line" /> Search clients
            </span>
            <span className="dk-tab">This week · 2</span>
            <span className="dk-tab on">Upcoming</span>
            <span className="dk-tab">Past</span>
          </div>
          <div className="dk-space">
            <div className="dk-list">
              {CLIENTS.map((c, i) => (
                <div key={c.name} className={`dk-row ${i === 4 && !added ? "wait" : ""} ${(i === 4 && beat === 3) || (i === 1 && sent) ? "fresh" : ""}`}>
                  <div>
                    <p className="dk-name">{c.name}</p>
                    <p className="dk-when">
                      {c.when}
                      {i === 1 && sent ? <span className="dk-sent"><em> · </em>Hand-over sent</span> : null}
                    </p>
                  </div>
                  {i === 0 ? (
                    <p className="dk-replies">
                      <b key={replied} className={beat === 4 || beat === 5 ? "dk-tick" : ""}>
                        {replied}
                      </b>{" "}
                      of 8 replied
                    </p>
                  ) : (
                    <p className="dk-replies quiet">Not published yet</p>
                  )}
                  <span ref={i === 1 ? hand : undefined} className={`dk-do ${i === 1 && beat === 7 ? "press" : ""}`}>
                    {i === 0 ? "Send a reminder" : i === 1 && sent ? "Open" : "Hand over"} <i className="ri-arrow-right-line" />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {calm ? null : (
        <svg className={`dk-hand ${beat === 2 || beat === 7 ? "press" : ""}`} style={{ left: `${at.x}%`, top: `${at.y}%` }} viewBox="0 0 24 24" aria-hidden>
          <path d="M5 2.5v16.2l4.2-3.9 2.9 6.4 2.9-1.3-2.9-6.2h5.9z" fill="#000727" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}
