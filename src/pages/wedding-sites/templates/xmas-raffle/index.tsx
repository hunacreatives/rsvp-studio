import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { xmasRaffleDemo } from "../../content/fixtures/xmas-raffle-demo";

// Raffle night: a FREE Christmas party invite (Dec 2026), one of the three Bunot offers after an
// exchange is set up (src/pages/tools/bunot/invites.ts). A paper theatre rendered in Blender.
const XmasRaffleTemplate = lazyTemplate(() => import("./XmasRaffleTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "xmas-raffle",
  fontPairingId: "fraunces-jost",
  sectionVisibility: { ...defaultSectionVisibility },
};

export const xmasRaffleTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "xmas-raffle",
  label: "Raffle night",
  keywords: ["christmas", "xmas", "raffle", "office", "company", "party", "awards", "prizes", "monito", "monita", "exchange gift", "pasko"],
  archetype: "cinematic",
  previewThumbnailUrl: "/event-templates/xmas-raffle/thumbnail.jpg?v=2",
  cardImage: "/event-templates/cards/xmas-raffle.webp?v=2",
  component: XmasRaffleTemplate,
  defaultSettings,
  tier: "free",
  // Dec 14 2026: replaced in the gallery by xmas-stage (the redesign); still renders the invites made with it
  offered: false,
  entourage: false,
  names: false,
  // the schedule shows each item's name and time only; the checklist asks for the party's start time
  scheduleDetails: false,
  askTime: true,
  plusOnes: false,
  demoContent: xmasRaffleDemo,
  uses: ["dateVenue", "schedule", "faqs"],
  hideable: [
    { key: "schedule", label: "The programme" },
    { key: "exchange", label: "The exchange" },
    { key: "faqs", label: "Good to know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    { key: "title", label: "The party’s name", hint: "Big, on the stage above the raffle drum. The last word is in italics.", placeholder: "Acme Year-End Party", maxLength: 60 },
    { key: "kicker", label: "Small line above the name (optional)", placeholder: "You’re invited", maxLength: 40 },
    { key: "detailsTitle", label: "Programme: heading", section: "schedule", hint: "Leave empty for “Tonight’s programme”.", maxLength: 40 },
    { key: "dressCode", label: "What to wear", section: "schedule", placeholder: "Black and gold", maxLength: 100 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Get your ticket", maxLength: 40 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to know", maxLength: 40 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Tear my ticket", maxLength: 24 },
    { key: "thankYou", label: "After they reply yes", section: "rsvp", placeholder: "Merry Christmas. Bring your appetite.", maxLength: 90 },
  ],
};
