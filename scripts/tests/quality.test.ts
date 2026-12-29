import { describe, expect, it } from "vitest";
import { findingsOf, newFindings, toBaseline } from "../quality/findings.ts";
import { classLoads, functionLoads } from "../quality/load.ts";
import { repeatsOf, sharedShare } from "../quality/repeats.ts";
import { parse } from "../quality/sources.ts";

const body = (list: string, item: string) => `
  const ${list}: string[] = [];
  for (const ${item} of input) {
    if (!${item}.ready) continue;
    const found = ${item}.parts.filter((part) => part.size > 3).map((part) => part.name);
    if (found.length > 2) ${list}.push(found.join(", "));
    else if (found.length === 1) ${list}.push(found[0].trim());
    else ${list}.push(String(${item}.parts.reduce((sum, part) => sum + part.size, 0)));
  }
  while (${list}.length > 10) ${list}.shift();
  const last = ${list}.at(-1);
  if (last && last.length > 80) ${list}[${list}.length - 1] = last.slice(0, 80) + "…";
  return ${list}.map((text, at) => ({ text, at, isLast: at === ${list}.length - 1 }));`;

const one = parse("libs/cdk/a/a.ts", `export function names(input) {${body("names", "row")}\n}`);
const renamed = parse("libs/cdk/b/b.ts", `export function labels(input) {${body("labels", "entry")}\n}`);
const other = parse("libs/cdk/c/c.ts", `export function total(input) { let sum = 0; for (const x of input) sum += x.price * x.count; return sum; }`);

const complexity = (code: string) => functionLoads(parse("libs/cdk/a/a.ts", `function f(a, b, c) { ${code} }`))[0].complexity;

describe("cognitive complexity", () => {
  it("costs more the deeper a branch sits", () => {
    expect(complexity("if (a) b(); if (b) c();")).toBe(2);
    expect(complexity("if (a) { if (b) c(); }")).toBe(3);
    expect(complexity("for (const x of a) { if (x) { if (b) c(); } }")).toBe(6);
  });

  it("counts a chain of else once per step and a run of one operator once", () => {
    expect(complexity("if (a) b(); else if (b) c(); else a();")).toBe(3);
    expect(complexity("return a && b && c;")).toBe(1);
    expect(complexity("return (a && b) || c;")).toBe(2);
  });

  it("leaves a function inside to its own count", () => {
    const [outer, inner] = functionLoads(parse("libs/cdk/a/a.ts", "function f(a) { return () => { if (a) return 1; }; }"));
    expect([outer.complexity, inner.complexity]).toEqual([0, 1]);
  });
});

it("finds the variables that a function shares with the ones inside", () => {
  const [load] = functionLoads(
    parse("libs/cdk/a/a.ts", "function f() { let x = 0; let y = 0; let own = 1; own++; return { move() { x++; }, end() { y = x; } }; }"),
  );
  expect(load.shared).toBe(2);
});

it("measures a class", () => {
  const [load] = classLoads(parse("libs/cdk/a/a.ts", "class Box { a = 1; b = 2; get c() { return 1; } open(x) { if (x) this.a = 2; } }"));
  expect(load).toMatchObject({ name: "Box", fields: 2, methods: 2, complexity: 1 });
});

describe("copies", () => {
  it("finds a copy with other names, and leaves other code alone", () => {
    const copies = findingsOf([one, renamed, other]).filter(({ key }) => key.startsWith("copy"));
    expect(copies.map(({ key, value }) => [key, value])).toEqual([["copy libs/cdk/a/a.ts names = libs/cdk/b/b.ts labels", 100]]);
  });
});

describe("baseline", () => {
  it("forgives what was there and reports what is new", () => {
    const baseline = toBaseline(findingsOf([one]));
    expect(newFindings(findingsOf([one]), baseline)).toEqual([]);
    expect(newFindings(findingsOf([one, renamed]), baseline).map(({ key }) => key)).toContain("copy libs/cdk/a/a.ts names = libs/cdk/b/b.ts labels");
  });

  it("reports a function that got worse, wherever its lines moved", () => {
    const nested = (more: string) => `function f(a, b) { for (const x of a) { if (x) { if (b) { while (b) { if (x.y) { ${more} } } } } } }`;
    const before = toBaseline(findingsOf([parse("libs/cdk/a/a.ts", nested("b();"))]));
    expect(newFindings(findingsOf([parse("libs/cdk/a/a.ts", `\n\n${nested("b();")}`)]), before)).toEqual([]);
    expect(newFindings(findingsOf([parse("libs/cdk/a/a.ts", nested("if (a) b();"))]), before)).toHaveLength(1);
  });
});

describe("small pieces that stand in many files", () => {
  const cache = (name: string, options: string[]) =>
    parse(
      `libs/ui/src/components/${name}/${name}.ts`,
      `const SLOTS = {};
export const slotsFor = (${options.join(", ")}) => (SLOTS[\`${options.map((option) => `\${${option}}`).join("|")}\`] ??= variants({ ${options.join(", ")} }));
/** A type between two statements is no code. */
interface ${name}Props {
  color: string;
}
export const slotsOf = (context) => (context.color === undefined ? undefined : slotsFor(context.color, context.size));
`,
    );
  const badge = cache("badge", ["color", "placement", "size", "variant"]);
  const chip = cache("chip", ["color", "size", "variant"]);
  const limits = { smallest: 8, fewestFiles: 2 };

  it("are found also when one copy has more options than the other", () => {
    const [repeat] = repeatsOf([badge, chip], limits);
    expect(repeat!.places.map(({ path }) => path)).toEqual([badge.path, chip.path]);
    expect(repeat!.places[0]!.lines).toBe(3);
    expect(repeat!.sameWords).toBe(1);
  });

  it("never count a line twice", () => {
    const list = (name: string) =>
      parse(`libs/cdk/${name}/${name}.ts`, Array.from({ length: 5 }, (_, i) => `const v${i} = read(${name}.a, ${name}.b(${i}), [${i}]);`).join("\n"));
    expect(sharedShare([list("one")], [list("two")])).toBe(1);
    expect(sharedShare([badge], [chip])).toBeLessThanOrEqual(1);
  });

  it("are not called the same when they only look alike", () => {
    const read = parse("libs/cdk/a/a.ts", "export const a = (x) => { const y = open(x.file); y.load(x.name); return y.close(x.end); };");
    const pay = parse("libs/cdk/b/b.ts", "export const b = (x) => { const y = charge(x.card); y.send(x.sum); return y.print(x.paper); };");
    for (const { sameWords } of repeatsOf([read, pay], limits)) expect(sameWords).toBeLessThan(0.6);
  });
});
