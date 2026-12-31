import { birthdayTitle, MAX_AGE } from "../shared/birthday";
import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { underTheSeaDemo } from "../../content/fixtures/under-the-sea-demo";

// the design itself loads on its own, when it is first shown (engine/lazyTemplate)
const UnderTheSeaTemplate = lazyTemplate(() => import("./UnderTheSeaTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "under-the-sea",
  // the design loads its own faces (Caprasimo and Nunito)
  fontPairingId: "fraunces-nunito",
  sectionVisibility: { ...defaultSectionVisibility },
};

// SEMI-CUSTOM: an under-the-sea first birthday the studio sets up for a client (words, photo and colours changed
// for each one), so supabase/under-the-sea-template.sql keeps it hidden: never in the self-serve gallery, but in
// Studio's design picker for the client's project.
export const underTheSeaTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "under-the-sea",
  label: "Under the Sea",
  keywords: ["under the sea", "ocean", "sea", "mermaid", "fish", "turtle", "seahorse", "beach", "oneder the sea", "first birthday", "1st birthday", "baby", "boy", "girl", "whale", "reef"],
  archetype: "formal-stationery",
  previewThumbnailUrl: "/event-templates/cards/under-the-sea.webp?v=14",
  cardImage: "/event-templates/cards/under-the-sea.webp?v=14",
  component: UnderTheSeaTemplate,
  defaultSettings,
  tier: "premium",
  // never in the self-serve gallery, even before the catalog loads (the studio sets it up)
  offered: false,
  semiCustom: true,
  demoContent: underTheSeaDemo,
  uses: ["story", "dateVenue", "schedule", "gallery", "registry", "faqs"],
  // the birthday star, then up to eleven milestones under it (1 to 11 months, or year by year)
  galleryLimit: 12,
  // a tap on a photo opens it large, with its caption and this
  photoBacks: "description",
  askTime: true,
  storyLabel: "A note from Daddy & Mommy",
  storyHint: "Your letter to your guests. Leave a blank line between paragraphs. Leave it empty for our sample letter.",
  hideable: [
    { key: "countdown", label: "Countdown" },
    { key: "hostIntro", label: "A note from Daddy & Mommy" },
    { key: "portrait", label: "The birthday star (photo)" },
    { key: "milestones", label: "Milestone photos" },
    { key: "dress", label: "What to wear (dress code)" },
    { key: "schedule", label: "The program" },
    { key: "registry", label: "Gifts" },
    { key: "faqs", label: "Good to know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    {
      key: "age",
      label: "Which birthday",
      hint: "A first birthday’s photos go month by month; a later one’s go year by year. Our own wording follows it too.",
      options: Array.from({ length: MAX_AGE }, (_, i) => ({ value: i ? String(i + 1) : "", label: `${birthdayTitle(i + 1)} birthday` })),
    },
    {
      key: "color",
      label: "Color",
      hint: "The buttons and the small headings.",
      options: [
        { value: "", label: "Red" },
        { value: "rose", label: "Pink" },
      ],
    },
    { key: "name", label: "The name, as printed", hint: "Leave empty to use the first name on your event.", placeholder: "Blake", maxLength: 20 },
    { key: "coverLine", label: "Opening: over the title", placeholder: "You’re invited", maxLength: 30 },
    { key: "coverName", label: "Opening: name over the title", hint: "Optional, like “Blake’s”. Leave empty for the title alone.", placeholder: "Blake’s", maxLength: 28 },
    { key: "coverTitle", label: "Opening: title", placeholder: "Oneder the Sea", maxLength: 24 },
    { key: "openLabel", label: "Opening: button", placeholder: "Tap to swim up", maxLength: 24 },
    { key: "welcomeLine", label: "Over the name", placeholder: "Dive in and celebrate", maxLength: 36 },
    { key: "birthdayLine", label: "Under the name", placeholder: "is turning one!", maxLength: 28 },
    { key: "dateLine", label: "The date, as printed", hint: "Leave empty for your date and time.", maxLength: 48 },
    { key: "placeLine", label: "The place, as printed", hint: "Leave empty for your venue’s name.", maxLength: 60 },
    { key: "heroButton", label: "RSVP button under the name", placeholder: "Save my spot", maxLength: 24 },
    { key: "mapButton", label: "Directions button under the name", hint: "Opens Google Maps.", placeholder: "Get directions", maxLength: 24 },
    { key: "scrollLabel", label: "Beside the anchor on the first screen", placeholder: "Scroll down", maxLength: 24 },
    { key: "letterKicker", label: "Note: small line", section: "hostIntro", placeholder: "A message in the waves", maxLength: 34 },
    { key: "letterTitle", label: "Note: heading", section: "hostIntro", placeholder: "From Daddy & Mommy", maxLength: 40 },
    { key: "letterSign", label: "Note: signed", section: "hostIntro", placeholder: "With love, Daddy & Mommy", maxLength: 50 },
    { key: "portraitKicker", label: "Photo: small line", section: "portrait", placeholder: "Our greatest treasure", maxLength: 34 },
    { key: "portraitTitle", label: "Photo: heading", section: "portrait", placeholder: "The Birthday Star", maxLength: 30 },
    { key: "portraitName", label: "Photo: name board", section: "portrait", hint: "Leave empty for the name.", maxLength: 24 },
    { key: "albumLine", label: "Over the milestone photos", section: "milestones", hint: "Each photo’s caption shows under it (empty: its month, or its year for a later birthday).", placeholder: "Watch me grow", maxLength: 30 },
    { key: "countLabel", label: "Over the countdown", section: "countdown", placeholder: "Until we make a splash", maxLength: 34 },
    { key: "dressKicker", label: "Attire: small line", section: "dress", placeholder: "Dress code", maxLength: 30 },
    { key: "dressTitle", label: "Attire: heading", section: "dress", placeholder: "What to Wear", maxLength: 30 },
    { key: "dressCode", label: "What to wear", section: "dress", hint: "Your motif colors (Entourage & motif) show under it as shells.", placeholder: "Seaside casual in soft blues, coral and sand. Little mermaids, pirates and fish are very welcome!", multiline: true, maxLength: 240 },
    { key: "swatchLabel", label: "Under the shells", section: "dress", placeholder: "Suggested colors", maxLength: 30 },
    { key: "programKicker", label: "Program: small line", section: "schedule", placeholder: "Go with the flow", maxLength: 30 },
    { key: "programTitle", label: "Program: heading", section: "schedule", placeholder: "The Program", maxLength: 30 },
    { key: "giftKicker", label: "Gifts: small line", section: "registry", placeholder: "The treasure chest", maxLength: 30 },
    { key: "giftTitle", label: "Gifts: heading", section: "registry", placeholder: "Gifts", maxLength: 30 },
    { key: "giftNote", label: "Gift note", section: "registry", placeholder: "Having you there is the real treasure. Should you wish to give something more, a little gift for our birthday star’s treasure chest would be warmly received.", multiline: true, maxLength: 240 },
    { key: "giftButton", label: "Gift button", section: "registry", placeholder: "Open the chest", maxLength: 30 },
    { key: "faqKicker", label: "Good to know: small line", section: "faqs", placeholder: "Before you dive in", maxLength: 30 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to Know", maxLength: 30 },
    { key: "rsvpKicker", label: "RSVP: small line", section: "rsvp", placeholder: "Kindly reply", maxLength: 30 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Are You Diving In?", maxLength: 30 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send my reply", maxLength: 24 },
    { key: "thankYou", label: "Thank-you message", section: "rsvp", hint: "Shown after a guest says yes.", placeholder: "We can’t wait to celebrate the first birthday with you.", maxLength: 110 },
    { key: "closingLine", label: "Closing line", placeholder: "Sea you there!", maxLength: 40 },
    { key: "closingNote", label: "Closing message", placeholder: "Thank you for being part of our little one’s big blue world.", multiline: true, maxLength: 200 },
    { key: "closingSign", label: "Closing: signed", hint: "Leave empty for “With love, ” and the name.", maxLength: 50 },
    { key: "afterParty", label: "After the party", hint: "Replaces the RSVP the day after.", placeholder: "Thank you for celebrating the first birthday with us.", maxLength: 160 },
  ],
};
