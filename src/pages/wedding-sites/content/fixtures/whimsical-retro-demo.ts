import type { EventContent } from "../types";

const photo = (n: number, file: string, width: number, height: number, alt: string, x: number, y: number, caption?: string) => ({
  id: `sq-g${n}`,
  order: n,
  ...(caption ? { caption } : {}),
  image: { id: `sq-img${n}`, masterUrl: `/event-templates/whimsical-retro/${file}.webp`, width, height, alt, focalPoint: { x, y }, createdAt: "2026-12-30T00:00:00Z" },
});

/**
 * TEMPLATE DEMO CONTENT for the Whimsical Retro template: invented sample data, never a client's, never
 * written into a real event. The photos show no recognisable
 * faces, so nobody's likeness is used: Pexels (Pexels licence), pexels.com/photo/20735941, 14283860, 14403867, 15161892, 15283312, 2959192, 33494787.
 */
export const whimsicalRetroDemo: EventContent = {
  id: "demo-whimsical-retro",
  slug: "whimsical-retro-demo",
  hosts: [
    { id: "sq-h1", name: "Felix Ocampo" },
    { id: "sq-h2", name: "Margot Salcedo" },
  ],
  eventDate: "2030-02-16T16:00:00",
  story:
    "We met in line for the last ube cheesecake at a night market. Felix got there first, then split it in half with a plastic spoon.\n\nEight years, two apartments and one very spoiled cat later, he asked over the same dessert. Margot said yes with her mouth full.",
  primaryLocation: { id: "sq-loc", name: "The Marigold Garden", addressLine: "Tagaytay City, Cavite" },
  schedule: [
    { id: "sq-s1", startTime: "2030-02-16T16:00:00", label: "Ceremony" },
    { id: "sq-s2", startTime: "2030-02-16T17:00:00", label: "Cocktails" },
    { id: "sq-s3", startTime: "2030-02-16T18:30:00", label: "Dinner" },
    { id: "sq-s4", startTime: "2030-02-16T20:00:00", label: "Cake" },
    { id: "sq-s5", startTime: "2030-02-16T20:30:00", label: "Party" },
    { id: "sq-s6", startTime: "2030-02-17T00:00:00", label: "Send-off" },
  ],
  accommodations: [
    { id: "sq-a1", name: "Casa Amihan", addressLine: "Five minutes from the garden", notes: "Mention our names for the wedding rate.", bookingUrl: "https://example.com" },
    { id: "sq-a2", name: "The Ridge Rooms", addressLine: "Ten minutes away, with a view of the lake", bookingUrl: "https://example.com" },
  ],
  travelInformation: [{ id: "sq-t1", title: "From Manila", body: "About two hours by car. A shuttle leaves Makati at 12:30 PM and goes back after the party." }],
  galleries: [
    {
      id: "sq-gal",
      items: [
        photo(1, "walk", 1600, 1067, "Walking under the blossoms", 0.52, 0.62),
        photo(2, "field", 1067, 1600, "Hand in hand, from behind", 0.5, 0.5),
        photo(3, "convertible", 1600, 1076, "Driving off in an old convertible", 0.5, 0.5),
        photo(4, "garden", 1600, 1066, "Down the garden path", 0.5, 0.55),
        photo(5, "getaway", 1190, 1600, "The getaway car, trimmed with leaves", 0.5, 0.65, "The getaway car"),
        photo(6, "bouquet", 1600, 1068, "The bouquet", 0.5, 0.45, "Picked by Mama"),
        photo(7, "pink", 1600, 1067, "Pink and peach flowers", 0.5, 0.5, "All the pink"),
      ],
    },
  ],
  registryLinks: [{ id: "sq-r1", storeName: "Our honeymoon fund", url: "https://example.com" }],
  faqs: [
    { id: "sq-f1", question: "Can I bring a plus one?", answer: "We’ve saved seats for the names on your invitation. Not sure? Just ask us.", order: 0 },
    { id: "sq-f2", question: "Are kids welcome?", answer: "Yes, please. There’s a corner with crayons and early dinner.", order: 1 },
    { id: "sq-f3", question: "Is there parking?", answer: "Free parking at the garden gate, first come, first served.", order: 2 },
    { id: "sq-f4", question: "Will it be cold?", answer: "Tagaytay evenings are. Bring something to throw over your outfit.", order: 3 },
  ],
  keyPeople: [],
  rsvpTableName: "whimsical_retro_demo_rsvps",
  occasion: "wedding",
  motifColors: ["#c9cc52", "#b9c7e6", "#f3dc8b", "#4a1526"],
  custom: { dressCode: "Garden party, the more colour the better. Flat shoes will love the lawn." },
};
