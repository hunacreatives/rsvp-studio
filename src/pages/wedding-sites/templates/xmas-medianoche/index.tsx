import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { xmasMediaNocheDemo } from "../../content/fixtures/xmas-medianoche-demo";

// Media Noche: a FREE New Year's Eve invite (Dec 2026), the fourth of the Christmas-season designs.
// Twelve round fruits round a card on a navy polka-dot cloth, rendered in Blender.
const XmasMediaNocheTemplate = lazyTemplate(() => import("./XmasMediaNocheTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "xmas-medianoche",
  fontPairingId: "fraunces-jost",
  sectionVisibility: { ...defaultSectionVisibility },
};

export const xmasMediaNocheTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "xmas-medianoche",
  label: "Media Noche",
  keywords: ["christmas", "xmas", "holiday", "pasko", "year-end", "new year", "new year's eve", "nye", "media noche", "countdown", "bagong taon", "family", "reunion", "party", "12 fruits", "polka dots", "monito", "monita", "exchange gift"],
  archetype: "cinematic",
  previewThumbnailUrl: "/event-templates/xmas-medianoche/thumbnail.jpg?v=1",
  cardImage: "/event-templates/cards/xmas-medianoche.webp?v=1",
  component: XmasMediaNocheTemplate,
  defaultSettings,
  tier: "free",
  entourage: false,
  names: false,
  scheduleDetails: false,
  askTime: true,
  plusOnes: false,
  demoContent: xmasMediaNocheDemo,
  uses: ["dateVenue", "schedule", "faqs"],
  hideable: [
    { key: "schedule", label: "The night" },
    { key: "exchange", label: "The exchange" },
    { key: "faqs", label: "Good to know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    { key: "title", label: "The party’s name", hint: "On the round card in the middle of the fruit. The last word is in italics.", placeholder: "Santos Media Noche", maxLength: 50 },
    { key: "kicker", label: "Small line above the name (optional)", placeholder: "2026 → 2027", maxLength: 30 },
    { key: "detailsTitle", label: "The night: heading", section: "schedule", hint: "Leave empty for “The night”.", maxLength: 40 },
    { key: "dressCode", label: "What to wear", section: "schedule", placeholder: "Polka dots, for luck", maxLength: 100 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Will you be there at midnight?", maxLength: 40 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to know", maxLength: 40 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send my reply", maxLength: 24 },
    { key: "thankYou", label: "After they reply yes", section: "rsvp", placeholder: "Wear something with dots. Bring your appetite.", maxLength: 90 },
  ],
};
