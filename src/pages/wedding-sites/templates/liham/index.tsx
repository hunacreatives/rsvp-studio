import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { lihamDemo } from "../../content/fixtures/liham-demo";
import { LH_SECTIONS } from "./sections";

// the design itself loads on its own, when it is first shown (engine/lazyTemplate)
const LihamTemplate = lazyTemplate(() => import("./LihamTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "liham",
  fontPairingId: "pinyon-cormorant",
  sectionVisibility: { ...defaultSectionVisibility },
};

// "Liham" is Filipino for letter. The invitation as a real letter on an oak desk (Blender renders,
// tinted by the palette): an envelope sealed with wax pressed with the couple's initials. A tap
// on the seal opens it; the first page of the letter is the invitation, each section one more
// page of the same cream stock, then the photos as prints and the reply card.
export const lihamTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "liham",
  label: "Liham",
  keywords: ["liham", "letter", "envelope", "wax seal", "seal", "initials", "monogram", "invitation", "stationery", "classic", "simple", "burgundy", "cream"],
  archetype: "formal-stationery",
  previewThumbnailUrl: "/event-templates/cards/liham.webp?v=1",
  cardImage: "/event-templates/cards/liham.webp?v=1",
  component: LihamTemplate,
  defaultSettings,
  tier: "free",
  demoContent: lihamDemo,
  uses: ["story", "dateVenue", "schedule", "gallery", "accommodations", "travel", "registry", "faqs"],
  galleryLimit: 9,
  askTime: true,
  storyLabel: "Your story",
  storyHint: "Shown on its own page of the letter. Leave a blank line between paragraphs.",
  sections: LH_SECTIONS,
  hideable: [
    { key: "countdown", label: "Countdown" },
    { key: "hostIntro", label: "Our Story" },
    { key: "schedule", label: "The Day (schedule)" },
    { key: "dress", label: "What to Wear" },
    { key: "entourage", label: "Entourage" },
    { key: "travelInformation", label: "Getting There" },
    { key: "accommodations", label: "Where to Stay" },
    { key: "registry", label: "Gifts" },
    { key: "faqs", label: "Good to Know (FAQs)" },
    { key: "gallery", label: "Photos" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    { key: "monogram", label: "Initials on the wax seal", hint: "Leave empty to use your first initials, like B&P.", placeholder: "B&P", maxLength: 5 },
    { key: "names", label: "Your names, as printed", hint: "Leave empty to use your first names, like Bea & Paolo.", placeholder: "Bea & Paolo", maxLength: 32 },
    { key: "kicker", label: "Line above your names", placeholder: "Together with their families", maxLength: 50 },
    { key: "inviteLine", label: "Line under your names", hint: "A line break starts a new line.", placeholder: "request the pleasure of your company\nat the celebration of their marriage", multiline: true, maxLength: 90 },
    { key: "town", label: "Town, under the venue", hint: "Leave empty to use your venue’s address.", placeholder: "Intramuros, Manila", maxLength: 40 },
    { key: "reception", label: "Script line at the bottom", hint: "Optional, like “Reception to follow”.", placeholder: "Reception to follow", maxLength: 32 },
    { key: "openText", label: "Under the sealed envelope", hint: "Guests tap the seal (or this) to open it.", placeholder: "Tap the seal to open", maxLength: 30 },
    { key: "replyButton", label: "Reply button", placeholder: "Kindly reply", maxLength: 24 },
    { key: "photosTitle", label: "Photos heading", section: "gallery", placeholder: "Moments", maxLength: 30 },
    {
      key: "photoBorder",
      label: "Photo borders",
      section: "gallery",
      hint: "The white border around each photo print.",
      options: [
        { value: "thin", label: "Thin" },
        { value: "none", label: "No border" },
        { value: "classic", label: "Classic (wide, like an instant photo)" },
      ],
    },
    { key: "storyTitle", label: "Story heading", section: "hostIntro", placeholder: "Our Story", maxLength: 30 },
    { key: "dayTitle", label: "Schedule heading", section: "schedule", placeholder: "The Day", maxLength: 30 },
    { key: "dressTitle", label: "Dress code heading", section: "dress", placeholder: "What to Wear", maxLength: 30 },
    { key: "dressCode", label: "What to wear", section: "dress", hint: "Your motif colours (Entourage & motif) show as swatches under it.", placeholder: "Formal, in cream and deep red.", multiline: true, maxLength: 200 },
    { key: "stayTitle", label: "Travel heading", section: "travelInformation", placeholder: "Getting There", maxLength: 30 },
    { key: "giftTitle", label: "Gifts heading", section: "registry", placeholder: "Gifts", maxLength: 30 },
    { key: "giftNote", label: "Gifts note", section: "registry", placeholder: "Your presence is the greatest gift. Should you wish to give, here’s how.", multiline: true, maxLength: 160 },
    { key: "faqTitle", label: "FAQs heading", section: "faqs", placeholder: "Good to Know", maxLength: 30 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Kindly Reply", maxLength: 30 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send my reply", maxLength: 24 },
    { key: "thankYou", label: "Thank-you message", section: "rsvp", hint: "Shown after a guest accepts.", placeholder: "Thank you. We can’t wait to celebrate with you.", maxLength: 90 },
    { key: "closing", label: "Closing line", placeholder: "With love, and with joy", maxLength: 50 },
    { key: "afterParty", label: "After the wedding", hint: "Replaces the RSVP the day after.", placeholder: "Thank you for celebrating with us.", maxLength: 160 },
  ],
};
