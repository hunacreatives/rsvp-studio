import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { NAV_ITEMS, type NavFeature, type NavItem } from "../nav-data";
import { FAQ_CATEGORIES } from "@/pages/faqs/faq-data";
import { lenisRef } from "@/lib/lenis";
import { supabase } from "@/lib/supabase";
import AuthModal from "./AuthModal";
import Snowfall from "./Snowfall";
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
  const { pathname } = useLocation();
  const matchesPath = (path: string) => pathname === path || pathname.startsWith(path + "/");
  // Christmas snow on every public page except Build (and its /pickleball theme page), the
  // account screens, and Bunot, which has its own snow in the scene.
  const snow = !["/build", "/pickleball", "/account", "/tools/bunot"].some(matchesPath);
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
          background: "rgba(255,255,249,0.9)",
          backdropFilter: "blur(14px)",
          borderBottom: `1px solid ${scrolled ? "var(--line)" : "transparent"}`,
        }}
      >
        <div className="container-x flex items-center justify-between h-16 md:h-[72px]">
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
              className="h-9 md:h-10 w-auto"
              style={{ objectFit: "contain" }}
            />
          </a>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 2xl:gap-9">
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
                    if (item.mega) setAccountMenuOpen(false);
                  }}
                  onMouseLeave={() => setHoveredItem(null)}
                  onFocus={() => {
                    setOpenMega(item.mega ? item.label : null);
                    setHoveredItem(item.label);
                    if (item.mega) setAccountMenuOpen(false);
                  }}
                  onBlur={() => setHoveredItem(null)}
                  onClick={() => go(item.to)}
                  aria-current={current ? "page" : undefined}
                  className="relative whitespace-nowrap py-2 text-[13px] tracking-wide transition-colors"
                  style={{
                    color: highlighted ? "var(--acc-blue)" : "var(--indigo)",
                    fontWeight: current ? 600 : 500,
                  }}
                >
                  {item.label}
                  {item.badge ? <span className="ml-1.5 hidden min-[1120px]:inline-block rounded-full bg-[#fff1cc] px-1.5 py-[1px] align-[2px] text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8a6a10]">{item.badge}</span> : null}
                  <span
                    className="absolute left-0 -bottom-[1px] h-[2px] bg-[var(--acc-blue)] transition-all duration-300"
                    style={{ width: highlighted ? "100%" : "0%" }}
                  />
                </button>
              );
            })}
          </nav>

          {/* Right */}
          <div className="flex items-center gap-1.5 md:gap-4">
            <button
              aria-label="Search"
              aria-expanded={searchOpen}
              onClick={() => {
                setMobileOpen(false);
                setAccountMenuOpen(false);
                setSearchOpen((v) => !v);
              }}
              className="grid place-items-center w-11 h-11 md:w-9 md:h-9 rounded-full transition-colors hover:bg-black/5"
              style={{ color: "var(--indigo)" }}
            >
              <i className="ri-search-line text-lg" />
            </button>
            {/* The coordinators' page, as a quiet link beside Log in (like "Become a host" or "Join as a
                pro" on other sites): coordinators find it at a glance, couples read past it. */}
            <button onClick={() => go("/partners")} className="hidden lg:inline-flex min-h-11 items-center whitespace-nowrap px-2 text-[13px] transition-colors hover:text-[var(--ink)]" style={{ color: "var(--slate)" }}>
              Coordinators
            </button>
            {/* A hairline between it and the account side, so it doesn't read as a second Log in. */}
            <span className="hidden lg:block h-5 w-px bg-[rgba(0,7,39,0.15)]" aria-hidden />
            {accountName ? (
              <div ref={accountRef} className="hidden md:block relative">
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
              <button onClick={() => setAuthOpen(true)} className="hidden md:inline-flex min-h-11 items-center whitespace-nowrap px-2 text-[14px] font-medium" style={{ color: "var(--ink)" }}>
                Log in
              </button>
            )}
            {/* The main action for a visitor: ask for a quote (logging in is secondary). */}
            <button onClick={() => go("/enquire#start")} className="hidden md:inline-flex btn btn-primary whitespace-nowrap !px-5 !py-3 !text-[12px] xl:!px-6">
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

        {/* Search drawer */}
        {searchOpen && (
          <div
            data-lenis-prevent
            className="border-t border-[var(--line)] bg-[var(--warm-white)] max-h-[calc(100dvh-64px)] overflow-y-auto overscroll-contain"
          >
            <div className="container-x py-5 md:py-8">
              <div className="flex items-center gap-3 border-b border-[var(--ink)] pb-3 max-w-2xl">
                <i className="ri-search-line text-xl text-[var(--slate)]" />
                <input
                  autoFocus
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && searchHits[0]) go(searchHits[0].to);
                  }}
                  placeholder="Search pages and questions — e.g. monogram, price, RSVP"
                  aria-label="Search The RSVP Studio"
                  className="w-full bg-transparent outline-none text-lg font-display placeholder:text-[var(--slate)]"
                />
              </div>
              {searchQ.trim() ? (
                <ul className="mt-4 space-y-1">
                  {searchHits.map((h) => (
                    <li key={h.to + h.label}>
                      <button onClick={() => go(h.to)} className="w-full rounded-lg px-2 py-3 md:py-2 text-left hover:bg-black/5">
                        <span className="block text-[15px] text-[var(--ink)]">{h.label}</span>
                        <span className="block text-[12px] text-[var(--slate)]">{h.where}</span>
                      </button>
                    </li>
                  ))}
                  {!searchHits.length ? (
                    <li className="px-2 py-2 text-[14px] text-[var(--slate)]">
                      Nothing found.{" "}
                      <button onClick={() => go("/faqs#ask")} className="py-2 underline underline-offset-2">Ask us a question</button>
                    </li>
                  ) : null}
                </ul>
              ) : (
                <>
                  <p className="eyebrow mt-6 mb-3">Quick Links</p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 md:gap-6">
                    {[["Services", "/services"], ["Collections", "/collections"], ["Our work", "/portfolio"], ["FAQ", "/faqs"], ["Blog", "/blog"], ["Contact", "/contact"], ["Get a quote", "/enquire#start"]].map(([label, to]) => (
                      <button key={to} onClick={() => go(to)} className="py-2.5 md:py-0 text-[var(--indigo)] hover:text-[var(--acc-blue)] transition-colors">
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Desktop mega panel */}
      {activeItem?.mega && (
        <div
          className="hidden lg:block absolute inset-x-0 top-full"
          onMouseEnter={() => setOpenMega(activeItem.label)}
        >
          <div
            className="border-y border-[var(--line)] shadow-[0_24px_48px_-24px_rgba(0,7,39,0.18)]"
            style={{ background: "var(--paper)" }}
          >
            <div className="container-x grid grid-cols-12 gap-10 py-12">
              <div className="col-span-4">
                <p className="eyebrow">{activeItem.mega.exploreEyebrow}</p>
                <button
                  onClick={() => go(activeItem.mega!.exploreCta.to)}
                  className="mt-3 font-display text-2xl font-semibold text-[var(--ink)] hover:text-[var(--acc-blue)] transition-colors text-left"
                >
                  {activeItem.mega.exploreCta.label}
                </button>
                {activeItem.mega.feature ? <MegaFeature f={activeItem.mega.feature} go={go} /> : null}
              </div>
              <div className="col-span-8 grid sm:grid-cols-2 gap-x-10 gap-y-8">
                {activeItem.mega.groups.map((group) => (
                  <div key={group.title}>
                    <p className="eyebrow mb-4">{group.title}</p>
                    <ul className="space-y-3">
                      {group.links.map((l) => {
                        // The page you're on shows in blue (only exact pages: "/services" alone isn't a link here).
                        const here = l.to.split("#")[0] !== "/" && isCurrent(l.to);
                        return (
                          <li key={l.label}>
                            <button
                              onClick={() => go(l.to)}
                              aria-current={here ? "page" : undefined}
                              className={`text-[15px] transition-colors text-left hover:text-[var(--acc-blue)] ${here ? "font-semibold text-[var(--acc-blue)]" : "text-[var(--indigo)]"}`}
                            >
                              {l.label}
                              {l.badge ? <span className="ml-1.5 inline-block rounded-full bg-[#fff1cc] px-1.5 py-[1px] align-[2px] text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8a6a10]">{l.badge}</span> : null}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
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
                      {item.badge ? <span className="ml-1.5 inline-block rounded-full bg-[#fff1cc] px-1.5 py-[1px] align-[2px] text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8a6a10]">{item.badge}</span> : null}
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
                          <p className="eyebrow mb-1">{group.title}</p>
                          <ul>
                            {group.links.map((l) => (
                              <li key={l.label}>
                                <button
                                  onClick={() => go(l.to)}
                                  className="block w-full py-2.5 text-[16px] text-[var(--indigo)] text-left"
                                >
                                  {l.label}
                                  {l.badge ? <span className="ml-1.5 inline-block rounded-full bg-[#fff1cc] px-1.5 py-[1px] align-[2px] text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8a6a10]">{l.badge}</span> : null}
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
    {snow && <Snowfall />}
    </>
  );
}

/** Pages (menu + mega-menu links) and FAQ questions, best matches first. */
const SEARCH_INDEX = [
  ...NAV_ITEMS.flatMap((i) => [
    { label: i.label, to: i.to, where: "Page", text: i.label },
    ...(i.mega?.groups ?? []).flatMap((g) => g.links.map((l) => ({ label: l.label, to: l.to, where: `${i.label} · ${g.title}`, text: `${l.label} ${g.title} ${i.label}` }))),
  ]),
  ...FAQ_CATEGORIES.flatMap((c) => c.items.map((it) => ({ label: it.q, to: `/faqs#${c.slug}`, where: `FAQ · ${c.category}`, text: `${it.q} ${it.a}` }))),
  // words people search with that the pages don't use
  { label: "Prices: Build Your Website", to: "/build#pricing", where: "Page", text: "price prices pricing cost costs how much fee fees peso premium free plan plans" },
  { label: "Get a quote", to: "/enquire#start", where: "Page", text: "price prices pricing cost quote how much package packages custom invitation" },
  { label: "Mesa: free seating charts", to: "/tools/seating-chart-maker", where: "Page", text: "seating chart table plan seat guests mesa" },
  ...(quizOpen() ? [{ label: "New Year Quiz: who will you be?", to: "/2027", where: "Page", text: "2027 quiz new year character personality test match letter date friend january" }] : []),
  { label: "Pamasko: Christmas gift tree", to: "/pamasko", where: "Page", text: "pamasko christmas tree gift gifts message letter story instagram facebook pasko noche buena midnight" },
  { label: "Bunot: monito monita draw", to: "/tools/bunot", where: "Page", text: "bunot bunutan monito monita manito manita kris kringle secret santa exchange gift christmas party draw names white elephant" },
];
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

/** A featured collection in a menu: its real invitations as three small phone screens, then its name. */
function MegaFeature({ f, go, compact = false }: { f: NavFeature; go: (to: string) => void; compact?: boolean }) {
  return (
    <button type="button" onClick={() => go(f.to)} className={`group block text-left ${compact ? "mt-4 mb-2 w-full" : "mt-8 w-full max-w-[300px]"}`}>
      <span className={`flex ${compact ? "gap-2" : "gap-2.5"}`}>
        {f.images.map((im) => (
          <span key={im.src} className={`block overflow-hidden bg-[var(--warm-white)] shadow-[0_14px_28px_-18px_rgba(0,7,39,0.35)] ${compact ? "w-[64px] rounded-[10px]" : "w-1/3 rounded-[12px]"}`}>
            <img src={im.src} alt={im.alt} loading="lazy" className="block aspect-[9/16] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
          </span>
        ))}
      </span>
      <span className="mt-3 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--slate)]">{f.eyebrow}</span>
      <span className="mt-1 block font-display text-lg font-semibold text-[var(--ink)] transition-colors group-hover:text-[var(--acc-blue)]">{f.title} →</span>
    </button>
  );
}
