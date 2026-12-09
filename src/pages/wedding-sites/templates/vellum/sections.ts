// The sections a host can move on Vellum's page (siteEdit().section keys), in the design's order.
// `vis`: the SectionVisibility keys that show it (the key itself when left out).
export const VL_SECTIONS: { key: string; label: string; vis?: string[] }[] = [
  { key: "hostIntro", label: "Our Story" },
  { key: "gallery", label: "Photos" },
  { key: "schedule", label: "The Day" },
  { key: "dress", label: "What to Wear" },
  { key: "entourage", label: "Entourage" },
  { key: "stay", label: "Getting There & Where to Stay", vis: ["travelInformation", "accommodations"] },
  { key: "registry", label: "Gifts" },
  { key: "faqs", label: "Good to Know" },
];
