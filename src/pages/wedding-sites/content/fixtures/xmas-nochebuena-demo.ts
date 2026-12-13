import type { EventContent } from "../types";

/** The gift table design's sample (gallery card and preview): a made-up family Noche Buena. */
export const xmasNocheBuenaDemo: EventContent = {
  id: "demo-xmas-nochebuena",
  slug: "xmas-nochebuena-demo",
  hosts: [],
  eventDate: "2026-12-24T19:00:00",
  primaryLocation: { id: "xt-loc", name: "Lola’s house", addressLine: "San Juan, Metro Manila" },
  schedule: [
    { id: "xt-s1", startTime: "2026-12-24T19:00:00", label: "Simbang gabi", description: "" },
    { id: "xt-s2", startTime: "2026-12-24T21:00:00", label: "Noche Buena", description: "" },
    { id: "xt-s3", startTime: "2026-12-24T23:30:00", label: "Monito monita reveal", description: "" },
  ],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  faqs: [],
  keyPeople: [],
  rsvpTableName: "xmas_nochebuena_demo_rsvps",
  occasion: "other",
  custom: { title: "Reyes Family Noche Buena", dressCode: "Something red" },
};
