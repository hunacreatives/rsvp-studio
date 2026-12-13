import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { xmasVideokeDemo } from "../../content/fixtures/xmas-videoke-demo";

// Videoke night: a FREE Christmas party invite (Dec 2026). The living-room videoke, front-on,
// rendered in Blender; the party's name is the song on the TV.
const XmasVideokeTemplate = lazyTemplate(() => import("./XmasVideokeTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "xmas-videoke",
  fontPairingId: "fraunces-jost",
  sectionVisibility: { ...defaultSectionVisibility },
};

export const xmasVideokeTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "xmas-videoke",
  label: "Videoke night",
  keywords: ["christmas", "xmas", "videoke", "karaoke", "office", "barkada", "party", "team", "holiday", "monito", "monita", "kris kringle", "exchange gift", "pasko"],
  archetype: "cinematic",
  previewThumbnailUrl: "/event-templates/xmas-videoke/thumbnail.jpg?v=1",
  cardImage: "/event-templates/cards/xmas-videoke.webp?v=1",
  component: XmasVideokeTemplate,
  defaultSettings,
  tier: "free",
  entourage: false,
  names: false,
  scheduleDetails: false,
  askTime: true,
  plusOnes: false,
  demoContent: xmasVideokeDemo,
  uses: ["dateVenue", "schedule", "faqs"],
  hideable: [
    { key: "schedule", label: "The line-up" },
    { key: "exchange", label: "The exchange" },
    { key: "faqs", label: "Good to know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    { key: "title", label: "The party’s name", hint: "The song on the TV. It fills in yellow as if sung.", placeholder: "Sales Team Christmas Videoke", maxLength: 50 },
    { key: "songNumber", label: "Song number on the screen (optional)", hint: "Leave empty to use the date and hour (Dec 18, 7 PM shows 12187).", placeholder: "12187", maxLength: 6 },
    { key: "kicker", label: "Top-right corner of the screen", placeholder: "Reserve 1", maxLength: 16 },
    { key: "detailsTitle", label: "Line-up: heading", section: "schedule", hint: "Leave empty for “Tonight’s line-up”.", maxLength: 40 },
    { key: "dressCode", label: "What to wear", section: "schedule", placeholder: "Something that sparkles", maxLength: 100 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Are you singing with us?", maxLength: 40 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to know", maxLength: 40 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Reserve my song", maxLength: 24 },
    { key: "thankYou", label: "After they reply yes", section: "rsvp", placeholder: "Warm up your voice. The mic is yours after dinner.", maxLength: 90 },
  ],
};
