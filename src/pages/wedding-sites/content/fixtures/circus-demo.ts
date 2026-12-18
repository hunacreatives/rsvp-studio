import type { EventContent } from "../types";

/**
 * TEMPLATE DEMO CONTENT for Circus: invented sample data, never a client's. A first birthday at
 * Museo Pambata, the children's museum in Ermita, Manila (a real place that hosts kids' parties;
 * nothing here claims anything of it beyond its name and address). June 14, 2027: the opening
 * ticket's number, 61427, is the date, short. No photos of people: the star-of-the-show frame shows the
 * design's own big top until one is added. The parents' note is the design's sample.
 */
export const circusDemo: EventContent = {
  id: "demo-circus",
  slug: "circus-demo",
  hosts: [{ id: "ck-h1", name: "Andrew Dela Cruz" }],
  eventDate: "2027-06-14T15:00:00",
  primaryLocation: { id: "ck-loc", name: "Museo Pambata", addressLine: "Roxas Boulevard corner South Drive, Ermita, Manila" },
  schedule: [
    { id: "ck-s1", startTime: "2027-06-14T15:00:00", label: "The gates open", description: "Popcorn, cotton candy and the photo booth" },
    { id: "ck-s2", startTime: "2027-06-14T15:30:00", label: "The magic show", description: "For the little ones (and the young at heart)" },
    { id: "ck-s3", startTime: "2027-06-14T16:15:00", label: "Carnival games and face painting" },
    { id: "ck-s4", startTime: "2027-06-14T17:00:00", label: "The cake and a birthday song" },
    { id: "ck-s5", startTime: "2027-06-14T17:30:00", label: "Dinner under the big top" },
    { id: "ck-s6", startTime: "2027-06-14T18:30:00", endTime: "2027-06-14T19:00:00", label: "Party favours and goodbyes" },
  ],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  cashGifts: [{ id: "ck-cg1", label: "GCash", accountName: "Kathryna Go", accountNumber: "0917 555 0918" }],
  rsvpDeadline: "2027-05-31",
  faqs: [
    { id: "ck-f1", order: 0, question: "Are children welcome?", answer: "Of course! It’s a circus, after all: there are games, treats and a magic show just for them." },
    { id: "ck-f2", order: 1, question: "What time should we arrive?", answer: "The gates open at 3:00 PM and the magic show starts at 3:30, so come a little early to settle in." },
    { id: "ck-f3", order: 2, question: "Can my little one come in costume?", answer: "Please do! Ringmasters, lion tamers and clowns are all welcome under the big top." },
  ],
  keyPeople: [],
  rsvpTableName: "circus_demo_rsvps",
  occasion: "birthday",
  motifColors: ["#c4453a", "#e0ab48", "#8fb0c9", "#7fa898"],
  custom: {
    dressCode: "Circus casual! Stripes, polka dots and a splash of red, mustard or blue. Little ones are welcome in costume.",
  },
};
