// Each batch is an explicit KJV genealogy. Never infer kinship from proximity.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const books = { GEN: "Genesis", EXO: "Exodus", RUT: "Ruth" };
// Fingerprints of normalized chapters. Review wording changes before updating.
const fingerprints = {
  GEN36: "98ce30972709f4f204476bfc74a00298879061b76be5fe9b3d2ac1125c0dd6ca",
  GEN35: "ecb12dc03c6e2e4f7b29888f74920fc6f52209a5d49efa6378cd208544a95d08",
  GEN46: "01274b0c0520edd91bc262a6279ecb5441c2718d1bf80594c4426e48b9740819",
  EXO6: "bb4d995e67aaaa7b4e8e831ef9774a754d363f7d8acf5d141a1ec061bed7bf66",
  RUT4: "e72cebfd8feba3d6ffbdc332385755fe23a0f2f9aaee7d48a5305bd461c0afb5",
  GEN11: "77dcd9ca399cb02d12a0d1df786ddf93b107e29f7524aca6b30d83579f1e8157",
  GEN5: "09efd68523b09f2a1f6c17ed457e944def60e1f31ac1a53aca9ed8ee5f3b4bcc",
  GEN10: "7af391e71012b2ada486d09bdd10a1f888fcea6c369933515ba9c854dcccab7f",
};
export const plan = [
  ["GEN35", 23, 24, 25, 26],
  ["GEN36", 11, 12, 13],
  ...[11, 12, 20, 21, 9, 10, 13, 14, 16, 17, 23, 24].map((n) => ["GEN46", n]),
  ...[17, 18, 19, 20, 21, 22, 23, 24].map((n) => ["EXO6", n]),
  ...[19, 20, 21, 22].map((n) => ["RUT4", n]),
  ...[26, 24, 22, 20, 18, 16, 14, 12, 10].map((n) => ["GEN11", n]),
  ...[32, 28, 25, 21, 18, 15, 12, 9, 6, 3].map((n) => ["GEN5", n]),
  ...[2, 3, 4, 6, 7, 8, 22, 23].map((n) => ["GEN10", n]),
];

export function extract([source, ...numbers], data) {
  const code = source.slice(0, 3),
    chapter = Number(source.slice(3));
  assert.equal(data.translation.identifier, "kjv");
  const verses = data.verses.map((v) => {
    assert.equal(v.book_id, code);
    assert.equal(v.chapter, chapter);
    return [v.verse, v.text.replace(/\s+/g, " ").trim()];
  });
  assert.equal(
    createHash("sha256").update(JSON.stringify(verses)).digest("hex"),
    fingerprints[source],
    "KJV chapter changed; check source before importing",
  );
  const lines = new Map(verses);
  const edges = [];
  for (const n of numbers) {
    const line = lines.get(n);
    const start = source === "GEN35" ? 22 : n;
    const end = source === "GEN5" && n === 28 ? 29 : n;
    const ref =
      books[code] +
      " " +
      chapter +
      ":" +
      start +
      (end === start ? "" : "-" + end);
    const text = Array.from({ length: end - start + 1 }, (_, i) =>
      lines.get(start + i),
    ).join(" ");
    const add = (parent, child) => {
      if (source === "GEN10" && child === "Arphaxad") return; // Already linked in Genesis 11.
      assert.match(parent, /^[A-Z][a-z]+$/);
      assert.match(child, /^[A-Z][a-z]+$/);
      assert(text.includes(parent) && text.includes(child));
      const id = (name) => {
        if (name === "Abram") return "abraham";
        if (name === "Hezron" && n === 9 && source === "GEN46")
          return "hezron-reuben";
        if (name === "Nahor" && n === 26) return "nahor-terah";
        if (name === "Job") return "job-issachar";
        return name.toLowerCase();
      };
      edges.push({ parent: id(parent), child: id(child), ref });
    };
    const names = (s) => s.split(/, (?:and )?| and /);
    if (source === "GEN36" && n === 12) {
      add("Eliphaz", "Amalek");
      add("Timna", "Amalek");
    } else if (source === "GEN35") {
      const [, mother, list] = line.match(/sons of (\w+).*?; ([^:]+)/);
      for (const child of names(list.replace(", Jacob’s firstborn", ""))) {
        // Joseph and Judah already have both parents in the editorial data.
        if (!["Judah", "Joseph"].includes(child)) {
          add("Jacob", child);
          add(mother, child);
        }
      }
    } else if (source === "GEN46" && n === 20) {
      const [, list, mother] = line.match(
        /born (.+?), which (\w+) the daughter/,
      );
      for (const child of names(list)) {
        add("Joseph", child);
        add(mother, child);
      }
    } else if (source === "EXO6" && [20, 23].includes(n)) {
      const [, father, mother, list] = line.match(
        /^And (\w+) took him (\w+).*?bare him ([^:.]+)/,
      );
      for (const child of names(list)) {
        add(father, child);
        add(mother, child);
      }
    } else if (
      ["GEN46", "GEN10", "EXO6", "GEN36"].includes(source) &&
      !line.includes(" begat ")
    ) {
      for (const [, parent, list] of line.matchAll(
        /(?:sons|children) of (\w+)(?:; | were )([^:.]+)/g,
      )) {
        for (const child of names(
          list
            .replace(/ the son of .*|, according to .*/, "")
            .replace(" their sister", ""),
        ))
          add(parent, child);
      }
    } else if (source === "RUT4") {
      for (const [, parent, child] of line.matchAll(/(\w+) begat (\w+)/g))
        add(parent, child);
    } else if (source === "GEN5" && [3, 28].includes(n)) {
      add(line.split(" ")[1], text.match(/called his name (\w+)/)[1]);
    } else {
      const [, father, list] = line.match(/(?:^And |: )(\w+).*?begat ([^:.]+)/);
      for (const child of names(list.replace(/ two years after .*/, "")))
        add(father, child);
    }
    assert(
      edges.some((e) => e.ref === ref),
      "No relationships found for " + ref,
    );
  }
  return edges;
}

export function update(catalog, fetchChapter, slot) {
  const key = (batch) => batch.join("-");
  const batch =
    plan.find((b) => !Object.hasOwn(catalog, key(b))) ??
    plan[slot % plan.length];
  const edges = extract(batch, fetchChapter(batch[0]));
  const next = { ...catalog, [key(batch)]: edges };
  const parents = new Map();
  for (const { parent, child } of Object.values(next).flat()) {
    const list = parents.get(child) ?? [];
    assert(
      !list.includes(parent) && list.length < 2,
      "Duplicate or conflicting parent for " + child,
    );
    parents.set(child, [...list, parent]);
  }
  function check(id, path) {
    assert(!path.includes(id), "Cycle in ancestry");
    for (const p of parents.get(id) ?? []) check(p, [...path, id]);
  }
  for (const id of parents.keys()) check(id, []);
  return next;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const path = fileURLToPath(
    new URL("../apps/api/app/seed/lineages.json", import.meta.url),
  );
  const before = readFileSync(path, "utf8");
  const chapters = new Map();
  function fetchChapter(source) {
    if (chapters.has(source)) return chapters.get(source);
    const url =
      "https://bible-api.com/data/kjv/" +
      source.slice(0, 3) +
      "/" +
      source.slice(3);
    console.log("Checking", url);
    const data = JSON.parse(
      execFileSync(
        "curl",
        ["-fsS", "--retry", "2", "--max-time", "30", url],
        { encoding: "utf8" },
      ),
    );
    chapters.set(source, data);
    return data;
  }
  let next = JSON.parse(before);
  const missing = plan.filter((b) => !Object.hasOwn(next, b.join("-")));
  const count = process.argv.includes("--all") ? missing.length : 1;
  for (let i = 0; i < count; i++) {
    next = update(next, fetchChapter, Math.floor(Date.now() / 7200000));
  }
  const after = JSON.stringify(next, null, 2) + "\n";
  if (after !== before) {
    const tmp = path + "." + process.pid + ".tmp";
    writeFileSync(tmp, after, { flag: "wx" });
    renameSync(tmp, path);
  }
  console.log(
    Object.keys(next).length,
    "of",
    plan.length,
    "batches;",
    Object.values(next).flat().length,
    "relationships",
  );
}
