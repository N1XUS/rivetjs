// Live destructured props (spec docs/design/specs/2026-10-07-live-props-design.md §4.1, `rust/src/compile/live_props.rs`):
// on the DOM target a component's destructured props are read through the props object at every use, so `{ count }` is as
// live as `props.count`. The server renders once: its output keeps the pattern. Writes (RV1018) and patterns that cannot
// stay live (RV1019) are errors on both targets.
import { test } from "vitest";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { check, compile } from "../index.ts";

const runtime = new URL("../../runtime/dom.ts", import.meta.url).href;
const props = new URL("../../runtime/props.ts", import.meta.url).href;
const reactivity = import.meta.resolve("@rivetjs/reactivity");
const window = new Window({ url: "http://localhost/" });
Object.assign(globalThis, { document: window.document, window, MutationObserver: window.MutationObserver });

const HEAD = `import { signal } from "@rivetjs/reactivity";\nimport { For } from "@rivetjs/runtime/dom";\nimport { mergeProps, splitProps } from "@rivetjs/runtime/props";\n`;
const dom = (source: string) => compile(HEAD + source, { target: "dom", filename: "m.tsx" });
const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
const html = (el: Element) => el.innerHTML.replace(/<!--[^]*?-->/g, "");

/** Compile `source`, mount its `App` and run `scenario`. */
async function mounted(source: string, scenario: (host: Element, mod: Record<string, any>) => Promise<void>) {
  const r = dom(source);
  assert.deepEqual(r.diagnostics, [], source);
  const code = r.code
    .replaceAll('"@rivetjs/runtime/dom"', JSON.stringify(runtime))
    .replaceAll('"@rivetjs/runtime/props"', JSON.stringify(props))
    .replaceAll('"@rivetjs/reactivity"', JSON.stringify(reactivity));
  const mod = await import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));
  const { mount } = await import(runtime);
  const host = window.document.createElement("div");
  window.document.body.append(host);
  const dispose = mount(() => mod.App(), host);
  try {
    await scenario(host as unknown as Element, mod);
  } finally {
    dispose();
    host.remove();
  }
}

test("a destructured prop follows its source: text, attribute, renamed and quoted keys", () =>
  mounted(
    `export const n = signal(1);
     function Badge({ count, tone: color, "aria-label": label }: any) { return <b class={color} title={label}>{count}</b>; }
     export const App = () => <Badge count={n()} tone={"t" + n()} aria-label={"l" + n()} />;`,
    async (host, mod) => {
      assert.equal(html(host), '<b class="t1" title="l1">1</b>');
      mod.n.set(2);
      await tick();
      assert.equal(html(host), '<b class="t2" title="l2">2</b>');
    },
  ));

test("arrow components, default exports and handlers read the current value", () =>
  mounted(
    `export const n = signal(1);
     export const seen: number[] = [];
     const Go = ({ step }: { step: number }) => <button onClick={() => seen.push(step)}>{step}</button>;
     export const App = () => <Go step={n()} />;`,
    async (host, mod) => {
      mod.n.set(5);
      await tick();
      (host.querySelector("button") as HTMLElement).click();
      assert.deepEqual(mod.seen, [5]);
      assert.equal(html(host), "<button>5</button>");
    },
  ));

test("defaults: used while the prop is undefined, null kept, one read per use, object defaults created once", () =>
  mounted(
    `export const size = signal<string | null | undefined>(undefined);
     export let made = 0, reads = 0;
     const make = () => { made++; return ["x"]; };
     export const got: unknown[] = [];
     function Box({ size: s = "md", items = make() }: any) { return <i title={s} onClick={() => got.push(items, items)}>{items.length}</i>; }
     export const App = () => <Box size={(reads++, size())} />;`,
    async (host, mod) => {
      assert.equal(html(host), '<i title="md">1</i>');
      assert.equal(mod.reads, 1);
      mod.size.set("lg");
      await tick();
      assert.equal(html(host), '<i title="lg">1</i>');
      assert.equal(mod.reads, 2);
      mod.size.set(null);
      await tick();
      assert.equal(html(host), "<i>1</i>");
      (host.querySelector("i") as HTMLElement).click();
      assert.equal(mod.got[0], mod.got[1]);
      assert.equal(mod.made, 1);
    },
  ));

test("a default may read another destructured prop", () =>
  mounted(
    `export const n = signal(1);
     function C({ a, b = a + 1, c = [a] }: any) { return <p>{a}/{b}/{c.length}</p>; }
     export const App = () => <C a={n()} />;`,
    async (host, mod) => {
      assert.equal(html(host), "<p>1/2/1</p>");
      mod.n.set(4);
      await tick();
      assert.equal(html(host), "<p>4/5/1</p>");
    },
  ));

test("rest stays live and drops the named props; nested patterns read through", () =>
  mounted(
    `export const n = signal(1);
     const Rest = ({ label, ...rest }: any) => <a {...rest}>{label}</a>;
     function Nested({ user: { name, tag: { id } } }: any) { return <u title={id}>{name}</u>; }
     export const App = () => <div><Rest label={n()} title={"t" + n()} /><Nested user={{ name: "u" + n(), tag: { id: n() } }} /></div>;`,
    async (host, mod) => {
      assert.equal(html(host), '<div><a title="t1">1</a><u title="1">u1</u></div>');
      mod.n.set(2);
      await tick();
      assert.equal(html(host), '<div><a title="t2">2</a><u title="2">u2</u></div>');
    },
  ));

test("body patterns: const { … } of the props parameter, mergeProps and splitProps results", () =>
  mounted(
    `export const n = signal(1);
     function A(props: any) { const { v, ...rest } = props; return <a {...rest}>{v}</a>; }
     function B(props: any) { const merged = mergeProps({ k: "k" }, props); const { v, k } = merged; return <b title={k}>{v}</b>; }
     function C(props: any) { const [own] = splitProps(props, ["v"]); const { v } = own; return <i>{v}</i>; }
     export const App = () => <div><A v={n()} title={"t" + n()} /><B v={n()} /><C v={n()} /></div>;`,
    async (host, mod) => {
      assert.equal(html(host), '<div><a title="t1">1</a><b title="k">1</b><i>1</i></div>');
      mod.n.set(2);
      await tick();
      assert.equal(html(host), '<div><a title="t2">2</a><b title="k">2</b><i>2</i></div>');
    },
  ));

test("shadowed names, shorthand properties, component props used as tags, children and slots", () =>
  mounted(
    `export const n = signal(1);
     const Dot = ({ at }: any) => <s>{at}</s>;
     function List({ v, Icon, children, header }: any) {
       const data = () => ({ v });
       return <ul><slot r:name="header" />{[7].map((v) => <li>{v}</li>)}<Icon at={data().v} />{children}</ul>;
     }
     export const App = () => <List v={n()} Icon={Dot}><h1 r:slot="header">H{n()}</h1><em>{n()}</em></List>;`,
    async (host, mod) => {
      assert.equal(html(host), "<ul><h1>H1</h1><li>7</li><s>1</s><em>1</em></ul>");
      mod.n.set(2);
      await tick();
      assert.equal(html(host), "<ul><h1>H2</h1><li>7</li><s>2</s><em>2</em></ul>");
    },
  ));

test("left alone: let copies, functions that render no JSX, non-components, the server target", () => {
  const copy = dom(`export function C(props: any) { let { v } = props; v = 1; return <p>{v}</p>; }`);
  assert.deepEqual(copy.diagnostics, []);
  assert.match(copy.code, /let \{ v \} = props/);
  const plain = dom(`export const area = ({ w, h }: any) => w * h;\nexport function Sum({ a, b }: any) { return a + b; }`);
  assert.match(plain.code, /\(\{ w, h \}\) => w \* h/);
  assert.match(plain.code, /function Sum\(\{ a, b \}\)/);
  const server = compile(HEAD + `export function C({ v = 1 }: any) { return <p>{v}</p>; }`, { target: "server", filename: "m.tsx" });
  assert.match(server.code, /function C\(\{ v = 1 \}\)/);
});

test("RV1018: writing a destructured prop is an error on both targets", () => {
  const source = `export function C({ size, n }: any) { size = "a"; n++; return <p>{size}{n}</p>; }`;
  for (const target of ["server", "dom"] as const) {
    const r = compile(source, { target, filename: "m.tsx" });
    assert.equal(r.code, "");
    assert.deepEqual(
      r.diagnostics.map((d) => [d.code, d.line, d.column]),
      [
        ["RV1018", 1, source.indexOf("size =") + 1],
        ["RV1018", 1, source.indexOf("n++") + 1],
      ],
    );
    assert.match(r.diagnostics[0]!.message, /`size` is a prop: props are read-only/);
  }
  assert.deepEqual(
    check(source, { filename: "m.tsx" }).diagnostics.map((d) => [d.code, source.slice(d.start, d.end), d.targets]),
    [
      ["RV1018", "size", ["server", "dom"]],
      ["RV1018", "n", ["server", "dom"]],
    ],
  );
});

test("RV1018: writing a member of the rest object is an error, writing into a value is not", () => {
  const source = `export function C({ a, ...rest }: any) { rest.b ??= 1; (rest as any).c = 2; delete rest["d"]; rest.n++; rest.e.f = 3; const x = rest.g; return <p {...rest}>{a}{x}</p>; }`;
  for (const target of ["server", "dom"] as const)
    assert.deepEqual(
      compile(source, { target, filename: "m.tsx" }).diagnostics.map((d) => [d.code, d.column]),
      ["rest.b", "(rest as any).c", 'rest["d"]', "rest.n"].map((text) => ["RV1018", source.indexOf(text) + 1]),
    );
  const body = `export function C(props: any) { const { a, ...rest } = props; rest.b = 1; return <p {...rest}>{a}</p>; }`;
  assert.deepEqual(
    compile(body, { target: "dom", filename: "m.tsx" }).diagnostics.map((d) => d.code),
    ["RV1018"],
  );
});

test("RV1019: patterns that cannot stay live", () => {
  for (const [pattern, name] of [
    ["{ a: { b = 1 } }", "a default inside a nested pattern"],
    ["{ [key]: v }", "a computed key"],
    ["{ a: [x] }", "an array pattern"],
    ["{ a: { ...r } }", "a nested rest"],
  ])
    for (const target of ["server", "dom"] as const) {
      const r = compile(`const key = "k"; export function C(${pattern}: any) { return <p>x</p>; }`, { target, filename: "m.tsx" });
      assert.deepEqual(
        r.diagnostics.map((d) => d.code),
        ["RV1019"],
        pattern,
      );
      assert.ok(r.diagnostics[0]!.message.includes(name!), r.diagnostics[0]!.message);
    }
});

test("other diagnostics and source maps keep original positions", () => {
  const bad = `export function C({ a = 1, b }: any) { return <p title={a}>{b}<img>x</img></p>; }`;
  const at = compile(bad, { target: "dom", filename: "m.tsx" }).diagnostics[0]!;
  const expected = compile(bad, { target: "server", filename: "m.tsx" }).diagnostics[0]!;
  assert.deepEqual([at.code, at.line, at.column], [expected.code, expected.line, expected.column]);
  const source = `export function C({ first, second = "s" }: any) {\n  const marker = 1;\n  return <p onClick={() => console.log(second, marker)}>{first}</p>;\n}\n`;
  const r = compile(source, { target: "dom", filename: "m.tsx", sourceMap: true });
  assert.equal(r.code, compile(source, { target: "dom", filename: "m.tsx" }).code);
  const map = JSON.parse(r.map!) as { mappings: string; sourcesContent: string[] };
  assert.equal(map.sourcesContent[0], source);
  assert.ok(lines(map.mappings).has(1) && Math.max(...lines(map.mappings)) <= 4, "maps into the original lines");
});

/** Original lines a mappings string points at. */
function lines(mappings: string): Set<number> {
  const digits = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const out = new Set<number>();
  let line = 0;
  for (const segment of mappings.split(/[;,]/).filter(Boolean)) {
    const values: number[] = [];
    let value = 0,
      shift = 0;
    for (const c of segment) {
      const digit = digits.indexOf(c);
      value += (digit & 31) << shift;
      if (digit & 32) shift += 5;
      else {
        values.push(value & 1 ? -(value >> 1) : value >> 1);
        value = shift = 0;
      }
    }
    out.add((line += values[2] ?? 0));
  }
  return out;
}
