import type { BunotDetail, MesaDetail, ToolUsage } from "./studioApi";

// Studio → Projects → Bunot / Mesa in the dev demo (?demo): made-up rows, so the tabs can be seen without the live database.
const o = (email: string, name: string, at: string) => ({ owner_id: email, email, owner_name: name, created_at: at, updated_at: at });

export const DEMO_TOOLS: ToolUsage = {
  bunot: [
    { ...o("jonathan@example.com", "Jonathan Cruz", "2026-12-02T09:00:00Z"), id: "b1", name: "FS X Obra Christmas Party", kind: "weekly", join_mode: "rsvp", people: 18, opened: 0, drawn: false, party_date: "2026-12-18", draw_on: "2026-12-14", invite_slug: "fsxobra" },
    { ...o("ana@example.com", "Ana Reyes", "2026-11-28T09:00:00Z"), id: "b2", name: "Reyes Family Exchange", kind: "once", join_mode: "list", people: 12, opened: 9, drawn: true, party_date: "2026-12-24", draw_on: null, invite_slug: null },
    { ...o("ana@example.com", "Ana Reyes", "2026-11-20T09:00:00Z"), id: "b3", name: "Barkada white elephant", kind: "steal", join_mode: "list", people: 8, opened: 0, drawn: false, party_date: "2026-12-27", draw_on: null, invite_slug: null },
  ],
  mesa: [
    { ...o("bea@example.com", "Bea Santos", "2026-11-30T09:00:00Z"), id: "m1", title: "Santos–Lim Wedding", kind: "wedding", guests: 9, seated: 7, tables: 3, shared: true, site_slug: "santoslim" },
    { ...o("carla@example.com", "Carla Uy", "2026-11-15T09:00:00Z"), id: "m2", title: "Carla’s debut", kind: "debut", guests: 0, seated: 0, tables: 0, shared: false, site_slug: null },
  ],
};

export const DEMO_BUNOT: BunotDetail = {
  code: "FSXOBRA1", open_link: true, venue: "Obra office, Cebu", budget: 500, weekly_budget: 100, note: "Wrap it, label it, leave it on their desk before 10.", revealed_at: null, drawn_at: null,
  themes: [
    { date: "2026-12-07", theme: "Something sweet" },
    { date: "2026-12-14", theme: "Something soft" },
  ],
  people: [
    { name: "Jonathan Cruz", pair: false, by_rsvp: true, left: false, email: "jonathan@example.com", joined_at: "2026-12-02T09:00:00Z", opened_at: null, flagged: false, wishlist: true, wishes: ["Coffee beans", "A good pen"], drew: "Ana & Ben" },
    { name: "Ana & Ben", pair: true, by_rsvp: false, left: false, email: null, joined_at: "2026-12-03T09:00:00Z", opened_at: "2026-12-04T09:00:00Z", flagged: false, wishlist: false, wishes: [], drew: "Jonathan Cruz" },
    { name: "Dina Lim", pair: false, by_rsvp: true, left: true, email: "dina@example.com", joined_at: "2026-12-03T09:00:00Z", opened_at: null, flagged: true, wishlist: false, wishes: [], drew: null },
  ],
};

export const DEMO_MESA: MesaDetail = {
  share_token: "demo",
  tables: [
    { id: "t1", label: "Head table", seats: 4, shape: "head" },
    { id: "t2", label: "Table 1", seats: 8, shape: "round" },
    { id: "t3", label: "Table 2", seats: 8, shape: "round" },
  ],
  groups: [{ id: "g1", name: "Bride’s family" }],
  guests: [
    { id: "a", name: "Bea Santos", groupId: null, tableId: "t1", seat: 0, reply: "yes" },
    { id: "b", name: "Marco Lim", groupId: null, tableId: "t1", seat: 1, reply: "yes" },
    { id: "c", name: "Lola Nena", groupId: "g1", tableId: "t2", seat: 0, tags: ["senior"], meal: "Fish", reply: "yes" },
    { id: "d", name: "Tito Ramon", groupId: "g1", tableId: "t2", seat: 1, meal: "Beef", reply: "yes" },
    { id: "e", name: "Kaye Ong", groupId: null, tableId: "t2", seat: 2, meal: "Beef", reply: "yes" },
    { id: "f", name: "Paolo Ong", groupId: null, tableId: "t2", seat: 3, reply: "no" },
    { id: "g", name: "Rica Tan", groupId: null, tableId: "t3", seat: 0, reply: "pending" },
    { id: "h", name: "Jun Dela Cruz", groupId: null, tableId: null, seat: null, reply: "pending" },
    { id: "i", name: "Mia Dela Cruz", groupId: null, tableId: null, seat: null, tags: ["kid"], reply: "pending" },
  ],
};

/** Studio → Projects → 2027 quiz, demo numbers (dev only). */
export const DEMO_QUIZ: import("./studioApi").QuizUsage = {
  totals: { open: 1840, open_friend: 412, start: 1610, finish: 1204, sent: 187, video: 143, photo: 88, match: 902, us: 211 },
  emails: 96,
  on_map: 744,
  days: [["2026-12-28", 420, 214], ["2026-12-29", 512, 260], ["2026-12-30", 398, 205], ["2026-12-31", 640, 371], ["2027-01-01", 282, 154]].map(([day, opened, finished]) => ({ day: String(day), opened: Number(opened), finished: Number(finished) })),
  countries: [["PH", 402], ["US", 121], ["CA", 64], ["AE", 58], ["SG", 41], ["AU", 33], ["GB", 25]].map(([country, n]) => ({ country: String(country), n: Number(n) })),
  characters: [["Gardener", 61], ["Traveler", 55], ["Runner", 52], ["Rich One", 44], ["Calm One", 38], ["One Who Says No", 31]].map(([name, n]) => ({ name: String(name), n: Number(n) })),
};

export const DEMO_WAITING: import("./studioApi").QuizWaiting = {
  count: 3,
  people: [
    { email: "mia.delacruz@example.com", created_at: new Date(Date.now() - 40 * 60_000).toISOString() },
    { email: "paolo.reyes@example.com", created_at: new Date(Date.now() - 5 * 3_600_000).toISOString() },
    { email: "a.very.long.address.for.the.small.screen@example.com", created_at: new Date(Date.now() - 26 * 3_600_000).toISOString() },
  ],
};
