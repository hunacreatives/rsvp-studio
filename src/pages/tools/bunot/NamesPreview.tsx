import type { Person } from "./api";

// The names exactly as Bunot read them: one chip per person, and a couple or family typed on one
// line ("Inah & AJ & JB") together in one outline marked "kept apart". Under the paste box while
// setting up, and on the "Draw names for these?" sheet. Before this, the box only showed a count,
// so a family read as one person ("Inah & AJ & JB & Albert & Thea") went unnoticed until after
// the draw, and organizers started the whole exchange again (Dec 2026).

export default function NamesPreview({ people, repeats = [] }: { people: Person[]; repeats?: string[] }) {
  if (!people.length) return null;
  const groups: Person[][] = [];
  const at = new Map<string, number>();
  for (const p of people) {
    if (!p.pair) groups.push([p]);
    else if (at.has(p.pair)) groups[at.get(p.pair)!].push(p);
    else {
      at.set(p.pair, groups.length);
      groups.push([p]);
    }
  }
  const households = groups.filter((g) => g.length > 1).length;
  return (
    <div>
      <p className="bn-read" style={{ marginTop: 0 }}>
        <b>{people.length}</b> {people.length === 1 ? "person" : "people"}
        {households ? ` · ${households} ${households === 1 ? "group" : "groups"} kept apart` : ""}
        {repeats.length ? ` · listed twice: ${repeats.join(", ")}. If that’s two people, add a last initial.` : ""}
      </p>
      <ul className="bn-asread" aria-label="The names, as read">
        {groups.map((g) =>
          g.length > 1 ? (
            <li key={g[0].name} className="bn-asread-house">
              {g.map((p) => (
                <span key={p.name} className="bn-asread-name">
                  {p.name}
                </span>
              ))}
              <small>kept apart</small>
            </li>
          ) : (
            <li key={g[0].name} className="bn-asread-name">
              {g[0].name}
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
