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
  const seen = new Set([id, ...parents.map((e) => e.source)]);
  let frontier = new Set([id]);
  const levels: Relationship[][] = [];
  for (let depth = 0; depth < 3; depth++) {
    const children = ancestry.filter(
      (e) => frontier.has(e.source) && !seen.has(e.target),
    );
    if (!children.length) break;
    levels.push(children);
    frontier = new Set(children.map((e) => e.target));
    frontier.forEach((child) => seen.add(child));
  }
  return { parents, spouses, levels };
}
