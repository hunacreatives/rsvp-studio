import type { EventContent } from "./types";

// When the RSVP form closes, and what guests read instead. Two rules, Manila time:
//  1. "ended": the day after the event date (content.eventDate), on every site, no setting needed.
//  2. "deadline": the day after the hosts' "Replies close on" date (content.rsvpDeadline, set in the builder's RSVP section).
// "ended" wins when both apply. api/wedding-rsvp.ts checks the same two rules (and returns the same wording).

export const manilaToday = () => new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);

const longDay = (iso: string, withYear = false) =>
  new Date(`${iso}T12:00:00+08:00`).toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric", ...(withYear ? { year: "numeric" } : {}), timeZone: "Asia/Manila" });

const DAY = /^\d{4}-\d{2}-\d{2}/;

/** "the wedding", "the party"…: the event in a guest's words, by occasion. */
function eventNoun(content: Pick<EventContent, "occasion">) {
  switch (content.occasion) {
    case "wedding":
      return "wedding";
    case "birthday":
      return "party";
    case "engagement":
      return "engagement";
    default:
      return "celebration";
  }
}

export type RsvpClosedReason = "ended" | "deadline" | null;

export function rsvpWindow(content: EventContent) {
  const today = manilaToday();
  const deadline = content.rsvpDeadline && DAY.test(content.rsvpDeadline) ? content.rsvpDeadline.slice(0, 10) : null;
  const eventDay = content.eventDate && DAY.test(content.eventDate) ? content.eventDate.slice(0, 10) : null;
  const replyBy = deadline ? `Please reply by ${longDay(deadline)}.` : null;

  if (eventDay && eventDay < today) {
    // Last year's event (an old link someone found): say the year so the date isn't mistaken for the coming one.
    const day = longDay(eventDay, eventDay.slice(0, 4) !== today.slice(0, 4));
    return {
      closed: true,
      reason: "ended" as RsvpClosedReason,
      replyBy,
      closedText: `The ${eventNoun(content)} was on ${day}, so RSVPs are closed. Thank you to everyone who celebrated with us.`,
    };
  }
  if (deadline && deadline < today) {
    return {
      closed: true,
      reason: "deadline" as RsvpClosedReason,
      replyBy,
      closedText: `RSVPs closed on ${longDay(deadline)}. If you still need to reply, please contact the hosts.`,
    };
  }
  return { closed: false, reason: null as RsvpClosedReason, replyBy, closedText: null as string | null };
}
