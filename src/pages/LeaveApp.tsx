import { useEffect } from "react";

/** The 2027 quiz is its own page (public/2027/index.html), not part of this app. Someone who comes back
 *  to /2027 or /2027/<character> from inside the app (after signing in) gets that page for real. */
export default function LeaveApp() {
  useEffect(() => {
    const { pathname, search } = window.location;
    const who = pathname.split("/")[2];
    const query = new URLSearchParams(search);
    if (who) query.set("who", who);
    // Straight to the file, so a missing rewrite can never send anyone round in a circle.
    window.location.replace(`/2027/index.html${query.size ? `?${query}` : ""}`);
  }, []);
  return null;
}
