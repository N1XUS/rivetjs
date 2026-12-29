// The press that wakes a page keeps the text it was pressed on. Safari gives no `click` when the text node under the
// pointer left the page between the press and the release, even if it came back at once: the first click did nothing.
// Real derived server + DOM targets (skips on a wasm without the model).
import { test } from "vitest";
import assert from "node:assert/strict";
import { compile, hasDerivedModel } from "@rivetjs/compiler";
import type { ServerValue } from "@rivetjs/runtime/server";
import { derivedToString } from "@rivetjs/runtime/server-derived";
import { importServer } from "./resume/compile.ts";
import { DERIVED_BUILD, rewrite, withPage } from "./resume/harness.ts";

const page = (label: string): string => `
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
const NAMES = { open: "Open", closed: "Closed" };
function Stop(props) {
  const own = () => <>{NAMES[props.name] ?? props.name}</>;
  const isOpen = () => props.name === "open";
  return <button id={props.name} onClick={() => props.onPress(props.name)}>${label}</button>;
}
export function App() {
  const says = signal("nothing");
  const press = (name) => says.set(name);
  return <main>
    <div><For each={["open", "closed"]} by={(name) => name}>{(name) => <Stop name={name()} onPress={press} />}</For></div>
    <p id="says">{says()}</p>
  </main>;
}`;
const RESUME = { module: "src/page.tsx", boundaries: ["App", "Stop"], independent: ["App"] };
const manifest = { hash: "t", runtime: "/rt.js", symbols: { "src/page.tsx#App": "/page.js", "src/page.tsx#Stop": "/page.js" } };
const alias = JSON.stringify(import.meta.resolve("@rivetjs/runtime/server-derived-reactivity"));
const compiled = hasDerivedModel() ? test : test.skip;

async function files(source: string): Promise<Record<string, string>> {
  const server = compile(source, { target: "server", filename: "page.tsx", resume: RESUME } as never);
  const dom = compile(source, { target: "dom", filename: "page.tsx", resume: RESUME } as never);
  assert.deepEqual([...server.diagnostics, ...dom.diagnostics], []);
  const { App } = await importServer<{ App: () => ServerValue }>(server.code.replaceAll('"@rivetjs/reactivity"', alias));
  return {
    ...DERIVED_BUILD,
    "/": "<!doctype html><html><body>" + (await derivedToString(() => App(), { manifest })) + "</body></html>",
    "/rt.js": 'export { default } from "/dom-derived.ts";',
    "/page.js": rewrite(dom.code.replaceAll('"@rivetjs/reactivity"', '"/derived-reactivity.ts"')),
  };
}

/** What stands on the button, and how it reads. */
const LABELS: Record<string, [label: string, text: string]> = {
  "a fragment from a function": ["{own()}", "Closed"],
  "words and a part that is not there": ["{NAMES[props.name]}{isOpen() ? <b>!</b> : null}", "Closed"],
  "a list": ['{[NAMES[props.name], " now"]}', "Closed now"],
  "a fragment beside words": ["Go: {own()}", "Go: Closed"],
};
for (const [name, [label, text]] of Object.entries(LABELS))
  compiled("browser: the first press keeps the text under the pointer: " + name, async () => {
    await withPage(await files(page(label)), async (page) => {
      await page.goto("http://rivet.test/");
      await page.evaluate(() => {
        const gone: string[] = ((window as unknown as { gone: string[] }).gone = []);
        const observer = new MutationObserver((records) => {
          for (const { removedNodes } of records) for (const n of removedNodes) if (n.nodeType !== 8 && n.textContent) gone.push(n.textContent);
        });
        for (const button of document.querySelectorAll("button")) observer.observe(button, { childList: true, subtree: true });
      });
      await page.click("#closed");
      await page.waitForFunction(() => document.querySelector("#says")!.textContent === "closed", undefined, { timeout: 3000 });
      assert.deepEqual(await page.evaluate(() => (window as unknown as { gone: string[] }).gone), []);
      assert.equal(await page.textContent("#closed"), text);
    });
  });

const FIELD = `
import { signal } from "@rivetjs/reactivity";
export function App() {
  const text = signal("first words");
  return <main><textarea id="text" onFocus={() => {}} model:value={text} /><pre id="says">{text()}</pre></main>;
}`;
compiled("browser: what is chosen in a textarea stays chosen while the page wakes up, and typing replaces it", async () => {
  await withPage(await files(FIELD), async (page) => {
    await page.goto("http://rivet.test/");
    await page.evaluate(() => {
      const area = document.querySelector<HTMLTextAreaElement>("#text")!;
      const seen = ((window as unknown as { gone: number }).gone = 0);
      new MutationObserver((records) => ((window as unknown as { gone: number }).gone += records.length)).observe(area, { childList: true });
      area.select();
      area.focus();
      return seen;
    });
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => (window as unknown as { gone: number }).gone), 0);
    assert.deepEqual(
      await page.evaluate(() => [(document.activeElement as HTMLTextAreaElement).selectionStart, (document.activeElement as HTMLTextAreaElement).selectionEnd]),
      [0, 11],
    );
    await page.keyboard.insertText("new");
    await page.waitForFunction(() => document.querySelector("#says")!.textContent === "new", undefined, { timeout: 3000 });
  });
});
