import { Link } from "react-router-dom";
import { Reveal } from "@/lib/Reveal";
import FeatureIcon, { FeatureIconStyles, type FeatureIconName } from "@/pages/home/components/FeatureIcon";

// What every website gets for RSVPs, in Mesa's coloured tiles. Facts match the Free/Premium
// table on /build and the FAQ (src/pages/faqs/faq-data.ts); keep them in step.
const SPECS: [string, string, FeatureIconName, string][] = [
  ["An RSVP form on your site", "Yes or no, how many,\nfood allergies and a note.", "rsvp", "sky"],
  ["Your guest list", "Search it, filter it,\ndownload it as a spreadsheet.", "guests", "sun"],
  ["An invite list", "A personal link for every guest,\nand who hasn’t replied.", "link", "green"],
  ["Your own questions", "Song requests, shuttle seats, anything.\n1\u00a0free, up to 5 on Premium.", "chat", "lilac"],
  ["An RSVP deadline", "The form closes on the day you pick.", "calendar", "coral"],
  ["Password protection", "!Only your guests can open it and RSVP.", "lock", "sky"],
  ["Confirmation emails", "For your first 50 guests.\n!Every guest, in your names, on Premium.", "email", "sun"],
  ["Replies by email", "A summary each morning.\nEvery reply, instantly, on Premium.", "bell", "green"],
];

const PREMIUM: [string, FeatureIconName][] = [
  ["A reminder to guests\ntwo days before", "clock"],
  ["Guests find their table\non your site", "table"],
  ["Guests share\ntheir photos", "photo"],
];

// A line that starts with "!" stays on one line of its own, phones too.
function Lines({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((p, i, all) => (
        <span key={i} className={p[0] === "!" ? "rsvp-line is-whole" : "rsvp-line"}>
          {p.replace(/^!/, "")}
          {i < all.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}

export default function Included() {
  return (
    <section className="py-16 md:py-28" style={{ background: "var(--warm-white)" }}>
      <div className="container-x">
        <Reveal className="text-center">
          <h2 className="font-display text-[1.8rem] font-semibold leading-tight text-[var(--ink)] md:text-[2.2rem]">
            Free with every website
          </h2>
        </Reveal>
        {/* the home page's "All included" icons, on white tiles, as on /contact */}
        <FeatureIconStyles />
        <dl className="rsvp-specs mx-auto mt-8 max-w-[1140px] sm:mt-10">
          {SPECS.map(([h, p, icon, tint], i) => (
            <Reveal key={h} delay={(i % 4) * 0.05} className={`rsvp-spec ${tint}`}>
              <span className="rsvp-icon" aria-hidden>
                <FeatureIcon name={icon} delay={(i % 4) * 0.35} />
              </span>
              <dt>{h}</dt>
              <dd>
                <Lines text={p} />
              </dd>
            </Reveal>
          ))}
        </dl>
        <Reveal className="rsvp-plus">
          <div>
            <h3>Premium also adds</h3>
            <p>One payment per event.</p>
          </div>
          <ul>
            {PREMIUM.map(([text, icon], i) => (
              <li key={icon}>
                <FeatureIcon name={icon} delay={i * 0.35} className="shrink-0 text-[28px]" />
                <span>
                  <Lines text={text} />
                </span>
              </li>
            ))}
          </ul>
          <Link to="/build#pricing" className="btn btn-primary">
            Compare Free and Premium
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
