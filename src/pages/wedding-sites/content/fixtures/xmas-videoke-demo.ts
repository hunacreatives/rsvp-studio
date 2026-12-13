import type { EventContent } from "../types";

/** Videoke night's sample (gallery card and preview): a made-up office team party. */
export const xmasVideokeDemo: EventContent = {
  id: "demo-xmas-videoke",
  slug: "xmas-videoke-demo",
  hosts: [],
  eventDate: "2026-12-18T19:00:00",
  primaryLocation: { id: "vk-loc", name: "Unit 4B, Sunrise Tower", addressLine: "Ortigas Center, Pasig" },
  schedule: [
    { id: "vk-s1", startTime: "2026-12-18T19:00:00", label: "Dinner, pancit and lechon kawali", description: "" },
    { id: "vk-s2", startTime: "2026-12-18T20:30:00", label: "Videoke, one song each", description: "" },
    { id: "vk-s3", startTime: "2026-12-18T22:00:00", label: "Monito monita reveal", description: "" },
  ],
  accommodations: [],
  travelInformation: [],
  galleries: [],
  registryLinks: [],
  faqs: [{ id: "vk-f1", order: 0, question: "Do I have to sing?", answer: "No. But the machine gives everyone a score, so you might want to." }],
  keyPeople: [],
  rsvpTableName: "xmas_videoke_demo_rsvps",
  occasion: "other",
  custom: { title: "Sales Team Christmas Videoke", dressCode: "Something that sparkles" },
};
