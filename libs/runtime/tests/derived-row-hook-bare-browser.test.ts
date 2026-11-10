// Bare row-hook rows (UIROWS 2026-11-10): a For whose rows render through the resume row hook (no list mount: a component
// as the row, as every cdk / ui collection item) writes its rows without row region markers when every row's value writes
// exactly one element at the top (`server-derived.ts` `roots`, all rows or none). Pins, on the real derived server + DOM
// targets: component rows (a boundary with its own state, `data-b` on its root) are bare; fragment rows, text rows and a
// list where one row writes two elements keep their markers; on-demand rows, a non-sole list, a reorder and a filter work
// over bare component rows, and each row's own state stays its row's.
import { test } from "vitest";
import assert from "node:assert/strict";
import { compile, hasDerivedModel } from "@rivetjs/compiler";
import type { ServerValue } from "@rivetjs/runtime/server";
import { _roots, derivedToString } from "@rivetjs/runtime/server-derived";
import { compiledTemplate, template } from "@rivetjs/runtime/server";
import { importServer } from "./resume/compile.ts";
import { DERIVED_BUILD, rewrite, withPage } from "./resume/harness.ts";

const SOURCE = `import { signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
const ITEMS = Array.from({ length: 200 }, (_, i) => ({ id: i + 1, label: "row " + (i + 1) }));
function Row(props: { item: { id: number; label: string }; picked: () => number; onPick: (id: number) => void }) {
  const hits = signal(0);
  return (
    <li class={props.picked() === props.item.id ? "row sel" : "row"} data-id={props.item.id}>
      <button type="button" class="pick" onClick={() => (hits.set(hits() + 1), props.onPick(props.item.id))}>{props.item.label}</button>
      <span class="hits">{hits()}</span>
    </li>
  );
}
// A row whose browser value is a region re-rendered as a whole (cdk collections' \`serverNow\`): evaluated on the server.
const now = (fn: () => unknown): unknown => (typeof document === "undefined" ? fn() : fn);
function Wide(props: { id: number }) {
  return props.id === 2 ? <><li>{props.id}</li><li>more</li></> : <li>{props.id}</li>;
}
export function List() {
  const picked = signal(0);
  const order = signal(0);
  const query = signal("");
  const grow = signal(3);
  const grown = () => ITEMS.slice(0, grow());
  const items = () => {
    const q = query();
    const all = q ? ITEMS.filter((item) => String(item.id).endsWith(q)) : ITEMS;
    return order() ? all.slice().reverse() : all;
  };
  return (
    <section>
      <input id="q" value={query()} onInput={(e) => query.set((e.currentTarget as HTMLInputElement).value)} />
      <button type="button" id="rev" onClick={() => order.set(order() ? 0 : 1)}>rev</button>
      <output id="picked">{picked()}</output>
      <ul id="rows">
        <For each={items} by={(item) => item.id}>
          {(item) => <Row item={item()} picked={picked} onPick={(id) => picked.set(id)} />}
        </For>
      </ul>
      <ol id="side-rows">
        <li id="head">head</li>
        <For each={() => ITEMS.slice(0, 5)} by={(item) => item.id}>
          {(item) => <Row item={item()} picked={picked} onPick={(id) => picked.set(id)} />}
        </For>
        <li id="tail">tail</li>
      </ol>
      <div id="grow">
        {[
          <Show when={() => picked() === -1}><p>never</p></Show>,
          <For each={grown} by={(item) => item.id}>
            {(item) => now(() => <Row item={{ ...item(), label: item().label + (picked() === item().id ? "!" : "") }} picked={picked} onPick={(id) => (picked.set(id), id === 3 && grow.set(4))} />)}
          </For>,
        ]}
      </div>
      <ul id="pairs">
        <For each={() => ITEMS.slice(0, 3)} by={(item) => item.id}>
          {(item) => <><li>{item().label}</li><li>x</li></>}
        </For>
      </ul>
      <ul id="wide">
        <For each={() => ITEMS.slice(0, 3)} by={(item) => item.id}>
          {(item) => <Wide id={item().id} />}
        </For>
      </ul>
      <p id="texts">
        <For each={() => ITEMS.slice(0, 3)} by={(item) => item.id}>
          {(item) => item().label}
        </For>
      </p>
    </section>
  );
}
`;
const compiled = hasDerivedModel() ? test : test.skip;
const resume = { module: "src/list.tsx", boundaries: ["List", "Row"], independent: ["List"] };

async function files(): Promise<{ served: Record<string, string>; html: string }> {
  const server = compile(SOURCE, { target: "server", filename: "list.tsx", resume } as never);
  const dom = compile(SOURCE, { target: "dom", filename: "list.tsx", resume } as never);
  assert.deepEqual(server.diagnostics, []);
  assert.deepEqual(dom.diagnostics, []);
  // The row hook path: no list mount.
  assert.doesNotMatch(server.code, /_rFor/);
  const { List } = await importServer<{ List: () => ServerValue }>(server.code);
  const symbols = { "src/list.tsx#List": "/list.js", "src/list.tsx#Row": "/list.js" };
  const html = (await derivedToString(() => List(), { manifest: { hash: "t", runtime: "/rt.js", symbols } } as never)) as string;
  return {
    html,
    served: {
      ...DERIVED_BUILD,
      "/": "<!doctype html><html><body>" + html + "</body></html>",
      "/rt.js": 'export { default } from "/dom-derived.ts";',
      "/list.js": rewrite(dom.code),
    },
  };
}
const inside = (html: string, id: string, tag: string): string => {
  const start = html.indexOf(`<${tag} id="${id}">`);
  return html.slice(start, html.indexOf(`</${tag}>`, start + 1 + id.length + tag.length + 7));
};
const selected = (page: import("playwright").Page) =>
  page.evaluate(() => [...document.querySelectorAll("#rows li.sel")].map((li) => (li as HTMLElement).dataset.id));

test("roots: one element at the top, else not proven", () => {
  const el = compiledTemplate(["<li>", "</li>"], ["x"]);
  assert.equal(_roots(el as never), 1);
  assert.equal(_roots([null, el, false, ""] as never), 1);
  assert.equal(_roots(compiledTemplate(["", ""], [el]) as never), 1);
  assert.equal(_roots(template(["<b>", "</b><i></i>"], ["x"]) as never), 2);
  assert.equal(_roots(compiledTemplate(["<img src=x>"], []) as never), 1);
  assert.equal(_roots(compiledTemplate(['<li class="', '">', "</li>"], ["a", "b"]) as never), -1);
  for (const value of ["text", 0, () => el, Promise.resolve(el), { id: 1 }]) assert.equal(_roots(value as never), -1, String(value));
  for (const fragments of [["a<li></li>"], ["<li></li> "], ["<!--b1--><li></li>"], ["<textarea></textarea>"], ["</li>"], ["<li>"], ["<li><!--x</li>"]])
    assert.equal(_roots(compiledTemplate(fragments, []) as never), -1, fragments[0]);
  // A slot at the top counts what it writes; a slot inside the element writes nothing at the top.
  assert.equal(_roots(compiledTemplate(["<li>", "</li>", ""], ["text", "more"]) as never), -1);
  assert.equal(_roots(compiledTemplate(["<li>", "</li>", ""], ["text", el]) as never), 2);
  assert.equal(_roots(compiledTemplate(["<li>", "</li>", ""], ["text", null]) as never), 1);
});

compiled("row-hook rows: bare component rows; fragment / text / wide rows keep markers; events, reorder, filter", async () => {
  const { served, html } = await files();
  // Bare: each row is its `data-b` element, no row marker.
  assert.doesNotMatch(inside(html, "rows", "ul"), /<!--r\d*\[-->/);
  assert.match(inside(html, "rows", "ul"), /^<ul id="rows"><!--\[--><li class="row" data-id="1" data-b="\d+">/);
  assert.doesNotMatch(inside(html, "side-rows", "ol"), /<!--r\d*\[-->/);
  // Marked: two elements per row, text rows, and a list where one row writes two elements (all rows or none).
  assert.equal(inside(html, "pairs", "ul").match(/<!--r\d*\[-->/g)?.length, 3);
  assert.equal(inside(html, "wide", "ul").match(/<!--r\d*\[-->/g)?.length, 3);
  assert.equal(inside(html, "texts", "p").match(/<!--r\d*\[-->/g)?.length, 3);
  await withPage(served, async (page) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => message.type() === "warning" && errors.push(message.text()));
    // Rows on demand: no idle row build.
    await page.addInitScript(() => void ((window as unknown as Record<string, unknown>).requestIdleCallback = () => 0));
    await page.goto("http://rivet.test/");
    for (const id of [180, 190, 185, 3, 180]) {
      await page.click(`#rows li[data-id="${id}"] .pick`);
      await page.waitForFunction((id) => document.querySelector("#picked")!.textContent === String(id), id, { timeout: 2000 });
      assert.deepEqual(await selected(page), [String(id)], `row ${id} picked`);
    }
    // Each row's own state (its boundary's `hits`) is its row's.
    const hits = () =>
      page.evaluate(() =>
        Object.fromEntries(
          [...document.querySelectorAll("#rows li")]
            .filter((li) => li.querySelector(".hits")!.textContent !== "0")
            .map((li) => [(li as HTMLElement).dataset.id, li.querySelector(".hits")!.textContent]),
        ),
      );
    assert.deepEqual(await hits(), { 180: "2", 190: "1", 185: "1", 3: "1" });
    // A list beside other content: its last row (materialised by the click) stays when a row is appended after it.
    await page.click('#grow li[data-id="3"] .pick');
    await page.waitForFunction(() => document.querySelectorAll("#grow li").length === 4);
    assert.deepEqual(await page.$$eval("#grow li", (els) => els.map((el) => (el as HTMLElement).dataset.id)), ["1", "2", "3", "4"]);
    assert.equal(await page.textContent('#grow li[data-id="3"] .pick'), "row 3!");
    // A list beside other content claims its bare rows by count.
    await page.click('#side-rows li[data-id="4"] .pick');
    await page.waitForFunction(() => document.querySelector("#picked")!.textContent === "4");
    assert.equal(await page.textContent('#side-rows li[data-id="4"] .hits'), "1");
    // Reorder: every row moves; clicks still reach the right rows; state moves with its row.
    await page.click("#rev");
    await page.waitForFunction(() => document.querySelector("#rows li")!.getAttribute("data-id") === "200");
    const ids = await page.evaluate(() => [...document.querySelectorAll("#rows li")].map((li) => +(li as HTMLElement).dataset.id!));
    assert.deepEqual(
      ids,
      Array.from({ length: 200 }, (_, i) => 200 - i),
    );
    for (const id of [5, 185, 150]) {
      await page.click(`#rows li[data-id="${id}"] .pick`);
      await page.waitForFunction((id) => document.querySelector("#picked")!.textContent === String(id), id);
      assert.deepEqual(await selected(page), [String(id)]);
    }
    assert.deepEqual(await hits(), { 180: "2", 190: "1", 185: "2", 150: "1", 5: "1", 3: "1" });
    // A filter removes the dropped rows' elements; nothing inert stays at the list's top.
    await page.click("#rev");
    await page.waitForFunction(() => document.querySelector("#rows li")!.getAttribute("data-id") === "1");
    await page.fill("#q", "5");
    await page.waitForFunction(() => document.querySelectorAll("#rows li").length === 20);
    const after = await page.evaluate(() => {
      const ul = document.querySelector("#rows")!;
      return {
        ids: [...ul.querySelectorAll("li")].map((li) => +(li as HTMLElement).dataset.id!),
        others: [...ul.childNodes].filter((n) => n.nodeType !== 1 && !(n.nodeType === 8 && (n as Comment).data === "")).length,
      };
    });
    assert.deepEqual(
      after.ids,
      Array.from({ length: 20 }, (_, i) => i * 10 + 5),
    );
    assert.equal(after.others, 0);
    await page.click('#rows li[data-id="115"] .pick');
    await page.waitForFunction(() => document.querySelector("#picked")!.textContent === "115");
    assert.deepEqual(await selected(page), ["115"]);
    await page.fill("#q", "");
    await page.waitForFunction(() => document.querySelectorAll("#rows li").length === 200);
    await page.click('#rows li[data-id="2"] .pick');
    await page.waitForFunction(() => document.querySelector("#picked")!.textContent === "2");
    assert.deepEqual(await selected(page), ["2"]);
    assert.deepEqual(errors, []);
  });
});
