// The sections a host can move on Whimsical Retro's page (siteEdit().section keys), in the design's order.
// `vis`: the SectionVisibility keys that show it (the key itself when left out).
export const SQ_SECTIONS: { key: string; label: string; vis?: string[] }[] = [
  { key: "hostIntro", label: "Our Story" },
  { key: "venue", label: "When & Where" },
  { key: "schedule", label: "The Day" },
  { key: "dress", label: "What to Wear" },
  { key: "entourage", label: "Entourage" },
  { key: "stay", label: "Stay & Travel", vis: ["accommodations", "travelInformation"] },
  { key: "gallery", label: "Photos" },
  { key: "registry", label: "Gifts" },
  { key: "faqs", label: "Questions" },
];
