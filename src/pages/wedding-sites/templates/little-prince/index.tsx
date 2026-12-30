import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { birthdayTitle, MAX_AGE } from "../shared/birthday";
import { littlePrinceDemo } from "../../content/fixtures/little-prince-demo";

// the design itself loads on its own, when it is first shown (engine/lazyTemplate)
const LittlePrinceTemplate = lazyTemplate(() => import("./LittlePrinceTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "little-prince",
  fontPairingId: "cormorant-garamond",
  sectionVisibility: { ...defaultSectionVisibility },
};

// SEMI-CUSTOM: a Little Prince first birthday the studio sets up for a client (words, photo and
// colours changed for each one), so supabase/little-prince-template.sql keeps it hidden: never in
// the self-serve gallery, but in Studio's design picker for the client's project.
// A storybook in soft watercolour up in a pale sky, in scalloped sky-blue cards edged with
// peach dots. The opening: the moon at the foot of a pale sky with the rose under its glass dome
// standing on top; a tap flies into the rose. Then the invitation card (hanging stars, his name in
// calligraphy, the little prince reaching for a star on his asteroid), his photo ("is turning
// ONE"), the celebration with a countdown, the parents' letter, what to wear, the programme,
// gifts, good to know, the reply card, and the moon and the rose again at the end.
export const littlePrinceTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "little-prince",
  label: "Little Prince",
  keywords: ["little prince", "prince", "first birthday", "1st birthday", "baby", "boy", "moon", "rose", "stars", "planet", "storybook", "watercolour", "blue"],
  archetype: "formal-stationery",
  previewThumbnailUrl: "/event-templates/cards/little-prince.webp?v=1",
  cardImage: "/event-templates/cards/little-prince.webp?v=1",
  component: LittlePrinceTemplate,
  defaultSettings,
  tier: "premium",
  // never in the self-serve gallery, even before the catalog loads (the studio sets it up)
  offered: false,
  semiCustom: true,
  demoContent: littlePrinceDemo,
  uses: ["story", "dateVenue", "schedule", "gallery", "registry", "faqs"],
  // his photos: the first in his own little planet ("is turning ONE"), up to eleven more as snapshots under it (1 to 11 months, or year by year)
  galleryLimit: 12,
  // a tap on a snapshot opens it large, with its caption and this
  photoBacks: "description",
  askTime: true,
  storyLabel: "A note from Daddy & Mommy",
  storyHint: "Your letter to your guests, under “A Note from Daddy & Mommy”. Leave a blank line between paragraphs. Leave it empty for our sample letter.",
  hideable: [
    { key: "portrait", label: "His photo" },
    { key: "countdown", label: "Countdown" },
    { key: "hostIntro", label: "A note from Daddy & Mommy" },
    { key: "dress", label: "What to wear (dress code)" },
    { key: "schedule", label: "The programme" },
    { key: "registry", label: "Gifts" },
    { key: "faqs", label: "Good to know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    {
      key: "age",
      label: "Which birthday",
      hint: "A first birthday’s photos go month by month; a later one’s go year by year. Our own wording follows it too.",
      options: [
        { value: "", label: "Follow the big word on his photo page" },
        ...Array.from({ length: MAX_AGE }, (_, i) => ({ value: String(i + 1), label: `${birthdayTitle(i + 1)} birthday` })),
        { value: "0", label: "Not a birthday (photos without ages)" },
      ],
    },
    { key: "name", label: "His name, as printed", hint: "Leave empty to use the first name on your event.", placeholder: "Rafael", maxLength: 24 },
    { key: "coverLine", label: "Opening: line above his name", placeholder: "A little prince is turning one", maxLength: 40 },
    { key: "openLabel", label: "Opening: prompt", placeholder: "Tap to begin the story", maxLength: 30 },
    { key: "introLine", label: "Card: first lines", hint: "Above his name. Press Enter for a new line.", placeholder: "From a little planet far away, our little prince arrived!", multiline: true, maxLength: 80 },
    { key: "inviteLine", label: "Card: invitation line", placeholder: "Join us as we celebrate the first birthday of", multiline: true, maxLength: 80 },
    { key: "dateLine", label: "Card: the date, as printed", hint: "Leave empty to write your date and time out, e.g. “Saturday, 14 August 2027 | 3:00 PM”.", maxLength: 60 },
    { key: "placeLine", label: "Card: the place, as printed", hint: "Leave empty for your venue’s name.", maxLength: 70 },
    { key: "seeYou", label: "Card: closing line", hint: "Written in script under the date.", placeholder: "We can’t wait to see you!", maxLength: 40 },
    { key: "cueLabel", label: "Card: scroll prompt", placeholder: "Scroll", maxLength: 20 },
    { key: "portraitKicker", label: "Photo: small line", section: "portrait", placeholder: "Our little prince", maxLength: 30 },
    { key: "turningLine", label: "Photo: line above the big word", section: "portrait", placeholder: "is turning", maxLength: 30 },
    { key: "ageWord", label: "Photo: the big word", section: "portrait", hint: "Set in large capitals. An age here (TWO, or 2) also sets which birthday it is; another word (HERE, for a baptism) leaves the ages off his photos.", placeholder: "ONE", maxLength: 8 },
    { key: "albumLine", label: "Photos: over the snapshots", section: "portrait", hint: "Written in script over his other photos. Each photo’s caption shows under it (empty: its month, or its year for a later birthday).", placeholder: "Little moments", maxLength: 30 },
    { key: "detailsKicker", label: "The celebration: small line", placeholder: "Save the date", maxLength: 30 },
    { key: "detailsTitle", label: "The celebration: heading", placeholder: "The Celebration", maxLength: 30 },
    { key: "countLabel", label: "Over the countdown", section: "countdown", placeholder: "Until the big day", maxLength: 34 },
    { key: "letterTitle", label: "Letter: heading", section: "hostIntro", placeholder: "A Note from Daddy & Mommy", maxLength: 40 },
    { key: "letterSign", label: "Letter: signed", section: "hostIntro", hint: "Written in script under the letter.", placeholder: "With love, Daddy & Mommy", maxLength: 50 },
    { key: "dressKicker", label: "Attire: small line", section: "dress", placeholder: "Dress code", maxLength: 30 },
    { key: "dressTitle", label: "Attire: heading", section: "dress", placeholder: "What to Wear", maxLength: 30 },
    { key: "dressCode", label: "What to wear", section: "dress", hint: "Your motif colours (Entourage & motif) show under it as painted stars.", placeholder: "Comfortable and dreamy: soft blues, creams and sage. Little princes are welcome in capes and crowns!", multiline: true, maxLength: 240 },
    { key: "swatchLabel", label: "Under the stars", section: "dress", placeholder: "Suggested colours", maxLength: 30 },
    { key: "programKicker", label: "Programme: small line", section: "schedule", placeholder: "The order of the day", maxLength: 30 },
    { key: "programTitle", label: "Programme: heading", section: "schedule", placeholder: "Our Programme", maxLength: 30 },
    { key: "giftKicker", label: "Gifts: small line", section: "registry", placeholder: "With gratitude", maxLength: 30 },
    { key: "giftTitle", label: "Gifts: heading", section: "registry", placeholder: "Gifts", maxLength: 30 },
    { key: "giftNote", label: "Gift note", section: "registry", placeholder: "Your presence is the best gift of all. Should you wish to give him something more, a gift towards his little treasure chest would be warmly received.", multiline: true, maxLength: 240 },
    { key: "giftButton", label: "Gift button", section: "registry", placeholder: "View gift details", maxLength: 30 },
    { key: "faqKicker", label: "Good to know: small line", section: "faqs", placeholder: "Before you come", maxLength: 30 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to Know", maxLength: 30 },
    { key: "rsvpKicker", label: "RSVP: small line", section: "rsvp", placeholder: "Kindly reply", maxLength: 30 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Will You Join Us?", maxLength: 30 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send my reply", maxLength: 24 },
    { key: "thankYou", label: "Thank-you message", section: "rsvp", hint: "Shown after a guest says yes.", placeholder: "We can’t wait to celebrate his first birthday with you.", maxLength: 110 },
    { key: "closingLine", label: "Closing line", hint: "Written in script over the moon at the end.", placeholder: "Thank you for being part of his little world", maxLength: 60 },
    { key: "closingNote", label: "Closing message", placeholder: "Your love and wishes make his first trip around the sun all the more magical.", multiline: true, maxLength: 200 },
    { key: "closingSign", label: "Closing: signed", hint: "Leave empty for “With love, ” and his name.", maxLength: 50 },
    { key: "afterParty", label: "After the party", hint: "Replaces the RSVP the day after.", placeholder: "Thank you for celebrating his first birthday with us.", maxLength: 160 },
  ],
};
