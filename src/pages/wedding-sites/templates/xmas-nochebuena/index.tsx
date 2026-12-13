import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { xmasNocheBuenaDemo } from "../../content/fixtures/xmas-nochebuena-demo";

// The gift table: a FREE Christmas party invite (Dec 2026), one of the three Bunot offers after an
// exchange is set up (src/pages/tools/bunot/invites.ts). Redesigned Dec 14 2026: the Noche Buena
// table from above by candlelight, rendered in Blender; the candles light one by one.
const XmasNocheBuenaTemplate = lazyTemplate(() => import("./XmasNocheBuenaTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "xmas-nochebuena",
  fontPairingId: "fraunces-jost",
  sectionVisibility: { ...defaultSectionVisibility },
};

export const xmasNocheBuenaTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "xmas-nochebuena",
  label: "The gift table",
  keywords: ["christmas", "xmas", "noche buena", "family", "dinner", "party", "reunion", "monito", "monita", "kris kringle", "exchange gift", "pasko"],
  archetype: "cinematic",
  previewThumbnailUrl: "/event-templates/xmas-nochebuena/thumbnail.jpg?v=1",
  cardImage: "/event-templates/cards/xmas-nochebuena.webp?v=1",
  component: XmasNocheBuenaTemplate,
  defaultSettings,
  tier: "free",
  entourage: false,
  names: false,
  // the schedule shows each item's name and time only; the checklist asks for the party's start time
  scheduleDetails: false,
  askTime: true,
  plusOnes: false,
  demoContent: xmasNocheBuenaDemo,
  uses: ["dateVenue", "schedule", "faqs"],
  hideable: [
    { key: "schedule", label: "The night" },
    { key: "exchange", label: "The exchange" },
    { key: "faqs", label: "Good to know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    { key: "title", label: "The party’s name", hint: "Printed on the menu card at the head of the table. The last word is in italics.", placeholder: "Reyes Family Noche Buena", maxLength: 50 },
    { key: "kicker", label: "Small line above the name (optional)", placeholder: "You’re invited", maxLength: 30 },
    { key: "detailsTitle", label: "Details: heading", section: "schedule", hint: "Leave empty for “The night”.", maxLength: 40 },
    { key: "dressCode", label: "What to wear", section: "schedule", placeholder: "Something red", maxLength: 100 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Will you join us?", maxLength: 40 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to know", maxLength: 40 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send my reply", maxLength: 24 },
    { key: "thankYou", label: "After they reply yes", section: "rsvp", placeholder: "Merry Christmas. Bring your appetite.", maxLength: 90 },
  ],
};
