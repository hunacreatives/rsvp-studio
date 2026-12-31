import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { NAV_ITEMS, type NavFeature, type NavItem } from "../nav-data";
import { FAQ_CATEGORIES, faqId } from "@/pages/faqs/faq-data";
import { lenisRef } from "@/lib/lenis";
import { supabase } from "@/lib/supabase";
import AuthModal from "./AuthModal";
import SeasonLayer from "./SeasonLayer";
import { defaultAvatar } from "@/pages/account/portal/format";
import { goTo } from "@/lib/goTo";
import { quizOpen } from "@/lib/quiz2027";

const LOGO = "/brand/logotype-dark.webp";

// Every page mounts its own <Navbar/>, so each navigation would otherwise
// start from "logged out" and flash the Login/Sign Up button until the
// async session check resolves. Caching the last known value at module
// scope (survives across page navigations, reset on a full reload) lets a
// fresh mount initialize with the right state immediately.
let cachedAccountName: string | null = null;
let cachedAvatarUrl: string | null = null;
let cachedIsStaff = false;

/** The dashboard fires this after a name/photo change so the navbar updates in place. */
export const PROFILE_EVENT = "rsvp:profile-updated";

export default function Navbar({
  bannerVisible,
  forceDark,
}: {
  bannerVisible?: boolean;
  forceDark?: boolean;
}) {
  // bannerVisible / forceDark kept for backwards-compat with older pages.
  void bannerVisible;
  void forceDark;

  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const matchesPath = (path: string) => pathname === path || pathname.startsWith(path + "/");
  // Holiday snow or fireworks on every public page except Build (and its /pickleball theme page), the
  // account screens, and Bunot, which has its own snow in the scene.
  const seasonal = !["/build", "/pickleball", "/account", "/tools/bunot"].some(matchesPath);
  const isCurrent = (to: string, activePrefixes?: string[]) => {
    const path = to.split("#")[0];
    if (activePrefixes?.some(matchesPath)) return true;
    if (!path || path === "/") return pathname === "/";
    return matchesPath(path);
  };
  const [authOpen, setAuthOpen] = useState(false);
  // Email links (e.g. a team invite) open the sign-up/log-in form directly:
  // /?auth=signup&email=name@example.com
  const [authPreset, setAuthPreset] = useState<{ mode: "signin" | "signup"; email: string } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const mode = q.get("auth");
    if (mode !== "signup" && mode !== "signin") return;
    setAuthPreset({ mode, email: q.get("email") ?? "" });
    setAuthOpen(true);
    q.delete("auth");
    q.delete("email");
    const rest = q.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
  }, []);
  const [accountName, setAccountName] = useState<string | null>(cachedAccountName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(cachedAvatarUrl);
  const [isStaff, setIsStaff] = useState(cachedIsStaff);
  const accountHome = isStaff ? "/studio" : "/account";
  const accountLabel = isStaff ? "Studio Console" : "My Account";
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openMega, setOpenMega] = useState<string | null>(null);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const searchHits = useMemo(() => siteSearch(searchQ), [searchQ]);
  // Opening the search puts the cursor in it straight away (before paint, so phones raise the keyboard).
  const searchInput = useRef<HTMLInputElement | null>(null);
  useLayoutEffect(() => {
    if (searchOpen) searchInput.current?.focus({ preventScroll: true });
  }, [searchOpen]);
  const headerRef = useRef<HTMLElement | null>(null);
  const accountRef = useRef<HTMLDivElement | null>(null);
  const [panelTop, setPanelTop] = useState(64);
  const scrollYRef = useRef(0);

  // The account menu closes on a click outside it or Escape (and when a mega panel or search opens).
  useEffect(() => {
    if (!accountMenuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!accountRef.current?.contains(e.target as Node)) setAccountMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAccountMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [accountMenuOpen]);

  // Escape closes whichever overlay (menu / search) is open.
  useEffect(() => {
    if (!mobileOpen && !searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMobileOpen(false);
      setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, searchOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const applySession = (session: import("@supabase/supabase-js").Session | null) => {
      const name = (session?.user.user_metadata?.full_name as string | undefined) || session?.user.email || null;
      cachedAccountName = name;
      setAccountName(name);
      if (!session) {
        cachedAvatarUrl = null;
        setAvatarUrl(null);
        cachedIsStaff = false;
        setIsStaff(false);
        return;
      }
      supabase
        .from("profiles")
        .select("avatar_url, is_staff")
        .eq("id", session.user.id)
        .maybeSingle()
        .then(({ data }) => {
          cachedAvatarUrl = (data?.avatar_url as string | null) ?? null;
          setAvatarUrl(cachedAvatarUrl);
          cachedIsStaff = !!data?.is_staff;
          setIsStaff(cachedIsStaff);
        });
    };
    const onProfile = (e: Event) => {
      const detail = (e as CustomEvent<{ name?: string | null; avatarUrl?: string | null }>).detail;
      if (detail.name !== undefined) setAccountName((cachedAccountName = detail.name));
      if (detail.avatarUrl !== undefined) setAvatarUrl((cachedAvatarUrl = detail.avatarUrl));
    };
    window.addEventListener(PROFILE_EVENT, onProfile);
    supabase.auth.getSession().then(({ data }) => applySession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      // Token refreshes fire this too; only re-read the profile on real changes.
      if (_event === "TOKEN_REFRESHED") return;
      applySession(session);
    });
    return () => {
      sub.subscription.unsubscribe();
      window.removeEventListener(PROFILE_EVENT, onProfile);
    };
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      scrollYRef.current = window.scrollY;
      // Lenis keeps its own animated scroll target and fights a raw
      // window.scrollTo() by re-asserting its old position on the next
      // frame — use its own API to jump to top (scrollTo no-ops once
      // stopped, so this must happen before stop()) so the sticky header
      // (and this button) doesn't get dragged back off-screen.
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true });
        lenisRef.current.stop();
      } else {
        window.scrollTo(0, 0);
      }
      document.body.style.overflow = "hidden";
      // The panel sits below the header, but the header's own height varies
      // (announcement bar, banners, etc.) — measure it instead of guessing.
      const bottom = headerRef.current?.getBoundingClientRect().bottom;
      if (bottom) setPanelTop(bottom);
    } else {
      document.body.style.overflow = "";
      if (lenisRef.current) {
        lenisRef.current.start();
        lenisRef.current.scrollTo(scrollYRef.current, { immediate: true, force: true });
      } else {
        window.scrollTo(0, scrollYRef.current);
      }
    }
    return () => {
      document.body.style.overflow = "";
      lenisRef.current?.start();
    };
  }, [mobileOpen]);

  const go = (to: string) => {
    setOpenMega(null);
    setAccountMenuOpen(false);
    setMobileOpen(false);
    setSearchOpen(false);
    goTo(navigate, to);
    if (!to.includes("#")) window.scrollTo({ top: 0 });
  };

  const activeItem: NavItem | undefined = NAV_ITEMS.find(
    (i) => i.label === openMega,
  );
  // The desktop dropdown opens like apple.com's: it grows out of the bar in the same colour,
  // and the page behind blurs. It keeps the last item's content while it closes, so the panel
  // can animate shut instead of vanishing.
  const megaOpen = !!activeItem?.mega;
  const lastMegaRef = useRef<NavItem | undefined>(undefined);
  if (megaOpen) lastMegaRef.current = activeItem;
  const megaItem = megaOpen ? activeItem : lastMegaRef.current;
  // The search opens the same way.
  const panelOpen = megaOpen || searchOpen;
  const barBg = panelOpen ? "rgba(255,255,249,0.97)" : "rgba(255,255,249,0.9)";
  // The page blur starts at the header's bottom edge, so the announcement bar above it stays
  // sharp (it's site chrome like the menu, not page content). Tracked while open, since the
  // header's position changes as the announcement bar scrolls away.
  const [blurTop, setBlurTop] = useState(0);
  useEffect(() => {
    if (!panelOpen) return;
    const measure = () => setBlurTop(headerRef.current?.getBoundingClientRect().bottom ?? 0);
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [panelOpen]);

  return (
    <>
    <header
      ref={headerRef}
      className="sticky top-0 z-50"
      onMouseLeave={() => setOpenMega(null)}
    >
      <div
        className="transition-all duration-300"
        style={{
          background: barBg,
          backdropFilter: "blur(20px)",
          borderBottom: `1px solid ${scrolled && !panelOpen ? "var(--line)" : "transparent"}`,
        }}
      >
        {/* Desktop: one evenly spaced row in a centered column (the apple.com way) — the logo,
            the links and the account side are all items of this row (nav and the right group
            use `lg:contents`), so the gaps between them are equal. */}
        <div className="w-full px-6 md:px-10 flex items-center justify-between h-16 md:h-[72px] lg:h-[60px] lg:max-w-[1200px] lg:mx-auto">
          {/* Logo */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              go("/");
            }}
            className="flex min-h-11 flex-shrink-0 items-center"
            aria-label="The RSVP Studio — home"
          >
            <img
              src={LOGO}
              alt="The RSVP Studio"
              className="h-9 md:h-10 lg:h-9 w-auto"
              style={{ objectFit: "contain" }}
            />
          </a>

          {/* Desktop nav */}
          <nav className="hidden lg:contents">
            {NAV_ITEMS.map((item) => {
              const current = isCurrent(item.to, item.activePrefixes);
              // `openMega` only tracks which mega-DROPDOWN is open — for
              // items with no dropdown (Home)
              // it's always set to null on hover, so it can never signal
              // "hovering this item" for them. `hoveredItem` tracks plain
              // hover for every item so the underline/color reacts to
              // hover consistently, dropdown or not.
              const highlighted = openMega === item.label || hoveredItem === item.label || current;
              return (
                <button
                  key={item.label}
                  onMouseEnter={() => {
                    setOpenMega(item.mega ? item.label : null);
                    setHoveredItem(item.label);
                    if (item.mega) {
                      setAccountMenuOpen(false);
                      setSearchOpen(false);
                    }
                  }}
                  onMouseLeave={() => setHoveredItem(null)}
                  onFocus={() => {
                    setOpenMega(item.mega ? item.label : null);
                    setHoveredItem(item.label);
                    if (item.mega) {
                      setAccountMenuOpen(false);
                      setSearchOpen(false);
                    }
                  }}
                  onBlur={() => setHoveredItem(null)}
                  onClick={() => go(item.to)}
                  aria-current={current ? "page" : undefined}
                  className="relative whitespace-nowrap py-2 text-[12.5px] tracking-wide transition-colors"
                  style={{
                    color: highlighted ? "var(--acc-blue)" : "var(--indigo)",
                    fontWeight: 400,
                  }}
                >
                  {item.label}
                  {item.badge ? <span className={`ml-1.5 hidden min-[1120px]:inline-block rounded-full ${pillTone(item.badge)} px-1.5 py-[1px] align-[2px] text-[10px] font-semibold uppercase tracking-[0.06em]`}>{item.badge}</span> : null}
                </button>
              );
            })}
          </nav>

          {/* Right */}
          <div className="flex items-center gap-1.5 md:gap-4 lg:contents">
            {/* The coordinators' page, as a quiet link before search and Log in (like "Become a host"
                or "Join as a pro" on other sites): coordinators find it at a glance, couples read past it. */}
            <button onClick={() => go("/partners")} className="hidden lg:inline-flex min-h-11 items-center whitespace-nowrap text-[12.5px] tracking-wide transition-colors hover:text-[var(--acc-blue)]" style={{ color: "var(--indigo)" }}>
              Coordinators
            </button>
            <button
              aria-label="Search"
              aria-expanded={searchOpen}
              onClick={() => {
                setMobileOpen(false);
                setAccountMenuOpen(false);
                setOpenMega(null);
                setSearchOpen((v) => !v);
              }}
              className="grid place-items-center w-11 h-11 md:w-9 md:h-9 rounded-full transition-colors hover:bg-black/5"
              style={{ color: "var(--indigo)" }}
            >
              <i className="ri-search-line text-lg" />
            </button>
            {accountName ? (
              <div ref={accountRef} className="hidden md:block relative lg:-mr-3 xl:-mr-6">
                <button
                  onClick={() => {
                    setOpenMega(null);
                    setSearchOpen(false);
                    setAccountMenuOpen((v) => !v);
                  }}
                  aria-label="Account"
                  aria-expanded={accountMenuOpen}
                  className="flex items-center gap-2.5 rounded-full py-1 pl-3 pr-1 transition-colors hover:bg-black/5"
                >
                  <span className="max-w-[120px] truncate text-[14px] text-[var(--ink)]">
                    {accountName.includes("@") ? accountName.split("@")[0] : accountName.split(" ")[0]}
                  </span>
                  <img src={avatarUrl || defaultAvatar(accountName)} alt="" className="h-9 w-9 rounded-full object-cover ring-1 ring-[rgba(0,7,39,0.1)]" />
                </button>
                {accountMenuOpen && (
                  <div
                    className="absolute right-0 top-full z-10 mt-2 w-48 rounded-xl overflow-hidden shadow-lg"
                    style={{ background: "#fff", border: "1px solid var(--line)" }}
                  >
                    <button
                      onClick={() => {
                        setAccountMenuOpen(false);
                        go(accountHome);
                      }}
                      className="w-full text-left px-4 py-3 text-[14px] hover:bg-black/5"
                      style={{ color: "var(--ink)" }}
                    >
                      {accountLabel}
                    </button>
                    <button
                      onClick={async () => {
                        setAccountMenuOpen(false);
                        await supabase.auth.signOut();
                        go("/");
                      }}
                      className="w-full text-left px-4 py-3 text-[14px] hover:bg-black/5"
                      style={{ color: "var(--acc-coral)" }}
                    >
                      Log Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button onClick={() => setAuthOpen(true)} className="hidden md:inline-flex min-h-11 items-center whitespace-nowrap px-2 text-[14px] font-medium lg:px-0 lg:-mr-3 xl:-mr-6 lg:text-[12.5px] lg:font-normal lg:tracking-wide transition-colors hover:text-[var(--acc-blue)]" style={{ color: "var(--ink)" }}>
                Log in
              </button>
            )}
            {/* The main action for a visitor: ask for a quote (logging in is secondary). */}
            <button onClick={() => go("/enquire#start")} className="hidden md:inline-flex btn btn-primary whitespace-nowrap !normal-case !tracking-normal !font-normal !px-5 !py-2.5 !text-[14px] lg:!px-4 lg:!py-[7px] lg:!text-[12.5px] lg:!shadow-none">
              Get a quote
            </button>
            {/* Phones: log in (or open your account) without going through the menu. */}
            {accountName ? (
              <button
                onClick={() => go(accountHome)}
                aria-label={accountLabel}
                className="md:hidden grid place-items-center w-11 h-11 rounded-full"
              >
                <img src={avatarUrl || defaultAvatar(accountName)} alt="" className="h-8 w-8 rounded-full object-cover ring-1 ring-[rgba(0,7,39,0.1)]" />
              </button>
            ) : (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  go("/enquire#start");
                }}
                className="md:hidden inline-flex items-center h-11 px-4 rounded-full text-[14px] font-medium text-white whitespace-nowrap"
                style={{ background: "var(--acc-blue)" }}
              >
                Get a quote
              </button>
            )}
            <button
              aria-label={mobileOpen ? "Close menu" : "Menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              className="lg:hidden grid place-items-center w-11 h-11 -mr-2.5"
              onClick={() => {
                setSearchOpen(false);
                setMobileOpen((v) => !v);
              }}
              style={{ color: "var(--ink)" }}
            >
              <i className={`${mobileOpen ? "ri-close-line" : "ri-menu-line"} text-2xl`} />
            </button>
          </div>
        </div>
      </div>

      {/* Search, as apple.com's: the bar grows taller, one large line to type in with no box or
          underline, then a small grey label over plain links, each with an arrow. */}
      <div
        className="absolute inset-x-0 top-full grid transition-[grid-template-rows] duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
        style={{ gridTemplateRows: searchOpen ? "1fr" : "0fr", pointerEvents: searchOpen ? "auto" : "none" }}
        inert={!searchOpen}
      >
        <div className="overflow-hidden" style={{ background: barBg, backdropFilter: "blur(20px)" }}>
          <div data-lenis-prevent className="mx-auto max-h-[calc(100dvh-72px)] max-w-[1200px] overflow-y-auto overscroll-contain px-6 pb-10 pt-5 md:px-10 md:pb-[80px] md:pt-9">
            <label className="flex items-center gap-3">
              <span className="sr-only">Search RSVP Studio</span>
              <i className="ri-search-line text-[20px] text-[var(--slate)] md:text-[22px]" aria-hidden />
              <input
                ref={searchInput}
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && searchHits[0]) go(searchHits[0].to);
                }}
                placeholder="Search RSVP Studio"
                enterKeyHint="search"
                autoComplete="off"
                className="own-focus-ring h-11 min-w-0 flex-1 bg-transparent max-md:!text-[21px] font-semibold tracking-[-0.01em] text-[var(--ink)] outline-none placeholder:text-[var(--slate)] md:text-[24px]"
              />
              {searchQ ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchQ("");
                    searchInput.current?.focus();
                  }}
                  className="grid h-11 w-11 shrink-0 place-items-center text-[var(--slate)] transition-colors hover:text-[var(--ink)]"
                >
                  <i className="ri-close-circle-fill text-[18px]" aria-hidden />
                </button>
              ) : null}
            </label>
            <p className="mb-1 mt-5 text-[12px] font-medium leading-[1.33337] text-[var(--slate)] md:mb-[13.5px] md:mt-7">
              {!searchQ.trim() ? "Quick Links" : searchHits.length ? "Suggested Links" : "Nothing found"}
            </p>
            <ul>
              {(!searchQ.trim() ? QUICK_LINKS : searchHits.length ? searchHits : ASK_LINK).map((h) => (
                <li key={h.to + h.label}>
                  <button
                    onClick={() => go(h.to)}
                    className="group flex w-full items-baseline gap-2.5 py-2.5 text-left text-[16px] text-[var(--indigo)] transition-colors hover:text-[var(--acc-blue)] md:py-[3.5px] md:text-[12.5px] md:font-light md:leading-[1.33337] md:tracking-wide"
                  >
                    <i className="ri-arrow-right-line shrink-0 text-[13px] text-[var(--slate)] transition-colors group-hover:text-[var(--acc-blue)] md:text-[12px]" aria-hidden />
                    <span>
                      {h.label}
                      {h.where ? <span className="ml-2 text-[12px] font-normal text-[var(--slate)]">{h.where}</span> : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Desktop mega panel: the bar's own colour, no border or shadow, so it reads as the bar
          growing taller. Height animates via the 0fr → 1fr grid-row trick; `inert` keeps the
          closed panel's links out of the tab order. */}
      {megaItem?.mega && (
        <div
          className="hidden lg:grid absolute inset-x-0 top-full transition-[grid-template-rows] duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
          style={{ gridTemplateRows: megaOpen ? "1fr" : "0fr", pointerEvents: megaOpen ? "auto" : "none" }}
          inert={!megaOpen}
          onMouseEnter={() => megaOpen && setOpenMega(megaItem.label)}
        >
          <div
            className="overflow-hidden"
            style={{ background: barBg, backdropFilter: "blur(20px)" }}
          >
            <div key={megaItem.label} className="mega-in mx-auto max-w-[1200px] px-10 grid grid-cols-12 gap-10 pt-10 pb-[84px]">
              <div className="col-span-3">
                {/* apple.com sizing: a small grey label, one large link, then small plain links. */}
                <p className="text-[12px] font-medium text-[var(--slate)]">{megaItem.mega.exploreEyebrow}</p>
                <button
                  onClick={() => go(megaItem.mega!.exploreCta.to)}
                  className="mt-2.5 font-display text-[21px] leading-tight font-semibold text-[var(--ink)] hover:text-[var(--acc-blue)] transition-colors text-left"
                >
                  {megaItem.mega.exploreCta.label}
                </button>
                {megaItem.mega.feature ? <MegaFeature f={megaItem.mega.feature} go={go} /> : null}
              </div>
              {/* Columns of links, spaced as apple.com's menus: each column as wide as its links, the same 48px after each (32px on smaller laptops), so a column of short
                  links (Occasions) doesn't leave a wide empty space;
                  links 24px apart line to line; 17px from a heading to its first link. A group marked
                  `below` stacks under the one before it, in the same column, instead of starting its own. */}
              {(() => {
                const cols: (typeof megaItem.mega.groups)[] = [];
                for (const g of megaItem.mega.groups) {
                  if (g.below && cols.length) cols[cols.length - 1].push(g);
                  else cols.push([g]);
                }
                return (
              <div className="col-span-9 flex gap-x-8 xl:gap-x-12">
                {cols.map((col) => (
                  // a group under another starts a little lower, under the one above it
                  <div key={col[0].title} className="flex flex-col">
                {col.map((group, gi) => (
                  <div key={group.title}>
                    {gi ? <div aria-hidden className="h-[18px]" /> : null}
                    <p className="mb-[17px] text-[12px] leading-[1.33337] font-medium text-[var(--slate)]">{group.title}{group.badge ? <span className={`ml-1.5 inline-block rounded-full ${pillTone(group.badge)} px-1.5 py-[1px] align-[1px] text-[10px] leading-none font-semibold uppercase tracking-[0.06em]`}>{group.badge}</span> : null}</p>
                    <ul className="flex flex-col gap-[7px]">
                      {group.links.map((l) => {
                        // The link you're on shows in blue: the same page and the same #section, exactly
                        // (on /portfolio#monogram only Monogram, not every /portfolio link).
                        const [lp, lh = ""] = l.to.split("#");
                        const here = lp !== "/" && pathname === lp && hash === (lh ? `#${lh}` : "");
                        return (
                          <li key={l.label} className={l.gapBefore ? "mt-3" : undefined}>
                            <button
                              onClick={() => go(l.to)}
                              aria-current={here ? "page" : undefined}
                              className={`block whitespace-nowrap text-[12.5px] leading-[1.33337] font-light tracking-wide transition-colors text-left hover:text-[var(--acc-blue)] ${here ? "text-[var(--acc-blue)]" : "text-[var(--indigo)]"}`}
                            >
                              {l.label}
                              {l.badge ? <span className={`ml-1.5 inline-block rounded-full ${pillTone(l.badge)} px-1.5 py-[1px] align-[2px] text-[10px] font-semibold uppercase tracking-[0.06em]`}>{l.badge}</span> : null}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
                  </div>
                ))}
              </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Mobile panel */}
      {mobileOpen && (
        <div
          id="mobile-nav"
          data-lenis-prevent
          className="lg:hidden fixed inset-x-0 bottom-0 bg-[var(--warm-white)] overflow-y-auto overscroll-contain"
          style={{ top: panelTop }}
        >
          <div className="container-x py-6">
            {NAV_ITEMS.map((item) => {
              const expanded = mobileSection === item.label;
              return (
                <div key={item.label} className="border-b border-[var(--line)]">
                  <button
                    className="w-full flex items-center justify-between py-4 text-lg font-display"
                    onClick={() =>
                      item.mega
                        ? setMobileSection(expanded ? null : item.label)
                        : go(item.to)
                    }
                  >
                    <span
                      style={
                        isCurrent(item.to, item.activePrefixes)
                          ? { color: "var(--acc-blue)", fontWeight: 600 }
                          : undefined
                      }
                    >
                      {item.label}
                      {item.badge ? <span className={`ml-1.5 inline-block rounded-full ${pillTone(item.badge)} px-1.5 py-[1px] align-[2px] text-[10px] font-semibold uppercase tracking-[0.06em]`}>{item.badge}</span> : null}
                    </span>
                    {item.mega && (
                      <i
                        className={`ri-arrow-down-s-line text-xl transition-transform ${
                          expanded ? "rotate-180" : ""
                        }`}
                      />
                    )}
                  </button>
                  {item.mega && expanded && (
                    <div className="pb-4 pl-1 space-y-4">
                      <button
                        onClick={() => go(item.mega!.exploreCta.to)}
                        className="block w-full py-2.5 text-left text-[16px] font-medium text-[var(--acc-blue)]"
                      >
                        {item.mega.exploreCta.label}
                      </button>
                      {item.mega.feature ? <MegaFeature f={item.mega.feature} go={go} compact /> : null}
                      {item.mega.groups.map((group) => (
                        <div key={group.title}>
                          <p className="eyebrow mb-1">{group.title}{group.badge ? <span className={`ml-1.5 inline-block rounded-full ${pillTone(group.badge)} px-1.5 py-[1px] align-[1px] text-[10px] leading-none font-semibold uppercase tracking-[0.06em]`}>{group.badge}</span> : null}</p>
                          <ul>
                            {group.links.map((l) => (
                              <li key={l.label} className={l.gapBefore ? "mt-3" : undefined}>
                                <button
                                  onClick={() => go(l.to)}
                                  className="block w-full py-2.5 text-[16px] text-[var(--indigo)] text-left"
                                >
                                  {l.label}
                                  {l.badge ? <span className={`ml-1.5 inline-block rounded-full ${pillTone(l.badge)} px-1.5 py-[1px] align-[2px] text-[10px] font-semibold uppercase tracking-[0.06em]`}>{l.badge}</span> : null}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {/* Phones and tablets: the coordinators' page at the end of the menu, before the account. */}
            <button
              onClick={() => go("/partners")}
              className="mt-3 flex w-full items-center justify-between py-3 text-left text-[16px] text-[var(--slate)]"
            >
              Coordinators
              <i className="ri-arrow-right-line text-lg" aria-hidden />
            </button>
            {accountName ? (
              <div className="mt-6 space-y-2">
                <button
                  onClick={() => go(accountHome)}
                  className="btn btn-dark w-full"
                >
                  {accountLabel}
                </button>
                <button
                  onClick={async () => {
                    await supabase.auth.signOut();
                    go("/");
                  }}
                  className="btn btn-ghost w-full"
                >
                  Log Out
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  setAuthOpen(true);
                }}
                className="btn btn-dark w-full mt-6"
              >
                Log in / Sign up
              </button>
            )}
          </div>
        </div>
      )}

      <AuthModal
        open={authOpen}
        onClose={() => (setAuthOpen(false), setAuthPreset(null))}
        initialMode={authPreset?.mode}
        initialEmail={authPreset?.email}
      />
    </header>
    {/* While a dropdown is open the page behind blurs and dims a touch (apple.com). It sits just
        under the header. For a dropdown it never takes clicks (moving the mouse onto it leaves the
        header, which closes the dropdown); for the search, a click on it closes the search. `visibility` waits for the fade-out, then stops the blur rendering. */}
    <div
      aria-hidden
      onClick={() => setSearchOpen(false)}
      className={`fixed inset-x-0 bottom-0 z-40 motion-reduce:transition-none ${searchOpen ? "block" : "hidden pointer-events-none lg:block"}`}
      style={{
        top: blurTop,
        background: "rgba(0,7,39,0.12)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        opacity: panelOpen ? 1 : 0,
        visibility: panelOpen ? "visible" : "hidden",
        transition: panelOpen ? "opacity 300ms ease" : "opacity 300ms ease, visibility 0s linear 300ms",
      }}
    />
    {seasonal && <SeasonLayer />}
    </>
  );
}

/** Pages (menu + mega-menu links) and FAQ questions, best matches first. */
const SEARCH_INDEX = [
  ...NAV_ITEMS.flatMap((i) => [
    { label: i.label, to: i.to, where: "Page", text: i.label },
    ...(i.mega?.groups ?? []).flatMap((g) => g.links.map((l) => ({ label: l.label, to: l.to, where: `${i.label} · ${g.title}`, text: `${l.label} ${g.title} ${i.label}` }))),
  ]),
  ...FAQ_CATEGORIES.flatMap((c) => c.items.map((it) => ({ label: it.q, to: `/faqs#${faqId(it.q)}`, where: `FAQ · ${c.category}`, text: `${it.q} ${it.a}` }))),
  // words people search with that the pages don't use
  { label: "Prices: Build Your Website", to: "/build#pricing", where: "Page", text: "price prices pricing cost costs how much fee fees peso premium free plan plans" },
  { label: "Get a quote", to: "/enquire#start", where: "Page", text: "price prices pricing cost quote how much package packages custom invitation" },
  { label: "Mesa: Seating Charts", to: "/tools/seating-chart-maker", where: "Page", text: "seating chart table plan seat guests mesa" },
  ...(quizOpen() ? [{ label: "New Year Quiz: Who Will You Be?", to: "/2027", where: "Page", text: "2027 quiz new year character personality test match letter date friend january" }] : []),
  { label: "Pamasko: Christmas gift tree", to: "/pamasko", where: "Page", text: "pamasko christmas tree gift gifts message letter story instagram facebook pasko noche buena midnight" },
  { label: "Bunot: Monito Monita Draw", to: "/tools/bunot", where: "Page", text: "bunot bunutan monito monita manito manita kris kringle secret santa exchange gift christmas party draw names white elephant" },
];
type SearchLink = { label: string; to: string; where?: string };
const QUICK_LINKS: SearchLink[] = [
  { label: "Services", to: "/services" },
  { label: "Collections", to: "/collections" },
  { label: "Our work", to: "/portfolio" },
  { label: "FAQ", to: "/faqs" },
  { label: "Blog", to: "/blog" },
  { label: "Contact", to: "/contact" },
  { label: "Get a quote", to: "/enquire#start" },
];
const ASK_LINK: SearchLink[] = [{ label: "Ask us a question", to: "/faqs#ask" }];
function siteSearch(q: string) {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const seen = new Set<string>();
  return SEARCH_INDEX.map((e) => {
    const label = e.label.toLowerCase();
    const text = e.text.toLowerCase();
    const score = words.reduce((n, w) => n + (label.includes(w) ? 3 : text.includes(w) ? 1 : -100), 0);
    return { ...e, score };
  })
    .filter((e) => e.score > 0 && !seen.has(e.to + e.label) && seen.add(e.to + e.label))
    .sort((a, b) => b.score - a.score)
    .slice(0, 7);
}

/** A featured collection in a menu: its real invitations as three small phone screens, then its name.
 *  With one picture (a featured site), that picture wide instead. */
// Menu tags: FREE in a soft mint green, anything else (NEW) in the yellow.
const pillTone = (label: string) =>
  label.toLowerCase() === "free" ? "bg-[#dcf5e4] text-[#2f7d52]" : "bg-[#fff1cc] text-[#8a6a10]";

function MegaFeature({ f, go, compact = false }: { f: NavFeature; go: (to: string) => void; compact?: boolean }) {
  return (
    <button type="button" onClick={() => go(f.to)} className={`group block text-left ${compact ? "mt-4 mb-2 w-full" : "mt-7 w-full max-w-[240px]"}`}>
      <span className={`flex ${compact ? "gap-2" : "gap-2.5"}`}>
        {f.images.map((im) => {
          const wide = f.images.length === 1;
          return (
            <span
              key={im.src}
              className={`block overflow-hidden bg-[var(--warm-white)] shadow-[0_14px_28px_-18px_rgba(0,7,39,0.35)] ${
                wide ? (compact ? "w-[220px] rounded-[10px]" : "w-full rounded-[12px]") : compact ? "w-[64px] rounded-[10px]" : "w-1/3 rounded-[12px]"
              }`}
            >
              <img
                src={im.src}
                alt={im.alt}
                loading="lazy"
                className={`block w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${wide ? "aspect-[16/10]" : "aspect-[9/16]"}`}
              />
            </span>
          );
        })}
      </span>
      <span className={`mt-3 block text-[var(--slate)] ${compact ? "text-[11px] font-semibold uppercase tracking-[0.16em]" : "text-[12px]"}`}>{f.eyebrow}</span>
      <span className={`mt-1 block font-display font-semibold ${compact ? "text-lg" : "text-[15px]"} text-[var(--ink)] transition-colors group-hover:text-[var(--acc-blue)]`}>
        {f.title}
        <i className="ri-arrow-right-s-line ml-0.5 inline-block align-[-0.12em] font-normal transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </button>
  );
}
