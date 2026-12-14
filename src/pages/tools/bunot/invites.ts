// The free Christmas party invites Bunot offers after setting up an exchange (Dec 14 2026: the
// redesigns; the first three, xmas-desk/table/raffle, still render the invites made with them). Each is a design
// in templates/<id>; its card picture is public/event-templates/cards/<id>.webp.

export interface InviteChoice {
  id: string;
  label: string;
  line: string;
}

export const CHRISTMAS_INVITES: InviteChoice[] = [
  { id: "xmas-office", label: "Office desk", line: "An inter-office envelope that opens itself." },
  { id: "xmas-nochebuena", label: "The gift table", line: "Noche Buena by candlelight, the candles lighting one by one." },
  { id: "xmas-stage", label: "Raffle night", line: "The drum turns, your ticket tears off." },
  { id: "xmas-videoke", label: "Videoke night", line: "Your party’s name, sung on the TV." },
  { id: "xmas-medianoche", label: "Media Noche", line: "Twelve round fruits, counting to midnight." },
];
