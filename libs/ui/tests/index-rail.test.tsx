// DOM suite: own letters, the section that is read, styles, refs and handlers. No layout here: the thumb, the lens and which section is
// under the top edge are covered by libs/cdk/tests/index-rail.browser.test.tsx.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
const { render, flush } = await import("@rivetjs/runtime/testing");
const { IndexRail } = await import("../src/components/index-rail/index.ts");

const letters = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>("[data-index-letter]")];
const readOf = (root: ParentNode) => letters(root).flatMap((letter) => (letter.getAttribute("aria-current") ? [letter.dataset.indexLetter] : []));

test("index rail: own content in place of a letter keeps the button and its name", async () => {
  const sections = signal([{ value: "star", name: "Starred" }, { value: "A" }]);
  const r = render(() => <IndexRail sections={sections()}>{(section) => (section().value === "star" ? <i id="star" /> : <b>{section().value}</b>)}</IndexRail>);
  assert.ok(r.container.querySelector("[data-index-letter='star'] [data-index-label] #star"));
  assert.deepEqual(
    letters(r.container).map((letter) => [letter.getAttribute("aria-label"), letter.textContent]),
    [
      ["Starred", ""],
      ["A", "A"],
    ],
  );
  sections.set([{ value: "A" }, { value: "B" }]);
  await flush();
  assert.deepEqual(
    letters(r.container).map((letter) => letter.textContent),
    ["A", "B"],
  );
});

test("index rail: the letter of the section that is read is marked", async () => {
  const current = signal("B");
  const r = render(() => <IndexRail sections={["A", "B"]} current={() => current()} />);
  assert.deepEqual(readOf(r.container), ["B"]);
  current.set("A");
  await flush();
  assert.deepEqual(readOf(r.container), ["A"]);
});

test("index rail: a click tells which section is read, in a signal and in a callback", async () => {
  const list = window.document.createElement("div") as unknown as HTMLElement;
  list.innerHTML = '<section data-index-section="A"></section><section data-index-section="B"></section>';
  (window.document.body as unknown as HTMLElement).append(list);
  list.scrollTo = () => {};
  const current = signal("A");
  const log: string[] = [];
  const r = render(() => <IndexRail target={() => list} sections={["A", "B"]} current={current} onCurrentChange={(section) => log.push(section)} />);
  letters(r.container)[1]!.click();
  await flush();
  assert.deepEqual([current(), log.at(-1), readOf(r.container)], ["B", "B", ["B"]]);
  list.remove();
});

test("index rail: a style of the app stays, the element is given, the app's key comes first", async () => {
  let element: HTMLElement | undefined;
  const r = render(() => (
    <IndexRail sections={["A", "B"]} style={{ zIndex: 3 }} ref={(node) => (element = node)} onKeyDown={(event) => event.preventDefault()} />
  ));
  assert.equal(element, r.container.querySelector("[data-index-rail]"));
  assert.match(element!.getAttribute("style")!, /z-index:\s*3;\s*--index-rail-count:\s*2/);
  const [first] = letters(r.container);
  first!.focus();
  first!.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }) as unknown as Event);
  await flush();
  assert.equal((window.document.activeElement as unknown as HTMLElement).dataset.indexLetter, "A");
});
