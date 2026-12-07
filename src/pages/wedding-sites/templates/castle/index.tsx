import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { castleDemo } from "../../content/fixtures/castle-demo";

// the design itself loads on its own, when it is first shown (engine/lazyTemplate)
const CastleTemplate = lazyTemplate(() => import("./CastleTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "castle",
  fontPairingId: "cormorant-jost-light",
  sectionVisibility: { ...defaultSectionVisibility },
};

// A princess's first birthday as a royal fairytale in fine stationery: pen and watercolour on
// ivory and baby pink, a little matte gold. A baby-pink envelope sealed in rose wax opens on
// "Once upon a time…", her photo in a palace arch with the castle behind, her name in script and
// "Our little princess is turning ONE"; then the celebration (with a countdown), the parents'
// letter, royal attire, the programme, gifts, good to know, the reply card and "…happily ever
// after". Every line of wording is the host's to change (so it suits a second birthday or a
// christening too).
export const castleTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "castle",
  label: "Castle",
  keywords: ["princess", "castle", "fairytale", "royal", "first birthday", "1st birthday", "baby", "girl", "pink", "christening", "watercolour", "crown"],
  archetype: "formal-stationery",
  previewThumbnailUrl: "/event-templates/cards/castle.webp?v=1",
  cardImage: "/event-templates/cards/castle.webp?v=1",
  component: CastleTemplate,
  defaultSettings,
  tier: "premium",
  demoContent: castleDemo,
  uses: ["story", "dateVenue", "schedule", "gallery", "registry", "faqs"],
  // the first photo is on the first page (the palace arch), the second in her royal portrait
  galleryLimit: 2,
  askTime: true,
  storyLabel: "A note from Mommy & Daddy",
  storyHint: "Your letter to your guests, on the card under “A Note from Mommy & Daddy”. Leave a blank line between paragraphs. Leave it empty for our sample letter.",
  hideable: [
    { key: "portrait", label: "Her royal portrait" },
    { key: "countdown", label: "Countdown" },
    { key: "hostIntro", label: "A note from Mommy & Daddy" },
    { key: "dress", label: "Royal attire (dress code)" },
    { key: "schedule", label: "The programme" },
    { key: "registry", label: "Gifts" },
    { key: "faqs", label: "Good to know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    { key: "name", label: "Her name, as printed", hint: "Leave empty to use the first name on your event.", placeholder: "Amara", maxLength: 24 },
    { key: "sealText", label: "On the wax seal", hint: "One or two letters. Leave empty for her first initial.", placeholder: "A", maxLength: 2 },
    { key: "coverLine", label: "Above the envelope", placeholder: "A Royal Invitation", maxLength: 30 },
    { key: "openLabel", label: "Under the envelope", placeholder: "Tap the seal to open", maxLength: 30 },
    { key: "onceLine", label: "Line above her name", placeholder: "Once upon a time…", maxLength: 30 },
    { key: "turningLine", label: "Line under her name", placeholder: "Our little princess is turning", maxLength: 40 },
    { key: "ageWord", label: "The big word", hint: "Set in large capitals. Change it for another birthday, e.g. TWO.", placeholder: "ONE", maxLength: 8 },
    { key: "dateLine", label: "The date, as printed", hint: "Leave empty to write your date out, e.g. “Saturday, the 14th of August 2027”.", maxLength: 60 },
    { key: "inviteLine", label: "Invitation line", placeholder: "Join us for a royal celebration of her very first birthday", multiline: true, maxLength: 110 },
    { key: "cueLabel", label: "Prompt at the foot of the first page", placeholder: "The celebration", maxLength: 24 },
    { key: "detailsKicker", label: "The celebration: small line", placeholder: "Save the date", maxLength: 30 },
    { key: "detailsTitle", label: "The celebration: heading", placeholder: "The Royal Celebration", maxLength: 34 },
    { key: "portraitLabel", label: "Portrait: small line", section: "portrait", hint: "Her portrait shows your second photo (or your first, if you add only one).", placeholder: "Her Royal Highness", maxLength: 30 },
    { key: "portraitName", label: "Portrait: name", section: "portrait", hint: "Leave empty for “Princess ” and her name.", placeholder: "Princess Amara", maxLength: 34 },
    { key: "countLabel", label: "Over the countdown", section: "countdown", placeholder: "Until the celebration", maxLength: 34 },
    { key: "letterTitle", label: "Letter: heading", section: "hostIntro", placeholder: "A Note from Mommy & Daddy", maxLength: 40 },
    { key: "letterSign", label: "Letter: signed", section: "hostIntro", hint: "Written in script under the letter.", placeholder: "With all our love, Mommy & Daddy", maxLength: 50 },
    { key: "dressKicker", label: "Attire: small line", section: "dress", placeholder: "Dress code", maxLength: 30 },
    { key: "dressTitle", label: "Attire: heading", section: "dress", placeholder: "Royal Attire", maxLength: 30 },
    { key: "dressCode", label: "What to wear", section: "dress", hint: "Your motif colours (Entourage & motif) tint the sketches and show under them as ribbons.", placeholder: "Garden party. Princesses in tulle and soft pastels, princes in light suits or polos.", multiline: true, maxLength: 240 },
    { key: "dressLadies", label: "Under the dress sketch", section: "dress", placeholder: "Princesses & ladies", maxLength: 30 },
    { key: "dressGents", label: "Under the suit sketch", section: "dress", placeholder: "Princes & gentlemen", maxLength: 30 },
    { key: "swatchLabel", label: "Under the ribbons", section: "dress", placeholder: "Her royal colours", maxLength: 30 },
    { key: "programKicker", label: "Programme: small line", section: "schedule", placeholder: "The order of the day", maxLength: 30 },
    { key: "programTitle", label: "Programme: heading", section: "schedule", placeholder: "The Royal Programme", maxLength: 30 },
    { key: "giftKicker", label: "Gifts: small line", section: "registry", placeholder: "With gratitude", maxLength: 30 },
    { key: "giftTitle", label: "Gifts: heading", section: "registry", placeholder: "Royal Wishes", maxLength: 30 },
    { key: "giftNote", label: "Gift note", section: "registry", placeholder: "Your presence is the most precious gift. Should you wish to bless her further, a gift towards her little treasure chest would be warmly received.", multiline: true, maxLength: 240 },
    { key: "giftButton", label: "Gift button", section: "registry", placeholder: "View gift details", maxLength: 30 },
    { key: "faqKicker", label: "Good to know: small line", section: "faqs", placeholder: "Before you come", maxLength: 30 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to Know", maxLength: 30 },
    { key: "rsvpKicker", label: "RSVP: small line", section: "rsvp", placeholder: "Kindly reply", maxLength: 30 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Will You Join Us?", maxLength: 30 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send my reply", maxLength: 24 },
    { key: "thankYou", label: "Thank-you message", section: "rsvp", hint: "Shown after a guest says yes.", placeholder: "We can’t wait to celebrate her first birthday with you.", maxLength: 110 },
    { key: "closingLine", label: "Closing line", placeholder: "…and they lived happily ever after.", maxLength: 50 },
    { key: "closingNote", label: "Closing message", placeholder: "Thank you for being part of her story. Your love and wishes make her first chapter all the more magical.", multiline: true, maxLength: 200 },
    { key: "closingSign", label: "Closing: signed", hint: "Leave empty for “With love, ” and her name.", maxLength: 50 },
    { key: "afterParty", label: "After the party", hint: "Replaces the RSVP the day after.", placeholder: "Thank you for celebrating her first birthday with us.", maxLength: 160 },
  ],
};
