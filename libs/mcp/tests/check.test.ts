import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test } from "vitest";
import { checkCode } from "../check.ts";

const roots: string[] = [];
function workspace() {
  const cwd = mkdtempSync(join(tmpdir(), "rivet-check-"));
  roots.push(cwd);
  return cwd;
}
afterEach(() => {
  for (const cwd of roots.splice(0)) rmSync(cwd, { recursive: true, force: true });
});

const errors = (cwd: string, code: string, filename = "page.ts") => checkCode(code, { cwd, filename }).typescript.map((d) => d.code);
const snippet = 'import { value } from "./dep"; const n: number = value;';

test("typed checks see changes to the snippet, dependency edits, removal and recreation", () => {
  const cwd = workspace();
  const dep = join(cwd, "dep.ts");
  writeFileSync(dep, "export const value = 123;");
  expect(errors(cwd, snippet)).toEqual([]);
  expect(errors(cwd, snippet.replace("number", "string"))).toEqual(["TS2322"]);
  writeFileSync(dep, "export const value = 'x';");
  expect(errors(cwd, snippet)).toEqual(["TS2322"]);
  rmSync(dep);
  expect(errors(cwd, snippet)).toEqual(["TS2307"]);
  writeFileSync(dep, "export const value = 123;");
  expect(errors(cwd, snippet)).toEqual([]);
});

test("package exports and transitive resolution are rechecked even for unchanged importing files", () => {
  const cwd = workspace();
  const pkg = join(cwd, "node_modules/example");
  mkdirSync(pkg, { recursive: true });
  writeFileSync(join(cwd, "dep.ts"), 'export { value } from "example";');
  writeFileSync(join(pkg, "a.d.ts"), "export const value: number;");
  writeFileSync(join(pkg, "b.d.ts"), "export const value: string;");
  writeFileSync(join(pkg, "package.json"), '{"exports":"./a.d.ts"}');
  expect(errors(cwd, snippet)).toEqual([]);
  writeFileSync(join(pkg, "package.json"), '{"exports":"./b.d.ts"}');
  expect(errors(cwd, snippet)).toEqual(["TS2322"]);
});

test("virtual roots never leak across filenames or workspaces", () => {
  const a = workspace();
  const b = workspace();
  writeFileSync(join(a, "dep.ts"), "export const value = 1;");
  expect(errors(a, "export const value = false;", "dep.ts")).toEqual([]);
  expect(errors(a, snippet)).toEqual([]);
  expect(errors(b, snippet)).toEqual(["TS2307"]);
  expect(errors(a, snippet)).toEqual([]);
});
