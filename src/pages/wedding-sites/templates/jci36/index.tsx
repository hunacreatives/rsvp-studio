import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { jci36Demo } from "../../content/fixtures/jci36-demo";

// BESPOKE, not a template: JCI Zugbuana's 36th Induction & Turn-over (Jan 15 2027), built by the studio
// for that one event (supabase/jci36-template.sql keeps it hidden: never in the gallery, never offered).
// It lives in the registry only because that's how a site renders here: the Guests tab, reply emails
// and the link preview all come with it. The design itself is fixed (no builder fields).
const Jci36Template = lazyTemplate(() => import("./Jci36Template"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "jci36",
  fontPairingId: "instrument-manrope",
  sectionVisibility: { ...defaultSectionVisibility },
};

export const jci36TemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "jci36",
  label: "JCI Zugbuana 36th (bespoke)",
  keywords: [],
  archetype: "cinematic",
  previewThumbnailUrl: "/event-templates/jci36/cover.jpg?v=1",
  cardImage: "/event-templates/jci36/cover.jpg?v=1",
  component: Jci36Template,
  defaultSettings,
  tier: "premium",
  // never in the gallery, even before the catalog loads
  offered: false,
  entourage: false,
  demoContent: jci36Demo,
  uses: ["dateVenue"],
  hideable: [],
  customFields: [],
};
