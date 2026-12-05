import type { EventContent } from "../types";

/** The Raffle night design's sample (gallery card and preview): a made-up company year-end party. */
export const xmasRaffleDemo: EventContent = {
  id: "demo-xmas-raffle",
  slug: "xmas-raffle-demo",
  hosts: [],
  eventDate: "2026-12-19T18:00:00",
  primaryLocation: { id: "xr-loc", name: "The Grand Ballroom", addressLine: "Cebu City" },
  schedule: [
    { id: "xr-s1", startTime: "2026-12-19T18:00:00", label: "Dinner", description: "" },
    { id: "xr-s2", startTime: "2026-12-19T19:30:00", label: "Awards", description: "" },
    { id: "xr-s3", startTime: "2026-12-19T20:30:00", label: "The grand raffle", description: "" },
  ],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  faqs: [],
  keyPeople: [],
  rsvpTableName: "xmas_raffle_demo_rsvps",
  occasion: "other",
  custom: { title: "Acme Year-End Party", dressCode: "Black and gold" },
};
