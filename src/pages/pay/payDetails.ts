// The "GCash, Maya or bank app" option on /pay. Each is an InstaPay QR Ph code, so any
// e-wallet or bank app can pay any of them (paying within the same bank or wallet is free;
// others may charge a transfer fee). The codes carry no amount: the customer types it.
//   qr      transparent PNG, shown on the page (on a white tile)
//   qrSave  same code on white: what "Save QR" downloads, so it still scans when uploaded
//           into an app (a transparent PNG can turn black-on-black in a phone gallery)
// `id` is saved as the payment's method, so Studio says which account to check.

export type PayAccount = { id: "gcash" | "bdo" | "bpi"; label: string; shownAs: string; qr: string; qrSave: string };

export const PAY_ACCOUNTS: PayAccount[] = [
  { id: "gcash", label: "GCash", shownAs: "FR****S FI*L R.", qr: "/pay/qr-gcash.png", qrSave: "/pay/qr-gcash-save.png" },
  { id: "bdo", label: "BDO", shownAs: "TheRSVPStudio", qr: "/pay/qr-bdo.png", qrSave: "/pay/qr-bdo-save.png" },
  { id: "bpi", label: "BPI", shownAs: "RSVPStudio", qr: "/pay/qr-bpi.png", qrSave: "/pay/qr-bpi-save.png" },
];

/** "We'll confirm it …" */
export const CONFIRM_WINDOW = "within a few hours (9 AM to 9 PM)";
