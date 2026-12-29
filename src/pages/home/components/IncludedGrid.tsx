import { Reveal } from "@/lib/Reveal";
import FeatureIcon, { FeatureIconStyles, type FeatureIconName } from "./FeatureIcon";

const FEATURES: { icon: FeatureIconName; title: string; copy: string }[] = [
  {
    icon: "link",
    title: "Your Own Event Link",
    copy: "One beautiful link, made just for your celebration.",
  },
  {
    icon: "rsvp",
    title: "RSVP",
    copy: "Make every response simple and seamless.",
  },
  {
    icon: "guests",
    title: "Guest Management",
    copy: "Keep every guest, all in one place.",
  },
  {
    icon: "bell",
    title: "Guest Reminders",
    copy: "A gentle reminder, just before the big day.",
  },
  {
    icon: "pin",
    title: "Digital Maps",
    copy: "Make getting there effortless with integrated location details.",
  },
  {
    icon: "calendar",
    title: "Calendar Integration",
    copy: "Add your celebration to their calendar in one tap.",
  },
  {
    icon: "music",
    title: "Music & Media",
    copy: "Bring your story to life with music, photos, and video.",
  },
  {
    icon: "plane",
    title: "Easy Sharing",
    copy: "Share your invitation wherever your guests are.",
  },
];

export default function IncludedGrid() {
  return (
    <section className="py-10 md:py-14" style={{ background: "var(--tile-bg, var(--warm-white))" }}>
      <FeatureIconStyles />
      <div className="container-x">
        <Reveal as="h2" className="h-section text-[var(--ink)] text-balance sm:whitespace-nowrap">
          All included in every invitation
        </Reveal>

        <div className="mt-7 md:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {FEATURES.map((f, i) => (
            <Reveal
              key={f.title}
              delay={(i % 4) * 0.06}
              className="h-full"
            >
              {/* Hover zoom on this inner layer: Reveal animates the outer element's transform. */}
              <div className="flex h-full items-start gap-4 rounded-2xl border border-[var(--line)] bg-white p-5 text-left shadow-[0_20px_40px_-28px_rgba(0,7,39,0.2)] transition-[transform,box-shadow] duration-700 ease-out sm:flex-col sm:items-center sm:gap-0 sm:p-7 sm:text-center [@media(hover:hover)]:hover:scale-[1.02] [@media(hover:hover)]:hover:shadow-[0_28px_60px_-34px_rgba(29,31,70,0.45)] motion-reduce:transition-none motion-reduce:[@media(hover:hover)]:hover:scale-100">
              {/* Phones: compact row (icon beside text); sm+: the centred card. */}
              {/* Same-size slot for every icon, so titles line up across the row. */}
              <span className="grid h-9 w-9 shrink-0 place-items-center sm:h-12 sm:w-12">
                {/* Staggered so the eight loops don't all move at once. */}
                <FeatureIcon name={f.icon} delay={i * 0.35} className="text-[2.25rem] sm:text-[3rem]" />
              </span>
              <div className="sm:flex sm:flex-col sm:items-center">
                <h3 className="font-semibold leading-snug text-[var(--ink)] sm:mt-5">{f.title}</h3>
                <p className="mt-1 sm:mt-2 sm:max-w-[15rem] text-[12px] font-light leading-small tracking-small text-[var(--slate)] md:text-[13px]">
                  {f.copy}
                </p>
              </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
