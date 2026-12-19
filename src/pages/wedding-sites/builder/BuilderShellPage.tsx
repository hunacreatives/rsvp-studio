import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getTemplateDefinition } from "../engine/registry";
import { preloadAllTemplates } from "../engine/lazyTemplate";
import { useTemplateCatalog } from "../engine/catalog";
import { resolveTemplate } from "../engine/render";
import { normalizeEventContent } from "../content/normalize";
import { editorGroups } from "./ContentEditor";
import DetailsPanel, { openPanelPage, startPanelStep } from "./DetailsPanel";
import NextStepBar from "./components/NextStepBar";
import GuestSettings from "./GuestSettings";
import SmsSettings from "./SmsSettings";
import EventTypeSetting from "./EventTypeSetting";
import CreateEventModal from "@/pages/account/components/CreateEventModal";
import PreviewCanvas from "./components/PreviewCanvas";
import { usePreviewClickToEdit, usePreviewFollow, type SiteOps } from "./components/usePreviewFollow";
import PreviewPhotoTools from "./components/PreviewPhotoTools";
import PreviewSectionTools from "./components/PreviewSectionTools";
import { useEventSiteDraft } from "./useEventSiteDraft";
import { PublishDialog, usePublishFlow } from "./PublishDialog";
import { loadPairingFonts } from "../presentation/loadFonts";
import { SiteCreditProvider } from "../engine/siteCredit";
import { UpgradeDialog, peso, useSitePlan, useUpgradeFlow } from "./SitePlan";
import { DomainReturnDialog, useDomainReturn } from "./DomainPicker";
import { isPhoneNow, useIsPhone } from "./useIsPhone";
import CharacterLoader from "@/components/CharacterLoader";
import { inquiryLink } from "@/pages/enquire/prefill";
import NeedHand from "@/components/NeedHand";
import BuilderTour, { tourSeen, type TourStep } from "./components/BuilderTour";
import { BUILDER_ANSWERS } from "@/lib/helpAnswers";
import { inOrder } from "../templates/shared/siteEdit";
import { addItem, addSub, getField, removeItem, setField, type ListKey } from "./pageEdit";
import { DEFAULT_HIDEABLE, PageEditProvider, UndoToast, useUndoToast, type PageEdit } from "./pageEdit";
import "./builder.css";
import { exchangeForEvent, updateGroup } from "@/pages/tools/bunot/api";
import { useAsk } from "@/pages/tools/bunot/Ask";
import { RsvpSampleContext } from "../spec/runtime/useRsvpForm";

// V1 builder shell: template picker + content editing forms + a live
// preview, all against a real Supabase-backed draft. Requires
// supabase/wedding-sites-schema.sql to have been run against the
// project's database first — see docs/template-builder-decisions.md.
export default function BuilderShellPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const {
    status,
    saveStatus,
    slug,
    publishedAt,
    content,
    setContent,
    presentation,
    save,
    publish,
    unpublish,
    hasUnpublishedChanges,
    unsaved,
    setPresentation,
    undo,
    redo,
    canUndo,
    canRedo,
    checkpoint,
    eventType,
    changeEventType,
  } = useEventSiteDraft(eventId);
  const navigate = useNavigate();
  const [startingAnother, setStartingAnother] = useState(false);
  // Phones start on the phone preview (a scaled-down desktop page is unreadable there).
  const [device, setDevice] = useState<"desktop" | "phone">(() => (isPhoneNow() ? "phone" : "desktop"));
  // "See it as guests do": the page without the builder's placeholders, + Add, Hide bars or time
  // cards; its reply form is a sample (nothing is sent).
  const [guestView, setGuestView] = useState(false);
  const isPhone = useIsPhone();
  // Phones have no Phone/Computer switch, so a window shrunk to phone size shows the phone page.
  useEffect(() => {
    if (isPhone) setDevice("phone");
  }, [isPhone]);
  // Editing happens on the page itself; the panel (phones: the Edit tab) holds the rest.
  const [tab, setTab] = useState<"edit" | "preview">("preview");
  const [editorCollapsed, setEditorCollapsed] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [touring, setTouring] = useState(false);
  // any design may be picked next: their code comes in the background, so switching is instant
  useEffect(() => preloadAllTemplates(), []);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);
  // A party invite made for a Bunot exchange: the way back to it (header, ⋯ menu, after publishing).
  const [exchange, setExchange] = useState<{ id: string } | null>(null);
  useEffect(() => {
    if (!eventId) return;
    let alive = true;
    void exchangeForEvent(eventId).then((x) => alive && setExchange(x ? { id: x.id } : null), () => {});
    return () => {
      alive = false;
    };
  }, [eventId]);
  // Publishing an invite that has an exchange: its date, venue and name go to the exchange too, so
  // the group-chat message and the reveal date (party_date) follow what guests see.
  const publishAndSync = useCallback(async () => {
    const r = await publish();
    if (r.ok && exchange) {
      const day = content.eventDate.slice(0, 10);
      const venue = content.primaryLocation.name?.trim();
      const title = content.custom?.title?.trim();
      await updateGroup(exchange.id, { ...(day ? { party_date: day } : {}), ...(venue ? { venue } : {}), ...(title ? { name: title } : {}) }).catch(() => {});
    }
    return r;
  }, [publish, exchange, content]);
  const flow = usePublishFlow(eventId, publishAndSync, save, !publishedAt);
  // an on-page confirm (in-app browsers like Messenger's block window.confirm)
  const { ask, sheet: askSheet } = useAsk();
  const domainReturn = useDomainReturn(eventId);
  const { plan, reload: reloadPlan } = useSitePlan(eventId);
  const upgrade = useUpgradeFlow(eventId, reloadPlan);
  // Publishing a Premium template (paid, or a ₱0 promo) can make the site Premium.
  useEffect(() => {
    if (flow.step.kind === "live") reloadPlan();
  }, [flow.step.kind, reloadPlan]);
  const canUpgrade = !!plan && plan.canBill && !plan.managed && !plan.premium && plan.upgradeCentavos > 0;
  // Back from buying texts, or the "texts running low" email (?settings=1): open Settings.
  const openedSettings = useRef(false);
  useEffect(() => {
    if (status !== "ready" || openedSettings.current) return;
    openedSettings.current = true;
    const q = new URLSearchParams(window.location.search);
    if (!q.has("texts") && !q.has("texts_cancelled") && !q.has("settings")) return;
    if (isPhoneNow()) setTab("edit");
    else setEditorCollapsed(false);
    requestAnimationFrame(() => openPanelPage("settings"));
  }, [status]);
  // ?upgrade=1 (the "What Premium adds" email's button): open the upgrade once the plan is known.
  useEffect(() => {
    if (!plan || new URLSearchParams(window.location.search).get("upgrade") !== "1") return;
    const q = new URLSearchParams(window.location.search);
    q.delete("upgrade");
    window.history.replaceState(null, "", `${window.location.pathname}${q.toString() ? `?${q}` : ""}`);
    if (canUpgrade) upgrade.open();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);

  const catalog = useTemplateCatalog();
  // The preview follows the field being edited (components/usePreviewFollow.ts).
  const editorRef = useRef<HTMLDivElement>(null);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const previewContentRef = useRef<HTMLDivElement>(null);
  usePreviewFollow(editorRef, previewScrollRef, previewContentRef);
  const resolved = resolveTemplate(presentation);
  const activeDefinition = getTemplateDefinition(presentation.activeTemplateId);
  // "Have us design it": the enquiry form, filled in from this site.
  const hostNames = content.hosts.map((h) => h.name).filter(Boolean).join(" & ");
  const designForMe = inquiryLink({
    service: "website",
    design: "custom",
    occasion: ({ wedding: "wedding", engagement: "engagement", birthday: "birthday", anniversary: "anniversary" } as Record<string, string>)[eventType ?? ""] ?? "other",
    date: content.eventDate || undefined,
    names: hostNames || undefined,
    from: `${hostNames || "DIY site"}${activeDefinition ? ` (${activeDefinition.label} template)` : ""}`,
    event: eventId,
  });
  const offerDesign = !!plan && !plan.managed;
  // A one-time nudge: still building a draft after 20 minutes here, we offer to finish it.
  const [nudge, setNudge] = useState(false);
  const nudgeKey = `rsvp.builder-nudged.${eventId}`;
  useEffect(() => {
    if (publishedAt || !offerDesign) return;
    try {
      if (localStorage.getItem(nudgeKey)) return;
    } catch {
      return;
    }
    const t = window.setTimeout(() => setNudge(true), 20 * 60 * 1000);
    return () => window.clearTimeout(t);
  }, [publishedAt, offerDesign, nudgeKey]);
  const endNudge = () => {
    setNudge(false);
    try {
      localStorage.setItem(nudgeKey, "1");
    } catch {
      /* fine */
    }
  };
  loadPairingFonts(resolved?.settings.fontPairingId);

  // First visit to the builder: a short tour of how it works (components/BuilderTour.tsx). Not on
  // a link from an email or a payment (?settings, ?upgrade, …: those open something else), not
  // once the site is live, not for Studio-run projects.
  const tourReady = status === "ready" && !!resolved && !!plan;
  useEffect(() => {
    if (!tourReady || plan?.managed || publishedAt || window.location.search || tourSeen()) return;
    const t = window.setTimeout(() => setTouring(true), 900);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourReady]);
  const startTour = () => {
    setMenuOpen(false);
    setTab("preview");
    setEditorCollapsed(true);
    window.setTimeout(() => setTouring(true), 380); // after the panel has closed
  };

  // Undo, section switches and the "Removed … · Undo" message, for the panel and the page.
  const undoToast = useUndoToast();
  const sectionLabel = useCallback(
    (key: string) =>
      activeDefinition?.sections?.find((x) => x.key === key || x.vis?.includes(key))?.label ?? (activeDefinition?.hideable ?? DEFAULT_HIDEABLE).find((h) => h.key === key)?.label ?? "Section",
    [activeDefinition],
  );
  const hideSection = useCallback(
    (keys: string | string[], on: boolean) => {
      const list = Array.isArray(keys) ? keys : [keys];
      checkpoint();
      setPresentation((p) => {
        const r = resolveTemplate(p);
        if (!r) return p;
        const sectionVisibility = { ...r.settings.sectionVisibility };
        for (const k of list) sectionVisibility[k] = on;
        return { ...p, byTemplate: { ...p.byTemplate, [r.definition.id]: { ...r.settings, sectionVisibility } } };
      });
      if (!on) undoToast.notify(`${sectionLabel(list[0])} hidden`);
    },
    [checkpoint, setPresentation, sectionLabel, undoToast],
  );
  const moveSection = useCallback(
    (key: string, by: -1 | 1) => {
      checkpoint();
      setPresentation((p) => {
        const r = resolveTemplate(p);
        const movable = r?.definition.sections;
        if (!r || !movable) return p;
        const order = inOrder(movable.map((x) => x.key), r.settings.sectionOrder);
        const i = order.indexOf(key);
        const to = i + by;
        if (i < 0 || to < 0 || to >= order.length) return p;
        [order[i], order[to]] = [order[to], order[i]];
        return { ...p, byTemplate: { ...p.byTemplate, [r.definition.id]: { ...r.settings, sectionOrder: order } } };
      });
    },
    [checkpoint, setPresentation],
  );
  // Editing on the page: text in place, "+ Add …", a hidden section's Show (components/usePreviewFollow.ts).
  const latestContent = useRef(content);
  latestContent.current = content;
  const siteOps: SiteOps = {
    begin: checkpoint,
    get: (list, id, path) => getField(latestContent.current, list, id, path),
    set: (list, id, path, value) => setContent((c) => setField(c, list, id, path, value)),
    add: (spec) => {
      checkpoint();
      if (spec.includes(":")) {
        const r = addSub(latestContent.current, spec);
        if (!r) return null;
        setContent(r.content);
        return { list: spec.split(":")[0], id: r.id, path: r.path };
      }
      const r = addItem(latestContent.current, spec as ListKey);
      if (!r) return null;
      setContent(r.content);
      return { list: spec, id: r.id };
    },
    remove: (list, id) => setContent((c) => removeItem(c, list as ListKey, id)),
    show: (keys) => hideSection(keys, true),
  };
  usePreviewClickToEdit(
    editorRef,
    previewContentRef,
    {
      shown: () => (isPhone ? tab === "edit" : !editorCollapsed),
      open: () => (isPhone ? setTab("edit") : setEditorCollapsed(false)),
    },
    siteOps,
  );
  const pageEdit = useMemo<PageEdit>(
    () => ({ undo, redo, canUndo, canRedo, checkpoint, hideSection, moveSection, notify: undoToast.notify }),
    [undo, redo, canUndo, canRedo, checkpoint, hideSection, moveSection, undoToast.notify],
  );
  // ⌘Z / ⇧⌘Z (Ctrl on Windows). In a text box the browser's own undo works on what's typed.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k !== "z" && k !== "y") return;
      const t = e.target as HTMLElement;
      if (t.closest?.("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      if (k === "y" || e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  if (status === "loading" || (!resolved && presentation.activeTemplateId && !catalog.ready)) {
    return <CharacterLoader fullScreen message="Loading your website…" />;
  }
  if (status === "error") {
    return (
      <div style={{ padding: 48, color: "var(--slate)" }}>
        We couldn&apos;t open your website. Please refresh the page, or message us if it keeps happening.
      </div>
    );
  }

  const saveText = saveStatus === "saving" ? "Saving…" : unsaved ? "Unsaved changes" : saveStatus === "error" ? "Couldn’t save — check your connection" : saveStatus === "saved" ? "All changes saved" : "";
  // The Details panel (DetailsPanel.tsx): the content groups in page order, Style, Settings.
  const groups = editorGroups({
    content,
    onChange: setContent,
    eventId,
    template: activeDefinition,
    premium: !!plan?.premium,
    onUpgrade: canUpgrade ? upgrade.open : undefined,
    visibility: resolved?.settings.sectionVisibility,
    onShowSection: resolved ? hideSection : undefined,
    hasCover: !!resolved?.settings.heroImage?.masterUrl,
    order: activeDefinition?.sections ? inOrder(activeDefinition.sections.map((x) => x.key), resolved?.settings.sectionOrder) : activeDefinition?.hideable?.map((h) => h.key),
  });
  // The next-step bar's Start: open the panel, then that essential with its first empty field focused.
  const startStep = (groupId: string) => {
    if (isPhone) setTab("edit");
    else setEditorCollapsed(false);
    requestAnimationFrame(() => startPanelStep(groupId));
  };
  const nextStepBar = (wide: boolean) => <NextStepBar groups={groups} published={!!publishedAt} onStart={startStep} wide={wide} />;
  const editorBody = (
    <PageEditProvider value={pageEdit}>
      <div ref={editorRef} style={{ height: "100%" }}>
        <DetailsPanel
          groups={groups}
          presentation={presentation}
          setPresentation={setPresentation}
          eventId={eventId}
          onShowSection={resolved ? hideSection : undefined}
          onClose={() => (isPhone ? setTab("preview") : setEditorCollapsed(true))}
          settings={
            <>
              {/* Studio projects: the Studio sets the event type. */}
              {plan && !plan.managed ? (
                <EventTypeSetting
                  eventType={eventType}
                  design={activeDefinition}
                  onChange={changeEventType}
                  onPickDesign={() => void save().then(() => navigate(`/account/events/${eventId}/site-builder`))}
                />
              ) : null}
              <GuestSettings eventId={eventId} slug={slug} premium={!!plan?.premium} onUpgrade={canUpgrade ? upgrade.open : undefined} price={canUpgrade ? peso(plan!.upgradeCentavos) : undefined} />
              {plan && !plan.managed ? <SmsSettings eventId={eventId} premium={!!plan.premium} onUpgrade={canUpgrade ? upgrade.open : undefined} /> : null}
            </>
          }
        />
      </div>
    </PageEditProvider>
  );
  // Step 1 points at a bit of text on screen: the first editable field in view of the preview.
  const fieldInView = () => {
    const pane = previewScrollRef.current?.getBoundingClientRect();
    if (!pane) return null;
    for (const el of previewContentRef.current?.querySelectorAll<HTMLElement>("[data-site-field]") ?? []) {
      const r = el.getBoundingClientRect();
      if (r.width > 24 && r.height > 12 && r.height < pane.height * 0.4 && r.top >= pane.top + 8 && r.bottom <= pane.bottom - 8) return el;
    }
    return previewScrollRef.current;
  };
  const tourSteps: TourStep[] = [
    {
      target: fieldInView,
      title: isPhone ? "Tap anything on the page to change it" : "Click anything on the page to change it",
      body: isPhone ? "Names, dates and words: tap and type. Tap a photo to replace or adjust it." : "Names, dates and words: click and type. Hover a photo to replace or adjust it.",
    },
    {
      target: () => document.querySelector<HTMLElement>('.rb-shell [role="region"][aria-label="Next step"]'),
      title: "Your next step, one at a time",
      body: "This shows what’s left to fill in. Press Start and it takes you straight there.",
    },
    {
      target: () => document.querySelector<HTMLElement>('[data-tour="details"]'),
      title: "Everything else is in Details",
      body: "Date and venue, schedule, RSVP questions, and which sections show on your page.",
    },
    {
      target: () => (isPhone ? null : document.querySelector<HTMLElement>('[data-tour="size"]')),
      title: "Check it on a phone",
      body: "Most guests open the link on their phone. Switch here to see what they’ll see.",
    },
    {
      target: () => document.querySelector<HTMLElement>('[data-tour="publish"]'),
      title: "Publish when you’re ready",
      body: "Everything saves as you go. Publishing gives you the link to send, and you can keep editing after.",
    },
  ];
  const dialogs = (
    <>
      {askSheet}
      {touring ? <BuilderTour steps={tourSteps} onClose={() => setTouring(false)} /> : null}
      {startingAnother ? <CreateEventModal onClose={() => setStartingAnother(false)} /> : null}
      <NeedHand
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        where="builder"
        finish={offerDesign ? { to: designForMe, note: "Our designers take it from here, using what you’ve added. Custom websites from ₱8,000." } : null}
        answers={BUILDER_ANSWERS}
      />
      {nudge && !publishedAt ? (
        <div role="status" style={{ position: "fixed", left: "50%", bottom: 20, transform: "translateX(-50%)", zIndex: 60, display: "flex", alignItems: "center", gap: 12, maxWidth: "calc(100vw - 24px)", padding: "10px 10px 10px 18px", borderRadius: 999, background: "var(--ink)", color: "#fff", fontSize: 14, boxShadow: "0 16px 40px -12px rgba(0,7,39,0.45)" }}>
          <span>Taking longer than expected? We can finish it for&nbsp;you.</span>
          <button onClick={() => (endNudge(), setHelpOpen(true))} style={{ flexShrink: 0, minHeight: 36, padding: "0 14px", borderRadius: 999, border: "none", background: "#fff", color: "var(--ink)", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
            See how
          </button>
          <button onClick={endNudge} aria-label="Dismiss" style={{ flexShrink: 0, width: 36, height: 36, borderRadius: 999, border: "none", background: "transparent", color: "#fff", fontSize: 18, cursor: "pointer" }}>
            &times;
          </button>
        </div>
      ) : null}
      <PublishDialog flow={flow} slug={slug} exchange={exchange} onHelp={() => setHelpOpen(true)} canPay={plan?.canBill !== false} upsell={canUpgrade ? { price: peso(plan!.upgradeCentavos), open: upgrade.open } : null} />
      <UpgradeDialog
        flow={upgrade}
        plan={plan}
        onSettings={() => {
          if (isPhone) setTab("edit");
          else setEditorCollapsed(false);
          requestAnimationFrame(() => openPanelPage("settings"));
        }}
      />
      <DomainReturnDialog flow={domainReturn} />
      <UndoToast toast={undoToast.toast} onUndo={undo} onClose={undoToast.close} />
    </>
  );
  const undoButtons = (
    <span style={{ display: "inline-flex", gap: 2, flexShrink: 0 }}>
      <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (⌘Z)" style={histBtn(!canUndo)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></svg>
      </button>
      <button type="button" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (⇧⌘Z)" style={histBtn(!canRedo)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m15 14 5-5-5-5" /><path d="M20 9H9a5 5 0 0 0 0 10h3" /></svg>
      </button>
    </span>
  );
  const guestToggle = (
    <button
      type="button"
      aria-pressed={guestView}
      onClick={() => setGuestView((v) => !v)}
      style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 34, padding: "0 14px", borderRadius: 999, border: "1px solid var(--line)", background: guestView ? "var(--ink)" : "#fff", color: guestView ? "#fff" : "var(--ink)", fontSize: 12.5, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}
    >
      {guestView ? "Back to editing" : "See it as guests do"}
    </button>
  );
  const renderPreview = (phoneLayout: boolean) =>
    resolved ? (
      <PreviewCanvas
        scrollRef={previewScrollRef}
        contentRefOut={previewContentRef}
        // A new design opens at its top, not wherever the last one was scrolled to.
        key={`${device}:${presentation.activeTemplateId}`}
        // Phone layout: the phone preview renders at the screen's real width, unscaled.
        deviceWidth={device === "phone" ? (phoneLayout ? "fill" : 390) : undefined}
        gutter={phoneLayout ? (device === "phone" ? 0 : 12) : undefined}
      >
        {guestView ? (
          // clicks stay on the page (no editing from here); the form only pretends to send
          <div onClick={(e) => e.stopPropagation()}>
            <RsvpSampleContext.Provider value>
              <SiteCreditProvider value={{ show: true, slug }}>
                {/* exactly as the live site reads it ("21th" → "21st": content/ordinals.ts) */}
                <resolved.definition.component content={{ ...normalizeEventContent(content), occasion: content.occasion }} settings={resolved.settings} />
              </SiteCreditProvider>
            </RsvpSampleContext.Provider>
          </div>
        ) : (
        <PageEditProvider value={pageEdit}>
        {/* The preview shows the credit exactly as guests will see it. */}
        <SiteCreditProvider value={{ show: true, slug }}>
          <resolved.definition.component content={content} settings={resolved.settings} editorPreview />
        </SiteCreditProvider>
        {/* Add, drop, adjust and replace photos on the page itself. */}
        <PreviewSectionTools root={previewContentRef} scroller={previewScrollRef} definition={activeDefinition} order={resolved.settings.sectionOrder} content={content} setContent={setContent} />
        <PreviewPhotoTools root={previewContentRef} scroller={previewScrollRef} eventId={eventId} content={content} setContent={setContent} presentation={presentation} setPresentation={setPresentation} galleryLimit={activeDefinition?.galleryLimit} onScreen={!phoneLayout || tab === "preview"} />
        </PageEditProvider>
        )}
      </PreviewCanvas>
    ) : (
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", background: "#f5f5f2", padding: phoneLayout ? 24 : 48, color: "var(--slate)" }}>
        Select a template to preview it.
      </div>
    );

  // The ⋯ menu (phone and desktop): plan, another event, have us design it, live site, unpublish.
  const closeMoreMenu = () => setMenuOpen(false);
  const moreItems = (
    <>
    {plan && !plan.managed ? (
      canUpgrade ? (
        <button type="button" role="menuitem" onClick={() => { closeMoreMenu(); upgrade.open(); }} style={menuItem}>
          <span style={{ display: "block", fontSize: 12, color: "var(--slate)", fontWeight: 400 }}>Free plan</span>
          <span style={{ color: "var(--acc-blue)" }}>Upgrade to Premium · {peso(plan.upgradeCentavos)}</span>
        </button>
      ) : (
        <div style={{ ...menuItem, cursor: "default", fontWeight: 400, color: "var(--slate)" }}>{plan.premium ? "Premium plan" : "Free plan"}</div>
      )
    ) : null}
    {plan && !plan.managed ? (
      <button type="button" role="menuitem" onClick={() => { closeMoreMenu(); void save(); setStartingAnother(true); }} style={menuItem}>
        Start another event
      </button>
    ) : null}
    {exchange ? (
      <Link role="menuitem" to={`/tools/bunot/${exchange.id}`} onClick={closeMoreMenu} style={{ ...menuItem, display: "block", textDecoration: "none" }}>
        Your monito monita &rarr;
        <span style={{ display: "block", fontSize: 12, color: "var(--slate)", fontWeight: 400 }}>Who’s in, the link for the group chat</span>
      </Link>
    ) : null}
    <button type="button" role="menuitem" onClick={() => { closeMoreMenu(); setHelpOpen(true); }} style={menuItem}>
      Need a hand?
      <span style={{ display: "block", fontSize: 12, color: "var(--slate)", fontWeight: 400 }}>{offerDesign ? "We can finish it for you, or answer a question" : "Chat with us, or a quick answer"}</span>
    </button>
    <button type="button" role="menuitem" onClick={startTour} style={menuItem}>
      Show me around
      <span style={{ display: "block", fontSize: 12, color: "var(--slate)", fontWeight: 400 }}>A quick tour of the builder</span>
    </button>
    {publishedAt && slug ? (
      <>
        <a role="menuitem" href={`/invite/${slug}`} target="_blank" rel="noopener noreferrer" onClick={closeMoreMenu} style={{ ...menuItem, textDecoration: "none" }}>
          View live site &rarr;
        </a>
        <button
          type="button"
          role="menuitem"
          onClick={async () => {
            closeMoreMenu();
            if (await ask({ title: "Take your site offline?", body: "Guests won’t be able to open it or RSVP until you publish again (free).", ok: "Unpublish", danger: true })) unpublish();
          }}
          style={{ ...menuItem, color: "#b3382c" }}
        >
          Unpublish
        </button>
      </>
    ) : null}
    </>
  );

  if (isPhone) {
    // Phones (< 768px): one-row header, Edit | Preview tabs (both panes stay
    // mounted so each keeps its scroll position), no fixed bottom bar — the
    // iOS keyboard pushes those around; the header is always on screen anyway.
    const phoneStatus =
      saveStatus === "saving"
        ? "Saving…"
        : unsaved
          ? "Unsaved changes"
          : saveStatus === "error"
            ? "Couldn’t save — check your connection"
            : publishedAt && hasUnpublishedChanges
              ? "Saved · edits not live yet"
              : saveStatus === "saved"
                ? "Saved"
                : publishedAt
                  ? "Live"
                  : "Draft";
    const statusColor = saveStatus === "error" && !unsaved ? "#b3382c" : publishedAt && hasUnpublishedChanges && !unsaved && saveStatus !== "saving" ? "#8a5a00" : "var(--slate)";
    const closeMenu = () => setMenuOpen(false);
    const tabBtn = (t: "edit" | "preview", label: string) => (
      <button
        key={t}
        type="button"
        role="tab"
        data-tour={t === "edit" ? "details" : undefined}
        id={`builder-tab-${t}`}
        aria-selected={tab === t}
        aria-controls={`builder-panel-${t}`}
        onClick={() => setTab(t)}
        style={{
          flex: 1,
          minHeight: 44,
          border: "none",
          background: "none",
          fontSize: 15,
          fontWeight: 600,
          color: tab === t ? "var(--ink)" : "var(--slate)",
          borderBottom: tab === t ? "2px solid var(--ink)" : "2px solid transparent",
          cursor: "pointer",
        }}
      >
        {label}
      </button>
    );
    return (
      <div data-lenis-prevent className="rb-shell" style={{ display: "flex", flexDirection: "column" }}>
        <header style={{ position: "relative", display: "flex", alignItems: "center", gap: 8, height: 56, flexShrink: 0, padding: "0 8px 0 4px", borderBottom: "1px solid var(--line)", background: "#fff" }}>
          {/* An invite made for a monito monita: ← goes back to the exchange; the design's name changes it. */}
          <Link
            to={exchange ? `/tools/bunot/${exchange.id}` : `/account/events/${eventId}/site-builder`}
            aria-label={exchange ? "Back to your monito monita" : "Back to templates"}
            style={{ width: 44, height: 44, flexShrink: 0, display: "grid", placeItems: "center", fontSize: 22, color: "var(--ink)", textDecoration: "none" }}
          >
            &larr;
          </Link>
          <div style={{ flex: 1, minWidth: 0, lineHeight: 1.3 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {exchange ? (
                <Link to={`/account/events/${eventId}/site-builder`} style={{ color: "inherit", textDecoration: "none" }} title="Change design">
                  {activeDefinition?.label ?? "Choose a design"} <span style={{ fontWeight: 400, color: "var(--slate)" }}>· change</span>
                </Link>
              ) : (
                (activeDefinition?.label ?? "No template selected")
              )}
            </div>
            <div aria-live="polite" style={{ fontSize: 12, color: statusColor, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {phoneStatus}
            </div>
          </div>
          {undoButtons}
          <button
            type="button"
            data-tour="publish"
            onClick={flow.start}
            style={{ flexShrink: 0, minHeight: 44, padding: "0 16px", borderRadius: 999, border: "none", background: "var(--ink)", color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer" }}
          >
            {publishedAt ? "Update" : "Publish"}
          </button>
          <button
            type="button"
            aria-label="More options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            style={{ flexShrink: 0, width: 44, height: 44, borderRadius: 999, border: "1px solid var(--line)", background: "#fff", color: "var(--ink)", fontSize: 20, lineHeight: 1, cursor: "pointer" }}
          >
            &#8943;
          </button>
          {menuOpen ? (
            <>
              <div onClick={closeMenu} style={{ position: "fixed", inset: 0, zIndex: 40 }} />
              <div
                role="menu"
                style={{ position: "absolute", top: 52, right: 8, zIndex: 41, width: 260, maxWidth: "calc(100vw - 16px)", background: "#fff", border: "1px solid var(--line)", borderRadius: 14, boxShadow: "0 16px 40px -12px rgba(0,7,39,0.3)", padding: 6 }}
              >
                {moreItems}
              </div>
            </>
          ) : null}
        </header>
        {dialogs}

        <div role="tablist" aria-label="Builder view" style={{ display: "flex", flexShrink: 0, borderBottom: "1px solid var(--line)", background: "#fff" }}>
          {tabBtn("preview", "Page")}
          {tabBtn("edit", "Details")}
        </div>

        <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
          <div
            role="tabpanel"
            id="builder-panel-edit"
            aria-labelledby="builder-tab-edit"
            inert={tab !== "edit"}
            style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#fff", zIndex: tab === "edit" ? 1 : 0, visibility: tab === "edit" ? "visible" : "hidden" }}
          >
            {editorBody}
          </div>
          <div
            role="tabpanel"
            id="builder-panel-preview"
            aria-labelledby="builder-tab-preview"
            inert={tab !== "preview"}
            style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", background: "#e3ded4", zIndex: tab === "preview" ? 1 : 0, visibility: tab === "preview" ? "visible" : "hidden" }}
          >
            {/* No Phone/Computer switch here: on a phone the preview is the phone page. */}
            {nextStepBar(false)}
            <div style={{ position: "relative", display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
              {renderPreview(true)}
              <div style={{ position: "absolute", right: 12, bottom: 16, zIndex: 5 }}>{guestToggle}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    // data-lenis-prevent: the app runs a global Lenis smooth-scroll
    // instance (mounted in App.tsx) that otherwise hijacks all wheel/touch
    // input for page-level scrolling. This is an app-like internal tool
    // with its own internally-scrolling panes, not a marketing scroll
    // page, so it opts out of Lenis entirely and uses native scrolling.
    <div data-lenis-prevent className="rb-shell" style={{ display: "flex", flexDirection: "column" }}>
      {/* One row: the design (back to templates), the preview size, then undo/redo, the save
          state, ⋯ (plan, design help, live site) and Publish. Everything saves on its own. */}
      <header style={{ position: "relative", display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 16, height: 60, padding: "0 16px 0 12px", borderBottom: "1px solid var(--line)", background: "#fff" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4, minWidth: 0, justifySelf: "start" }}>
          <Link to={`/account/events/${eventId}/site-builder`} title="Change design" style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0, padding: "6px 10px", borderRadius: 8, fontSize: 14, fontWeight: 600, color: "var(--ink)", textDecoration: "none" }} className="dp-hover">
            <span aria-hidden style={{ color: "var(--slate)" }}>&larr;</span>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{activeDefinition?.label ?? "Choose a design"}</span>
          </Link>
          {exchange ? (
            <Link to={`/tools/bunot/${exchange.id}`} title="Back to your monito monita" style={{ flexShrink: 0, padding: "6px 10px", borderRadius: 8, fontSize: 14, fontWeight: 500, color: "var(--slate)", textDecoration: "none", whiteSpace: "nowrap" }} className="dp-hover">
              Monito monita
            </Link>
          ) : null}
        </div>
        <span data-tour="size" style={{ display: "inline-flex", border: "1px solid var(--line)", borderRadius: 999, padding: 2 }} role="group" aria-label="Preview size">
          {(["desktop", "phone"] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDevice(d)}
              aria-pressed={device === d}
              style={{ padding: "6px 14px", borderRadius: 999, border: "none", fontSize: 12.5, fontWeight: 600, cursor: "pointer", background: device === d ? "var(--ink)" : "transparent", color: device === d ? "#fff" : "var(--ink)" }}
            >
              {d === "desktop" ? "Computer" : "Phone"}
            </button>
          ))}
          <span style={{ marginLeft: 6 }}>{guestToggle}</span>
        </span>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10 }}>
          {undoButtons}
          <span aria-live="polite" style={{ fontSize: 12, whiteSpace: "nowrap", color: publishedAt && hasUnpublishedChanges && !unsaved ? "#8a5a00" : "var(--slate)" }}>
            {publishedAt && hasUnpublishedChanges && !unsaved && saveStatus !== "saving" ? "Saved · not live yet" : saveText}
          </span>
          <button type="button" onClick={() => setHelpOpen(true)} className="dp-hover" style={{ padding: "8px 12px", borderRadius: 999, border: "none", background: "transparent", color: "var(--ink)", fontSize: 13, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>
            Need a hand?
          </button>
          <button
            type="button"
            aria-label="More options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            style={{ width: 36, height: 36, borderRadius: 999, border: "1px solid var(--line)", background: "#fff", color: "var(--ink)", fontSize: 18, lineHeight: 1, cursor: "pointer" }}
          >
            &#8943;
          </button>
          <button data-tour="publish" onClick={flow.start} style={{ padding: "9px 18px", borderRadius: 999, border: "none", background: "var(--ink)", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>
            {publishedAt ? "Update live site" : "Publish"}
          </button>
        </div>
        {menuOpen ? (
          <>
            <div onClick={closeMoreMenu} style={{ position: "fixed", inset: 0, zIndex: 40 }} />
            <div role="menu" style={{ position: "absolute", top: 54, right: 120, zIndex: 41, width: 260, background: "#fff", border: "1px solid var(--line)", borderRadius: 14, boxShadow: "0 16px 40px -12px rgba(0,7,39,0.3)", padding: 6 }}>
              {moreItems}
            </div>
          </>
        ) : null}
      </header>
      {dialogs}

      <div style={{ flex: 1, display: "flex", minHeight: 0, overflow: "hidden" }}>
        <div
          style={{
            position: "relative",
            flexShrink: 0,
            width: editorCollapsed ? 0 : 380,
            transition: "width 0.32s cubic-bezier(0.65, 0, 0.35, 1)",
          }}
        >
          {/* Clips the editor content only — kept separate from the
              outer width-animated wrapper so the circular toggle below
              (a sibling, not a descendant of this clipping box) never
              gets cut off as it sits half outside the shrinking panel. */}
          <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
            <div
              style={{
                width: 380,
                height: "100%",
                minHeight: 0,
                overflow: "hidden",
                borderRight: "1px solid var(--line)",
              }}
            >
              {editorBody}
            </div>
          </div>

          {/* Closed (the default — editing happens on the page): a "Details" tab on the screen's
              edge. Open, the panel's own × closes it. */}
          {editorCollapsed ? (
          <button
            data-tour="details"
            onClick={() => setEditorCollapsed((v) => !v)}
            title={editorCollapsed ? "Open the details panel" : "Close the panel — edit on the page"}
            aria-label={editorCollapsed ? "Open the details panel" : "Close the details panel"}
            aria-expanded={!editorCollapsed}
            style={{
              position: "absolute",
              top: "50%",
              left: "100%",
              transform: editorCollapsed ? "translate(0, -50%)" : "translate(-50%, -50%)",
              minWidth: 44,
              height: 44,
              padding: editorCollapsed ? "0 14px 0 10px" : 0,
              gap: 6,
              borderRadius: editorCollapsed ? "0 999px 999px 0" : 999,
              border: "1px solid var(--line)",
              borderLeft: editorCollapsed ? "none" : "1px solid var(--line)",
              background: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              boxShadow: "0 2px 10px rgba(0,7,39,0.14)",
              zIndex: 5,
              fontSize: 13,
              fontWeight: 600,
              color: "var(--ink)",
              transition: "left 0.32s cubic-bezier(0.65, 0, 0.35, 1), box-shadow 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.boxShadow = "0 4px 14px rgba(0,7,39,0.22)")}
            onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,7,39,0.14)")}
          >
            <span
              aria-hidden
              style={{
                display: "inline-block",
                fontSize: 16,
                transition: "transform 0.32s cubic-bezier(0.65, 0, 0.35, 1)",
                transform: editorCollapsed ? "rotate(180deg)" : "none",
              }}
            >
              &#8249;
            </span>
            {editorCollapsed ? "Details" : null}
          </button>
          ) : null}
        </div>
        {/* The next step shows while the panel (which has the same list) is closed. */}
        <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column" }}>
          {editorCollapsed ? nextStepBar(true) : null}
          {renderPreview(false)}
        </div>
      </div>
    </div>
  );
}

const histBtn = (off: boolean): React.CSSProperties => ({ width: 36, height: 36, display: "grid", placeItems: "center", border: 0, borderRadius: 999, background: "none", color: "var(--ink)", cursor: off ? "default" : "pointer", opacity: off ? 0.3 : 1 });

const menuItem: React.CSSProperties = {
  display: "block",
  width: "100%",
  minHeight: 48,
  padding: "12px 14px",
  border: "none",
  borderRadius: 10,
  background: "none",
  textAlign: "left",
  fontSize: 15,
  fontWeight: 600,
  color: "var(--ink)",
  cursor: "pointer",
  lineHeight: 1.35,
};
