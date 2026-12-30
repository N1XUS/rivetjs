// What CI has to run for a pull request. `main` always runs everything: a release needs that run.
//   node scripts/ci/scope.ts --all                 every job (push to main)
//   node scripts/ci/scope.ts --base origin/main    the jobs the changed files can break
// Writes `name=value` lines to $GITHUB_OUTPUT, or prints them.
import { spawnSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { affectedProjects, isTestFile, ownerOf, type Project } from "../gates/plan.ts";
import { loadProjects } from "../gates/run.ts";
import type { Shard } from "./check-test-shards.ts";

const ROOT = resolve(import.meta.dirname, "../..");

/** Which jobs of `ci.yml` run, and with what. */
export interface Scope {
  /** The parts of the `test` job, only with the projects that can break. */
  shards: Shard[];
  /** Changed test files whose project does not run as a whole. */
  tests: string[];
  /** The component libraries whose resumed pages are played through. */
  fuzz: string[];
  /** Whether the types are checked, true for any change of code. */
  typecheck: boolean;
  /** Whether library code changed: sizes, zero cost, packages and the example apps. */
  libs: boolean;
  /** Whether the example apps are built and played through. */
  examples: boolean;
  /** Whether the site of the headless components is built. */
  cdkDocs: boolean;
  /** Whether the site of the styled components is built and pressed on cold pages. */
  uiDocs: boolean;
}

/** Notes for people: they cannot break a build. Pages of the docs sites can. */
const isNote = (file: string): boolean => /(^|\/)(CLAUDE|AGENTS|README|CONTRIBUTING|DESIGN)\.md$|^docs\//.test(file);

/** Changes the checks themselves, so everything has to prove itself again. */
const changesCi = (file: string): boolean => /^\.github\/workflows\/ci\.yml$|^scripts\/(?!(tests|quality|gates|release)\/)/.test(file);

/** Everything, as `main` runs it. */
export const fullScope = (shards: Shard[]): Scope => ({
  shards,
  tests: [],
  fuzz: ["cdk", "ui"],
  typecheck: true,
  libs: true,
  examples: true,
  cdkDocs: true,
  uiDocs: true,
});

/** Picks the jobs that these changed files can break. A changed test file alone runs only itself. */
export function scopeOf(files: string[], projects: Project[], shards: Shard[]): Scope {
  const relevant = files.filter((file) => !isNote(file));
  if (relevant.some(changesCi)) return fullScope(shards);
  const tests = relevant.filter(isTestFile);
  const code = relevant.filter((file) => !isTestFile(file));
  const { affected, global } = affectedProjects(code, projects);
  if (global) return fullScope(shards);
  const libs = code.some((file) => /^(libs|templates)\//.test(file));
  const picked = shards
    .map((shard) => ({ ...shard, projects: shard.projects.filter((project) => affected.has(project)) }))
    .filter((shard) => shard.projects.length);
  return {
    shards: picked,
    tests: tests.filter((file) => !/^(examples|scripts)\//.test(file) && !affected.has(ownerOf(file, projects))),
    fuzz: ["cdk", "ui"].filter((project) => affected.has(project)),
    typecheck: relevant.some((file) => /\.(tsx?|json)$/.test(file)),
    libs,
    examples: libs || relevant.some((file) => file.startsWith("examples/")),
    cdkDocs: affected.has("cdk-docs"),
    uiDocs: affected.has("ui-docs"),
  };
}

/** The lines GitHub reads: lists as JSON, file names in one line. */
export const outputLines = (scope: Scope): string[] => [
  `shards=${JSON.stringify(scope.shards)}`,
  `tests=${scope.tests.join(" ")}`,
  `fuzz=${JSON.stringify(scope.fuzz)}`,
  `typecheck=${scope.typecheck}`,
  `libs=${scope.libs}`,
  `examples=${scope.examples}`,
  `cdk_docs=${scope.cdkDocs}`,
  `ui_docs=${scope.uiDocs}`,
];

/** Files changed since the branch left `base`. Deleted ones count, but cannot be run as tests. */
function changedSince(base: string): { all: string[]; deleted: Set<string> } {
  const list = (...args: string[]): string[] => {
    const run = spawnSync("git", ["diff", "--name-only", "--no-renames", ...args, `${base}...HEAD`], { cwd: ROOT, encoding: "utf8" });
    if (run.status !== 0) throw new Error(`git diff ${base}...HEAD: ${run.stderr.trim()}`);
    return run.stdout.split("\n").filter(Boolean);
  };
  return { all: list(), deleted: new Set(list("--diff-filter=D")) };
}

function main(): void {
  const args = process.argv.slice(2);
  const { shards } = JSON.parse(readFileSync(join(ROOT, "scripts/ci/test-shards.json"), "utf8")) as { shards: Shard[] };
  let scope = fullScope(shards);
  if (!args.includes("--all")) {
    const base = args[args.indexOf("--base") + 1];
    if (!args.includes("--base") || !base) throw new Error("scope: pass --all or --base <ref>");
    const { all, deleted } = changedSince(base);
    scope = scopeOf(all, loadProjects(), shards);
    scope.tests = scope.tests.filter((file) => !deleted.has(file));
  }
  const lines = outputLines(scope).join("\n") + "\n";
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, lines);
  console.log(lines);
}

if (import.meta.main) main();
