import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { lastSaveDemo } from "../../content/fixtures/lastsave-demo";

// BESPOKE, not a template: Francis's own 29th ("Francis at 29", Dec 10 2026), built by the studio
// for that one event (supabase/lastsave-template.sql keeps it hidden: never in the gallery, never
// offered). It lives in the registry only because that's how a site renders here: the account's
// Guests tab, the reply emails, the team draw and the link preview all come with it.
const LastSaveTemplate = lazyTemplate(() => import("./LastSaveTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "lastsave",
  fontPairingId: "instrument-manrope",
  sectionVisibility: { ...defaultSectionVisibility },
};

export const lastSaveTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "lastsave",
  label: "Francis at 29 (bespoke)",
  keywords: [],
  archetype: "cinematic",
  previewThumbnailUrl: "/event-templates/lastsave/tile_sunset.webp?v=1",
  cardImage: "/event-templates/lastsave/tile_sunset.webp?v=1",
  component: LastSaveTemplate,
  defaultSettings,
  tier: "premium",
  // never in the gallery, even before the catalog loads
  offered: false,
  entourage: false,
  demoContent: lastSaveDemo,
  uses: ["dateVenue", "schedule", "registry", "faqs"],
  hideable: [
    { key: "schedule", label: "The night (schedule and venue)" },
    { key: "teams", label: "Teams" },
    { key: "prizes", label: "Prizes" },
    { key: "registry", label: "Gifts" },
    { key: "faqs", label: "Good to know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    { key: "names", label: "Name on the save file", placeholder: "Francis", maxLength: 30 },
    { key: "milestone", label: "The age", hint: "29 makes the title “Last save before thirty”.", placeholder: "29", maxLength: 3 },
    { key: "title", label: "Title", hint: "Leave empty for “Last save before thirty”.", maxLength: 50 },
    { key: "heroLine", label: "Small line above the title", placeholder: "File 29 loaded", maxLength: 30 },
    { key: "placeLine", label: "Save file: where", placeholder: "Bloq Residences rooftop", maxLength: 40 },
    { key: "dayTitle", label: "The night: heading", section: "schedule", placeholder: "Thursday, Dec 10", maxLength: 30 },
    { key: "teamA", label: "Team one", section: "teams", hint: "Guests are told to wear it, so keep it a colour.", placeholder: "Red", maxLength: 20 },
    { key: "teamB", label: "Team two", section: "teams", placeholder: "Blue", maxLength: 20 },
    { key: "teamsNote", label: "Teams: the line under", section: "teams", multiline: true, maxLength: 160 },
    { key: "dressCode", label: "Anything else to wear", section: "teams", maxLength: 120 },
    { key: "prizesTitle", label: "Prizes: heading", section: "prizes", placeholder: "Yes, there are prizes", maxLength: 30 },
    { key: "prizeTeam", label: "Winning team’s prize", section: "prizes", maxLength: 100 },
    { key: "prizeMvp", label: "MVP’s prize", section: "prizes", maxLength: 100 },
    { key: "prizeExtraTitle", label: "A third prize: name", section: "prizes", maxLength: 30 },
    { key: "prizeExtra", label: "A third prize: what it is", section: "prizes", maxLength: 100 },
    { key: "giftNote", label: "Gift note", section: "registry", multiline: true, maxLength: 220 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to know", maxLength: 30 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "You in?", maxLength: 40 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Spin for my team", maxLength: 24 },
    { key: "thankYou", label: "After their team", section: "rsvp", placeholder: "See you at dinner.", maxLength: 90 },
    { key: "afterParty", label: "After the night", hint: "Shown instead of the RSVP the day after.", maxLength: 160 },
  ],
};
