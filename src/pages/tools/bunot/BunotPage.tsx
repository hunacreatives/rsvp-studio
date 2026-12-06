import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/pages/home/components/Navbar";
import FooterSection from "@/pages/home/components/FooterSection";
import { Reveal } from "@/lib/Reveal";
import { trackEvent } from "@/lib/analytics";
import { useSignedIn } from "../seating/cloud";
import BunotScene, { NightBand } from "./BunotScene";
import { listGroups, niceDate, type Group } from "./api";
import { BUNOT_FACTS, BUNOT_FAQ, BUNOT_H1, BUNOT_NAME, BUNOT_STEPS, BUNOT_SUB, BUNOT_THEMES } from "../../../../api/_lib/bunot-copy";
import "./bunot.css";

const AuthModal = lazy(() => import("@/pages/home/components/AuthModal"));

// /tools/monito-monita — Bunot's page. The same family as Mesa: the name as the title, one line,
// one button, and the real thing (a phone opening its paper). Then how it works, the four kinds,
// weekly theme ideas, questions. Signed in: your exchanges first. Words: api/_lib/bunot-copy.ts
// (the server puts the same text in the HTML for Google).

const KINDS: [string, string][] = [
  ["Monito monita, weekly gifts", "Names drawn ahead, small gifts on themed weeks, the big one at the party."],
  ["Monito monita, one gift", "Names drawn ahead, one gift each at the party."],
  ["Bring a gift, draw a number", "Everyone brings one. At the party, draw a number and take that gift."],
  ["White elephant", "Turns by number: open a new gift or steal one. Three steals and it’s safe."],
];

function Lines({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((p, i, all) => (
        <span key={i} className="bn-line">
          {p}
          {i < all.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}

export default function BunotPage() {
  const { userId, ready } = useSignedIn();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  useEffect(() => {
    document.title = "Bunot: Free Monito Monita & Kris Kringle Name Draw — The RSVP Studio";
  }, []);
  useEffect(() => {
    if (ready && userId) void listGroups().then(setGroups);
    else setGroups(null);
  }, [ready, userId]);
  const start = () => {
    trackEvent("bunot_start", { signed_in: userId ? 1 : 0 });
    if (userId) navigate("/tools/monito-monita/new");
    else setAuthOpen(true);
  };

  return (
    <>
      <Navbar />
      <main className="bn-page overflow-hidden">
        <section className="bn-hero">
          <div className="container-x">
            <h1 className="bn-hero-h1">
              {BUNOT_NAME} <span className="whitespace-nowrap">{BUNOT_H1.slice(BUNOT_NAME.length + 1)}</span>
            </h1>
            <p className="bn-hero-sub">
              <Lines text={BUNOT_SUB} />
            </p>
            <div className="bn-hero-cta">
              <button className="bn-btn primary" onClick={start}>
                Start your exchange
              </button>
              <a href="#how" className="bn-link">
                See how it works
              </a>
            </div>
            {groups && groups.length ? (
              <div className="bn-yours">
                <p className="bn-kicker">Your exchanges</p>
                <div className="bn-yours-list">
                  {groups.map((g) => (
                    <Link key={g.id} to={`/tools/monito-monita/${g.id}`} className="bn-yours-item">
                      <b>{g.name}</b>
                      <span>{g.party_date ? niceDate(g.party_date, true) : "No date yet"}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
            <div className="bn-hero-pic">
              <BunotScene />
            </div>
            <p className="bn-hero-facts">
              <Lines text={BUNOT_FACTS.replace(" · Nobody", "\nNobody")} />
            </p>
          </div>
        </section>

        <section id="how" className="bn-section">
          <div className="container-x">
            <Reveal className="text-center">
              <h2 className="bn-h2-big">How it works</h2>
            </Reveal>
            <div className="bn-tiles">
              {BUNOT_STEPS.map(([h, p], i) => (
                <Reveal key={h} className={`bn-tile t${i + 1}`} delay={i * 0.06}>
                  <p className="bn-tile-n">Step {i + 1}</p>
                  <h3>{h}</h3>
                  <p>
                    <Lines text={p} />
                  </p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="bn-section alt">
          <div className="container-x bn-split">
            <Reveal>
              <h2 className="bn-h2-big">Whatever your party is doing</h2>
              <p className="bn-section-sub">
                <Lines text={"Pick one when you start.\nThe invite and the party screen follow it."} />
              </p>
            </Reveal>
            <dl className="bn-kind-list">
              {KINDS.map(([t, d]) => (
                <div key={t}>
                  <dt>{t}</dt>
                  <dd>{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="bn-section">
          <div className="container-x bn-split">
            <Reveal>
              <h2 className="bn-h2-big">Nobody sees who drew who</h2>
              <p className="bn-section-sub">
                <Lines text={"Not the organizer, not us. Each person sees only their own paper.\nAt the party, the TV reveals them one by one."} />
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <NightBand className="bn-party-peek" flakes={18}>
                <p className="bn-party-k">Up next</p>
                <p className="bn-party-big" style={{ fontSize: "clamp(40px, 6vw, 72px)" }}>
                  Ana
                </p>
                <p className="bn-party-mid bn-two" style={{ fontSize: 18 }}>
                  <Lines text={"Describe your monito or monita.\nEveryone else, guess."} />
                </p>
              </NightBand>
            </Reveal>
          </div>
        </section>

        <section className="bn-section alt">
          <div className="container-x">
            <Reveal>
              <h2 className="bn-h2-big">Kris Kringle week themes</h2>
              <p className="bn-section-sub">
                <Lines text={"The usual ones. Tap them in order when you set up,\nand the dates count back from your party."} />
              </p>
            </Reveal>
            <dl className="bn-themes">
              {BUNOT_THEMES.map(([t, d]) => (
                <div key={t}>
                  <dt>{t}</dt>
                  <dd>{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="bn-section">
          <div className="container-x bn-faq-wrap">
            <h2 className="bn-h2-big">Questions</h2>
            <div className="bn-faq">
              {BUNOT_FAQ.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bn-close">
          <NightBand parol flakes={36} className="bn-close-band">
            <div className="container-x">
              <h2 className="bn-h2-big">Draw names in two minutes.</h2>
              <p className="bn-section-sub">
                <Lines text={"Set it up in two minutes.\nFree, with a free party invite."} />
              </p>
              <button className="bn-btn primary" onClick={start} style={{ marginTop: 22 }}>
                Start your exchange
              </button>
            </div>
          </NightBand>
        </section>
      </main>
      <FooterSection />
      {authOpen ? (
        <Suspense fallback={null}>
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} initialMode="signup" next="/tools/monito-monita/new" />
        </Suspense>
      ) : null}
    </>
  );
}
