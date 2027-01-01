import { birthdayTitle, MAX_AGE } from "../shared/birthday";
import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { intoTheWildDemo } from "../../content/fixtures/into-the-wild-demo";

// the design itself loads on its own, when it is first shown (engine/lazyTemplate)
const IntoTheWildTemplate = lazyTemplate(() => import("./IntoTheWildTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "into-the-wild",
  // the design loads its own faces (Ranchers and Baloo 2)
  fontPairingId: "fraunces-nunito",
  sectionVisibility: { ...defaultSectionVisibility },
};

// SEMI-CUSTOM: a jungle safari birthday the studio sets up for a client, so supabase/into-the-wild-template.sql keeps
// it hidden: never in the self-serve gallery (that one is templates/safari), but in Studio's design picker.
export const intoTheWildTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "into-the-wild",
  label: "Jungle Safari",
  keywords: ["safari", "jungle", "wild one", "two wild", "young wild and three", "animals", "lion", "giraffe", "elephant", "zebra", "hippo", "monkey", "volcano", "explorer", "first birthday", "1st birthday", "baby", "boy", "girl"],
  archetype: "formal-stationery",
  previewThumbnailUrl: "/event-templates/cards/into-the-wild.webp?v=9",
  cardImage: "/event-templates/cards/into-the-wild.webp?v=9",
  component: IntoTheWildTemplate,
  defaultSettings,
  tier: "premium",
  // never in the self-serve gallery, even before the catalog loads (the studio sets it up)
  offered: false,
  semiCustom: true,
  demoContent: intoTheWildDemo,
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
      hint: "A first birthday’s photos go month by month; a later one’s go year by year. The opening’s title and our own wording follow it too.",
      options: Array.from({ length: MAX_AGE }, (_, i) => ({ value: i ? String(i + 1) : "", label: `${birthdayTitle(i + 1)} birthday` })),
    },
    { key: "name", label: "The name, as printed", hint: "Leave empty to use the first name on your event.", placeholder: "Theo", maxLength: 20 },
    { key: "coverLine", label: "Opening: over the title", placeholder: "You’re invited", maxLength: 30 },
    { key: "coverTitle", label: "Opening: title", hint: "Leave empty for the one that suits the age (“Wild One”, “Two Wild”, “Young, Wild & Three”).", placeholder: "Wild One", maxLength: 24 },
    { key: "openLabel", label: "Opening: button", placeholder: "Tap to explore", maxLength: 24 },
    { key: "welcomeLine", label: "Over the name", placeholder: "Our little explorer", maxLength: 36 },
    { key: "birthdayLine", label: "Under the name", placeholder: "is turning one!", maxLength: 28 },
    { key: "dateLine", label: "The date, as printed", hint: "Leave empty for your date and time.", maxLength: 48 },
    { key: "placeLine", label: "The place, as printed", hint: "Leave empty for your venue’s name.", maxLength: 60 },
    { key: "heroButton", label: "RSVP button under the name", placeholder: "Join the pack", maxLength: 24 },
    { key: "mapButton", label: "Directions button under the name", hint: "Opens Google Maps.", placeholder: "Get directions", maxLength: 24 },
    { key: "countLabel", label: "Over the countdown", section: "countdown", placeholder: "The adventure begins in", maxLength: 34 },
    { key: "letterKicker", label: "Note: small line", section: "hostIntro", placeholder: "News from base camp", maxLength: 34 },
    { key: "letterTitle", label: "Note: heading", section: "hostIntro", placeholder: "A Note from Daddy & Mommy", maxLength: 40 },
    { key: "letterSign", label: "Note: signed", section: "hostIntro", placeholder: "With love, Daddy & Mommy", maxLength: 50 },
    { key: "portraitKicker", label: "Photo: small line", section: "portrait", placeholder: "Spotted in the wild", maxLength: 34 },
    { key: "portraitTitle", label: "Photo: heading", section: "portrait", placeholder: "The Birthday Star", maxLength: 30 },
    { key: "portraitName", label: "Photo: name", section: "portrait", hint: "Leave empty for the name.", maxLength: 24 },
    { key: "albumLine", label: "Over the milestone photos", section: "milestones", hint: "Each photo’s caption shows under it (empty: its month, or its year for a later birthday).", placeholder: "Watch me grow", maxLength: 30 },
    { key: "dressKicker", label: "Attire: small line", section: "dress", placeholder: "Dress code", maxLength: 30 },
    { key: "dressTitle", label: "Attire: heading", section: "dress", placeholder: "What to Wear", maxLength: 30 },
    { key: "dressCode", label: "What to wear", section: "dress", hint: "Your motif colors (Entourage & motif) show under it as leaves.", placeholder: "Safari casual in greens, khaki and sunny yellow. Little lions, zebras and explorers are very welcome!", multiline: true, maxLength: 240 },
    { key: "swatchLabel", label: "Under the leaves", section: "dress", placeholder: "Suggested colors", maxLength: 30 },
    { key: "programKicker", label: "Program: small line", section: "schedule", placeholder: "Follow the trail", maxLength: 30 },
    { key: "programTitle", label: "Program: heading", section: "schedule", placeholder: "The Program", maxLength: 30 },
    { key: "giftKicker", label: "Gifts: small line", section: "registry", placeholder: "For our wild one", maxLength: 30 },
    { key: "giftTitle", label: "Gifts: heading", section: "registry", placeholder: "Gifts", maxLength: 30 },
    { key: "giftNote", label: "Gift note", section: "registry", placeholder: "Having you in our pack is the best gift of all. Should you wish to give something more, a little help for our explorer’s next adventure would be warmly received.", multiline: true, maxLength: 240 },
    { key: "giftButton", label: "Gift button", section: "registry", placeholder: "See gift details", maxLength: 30 },
    { key: "faqKicker", label: "Good to know: small line", section: "faqs", placeholder: "Before you set off", maxLength: 30 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to Know", maxLength: 30 },
    { key: "rsvpKicker", label: "RSVP: small line", section: "rsvp", placeholder: "Kindly reply", maxLength: 30 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Are You Joining the Pack?", maxLength: 30 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send my reply", maxLength: 24 },
    { key: "thankYou", label: "Thank-you message", section: "rsvp", hint: "Shown after a guest says yes.", placeholder: "We can’t wait to celebrate the first birthday with you.", maxLength: 110 },
    { key: "closingLine", label: "Closing line", placeholder: "See you in the wild!", maxLength: 40 },
    { key: "closingNote", label: "Closing message", placeholder: "Thank you for being part of our little one’s big adventure.", multiline: true, maxLength: 200 },
    { key: "closingSign", label: "Closing: signed", hint: "Leave empty for “With love, ” and the name.", maxLength: 50 },
    { key: "afterParty", label: "After the party", hint: "Replaces the RSVP the day after.", placeholder: "Thank you for celebrating the first birthday with us.", maxLength: 160 },
  ],
};
