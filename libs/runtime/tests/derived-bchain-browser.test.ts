// Boundary chains on their root element (BCHAIN 2026-11-10): a boundary whose output is exactly one element carries its
// id in that element's `data-b` instead of a `<!--bN-->…<!--/b-->` pair — at render (`server-derived.ts` `onRoot`): a
// value that is one compiled template writing one element (the attribute slot spliced in last in its start tag), or the
// value the boundary that just closed returned with its `data-b` (`return <Inner/>`: the inner record's attribute takes
// the outer id after its own, innermost first). Pins, on the real derived server + DOM targets: a three-boundary chain over
// a non-ATTR element and a chain over a compiler ATTR element are one attribute each, a two-element boundary keeps its
// comment pair (mixed page); the browser adopts every unit of a chain over the server nodes (no re-render, no adopt
// warning), from the page root and standalone (an independent chain member found by `data-b~=`).
import { test } from "vitest";
import assert from "node:assert/strict";
import { compile, hasDerivedModel } from "@rivetjs/compiler";
import type { ServerValue } from "@rivetjs/runtime/server";
import { _rootTag, derivedToString } from "@rivetjs/runtime/server-derived";
import { importServer } from "./resume/compile.ts";
import { DERIVED_BUILD, rewrite, withPage } from "./resume/harness.ts";

const SOURCE = `import { signal } from "@rivetjs/reactivity";
function Leaf(props: { label: string; onBump: () => void }) {
  const n = signal(0);
  // Not a compiler ATTR boundary (the return is no JSX element literal): the server puts its id on the root at render.
  const el = <button type="button" class="leaf" onClick={() => (n.set(n() + 1), props.onBump())}>{props.label}:{n()}</button>;
  return el;
}
function Mid(props: { label: string; onBump: () => void }) {
  return <Leaf label={props.label} onBump={props.onBump} />;
}
export function Top(props: { name: string }) {
  const t = signal(0);
  return <Mid label={props.name + t()} onBump={() => t.set(t() + 1)} />;
}
function Spread(props: Record<string, unknown>) {
  const n = signal(0);
  return <span id="spread" {...props} onClick={() => n.set(n() + 1)}>{n()}</span>;
}
function Wrap() {
  return <Spread title="w" />;
}
// A fragment / array around the one element (a top-level slot of a template, an array with empty entries): found through it.
function Frag() {
  const n = signal(0);
  return <>{null}{<em id="frag" onClick={() => n.set(n() + 1)}>{n()}</em>}</>;
}
function Arr() {
  const n = signal(0);
  return [null, <b id="arr" onClick={() => n.set(n() + 1)}>{n()}</b>, false];
}
function OverArr() {
  return <Arr />;
}
function Two() {
  const n = signal(0);
  return <><i id="two" onClick={() => n.set(n() + 1)}>{n()}</i><i>x</i></>;
}
// The page's own data-b (dynamic / static) on a root: not joined, the boundary keeps its comments.
function UserB() {
  const n = signal(0);
  const el = <label id="userb" data-b={"u" + n()} onClick={() => n.set(n() + 1)}>{n()}</label>;
  return el;
}
function UserS() {
  const n = signal(0);
  const el = <label id="users" data-b="s" onClick={() => n.set(n() + 1)}>{n()}</label>;
  return el;
}
export function Page() {
  const s = signal(0);
  return (
    <main>
      <Top name="top" />
      <Wrap />
      <Frag />
      <OverArr />
      <Two />
      <UserB />
      <UserS />
      <p id="s" onClick={() => s.set(s() + 1)}>{s()}</p>
    </main>
  );
}
`;
const compiled = hasDerivedModel() ? test : test.skip;
const resume = {
  module: "src/page.tsx",
  boundaries: ["Leaf", "Mid", "Top", "Spread", "Wrap", "Frag", "Arr", "OverArr", "Two", "UserB", "UserS", "Page"],
  independent: ["Top", "Page"],
};

async function files(): Promise<{ served: Record<string, string>; html: string; server: string }> {
  const server = compile(SOURCE, { target: "server", filename: "page.tsx", resume } as never);
  const dom = compile(SOURCE, { target: "dom", filename: "page.tsx", resume } as never);
  assert.deepEqual(server.diagnostics, []);
  assert.deepEqual(dom.diagnostics, []);
  const { Page } = await importServer<{ Page: () => ServerValue }>(server.code);
  const symbols = Object.fromEntries(resume.boundaries.map((name) => ["src/page.tsx#" + name, "/page.js"]));
  const html = (await derivedToString(() => Page(), { manifest: { hash: "t", runtime: "/rt.js", symbols } } as never)) as string;
  return {
    html,
    server: server.code,
    served: {
      ...DERIVED_BUILD,
      "/": "<!doctype html><html><body>" + html + "</body></html>",
      "/rt.js": 'export { default } from "/dom-derived.ts";',
      "/page.js": rewrite(dom.code),
    },
  };
}

test("rootTag: the attribute slot goes last in the one root's start tag", () => {
  const at = (fragments: string[]) => {
    const r = _rootTag(Object.freeze(fragments));
    return r && [[...r[0]], r[1]];
  };
  assert.deepEqual(at(["<li>", "</li>"]), [["<li", ">", "</li>"], 0]);
  assert.deepEqual(at(['<li class="a>b"', "", ">", "</li>"]), [['<li class="a>b"', "", "", ">", "</li>"], 2]);
  assert.deepEqual(at(["<img src=x/>"]), [["<img src=x", "/>"], 0]);
  assert.deepEqual(at(["<div><p>", "</p></div>"]), [["<div", "><p>", "</p></div>"], 0]);
  // Not one element at the top: text, two elements, a slot at the top, a comment, raw text.
  for (const fragments of [
    ["a<li></li>"],
    ["<li></li><li></li>"],
    ["<li></li>", ""],
    ["<!--b1--><li></li>"],
    ["<textarea></textarea>"],
    ['<li data-b="x">', "</li>"],
    ['<li class="', '">', "</li>"],
  ])
    assert.equal(_rootTag(Object.freeze(fragments)), null, fragments.join("|"));
});

compiled("boundary chains: one data-b list per root element; mixed page adopts from the root and standalone", async () => {
  const { served, html, server } = await files();
  // Leaf is no compiler ATTR boundary, Spread is.
  assert.match(server, /R_b\("src\/page\.tsx#Leaf", 0\b/);
  assert.match(server, /R_b\("src\/page\.tsx#Spread", 2\b/);
  // Page 1 (ATTR), Top 2, Mid 3, Leaf 4: one attribute, innermost first; Wrap 5 over Spread 6 (ATTR); Frag 7; OverArr 8
  // over Arr 9; Two 10 keeps its comments.
  assert.match(html, /<main data-b="1"><!--\[--><button type="button" class="leaf" data-b="4 3 2">/);
  assert.match(html, /<span id="spread" title="w" data-b="6 5">/);
  assert.match(html, /<em id="frag" data-b="7">/);
  assert.match(html, /<b id="arr" data-b="9 8">/);
  assert.match(html, /<!--b10--><i id="two">/);
  assert.match(html, /<!--b11--><label id="userb" data-b="u0">/);
  assert.match(html, /<!--b12--><label id="users" data-b="s">/);
  assert.equal(html.match(/<!--b\d+-->/g)?.length, 3);
  assert.equal(html.match(/<!--\/b-->/g)?.length, 3);
  // The records say where their markup is (ATTR).
  const tail = JSON.parse(/<script type="rivet\/boundaries"[^>]*>(.*?)<\/script>/.exec(html)![1]!) as { b: unknown[][] };
  const flags = new Map<number, number>();
  for (const r of tail.b) if ((r[3] as number) >= 0) flags.set(r[0] as number, r[2] as number);
  for (const id of [2, 3, 4, 5, 6, 7, 8, 9]) if (flags.has(id)) assert.ok(flags.get(id)! & 2, "b" + id + " ATTR");
  if (flags.has(10)) assert.equal(flags.get(10)! & 2, 0);
  for (const order of [
    ["leaf", "s", "two", "spread", "frag", "arr", "userb", "users"],
    ["users", "arr", "s", "frag", "userb", "leaf", "spread", "two"],
  ])
    await withPage(served, async (page) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => (message.type() === "warning" || message.type() === "error") && errors.push(message.text()));
      await page.addInitScript(() => void ((window as unknown as Record<string, unknown>).requestIdleCallback = () => 0));
      await page.goto("http://rivet.test/");
      // Server nodes, to check they are adopted (not re-rendered).
      await page.evaluate(() => {
        const w = window as unknown as Record<string, unknown>;
        w.leaf = document.querySelector(".leaf");
        w.spread = document.querySelector("#spread");
        w.two = document.querySelector("#two");
        w.s = document.querySelector("#s");
        w.frag = document.querySelector("#frag");
        w.arr = document.querySelector("#arr");
        w.userb = document.querySelector("#userb");
        w.users = document.querySelector("#users");
      });
      for (const which of order) {
        if (which === "leaf") {
          await page.click(".leaf");
          await page.waitForFunction(() => document.querySelector(".leaf")!.textContent === "top1:1");
          await page.click(".leaf");
          await page.waitForFunction(() => document.querySelector(".leaf")!.textContent === "top2:2");
        } else {
          await page.click("#" + which);
          await page.waitForFunction((id) => document.querySelector("#" + id)!.textContent === "1", which);
        }
      }
      const same = await page.evaluate(() => {
        const w = window as unknown as Record<string, unknown>;
        return ["leaf", "spread", "two", "s", "frag", "arr", "userb", "users"].map((k) => w[k] === document.querySelector(k === "leaf" ? ".leaf" : "#" + k));
      });
      assert.deepEqual(same, [true, true, true, true, true, true, true, true], order.join());
      assert.deepEqual(errors, []);
    });
});
