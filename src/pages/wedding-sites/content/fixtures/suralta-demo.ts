import type { EventContent } from "../types";

/** Local preview content for the bespoke Suralta year-end invite (the live one is set by supabase/suralta-template.sql). */
export const suraltaDemo: EventContent = {
  id: "demo-suralta",
  slug: "suralta-demo",
  hosts: [{ id: "su-h1", name: "Jaime Suralta Sr." }],
  eventDate: "2026-12-29T10:30:00",
  primaryLocation: { id: "su-loc", name: "PIT Gymnasium", addressLine: "Palompon Institute of Technology, Palompon, Leyte", mapUrl: "https://www.google.com/maps/dir/?api=1&destination=11.0533557,124.3880326" },
  schedule: [],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  faqs: [],
  keyPeople: [],
  rsvpTableName: "suralta_demo_rsvps",
  occasion: "other",
  rsvpDeadline: "2026-12-28",
  custom: {},
};
