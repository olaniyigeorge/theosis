import type { People } from "./genesis";
export type Relationship = {
  source: string;
  target: string;
  kind: "parent_of" | "spouse_of";
  ref: string;
};
export type Catalog = { people: People; links: Relationship[] };
export function generations(id: string, links: Relationship[]) {
  const ancestry = links.filter((e) => e.kind === "parent_of");
  const parents = ancestry.filter((e) => e.target === id);
  const spouses = links.filter(
    (e) => e.kind === "spouse_of" && (e.source === id || e.target === id),
  );
  function walk(from: "source" | "target", to: "source" | "target") {
    const seen = new Set([id]);
    let frontier = new Set([id]);
    const levels: Relationship[][] = [];
    for (let depth = 0; depth < 3; depth++) {
      const next = ancestry.filter(
        (edge) => frontier.has(edge[from]) && !seen.has(edge[to]),
      );
      if (!next.length) break;
      levels.push(next);
      frontier = new Set(next.map((edge) => edge[to]));
      frontier.forEach((relative) => seen.add(relative));
    }
    return levels;
  }
  return {
    parents,
    spouses,
    ancestors: walk("target", "source"),
    levels: walk("source", "target"),
  };
}
