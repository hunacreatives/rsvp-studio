// The free Christmas party invites Bunot offers after setting up an exchange. Each is a design
// in templates/<id>; its card picture is public/event-templates/cards/<id>.webp.

export interface InviteChoice {
  id: string;
  label: string;
  line: string;
}

export const CHRISTMAS_INVITES: InviteChoice[] = [
  { id: "xmas-desk", label: "Office desk", line: "Tinsel on the keyboard, a ticket to tear." },
  { id: "xmas-table", label: "The gift table", line: "Noche Buena from above, a bowl of papers." },
  { id: "xmas-raffle", label: "Raffle night", line: "The drum, the prizes, your name inside." },
];
