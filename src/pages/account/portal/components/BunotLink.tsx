import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { exchangeForEvent, isChristmasDesign } from "@/pages/tools/bunot/api";

// An event's page → its monito monita in Bunot (/tools/monito-monita). For a host who made the
// Christmas invite first: "Add a monito monita" starts an exchange already linked to this invite
// (NewExchange ?event=). Once linked, it opens the exchange. Shown on a Christmas design, or
// whenever an exchange is linked.

export default function BunotLink({ eventId, templateId }: { eventId: string; templateId: string | null }) {
  const [group, setGroup] = useState<{ id: string } | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    exchangeForEvent(eventId)
      .then((g) => alive && setGroup(g))
      .catch(() => alive && setGroup(null));
    return () => {
      alive = false;
    };
  }, [eventId]);
  if (group === undefined || (!group && !isChristmasDesign(templateId))) return null;
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#dcdce0] pt-4">
      <p className="min-w-0 flex-1 basis-[240px] text-[14px] text-[var(--slate)]">
        {group ? "Your monito monita is linked to this invite." : "Doing a monito monita? Guests who RSVP yes join the draw."}
      </p>
      <Link
        to={group ? `/tools/monito-monita/${group.id}` : `/tools/monito-monita/new?event=${eventId}`}
        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--ink)] bg-white px-4 py-2 text-[14px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-white md:min-h-0 md:py-1.5 md:text-[13px]"
      >
        <i className="ri-gift-line" aria-hidden /> {group ? "Open the exchange" : "Add a monito monita"}
      </Link>
    </div>
  );
}
