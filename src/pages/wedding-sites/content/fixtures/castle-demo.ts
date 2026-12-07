import type { EventContent } from "../types";

/**
 * TEMPLATE DEMO CONTENT for Castle: invented sample data, never a client's. A first birthday
 * at an invented garden venue in Tagaytay. No photos of people: the arch shows the design's own
 * painted tiara until a host adds her photo. The parents' letter is the design's sample letter.
 */
export const castleDemo: EventContent = {
  id: "demo-castle",
  slug: "castle-demo",
  hosts: [{ id: "cs-h1", name: "Amara Sofia Delgado" }],
  eventDate: "2027-08-14T15:00:00",
  primaryLocation: { id: "cs-loc", name: "The Rose Pavilion at Casa Alegria", addressLine: "18 Acacia Lane, Barangay Kaybagal South, Tagaytay City, Cavite" },
  schedule: [
    { id: "cs-s1", startTime: "2027-08-14T15:00:00", label: "The guests arrive", description: "Pink lemonade, the photo garden and the wishing tree" },
    { id: "cs-s2", startTime: "2027-08-14T15:30:00", label: "The royal entrance", description: "Our little princess makes her grand arrival" },
    { id: "cs-s3", startTime: "2027-08-14T16:00:00", label: "Storytime and a magic show", description: "For the little ones (and the young at heart)" },
    { id: "cs-s4", startTime: "2027-08-14T17:00:00", label: "The cake and a birthday song" },
    { id: "cs-s5", startTime: "2027-08-14T17:30:00", label: "The royal feast" },
    { id: "cs-s6", startTime: "2027-08-14T18:30:00", endTime: "2027-08-14T19:00:00", label: "Party favours and farewells" },
  ],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  cashGifts: [{ id: "cs-cg1", label: "GCash", accountName: "Bianca Delgado", accountNumber: "0917 555 0114" }],
  rsvpDeadline: "2027-07-31",
  faqs: [
    { id: "cs-f1", order: 0, question: "Are children welcome?", answer: "Of course! Little princes and princesses are very welcome, with games and treats just for them." },
    { id: "cs-f2", order: 1, question: "Is there parking?", answer: "Yes, free parking at the venue, with attendants from 2:30 PM." },
    { id: "cs-f3", order: 2, question: "Can my little one dress up?", answer: "Please do! Crowns, tiaras and capes are all part of the magic." },
  ],
  keyPeople: [],
  rsvpTableName: "castle_demo_rsvps",
  occasion: "birthday",
  motifColors: ["#f3c3cd", "#e9d8bf", "#fbf1ea", "#dcb8c8"],
  custom: {
    dressCode: "Garden party. Princesses in tulle and soft pastels, princes in light suits or polos. Baby pink, champagne and ivory are her royal colours.",
  },
};
