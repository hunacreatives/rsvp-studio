import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { whimsicalRetroDemo } from "../../content/fixtures/whimsical-retro-demo";
import { SQ_SECTIONS } from "./sections";

// the design itself loads on its own, when it is first shown (engine/lazyTemplate)
const WhimsicalRetroTemplate = lazyTemplate(() => import("./WhimsicalRetroTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "whimsical-retro-pistachio",
  fontPairingId: "damion-jost",
  sectionVisibility: { ...defaultSectionVisibility },
};

// A retro, whimsical wedding website: a striped curtain and an envelope to open, then wavy bands of
// colour with ribbons that draw themselves round the photos, flowers and little line drawings. Comes
// in four palettes of its own (presentation/palettes.ts, "whimsical-retro-…"); any other palette works too.
export const whimsicalRetroTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "whimsical-retro",
  label: "Whimsical Retro",
  keywords: ["retro", "whimsical", "groovy", "70s", "seventies", "wavy", "stripes", "scallop", "colourful", "colorful", "playful", "fun", "flowers", "envelope"],
  archetype: "editorial",
  previewThumbnailUrl: "/event-templates/cards/whimsical-retro.webp?v=1",
  cardImage: "/event-templates/cards/whimsical-retro.webp?v=1",
  component: WhimsicalRetroTemplate,
  defaultSettings,
  tier: "free",
  demoContent: whimsicalRetroDemo,
  uses: ["story", "dateVenue", "schedule", "gallery", "accommodations", "travel", "registry", "faqs"],
  galleryLimit: 16,
  askTime: true,
  storyLabel: "Your love story",
  storyHint: "Leave a blank line between paragraphs.",
  sections: SQ_SECTIONS,
  hideable: [
    { key: "countdown", label: "Countdown" },
    { key: "hostIntro", label: "Our Story" },
    { key: "venue", label: "When & Where" },
    { key: "schedule", label: "The Day (schedule)" },
    { key: "dress", label: "What to Wear" },
    { key: "entourage", label: "Entourage" },
    { key: "accommodations", label: "Where to Stay" },
    { key: "travelInformation", label: "Getting There" },
    { key: "gallery", label: "Photos" },
    { key: "registry", label: "Gifts" },
    { key: "faqs", label: "Questions (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    { key: "names", label: "Your names, as shown", hint: "Leave empty to use your first names, like Felix & Margot.", placeholder: "Felix & Margot", maxLength: 40 },
    { key: "openKicker", label: "Opening line, over the envelope", placeholder: "You have an invitation", maxLength: 40 },
    { key: "openText", label: "Under the envelope", hint: "Guests tap the envelope (or this) to open it.", placeholder: "Tap to open", maxLength: 24 },
    { key: "kicker", label: "Line above your names", placeholder: "We’re getting married", maxLength: 50 },
    { key: "placeLine", label: "Place, under the date", hint: "Leave empty to use your venue’s address.", placeholder: "Tagaytay City, Cavite", maxLength: 40 },
    { key: "message", label: "Welcome message", hint: "Beside your heart photo. Leave a blank line between paragraphs.", placeholder: "You’ve been there for the big days and the ordinary ones…", multiline: true, maxLength: 500 },
    { key: "replyButton", label: "Reply button", placeholder: "Reply now", maxLength: 24 },
    { key: "countTitle", label: "Countdown heading", section: "countdown", placeholder: "The countdown is on", maxLength: 40 },
    { key: "storyTitle", label: "Story heading", section: "hostIntro", placeholder: "Our love story", maxLength: 30 },
    { key: "venueTitle", label: "Venue heading", section: "venue", placeholder: "When and where", maxLength: 30 },
    { key: "dayTitle", label: "Schedule heading", section: "schedule", hint: "Each part of the day gets a drawing to match its name: ceremony, cocktails, dinner, cake, party, send-off…", placeholder: "The day", maxLength: 30 },
    { key: "dressTitle", label: "Dress code heading", section: "dress", placeholder: "What to wear", maxLength: 30 },
    { key: "dressCode", label: "What to wear", section: "dress", hint: "Your motif colours (Entourage & motif) show as flowers under it.", placeholder: "Garden party, the more colour the better.", multiline: true, maxLength: 200 },
    { key: "stayTitle", label: "Stay & travel heading", section: "accommodations", placeholder: "Rest and roam", maxLength: 30 },
    { key: "photosTitle", label: "Photos heading", section: "gallery", hint: "Your first four photos go in the heart, beside your story, over the venue and at the end. The rest are the instant prints here.", placeholder: "Us, lately", maxLength: 30 },
    { key: "giftTitle", label: "Gifts heading", section: "registry", placeholder: "Gifts", maxLength: 30 },
    { key: "giftNote", label: "Gifts note", section: "registry", placeholder: "Having you there is the gift. If you’d still like to give something, here’s how.", multiline: true, maxLength: 160 },
    { key: "faqTitle", label: "Questions heading", section: "faqs", placeholder: "Good questions", maxLength: 30 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Kindly reply", maxLength: 30 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send my reply", maxLength: 24 },
    { key: "thankYou", label: "Thank-you message", section: "rsvp", hint: "Shown after a guest says yes.", placeholder: "Thank you. We’ve saved you a spot on the dance floor.", maxLength: 90 },
    { key: "closing", label: "Closing line", placeholder: "We can’t wait to celebrate with you", maxLength: 60 },
    { key: "afterParty", label: "After the wedding", hint: "Replaces the RSVP the day after.", placeholder: "Thank you for celebrating with us.", maxLength: 160 },
  ],
};
