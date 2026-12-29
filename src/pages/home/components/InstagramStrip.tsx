import { useEffect, useState } from "react";
import { Reveal } from "@/lib/Reveal";
import { IG_PROFILE, IG_POSTS, type IgPost } from "./instagram-data";

const SHOW = 6;

/**
 * The latest posts on @rsvpstudioo, once Instagram is connected in Studio → Website (api/_lib/instagram.ts);
 * until then, or if Instagram doesn't answer, the photos saved in instagram-data.ts.
 */
function useInstagramPosts(): IgPost[] | null {
  const [posts, setPosts] = useState<IgPost[] | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/instagram")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { connected?: boolean; posts?: IgPost[] } | null) => {
        if (live) setPosts(j?.connected && j.posts?.length ? j.posts : IG_POSTS);
      })
      .catch(() => {
        if (live) setPosts(IG_POSTS);
      });
    return () => {
      live = false;
    };
  }, []);
  return posts;
}

export default function InstagramStrip() {
  const loaded = useInstagramPosts();
  // Until the answer arrives: empty tiles of the same size, so nothing jumps.
  const posts: (IgPost | null)[] = loaded ? loaded.slice(0, SHOW) : Array.from({ length: SHOW }, () => null);

  return (
    <section className="py-10 md:py-14" style={{ background: "var(--tile-bg, var(--warm-white))" }}>
      <div className="container-x text-center">
        <Reveal as="p" className="eyebrow flex items-center justify-center gap-2 !tracking-[0.12em] sm:!tracking-[0.18em]">
          <i className="ri-instagram-line text-base" />
          Follow Along on Instagram
        </Reveal>
        <Reveal delay={0.05}>
          <a
            href={IG_PROFILE.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link mt-1.5 inline-block py-1.5 font-display text-2xl md:text-3xl font-semibold tracking-[-0.01em]"
          >
            @{IG_PROFILE.handle}
          </a>
        </Reveal>
      </div>

      <div className="container-x mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
        {posts.map((post, i) => (
          <Reveal key={post?.url ?? i} delay={i * 0.05}>
            {!post ? (
              <span className="block aspect-[4/5] rounded-xl bg-[var(--line)] opacity-40" aria-hidden />
            ) : (
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block overflow-hidden rounded-xl aspect-[4/5]"
              aria-label={post.caption}
            >
              <img
                src={post.img}
                alt={post.caption}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 grid place-items-center bg-[rgba(0,7,39,0.35)] text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <i className="ri-instagram-line text-2xl" />
              </span>
            </a>
            )}
          </Reveal>
        ))}
      </div>

      <div className="container-x mt-10 text-center">
        <a
          href={IG_PROFILE.url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-ghost !px-5 !py-[9px] !text-[14px] !font-normal !normal-case !tracking-normal !shadow-none"
        >
          View Profile
        </a>
      </div>
    </section>
  );
}
