// The sections a host can move on Liham's letter (siteEdit().section keys), in the design's order;
// each is one more page of the letter. `vis`: the SectionVisibility keys that show it.
export const LH_SECTIONS: { key: string; label: string; vis?: string[] }[] = [
  { key: "hostIntro", label: "Our Story" },
  { key: "schedule", label: "The Day" },
  { key: "dress", label: "What to Wear" },
  { key: "entourage", label: "Entourage" },
  { key: "stay", label: "Getting There & Where to Stay", vis: ["travelInformation", "accommodations"] },
  { key: "registry", label: "Gifts" },
  { key: "faqs", label: "Good to Know" },
  { key: "gallery", label: "Photos" },
];
