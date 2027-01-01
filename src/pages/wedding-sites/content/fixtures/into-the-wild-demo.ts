import type { EventContent } from "../types";

/** TEMPLATE DEMO CONTENT for Jungle Safari: invented sample data, never a client's. A third birthday at an invented garden in Busay. */
export const intoTheWildDemo: EventContent = {
  id: "demo-into-the-wild",
  slug: "into-the-wild-demo",
  hosts: [{ id: "iw-h1", name: "Theo Alonzo" }],
  eventDate: "2027-07-17T15:00:00",
  primaryLocation: { id: "iw-loc", name: "The Canopy Garden", addressLine: "8 Hillside Trail, Busay, Cebu City, Cebu" },
  schedule: [
    { id: "iw-s1", startTime: "2027-07-17T15:00:00", label: "Explorers arrive", description: "Pick up your hat and map at the gate" },
    { id: "iw-s2", startTime: "2027-07-17T15:30:00", label: "Jungle games" },
    { id: "iw-s3", startTime: "2027-07-17T16:30:00", label: "Cake and a birthday roar" },
    { id: "iw-s4", startTime: "2027-07-17T17:00:00", label: "Merienda under the trees" },
    { id: "iw-s5", startTime: "2027-07-17T18:00:00", endTime: "2027-07-17T18:30:00", label: "Goodbyes and loot bags", description: "Every little explorer takes home a treat" },
  ],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  cashGifts: [{ id: "iw-cg1", label: "GCash", accountName: "Isabel Alonzo", accountNumber: "0917 555 0717" }],
  rsvpDeadline: "2027-07-03",
  faqs: [
    { id: "iw-f1", order: 0, question: "Are children welcome?", answer: "Yes, bring all your little animals! There will be games and treats for them." },
    { id: "iw-f2", order: 1, question: "Is the party outdoors?", answer: "Yes, in a shaded garden. We have a covered pavilion if it rains." },
    { id: "iw-f3", order: 2, question: "Is there parking?", answer: "Yes, free from 2:30 PM." },
  ],
  keyPeople: [],
  rsvpTableName: "into_the_wild_demo_rsvps",
  occasion: "birthday",
  motifColors: ["#5b8f4e", "#c9a66b", "#e58a3c", "#f3e3bd", "#7a4c2c"],
  custom: {
    age: "3",
    dressCode: "Safari casual in greens, khaki and sunny yellow. Little lions, zebras and explorers are very welcome!",
  },
};
