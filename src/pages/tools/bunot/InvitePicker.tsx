import { templateRegistry } from "@/pages/wedding-sites/engine/registry";
import { CHRISTMAS_INVITES } from "./invites";
import { niceDate, type MyInvite } from "./api";

// The party invite for an exchange: one the host already made on a Christmas design (listed
// first, as rows), or a new one from the three designs. Used when setting up an exchange
// (NewExchange) and on an exchange that has no invite yet (Dashboard).

export type InvitePick = { event: string } | { template: string };

/** Picking an invite another exchange uses moves it (bunot_set_event with move). An organizer who
 *  started over used to find their invite missing from this list, so the new exchange ended up
 *  without one and guests' RSVPs kept going to the old one. */
export const moveQuestion = (m: MyInvite, to: string) => ({
  title: "Move this invite?",
  body:
    m.groupName && m.groupName.trim().toLowerCase() === to.trim().toLowerCase()
      ? `Your other “${m.groupName}” uses it now. It moves to this one, and the other keeps its names without an invite.`
      : `“${m.groupName ?? "Another exchange"}” uses it now. It moves to “${to}”, and that one keeps its names without an invite.`,
  ok: "Move it",
});

export const samePick = (a: InvitePick | null, b: InvitePick) => !!a && ("event" in a ? "event" in b && a.event === b.event : "template" in b && a.template === b.template);

export default function InvitePicker({ mine, pick, onPick, disabled = false }: { mine: MyInvite[]; pick: InvitePick | null; onPick: (p: InvitePick) => void; disabled?: boolean }) {
  const designs = CHRISTMAS_INVITES.filter((c) => templateRegistry[c.id]);
  return (
    <>
      {mine.length ? (
        <>
          <p className="bn-label">Your invites</p>
          <div className="bn-mine">
            {mine.map((m) => {
              const p = { event: m.eventId };
              return (
                <button key={m.eventId} type="button" disabled={disabled} className={`bn-mine-row${samePick(pick, p) ? " on" : ""}`} onClick={() => onPick(p)}>
                  <span className="bn-mine-pic" style={{ backgroundImage: `url(/event-templates/cards/${m.templateId}.webp?v=2)` }} aria-hidden />
                  <span className="bn-mine-text">
                    <b>{m.name}</b>
                    <span>{[m.date ? niceDate(m.date, true) : "", m.live ? "Live" : "Not published yet", m.groupName ? `Used by “${m.groupName}”` : ""].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span className="dot" aria-hidden />
                </button>
              );
            })}
          </div>
          <p className="bn-label" style={{ marginTop: 22 }}>
            Or a new one
          </p>
        </>
      ) : null}
      <div className="bn-invites" style={mine.length ? { marginTop: 6 } : undefined}>
        {designs.map((c) => {
          const p = { template: c.id };
          return (
            <div key={c.id} className="bn-invite-cell">
              <button type="button" disabled={disabled} className={`bn-invite${samePick(pick, p) ? " on" : ""}`} onClick={() => onPick(p)}>
                <div className="bn-invite-pic" style={{ backgroundImage: `url(/event-templates/cards/${c.id}.webp?v=2)` }} />
                <div className="t">
                  <b>{c.label}</b>
                  <p>{c.line}</p>
                </div>
              </button>
              {/* the whole invite, as guests see it (opens beside this page, so nothing here is lost) */}
              <a className="bn-invite-prev" href={`/build/preview/${c.id}?from=bunot`}>
                See the whole invite ↗
              </a>
            </div>
          );
        })}
      </div>
    </>
  );
}
