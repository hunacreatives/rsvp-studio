import type { EventContent } from "../types";

/**
 * Dev preview content for the bespoke Last Save site (Francis at 29). The live site's own content is
 * in the event (supabase/lastsave-template.sql part 2); this only feeds the local preview.
 */
export const lastSaveDemo: EventContent = {
  id: "demo-lastsave",
  slug: "lastsave-demo",
  hosts: [{ id: "ls-h1", name: "Francis" }],
  eventDate: "2026-12-10T17:00:00",
  primaryLocation: { id: "ls-loc", name: "Bloq Residences", addressLine: "Rooftop · Talamban" },
  schedule: [
    { id: "ls-s1", startTime: "2026-12-10T17:00:00", label: "Dinner", description: "Early, so we don’t miss the sunset. Eat a lot. You’ll need the energy." },
    { id: "ls-s2", startTime: "2026-12-10T19:00:00", label: "Games", description: "Controllers come out. Friendships get tested." },
  ],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  faqs: [],
  keyPeople: [],
  rsvpTableName: "lastsave_demo_rsvps",
  occasion: "birthday",
  custom: { milestone: "29", placeLine: "Bloq Residences rooftop" },
};
