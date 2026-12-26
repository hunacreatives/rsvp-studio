import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { suraltaDemo } from "../../content/fixtures/suralta-demo";

// BESPOKE, not a template: the Suralta year-end party and retirement celebration (Dec 29 2026), a
// semi-custom build for that one event (supabase/suralta-template.sql keeps it hidden: never in the
// gallery, never offered). It's in the registry only because that's how a site renders here.
const SuraltaTemplate = lazyTemplate(() => import("./SuraltaTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "suralta",
  fontPairingId: "instrument-manrope",
  sectionVisibility: { ...defaultSectionVisibility },
};

export const suraltaTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "suralta",
  label: "Suralta year-end (bespoke)",
  keywords: [],
  archetype: "cinematic",
  previewThumbnailUrl: "/event-templates/suralta/cover.jpg?v=1",
  cardImage: "/event-templates/suralta/cover.jpg?v=1",
  component: SuraltaTemplate,
  defaultSettings,
  tier: "premium",
  offered: false,
  entourage: false,
  demoContent: suraltaDemo,
  uses: ["dateVenue"],
  hideable: [],
  customFields: [],
};
