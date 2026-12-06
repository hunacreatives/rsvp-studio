import { useState } from "react";
import type { ScheduleItem, EventContent } from "../../content/types";
import { atClock, clockOf, dayOf } from "../../content/scheduleTime";
import { parseEventDate } from "../../content/parseEventDate";
import { FormField, inputStyle, textareaStyle } from "../components/FormField";
import { ListEditor } from "../components/ListEditor";
import { LISTS } from "../pageEdit";
import TimeSelect from "@/components/fields/TimeSelect";
import DateInput from "@/components/fields/DateInput";

interface ScheduleFieldsProps {
  content: EventContent;
  onChange: (next: EventContent) => void;
  /** False when the design shows only each item's name and time (no "Details" box then). */
  details?: boolean;
}

// Most events are one day: each item asks only for its time (and an optional end), and goes on the
// event's date. "Change day" is there for the odd item on another day (a welcome dinner the night
// before). Times are stored as "YYYY-MM-DDTHH:mm" local strings (content/scheduleTime.ts).

const shortDay = (day: string) => (day ? parseEventDate(day).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) : "");

function TimeRow({ item, eventDate, update }: { item: ScheduleItem; eventDate: string; update: (patch: Partial<ScheduleItem>) => void }) {
  const eventDay = dayOf(eventDate);
  // a day picked before any time is set lives here (a bare date would read as midnight)
  const [heldDay, setHeldDay] = useState("");
  const day = dayOf(item.startTime) || heldDay || eventDay;
  const [pickDay, setPickDay] = useState(false);
  const otherDay = !!day && day !== eventDay;
  const showDay = pickDay || otherDay || !day;
  const setDay = (d: string) => {
    const start = clockOf(item.startTime);
    const end = clockOf(item.endTime);
    setHeldDay(d);
    if (start) update({ startTime: atClock(d, start), endTime: end ? atClock(d, end) || undefined : undefined });
  };
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <FormField label="Time">
          <TimeSelect style={inputStyle} value={clockOf(item.startTime)} disabled={!day} onChange={(v) => update({ startTime: atClock(day, v), ...(v ? {} : { endTime: undefined }) })} />
        </FormField>
        <FormField label="Ends (optional)">
          <TimeSelect style={inputStyle} emptyLabel="No end time" value={clockOf(item.endTime)} disabled={!day || !clockOf(item.startTime)} onChange={(v) => update({ endTime: v ? atClock(day, v) : undefined })} />
        </FormField>
      </div>
      {showDay ? (
        <FormField label="Day" hint={!day ? "Set your event’s date in Date & venue, or pick this item’s day here." : undefined}>
          <DateInput style={inputStyle} value={day} onChange={setDay} />
        </FormField>
      ) : (
        <p style={{ margin: "-4px 0 14px", fontSize: 13, color: "var(--slate)" }}>
          On {shortDay(day)}
          {" · "}
          <button type="button" onClick={() => setPickDay(true)} style={{ padding: 0, border: 0, background: "none", font: "inherit", color: "var(--ink)", textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer" }}>
            Change day
          </button>
        </p>
      )}
    </>
  );
}

export default function ScheduleFields({ content, onChange, details = true }: ScheduleFieldsProps) {
  return (
    <>
      {content.schedule.length > 1 ? <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--slate)" }}>Your site lists these in time order.</p> : null}
      <ListEditor<ScheduleItem>
        items={content.schedule}
        onChange={(schedule) => onChange({ ...content, schedule })}
        list="schedule"
        createItem={() => LISTS.schedule.create(content) as never}
        addLabel="Add schedule item"
        emptyLabel="No schedule items yet."
        renderItem={(item, update) => (
          <div>
            <FormField label="What’s happening?">
              <input style={inputStyle} placeholder="Ceremony, Dinner, Cake cutting…" value={item.label} onChange={(e) => update({ label: e.target.value })} />
            </FormField>
            <TimeRow item={item} eventDate={content.eventDate} update={update} />
            {details ? (
              <FormField label="Details (optional)">
                <textarea style={textareaStyle} value={item.description ?? ""} onChange={(e) => update({ description: e.target.value || undefined })} />
              </FormField>
            ) : null}
          </div>
        )}
      />
    </>
  );
}
