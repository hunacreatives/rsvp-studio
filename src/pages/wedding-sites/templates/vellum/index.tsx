import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { vellumDemo } from "../../content/fixtures/vellum-demo";
import { VL_SECTIONS } from "./sections";

// the design itself loads on its own, when it is first shown (engine/lazyTemplate)
const VellumTemplate = lazyTemplate(() => import("./VellumTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "vellum",
  fontPairingId: "delafield-cormorant",
  sectionVisibility: { ...defaultSectionVisibility },
};

// The invitation photographed from above on a linen tablecloth (Blender renders, tinted by the
// palette): a deckled cotton card under a frosted vellum jacket, tied with a silk ribbon. A tap
// on the bow slides the ribbon off and lifts the vellum away; the page goes on down the cloth as
// a photo print, a pile of photo prints and one insert card per section, ending on the reply card.
export const vellumTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "vellum",
  label: "Vellum",
  keywords: ["vellum", "ribbon", "bow", "linen", "invitation", "card", "stationery", "dusty blue", "classic", "elegant", "romantic"],
  archetype: "formal-stationery",
  previewThumbnailUrl: "/event-templates/cards/vellum.webp?v=1",
  cardImage: "/event-templates/cards/vellum.webp?v=1",
  component: VellumTemplate,
  defaultSettings,
  tier: "free",
  demoContent: vellumDemo,
  uses: ["story", "dateVenue", "schedule", "gallery", "accommodations", "travel", "registry", "faqs"],
  galleryLimit: 9,
  askTime: true,
  storyLabel: "Your story",
  storyHint: "Shown under “Our Story”. Leave a blank line between paragraphs.",
  sections: VL_SECTIONS,
  hideable: [
    { key: "countdown", label: "Countdown" },
    { key: "hostIntro", label: "Our Story" },
    { key: "gallery", label: "Photos" },
    { key: "schedule", label: "The Day (schedule)" },
    { key: "dress", label: "What to Wear" },
    { key: "entourage", label: "Entourage" },
    { key: "travelInformation", label: "Getting There" },
    { key: "accommodations", label: "Where to Stay" },
    { key: "registry", label: "Gifts" },
    { key: "faqs", label: "Good to Know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    { key: "names", label: "Your names, as printed", hint: "Leave empty to use your first names, like Bea & Paolo.", placeholder: "Bea & Paolo", maxLength: 32 },
    { key: "kicker", label: "Line above your names", placeholder: "Together with their families", maxLength: 50 },
    { key: "inviteLine", label: "Line under your names", hint: "A line break starts a new line.", placeholder: "request the pleasure of your company\nat the celebration of their marriage", multiline: true, maxLength: 90 },
    { key: "town", label: "Town, under the venue", hint: "Leave empty to use your venue’s address.", placeholder: "Silang, Cavite", maxLength: 40 },
    { key: "reception", label: "Script line at the bottom", placeholder: "Reception to follow", maxLength: 32 },
    { key: "openText", label: "Under the tied card", hint: "Guests tap the bow (or this) to open it.", placeholder: "Untie the ribbon", maxLength: 30 },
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
    { key: "dressCode", label: "What to wear", section: "dress", hint: "Your motif colours (Entourage & motif) show as swatches under it.", placeholder: "Garden formal, in soft blues and neutrals.", multiline: true, maxLength: 200 },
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
