// A press on an icon that stands in the app's data. Such an element is made outside the components, so the browser's own
// takes the place of the server's while the page wakes up: a press held on the old one used to go nowhere.
// Real derived server + DOM targets (skips on a wasm without the model).
import { test } from "vitest";
import assert from "node:assert/strict";
import { compile, hasDerivedModel } from "@rivetjs/compiler";
import type { ServerValue } from "@rivetjs/runtime/server";
import { derivedToString } from "@rivetjs/runtime/server-derived";
import { importServer } from "./resume/compile.ts";
import { DERIVED_BUILD, rewrite, withPage } from "./resume/harness.ts";

const page = (list: string): string => `
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
const BILLS = [
  { id: "rent", icon: <svg id="rent-icon" width="20" height="20"><path d="M0 0h20v20H0z" /></svg> },
  { id: "power", icon: <svg id="power-icon" width="20" height="20"><path d="M0 0h20v20H0z" /></svg> },
];
function Bill(props) {
  return <button id={props.bill.id} onClick={() => props.onPress(props.bill.id)}><span>{props.bill.icon}</span></button>;
}
export function App() {
  const says = signal("nothing");
  return <main>
    <div>${list}</div>
    <p id="says">{says()}</p>
  </main>;
}`;
const RESUME = { module: "src/page.tsx", boundaries: ["App", "Bill"], independent: ["App"] };
const manifest = { hash: "t", runtime: "/rt.js", symbols: { "src/page.tsx#App": "/page.js", "src/page.tsx#Bill": "/page.js" } };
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

/** How the list is written. */
const LISTS: Record<string, string> = {
  "components in a For": "<For each={BILLS} by={(bill) => bill.id}>{(bill) => <Bill bill={bill()} onPress={(id) => says.set(id)} />}</For>",
  "plain rows of a For":
    "<For each={BILLS} by={(bill) => bill.id}>{(bill) => <button id={bill().id} onClick={() => says.set(bill().id)}><span>{bill().icon}</span></button>}</For>",
  "a map": "{BILLS.map((bill) => <Bill bill={bill} onPress={(id) => says.set(id)} />)}",
};
for (const [name, list] of Object.entries(LISTS))
  compiled("browser: a first press on an icon from the data counts: " + name, async () => {
    await withPage(
      await files(page(list)),
      async (page) => {
        await page.goto("http://rivet.test/");
        await page.click("#power-icon path");
        await page.waitForFunction(() => document.querySelector("#says")!.textContent === "power", undefined, { timeout: 3000 });
        assert.equal(await page.locator("#power-icon").count(), 1);
      },
      { delays: { "/page.js": 300 } },
    );
  });

const LINK = `
import { signal } from "@rivetjs/reactivity";
const HINT = <span>Once a month, <a id="link" href="#sample">read one</a></span>;
export function App() {
  const says = signal(0);
  return <main><button id="more" onClick={() => says.set(says() + 1)}>{says()}</button><p>{HINT}</p></main>;
}`;
for (const way of ["click", "Tab"])
  compiled(`browser: a link from the data keeps the focus while the page wakes up: ${way}`, async () => {
    await withPage(await files(LINK), async (page) => {
      await page.goto("http://rivet.test/");
      const old = await page.$("#link");
      if (way === "click") await page.click("#link");
      else {
        await page.keyboard.press("Tab");
        await page.keyboard.press("Tab");
        assert.equal(await page.evaluate(() => document.activeElement!.id), "link");
      }
      await page.evaluate(() => document.querySelector<HTMLElement>("#more")!.click());
      await page.waitForFunction(() => document.querySelector("#more")!.textContent === "1", undefined, { timeout: 3000 });
      assert.equal(await old!.evaluate((link) => link.isConnected), false, "made anew: what this test is about");
      assert.equal(await page.evaluate(() => document.activeElement!.id), "link");
    });
  });
