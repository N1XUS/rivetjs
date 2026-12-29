// scripts/ci/scope.ts: which CI jobs a pull request runs.
import { strict as assert } from "node:assert";
import { test } from "vitest";
import type { Shard } from "../ci/check-test-shards.ts";
import { fullScope, outputLines, scopeOf } from "../ci/scope.ts";
import { plan, type Project } from "../gates/plan.ts";

const project = (name: string, root: string, deps: string[] = []): Project => ({ name, root, deps, targets: {} });
const PROJECTS = [
  project("runtime", "libs/runtime"),
  project("forms", "libs/forms", ["runtime"]),
  project("cdk", "libs/cdk", ["runtime"]),
  project("ui", "libs/ui", ["cdk"]),
  project("cdk-docs", "apps/cdk-docs", ["cdk"]),
  project("ui-docs", "apps/ui-docs", ["ui"]),
];
const SHARDS: Shard[] = [
  { name: "runtime", projects: ["runtime"] },
  { name: "ui 1/2", projects: ["ui"], args: "--shard=1/2" },
  { name: "ui 2/2", projects: ["ui"], args: "--shard=2/2" },
  { name: "rest", projects: ["forms", "cdk", "ui-docs"] },
];
const scope = (...files: string[]) => scopeOf(files, PROJECTS, SHARDS);
const nothing = { shards: [], tests: [], fuzz: [], typecheck: false, libs: false, examples: false, cdkDocs: false, uiDocs: false };

test("one changed test runs itself, not the suites of the project", () => {
  assert.deepEqual(scope("libs/forms/tests/app.test.ts"), { ...nothing, typecheck: true, tests: ["libs/forms/tests/app.test.ts"] });
});

test("a changed test of an example app runs the example apps only", () => {
  assert.deepEqual(scope("examples/operations/tests/journeys.test.ts"), { ...nothing, typecheck: true, examples: true });
});

test("library code runs its own suites and those of everything built on it", () => {
  assert.deepEqual(scope("libs/ui/src/button.tsx", "libs/ui/tests/button.test.ts"), {
    ...nothing,
    shards: [SHARDS[1], SHARDS[2], { name: "rest", projects: ["ui-docs"] }],
    fuzz: ["ui"],
    typecheck: true,
    libs: true,
    examples: true,
    uiDocs: true,
  });
  const lowest = scope("libs/runtime/dom.ts");
  assert.deepEqual([lowest.shards, lowest.fuzz, lowest.cdkDocs, lowest.uiDocs], [SHARDS, ["cdk", "ui"], true, true]);
});

test("notes run nothing, a page of the docs builds its site", () => {
  assert.deepEqual(scope("libs/ui/CLAUDE.md", "docs/guides/testing.md", "README.md"), nothing);
  assert.deepEqual(scope("apps/ui-docs/content/button.md"), { ...nothing, shards: [{ name: "rest", projects: ["ui-docs"] }], uiDocs: true });
});

test("the workflow, build scripts and root config run everything", () => {
  for (const file of [".github/workflows/ci.yml", "scripts/size-report.mjs", "scripts/ci/scope.ts", "package-lock.json"])
    assert.deepEqual(scope(file, "libs/forms/tests/app.test.ts"), fullScope(SHARDS), file);
});

test("GitHub gets one line per output", () => {
  assert.deepEqual(outputLines(scope("libs/forms/tests/a.test.ts", "libs/cdk/tests/b.browser.test.tsx")), [
    "shards=[]",
    "tests=libs/forms/tests/a.test.ts libs/cdk/tests/b.browser.test.tsx",
    "fuzz=[]",
    "typecheck=true",
    "libs=false",
    "examples=false",
    "cdk_docs=false",
    "ui_docs=false",
  ]);
});

test("the gate of the push hook runs the changed test files, and only when asked for", () => {
  const options = {
    files: ["libs/forms/tests/a.test.ts", "libs/forms/form.ts"],
    projects: PROJECTS,
    mode: "affected",
    tests: "touched",
    updateBaselines: false,
    base: "HEAD",
  } as const;
  const gate = plan({ ...options, changedTests: true }).find(({ id }) => id === "changed-tests");
  assert.equal(gate?.command, "npx vitest run libs/forms/tests/a.test.ts --maxWorkers=1");
  assert.ok(!plan(options).some(({ id }) => id === "changed-tests"));
});
