import { useEffect } from "react";
import { Navigate, useParams } from "react-router-dom";
import { getTemplateDefinition } from "../engine/registry";
import { resolveTemplate } from "../engine/render";
import { SiteCreditProvider } from "../engine/siteCredit";
import { TemplateFallback } from "../engine/lazyTemplate";
import SiteLoading from "./SiteLoading";
import { RsvpSampleContext } from "../spec/runtime/useRsvpForm";
import { scrollToTopNow } from "@/lib/lenis";
import { normalizeEventContent } from "../content/normalize";

// /collections/<slug>: a semi-custom design from the collections page ("See it live"), open as a
// guest would see it, with its sample content. Semi-custom designs are hidden from the self-serve
// gallery, so /build/preview can't show them. The reply card only pretends (RsvpSampleContext: it
// thanks the guest and says it's a sample). The Watercolor Collection's live pages are static
// (vercel.json sends their slugs to /public/watercolor/<slug>/).
const LIVE: Record<string, { templateId: string; title: string }> = {
  "little-prince": { templateId: "little-prince", title: "Little Prince" },
  circus: { templateId: "circus", title: "Circus" },
  "under-the-sea": { templateId: "under-the-sea", title: "Under the Sea" },
  "jungle-safari": { templateId: "into-the-wild", title: "Jungle Safari" },
  // not a collection design: the portfolio case study's copy of the real invite, so a visitor there
  // can't send the client a reply (works.ts, jci-zugbuana-36th-induction)
  jci36: { templateId: "jci36", title: "JCI Zugbuana’s 36th Induction" },
  // the same for Francis at 29 (works.ts, francis-last-save-before-thirty)
  lastsave: { templateId: "lastsave", title: "Last Save Before Thirty" },
};

// The Watercolor Collection's static pages. On the live site vercel.json serves them before the
// app ever loads; anywhere the app gets the address instead (local dev, a cached app shell), load
// the static page rather than bouncing back to /collections.
const WATERCOLOR = new Set(["opening-night", "special-delivery", "by-the-sea"]);

export default function CollectionDemoPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  if (WATERCOLOR.has(slug)) {
    window.location.replace(`/watercolor/${slug}/index.html`);
    return null;
  }
  return <CollectionDemo slug={slug} />;
}

function CollectionDemo({ slug }: { slug: string }) {
  const live = LIVE[slug];
  const definition = live ? getTemplateDefinition(live.templateId) : undefined;

  useEffect(() => {
    scrollToTopNow();
    if (!live) return;
    const prev = document.title;
    document.title = `${live.title} · The RSVP Studio`;
    return () => {
      document.title = prev;
    };
  }, [live]);

  if (!live || !definition?.demoContent) return <Navigate to="/collections" replace />;
  const resolved = resolveTemplate({ activeTemplateId: live.templateId, byTemplate: {} });
  const Template = resolved.definition.component;
  return (
    <SiteCreditProvider value={{ show: true }}>
      <TemplateFallback.Provider value={<SiteLoading />}>
        <RsvpSampleContext.Provider value>
          <Template content={normalizeEventContent(definition.demoContent)} settings={resolved.settings} demo />
        </RsvpSampleContext.Provider>
      </TemplateFallback.Provider>
    </SiteCreditProvider>
  );
}
