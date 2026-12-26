// Studio → Projects → 2027 quiz: who left their email before December 28 (supabase/quiz-2027-notify.sql).
// The table is closed to browsers, so it is read here. Runs inside api/pay-checkout.ts (?op=quiz-waiting).
// Staff get the number. Only the owner gets the addresses. Read only: the 8 AM job on December 28 emails
// each person once and deletes their address, so this list empties itself.
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

const db = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function quizWaitingHandler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "private, no-store");
  const token = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth } = await db.auth.getUser(token);
  if (!auth?.user) return res.status(401).json({ error: "Please sign in again." });
  const { data: me } = await db.from("profiles").select("is_staff, staff_role").eq("id", auth.user.id).maybeSingle();
  if (!me?.is_staff) return res.status(403).json({ error: "Staff only." });

  const owner = me.staff_role === "owner"; // same rule as is_owner() in supabase/team-roles.sql
  const { data, count, error } = await db.from("quiz2027_notify").select("email, created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(owner ? 500 : 1);
  if (error) return res.status(500).json({ error: "Couldn’t load the list." });
  return res.status(200).json({ count: count ?? 0, people: owner ? data : null });
}
