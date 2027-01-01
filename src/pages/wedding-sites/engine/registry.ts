import type { ComponentType } from "react";
import type { EventContent } from "../content/types";
import type { BaseTemplateSettings } from "../presentation/types";
import { editorialFormalTemplateDefinition } from "../templates/editorial-formal";
import { modernMinimalTemplateDefinition } from "../templates/modern-minimal";
import { botanicalTemplateDefinition } from "../templates/botanical";
import { scrapbookTemplateDefinition } from "../templates/scrapbook";
import { cinematicTemplateDefinition } from "../templates/cinematic";
import { pickleballTemplateDefinition } from "../templates/pickleball";
import { debutTemplateDefinition } from "../templates/debut";
import { loveLetterTemplateDefinition } from "../templates/love-letter";
import { promenadeTemplateDefinition } from "../templates/promenade";
import { openPlayTemplateDefinition } from "../templates/open-play";
import { capizTemplateDefinition } from "../templates/capiz";
import { caladoTemplateDefinition } from "../templates/calado";
import { underGlassTemplateDefinition } from "../templates/under-glass";
import { rivieraTemplateDefinition } from "../templates/riviera";
import { poolsideTemplateDefinition } from "../templates/poolside";
import { freediveTemplateDefinition } from "../templates/freedive";
import { summitTemplateDefinition } from "../templates/summit";
import { safariTemplateDefinition } from "../templates/safari";
import { levelUpTemplateDefinition } from "../templates/levelup";
import { lastSaveTemplateDefinition } from "../templates/lastsave";
import { jci36TemplateDefinition } from "../templates/jci36";
import { suraltaTemplateDefinition } from "../templates/suralta";
import { xmasDeskTemplateDefinition } from "../templates/xmas-desk";
import { xmasTableTemplateDefinition } from "../templates/xmas-table";
import { xmasRaffleTemplateDefinition } from "../templates/xmas-raffle";
import { xmasMediaNocheTemplateDefinition } from "../templates/xmas-medianoche";
import { xmasOfficeTemplateDefinition } from "../templates/xmas-office";
import { xmasNocheBuenaTemplateDefinition } from "../templates/xmas-nochebuena";
import { xmasStageTemplateDefinition } from "../templates/xmas-stage";
import { xmasVideokeTemplateDefinition } from "../templates/xmas-videoke";
import { pixelQuestTemplateDefinition } from "../templates/pixel-quest";
import { rallyTemplateDefinition } from "../templates/rally";
import { paddlecaseTemplateDefinition } from "../templates/paddlecase";
import { flatlayTemplateDefinition } from "../templates/flatlay";
import { simbahanTemplateDefinition } from "../templates/simbahan";
import { letterpressTemplateDefinition } from "../templates/letterpress";
import { inkvowsTemplateDefinition } from "../templates/inkvows";
import { sprinklesTemplateDefinition } from "../templates/sprinkles";
import { tinghunRiceTemplateDefinition } from "../templates/tinghun-rice";
import { debutIssueTemplateDefinition } from "../templates/debut-issue";
import { tinghunLacquerTemplateDefinition } from "../templates/tinghun-lacquer";
import { tinghunPorcelainTemplateDefinition } from "../templates/tinghun-porcelain";
import { castleTemplateDefinition } from "../templates/castle";
import { rotundaTemplateDefinition } from "../templates/rotunda";
import { vellumTemplateDefinition } from "../templates/vellum";
import { lihamTemplateDefinition } from "../templates/liham";
import { whimsicalRetroTemplateDefinition } from "../templates/whimsical-retro";
import { littlePrinceTemplateDefinition } from "../templates/little-prince";
import { circusTemplateDefinition } from "../templates/circus";
import { underTheSeaTemplateDefinition } from "../templates/under-the-sea";
import { intoTheWildTemplateDefinition } from "../templates/into-the-wild";

// Template contract + registry.
//
// Deliberately a single hand-built object literal, not a filesystem
// auto-discovery/plugin loader — see docs/template-builder-decisions.md.
// New templates are registered here explicitly, one line each, mirroring
// the existing flat route-array idiom in src/router/config.tsx.

export interface TemplateProps<S extends BaseTemplateSettings = BaseTemplateSettings> {
  content: EventContent;
  settings: S;
  /**
   * True only inside the builder's live preview. Templates may use it to
   * show editor-only affordances — an "add your story" hint, an empty
   * photo frame — so a half-filled draft still reads as a designed page
   * instead of collapsing to almost nothing. These MUST never render on
   * the published site, which does not pass this flag.
   */
  editorPreview?: boolean;
  /**
   * True only on the published page (/invite/:slug) — the one place a
   * full-screen opening animation or timed reveal may play. Gallery cards
   * and the builder render the finished, resting state instead.
   */
  live?: boolean;
  /**
   * True only on the full-page design preview (/build/preview/:id), where a
   * couple browses the sample: a template may play its opening there, but it
   * must not fetch live data (that stays behind `live`).
   */
  demo?: boolean;
  /**
   * True only on the gallery card (/build): the card is a fixed 4:3 frame, so a template
   * whose first screen is sized to the browser window can size it to the card instead.
   */
  gallery?: boolean;
}

export type TemplateArchetype =
  | "editorial"
  | "formal-stationery"
  | "botanical"
  | "modern-minimal"
  | "scrapbook"
  | "cinematic"
  /** Templates uploaded through Studio → Templates (spec + runtime). */
  | "uploaded";

export interface TemplateDefinition<S extends BaseTemplateSettings = BaseTemplateSettings> {
  id: string;
  label: string;
  archetype: TemplateArchetype;
  previewThumbnailUrl: string;
  component: ComponentType<TemplateProps<S>>;
  defaultSettings: S;
  /**
   * Future free/paid template tiers — see docs/template-builder-decisions.md.
   * No billing exists yet, so this is purely declarative today (every
   * template should set it explicitly; nothing reads/enforces it yet).
   * Optional only so it doesn't force a change everywhere the instant
   * it's added — but new templates should always set it.
   */
  tier?: "free" | "premium";
  /**
   * The kinds of event this design is for (events.event_type: wedding, birthday, …), from
   * templates.event_types (Studio → Templates). Empty or missing: any event.
   */
  occasions?: string[];
  /**
   * What the design is about, in the words people search /build for ("pickleball", "yacht",
   * "church", "gaming"). The label and event words are searched too; these cover the theme.
   */
  keywords?: string[];
  /**
   * A still of the design's first screen for the gallery cards (/build and the account
   * picker), made by scripts/template-cards.mjs. Without it the card renders the template
   * live, which is heavy with many cards on one page.
   */
  cardImage?: string;
  /** False for a design no longer offered (it still renders existing sites). Only matters when
   *  the database catalog can't load; otherwise templates.status decides. */
  offered?: boolean;
  /** A semi-custom design the studio sets up for each client. It belongs on /collections, so it's
   *  never in the self-serve gallery (Build your website), whatever its catalog row says. */
  semiCustom?: boolean;
  /**
   * Sample content used wherever the template is shown as a SAMPLE
   * rather than as someone's event — the gallery card, the dev harness.
   * Never written into a real event and never merged into client
   * content; a template without it falls back to a schematic mockup.
   */
  demoContent?: EventContent;
  /**
   * The standard editor sections this design actually shows. The builder
   * hides the rest, so a host never fills in something that won't appear.
   * Missing = every section (the general-purpose templates).
   */
  uses?: StandardSection[];
  /**
   * The page width the gallery card lays the design out at (default 1100). A design whose
   * first screen is taller than the card (Pickleball's invitation) sets it wider, so the
   * whole thing fits instead of being cut off.
   */
  galleryWidth?: number;
  /** How many gallery photos the design shows (the builder says so). */
  galleryLimit?: number;
  /** The design turns photos over to show their back: the builder asks what's written there,
   *  and that captions start with the year. "description": the photos open large, with this under
   *  the caption (Circus, Little Prince), so the builder asks for a description. */
  photoBacks?: boolean | "description";
  /** What this design calls the "story" (e.g. "Invitation message"). */
  storyLabel?: string;
  storyHint?: string;
  /**
   * Fields only this design has — a headline, a dress code, a favorite
   * song… Answers are stored in content.custom[key] and edited in the
   * builder's "<template> details" section.
   */
  customFields?: CustomField[];
  /**
   * The sections a host can switch off for this design, in page order: standard keys
   * (SectionVisibility, e.g. "schedule", "registry") and the design's own (e.g. "bring").
   * Drives the "Show on website" switches in the editor and Look & Feel's list.
   * Missing = Look & Feel's general list.
   */
  hideable?: { key: string; label: string }[];
  /** False for a design with no entourage or motif colours on the page: the builder leaves out
   *  the "Entourage & motif" group. */
  entourage?: false;
  /** False for a design named by its own title field (the Christmas parties): the builder's first
   *  group is "The party" (that field and its neighbours), with no names to add and no "Add your
   *  names" step. */
  names?: false;
  /** False for a design whose schedule shows only each item's name and time: the builder leaves
   *  out the item's "Details" box (it would go nowhere). */
  scheduleDetails?: false;
  /** True when the design leans on the start time (cover, notes, "Doors at"): the builder's
   *  "Date & venue" step asks for it too. */
  askTime?: true;
  /** False for a design whose reply has no "how many are coming": the builder leaves out
   *  Plus-ones ("Ask for everyone's names"), which would do nothing there. */
  plusOnes?: false;
  /**
   * Sections the host can move on the page, in the design's own order. `key` is what the
   * design marks with siteEdit().section; `vis` the SectionVisibility keys that show it (the
   * key itself when left out). Designs without it can't be reordered.
   */
  sections?: { key: string; label: string; vis?: string[] }[];
}

export type StandardSection = "story" | "dateVenue" | "schedule" | "accommodations" | "travel" | "gallery" | "keyPeople" | "registry" | "faqs";

export interface CustomField {
  /** Stable storage key (content.custom[key]). Reuse a key across templates to share the answer. */
  key: string;
  label: string;
  hint?: string;
  /** Shown faded in the empty field. */
  placeholder?: string;
  multiline?: boolean;
  maxLength?: number;
  /** A fixed choice instead of free text: shown as a dropdown; the first option is the default. */
  options?: { value: string; label: string }[];
  /** The design's own section this field belongs to (a key in `hideable`): the editor groups
   *  these fields under that section's name with its "Show on website" switch. */
  section?: string;
}

// `any` here is the one intentional escape hatch: the registry is
// necessarily heterogeneous (each template can have its own settings
// shape extending BaseTemplateSettings), and callers narrow via the
// specific TemplateDefinition they look up, not via this map's type.
export const templateRegistry: Record<string, TemplateDefinition<any>> = {
  "editorial-formal": editorialFormalTemplateDefinition,
  "modern-minimal": modernMinimalTemplateDefinition,
  botanical: botanicalTemplateDefinition,
  scrapbook: scrapbookTemplateDefinition,
  cinematic: cinematicTemplateDefinition,
  pickleball: pickleballTemplateDefinition,
  debut: debutTemplateDefinition,
  "love-letter": loveLetterTemplateDefinition,
  promenade: promenadeTemplateDefinition,
  "open-play": openPlayTemplateDefinition,
  capiz: capizTemplateDefinition,
  calado: caladoTemplateDefinition,
  "under-glass": underGlassTemplateDefinition,
  riviera: rivieraTemplateDefinition,
  poolside: poolsideTemplateDefinition,
  freedive: freediveTemplateDefinition,
  summit: summitTemplateDefinition,
  safari: safariTemplateDefinition,
  levelup: levelUpTemplateDefinition,
  // bespoke (Francis at 29): hidden, one event only
  lastsave: lastSaveTemplateDefinition,
  // bespoke (JCI Zugbuana 36th Induction): hidden, one event only
  jci36: jci36TemplateDefinition,
  // bespoke (Suralta year-end party and retirement, Dec 29 2026): hidden, one event only
  suralta: suraltaTemplateDefinition,
  // Christmas party invites (Dec 2026), offered by Bunot after an exchange is set up
  "xmas-desk": xmasDeskTemplateDefinition,
  "xmas-table": xmasTableTemplateDefinition,
  "xmas-raffle": xmasRaffleTemplateDefinition,
  "xmas-medianoche": xmasMediaNocheTemplateDefinition,
  "xmas-office": xmasOfficeTemplateDefinition,
  "xmas-nochebuena": xmasNocheBuenaTemplateDefinition,
  "xmas-stage": xmasStageTemplateDefinition,
  "xmas-videoke": xmasVideokeTemplateDefinition,
  "pixel-quest": pixelQuestTemplateDefinition,
  rally: rallyTemplateDefinition,
  paddlecase: paddlecaseTemplateDefinition,
  flatlay: flatlayTemplateDefinition,
  simbahan: simbahanTemplateDefinition,
  letterpress: letterpressTemplateDefinition,
  inkvows: inkvowsTemplateDefinition,
  sprinkles: sprinklesTemplateDefinition,
  "tinghun-rice": tinghunRiceTemplateDefinition,
  "tinghun-lacquer": tinghunLacquerTemplateDefinition,
  "tinghun-porcelain": tinghunPorcelainTemplateDefinition,
  "debut-issue": debutIssueTemplateDefinition,
  castle: castleTemplateDefinition,
  rotunda: rotundaTemplateDefinition,
  vellum: vellumTemplateDefinition,
  liham: lihamTemplateDefinition,
  "whimsical-retro": whimsicalRetroTemplateDefinition,
  // semi-custom (the studio sets it up for a client): hidden from the self-serve gallery
  "little-prince": littlePrinceTemplateDefinition,
  // semi-custom (the studio sets it up for a client): hidden from the self-serve gallery
  circus: circusTemplateDefinition,
  // semi-custom (the studio sets it up for a client): hidden from the self-serve gallery
  "under-the-sea": underTheSeaTemplateDefinition,
  // semi-custom (the studio sets it up for a client): hidden from the self-serve gallery
  "into-the-wild": intoTheWildTemplateDefinition,
};

// ---------------------------------------------------------------------------
// Runtime catalog. Uploaded templates (Studio → Templates) live in the
// database, not in code: engine/catalog.ts loads them and registers them
// here next to the hand-coded ones above. The `templates` table also holds
// gallery order, tier and visibility for EVERY template (code ones too).

export interface CatalogEntry {
  id: string;
  label: string;
  kind: "code" | "spec";
  tier: "free" | "premium";
  status: "draft" | "listed" | "hidden" | "retired";
  sort: number;
  currentVersionId: string | null;
  thumbnailUrl: string | null;
  eventTypes: string[];
  /** when the design was added (ISO), for the gallery's Newest */
  createdAt: string;
}

const runtimeTemplates: Record<string, TemplateDefinition<any>> = {};
let catalog: Record<string, CatalogEntry> | null = null;
let version = 0;
const listeners = new Set<() => void>();
const notify = () => {
  version += 1;
  listeners.forEach((l) => l());
};

export function subscribeTemplates(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const templatesVersion = () => version;

/** Called by engine/catalog.ts once the database catalog has loaded. */
export function setTemplateCatalog(entries: CatalogEntry[] | null, specDefinitions: TemplateDefinition[]) {
  catalog = entries ? Object.fromEntries(entries.map((e) => [e.id, e])) : null;
  for (const def of specDefinitions) runtimeTemplates[def.id] = def;
  notify();
}

/** Register one spec template outside the catalog (e.g. a public page's pinned version). */
export function registerTemplate(def: TemplateDefinition) {
  if (runtimeTemplates[def.id] === def) return;
  runtimeTemplates[def.id] = def;
  notify();
}

export function getCatalogEntry(templateId: string): CatalogEntry | undefined {
  return catalog?.[templateId];
}

export function getTemplateDefinition(templateId: string): TemplateDefinition | undefined {
  const def = runtimeTemplates[templateId] ?? templateRegistry[templateId];
  const entry = catalog?.[templateId];
  // The catalog row is the source of truth for label, tier and the events it's for.
  return def && entry ? { ...def, label: entry.label, tier: entry.tier, occasions: entry.eventTypes } : def;
}

/** Whether a design can be used for this kind of event (none set on the design: any event). */
export function templateFitsEvent(template: Pick<TemplateDefinition, "occasions">, eventType: string | null | undefined): boolean {
  const o = template.occasions ?? [];
  return !eventType || o.length === 0 || o.includes(eventType);
}

/** Whether a design can be started now (it's in the gallery). Designs no longer offered still render the sites
 *  already made with them. */
export const isOffered = (id: string | undefined) => !!id && listTemplateDefinitions().some((d) => d.id === id);

/** Studio's design picker: every design in the catalog that still renders (listed first, then
 *  hidden ones such as bespoke designs made for one event), never retired ones. */
export function listAllDesigns(): { id: string; label: string; hidden: boolean }[] {
  const entries = catalog ? Object.values(catalog) : Object.values(templateRegistry).map((d) => ({ id: d.id, label: d.label, status: "listed" as const, sort: 0 }));
  return entries
    .filter((e) => e.status === "listed" || e.status === "hidden")
    .filter((e) => getTemplateDefinition(e.id))
    .sort((a, b) => Number(a.status === "hidden") - Number(b.status === "hidden") || a.label.localeCompare(b.label))
    .map((e) => ({ id: e.id, label: e.label, hidden: e.status === "hidden" }));
}

/** Templates offered in the gallery: listed ones, Premium first, then in catalog order. Before
 *  the catalog loads (or if it can't), the hand-coded templates. */
const premiumFirst = (a: { tier?: string }, b: { tier?: string }) => Number(b.tier === "premium") - Number(a.tier === "premium");
export function listTemplateDefinitions(): TemplateDefinition[] {
  if (!catalog) return Object.values(templateRegistry).filter((d) => d.offered !== false).sort(premiumFirst);
  return Object.values(catalog)
    .filter((e) => e.status === "listed")
    .sort((a, b) => premiumFirst(a, b) || a.sort - b.sort || a.label.localeCompare(b.label))
    .map((e) => getTemplateDefinition(e.id))
    .filter((d): d is TemplateDefinition => Boolean(d) && !d?.semiCustom);
}
