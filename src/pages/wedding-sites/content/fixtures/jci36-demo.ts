import type { EventContent } from "../types";

/**
 * Dev preview content for the bespoke JCI Zugbuana 36th site. The live site's own content is in the
 * event (supabase/jci36-template.sql part 2); this only feeds the local preview.
 */
export const jci36Demo: EventContent = {
  id: "demo-jci36",
  slug: "jci36-demo",
  hosts: [{ id: "jci-h1", name: "JCI Zugbuana" }],
  eventDate: "2027-01-15T17:00:00",
  primaryLocation: { id: "jci-loc", name: "Casino Español de Cebu", addressLine: "Salon de España Ballroom" },
  schedule: [],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  faqs: [],
  keyPeople: [],
  rsvpTableName: "jci36_demo_rsvps",
  occasion: "other",
  rsvpDeadline: "2027-01-08",
  rsvpQuestions: [
    { id: "chapter", label: "LO Chapter", type: "text", required: true },
    { id: "position", label: "Chapter Position", type: "text", required: true },
    { id: "arrival", label: "Date of Arrival", type: "text", required: true },
    { id: "departure", label: "Date of Departure", type: "text", required: true },
    { id: "hotel", label: "Hotel Staying", type: "text" },
  ],
  custom: {},
};
