import type { EventContent } from "../types";

/** Media Noche's sample (gallery card and preview): a made-up family New Year's Eve. */
export const xmasMediaNocheDemo: EventContent = {
  id: "demo-xmas-medianoche",
  slug: "xmas-medianoche-demo",
  hosts: [],
  eventDate: "2026-12-31T21:00:00",
  primaryLocation: { id: "mn-loc", name: "Tita Baby’s house", addressLine: "Marikina City" },
  schedule: [
    { id: "mn-s1", startTime: "2026-12-31T21:00:00", label: "Dinner", description: "" },
    { id: "mn-s2", startTime: "2026-12-31T23:30:00", label: "Fruits on the table, coins in your pocket", description: "" },
    { id: "mn-s3", startTime: "2027-01-01T00:00:00", label: "Countdown, then jump", description: "" },
  ],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  faqs: [
    { id: "mn-f1", question: "Is there parking?", answer: "Street parking only. Come before 9 and you’ll find a spot.", order: 0 },
  ],
  keyPeople: [],
  rsvpTableName: "xmas_medianoche_demo_rsvps",
  occasion: "other",
  custom: { title: "Santos Media Noche", kicker: "2026 → 2027", dressCode: "Polka dots, for luck" },
};
