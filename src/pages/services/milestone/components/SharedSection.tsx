import { Reveal } from "@/lib/Reveal";
import ShareConversation from "./ShareConversation";
import FeatureIcon, { FeatureIconStyles, type FeatureIconName } from "@/pages/home/components/FeatureIcon";

// Drawn like the home page's "All included" icons: flat, in the carousel colours, with a small loop.
const CHANNELS: { icon: FeatureIconName; label: string }[] = [
  { icon: "messenger", label: "Messenger" },
  { icon: "viber", label: "Viber" },
  { icon: "instagram", label: "Instagram" },
  { icon: "email", label: "Email" },
];

export default function SharedSection() {
  return (
    <section className="relative pb-10 pt-0 md:pb-14 overflow-x-clip" style={{ background: "var(--warm-white)" }}>
      <div className="container-x grid items-center gap-12 lg:max-w-[960px] lg:grid-cols-[1fr_auto] lg:gap-12">
        <Reveal className="text-center lg:text-left">
          <h2 className="h-section text-[var(--ink)]">Made to be shared.</h2>
          {/* "Every screen" is the hero's line; this one is about sending it. From tablets up, each sentence on its own line; phones are too narrow for that at 15px, so it wraps as two balanced lines. */}
          <p className="mx-auto mt-3 max-w-[27rem] text-balance text-[var(--slate)] md:mt-4 md:max-w-[30rem] lg:mx-0 text-[15px] leading-body md:text-[18px] md:tracking-body">
            Send it to each guest or the group chat.{" "}
            <span className="sm:block sm:whitespace-nowrap">Everyone gets the details and the RSVP in one tap.</span>
          </p>
          {/* the apps: an icon over a small label, no tiles */}
          <FeatureIconStyles />
          <ul className="mt-8 flex justify-center gap-8 sm:gap-10 md:mt-10 lg:justify-start" aria-label="Share it on">
            {CHANNELS.map((c, i) => (
              <li key={c.label} className="flex w-14 flex-col items-center gap-1.5">
                <FeatureIcon name={c.icon} delay={i * 0.35} className="text-[2.25rem] md:text-[2.5rem]" />
                <span className="text-[12px] leading-caption tracking-caption text-[var(--slate)]">{c.label}</span>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.08} className="flex justify-center">
          <ShareConversation />
        </Reveal>
      </div>
    </section>
  );
}
