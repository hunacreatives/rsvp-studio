// Bunot's page words, in one place: the app shows them, and api/invite-page.ts (?op=page&path=bunot)
// puts the same text in the page's HTML for search engines and link previews.
// Bunot = "to draw (lots)". The tool is Bunot by The RSVP Studio: the monito monita /
// Kris Kringle draw for Filipino office, family and friends' Christmas parties.

export const BUNOT_PATH = "/tools/bunot";
export const BUNOT_TITLE = "Bunot: Free Monito Monita & Kris Kringle Name Draw — The RSVP Studio";
// ≤160 characters: what it is, the words people search (monito monita, Kris Kringle, draw names online), why it's better
export const BUNOT_DESCRIPTION =
  "A free monito monita and Kris Kringle name draw. Paste the names, draw online, and post one link in the group chat. Nobody sees who drew who, not even you.";
/** The share image (the landing's paper-theatre scene, 1200×630). */
export const BUNOT_IMAGE = "/bunot/og.jpg";
export const BUNOT_IMAGE_ALT = "Bunot: paper characters in Santa hats draw names from a bowl, under a parol and a paper moon";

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
  ["Something for the commute", "An umbrella, a power bank, a small fan."],
  ["Something from your childhood", "Choc Nut, Haw Flakes, a yo-yo, teks."],
  ["Something that lights up", "Fairy lights, a book light, a scented candle."],
  ["Something Pinoy", "A banig coaster, a jeepney keychain, a bag of chicharon."],
];
/** The long list, in the Journal (linked under the themes). */
export const BUNOT_GUIDE = { href: "/blog/monito-monita-themes", label: "30 monito monita themes, with gift ideas" };

/** The four kinds of exchange (a heading, its line, then each kind). */
export const BUNOT_KINDS_HEAD: [string, string] = ["Whatever your party is doing", "Pick one when you start.\nThe invite and the party screen follow it."];
export const BUNOT_KINDS: [string, string][] = [
  ["Monito monita, weekly gifts", "Names drawn ahead, small gifts on themed weeks, the big one at the party."],
  ["Monito monita, one gift", "Names drawn ahead, one gift each at the party."],
  ["Bring a gift, draw a number", "Everyone brings one. At the party, draw a number and take that gift."],
  ["White elephant", "Turns by number: open a new gift or steal one. Three steals and it’s safe."],
];
export const BUNOT_PRIVACY: [string, string] = ["Nobody sees who drew who", "Not the organizer, not us. Each person sees only their own paper.\nAt the party, the TV reveals them one by one."];
export const BUNOT_CLOSE: [string, string] = ["Draw names in two minutes.", "Free for up to 300 people,\nwith a free party invite."];

export const BUNOT_FAQ: [string, string][] = [
  ["What is monito monita?", "The Filipino gift exchange, also called Kris Kringle. Everyone draws a name, and that person is your monito (or monita). You give them small gifts on themed weeks, then the main gift at the Christmas party, where you describe them before you reveal who you drew."],
  ["How do you draw monito monita names online?", "Make a free exchange here, paste the names, and tap Draw. Post the link in the group chat. Everyone taps their name, sets a 4-digit PIN and sees who they got."],
  ["Does everyone need to download an app?", "No. It’s a link that opens in any phone’s browser, Messenger included. Only the organizer makes an account."],
  ["Can the organizer see who drew who?", "No. Bunot keeps the pairs hidden from everyone, organizer included. Each person only sees their own pick, until the party screen reveals them."],
  ["Can the organizer join the draw?", "Yes. Put your own name on the list, then open the link and tap your name like everyone else. You only ever see your own pick."],
  ["What if two people are a couple, or sit together?", "Write them on one line, like “Ana & Ben”. They’ll never draw each other."],
  ["Someone joined late or dropped out. Do we draw again?", "No. Add or remove them and Bunot slots them into the circle, changing only one other person’s pick, and it picks someone who hasn’t looked yet when it can."],
  ["What if someone forgets their PIN?", "The organizer resets it from the list. They set a new PIN and see the same name as before."],
  ["Does it work for white elephant or a number draw?", "Yes. Pick one when you start. At the party, the party screen runs the turns: the numbers for a number draw, open or steal for white elephant."],
  ["Can guests join by RSVPing to an invite?", "Yes. Pick one of the free Christmas invite designs. Everyone who RSVPs yes is added to the draw."],
  ["Is Bunot free?", "Yes, for groups of up to 300. You make a free account to draw the names and get the link."],
];
