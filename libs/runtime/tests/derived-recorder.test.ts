// Derived model, boundary recorder (M2 lane A, R1): `_rB` / `_rBOut` / `_rBEnd` / `_rBAttr` / `_rSig` under
// `derivedToString` — boundary records, keyed values, wake lists, markers and the values-only tail on the ssr-bench
// `/resume` page shape (spike S1's page). The fixture is hand-lowered to
// the ABI (as the compiler emits it) and compiled with the plain server target, so the suite runs on today's wasm; the
// last case compiles the un-lowered page with `resume: { module }` .
import { test } from "vitest";
import assert from "node:assert/strict";
import { expandTail } from "@rivetjs/runtime/resume-format";
import { compile, hasDerivedModel } from "@rivetjs/compiler";
import { renderToString } from "@rivetjs/runtime/server";
import type { ServerValue } from "@rivetjs/runtime/server";
import { _rB, _rBOut, _rBEnd, _rBAttr, _rSig, _rSigStore, derivedToString, NOLAZY } from "@rivetjs/runtime/server-derived";
import { compiledTemplate } from "@rivetjs/runtime/server";
import { isData } from "../server-derived.ts";
import { importServer } from "./resume/compile.ts";
import type { FlushTail } from "@rivetjs/runtime/resume-format";
import { _rUnrecorded } from "@rivetjs/runtime/resume-format";

type Row = { id: number; values: number[] };
type Data = { title: string; rows: Row[] };
const manifest = { hash: "t", runtime: "/rt.js", symbols: {} as Record<string, string> };

// The ssr-bench `/resume` page (nested layout with a signal + handler, keyed <For> rows with a per-row handler + reactive
// attribute, a Show branch); `lowered`: what the derived server target emits for it (boundary + keyed-state calls).
const page = (lowered: boolean) => `
import { signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
${lowered ? 'import { _rB, _rBOut, _rBEnd, _rSig } from "@rivetjs/runtime/server-derived";' : ""}
export function Layout(props) {
  ${lowered ? 'const B = _rB("Layout", 0); try {' : ""}
  const theme = ${lowered ? '_rSig("k-0", "light")' : 'signal("light")'};
  ${lowered ? "return _rBOut(B, (" : "return ("}
    <div data-layout="resume">
      <nav><button type="button" onClick={() => theme.set("dark")}>Theme {theme()}</button></nav>
      {props.children}
    </div>
  )${lowered ? ")" : ""};
  ${lowered ? "} finally { _rBEnd(B); }" : ""}
}
export function Page(props) {
  ${lowered ? 'const B = _rB("Page", 1, props, "click"); try {' : ""}
  const data = props.data;
  const selected = ${lowered ? '_rSig("k-1", -1)' : "signal(-1)"};
  const open = ${lowered ? '_rSig("k-2", false)' : "signal(false)"};
  const mode = props.theme();
  ${lowered ? "return _rBOut(B, (" : "return ("}
    <main data-mode={mode}>
      <h1>{data.title}</h1>
      <Show when={() => open()} fallback={<p>closed</p>}><p>open</p></Show>
      <section data-grid="">
        <For each={() => data.rows} by={(row) => row.id}>
          {(row) => (
            <article data-row={row().id} data-state={selected() === row().id ? "selected" : "even"}>
              <button type="button" onClick={() => selected.set(row().id)}>Pick</button>
              <dl><dt>Field</dt><dd>{row().values[0]}</dd></dl>
            </article>
          )}
        </For>
      </section>
    </main>
  )${lowered ? ")" : ""};
  ${lowered ? "} finally { _rBEnd(B); }" : ""}
}
export function App(props) {
  ${lowered ? 'const B = _rB("App", 0); try {' : ""}
  const theme = ${lowered ? '_rSig("k-3", "x")' : 'signal("x")'};
  ${lowered ? "return _rBOut(B, (" : "return ("}<Layout><Page data={props.data} theme={theme} /></Layout>)${lowered ? ")" : ""};
  ${lowered ? "} finally { _rBEnd(B); }" : ""}
}
`;
const data: Data = { title: "Records", rows: Array.from({ length: 200 }, (_, i) => ({ id: i + 1, values: [i * 3] })) };

const tailOf = (html: string): { script: string; tail: FlushTail } => {
  const match = html.match(/<script type="rivet\/boundaries"[^>]*>(.*?)<\/script>/s);
  assert.ok(match, "boundaries tail present:\n" + html.slice(-400));
  return { script: match[0], tail: expandTail(JSON.parse(match[1]!)) };
};

type AppModule = { App: (p: { data: Data }) => ServerValue };
async function loweredApp(): Promise<AppModule["App"]> {
  const out = compile(page(true), { target: "server", filename: "page.tsx" });
  assert.deepEqual(out.diagnostics, []);
  return (await importServer<AppModule>(out.code)).App;
}

test("tail script: memoised attributes + loader per manifest; JSON and nonce stay per request", async () => {
  const App = await loweredApp();
  const m = { ...manifest, symbols: { App: "/page.js", Layout: "/page.js", Page: "/page.js" } };
  const render = (options: object) => derivedToString(() => App({ data }), { manifest: m, ...options }) as Promise<string>;
  const a = await render({}),
    b = await render({}),
    n1 = await render({ nonce: "abc" }),
    n2 = await render({ nonce: 'x"y<z' });
  // Same page shape: byte-identical (the memoised fragments), the loader after the tail.
  assert.equal(a, b);
  assert.match(a, /<script type="rivet\/boundaries" data-rt="\/rt\.js" data-fo="\/rt\.js \/page\.js">\{.*?\}<\/script><script>\(function/s);
  // Nonce presence is part of the key; its value is a sanitised slot.
  assert.match(n1, /<\/script><script nonce="abc">\(function/);
  assert.match(n2, /<\/script><script nonce="xyz">\(function/);
  assert.equal(n1.replace('nonce="abc"', ""), a.replace("<script>(function", "<script >(function"));
  // Another manifest (another runtime URL): its own fragments.
  const other = (await derivedToString(() => App({ data }), { manifest: { ...m, runtime: "/rt2.js" } })) as string;
  assert.match(other, /data-rt="\/rt2\.js" data-fo="\/rt2\.js \/page\.js"/);
  assert.equal(other.replaceAll("/rt2.js", "/rt.js"), a);
});

// FLAT: with a list-free runtime in the manifest (`flat`), a render whose boundaries start no keyed list names it (data-rt +
// fetch-ahead); a render with a `<For>` inside a boundary keeps `runtime`; the memoised fragments / lists keep them apart.
test("tail script: manifest `flat` for a render without a keyed list inside a boundary, `runtime` with one", async () => {
  const App = await loweredApp();
  const solo = compile(
    `import { _rB, _rBOut, _rBEnd, _rSig } from "@rivetjs/runtime/server-derived";
export function Solo() {
  const B = _rB("Solo", 0); try {
  const n = _rSig("k-0", 0);
  return _rBOut(B, (<button type="button" onClick={() => n.set(n() + 1)}>{n()}</button>));
  } finally { _rBEnd(B); }
}
`,
    { target: "server", filename: "solo.tsx" },
  );
  assert.deepEqual(solo.diagnostics, []);
  const { Solo } = await importServer<{ Solo: () => ServerValue }>(solo.code);
  const m = { ...manifest, flat: "/flat.js", symbols: { App: "/page.js", Layout: "/page.js", Page: "/page.js", Solo: "/solo.js" } };
  for (let round = 0; round < 2; round++) {
    const flat = (await derivedToString(() => Solo(), { manifest: m })) as string;
    assert.match(flat, /<script type="rivet\/boundaries" data-rt="\/flat\.js"[ >]/);
    assert.doesNotMatch(flat, /\/rt\.js/);
    const listed = (await derivedToString(() => App({ data }), { manifest: m })) as string;
    assert.match(listed, /<script type="rivet\/boundaries" data-rt="\/rt\.js" data-fo="\/rt\.js \/page\.js">/);
  }
  // Without `flat` (a build without lists, or not sound): `runtime` as before.
  const plain = (await derivedToString(() => Solo(), { manifest: { ...m, flat: undefined } })) as string;
  assert.match(plain, /data-rt="\/rt\.js"[ >]/);
});

test("hand-lowered page: boundary records, keyed values, wake lists, markers; nothing of the serialized state", async () => {
  const App = await loweredApp();
  const html = (await derivedToString(() => App({ data }), { manifest })) as string;
  const { tail } = tailOf(html);
  // Records in creation (parent-first) order: App (page root) → Layout → Page (Layout's lazy child renders under it).
  assert.deepEqual(tail.b, [
    // BCHAIN: each one renders one element (ATTR 2 at render: `data-b` on it, no comment pair).
    [1, 0, 2, "App", ["k-3", "x"]],
    [2, 1, 2, "Layout", ["k-0", "light"]],
    // Page is independent per the compiler (flags 1) but its `theme` prop is a function: demoted (8), no props.
    [3, 2, 10, "Page", ["k-1", -1, "k-2", false]],
  ]);
  // Page's body read App's `theme` signal: App's key wakes Page. Page's own reads (`selected()` in rows, `open()` in the
  // Show condition, rendered under Page's frame) wake nobody.
  assert.deepEqual(tail.w, { "1.k-3": [3] });
  // Markers: no `_rBAttr` in the hand lowering, but every boundary renders one element (BCHAIN: `data-b` at render, the
  // App → Layout chain one list, innermost first); branch regions kept, no `data-r` / text markers; the rows (one
  // `<article>` each, through the row hook) are bare (UIROWS).
  assert.match(html, /^<div data-layout="resume" data-b="2 1">/);
  assert.ok(!html.includes("<!--b"));
  assert.ok(!html.includes("<!--/b-->"));
  assert.equal(html.match(/<!--r\d*\[-->/g)?.length, 1, "1 Show branch, 200 bare rows");
  assert.equal(html.match(/<section data-grid="">(?:<!--\[-->)?<article /g)?.length, 1);
  assert.equal(html.match(/<\/article><article /g)?.length, 199);
  assert.ok(!html.includes("data-r="));
  assert.ok(!html.includes('type="rivet/state"'));
  assert.ok(!html.includes("<!--r1-->"));
  // The App boundary rendered a component call as its root (no own element): its id joins Layout's `data-b` (BCHAIN).
  assert.match(html, /<div data-layout="resume" data-b="2 1">/);
});

test("ABI outside a derived render: null tokens, plain signals, plain values", async () => {
  const App = await loweredApp();
  const plain = renderToString(() => App({ data })) as string;
  assert.ok(!plain.includes("<!--b"));
  assert.ok(!plain.includes("rivet/boundaries"));
  assert.ok(plain.includes("<!--r") === false, "no row markers without a recorder");
  assert.equal(_rB("X", 3, { a: 1 }), null);
  assert.equal(_rBOut(null, "v"), "v");
  assert.equal(_rBAttr(null), null);
  _rBEnd(null);
  const s = _rSig("k", 1);
  assert.equal(s(), 1);
  s.set(2);
  assert.equal(s(), 2);
});

test("flags: independent props kept, demoted on non-data props, UNKEYED for non-data state, repeated sites, data-b", async () => {
  const held = { items: [1, 2], label: "x", nested: { ok: true, n: null } };
  const bad = { onPick: () => 1 };
  const render = () =>
    derivedToString(
      () => {
        const A = _rB("A", 1 | 2, held);
        try {
          _rSig("s-0", 1);
          _rSig("s-0", 2);
          _rSig("s-1", new Map());
          _rSigStore("s-2", { n: 1, list: [1] });
          const B = _rB("B", 1, bad);
          _rBEnd(B);
          const C = _rB("C", 1);
          _rBEnd(C);
          return _rBOut(A, [_rBAttr(A), _rBOut(C, "c")]);
        } finally {
          _rBEnd(A);
        }
      },
      { manifest },
    ) as string;
  const html = render();
  const { tail } = tailOf(html);
  assert.deepEqual(tail.b, [
    [1, 0, 1 | 2 | 4, "A", ["s-0", 1, "s-0#2", 2, "s-2", { n: 1, list: [1] }], held],
    [2, 1, 8 | 16, "B", []],
    [3, 1, 8, "C", []],
  ]);
  assert.equal(tail.w, undefined);
  // `_rBAttr` makes `data-b` and suppresses the comment pair; C (no attr) gets one.
  assert.ok(html.includes(' data-b="1"'));
  assert.ok(!html.includes("<!--b1-->"));
  assert.ok(html.includes("<!--b3-->c<!--/b-->"));
});

test("repeated sites: numbered by a scan, then by a Map once a unit holds many keys (rows of a non-boundary component)", () => {
  const html = derivedToString(
    () => {
      const A = _rB("A", 0);
      try {
        for (let i = 0; i < 12; i++) {
          _rSig("row", i);
          if (i % 3 === 0) _rSig("r", i && -i);
        }
        _rSig("row#x", 0);
        return _rBOut(A, "a");
      } finally {
        _rBEnd(A);
      }
    },
    { manifest },
  ) as string;
  const signals = tailOf(html).tail.b[0]![4] as unknown[];
  const names = signals.filter((_, i) => i % 2 === 0);
  assert.deepEqual(names, [
    "row",
    "r",
    "row#2",
    "row#3",
    "row#4",
    "r#2",
    "row#5",
    "row#6",
    "row#7",
    "r#3",
    "row#8",
    "row#9",
    "row#10",
    "r#4",
    "row#11",
    "row#12",
    "row#x",
  ]);
  assert.deepEqual(
    signals.filter((_, i) => i % 2 === 1),
    [0, 0, 1, 2, 3, -3, 4, 5, 6, -6, 7, 8, 9, -9, 10, 11, 0],
  );
});

test("keyed signal: set / update are methods (the base signal's contract), reads track, writes note", () => {
  derivedToString(
    () => {
      const A = _rB("A", 0);
      try {
        const s = _rSig("k", 1);
        assert.equal(s.set(2), 2);
        assert.equal(
          s.update((v) => v + 1),
          3,
        );
        assert.equal(s(), 3);
        const other = _rSig("j", 0);
        assert.equal(s.set.call(other, 5), 5);
        assert.equal(other(), 5);
        return _rBOut(A, "a");
      } finally {
        _rBEnd(A);
      }
    },
    { manifest },
  );
});

test("_rBOut: inert values (scalars, compiled templates of scalars, NOLAZY) render the same markers without a context frame", async () => {
  const html = await derivedToString(
    () => {
      const A = _rB("A", 0);
      try {
        const B = _rB("B", 0);
        const C = _rB("C", 0);
        const D = _rB("D", 0);
        let lazy = "";
        const E = _rB("E", 0);
        const slot = _rBOut(E, () => {
          // A lazy slot still renders under E's frame: a keyed signal made there registers on E.
          lazy = String(_rSig("e", 7)());
          return lazy;
        });
        _rBEnd(E);
        const out = [
          _rBOut(B, null),
          _rBOut(C, compiledTemplate(["<i", ">", "</i>"], [_rBAttr(C), "c"])),
          _rBOut(D, compiledTemplate(["<b>", "</b>"], ["d"]), NOLAZY),
          slot,
        ];
        _rBEnd(D);
        _rBEnd(C);
        _rBEnd(B);
        return _rBOut(A, out);
      } finally {
        _rBEnd(A);
      }
    },
    { manifest },
  );
  // (BCHAIN: D's one compiled element takes `data-b` at render.)
  assert.ok(html.startsWith('<!--b1--><!--b2--><!--/b--><i data-b="3">c</i><b data-b="4">d</b><!--b5-->7<!--/b--><!--/b-->'), html);
  const { tail } = tailOf(html);
  assert.deepEqual(
    tail.b.map((r) => [r[0], r[3], r[4]]),
    [
      [1, "A", []],
      [2, "B", []],
      [3, "C", []],
      [4, "D", []],
      [5, "E", ["e", 7]],
    ],
  );
});

test("discarded pass (_rUnrecorded, cdk collection build): no boundary, no keyed state; the host keeps its own", async () => {
  let inner: unknown = "unset",
    plain: unknown = null;
  const html = await derivedToString(
    () => {
      const A = _rB("A", 0);
      try {
        const a = _rSig("a", 1);
        _rUnrecorded(() => {
          const B = _rB("B", 0);
          inner = B;
          try {
            plain = _rSig("b", 2);
            return _rBOut(B, "x");
          } finally {
            _rBEnd(B);
          }
        });
        const C = _rB("C", 0);
        try {
          return _rBOut(A, [String(a()), _rBOut(C, "c")]);
        } finally {
          _rBEnd(C);
        }
      } finally {
        _rBEnd(A);
      }
    },
    { manifest },
  );
  assert.equal(inner, null);
  // A plain signal (no tracked getter: no `SRC`, no wake key).
  assert.equal(typeof plain, "function");
  assert.equal((plain as () => number)(), 2);
  assert.ok(html.startsWith("<!--b1-->1<!--b2-->c<!--/b--><!--/b-->"), html);
  const { tail } = tailOf(html);
  // Ids stay dense: C is 2, nothing of B / "b".
  assert.deepEqual(
    tail.b.map((r) => [r[0], r[1], r[3], r[4]]),
    [
      [1, 0, "A", ["a", 1]],
      [2, 1, "C", []],
    ],
  );
});

test("isData: JSON data only", () => {
  assert.ok(isData({ a: [1, "x", null, { b: true }] }));
  assert.ok(isData(Object.create(null)));
  for (const value of [() => 1, new Map(), new Date(), NaN, Infinity, Symbol(), undefined, [1, , 2], { d: new Date() }, new (class {})()])
    assert.equal(isData(value), false, String(value));
});

const derived = hasDerivedModel();
(derived ? test : test.skip)("compiled page under resume.model derived: the same tail shape, data-b roots, no state script", async () => {
  const out = compile(page(false), { target: "server", filename: "page.tsx", resume: { module: "src/page.tsx" } });
  assert.deepEqual(out.diagnostics, []);
  const { App } = await importServer<AppModule>(out.code);
  const html = (await derivedToString(() => App({ data }), { manifest })) as string;
  const { tail } = tailOf(html);
  // Boundary names are module-qualified (`<resume module>#<Name>`, the same in the DOM target's `_b`). Every keyed init is a
  // literal: a compiler that flags them `LIT` (ZERO S1) ships none of the unwritten values.
  const lit = out.code.includes(", undefined, 1)") ? 0 : 1;
  assert.deepEqual(
    tail.b.map(([id, parent, flags, name, signals]) => [id, parent, flags, name, signals.length / 2]),
    [
      // BCHAIN: App returns Layout's element: its id joins Layout's `data-b` (ATTR at render).
      [1, 0, 2, "src/page.tsx#App", 1 * lit],
      [2, 1, 2, "src/page.tsx#Layout", 1 * lit],
      // `open` is a `const` signal over a literal that is only ever read (ZERO A2): the compiler keys `selected` alone.
      [3, 2, 2, "src/page.tsx#Page", 1 * lit],
    ],
  );
  assert.ok(html.includes('<div data-layout="resume" data-b="2 1">'));
  assert.ok(html.includes('data-b="3"'));
  assert.ok(!html.includes("data-r="));
  assert.ok(!html.includes('type="rivet/state"'));
  assert.deepEqual(Object.values(tail.w ?? {}), [[3]]);
});
