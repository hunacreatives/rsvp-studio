import type { EventContent } from "../types";

/**
 * TEMPLATE DEMO CONTENT for Little Prince: invented sample data, never a client's. A first
 * birthday at an invented garden venue in Tagaytay. No photos of people: his photo frame shows the
 * design's own rose under its dome until one is added. The parents' letter is the design's sample.
 */
export const littlePrinceDemo: EventContent = {
  id: "demo-little-prince",
  slug: "little-prince-demo",
  hosts: [{ id: "lp-h1", name: "Rafael Luis Navarro" }],
  eventDate: "2027-09-18T15:00:00",
  primaryLocation: { id: "lp-loc", name: "The Glass Garden at Casa Estrella", addressLine: "7 Starlight Lane, Barangay Maitim II East, Tagaytay City, Cavite" },
  schedule: [
    { id: "lp-s1", startTime: "2027-09-18T15:00:00", label: "The guests arrive", description: "Lemonade, the star-wishing wall and the photo corner" },
    { id: "lp-s2", startTime: "2027-09-18T15:30:00", label: "Storytime under the stars", description: "For the little ones (and the young at heart)" },
    { id: "lp-s3", startTime: "2027-09-18T16:15:00", label: "Games and a magic show" },
    { id: "lp-s4", startTime: "2027-09-18T17:00:00", label: "The cake and a birthday song" },
    { id: "lp-s5", startTime: "2027-09-18T17:30:00", label: "Dinner" },
    { id: "lp-s6", startTime: "2027-09-18T18:30:00", endTime: "2027-09-18T19:00:00", label: "Party favours and goodbyes" },
  ],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  cashGifts: [{ id: "lp-cg1", label: "GCash", accountName: "Camille Navarro", accountNumber: "0917 555 0918" }],
  rsvpDeadline: "2027-09-04",
  faqs: [
    { id: "lp-f1", order: 0, question: "Are children welcome?", answer: "Of course! Little princes and princesses are very welcome, with games and treats just for them." },
    { id: "lp-f2", order: 1, question: "Is there parking?", answer: "Yes, free parking at the venue, with attendants from 2:30 PM." },
    { id: "lp-f3", order: 2, question: "Can my little one dress up?", answer: "Please do! Crowns, capes and stars are all part of the magic." },
  ],
  keyPeople: [],
  rsvpTableName: "little_prince_demo_rsvps",
  occasion: "birthday",
  motifColors: ["#a9cbd8", "#efe3c4", "#a8c79a", "#f3cf72"],
  custom: {
    dressCode: "Comfortable and dreamy: soft blues, creams and sage. Little princes are welcome in capes and crowns!",
  },
};
