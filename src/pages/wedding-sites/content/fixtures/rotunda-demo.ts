import type { EventContent } from "../types";

/**
 * TEMPLATE DEMO CONTENT for Rotunda: invented sample data, never a client's. A garden wedding
 * at an invented venue in Tagaytay. No photos: the design is a painting.
 */
export const rotundaDemo: EventContent = {
  id: "demo-rotunda",
  slug: "rotunda-demo",
  hosts: [
    { id: "rt-h1", name: "Andrea Isabel Reyes" },
    { id: "rt-h2", name: "Miguel Antonio Santos" },
  ],
  eventDate: "2027-05-15T16:00:00",
  primaryLocation: { id: "rt-loc", name: "Casa Verde Gardens", addressLine: "Calamba Road, Tagaytay City, Cavite" },
  schedule: [],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  rsvpDeadline: "2027-04-16",
  faqs: [],
  keyPeople: [],
  rsvpTableName: "rotunda_demo_rsvps",
  occasion: "wedding",
  custom: { town: "Tagaytay" },
};
