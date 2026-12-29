import type { MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { goTo } from "@/lib/goTo";
import { FACEBOOK_URL, INSTAGRAM_URL, MESSENGER_URL, TIKTOK_URL } from "@/lib/social";
import { BRAND_LINE } from "../../../../api/_lib/brand";
import { NAV_ITEMS, type NavLink } from "../nav-data";

type Group = { title: string; links: NavLink[] };

// The same lists as the Services and Our work menus (nav-data.ts), so the footer and the menu never drift apart. No Free/New tags here,
// and the free tools say what they are (the menu keeps their short names).
const MENU: Group[] = NAV_ITEMS.filter((i) => i.label === "Services" || i.label === "Our work").flatMap((i) => i.mega?.groups ?? []);
const FULL_NAMES: Record<string, string> = {
  "/tools/seating-chart-maker": "Mesa: Seating Charts",
  "/2027": "New Year Quiz: Who Will You Be?",
  "/tools/bunot": "Bunot: Monito Monita Draw",
};
const menu = (title: string, extra: NavLink[] = []): Group[] =>
  MENU.filter((g) => g.title === title).map((g) => {
    // extras go before the "All …" link that closes the list
    const at = g.links.findIndex((l) => l.label.startsWith("All "));
    const end = at < 0 ? g.links.length : at;
    const links = [...g.links.slice(0, end), ...extra, ...g.links.slice(end)];
    return { ...g, links: links.map((l) => ({ ...l, label: FULL_NAMES[l.to] ?? l.label })) };
  });

// Four columns of two lists each (Services on its own).
const COLUMNS: Group[][] = [
  menu("Services"),
  [
    // the two pages people search for sit here as well
    ...menu("Occasions", [
      { label: "Debut", to: "/debut-invitation-website" },
      { label: "Christening & 1st Birthday", to: "/christening-invitation-website" },
    ]),
    ...menu("Collections"),
  ],
  [
    ...menu("On the House"),
    {
      title: "Studio",
      links: [
        { label: "Get a quote", to: "/enquire#start" },
        { label: "Pricing", to: "/pricing" },
        { label: "Contact us", to: "/contact" },
        { label: "FAQs", to: "/faqs" },
        { label: "The Journal", to: "/blog" },
      ],
    },
  ],
  [
    ...menu("Our work"),
    {
      title: "Collaborations",
      links: [
        { label: "Coordinators", to: "/partners" },
        { label: "Creators", to: "/partners?type=creator" },
      ],
    },
  ],
];

export default function FooterSection() {
  const navigate = useNavigate();
  // real links, so Google follows them; a plain click still moves inside the app
  const go = (to: string) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    goTo(navigate, to);
  };
  return (
    <footer style={{ background: "var(--ink)" }} className="text-white/80">
      <div className="container-x pt-12 pb-6 md:pt-20 md:pb-10">
        <div className="grid gap-8 md:gap-12 xl:grid-cols-[270px_minmax(0,1fr)]">
          <div>
            <img
              src="/brand/logotype-white.webp"
              alt="The RSVP Studio"
              className="h-10 w-auto md:h-12"
            />
            <p className="mt-4 max-w-xs font-display text-[17px] italic leading-snug text-white/90 md:mt-5">
              Your celebration is our celebration, too.
            </p>
            <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-white/60">{BRAND_LINE}</p>
            {/* on a phone the email and the icons share a row */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 md:block">
            <a
              href="mailto:hello@thersvpstudio.com"
              className="inline-block py-2 text-[15px] md:mt-3 md:text-sm text-white/80 [overflow-wrap:anywhere] hover:text-white"
            >
              hello@thersvpstudio.com
            </a>
            <div className="-mr-2.5 flex gap-1 text-xl md:mt-4 md:-ml-2.5 md:mr-0">
              <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid h-11 w-11 place-items-center hover:text-white">
                <i className="ri-facebook-circle-line" />
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid h-11 w-11 place-items-center hover:text-white">
                <i className="ri-instagram-line" />
              </a>
              <a href={TIKTOK_URL} target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="grid h-11 w-11 place-items-center hover:text-white">
                <i className="ri-tiktok-line" />
              </a>
              <a href={MESSENGER_URL} target="_blank" rel="noopener noreferrer" aria-label="Message us on Messenger" className="grid h-11 w-11 place-items-center hover:text-white">
                <i className="ri-messenger-line" />
              </a>
            </div>
            </div>
          </div>

          {/* a phone: each list folds into a row that opens on tap */}
          <div className="md:hidden">
            {COLUMNS.flat().map((col) => (
              <details key={col.title} className="group border-t border-white/10 last:border-b">
                <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between text-[14px] font-normal text-white/85 [&::-webkit-details-marker]:hidden">
                  <span>
                    {col.title}
                  </span>
                  <i className="ri-arrow-down-s-line text-xl transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <ul className="pb-3">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <a href={l.to} onClick={go(l.to)} className="block w-full py-2 text-left text-[14px] font-light text-white/80 hover:text-white">
                        {l.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>

          <div className="hidden md:flex md:justify-between md:gap-3 lg:gap-6">
            {COLUMNS.map((groups) => (
              <div key={groups[0]?.title} className="space-y-7">
                {groups.map((col) => (
                  <div key={col.title}>
                    <p className="text-[12px] font-normal leading-caption text-white/60">
                      {col.title}
                    </p>
                    <ul className="mt-3 space-y-2 text-[13px] leading-[1.33337]">
                      {col.links.map((l) => (
                        <li key={l.label} className={l.gapBefore ? "!mt-4" : ""}>
                          <a href={l.to} onClick={go(l.to)} className="inline whitespace-nowrap text-left text-[13px] font-light text-white/80 transition-colors hover:text-white">
                            {l.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-1 text-[13px] text-white/60 md:mt-12 md:border-t md:border-white/10 md:pt-6 md:text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-0 sm:gap-4">
            <span>© 2026 The RSVP Studio</span>
            <span className="flex gap-4">
              <Link to="/privacy" className="inline-block py-2.5 hover:text-white sm:py-0">
                Privacy Policy
              </Link>
              <Link to="/terms" className="inline-block py-2.5 hover:text-white sm:py-0">
                Terms of Service
              </Link>
            </span>
          </div>
          <p>
            Made with love by{" "}
            <a
              href="https://hunacreatives.com"
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 hover:text-white"
            >
              Huna Creatives
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
