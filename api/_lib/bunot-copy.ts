// Bunot's page words, in one place: the app shows them, and api/invite-page.ts (?op=page&path=bunot)
// puts the same text in the page's HTML for search engines and link previews.
// Bunot = "to draw (lots)". The tool is Bunot by The RSVP Studio: the monito monita /
// Kris Kringle draw for Filipino office and barkada Christmas parties.

export const BUNOT_PATH = "/tools/monito-monita";
export const BUNOT_TITLE = "Bunot: Free Monito Monita & Kris Kringle Name Draw — The RSVP Studio";
export const BUNOT_DESCRIPTION =
  "Bunot is a free monito monita name draw for office and barkada Christmas parties. Paste the names, draw, and post one link in the group chat. Nobody sees who drew who, not even the organizer.";

export const BUNOT_NAME = "Bunot";
export const BUNOT_H1 = "Bunot by The RSVP Studio";
// "\n" marks where a line should break on wide screens.
export const BUNOT_SUB = "The free monito monita draw for your office Christmas party.\nNo papers in a bowl, and nobody draws their own name.";
export const BUNOT_FACTS = "Free · One link for the group chat · Nobody sees who drew who, not even you";

// "\n": where each line breaks (two balanced rows on wide screens).
export const BUNOT_STEPS: [string, string][] = [
  ["Paste the names", "Copy them from the group chat.\nCouples on one line are kept apart."],
  ["Draw", "One tap. Nobody gets themselves,\nand nobody is left out."],
  ["Post one link", "Drop it in the group chat. Everyone\ntaps their name to open their paper."],
];

// The usual Kris Kringle weeks. Shown as a guide and offered when setting up.
export const BUNOT_THEMES: [string, string][] = [
  ["Something sweet", "Chocolates, polvoron, a box of ensaymada. The easy first week."],
  ["Something soft", "A pillow, socks, a stuffed toy, a towel."],
  ["Something hot", "Coffee, chili garlic oil, a mug, instant noodles."],
  ["Something long", "A pen, a scarf, a bottle, a phone cable. Keep it office-friendly."],
  ["Something that starts with their initial", "M for mug, P for plant, S for sapatos."],
  ["Something useful at work", "A desk plant, a planner, a phone stand."],
  ["Something from your hometown", "Pasalubong-style: dried mangoes, otap, piaya."],
  ["Something red or green", "Anything in Christmas colours."],
];

export const BUNOT_FAQ: [string, string][] = [
  ["What is monito monita?", "The Filipino gift exchange. Everyone draws a name, and that person is your monito (or monita). You give them small gifts on themed weeks, then the main gift at the Christmas party, where you describe them before you reveal who you drew."],
  ["Can the organizer see who drew who?", "No. Bunot keeps the pairs hidden from everyone, organizer included. Each person only sees their own pick."],
  ["What if two people are a couple, or sit together?", "Write them on one line, like “Ana & Ben”. They’ll never draw each other."],
  ["Someone joined late or dropped out. Do we draw again?", "No. Add or remove them and Bunot slots them into the circle, changing only one other person’s pick, and it picks someone who hasn’t looked yet when it can."],
  ["What if someone forgets their PIN?", "The organizer resets it from the list. They set a new PIN and see the same name as before."],
  ["Is Bunot free?", "Yes, for groups of up to 300. Set it up without signing up; drawing and getting the link needs a free account."],
];
