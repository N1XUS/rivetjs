// BCHAIN (2026-11-10): boundaries with a client trigger (`clientEffect` `when` idle / visible / load) inside and on
// attribute-form chains (`data-b="<inner> <outer>"`) wake with no user event — located through `[data-b~=…]` / their
// comment range — and swap their child region in place (the ui Avatar delayed-fallback shape, `derived/bchain-trigger.tsx`).
// Pins: the server writes the chains as lists, every trigger fires, the regions fill, the chain roots stay server nodes.
import { test } from "vitest";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { compile, hasDerivedModel } from "@rivetjs/compiler";
import type { ServerValue } from "@rivetjs/runtime/server";
import { derivedToString } from "@rivetjs/runtime/server-derived";
import { importServer } from "./resume/compile.ts";
import { DERIVED_BUILD, rewrite, withPage } from "./resume/harness.ts";

const source = await readFile(new URL("./derived/bchain-trigger.tsx", import.meta.url), "utf8");
const names = ["Page", "Root", "Outer", "Late", "LateOuter", "Self", "SelfMid", "SelfTop"];
const resume = { module: "bchain-trigger.tsx", boundaries: names, independent: ["Page"] };
const compiled = hasDerivedModel() ? test : test.skip;

async function files(when: "idle" | "visible" | "load") {
  const server = compile(source, { target: "server", filename: "bchain-trigger.tsx", resume } as never);
  const dom = compile(source, { target: "dom", filename: "bchain-trigger.tsx", resume } as never);
  assert.deepEqual(server.diagnostics, []);
  assert.deepEqual(dom.diagnostics, []);
  const { Page } = await importServer<{ Page: (props: { when: string }) => ServerValue }>(server.code);
  const symbols = Object.fromEntries(names.map((n) => ["bchain-trigger.tsx#" + n, "/page.js"]));
  const html = (await derivedToString(() => Page({ when }), { manifest: { runtime: "/rt.js", symbols } } as never)) as string;
  return {
    html,
    served: {
      ...DERIVED_BUILD,
      "/": "<!doctype html><html><body>" + html + "</body></html>",
      "/rt.js": 'export { default } from "/dom-derived.ts";',
      "/page.js": rewrite(dom.code),
    },
  };
}

for (const when of ["idle", "visible", "load"] as const)
  compiled(`client-trigger boundaries on / under attribute-form chains wake without an event (${when})`, async () => {
    const { html, served } = await files(when);
    // Chains in attribute form: Outer over Root over the span, SelfTop / SelfMid / Self over the `<i>`.
    assert.match(html, /<span id="a" class="root" data-b="\d+ \d+">/);
    assert.match(html, /<span id="b" class="root" data-b="\d+ \d+">/);
    assert.match(html, /<i id="c" class="self" data-b="\d+ \d+ \d+">off<\/i>/);
    assert.ok(!/-late/.test(html), "the delayed regions are empty on the server");
    await withPage(served, async (page) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => (m.type() === "warning" || m.type() === "error") && errors.push(m.text()));
      await page.goto("http://rivet.test/");
      await page.evaluate(() => {
        const w = window as unknown as Record<string, unknown>;
        for (const id of ["a", "b", "c"]) w["n" + id] = document.getElementById(id);
      });
      await page.waitForFunction(
        () =>
          document.querySelector("#a #a-late")?.textContent === "NA" &&
          document.querySelector("#b #b-late")?.textContent === "NB" &&
          document.getElementById("c")?.textContent === "on",
        null,
        { timeout: 5000 },
      );
      const same = await page.evaluate(() =>
        ["a", "b", "c"].map((id) => (window as unknown as Record<string, unknown>)["n" + id] === document.getElementById(id)),
      );
      assert.deepEqual(same, [true, true, true], "chain roots adopted, not re-rendered");
      assert.equal(await page.evaluate(() => document.querySelectorAll("#a-late, #b-late").length), 2);
      assert.deepEqual(errors, []);
    });
  });
