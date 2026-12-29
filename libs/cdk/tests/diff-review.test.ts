// Two texts as parts, a patch as the same parts, the text that is left, the rows a review shows.
import { test } from "vitest";
import assert from "node:assert/strict";
import { changesOf, decideAll, diffLines, diffRows, readPatch, resolveDiff, reviewKey } from "../diff-review/index.tsx";

const OLD = 'export const rent = {\n  deposit: 1,\n  currency: "EUR",\n  from: "1 March",\n};\n';
const NEW = 'export const rent = {\n  deposit: 2,\n  includes: ["water"],\n  currency: "EUR",\n  from: "15 March",\n};\n';

test("diff: lines that are the same, and the changes between them", () => {
  const parts = diffLines(OLD, NEW);
  assert.deepEqual(
    parts.map((part) => part.kind),
    ["same", "change", "same", "change", "same"],
  );
  assert.deepEqual(parts[1], {
    kind: "change",
    id: "change-2",
    removed: ["  deposit: 1,"],
    added: ["  deposit: 2,", '  includes: ["water"],'],
    before: 2,
    after: 2,
  });
  assert.deepEqual(parts[3], { kind: "change", id: "change-4", removed: ['  from: "1 March",'], added: ['  from: "15 March",'], before: 4, after: 5 });
});

test("diff: each answer counts for its own change", () => {
  const parts = diffLines(OLD, NEW);
  assert.equal(resolveDiff(parts, decideAll(parts, "kept")), NEW);
  assert.equal(resolveDiff(parts, decideAll(parts, "undone")), OLD);
  assert.equal(resolveDiff(parts, {}), OLD);
  assert.equal(resolveDiff(parts, {}, "kept"), NEW);
  assert.equal(resolveDiff(parts, { "change-2": "kept" }), NEW.replace("15 March", "1 March"));
});

test("diff: 400 random pairs of texts come back whole, and the script is as short as it can be", () => {
  let seed = 7;
  const random = (n: number): number => (seed = (seed * 48271) % 2147483647) % n;
  const lengthOfCommon = (a: string[], b: string[]): number => {
    const row = new Array<number>(b.length + 1).fill(0);
    for (const x of a) {
      let corner = 0;
      for (let j = 1; j <= b.length; j++) {
        const above = row[j]!;
        row[j] = x === b[j - 1] ? corner + 1 : Math.max(above, row[j - 1]!);
        corner = above;
      }
    }
    return row[b.length]!;
  };
  for (let round = 0; round < 400; round++) {
    const text = (): string => Array.from({ length: random(14) }, () => "abcd"[random(4)]).join("\n");
    const [a, b] = [text(), text()];
    const parts = diffLines(a, b);
    assert.equal(resolveDiff(parts, decideAll(parts, "undone")), a);
    assert.equal(resolveDiff(parts, decideAll(parts, "kept")), b);
    if (!a || !b) continue;
    const changed = changesOf(parts).reduce((sum, { removed, added }) => sum + removed.length + added.length, 0);
    const [linesA, linesB] = [a.split("\n"), b.split("\n")];
    assert.equal(changed, linesA.length + linesB.length - 2 * lengthOfCommon(linesA, linesB), JSON.stringify([a, b]));
  }
});

test("diff: new, empty and quite different texts", () => {
  assert.deepEqual(diffLines("", ""), []);
  assert.deepEqual(diffLines("", "a\nb"), [{ kind: "change", id: "change-1", removed: [], added: ["a", "b"], before: 1, after: 1 }]);
  assert.deepEqual(diffLines("a", "a"), [{ kind: "same", id: "same-1", lines: ["a"], before: 1, after: 1 }]);
  const far = (word: string): string => Array.from({ length: 3000 }, (_, i) => `${word} ${i}`).join("\n");
  const from = performance.now();
  assert.equal(diffLines(far("old"), far("new")).length, 1);
  assert.ok(performance.now() - from < 1500);
});

const PATCH = `diff --git a/src/rent.ts b/src/rent.ts
index 1..2 100644
--- a/src/rent.ts
+++ b/src/rent.ts
@@ -2,3 +2,4 @@ export const rent = {
-  deposit: 1,
+  deposit: 2,
+  includes: ["water"],
   currency: "EUR",
   from: "1 March",
@@ -9 +10 @@
-nine
+NINE
\\ No newline at end of file
diff --git a/old.ts b/old.ts
--- a/old.ts
+++ /dev/null
@@ -1,2 +0,0 @@
-a
-b
`;
const FILE = 'one {\n  deposit: 1,\n  currency: "EUR",\n  from: "1 March",\nfive\nsix\nseven\neight\nnine\nten';

test("patch: files and changes; what it leaves out is a gap", () => {
  const [rent, old] = readPatch(PATCH);
  assert.equal(rent!.file, "src/rent.ts");
  assert.deepEqual(
    rent!.parts.map((part) => (part.kind === "gap" ? `gap ${part.count}` : `${part.kind} ${part.before} ${part.after}`)),
    ["gap 1", "change 2 2", "same 3 4", "gap 4", "change 9 10"],
  );
  assert.throws(() => resolveDiff(rent!.parts, {}), /old text/);
  assert.equal(old!.file, "old.ts");
  assert.deepEqual(old!.parts, [{ kind: "change", id: "change-1", removed: ["a", "b"], added: [], before: 1, after: 1 }]);
});

test("patch: with the old text nothing is left out", () => {
  const [{ parts }] = readPatch(PATCH, (file) => (file === "src/rent.ts" ? FILE : undefined)) as unknown as [{ parts: ReturnType<typeof diffLines> }];
  assert.equal(resolveDiff(parts, decideAll(parts, "undone")), FILE);
  assert.equal(resolveDiff(parts, decideAll(parts, "kept")), FILE.replace("deposit: 1,", 'deposit: 2,\n  includes: ["water"],').replace("nine", "NINE"));
});

test("patch: lines that begin with signs, an insertion, one without a name", () => {
  const [{ file, parts }] = readPatch("@@ -2,0 +3,2 @@\n+-- a comment\n+++ more") as [{ file: string; parts: ReturnType<typeof diffLines> }];
  assert.equal(file, "");
  assert.deepEqual(parts, [
    { kind: "gap", id: "gap-1", count: 2, before: 1, after: 1 },
    { kind: "change", id: "change-3", removed: [], added: ["-- a comment", "++ more"], before: 3, after: 3 },
  ]);
});

test("rows: a waiting change has its buttons, an answered one is ordinary text in the same rows", () => {
  const parts = diffLines(OLD, NEW);
  const names = (decisions: Record<string, "kept" | "undone">): string[] =>
    diffRows(parts, decisions).map((row) => (row.type === "line" ? `${row.kind} ${row.key}` : row.key));
  assert.deepEqual(names({}).slice(0, 6), [
    "same same-1-0",
    "removed change-2-old-0",
    "added change-2-new-0",
    "added change-2-new-1",
    "change-2-actions",
    "same same-3-0",
  ]);
  assert.deepEqual(names({ "change-2": "kept" }).slice(0, 4), ["same same-1-0", "same change-2-new-0", "same change-2-new-1", "same same-3-0"]);
  assert.deepEqual(names({ "change-2": "undone" }).slice(0, 3), ["same same-1-0", "same change-2-old-0", "same same-3-0"]);
});

test("rows: long unchanged parts are folded, until they are opened", () => {
  const many = Array.from({ length: 20 }, (_, i) => `line ${i}`);
  const parts = diffLines([...many, "old", ...many].join("\n"), [...many, "new", ...many].join("\n"));
  const rows = diffRows(parts, {});
  assert.deepEqual(rows[0], { type: "fold", key: "same-1-fold", id: "same-1", count: 17, isUnknown: false });
  assert.equal(rows.filter((row) => row.type === "line" && row.kind === "same").length, 6);
  assert.equal(diffRows(parts, {}, { opened: ["same-1"] }).filter((row) => row.type === "line" && row.kind === "same").length, 23);
  assert.equal(diffRows(parts, {}, { context: 19 }).filter((row) => row.type === "fold").length, 0);
});

test("keys: arrows and the key that takes back", () => {
  const key = (key: string, more: object = {}) => reviewKey({ key, ...more } as KeyboardEvent);
  assert.equal(key("ArrowDown"), "next");
  assert.equal(key("ArrowUp"), "previous");
  assert.equal(key("z", { metaKey: true }), "takeBack");
  assert.equal(key("Z", { ctrlKey: true }), "takeBack");
  assert.equal(key("z", { ctrlKey: true, shiftKey: true }), undefined);
  assert.equal(key("z"), undefined);
});
