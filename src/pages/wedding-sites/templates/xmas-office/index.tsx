import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { xmasOfficeDemo } from "../../content/fixtures/xmas-office-demo";

// Office desk: a FREE Christmas party invite (Dec 2026), one of the three Bunot offers after an
// exchange is set up (src/pages/tools/bunot/invites.ts). Redesigned Dec 14 2026: an inter-office
// envelope on a desk, from above, rendered in Blender; it opens on its own.
const XmasOfficeTemplate = lazyTemplate(() => import("./XmasOfficeTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "xmas-office",
  fontPairingId: "fraunces-jost",
  sectionVisibility: { ...defaultSectionVisibility },
};

export const xmasOfficeTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "xmas-office",
  label: "Office desk",
  keywords: ["christmas", "xmas", "office", "party", "company", "team", "holiday", "monito", "monita", "kris kringle", "exchange gift", "pasko"],
  archetype: "cinematic",
  previewThumbnailUrl: "/event-templates/xmas-office/thumbnail.jpg?v=1",
  cardImage: "/event-templates/cards/xmas-office.webp?v=1",
  component: XmasOfficeTemplate,
  defaultSettings,
  tier: "free",
  entourage: false,
  names: false,
  // the schedule shows each item's name and time only; the checklist asks for the party's start time
  scheduleDetails: false,
  askTime: true,
  plusOnes: false,
  demoContent: xmasOfficeDemo,
  uses: ["dateVenue", "schedule", "faqs"],
  hideable: [
    { key: "schedule", label: "The details" },
    { key: "exchange", label: "The exchange" },
    { key: "faqs", label: "Good to know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    { key: "title", label: "The party’s name", hint: "Written on the envelope in marker.", placeholder: "Marketing Team Christmas Party", maxLength: 44 },
    { key: "routeTo", label: "Routing slip: name", hint: "The next line on the envelope’s routing grid. Leave empty for “Everyone”.", placeholder: "Everyone", maxLength: 18 },
    { key: "routeDept", label: "Routing slip: department", hint: "Leave empty for “All depts.”", placeholder: "All depts.", maxLength: 14 },
    { key: "detailsTitle", label: "Details: heading", section: "schedule", hint: "Leave empty for “To do tonight”.", maxLength: 40 },
    { key: "dressCode", label: "What to wear", section: "schedule", placeholder: "Red, green or anything sparkly", maxLength: 100 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Will you be there?", maxLength: 40 },
    { key: "memoTo", label: "Memo to", section: "rsvp", placeholder: "The party committee", maxLength: 40 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to know", maxLength: 40 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send memo", maxLength: 24 },
    { key: "thankYou", label: "After they reply yes", section: "rsvp", placeholder: "Merry Christmas. Bring your appetite.", maxLength: 90 },
  ],
};
