// RV1020 (a signal list rendered with `.map`) and RV1021 (a property read on a <For> row accessor): list mistakes that type-check.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { rmSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { analyzeFile, applyEdits, codeFixes, createLanguageCore, listRows, type CheckDiagnostic } from "../index.ts";
import { compiler, tempApp } from "./helpers.ts";

const HEAD = `import { computed, signal } from "@rivetjs/reactivity";\nimport { For } from "@rivetjs/runtime/dom";\ninterface User { id: number; name: string }\nconst users = signal<User[]>([]);\n`;

const CASES: Record<string, string> = {
  // RV1020.
  mapKeyed: `export const A = () => <ul>{users().map((u) => <li key={u.id} title={u.name}>{u.name}</li>)}</ul>;`,
  mapBlock: `export const A = () => <ul>{users().map((u) => { const n = u.name; return <li>{n}</li>; })}</ul>;`,
  mapConditional: `export const A = () => <ul>{users().length ? users().map((u) => <li>{u.name}</li>) : null}</ul>;`,
  // RV1021.
  rowName: `export const A = () => <ul><For each={users()} by={(u) => u.id}>{(u) => <li>{u.name}</li>}</For></ul>;`,
  rowLength: `const words = signal(["a"]);\nexport const A = () => <For each={words()} by={(w) => w}>{(w, i) => <p title={String(i.length)}>{w.length}</p>}</For>;`,
  // Silent.
  okFor: `export const A = () => <ul><For each={users()} by={(u) => u.id}>{(u) => <li>{u().name}</li>}</For></ul>;`,
  okStatic: `const tabs = ["a", "b"];\nexport const A = () => <ul>{tabs.map((t) => <li>{t}</li>)}</ul>;`,
  okProps: `export const A = (props: { users: User[] }) => <ul>{props.users.map((u) => <li>{u.name}</li>)}</ul>;`,
  okText: `export const A = () => <p>{users().map((u) => u.name).join(", ")}</p>;`,
  okFunction: `const list = (): User[] => [];\nexport const A = () => <ul>{list().map((u) => <li>{u.name}</li>)}</ul>;`,
  okComputed: `const names = computed(() => users().map((u) => u.name));\nexport const A = () => <p>{names()}</p>;`,
  okShadow: `export const A = () => <For each={users()} by={(u) => u.id}>{(u) => <b>{users().filter((u) => u.name).length}{u().id}</b>}</For>;`,
  okOtherFor: `const Row = (props: { children: (u: User) => unknown }) => null;\nexport const A = () => <Row>{(u) => <b>{u.name}</b>}</Row>;`,
};

let root = "";
let program: ts.Program;
const file = (name: string) => program.getSourceFile(join(root, "src", name + ".tsx"))!;
const hits = (name: string): CheckDiagnostic[] => listRows(ts, file(name), program.getTypeChecker());
const found = (name: string) => hits(name).map((d) => [d.code, file(name).text.slice(d.start, d.end)]);

beforeAll(() => {
  const files: Record<string, string> = {};
  for (const [name, body] of Object.entries(CASES)) files[`src/${name}.tsx`] = HEAD + body + "\n";
  root = tempApp(files);
  program = ts.createProgram({
    rootNames: Object.keys(files).map((path) => join(root, path)),
    options: {
      jsx: ts.JsxEmit.Preserve,
      jsxImportSource: "@rivetjs/runtime",
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      target: ts.ScriptTarget.ES2022,
      allowImportingTsExtensions: true,
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      types: [],
    },
  });
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("list rows", () => {
  it.each(["mapKeyed", "mapBlock", "mapConditional"])("RV1020 warns: %s", (name) => {
    const list = found(name);
    expect(list.map(([code]) => code)).toEqual(["RV1020"]);
    expect(list[0]![1]).toMatch(/^users\(\)\.map\(/);
    expect(hits(name)[0]).toMatchObject({ severity: "warning", message: expect.stringContaining("`users().map(…)` rebuilds every row") });
  });
  it("RV1021 warns on every property read of the row and index accessors", () => {
    expect(found("rowName")).toEqual([["RV1021", "u.name"]]);
    expect(found("rowLength")).toEqual([
      ["RV1021", "i.length"],
      ["RV1021", "w.length"],
    ]);
    expect(hits("rowName")[0]!.message).toContain("Call it first: `u().name`");
  });
  it.each(Object.keys(CASES).filter((name) => name.startsWith("ok")))("silent: %s", (name) => expect(found(name)).toEqual([]));

  const fixed = (name: string): string | undefined => {
    const f = file(name);
    const [fix] = codeFixes(ts, f, hits(name)[0]!);
    return fix && applyEdits(f.text, fix.edits).slice(HEAD.length).trim();
  };
  it("quick fixes", () => {
    expect(fixed("rowName")).toBe(`export const A = () => <ul><For each={users()} by={(u) => u.id}>{(u) => <li>{u().name}</li>}</For></ul>;`);
    expect(fixed("mapKeyed")).toBe(`export const A = () => <ul><For each={users()} by={(u) => u.id}>{(u) => <li title={u().name}>{u().name}</li>}</For></ul>;`);
    expect(fixed("mapBlock")).toBeUndefined();
    expect(fixed("mapConditional")).toBeUndefined();
  });
  it("analyzeFile reports both with a docs link", () => {
    const core = createLanguageCore({ compiler });
    const codes = (name: string) =>
      analyzeFile(ts, core, program, file(name), { typeAware: false })
        .diagnostics.filter((d) => /^RV102/.test(d.code))
        .map((d) => d.docs);
    expect(codes("mapKeyed")).toEqual(["https://rivetjs.severyn.pro/errors/RV1020"]);
    expect(codes("rowName")).toEqual(["https://rivetjs.severyn.pro/errors/RV1021"]);
  });
});
