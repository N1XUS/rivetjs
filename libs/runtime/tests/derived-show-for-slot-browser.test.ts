// A false `<Show>` followed by a `<For>` as the children of a component: the two travel as one array child. The first write to
// the list on a resumed page must remove and add rows among the server's rows, not next to them.
import { test } from "vitest";
import assert from "node:assert/strict";
import { compile } from "@rivetjs/compiler";
import type { ServerValue } from "@rivetjs/runtime/server";
import { derivedToString } from "@rivetjs/runtime/server-derived";
import { importServer } from "./resume/compile.ts";
import type { Page } from "playwright";
import { DERIVED_BUILD, rewrite, withPage } from "./resume/harness.ts";

const parts = `
function Group(props) { return <ul>{props.children}</ul>; }
function Row(props) { return <li>{props.children}</li>; }`;
const app = (before: string, row: string, after: string, isHeld = false) => `
    const items = SIG("items", [{ id: "a", text: "A" }, { id: "b", text: "B" }, { id: "c", text: "C" }]);
    return OUTPUT(<main>
      <button id="one" onClick={() => items.set([{ id: "b", text: "B" }])}>One</button>
      <button id="none" onClick={() => items.set([])}>None</button>
      <button id="all" onClick={() => items.set([{ id: "c", text: "C" }, { id: "a", text: "A2" }, { id: "d", text: "D" }])}>All</button>
      ${isHeld ? "<ErrorBoundary fallback={<p>Failed</p>}>" : ""}<Group>
        ${before}
        <For each={items()} by={(item) => item.id}>{(item) => ${row}}</For>
        ${after}
      </Group>${isHeld ? "</ErrorBoundary>" : ""}
    </main>);
`;

/** Compiles the component for both sides and serves the page. */
async function open(body: string, use: (page: Page, html: string) => Promise<void>): Promise<void> {
  const server = `import { ErrorBoundary, For, Match, Show, Switch } from "@rivetjs/runtime/dom";
import { _rB, _rBOut, _rBEnd, _rSig } from "@rivetjs/runtime/server-derived";${parts}
export function App() { const B = _rB("App", 1, {}, "click"); try {
${body.replaceAll("SIG(", "_rSig(").replace("OUTPUT(", "_rBOut(B,")}
} finally { _rBEnd(B); } }`;
  const client = `import { ErrorBoundary, For, Match, Show, Switch } from "@rivetjs/runtime/dom";
import { _b, _sig } from "@rivetjs/runtime/dom-derived";${parts}
export function App() { return _b("App", () => {
${body.replaceAll("SIG(", "_sig(").replace("OUTPUT(", "(")}
}); }`;
  const ssr = compile(server, { target: "server", filename: "slot.server.tsx" });
  const dom = compile(client, { target: "dom", filename: "slot.dom.tsx" });
  assert.deepEqual(ssr.diagnostics, []);
  assert.deepEqual(dom.diagnostics, []);
  const { App } = await importServer<{ App: () => ServerValue }>(ssr.code);
  const manifest = { hash: "t", runtime: "/rt.js", symbols: { App: "/page.js" } };
  const html = await derivedToString(() => App(), { manifest });
  await withPage(
    {
      ...DERIVED_BUILD,
      "/": "<!doctype html><body>" + html + "</body>",
      "/rt.js": 'export { default } from "/dom-derived.ts";',
      "/page.js": rewrite(dom.code),
    },
    (page) => use(page, html as string),
  );
}

const empty = "<Show when={items().length === 0}><li>Nothing</li></Show>",
  never = "<Show when={items().length > 9}><li>Many</li></Show>",
  plain = "<li>{item().text}</li>";
for (const [name, before, row, after, isHeld] of [
  ["before plain rows", empty, plain, ""],
  ["before component rows", empty, "<Row>{item().text}</Row>", ""],
  ["before rows of any shape", empty, "() => <li>{item().text}</li>", ""],
  ["on both sides", never + empty, plain, never],
  ["after the rows", "", plain, never + empty],
  ["and a Switch", "<Switch><Match when={items().length > 9}><li>Many</li></Match></Switch>" + empty, plain, ""],
  ["replaced by a condition", "{items().length === 0 && <li>Nothing</li>}", plain, ""],
  ["in an ErrorBoundary", empty, plain, "", true],
  ["in an ErrorBoundary, rows of several nodes", empty, "<><li>{item().text}</li><hr /></>", "", true],
  ["in an ErrorBoundary, a Show with a text", "<Show when={items().length > 0}>Some</Show>", "<><li>{item().text}</li><hr /></>", "", true],
  ["in an ErrorBoundary, on both sides", never, plain, empty, true],
] as [name: string, before: string, row: string, after: string, isHeld?: boolean][])
  test(`derived: a false Show beside a For in a component's children, ${name}`, async () => {
    await open(app(before, row, after, isHeld), async (page, html) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (m) => m.type() === "warning" && errors.push(m.text()));
      await page.goto("http://rivet.test/");
      // The rows are taken over, not made again: the row that stays keeps its element.
      const kept = await page.evaluate(async () => {
        const row = document.querySelectorAll("li")[1];
        document.getElementById("one")!.click();
        // One row of three is left; a slow machine takes its time.
        for (let i = 0; i < 100 && document.querySelectorAll("li").length !== 1; i++) await new Promise((done) => setTimeout(done, 20));
        return row === document.querySelector("li");
      });
      assert.equal(kept, true, "row kept");
      const one = ["one", "B"];
      const none = before.includes("Nothing") || after.includes("Nothing") ? ["none", "Nothing"] : ["none"];
      const all = ["all", "C", "A2", "D"];
      const seen: string[][] = [];
      for (const first of [
        ["one", "none", "all"],
        ["none", "all", "one"],
        ["all", "one", "none"],
      ]) {
        await page.goto("http://rivet.test/");
        for (const id of first) {
          await page.click("#" + id);
          const wanted = [one, none, all].find(([name]) => name === id)!.slice(1);
          const isThere = (texts: string[]) => [...document.querySelectorAll("li")].map((li) => li.textContent).join() === texts.join();
          await page.waitForFunction(isThere, wanted, { timeout: 5000 }).catch(() => {});
          seen.push([id, ...(await page.locator("li").allTextContents())]);
        }
      }
      assert.deepEqual(seen, [one, none, all, none, all, one, all, one, none], html as string);
      assert.deepEqual(errors, []);
    });
  });

// The first row is run twice (a trial run beside the page, then the real one), the others follow its plan: as many runs as
// without the Show.
test("derived: rows with a false Show in a component's children are taken over in one run", async (context) => {
  if (context.task.file.projectName === "runtime-dev") return context.skip();
  const body = (show: string) => `
    const items = SIG("items", Array.from({ length: 20 }, (_, i) => ({ id: "r" + i, text: "Row " + i })));
    const mark = SIG("mark", "-");
    return OUTPUT(<main>
      <button id="mark" onClick={() => mark.set("x")}>Mark</button>
      <ul>
        <For each={items()} by={(item) => item.id}>{(item) => {
          globalThis.runs = (globalThis.runs ?? 0) + 1;
          return <Row>${show}<b>{item().text}</b><u>{mark()}</u></Row>;
        }}</For>
      </ul>
    </main>);
`;
  const counts: number[] = [];
  for (const show of ["", `<Show when={item().text === ""}><i>Empty</i></Show>`])
    await open(body(show), async (page) => {
      await page.goto("http://rivet.test/");
      const kept = await page.evaluate(async () => {
        const rows = [...document.querySelectorAll("li")];
        document.getElementById("mark")!.click();
        for (let i = 0; i < 100 && !document.querySelectorAll("li")[19]!.textContent!.endsWith("x"); i++) await new Promise((done) => setTimeout(done, 20));
        return [...document.querySelectorAll("li")].every((row, i) => row === rows[i]);
      });
      assert.equal(kept, true);
      assert.deepEqual(
        await page.locator("li").allTextContents(),
        Array.from({ length: 20 }, (_, i) => `Row ${i}x`),
      );
      counts.push(await page.evaluate(() => (globalThis as { runs?: number }).runs!));
    });
  assert.ok(counts[0]! < 30, String(counts));
  assert.equal(counts[1], counts[0]);
});
