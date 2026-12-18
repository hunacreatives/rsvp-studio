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
};

export default function CollectionDemoPage() {
  const { slug = "" } = useParams<{ slug: string }>();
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
