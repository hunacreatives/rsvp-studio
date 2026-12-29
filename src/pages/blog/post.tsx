import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AnnouncementBar from "../home/components/AnnouncementBar";
import Navbar from "../home/components/Navbar";
import FooterSection from "../home/components/FooterSection";
import { formatDate } from "@/pages/account/portal/format";
import Markdown from "./Markdown";
import ServiceCta from "@/components/ServiceCta";
import { PostCards, PostCover } from "./page";
import { loadPost, loadPublishedPosts, readMinutes, seoDescription, seoTitle, type BlogPost } from "./blogApi";

// /blog/:slug — one article: title, cover, the story, sharing, and more to read.
// Drafts open too for staff (RLS lets only them read unpublished posts).

// The server sends these tags already (api/_lib/blog-page.ts) for search engines and link
// previews; this keeps them right when someone moves between articles in the app.
function setHeadMeta(post: BlogPost) {
  document.title = `${seoTitle(post)} — The RSVP Studio`;
  const desc = seoDescription(post);
  const url = `https://thersvpstudio.com/blog/${post.slug}`;
  for (const [sel, attr, key, val] of [
    ['meta[name="description"]', "name", "description", desc],
    ['meta[property="og:title"]', "property", "og:title", seoTitle(post)],
    ['meta[property="og:description"]', "property", "og:description", desc],
    ['meta[property="og:url"]', "property", "og:url", url],
    ...(post.cover_url ? [['meta[property="og:image"]', "property", "og:image", post.cover_url] as const] : []),
  ] as const) {
    let el = document.head.querySelector<HTMLMetaElement>(sel);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.content = val;
  }
  let canon = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canon) {
    canon = document.createElement("link");
    canon.rel = "canonical";
    document.head.appendChild(canon);
  }
  canon.href = url;
}

export default function BlogPostPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<BlogPost | null | undefined>(undefined);
  const [more, setMore] = useState<BlogPost[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPost(undefined);
    Promise.all([loadPost(slug), loadPublishedPosts()]).then(([p, all]) => {
      setPost(p);
      if (p) setHeadMeta(p);
      const others = (all ?? []).filter((o) => o.slug !== slug);
      // Same topic first, then the newest.
      setMore([...others.filter((o) => o.category === p?.category), ...others].filter((o, i, a) => a.indexOf(o) === i).slice(0, 3));
    });
    window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const url = typeof window !== "undefined" ? `${window.location.origin}/blog/${slug}` : "";
  const copy = async () => {
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main className="pb-20 md:pb-28">
        {post === undefined ? (
          <div className="container-x mx-auto mt-16 max-w-3xl space-y-4" aria-hidden>
            <div className="h-4 w-32 animate-pulse rounded bg-[var(--paper)]" />
            <div className="h-12 w-full animate-pulse rounded bg-[var(--paper)]" />
            <div className="aspect-[16/9] w-full animate-pulse rounded-[28px] bg-[var(--paper)]" />
          </div>
        ) : post === null ? (
          <section className="container-x mt-24 text-center">
            <h1 className="font-display font-semibold leading-display tracking-[-0.02em] text-[var(--ink)] text-balance" style={{ fontSize: "clamp(2.125rem, 4.5vw, 3.25rem)" }}>We couldn’t find that article</h1>
            <p className="mt-3 text-[var(--slate)]">It may have moved. The latest articles are on the journal.</p>
            <Link to="/blog" className="btn btn-primary mt-8 inline-flex !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none">
              Go to the journal
            </Link>
          </section>
        ) : (
          <article>
            <header className="container-x mx-auto max-w-3xl pt-8 text-center md:pt-14">
              <Link to="/blog" className="text-link inline-flex min-h-11 items-center gap-1.5 text-[14px] tracking-small">
                <i className="ri-arrow-left-line" aria-hidden /> The Journal
              </Link>
              {post.status !== "published" ? (
                <p className="mx-auto mt-3 w-fit rounded-full bg-[var(--acc-yellow)] px-3 py-1 text-[12px] leading-caption text-[var(--ink)]">Draft — only the studio can see this</p>
              ) : null}
              <p className="mt-4 text-[17px] leading-body tracking-body text-[var(--slate)]">{post.category}</p>
              <h1 className="mt-2 font-display font-semibold leading-display tracking-[-0.02em] text-[var(--ink)] text-balance" style={{ fontSize: "clamp(2.125rem, 4.5vw, 3.25rem)" }}>
                {post.title}
              </h1>
              {post.excerpt ? <p className="mx-auto mt-5 max-w-2xl text-[17px] leading-body tracking-body text-[var(--slate)] text-balance md:text-[19px]">{post.excerpt}</p> : null}
              <p className="mt-5 text-[14px] leading-small tracking-small text-[var(--slate)]">
                By {post.author} <span aria-hidden>·</span> {post.published_at ? formatDate(post.published_at) : "Not published"} <span aria-hidden>·</span> {readMinutes(post.body)} min read
              </p>
            </header>

            {post.cover_url ? (
              <div className="container-x mt-10 md:mt-14">
                <div className="mx-auto aspect-[16/9] max-w-5xl overflow-hidden rounded-[28px]">
                  <PostCover post={post} />
                </div>
              </div>
            ) : null}

            <div className="container-x mt-10 md:mt-14">
              <div className="mx-auto max-w-[68ch] space-y-5 text-[17px] leading-body tracking-body text-[#2a2c3d] md:text-[18px]">
                {post.body.trim() ? <Markdown source={post.body} /> : <p className="text-[var(--slate)]">This article is still being written.</p>}
              </div>

              {/* Share */}
              <div className="mx-auto mt-12 flex max-w-[68ch] flex-wrap items-center gap-2 border-t border-[var(--line)] pt-6 text-[17px] tracking-body md:gap-3 md:text-[18px]">
                <p className="mr-auto text-[14px] text-[var(--ink)]">Share this article</p>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Share on Facebook"
                  className="grid h-11 w-11 place-items-center rounded-full border border-[var(--line)] text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  <i className="ri-facebook-fill text-lg" />
                </a>
                <a
                  href={`fb-messenger://share/?link=${encodeURIComponent(url)}`}
                  aria-label="Send in Messenger"
                  className="grid h-11 w-11 place-items-center rounded-full border border-[var(--line)] text-[var(--ink)] hover:border-[var(--ink)] md:hidden"
                >
                  <i className="ri-messenger-line text-lg" />
                </a>
                <button onClick={copy} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--line)] px-4 text-[14px] font-normal tracking-small text-[var(--ink)] hover:border-[var(--ink)]">
                  <i className="ri-link" aria-hidden /> {copied ? "Copied" : "Copy link"}
                </button>
              </div>
            </div>
          </article>
        )}

        {/* More to read */}
        {post && more.length ? (
          <section className="container-x mt-14 md:mt-20">
            <h2 className="h-section text-[var(--ink)]">More from the journal</h2>
            <PostCards posts={more} excerpts={false} />
          </section>
        ) : null}

        {post ? (
          <section className="container-x mt-14 md:mt-20">
            <ServiceCta
              heading="Planning something special?"
              line="Tell us about your celebration and we’ll help bring it to life."
              quote={() => navigate("/enquire#start")}
              build={() => navigate("/build")}
            />
          </section>
        ) : null}
      </main>
      <FooterSection />
    </>
  );
}
