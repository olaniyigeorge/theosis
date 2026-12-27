import { test } from "node:test";
import assert from "node:assert/strict";
import { discover as match, labels } from "./genesis.ts";
import seed from "../../../api/app/seed/stories.json" with { type: "json" };
const { people, families } = seed;
const ids = Object.keys(people);
const discover = (q) => match(q, people);

test("situations open the relevant episode, including later episodes", () => {
  for (const [query, ref] of [
    ["I feel forgotten by someone I helped", "40:9-23"],
    ["I was falsely accused", "39:7-23"],
    ["My family betrayed me", "37:18-36"],
    ["I'm waiting on a promise", "15:1-6"],
    ["I'm grieving the loss of my mother", "24:62-67"],
    ["I feel unloved", "29:30-35"],
  ])
    assert.equal(discover(query)[0]?.episode[1], ref, query);
  assert.deepEqual(discover("sunshine"), []);
});
test("every season links to distinct people and valid stories", () => {
  for (const label of labels) {
    const matches = discover(label);
    assert.ok(matches.length > 0);
    assert.equal(matches.length, new Set(matches.map((m) => m.id)).size);
    for (const m of matches) {
      assert.equal(people[m.id].episodes[m.index], m.episode);
      assert.ok(m.shared.includes(label));
    }
  }
});
test("the tree covers every profile and cites every relationship", () => {
  const members = new Set();
  for (const { couple, marriage, children } of families) {
    assert.match(marriage, /^\d+:\d+/);
    for (const id of couple) members.add(id);
    for (const [child, ref] of children) {
      members.add(child);
      assert.match(ref, /^\d+:\d+/);
    }
  }
  for (const id of ids) assert.ok(members.has(id));
});
