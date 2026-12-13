import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { xmasDeskDemo } from "../../content/fixtures/xmas-desk-demo";

// Office desk: a FREE Christmas party invite (Dec 2026), one of the three Bunot offers after an
// exchange is set up (src/pages/tools/bunot/invites.ts). A paper theatre rendered in Blender.
const XmasDeskTemplate = lazyTemplate(() => import("./XmasDeskTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "xmas-desk",
  fontPairingId: "fraunces-jost",
  sectionVisibility: { ...defaultSectionVisibility },
};

export const xmasDeskTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "xmas-desk",
  label: "Office desk",
  keywords: ["christmas", "xmas", "office", "party", "company", "team", "holiday", "monito", "monita", "kris kringle", "exchange gift", "pasko"],
  archetype: "cinematic",
  previewThumbnailUrl: "/event-templates/xmas-desk/thumbnail.jpg?v=2",
  cardImage: "/event-templates/cards/xmas-desk.webp?v=2",
  component: XmasDeskTemplate,
  defaultSettings,
  tier: "free",
  // Dec 14 2026: replaced in the gallery by xmas-office (the redesign); still renders the invites made with it
  offered: false,
  entourage: false,
  names: false,
  // the schedule shows each item's name and time only; the checklist asks for the party's start time
  scheduleDetails: false,
  askTime: true,
  plusOnes: false,
  demoContent: xmasDeskDemo,
  uses: ["dateVenue", "schedule", "faqs"],
  hideable: [
    { key: "schedule", label: "The details" },
    { key: "exchange", label: "The exchange" },
    { key: "faqs", label: "Good to know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    { key: "title", label: "The party’s name", hint: "Big, in the window’s sky. The last word is in italics.", placeholder: "Acme Christmas Party", maxLength: 60 },
    { key: "kicker", label: "Small line above the name (optional)", placeholder: "You’re invited", maxLength: 40 },
    { key: "detailsTitle", label: "Details: heading", section: "schedule", hint: "Leave empty for “Tonight”.", maxLength: 40 },
    { key: "dressCode", label: "What to wear", section: "schedule", placeholder: "Red, green or anything sparkly", maxLength: 100 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Will you be there?", maxLength: 40 },
    { key: "memoTo", label: "Memo to", section: "rsvp", placeholder: "The party committee", maxLength: 40 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to know", maxLength: 40 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send memo", maxLength: 24 },
    { key: "thankYou", label: "After they reply yes", section: "rsvp", placeholder: "Merry Christmas. Bring your appetite.", maxLength: 90 },
  ],
};
