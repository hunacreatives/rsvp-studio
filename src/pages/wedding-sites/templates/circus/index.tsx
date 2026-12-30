import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { birthdayWord, MAX_AGE } from "./content";
import { circusDemo } from "../../content/fixtures/circus-demo";

// the design itself loads on its own, when it is first shown (engine/lazyTemplate)
const CircusTemplate = lazyTemplate(() => import("./CircusTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "circus",
  // Bodoni Moda for the poster's spaced capitals, Newsreader to read; the design loads Titan One (its
  // circus capitals), Fredoka and Sacramento itself
  fontPairingId: "bodoni-newsreader",
  sectionVisibility: { ...defaultSectionVisibility },
};

// SEMI-CUSTOM: a vintage-circus first birthday the studio sets up for a client (words, photo and
// colours changed for each one), so supabase/circus-template.sql keeps it hidden: never in the
// self-serve gallery, but in Studio's design picker for the client's project.
// The opening: the red velvet stage curtain draws open on a large admission ticket in the big top's
// spotlight; a tap tears the stub off along
// its perforation, confetti bursts out and the curtains part on the invitation (under a sky-blue
// big top: bunting between striped poles, the child's name, the date and the place on two red
// tickets, "Reserve your seat", the ring with the big top, the seal and the lion; the studio's
// watercolours). Then the main event
// (the star of the show on a circus drum, a countdown in ticket stubs), the parents' note, what to
// wear (balloons in the motif colours), the line-up, gifts, good to know, the reply on a ticket,
// and the big top again.
export const circusTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "circus",
  label: "Circus",
  keywords: ["circus", "carnival", "big top", "ticket", "admit one", "first birthday", "1st birthday", "baby", "boy", "girl", "vintage", "tent", "balloons", "ferris wheel"],
  archetype: "formal-stationery",
  previewThumbnailUrl: "/event-templates/cards/circus.webp?v=7",
  cardImage: "/event-templates/cards/circus.webp?v=7",
  component: CircusTemplate,
  defaultSettings,
  tier: "premium",
  // never in the self-serve gallery, even before the catalog loads (the studio sets it up)
  offered: false,
  semiCustom: true,
  demoContent: circusDemo,
  uses: ["story", "dateVenue", "schedule", "gallery", "registry", "faqs"],
  // the star of the show, on the circus drum, then up to eleven milestones under it (1 to 11 months, or year by year)
  galleryLimit: 12,
  // a tap on a ring opens its photo large, with its caption and this
  photoBacks: "description",
  askTime: true,
  storyLabel: "A note from Mommy & Daddy",
  storyHint: "Your letter to your guests, under “A Note from Mommy & Daddy”. Leave a blank line between paragraphs. Leave it empty for our sample letter.",
  hideable: [
    { key: "countdown", label: "Countdown" },
    { key: "hostIntro", label: "A note from Mommy & Daddy" },
    { key: "portrait", label: "The star of the show (photo)" },
    { key: "milestones", label: "Milestone photos" },
    { key: "dress", label: "What to wear (dress code)" },
    { key: "schedule", label: "The line-up" },
    { key: "registry", label: "Gifts" },
    { key: "faqs", label: "Good to know (FAQs)" },
    { key: "rsvp", label: "RSVP" },
  ],
  customFields: [
    {
      key: "age",
      label: "Which birthday",
      hint: "A first birthday’s photos go month by month; a later one’s go year by year. Our own wording follows it too.",
      options: Array.from({ length: MAX_AGE }, (_, i) => ({ value: String(i + 1), label: `${birthdayWord(i + 1)[0].toUpperCase()}${birthdayWord(i + 1).slice(1)} birthday` })),
    },
    { key: "name", label: "The name, as printed", hint: "Leave empty to use the first name on your event.", placeholder: "Andrew", maxLength: 20 },
    { key: "admitLine", label: "Ticket stub", placeholder: "Admit one", maxLength: 16 },
    { key: "openLabel", label: "Under the ticket", placeholder: "Tap the ticket to enter", maxLength: 30 },
    { key: "welcomeLine", label: "Over the name", placeholder: "Come one, come all to", maxLength: 30 },
    { key: "birthdayLine", label: "Under the name", placeholder: "First Birthday", maxLength: 24 },
    { key: "inviteLine", label: "The invitation (under the name)", placeholder: "Proudly presenting the greatest show of the year!", multiline: true, maxLength: 110 },
    { key: "stepLine", label: "Date ticket: heading", placeholder: "Showtime", maxLength: 18 },
    { key: "dateLine", label: "Date ticket: the date, as printed", hint: "Leave empty for your date, e.g. “September 18, 2027”.", maxLength: 24 },
    { key: "timeLine", label: "Date ticket: under the date", hint: "Leave empty for the day and time, e.g. “Saturday at 3 PM”.", maxLength: 28 },
    { key: "placeHead", label: "Venue ticket: heading", placeholder: "Venue", maxLength: 18 },
    { key: "placeLine", label: "Venue ticket: the place, as printed", hint: "Leave empty for your venue’s name.", maxLength: 48 },
    { key: "placeAddress", label: "Venue ticket: the address", hint: "Leave empty for your venue’s address.", maxLength: 80 },
    { key: "heroButton", label: "RSVP button under the tickets", placeholder: "Reserve your seat", maxLength: 24 },
    { key: "detailsTitle", label: "Main event: heading", placeholder: "The Main Event", maxLength: 30 },
    { key: "portraitLabel", label: "Photo: small line", section: "portrait", placeholder: "The star of the show", maxLength: 30 },
    { key: "portraitName", label: "Photo: name", section: "portrait", hint: "Leave empty for the name.", maxLength: 30 },
    { key: "milestoneLine", label: "Milestones: small line", section: "milestones", hint: "Over the milestone photos. Each photo’s caption shows under it (empty: its month, or its year for a later birthday).", placeholder: "Watch me grow", maxLength: 30 },
    { key: "countLabel", label: "Over the countdown", section: "countdown", placeholder: "Until showtime", maxLength: 30 },
    { key: "letterTitle", label: "Note: heading", section: "hostIntro", placeholder: "A Note from Mommy & Daddy", maxLength: 40 },
    { key: "letterSign", label: "Note: signed", section: "hostIntro", hint: "Written in script under the note.", placeholder: "With love, Mommy & Daddy", maxLength: 50 },
    { key: "dressKicker", label: "Attire: small line", section: "dress", placeholder: "Dress code", maxLength: 30 },
    { key: "dressTitle", label: "Attire: heading", section: "dress", placeholder: "What to Wear", maxLength: 30 },
    { key: "dressCode", label: "What to wear", section: "dress", hint: "Your motif colors (Entourage & motif) show under it as balloons.", placeholder: "Circus casual! Stripes, polka dots and a splash of red, mustard or blue. Little ones are welcome in costume.", multiline: true, maxLength: 240 },
    { key: "swatchLabel", label: "Under the balloons", section: "dress", placeholder: "Suggested colors", maxLength: 30 },
    { key: "programKicker", label: "Line-up: small line", section: "schedule", placeholder: "Tonight’s program", maxLength: 30 },
    { key: "programTitle", label: "Line-up: heading", section: "schedule", placeholder: "The Line-Up", maxLength: 30 },
    { key: "giftTitle", label: "Gifts: heading", section: "registry", placeholder: "Gifts", maxLength: 30 },
    { key: "giftNote", label: "Gift note", section: "registry", placeholder: "Your presence is the best gift of all. Should you wish to give a little something more, a gift towards our little star’s treasure chest would be warmly received.", multiline: true, maxLength: 240 },
    { key: "giftButton", label: "Gift button", section: "registry", placeholder: "View gift details", maxLength: 30 },
    { key: "faqKicker", label: "Good to know: small line", section: "faqs", placeholder: "Before you come", maxLength: 30 },
    { key: "faqTitle", label: "Good to know: heading", section: "faqs", placeholder: "Good to Know", maxLength: 30 },
    { key: "rsvpKicker", label: "RSVP: small line", section: "rsvp", placeholder: "Kindly reply", maxLength: 30 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Reserve Your Seat", maxLength: 30 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send my reply", maxLength: 24 },
    { key: "thankYou", label: "Thank-you message", section: "rsvp", hint: "Shown after a guest says yes.", placeholder: "We can’t wait to celebrate the first birthday with you.", maxLength: 110 },
    { key: "closingLine", label: "Closing line", hint: "Written in script at the end.", placeholder: "Thank you for being part of the show!", maxLength: 50 },
    { key: "closingNote", label: "Closing message", placeholder: "Your love and laughter make this first trip around the sun the greatest show on earth.", multiline: true, maxLength: 200 },
    { key: "closingSign", label: "Closing: signed", hint: "Leave empty for “With love, ” and the name.", maxLength: 50 },
    { key: "afterParty", label: "After the party", hint: "Replaces the RSVP the day after.", placeholder: "Thank you for celebrating the first birthday with us.", maxLength: 160 },
  ],
};
