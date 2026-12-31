import type { EventContent } from "../types";

/** TEMPLATE DEMO CONTENT for Under the Sea: invented sample data, never a client's. A first birthday at an invented venue in Mactan. */
export const underTheSeaDemo: EventContent = {
  id: "demo-under-the-sea",
  slug: "under-the-sea-demo",
  hosts: [{ id: "us-h1", name: "Blake Velasco" }],
  eventDate: "2027-05-22T15:00:00",
  primaryLocation: { id: "us-loc", name: "The Lagoon Pavilion", addressLine: "12 Coral Drive, Punta Engaño, Lapu-Lapu City, Cebu" },
  schedule: [
    { id: "us-s1", startTime: "2027-05-22T15:00:00", label: "Guests swim in", description: "Cold drinks and photos by the shell wall" },
    { id: "us-s2", startTime: "2027-05-22T15:30:00", label: "Bubble show and games" },
    { id: "us-s3", startTime: "2027-05-22T16:30:00", label: "Cake and a birthday song" },
    { id: "us-s4", startTime: "2027-05-22T17:00:00", label: "Merienda by the lagoon" },
    { id: "us-s5", startTime: "2027-05-22T18:00:00", endTime: "2027-05-22T18:30:00", label: "Treasure hunt and goodbyes", description: "Every little diver takes home a treasure" },
  ],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  cashGifts: [{ id: "us-cg1", label: "GCash", accountName: "Andrea Velasco", accountNumber: "0917 555 0522" }],
  rsvpDeadline: "2027-05-08",
  faqs: [
    { id: "us-f1", order: 0, question: "Are children welcome?", answer: "Yes, bring the whole school of fish! There will be games and treats for them." },
    { id: "us-f2", order: 1, question: "Will there be swimming?", answer: "No swimming this time, but the bubble show gets a little splashy." },
    { id: "us-f3", order: 2, question: "Is there parking?", answer: "Yes, free parking at the venue from 2:30 PM." },
  ],
  keyPeople: [],
  rsvpTableName: "under_the_sea_demo_rsvps",
  occasion: "birthday",
  motifColors: ["#8fd0d8", "#f2937f", "#f7d27a", "#f3dcb0", "#a9d3b2"],
  custom: {
    dressCode: "Seaside casual in soft blues, coral and sand. Little mermaids, pirates and fish are very welcome!",
  },
};
