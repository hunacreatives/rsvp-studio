import { useMemo, useRef, useState } from "react";
import type { EventContent } from "../content/types";
import { resolveTemplate } from "../engine/render";
import type { PresentationState } from "../presentation/types";
import ContentEditor from "../builder/ContentEditor";
import LookAndFeel from "../builder/LookAndFeel";
import PreviewSectionTools from "../builder/components/PreviewSectionTools";
import { usePreviewClickToEdit, type SiteOps } from "../builder/components/usePreviewFollow";
import { addItem, addSub, getField, PageEditProvider, removeItem, setField, type ListKey, type PageEdit } from "../builder/pageEdit";

// Dev harness (&panel=1): the real builder panels (content editor + Look & Feel) beside the
// template, with the page's own edit tools (Hide/move bars, edit in place, "+ Add"), on local
// state — to try a template's fields and section switches without a signed-in account or a
// draft row. No undo here, and nothing is saved.
/** `cover`: start with the fixture's first photo as the cover photo (&cover=1), to try Look & Feel's cover tools. */
export default function HarnessEditor({ initial, templateId, cover = false }: { initial: EventContent; templateId: string; cover?: boolean }) {
  const [content, setContent] = useState(initial);
  const [presentation, setPresentation] = useState<PresentationState>(() => {
    const first = cover ? initial.galleries[0]?.items[0]?.image : undefined;
    const def = resolveTemplate({ activeTemplateId: templateId, byTemplate: {} })?.settings;
    return { activeTemplateId: templateId, byTemplate: first && def ? { [templateId]: { ...def, heroImage: first } } : {} };
  });
  const resolved = resolveTemplate(presentation);
  const panelRef = useRef<HTMLElement | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLElement | null>(null);
  if (typeof document !== "undefined") scrollRef.current = document.scrollingElement as HTMLElement;
  const latest = useRef(content);
  latest.current = content;

  const showSection = (keys: string | string[], on: boolean) =>
    setPresentation((p) => {
      const r = resolveTemplate(p);
      if (!r) return p;
      const sectionVisibility = { ...r.settings.sectionVisibility };
      for (const k of Array.isArray(keys) ? keys : [keys]) sectionVisibility[k] = on;
      return { ...p, byTemplate: { ...p.byTemplate, [r.definition.id]: { ...r.settings, sectionVisibility } } };
    });
  const site: SiteOps = {
    begin: () => {},
    get: (list, id, path) => getField(latest.current, list, id, path),
    set: (list, id, path, value) => setContent((c) => setField(c, list, id, path, value)),
    add: (spec) => {
      if (spec.includes(":")) {
        const r = addSub(latest.current, spec);
        if (!r) return null;
        setContent(r.content);
        return { list: spec.split(":")[0], id: r.id, path: r.path };
      }
      const r = addItem(latest.current, spec as ListKey);
      if (!r) return null;
      setContent(r.content);
      return { list: spec, id: r.id };
    },
    remove: (list, id) => setContent((c) => removeItem(c, list as ListKey, id)),
    show: (keys) => showSection(keys, true),
  };
  usePreviewClickToEdit(panelRef, pageRef, { shown: () => true, open: () => {} }, site);
  const pageEdit = useMemo<PageEdit>(
    () => ({ undo: () => {}, redo: () => {}, canUndo: false, canRedo: false, checkpoint: () => {}, hideSection: showSection, moveSection: () => {}, notify: (t) => console.log("[notify]", t) }),
    [],
  );
  if (!resolved) return null;
  const Template = resolved.definition.component;
  return (
    <PageEditProvider value={pageEdit}>
      <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", alignItems: "start", minHeight: "100vh" }}>
        <aside ref={panelRef} data-harness-panel style={{ position: "sticky", top: 44, maxHeight: "calc(100vh - 44px)", overflowY: "auto", padding: "8px 16px 40px", background: "#fffff9", borderRight: "1px solid #e5e5ea" }}>
          <details>
            <summary style={{ padding: "14px 4px", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>Look &amp; feel</summary>
            <>{(["cover", "colours", "fonts"] as const).map((part) => <LookAndFeel key={part} part={part} presentation={presentation} onChange={setPresentation} eventId={undefined} loadFontPreviews={false} />)}</>
          </details>
          <ContentEditor content={content} onChange={setContent} eventId={undefined} template={resolved.definition} visibility={resolved.settings.sectionVisibility} onShowSection={(key, on) => showSection(key, on)} />
        </aside>
        <div data-harness-preview ref={pageRef}>
          <Template content={content} settings={resolved.settings} editorPreview />
        </div>
      </div>
      <PreviewSectionTools root={pageRef} scroller={scrollRef} definition={resolved.definition} order={resolved.settings.sectionOrder} content={content} setContent={setContent} />
    </PageEditProvider>
  );
}
