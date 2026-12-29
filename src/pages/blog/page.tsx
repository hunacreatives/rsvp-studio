import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AnnouncementBar from "../home/components/AnnouncementBar";
import Navbar from "../home/components/Navbar";
import FooterSection from "../home/components/FooterSection";
import ServiceCta from "@/components/ServiceCta";
import { formatDate } from "@/pages/account/portal/format";
import { BLOG_CATEGORIES, loadPublishedPosts, readMinutes, type BlogPost } from "./blogApi";

// /blog — the journal: a featured story, topics, the latest articles, and a way
// to get in touch. Posts are written in Studio → Blog (supabase/blog.sql).

const PAGE = 9;

const demoPost = (slug: string, title: string, excerpt: string, category: string, date: string, words: number, featured = false): BlogPost => ({
  id: slug, slug, title, excerpt, category, featured, body: "word ".repeat(words), cover_url: null, cover_alt: null, author: "The RSVP Studio",
  seo_title: null, seo_description: null, focus_keyword: null,
  status: "published", published_at: date, created_at: date, updated_at: date,
});
const DEMO_POSTS: BlogPost[] = [
  demoPost("wedding-invitation-wording", "A Guide to Wedding Invitation Wording", "From formal to modern, here’s everything you need to know about what to include in your wedding invitation.", "Wedding", "2026-07-08T00:00:00Z", 1600, true),
  demoPost("details-that-make-an-impression", "The Details That Make an Impression", "From paper choices to finishing touches, explore how thoughtful details elevate your event stationery.", "Stationery", "2026-06-30T00:00:00Z", 1200),
  demoPost("seamless-wedding-day-timeline", "A Seamless Wedding Day Timeline", "A practical guide to help you plan a relaxed and well-paced celebration.", "Planning", "2026-06-18T00:00:00Z", 1400),
  demoPost("celebration-venues-in-cebu", "Our Favorite Celebration Venues in Cebu", "A curated list of beautiful spaces for intimate gatherings and larger celebrations.", "Events", "2026-06-09T00:00:00Z", 1000),
];

export function PostCover({ post, className = "" }: { post: Pick<BlogPost, "cover_url" | "cover_alt" | "title">; className?: string }) {
  return post.cover_url ? (
    <img src={post.cover_url} alt={post.cover_alt ?? ""} loading="lazy" decoding="async" className={`h-full w-full object-cover ${className}`} />
  ) : (
    // No photo yet: a quiet paper panel with the monogram, never a broken image.
    <div className={`grid h-full w-full place-items-center bg-[var(--paper)] ${className}`} aria-hidden>
      <img src="/brand/monogram-dark.png" alt="" className="w-[22%] max-w-[90px] opacity-[0.12]" />
    </div>
  );
}

export function PostMeta({ post, className = "" }: { post: BlogPost; className?: string }) {
  return (
    <p className={`text-[13px] leading-small tracking-small text-[var(--slate)] ${className}`}>
      {formatDate(post.published_at)} <span aria-hidden>·</span> {readMinutes(post.body)} min read
    </p>
  );
}

// Apple's quiet hover: the whole card lifts a touch. Mouse only, off for reduced motion.
const LIFT =
  "transition-[transform,box-shadow] duration-700 ease-[cubic-bezier(0.25,0.1,0.25,1)] [@media(hover:hover)]:hover:scale-[1.006] [@media(hover:hover)]:hover:shadow-[0_28px_60px_-34px_rgba(29,31,70,0.45)] motion-reduce:transition-none motion-reduce:hover:scale-100";

/** Articles as compact cards. Phones: a small picture beside the words, so several fit on a screen.
 *  Wider: the picture on top, three to a row; leftovers become rows of two with the picture beside. */
export function PostCards({ posts, excerpts = true }: { posts: BlogPost[]; excerpts?: boolean }) {
  const n = posts.length;
  const wide = n % 3 === 2 ? 2 : n % 3 === 1 && n >= 4 ? 4 : 0;
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4 md:mt-5 lg:grid-cols-6">
      {posts.map((p, i) => {
        const side = i >= n - wide;
        return (
          <li key={p.id} className={side ? "lg:col-span-3" : "lg:col-span-2"}>
            <Link to={`/blog/${p.slug}`} className={`flex h-full overflow-hidden rounded-[18px] bg-[#f9f9f1] sm:flex-col ${side ? "lg:flex-row" : ""} ${LIFT}`}>
              <div className={`relative w-[116px] shrink-0 overflow-hidden sm:aspect-[16/9] sm:w-full ${side ? "lg:aspect-auto lg:w-[42%]" : ""}`}>
                <PostCover post={p} className="absolute inset-0" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
                <p className="text-[12px] leading-caption tracking-caption text-[var(--slate)]">{p.category}</p>
                <h3 className="mt-1 font-display text-[16px] font-semibold leading-snug tracking-[-0.01em] text-[var(--ink)] sm:text-[18px]">{p.title}</h3>
                {excerpts && p.excerpt ? <p className="mt-1.5 hidden text-[14px] leading-small tracking-small text-[var(--slate)] sm:line-clamp-3">{p.excerpt}</p> : null}
                <PostMeta post={p} className="mt-auto pt-2 !text-[12px] sm:pt-3" />
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function Blog() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [posts, setPosts] = useState<BlogPost[] | null | undefined>(undefined);
  const [shown, setShown] = useState(PAGE);
  const [searchOpen, setSearchOpen] = useState(false);
  const topic = params.get("topic") ?? "All";
  const q = params.get("q") ?? "";
  useEffect(() => {
    // ?demo on localhost: the design's sample articles, to see the layout.
    if (import.meta.env.DEV && params.has("demo")) return setPosts(DEMO_POSTS);
    loadPublishedPosts().then(setPosts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Only topics that have articles, in the order of the design.
  const topics = useMemo(() => {
    const used = new Set((posts ?? []).map((p) => p.category));
    return ["All", ...BLOG_CATEGORIES.filter((c) => used.has(c)), ...[...used].filter((c) => !(BLOG_CATEGORIES as readonly string[]).includes(c))];
  }, [posts]);

  const list = posts ?? [];
  const filtered = list.filter(
    (p) => (topic === "All" || p.category === topic) && (!q || `${p.title} ${p.excerpt ?? ""} ${p.category}`.toLowerCase().includes(q.toLowerCase())),
  );
  const browsing = topic !== "All" || !!q;
  const featured = browsing ? null : list.find((p) => p.featured) ?? list[0] ?? null;
  const rest = filtered.filter((p) => p !== featured);

  const setParam = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
    setShown(PAGE);
  };

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main className="pb-20 md:pb-28">
        {/* Hero */}
        <section className="container-x pt-4 text-center md:pt-6">
          <p className="text-[15px] leading-body text-[var(--slate)]">The Journal</p>
          <h1 className="mx-auto mt-1 max-w-5xl font-display font-semibold leading-display tracking-[-0.02em] text-[var(--ink)] text-balance" style={{ fontSize: "clamp(2.125rem, 4.5vw, 3.25rem)" }}>
            Inspiration for meaningful celebrations
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-[15px] leading-body text-[var(--slate)] text-balance md:text-[17px] md:tracking-body">
            Ideas, guides and stories on invitations, events, and everything in between.
          </p>
        </section>

        {/* Topics + search */}
        {list.length ? (
          <section className="container-x mt-5 md:mt-6">
            <div className="flex items-center gap-3">
              <div className="relative min-w-0 flex-1">
                <div role="group" aria-label="Topics" className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {topics.map((t) => (
                    <button
                      key={t}
                      aria-pressed={topic === t}
                      onClick={() => setParam("topic", t === "All" ? null : t)}
                      className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 text-[14px] font-normal tracking-small transition-colors md:min-h-[38px] ${
                        topic === t ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--ink)]"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Search articles"
                aria-expanded={searchOpen || !!q}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--line)] text-[var(--ink)] hover:border-[var(--ink)]"
              >
                <i className="ri-search-line text-lg" />
              </button>
            </div>
            {searchOpen || q ? (
              <input
                autoFocus
                value={q}
                onChange={(e) => setParam("q", e.target.value || null)}
                placeholder="Search articles"
                aria-label="Search articles"
                className="own-focus-ring mt-3 h-12 w-full rounded-full border border-[var(--line)] bg-white px-5 text-[16px] text-[var(--ink)] outline-none focus:border-[var(--ink)]"
              />
            ) : null}
          </section>
        ) : null}

        {posts === undefined ? (
          <div className="container-x mt-6 grid gap-5 md:grid-cols-3" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div key={i} className="aspect-[4/3] animate-pulse rounded-[24px] bg-[#f9f9f1]" />
            ))}
          </div>
        ) : !list.length ? (
          <section className="container-x mt-14 text-center">
            <p className="text-[17px] leading-body tracking-body text-[var(--slate)]">Our first articles are on the way.</p>
          </section>
        ) : (
          <>
            {/* Featured */}
            {featured ? (
              <section className="container-x mt-4">
                <Link to={`/blog/${featured.slug}`} className={`grid overflow-hidden rounded-[24px] bg-[#f9f9f1] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:rounded-[28px] ${LIFT}`}>
                  <div className="aspect-[16/10] overflow-hidden sm:aspect-[21/10] lg:relative lg:aspect-auto lg:min-h-[300px]">
                    <PostCover post={featured} className="lg:absolute lg:inset-0" />
                  </div>
                  <div className="flex flex-col justify-center p-5 md:p-6 lg:p-8">
                    <p className="text-[13px] leading-small tracking-small text-[var(--slate)]">Featured · {featured.category}</p>
                    <h2 className="mt-2 font-display font-semibold leading-headline tracking-[-0.02em] text-[var(--ink)] text-balance" style={{ fontSize: "clamp(1.375rem, 2.1vw, 1.75rem)" }}>
                      {featured.title}
                    </h2>
                    {featured.excerpt ? <p className="mt-2.5 text-[15px] leading-body text-[var(--slate)]">{featured.excerpt}</p> : null}
                    <PostMeta post={featured} className="mt-3" />
                  </div>
                </Link>
              </section>
            ) : null}

            {/* Latest */}
            <section className={`container-x ${browsing ? "mt-6 md:mt-8" : "mt-8 md:mt-10"}`}>
              <h2 className="font-display text-[24px] font-semibold leading-headline tracking-[-0.02em] text-[var(--ink)] md:text-[28px]">
                {browsing ? (q ? `Results for “${q}”` : topic) : "Latest articles"}
              </h2>
              {rest.length ? (
                <PostCards posts={rest.slice(0, shown)} />
              ) : (
                <p className="mt-5 text-[17px] leading-body tracking-body text-[var(--slate)]">{browsing ? "No articles match yet." : "More articles soon."}</p>
              )}
              {rest.length > shown ? (
                <div className="mt-8 text-center">
                  <button onClick={() => setShown((n) => n + PAGE)} className="btn btn-ghost !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none">
                    More articles
                  </button>
                </div>
              ) : null}
            </section>
          </>
        )}

        {/* The card the service pages end on */}
        <section className="container-x mt-14 md:mt-20">
          <ServiceCta
            heading="Planning something special?"
            line="Tell us about your celebration and we’ll help bring it to life."
            quote={() => navigate("/enquire#start")}
            build={() => navigate("/build")}
          />
        </section>
      </main>
      <FooterSection />
    </>
  );
}
