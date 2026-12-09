import type { EventContent } from "../types";

/**
 * TEMPLATE DEMO CONTENT for the Vellum template — invented sample data, never a client's,
 * never written into a real event. Photos are the shared demo stock (one couple, Pexels).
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
  // Stock photos of one couple (Pexels, Pexels licence), shared by the demos: the first is the
  // print under the card, the rest the pile.
  galleries: [
    {
      id: "vl-gal",
      items: [
      {
        id: "vl-g1",
        order: 1,
        image: { id: "vl-img1", masterUrl: "/event-templates/demo/couple-3.webp", width: 1064, height: 1600, alt: "Together on the terrace", focalPoint: { x: 0.5, y: 0.4 }, createdAt: "2026-12-10T00:00:00Z" },
      },
      {
        id: "vl-g2",
        order: 2,
        caption: "Say yes, again",
        image: { id: "vl-img2", masterUrl: "/event-templates/demo/couple-5.webp", width: 1064, height: 1600, alt: "Under the arch", focalPoint: { x: 0.5, y: 0.35 }, createdAt: "2026-12-10T00:00:00Z" },
      },
      {
        id: "vl-g3",
        order: 3,
        image: { id: "vl-img3", masterUrl: "/event-templates/demo/couple-1.webp", width: 1600, height: 1064, alt: "Their vows", focalPoint: { x: 0.5, y: 0.45 }, createdAt: "2026-12-10T00:00:00Z" },
      },
      {
        id: "vl-g4",
        order: 4,
        image: { id: "vl-img4", masterUrl: "/event-templates/demo/couple-7.webp", width: 1064, height: 1600, alt: "The bouquet", focalPoint: { x: 0.5, y: 0.35 }, createdAt: "2026-12-10T00:00:00Z" },
      },
      {
        id: "vl-g5",
        order: 5,
        caption: "Dessert, settled",
        image: { id: "vl-img5", masterUrl: "/event-templates/demo/couple-6.webp", width: 1064, height: 1600, alt: "The cake", focalPoint: { x: 0.5, y: 0.5 }, createdAt: "2026-12-10T00:00:00Z" },
      },
      {
        id: "vl-g6",
        order: 6,
        image: { id: "vl-img6", masterUrl: "/event-templates/demo/couple-2.webp", width: 1064, height: 1600, alt: "Walking out together", focalPoint: { x: 0.5, y: 0.45 }, createdAt: "2026-12-10T00:00:00Z" },
      },
      ],
    },
  ],
  registryLinks: [],
  faqs: [{ id: "vl-f1", question: "Can I bring a plus one?", answer: "We’ve saved a seat in your name. Kindly reply for the number on your invitation.", order: 0 }],
  keyPeople: [],
  rsvpTableName: "vellum_demo_rsvps",
  occasion: "wedding",
  motifColors: ["#6F87A3", "#C9D3DE", "#E9E3D8"],
  custom: { dressCode: "Garden formal, in soft blues and neutrals." },
};
