import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePortal } from "@/pages/account/portal/PortalContext";
import { formatDate } from "@/pages/account/portal/format";
import { ErrorText, Field, Input, PillButton, Select, StatusPill, Textarea, Toggle } from "@/pages/account/portal/ui";
import { BEST, CATALOG, STATUS_LABEL, couple, itemById, peso, priceOf, stagesFor, type FormField, type ItemGroup, type Progress, type StageId, type StageStatus } from "@/pages/package/catalog";
import { StudioHeader } from "../StudioLayout";
import * as api from "../agreementsApi";
import EmailHint from "@/components/EmailHint";

// Studio → Agreements: a bespoke client's package, made into their own page
// (/package/<token>) to show on the iPad and sign on screen. Same structure and
// terms for everyone (src/pages/package/catalog.ts); their names, date, colours,
// photo and a note make it theirs. Signed agreements are final.

const GROUPS: { group: ItemGroup; label: string }[] = [
  { group: "monogram", label: "Monogram" },
  { group: "std", label: "Save the date" },
  { group: "website", label: "Website" },
];

export default function AgreementsPage() {
  const { profile, projects, demo } = usePortal();
  // The studio's own login is named "RSVP Studio": that isn't a person to sign as.
  const first = profile.full_name?.split(" ")[0] ?? "";
  const me = /^rsvp$/i.test(first) ? "" : first;
  const [rows, setRows] = useState<api.AgreementRow[] | null | undefined>(undefined);
  const [editing, setEditing] = useState<{ id: string | null; p: api.AgreementInput } | null>(null);
  const reload = () => api.loadAgreements().then(setRows);
  const studioProjects = projects.filter((p) => p.managed_by_studio !== false);
  useEffect(() => {
    if (demo) return setRows([]);
    reload();
  }, [demo]);

  if (rows === undefined) return <StudioHeader title="Agreements" sub="Loading…" />;
  if (rows === null)
    return (
      <>
        <StudioHeader title="Agreements" />
        <p className="text-[14px] text-[var(--slate)]">Run supabase/package-agreements.sql on the live database to switch on agreements.</p>
      </>
    );

  return (
    <>
      <StudioHeader
        title="Agreements"
        sub="A bespoke client’s package as their own page: show it on the iPad, and they sign on screen."
        action={
          editing ? null : (
            <PillButton tone="dark" onClick={() => setEditing({ id: null, p: api.blankInput(me) })}>
              New agreement
            </PillButton>
          )
        }
      />

      {editing ? (
        <Editor
          initial={editing}
          projects={studioProjects}
          onCancel={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await reload();
          }}
        />
      ) : null}

      {rows.length === 0 && !editing ? (
        <p className="rounded-[22px] border border-[var(--line)] bg-white px-5 py-10 text-center text-[14px] text-[var(--slate)]">
          No agreements yet. Make one before you meet a bespoke client.
        </p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <Row key={r.id} r={r} projects={studioProjects} onEdit={() => setEditing({ id: r.id, p: api.inputFrom(r) })} onChanged={reload} />
          ))}
        </ul>
      )}
    </>
  );
}

type ProjectOption = { id: string; name: string };

function Row({ r, projects, onEdit, onChanged }: { r: api.AgreementRow; projects: ProjectOption[]; onEdit: () => void; onChanged: () => void }) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const link = api.packageLink(r.token);
  return (
    <li className="rounded-[22px] border border-[var(--line)] bg-white px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-[240px]">
          <p className="text-[15px] font-semibold text-[var(--ink)]">
            {couple(r.name_a, r.name_b)}
            {r.event_date ? <span className="font-normal text-[var(--slate)]"> · {formatDate(r.event_date)}</span> : null}
          </p>
          <p className="text-[13px] text-[var(--slate)]">
            {r.items.map((i) => i.name).join(" · ")} · {peso(r.total_value)}
          </p>
          {r.event_id ? (
            <p className="text-[13px] text-[var(--slate)]">
              Project:{" "}
              <Link to={`/studio/projects?project=${r.event_id}`} className="text-link">
                {projects.find((x) => x.id === r.event_id)?.name ?? "Open project"}
              </Link>
            </p>
          ) : null}
          {r.status === "signed" && r.signed_at ? (
            <p className="mt-1 text-[13px] text-[var(--slate)]">
              Signed by {r.signer2_name ? `${r.signer_name} and ${r.signer2_name}` : r.signer_name} on {formatDate(r.signed_at)}
              {r.emailed_at ? " · copies emailed" : " · copies not emailed yet"}
            </p>
          ) : null}
        </div>
        <StatusPill tone={r.status === "signed" ? "lime" : "grey"}>{r.status === "signed" ? "Signed" : "Draft"}</StatusPill>
        <div className="flex flex-wrap gap-2">
          <a href={`/package/${r.token}`} target="_blank" rel="noopener">
            <PillButton tone="dark">{r.status === "signed" ? "View" : "Open"}</PillButton>
          </a>
          <PillButton
            onClick={async () => {
              await navigator.clipboard.writeText(link).catch(() => {});
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </PillButton>
          {r.status === "signed" ? <PillButton onClick={() => setOpen(!open)}>{open ? "Close" : "Next steps"}</PillButton> : null}
          {r.status === "draft" ? (
            <>
              <PillButton onClick={onEdit}>Edit</PillButton>
              <PillButton
                tone="danger"
                onClick={async () => {
                  if (!window.confirm(`Delete ${couple(r.name_a, r.name_b)}’s draft agreement?`)) return;
                  try {
                    await api.deleteAgreement(r.id);
                    onChanged();
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Couldn’t delete it.");
                  }
                }}
              >
                Delete
              </PillButton>
            </>
          ) : null}
        </div>
      </div>
      {error ? <ErrorText>{error}</ErrorText> : null}
      {open && r.status === "signed" ? <ProgressPanel r={r} projects={projects} onChanged={onChanged} /> : null}
    </li>
  );
}

const STATUSES: StageStatus[] = ["locked", "open", "submitted", "designing", "review", "approved"];
const STUDIO_STATUS: Record<StageStatus, string> = {
  locked: "Not open yet",
  open: "Form open",
  submitted: "Details in",
  designing: "Designing",
  review: "Sent for approval",
  approved: "Approved",
};

/** After signing: the group chat, payments, and each stage (what they sent, and where it's at). */
function ProgressPanel({ r, projects, onChanged }: { r: api.AgreementRow; projects: ProjectOption[]; onChanged: () => void }) {
  const [progress, setProgress] = useState<Progress>(r.progress ?? {});
  const [details, setDetails] = useState<api.AgreementRow["details"]>(r.details ?? {});
  const [eventId, setEventId] = useState(r.event_id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stages = stagesFor(r.items, { print: r.extras.length > 0, gift: !!r.gift?.trim() });
  const order = stages.map((x) => x.id);
  const price = priceOf({ agreed: r.agreed_price ?? r.total_value, discountPct: r.discount_pct ?? 0, depositPct: r.deposit_pct ?? 50 });

  const save = async (next: Progress) => {
    setBusy(true);
    setError(null);
    try {
      await api.saveProgress(r.id, next);
      setProgress(next);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t save.");
    }
    setBusy(false);
  };
  const now = () => new Date().toISOString();

  return (
    <div className="mt-4 border-t border-[var(--line)] pt-4">
      <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-[14px]">
        <span className="flex-1 basis-[160px]">
          Their project
          <span className="block text-[12px] text-[var(--slate)]">The Studio project we build their pieces in.</span>
        </span>
        <div className="w-[260px]">
          <Select
            value={eventId}
            disabled={busy}
            onChange={async (e) => {
              const next = e.target.value;
              setBusy(true);
              setError(null);
              try {
                await api.linkProject(r.id, next || null);
                setEventId(next);
                onChanged();
              } catch (err) {
                setError(err instanceof Error ? err.message : "Couldn’t link the project.");
              }
              setBusy(false);
            }}
          >
            <option value="">None yet</option>
            {projects.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
            {eventId && !projects.some((x) => x.id === eventId) ? <option value={eventId}>A project not in your list</option> : null}
          </Select>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {[
          { label: "Viber group created", on: !!progress.gc_at, set: (v: boolean) => save({ ...progress, gc_at: v ? now() : null }) },
          { label: `${price.balance > 0 ? "Downpayment" : "Full payment"} received · ${peso(price.deposit)}`, hint: "Opens their first form.", on: !!progress.deposit_at, set: (v: boolean) => save(api.withDeposit(progress, order, v)) },
          ...(price.balance > 0 ? [{ label: `Balance received · ${peso(price.balance)}`, hint: "Before the website goes live.", on: !!progress.balance_at, set: (v: boolean) => save({ ...progress, balance_at: v ? now() : null }) }] : []),
        ].map((t) => (
          <div key={t.label} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-[14px]">
            <span>
              {t.label}
              {t.hint ? <span className="block text-[12px] text-[var(--slate)]">{t.hint}</span> : null}
            </span>
            <Toggle checked={t.on} onChange={(v) => !busy && t.set(v)} label={t.label} />
          </div>
        ))}
      </div>

      <ol className="mt-4 space-y-3">
        {stages.map((st, n) => {
          const status = progress.stages?.[st.id]?.status ?? "locked";
          const answers = details[st.id] ?? {};
          // Photo fields always show, so we can add photos they sent us in Viber.
          const photoFields = st.fields.filter((f) => f.type === "photos" && !(f.hideWhen && answers[f.hideWhen.key] === f.hideWhen.value));
          const filled = st.fields.filter((f) => {
            if (f.type === "photos") return false;
            const v = answers[f.key];
            const link = String(answers[`${f.key}_link`] ?? "").trim();
            return (Array.isArray(v) ? v.length > 0 : !!v?.toString().trim()) || !!link;
          });
          return (
            <li key={st.id} className="rounded-xl border border-[var(--line)] px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[14px] font-semibold text-[var(--ink)]">
                  {n + 1}. {st.title}
                  <span className="ml-2 font-normal text-[var(--slate)]">They see: {STATUS_LABEL[status]}</span>
                </p>
                <div className="w-[200px]">
                  <Select value={status} disabled={busy} onChange={(e) => save(api.withStage(progress, order, st.id, e.target.value as StageStatus))}>
                    {STATUSES.map((x) => (
                      <option key={x} value={x}>
                        {STUDIO_STATUS[x]}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              {filled.length || photoFields.length ? (
                <dl className="mt-3 grid gap-2 text-[13px] md:grid-cols-2">
                  {filled.map((f) => (
                    <div key={f.key} className={f.type === "textarea" ? "md:col-span-2" : ""}>
                      <dt className="text-[var(--slate)]">{f.label}</dt>
                      <dd className="whitespace-pre-line text-[var(--ink)]">{answers[f.key]}</dd>
                    </div>
                  ))}
                  {photoFields.map((f) => (
                    <PhotoField
                      key={f.key}
                      r={r}
                      stage={st.id}
                      field={f}
                      urls={Array.isArray(answers[f.key]) ? (answers[f.key] as string[]) : []}
                      link={String(answers[`${f.key}_link`] ?? "").trim()}
                      onSaved={(next) => {
                        setDetails(next);
                        onChanged();
                      }}
                    />
                  ))}
                </dl>
              ) : null}
            </li>
          );
        })}
      </ol>
      {error ? <ErrorText>{error}</ErrorText> : null}
    </div>
  );
}

/** One photo field after signing: what they uploaded or linked, and photos we add for them. */
function PhotoField({
  r,
  stage,
  field,
  urls,
  link,
  onSaved,
}: {
  r: api.AgreementRow;
  stage: StageId;
  field: FormField;
  urls: string[];
  link: string;
  onSaved: (details: api.AgreementRow["details"]) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const max = field.max ?? 5;

  const save = async (next: string[], label: string) => {
    setBusy(label);
    setError(null);
    try {
      onSaved(await api.setDetailPhotos(r.id, stage, field.key, next));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t save.");
    }
    setBusy(null);
  };
  const add = async (files: FileList) => {
    const list = Array.from(files).slice(0, Math.max(0, max - urls.length));
    if (!list.length) return setError(`Up to ${max} photos here.`);
    setBusy("Uploading…");
    setError(null);
    try {
      const added: string[] = [];
      for (const f of list) added.push(await api.uploadDetailPhoto(r.token, f));
      await save([...urls, ...added], "Saving…");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t upload that photo.");
      setBusy(null);
    }
  };

  return (
    <div className="md:col-span-2">
      <dt className="text-[var(--slate)]">
        {field.label}
        <span className="ml-1.5">
          · {urls.length ? `${urls.length} of ${max}` : `none yet, up to ${max}`}
        </span>
      </dt>
      {link ? (
        <dd>
          <a href={link} target="_blank" rel="noopener" className="text-link break-all">
            {link}
          </a>
        </dd>
      ) : null}
      <dd className="mt-1 flex flex-wrap items-center gap-2">
        {urls.map((url) => (
          <span key={url} className="group relative">
            <a href={url} target="_blank" rel="noopener">
              <img src={url} alt="" className="h-16 w-16 rounded-md object-cover" />
            </a>
            <button
              type="button"
              aria-label="Remove photo"
              disabled={!!busy}
              onClick={() => window.confirm("Remove this photo? They won’t see it on their form either.") && save(urls.filter((x) => x !== url), "Saving…")}
              className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[var(--ink)] text-[12px] leading-none text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100"
            >
              <i className="ri-close-line" />
            </button>
          </span>
        ))}
        {urls.length < max ? (
          <label className={`grid h-16 w-16 cursor-pointer place-items-center rounded-md border border-dashed border-[var(--line)] text-center text-[11px] text-[var(--slate)] ${busy ? "pointer-events-none opacity-60" : ""}`}>
            {busy ?? (
              <span>
                <i className="ri-add-line block text-[18px]" />
                Add
              </span>
            )}
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                if (e.target.files?.length) add(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        ) : null}
      </dd>
      {error ? <ErrorText>{error}</ErrorText> : null}
    </div>
  );
}

function Editor({
  initial,
  projects,
  onCancel,
  onSaved,
}: {
  initial: { id: string | null; p: api.AgreementInput };
  projects: { id: string; name: string }[];
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [p, setP] = useState(initial.p);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof api.AgreementInput>(k: K, v: api.AgreementInput[K]) => setP((x) => ({ ...x, [k]: v }));

  const pick = (group: ItemGroup) => p.itemIds.find((id) => itemById(id)?.group === group) ?? "";
  const choose = (group: ItemGroup, id: string) => set("itemIds", [...p.itemIds.filter((x) => itemById(x)?.group !== group), ...(id ? [id] : [])]);
  const total = useMemo(() => p.itemIds.reduce((t, id) => t + (itemById(id)?.price ?? 0), 0), [p.itemIds]);
  const isBest = BEST.every((id) => p.itemIds.includes(id)) && p.itemIds.length === BEST.length;

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.saveAgreement(initial.id, p);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t save.");
    }
    setBusy(false);
  };

  return (
    <div className="mb-6 rounded-[22px] border border-[var(--line)] bg-white p-5 md:p-6">
      <h2 className="font-display text-[1.35rem] font-semibold text-[var(--ink)]">{initial.id ? "Edit agreement" : "New agreement"}</h2>

      <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--slate)]">Who it’s for</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Field label="Name">
          <Input value={p.name_a} onChange={(e) => set("name_a", e.target.value)} placeholder="Ana" />
        </Field>
        <Field label="Partner’s name" hint="Leave empty for a debut or birthday.">
          <Input value={p.name_b} onChange={(e) => set("name_b", e.target.value)} placeholder="Marco" />
        </Field>
        <Field label="Email" hint="Their signed copy goes here.">
          <Input type="email" value={p.email} onChange={(e) => set("email", e.target.value)} />
          <EmailHint value={p.email} onFix={(v) => set("email", v)} />
        </Field>
        <Field label="Mobile">
          <Input value={p.phone} onChange={(e) => set("phone", e.target.value)} />
        </Field>
        <Field label="Celebration">
          <Select value={p.event_type} onChange={(e) => set("event_type", e.target.value)}>
            <option value="wedding">Wedding</option>
            <option value="debut">Debut</option>
            <option value="birthday">Birthday</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Date">
          <Input type="date" value={p.event_date} onChange={(e) => set("event_date", e.target.value)} />
        </Field>
        <Field label="Venue">
          <Input value={p.venue} onChange={(e) => set("venue", e.target.value)} />
        </Field>
        <Field label="City">
          <Input value={p.city} onChange={(e) => set("city", e.target.value)} />
        </Field>
      </div>

      <p className="mt-7 text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--slate)]">Make it theirs</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div>
          <span className="mb-1.5 block text-[14px] font-medium text-[var(--ink)]">Their colours</span>
          <div className="flex flex-wrap items-center gap-2">
            {p.colours.map((c, i) => (
              <span key={i} className="flex items-center gap-1 rounded-full border border-[var(--line)] py-1 pl-1 pr-2">
                <input
                  type="color"
                  value={c}
                  onChange={(e) => set("colours", p.colours.map((x, j) => (j === i ? e.target.value : x)))}
                  className="h-7 w-7 cursor-pointer rounded-full border-0 bg-transparent p-0"
                  aria-label={`Colour ${i + 1}`}
                />
                <button type="button" onClick={() => set("colours", p.colours.filter((_, j) => j !== i))} aria-label="Remove colour" className="text-[var(--slate)]">
                  <i className="ri-close-line" />
                </button>
              </span>
            ))}
            {p.colours.length < 3 ? (
              <PillButton type="button" onClick={() => set("colours", [...p.colours, "#7a8b6f"])}>
                Add colour
              </PillButton>
            ) : null}
          </div>
          <span className="mt-1 block text-[12px] text-[var(--slate)]">The first one colours their page and the seal with their initials.</span>
        </div>
        <div>
          <span className="mb-1.5 block text-[14px] font-medium text-[var(--ink)]">A photo of them</span>
          <div className="flex items-center gap-3">
            {p.photo_url ? <img src={p.photo_url} alt="" className="h-16 w-14 rounded-md object-cover" /> : null}
            <label className="inline-flex cursor-pointer items-center rounded-full border border-[var(--ink)] px-4 py-1.5 text-[13px] font-medium text-[var(--ink)]">
              {uploading ? "Uploading…" : p.photo_url ? "Change" : "Upload"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  setUploading(true);
                  try {
                    set("photo_url", await api.uploadAgreementPhoto(f));
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Couldn’t upload the photo.");
                  }
                  setUploading(false);
                }}
              />
            </label>
            {p.photo_url ? (
              <button type="button" className="text-link text-[13px]" onClick={() => set("photo_url", null)}>
                Remove
              </button>
            ) : null}
          </div>
          <span className="mt-1 block text-[12px] text-[var(--slate)]">On their cover. Without one, the cover shows their initials in a seal.</span>
        </div>
        <div className="md:col-span-2">
          <Field label="A note to them" hint="The first thing they read after their names. Optional.">
            <Textarea value={p.note} onChange={(e) => set("note", e.target.value)} className="min-h-[96px]" />
          </Field>
        </div>
        <Field label="Note signed by">
          <Input value={p.note_from} onChange={(e) => set("note_from", e.target.value)} />
        </Field>
        <Field label="Prepared by" hint="Shown on the agreement, for The RSVP Studio.">
          <Input value={p.studio_signer} onChange={(e) => set("studio_signer", e.target.value)} />
        </Field>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--slate)]">Their package</p>
        {!isBest ? (
          <button type="button" className="text-[13px] text-[var(--acc-blue)]" onClick={() => set("itemIds", [...BEST])}>
            Use our best package
          </button>
        ) : (
          <span className="text-[13px] text-[var(--slate)]">Our best package</span>
        )}
      </div>
      <div className="mt-3 grid gap-4 md:grid-cols-3">
        {GROUPS.map(({ group, label }) => (
          <Field key={group} label={label}>
            <Select value={pick(group)} onChange={(e) => choose(group, e.target.value)}>
              <option value="">Not included</option>
              {CATALOG[group].map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} · {peso(i.price)}
                </option>
              ))}
            </Select>
          </Field>
        ))}
      </div>
      <p className="mt-3 text-[14px] text-[var(--ink)]">
        Total value <strong>{peso(total)}</strong>
      </p>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <Field label="A gift from us" hint="Shown on their page as a gift, outside the package and its prices. Leave empty for none.">
            <Input value={p.gift} onChange={(e) => set("gift", e.target.value)} />
          </Field>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--line)] px-4 py-3 text-[14px]">
          <span>
            Show printed stationery as optional
            <span className="block text-[12px] text-[var(--slate)]">Not included; its own fee, printing on top.</span>
          </span>
          <Toggle checked={p.showExtras} onChange={(v) => set("showExtras", v)} label="Show printed stationery as optional" />
        </div>
        <Field label="Package name" hint="How we name it to them: “The package we’re giving you is our …”">
          <Input value={p.package_name} onChange={(e) => set("package_name", e.target.value)} />
        </Field>
        <Field label="Agreed price" hint={`Empty = the total value, ${peso(total)}.`}>
          <Input inputMode="numeric" value={p.agreed_price} onChange={(e) => set("agreed_price", e.target.value)} placeholder="₱10,000" />
        </Field>
        <Field label="Discount, %">
          <Input inputMode="numeric" value={p.discount_pct} onChange={(e) => set("discount_pct", e.target.value)} />
        </Field>
        <Field label="Paid to start, %" hint="100 = paid in full first. Non-refundable. Any balance is due before the website goes live.">
          <Input inputMode="numeric" value={p.deposit_pct} onChange={(e) => set("deposit_pct", e.target.value)} />
        </Field>
        <p className="text-[14px] text-[var(--ink)] md:col-span-2">
          {(() => {
            const n = (v: string) => Math.round(Number(v.replace(/[^\d.]/g, "")) || 0);
            const x = priceOf({ agreed: p.agreed_price.trim() ? n(p.agreed_price) : total, discountPct: n(p.discount_pct), depositPct: n(p.deposit_pct) });
            return (
              <>
                Their price <strong>{peso(x.price)}</strong> · {x.balance > 0 ? `downpayment ${peso(x.deposit)} · balance ${peso(x.balance)}` : "paid in full before we start"}
              </>
            );
          })()}
        </p>
        <Field label="Work starts" hint="Their timeline counts from here until they sign.">
          <Input type="date" value={p.start_date} onChange={(e) => set("start_date", e.target.value)} />
        </Field>
        <Field label="Their project">
          <Select value={p.event_id} onChange={(e) => set("event_id", e.target.value)}>
            <option value="">None yet</option>
            {projects.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {error ? (
        <div className="mt-4">
          <ErrorText>{error}</ErrorText>
        </div>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-2">
        <PillButton tone="dark" onClick={save} disabled={busy || uploading}>
          {busy ? "Saving…" : "Save"}
        </PillButton>
        <PillButton onClick={onCancel}>Cancel</PillButton>
      </div>
    </div>
  );
}
