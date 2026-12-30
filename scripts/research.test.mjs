import test from "node:test";
import assert from "node:assert/strict";
import chapter from "./fixtures/genesis35.json" with { type: "json" };
import catalog from "../apps/api/app/seed/lineages.json" with { type: "json" };
import { plan, update } from "./research.mjs";
import seed from "../apps/api/app/seed/stories.json" with { type: "json" };
const { families } = seed;

test("Genesis 35 adds ten children to the existing two, with both parents", () => {
  const first = update({}, () => chapter, 0);
  const links = Object.values(first).flat();
  assert.equal(links.length, 20);
  assert.deepEqual(
    links.filter((e) => e.child === "benjamin").map((e) => e.parent),
    ["jacob", "rachel"],
  );
  assert.deepEqual(Object.values(catalog)[0], links);
});
test("refresh is idempotent and rejects changed Scripture", () => {
  const complete = Object.fromEntries(
    plan.map((batch) => [batch.join("-"), []]),
  );
  Object.assign(complete, catalog);
  assert.deepEqual(
    update(complete, () => chapter, 0),
    complete,
  );
  assert.throws(
    () =>
      update(
        complete,
        () => ({ ...chapter, verses: chapter.verses.slice(1) }),
        0,
      ),
    /changed/,
  );
});
test("combined editorial and imported tree has no duplicate parents or cycles", () => {
  const edges = families.flatMap((f) =>
    f.couple.flatMap((parent) =>
      f.children.map(([child]) => ({ parent, child })),
    ),
  );
  for (const link of Object.values(catalog).flat()) {
    assert.match(link.ref, /^(Genesis|Exodus|Ruth) \d+:\d+(-\d+)?$/);
    edges.push(link);
  }
  function visit(person, seen = []) {
    assert(!seen.includes(person));
    const parents = edges
      .filter((e) => e.child === person)
      .map((e) => e.parent);
    assert.equal(new Set(parents).size, parents.length);
    assert(parents.length <= 2);
    parents.forEach((p) => visit(p, [...seen, person]));
  }
  for (const { child } of edges) visit(child);
});

import { generations } from "../apps/web/app/discovery/lineage.ts";

test("Isaac shows both branches through three levels without crossing into a fourth", () => {
  const links = Object.values(catalog)
    .flat()
    .map((e) => ({ source: e.parent, target: e.child, kind: "parent_of" }));
  for (const { couple, children } of families) {
    links.push({ source: couple[0], target: couple[1], kind: "spouse_of" });
    for (const source of couple)
      for (const [target] of children)
        links.push({ source, target, kind: "parent_of" });
  }
  const { parents, spouses, levels } = generations("isaac", links);
  assert.deepEqual(parents.map((e) => e.source).sort(), ["abraham", "sarah"]);
  assert.equal(spouses[0].target, "rebekah");
  assert.deepEqual(levels[0].map((e) => e.target).sort(), ["esau", "jacob"]);
  for (const name of ["eliphaz", "joseph", "dinah"])
    assert.ok(levels[1].some((e) => e.target === name));
  for (const name of ["ephraim", "teman", "pharez"])
    assert.ok(levels[2].some((e) => e.target === name));
  assert.equal(levels.length, 3);
  assert.equal(
    levels.flat().some((e) => e.target === "hamul"),
    false,
  );
});

test("Moses can trace three cited generations and continue from Levi", () => {
  const links = Object.values(catalog).flat().map(({parent, child, ref}) => ({
    source: parent, target: child, kind: "parent_of", ref,
  }));
  const { ancestors } = generations("moses", links);
  assert.deepEqual(ancestors.map(level => level.map(e => e.source).sort()), [
    ["amram", "jochebed"], ["kohath"], ["levi"],
  ]);
  assert.equal(ancestors[2][0].ref, "Genesis 46:11");
  assert.ok(generations("levi", links).parents.some(e => e.source === "jacob"));
});
