// A key a component answers itself moves a range input once. On a page that still sleeps nobody stops the browser's own
// step of that key: its new value must not stand, nor may the `input` it sent be told to the component.
// Real derived server + DOM targets (skips on a wasm without the model).
import { test } from "vitest";
import assert from "node:assert/strict";
import { compile, hasDerivedModel } from "@rivetjs/compiler";
import type { ServerValue } from "@rivetjs/runtime/server";
import { derivedToString } from "@rivetjs/runtime/server-derived";
import { importServer } from "./resume/compile.ts";
import { DERIVED_BUILD, rewrite, withPage } from "./resume/harness.ts";

const SLIDER = `
import { signal } from "@rivetjs/reactivity";
export function App() {
  const place = signal(96);
  const heard = signal("");
  return <main>
    <input
      id="place"
      type="range"
      min="0"
      max="96"
      value={place()}
      onKeyDown={(event) => {
        if (event.key !== "PageDown") return;
        event.preventDefault();
        place.set(place() - 5);
      }}
      onInput={(event) => (heard.set(heard() + event.currentTarget.value + " "), place.set(Number(event.currentTarget.value)))}
    />
    <pre id="says">{place()}</pre>
    <pre id="heard">{heard()}</pre>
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

/** What the page shows: the value of the input, the place the component knows, and each value it heard of. */
const shown = (): string[] => [
  document.querySelector<HTMLInputElement>("#place")!.value,
  document.querySelector("#says")!.textContent!,
  document.querySelector("#heard")!.textContent!.trim(),
];

compiled("browser: a key the component answers moves a range input once on a page that still sleeps", async () => {
  await withPage(await files(SLIDER), async (page) => {
    await page.goto("http://rivet.test/");
    await page.press("#place", "PageDown");
    await page.waitForFunction(() => document.querySelector("#says")!.textContent !== "96", undefined, { timeout: 3000 });
    await page.waitForTimeout(100);
    assert.deepEqual(await page.evaluate(shown), ["91", "91", ""]);
  });
});

compiled("browser: a key the component leaves alone keeps the browser's own step", async () => {
  await withPage(await files(SLIDER), async (page) => {
    await page.goto("http://rivet.test/");
    await page.press("#place", "ArrowLeft");
    await page.waitForFunction(() => document.querySelector("#says")!.textContent === "95", undefined, { timeout: 3000 });
    assert.deepEqual(await page.evaluate(shown), ["95", "95", "95"]);
  });
});

compiled("browser: two keys in a row on a page that still sleeps: each one counts", async () => {
  await withPage(await files(SLIDER), async (page) => {
    await page.goto("http://rivet.test/");
    await page.focus("#place");
    await page.keyboard.press("PageDown");
    await page.keyboard.press("PageDown");
    await page.waitForFunction(() => document.querySelector("#says")!.textContent === "86", undefined, { timeout: 3000 });
    await page.waitForTimeout(100);
    assert.deepEqual(await page.evaluate(shown), ["86", "86", ""]);
  });
});
