import type { ChainLink, Group, Mine, MyInvite, Opened, Status } from "./api";

// Dev-only sample data: /bunot/preview, /tools/bunot/preview (and /party, ?kind=…),
// /tools/bunot/new?preview. Lets the screens be checked without the database.

export const previewing = () => import.meta.env.DEV && /\/preview(\/|$)|[?&]preview/.test(window.location.pathname + window.location.search);
const kindParam = () => (new URLSearchParams(window.location.search).get("kind") as Group["kind"] | null) ?? "weekly";

const day = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const NAMES = ["Ana Reyes", "Ben Cruz", "Cris Santos", "Dina Lim", "Eli Navarro", "Fe Bautista", "Gio Tan", "Hana Villanueva", "Iggy Ramos", "Joy Castillo"];

export const demoGroup = (): Group => ({
  id: "preview",
  code: "preview",
  kind: kindParam(),
  join_mode: "list",
  event_id: null,
  name: "Marketing Team Christmas Party",
  party_date: day(14),
  venue: "The office, 12th floor",
  budget: 500,
  weekly_budget: 100,
  note: "Wrap it and put a name tag on it. No regifting from last year.",
  themes: [
    { date: day(-1), theme: "Something sweet" },
    { date: day(6), theme: "Something soft" },
    { date: day(13), theme: "Something that starts with their initial" },
  ],
  steals_max: 3,
  draw_on: null,
  open_link: true,
  drawn_at: new Date().toISOString(),
  revealed_at: null,
  updated_at: new Date().toISOString(),
});

export const demoOpened = (): Opened => {
  const g = demoGroup();
  // ?mode=rsvp: an RSVP exchange's paper link (only people who have set a PIN)
  if (new URLSearchParams(window.location.search).get("mode") === "rsvp")
    return { ...g, join_mode: "rsvp", drawn: true, pin_only: true, people: NAMES.filter((_, i) => i % 3 === 0).map((name) => ({ id: `p${NAMES.indexOf(name)}`, name, taken: true })) };
  return { ...g, drawn: true, people: NAMES.map((name, i) => ({ id: `p${i}`, name, taken: i % 3 === 0 })) };
};

export const demoMine = (first: boolean): Mine => {
  const g = demoGroup();
  return {
    ...g,
    drawn: true,
    me: { id: "p1", name: "Ben Cruz", wishes: ["A big mug for my desk"], first_time: first, pick_changed_at: null },
    pick: { name: "Dina Lim", wishes: ["Anything matcha", { t: "A small desk plant", u: "https://shopee.ph/product/desk-plant", p: "/instagram/post-01.jpg" }, "Socks, size M"] },
  };
};

// ?state=empty (nobody yet) | ready (4 in, not drawn): the organizer's earlier screens
const stateParam = () => new URLSearchParams(window.location.search).get("state");
export const demoStatus = (): Status => {
  const g = demoGroup();
  const st = stateParam();
  if (st === "empty" || st === "ready")
    return { id: g.id, code: g.code, kind: g.kind, join_mode: g.join_mode, event_id: null, open_link: true, drawn: false, revealed: false, draw_on: null,
      people: (st === "empty" ? [] : NAMES.slice(0, 4)).map((name, i) => ({ id: `p${i}`, name, pair: null, by_rsvp: true, left: false, looked: false, seen: false, flagged: false, wished: false, in_draw: false, token: null })) };
  return {
    id: g.id,
    code: g.code,
    kind: g.kind,
    join_mode: g.join_mode,
    event_id: null,
    open_link: true,
    drawn: true,
    revealed: false,
    draw_on: null,
    people: NAMES.map((name, i) => ({ id: `p${i}`, name, pair: i < 2 ? "p1" : null, by_rsvp: false, left: false, looked: i % 3 !== 2, seen: i % 3 !== 2, flagged: i === 4, wished: i % 2 === 0, in_draw: true, token: i % 3 === 2 ? "previewtokenpreviewtoken" : null })),
  };
};

export const demoChains = (): ChainLink[][] => {
  const order = [...NAMES];
  return [order.map((giver, i) => ({ giver, receiver: order[(i + 1) % order.length], wishes: [] }))];
};

/** Invites the host already made (the picker's "Your invites"). */
export const demoInvites = (): MyInvite[] => [
  { eventId: "preview-1", name: "Acme Year-End Party", date: day(14), venue: "Function Room B", slug: "acme-year-end", live: true, templateId: "xmas-stage", groupId: null, groupName: null },
  { eventId: "preview-2", name: "Reyes Family Noche Buena", date: day(18), venue: null, slug: "reyes-noche-buena", live: false, templateId: "xmas-nochebuena", groupId: null, groupName: null },
];
