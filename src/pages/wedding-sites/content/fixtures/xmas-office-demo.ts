import type { EventContent } from "../types";

/** The Office desk design's sample (gallery card and preview): a made-up office party. */
export const xmasOfficeDemo: EventContent = {
  id: "demo-xmas-office",
  slug: "xmas-office-demo",
  hosts: [],
  eventDate: "2026-12-19T18:00:00",
  primaryLocation: { id: "xd-loc", name: "The office, 12th floor", addressLine: "Ayala Avenue, Makati" },
  schedule: [
    { id: "xd-s1", startTime: "2026-12-19T18:00:00", label: "Dinner", description: "" },
    { id: "xd-s2", startTime: "2026-12-19T19:30:00", label: "Monito monita reveal", description: "" },
    { id: "xd-s3", startTime: "2026-12-19T20:30:00", label: "Raffle", description: "" },
  ],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  faqs: [],
  keyPeople: [],
  rsvpTableName: "xmas_office_demo_rsvps",
  occasion: "other",
  custom: { title: "Marketing Team Christmas Party", dressCode: "Red, green or anything sparkly" },
};
