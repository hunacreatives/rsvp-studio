import type { EventContent } from "../types";

/**
 * TEMPLATE DEMO CONTENT for the Liham template — invented sample data, never a client's,
 * never written into a real event. Photos are the shared demo stock (one couple, Pexels).
 */
export const lihamDemo: EventContent = {
  id: "demo-liham",
  slug: "liham-demo",
  hosts: [
    { id: "lh-h1", name: "Isa Dizon" },
    { id: "lh-h2", name: "Marco Reyes" },
  ],
  eventDate: "2030-02-09T15:00:00",
  story: "We met over a borrowed pen at a friend’s despedida and have been writing each other notes ever since. This is the one we’ve been saving: come and see us say yes.",
  primaryLocation: { id: "lh-loc", name: "Manila Cathedral", addressLine: "Intramuros, Manila" },
  schedule: [
    { id: "lh-s1", startTime: "2030-02-09T15:00:00", label: "Ceremony", description: "Manila Cathedral" },
    { id: "lh-s2", startTime: "2030-02-09T17:30:00", label: "Cocktails", description: "The Manila Hotel" },
    { id: "lh-s3", startTime: "2030-02-09T18:30:00", label: "Dinner & dancing" },
  ],
  accommodations: [{ id: "lh-a1", name: "The Manila Hotel", addressLine: "One Rizal Park, Manila", notes: "Mention our names for the wedding rate." }],
  travelInformation: [{ id: "lh-t1", title: "Parking", body: "Parking is limited inside Intramuros. The Manila Hotel’s lot is a short walk from the cathedral, and a shuttle runs between the two after the ceremony." }],
  // Stock photos of one couple (Pexels, Pexels licence), shared by the demos: the first is the
  // print under the card, the rest the pile.
  galleries: [
    {
      id: "lh-gal",
      items: [
      {
        id: "lh-g1",
        order: 1,
        image: { id: "lh-img1", masterUrl: "/event-templates/demo/couple-3.webp", width: 1064, height: 1600, alt: "Together on the terrace", focalPoint: { x: 0.5, y: 0.4 }, createdAt: "2026-12-10T00:00:00Z" },
      },
      {
        id: "lh-g2",
        order: 2,
        caption: "Say yes, again",
        image: { id: "lh-img2", masterUrl: "/event-templates/demo/couple-5.webp", width: 1064, height: 1600, alt: "Under the arch", focalPoint: { x: 0.5, y: 0.35 }, createdAt: "2026-12-10T00:00:00Z" },
      },
      {
        id: "lh-g3",
        order: 3,
        image: { id: "lh-img3", masterUrl: "/event-templates/demo/couple-1.webp", width: 1600, height: 1064, alt: "Their vows", focalPoint: { x: 0.5, y: 0.45 }, createdAt: "2026-12-10T00:00:00Z" },
      },
      {
        id: "lh-g4",
        order: 4,
        image: { id: "lh-img4", masterUrl: "/event-templates/demo/couple-7.webp", width: 1064, height: 1600, alt: "The bouquet", focalPoint: { x: 0.5, y: 0.35 }, createdAt: "2026-12-10T00:00:00Z" },
      },
      {
        id: "lh-g5",
        order: 5,
        caption: "Dessert, settled",
        image: { id: "lh-img5", masterUrl: "/event-templates/demo/couple-6.webp", width: 1064, height: 1600, alt: "The cake", focalPoint: { x: 0.5, y: 0.5 }, createdAt: "2026-12-10T00:00:00Z" },
      },
      {
        id: "lh-g6",
        order: 6,
        image: { id: "lh-img6", masterUrl: "/event-templates/demo/couple-2.webp", width: 1064, height: 1600, alt: "Walking out together", focalPoint: { x: 0.5, y: 0.45 }, createdAt: "2026-12-10T00:00:00Z" },
      },
      ],
    },
  ],
  registryLinks: [],
  faqs: [{ id: "lh-f1", question: "Can I bring a plus one?", answer: "We’ve saved a seat in your name. Kindly reply for the number on your invitation.", order: 0 }],
  keyPeople: [],
  rsvpTableName: "liham_demo_rsvps",
  occasion: "wedding",
  motifColors: ["#7A1F2B", "#E8D9C4", "#F5EFE4"],
  custom: { dressCode: "Formal, in cream, ivory and deep red.", reception: "Reception to follow" },
};
