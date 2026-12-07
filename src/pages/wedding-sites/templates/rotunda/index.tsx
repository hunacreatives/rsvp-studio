import { lazyTemplate } from "../../engine/lazyTemplate";
import type { TemplateDefinition } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { defaultSectionVisibility } from "../../presentation/types";
import { rotundaDemo } from "../../content/fixtures/rotunda-demo";

// the design itself loads on its own, when it is first shown (engine/lazyTemplate)
const RotundaTemplate = lazyTemplate(() => import("./RotundaTemplate"));

const defaultSettings: BaseTemplateSettings = {
  paletteId: "rotunda",
  fontPairingId: "madi-montserrat",
  sectionVisibility: { ...defaultSectionVisibility },
};

// A flat wedding invitation for the phone, in loose hand-painted watercolour: a white domed
// rotunda on its stairs between cypresses and roses, the couple kissing on the lawn. It opens on
// a bank of peach clouds that part on "Enter"; the painting washes in, the names write
// themselves and the whole garden moves in one wind (cypresses lean, flowers bob, the veil
// lifts, clouds drift, swallows fly). "Kindly reply" glides down the garden to a table set for
// a reply. One still screen; on a desktop it shows as a phone with a QR code.
export const rotundaTemplateDefinition: TemplateDefinition<BaseTemplateSettings> = {
  id: "rotunda",
  label: "Rotunda",
  keywords: ["garden", "watercolour", "watercolor", "rotunda", "gazebo", "cypress", "romantic", "outdoor", "painted", "illustrated", "flowers", "breeze"],
  archetype: "formal-stationery",
  previewThumbnailUrl: "/event-templates/cards/rotunda.webp?v=1",
  cardImage: "/event-templates/cards/rotunda.webp?v=1",
  component: RotundaTemplate,
  defaultSettings,
  tier: "free",
  demoContent: rotundaDemo,
  uses: ["dateVenue"],
  askTime: true,
  hideable: [{ key: "rsvp", label: "RSVP" }],
  customFields: [
    { key: "names", label: "Your names, as they appear", hint: "Leave empty to use the names on your event.", placeholder: "Andrea & Miguel", maxLength: 28 },
    { key: "kicker", label: "Line above your names", hint: "A line break starts a new line.", placeholder: "Together\nwith their families", multiline: true, maxLength: 60 },
    { key: "inviteLine", label: "Line under your names", placeholder: "Invite you to join their\nwedding celebration on", multiline: true, maxLength: 70 },
    { key: "town", label: "Town, after the venue", placeholder: "Tagaytay", maxLength: 28 },
    { key: "reception", label: "Script line under the venue", placeholder: "Reception to follow", maxLength: 32 },
    { key: "enter", label: "The word on the clouds", hint: "Guests tap it to part the clouds.", placeholder: "Enter", maxLength: 16 },
    { key: "replyLabel", label: "The reply link", section: "rsvp", placeholder: "Kindly reply", maxLength: 24 },
    { key: "rsvpKicker", label: "RSVP: small line", section: "rsvp", placeholder: "Kindly reply", maxLength: 30 },
    { key: "rsvpTitle", label: "RSVP heading", section: "rsvp", placeholder: "Will you join us?", maxLength: 30 },
    { key: "rsvpBy", label: "RSVP: reply-by line", section: "rsvp", hint: "Leave empty to write your reply-by date out, e.g. “by the sixteenth of April”.", maxLength: 40 },
    { key: "rsvpButton", label: "Send button", section: "rsvp", placeholder: "Send reply", maxLength: 20 },
    { key: "thankYou", label: "Thank-you line", section: "rsvp", hint: "Shown after a guest says yes.", placeholder: "Your reply is on its way", maxLength: 60 },
    { key: "afterParty", label: "After the wedding", hint: "Replaces the reply link the day after.", placeholder: "Thank you for celebrating with us.", maxLength: 90 },
  ],
};
