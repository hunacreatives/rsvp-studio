import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { xmasTableDemo } from "../../content/fixtures/xmas-table-demo";

// The gift table: a FREE Christmas party invite (Dec 2026), one of the three Bunot offers after an
// exchange is set up (src/pages/tools/bunot/invites.ts). A paper theatre rendered in Blender.
const XmasTableTemplate = lazyTemplate(() => import("./XmasTableTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "xmas-table",
  fontPairingId: "fraunces-jost",
  sectionVisibility: { ...defaultSectionVisibility },
};

export const xmasTableTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "xmas-table",
  label: "The gift table",
  keywords: ["christmas", "xmas", "noche buena", "family", "dinner", "party", "reunion", "monito", "monita", "kris kringle", "exchange gift", "pasko"],
  archetype: "cinematic",
  previewThumbnailUrl: "/event-templates/xmas-table/thumbnail.jpg?v=2",
  cardImage: "/event-templates/cards/xmas-table.webp?v=2",
  component: XmasTableTemplate,
  defaultSettings,
  tier: "free",
  // Dec 14 2026: replaced in the gallery by xmas-nochebuena (the redesign); still renders the invites made with it
  offered: false,
  entourage: false,
  names: false,
  // the schedule shows each item's name and time only; the checklist asks for the party's start time
  scheduleDetails: false,
  askTime: true,
  plusOnes: false,
  demoContent: xmasTableDemo,
  uses: ["dateVenue", "schedule", "faqs"],
  hideable: [
    { key: "schedule", label: "The details" },
    { key: "exchange", label: "The exchange" },
    { key: "faqs", label: "Good to know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    { key: "title", label: "The party’s name", hint: "Big, on the green wall above the table. The last word is in italics.", placeholder: "Reyes Family Noche Buena", maxLength: 60 },
    { key: "kicker", label: "Small line above the name (optional)", placeholder: "You’re invited", maxLength: 40 },
    { key: "detailsTitle", label: "Details: heading", section: "schedule", hint: "Leave empty for “Tonight”.", maxLength: 40 },
    { key: "dressCode", label: "What to wear", section: "schedule", placeholder: "Something red", maxLength: 100 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Save me a seat", maxLength: 40 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to know", maxLength: 40 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send my reply", maxLength: 24 },
    { key: "thankYou", label: "After they reply yes", section: "rsvp", placeholder: "Merry Christmas. Bring your appetite.", maxLength: 90 },
  ],
};
