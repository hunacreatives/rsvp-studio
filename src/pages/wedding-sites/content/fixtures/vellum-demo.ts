import type { EventContent } from "../types";

/**
 * TEMPLATE DEMO CONTENT for the Vellum template — invented sample data, never a client's,
 * never written into a real event. No photos: the page goes straight from the card to the
 * inserts until a couple adds theirs.
 */
export const vellumDemo: EventContent = {
  id: "demo-vellum",
  slug: "vellum-demo",
  hosts: [
    { id: "vl-h1", name: "Bea Navarro" },
    { id: "vl-h2", name: "Paolo Lim" },
  ],
  eventDate: "2030-01-26T15:30:00",
  story: "We sat at the same long table at a friend’s wedding and argued about dessert all night. Six years on, we’ve settled it, and we’d love you there when we say yes.",
  primaryLocation: { id: "vl-loc", name: "Jardín de Remedios", addressLine: "Silang, Cavite" },
  schedule: [
    { id: "vl-s1", startTime: "2030-01-26T15:30:00", label: "Ceremony", description: "In the garden" },
    { id: "vl-s2", startTime: "2030-01-26T17:00:00", label: "Cocktails on the lawn" },
    { id: "vl-s3", startTime: "2030-01-26T18:30:00", label: "Dinner & dancing" },
  ],
  accommodations: [{ id: "vl-a1", name: "The Cedar House", addressLine: "Silang, Cavite", notes: "Mention our names for the wedding rate." }],
  travelInformation: [{ id: "vl-t1", title: "From Manila", body: "About an hour and a half by car via CAVITEX and the Aguinaldo Highway. A shuttle leaves Makati at 12:30 PM." }],
  galleries: [],
  registryLinks: [],
  faqs: [{ id: "vl-f1", question: "Can I bring a plus one?", answer: "We’ve saved a seat in your name. Kindly reply for the number on your invitation.", order: 0 }],
  keyPeople: [],
  rsvpTableName: "vellum_demo_rsvps",
  occasion: "wedding",
  motifColors: ["#6F87A3", "#C9D3DE", "#E9E3D8"],
  custom: { dressCode: "Garden formal, in soft blues and neutrals." },
};
