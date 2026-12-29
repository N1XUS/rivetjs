// A boundary the server drew empty that shows rows after a press: when the place around it shows something else, those
// rows leave with it. The slot above used to remember the two comments of the server only, and the rows stayed.
// Real derived server + DOM targets (skips on a wasm without the model).
import { test } from "vitest";
import assert from "node:assert/strict";
import { compile, hasDerivedModel } from "@rivetjs/compiler";
import type { ServerValue } from "@rivetjs/runtime/server";
import { derivedToString } from "@rivetjs/runtime/server-derived";
import type { Page } from "playwright";
import { importServer } from "./resume/compile.ts";
import { DERIVED_BUILD, rewrite, withPage } from "./resume/harness.ts";

const page = (place: string, setup = ""): string =>
  `
import { computed, createContext, signal, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
const View = createContext(null);
const NAMES = { a: "Lawn", b: "Berries" };
function Row(props) { return <p>{props.label}</p>; }
function All() { return <><Row label="Season" /><Row label="Pump" /></>; }
function Zone() {
  const { shown } = useContext(View);
  const name = () => NAMES[shown()];
  return <>{name() ? <><Row label={name()} /><Row label="Soak" /></> : null}</>;
}
function Box() {
  const { shown } = useContext(View);
  SETUP
  return <div id="box">${place}</div>;
}
export function App() {
  const shown = signal(null);
  return <Provider token={View} value={{ shown }}><main>
    <span onClick={() => shown.set("a")}><a id="link" href="#sample">link</a></span>
    <button id="a" onClick={() => shown.set("a")}>a</button>
    <button id="b" onClick={() => shown.set("b")}>b</button>
    <button id="all" onClick={() => shown.set("*")}>all</button>
    <Box /></main></Provider>;
}`.replace("SETUP", setup);
const BOUNDARIES = ["App", "Box", "Zone", "Row"];
const RESUME = { module: "src/page.tsx", boundaries: BOUNDARIES, independent: ["App"] };
const manifest = { hash: "t", runtime: "/rt.js", symbols: Object.fromEntries(BOUNDARIES.map((name) => ["src/page.tsx#" + name, "/page.js"])) };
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
/** Presses a button and waits until the rows read `rows`. */
async function press(page: Page, id: string, rows: string[]): Promise<void> {
  await page.click("#" + id);
  const read = (): Promise<string[]> => page.$$eval("#box p", (all) => all.map((p) => p.textContent!));
  await page.waitForFunction((n) => document.querySelectorAll("#box p").length === n, rows.length, { timeout: 3000 }).catch(() => {});
  assert.deepEqual(await read(), rows, "after " + id);
}
const PLACES: Record<string, string | [place: string, setup: string]> = {
  "a choice from a function": ["{ours()}", 'const ours = () => <>{shown() === "*" ? <All /> : <Zone />}</>;'],
  "a choice in a fragment": '{<>{shown() === "*" ? <All /> : <Zone />}</>}',
  "a choice alone": '{shown() === "*" ? <All /> : <Zone />}',
  "a choice beside text": '{["Rows: ", shown() === "*" ? <All /> : <Zone />]}',
  "one element made once": ['{shown() === "*" ? <All /> : zone}', "const zone = <Zone />;"],
};
for (const [name, place] of Object.entries(PLACES))
  compiled("browser: rows a boundary got after a press leave with it: " + name, async () => {
    await withPage(await files(typeof place === "string" ? page(place) : page(...place)), async (page) => {
      await page.goto("http://rivet.test/");
      await press(page, "a", ["Lawn", "Soak"]);
      await press(page, "all", ["Season", "Pump"]);
      await press(page, "b", ["Berries", "Soak"]);
      await press(page, "all", ["Season", "Pump"]);
    });
  });

// `host` of a link is a part of its address (""), not the element around a shadow tree.
compiled("browser: a link that leaves the page during its own press breaks nothing", async () => {
  await withPage(await files(page("<Zone />")), async (page) => {
    await page.goto("http://rivet.test/");
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await press(page, "a", ["Lawn", "Soak"]);
    await page.evaluate(() => {
      const link = document.querySelector("#link")!;
      window.addEventListener("click", () => link.remove(), { once: true, capture: true });
    });
    await page.click("#link");
    await press(page, "b", ["Berries", "Soak"]);
    assert.deepEqual(errors, []);
  });
});
