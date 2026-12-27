// When the 2027 quiz (public/2027) and its match are open. The same times as api/_lib/quiz-2027-meet.ts.

const OPENS = Date.UTC(2026, 11, 27, 14, 10); // Dec 27 2026, 10:10 PM in Manila
const MATCHES = [
  { closes: Date.UTC(2027, 0, 1, 4), day: "January\u00a01" }, // sign-ups close at noon in Manila
  { closes: Date.UTC(2027, 0, 5, 4), day: "January\u00a05" },
];

/** Open to everyone from Dec 27, 10:10 PM. A tester who opened /2027?early=bunny in this browser sees it earlier (the quiz keeps that). */
export function quizOpen() {
  if (Date.now() >= OPENS) return true;
  try {
    return !!localStorage.getItem("quiz-2027-early");
  } catch {
    return false;
  }
}

/** The next match people can still sign up for, or null once both are closed. */
export const nextMatch = () => MATCHES.find((m) => Date.now() < m.closes)?.day ?? null;
