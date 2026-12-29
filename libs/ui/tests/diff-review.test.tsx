// What the parts of DiffReview do together: keys, rows that stay while an answer comes, lines drawn by the app, and folds of a patch.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(window as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (window as unknown as { matchMedia: unknown }).matchMedia;
const { signal } = await import("@rivetjs/reactivity");
const { readPatch } = await import("@rivetjs/cdk/diff-review");
const { render, flush } = await import("@rivetjs/runtime/testing");
const { DiffReview } = await import("../src/components/diff-review/index.ts");

const BEFORE = "one\ntwo\nthree\nfour\nfive";
const AFTER = "ONE\ntwo\nTHREE\nfour\nFIVE";

const settle = async () => {
  for (let i = 0; i < 6; i++) await flush();
};
const parts = (container: ParentNode, slot: string) => [...container.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)];
const bars = (container: ParentNode) => parts(container, "diff-review-actions").map((bar) => [...bar.querySelectorAll("button")]);
const press = (target: Element, key: string, more: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...more });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

test("the arrows go to the same button of the next change and stop at the ends", () => {
  const r = render(() => <DiffReview after={AFTER} before={BEFORE} />);
  document.body.append(r.container);
  const [first, second, third] = bars(r.container);
  first![1]!.focus();
  assert.equal(press(first![1]!, "ArrowDown"), true);
  assert.equal(document.activeElement === second![1], true);
  press(second![1]!, "ArrowDown");
  assert.equal(press(third![1]!, "ArrowDown"), true);
  assert.equal(document.activeElement === third![1], true);
  press(third![1]!, "ArrowUp");
  assert.equal(document.activeElement === second![1], true);
  // Not on a button of a change, nothing to take back, and a handler of the app that says no.
  const root = parts(r.container, "diff-review")[0]!;
  assert.equal(press(root, "ArrowDown"), false);
  assert.equal(press(root, "z", { ctrlKey: true }), false);
  r.unmount();
});

test("the app hears a key first and can keep it, and a field of the app keeps its own", async () => {
  const seen: string[] = [];
  const r = render(() => (
    <DiffReview
      after={AFTER}
      before={BEFORE}
      defaultDecisions={{ "change-1": "kept" }}
      onDecide={(change, decision) => seen.push(`${change.id} ${decision}`)}
      onKeyDown={(event) => event.metaKey && event.preventDefault()}
    >
      <DiffReview.Content />
      <input />
    </DiffReview>
  ));
  bars(r.container)[0]![0]!.click();
  await settle();
  const root = parts(r.container, "diff-review")[0]!;
  press(root, "z", { metaKey: true });
  press(r.container.querySelector("input")!, "z", { ctrlKey: true });
  assert.deepEqual(seen, ["change-3 undone"]);
  assert.equal(press(root, "z", { ctrlKey: true }), true);
  assert.deepEqual(seen, ["change-3 undone", "change-3 undefined"]);
  // What was answered before the review began is not ours to take back.
  assert.equal(press(root, "z", { ctrlKey: true }), false);
});

test("lines keep their elements while an answer comes, also those the app draws", async () => {
  const decisions = signal<Record<string, "kept" | "undone">>({});
  const r = render(() => (
    <DiffReview after={AFTER} before={BEFORE} decisions={decisions}>
      <DiffReview.Header />
      <DiffReview.Content>{({ line }) => <DiffReview.Line line={line()}>{<b>{`${line().kind} ${line().text}`}</b>}</DiffReview.Line>}</DiffReview.Content>
    </DiffReview>
  ));
  const lines = () => parts(r.container, "diff-review-line");
  const texts = () => lines().map((line) => line.querySelector("b")!.textContent);
  const sides = () => lines().map((line) => line.dataset.side ?? "");
  const old = lines();
  assert.deepEqual(texts(), ["removed one", "added ONE", "same two", "removed three", "added THREE", "same four", "removed five", "added FIVE"]);
  assert.equal(old[1]!.textContent!.includes("Added"), true);
  bars(r.container)[0]![1]!.click();
  await settle();
  assert.deepEqual(decisions(), { "change-1": "kept" });
  assert.deepEqual(texts().slice(0, 3), ["same ONE", "same two", "removed three"]);
  assert.deepEqual(sides().slice(0, 3), ["new", "", "old"]);
  assert.equal(lines()[0] === old[1], true);
  assert.equal(lines()[0]!.textContent!.includes("Added"), false);
  decisions.set({});
  await settle();
  assert.deepEqual([texts().length, bars(r.container).length], [8, 3]);
  assert.equal(lines()[1] === old[1], true);
});

test("the parts of a patch: lines it leaves out cannot be opened, and new parts take the place of the old ones", async () => {
  const patch = (word: string) => readPatch(`--- a/x.ts\n+++ b/x.ts\n@@ -41,2 +41,2 @@\n same\n-old\n+${word}`)[0]!;
  const file = signal(patch("new"));
  const r = render(() => <DiffReview file={file().file} parts={file().parts} />);
  const fold = parts(r.container, "diff-review-fold")[0]!;
  assert.deepEqual([fold.tagName, fold.textContent], ["DIV", "40 unchanged lines"]);
  assert.equal(parts(r.container, "diff-review")[0]!.getAttribute("aria-label"), "x.ts");
  assert.equal(parts(r.container, "diff-review-actions")[0]!.getAttribute("aria-label"), "Change in line 42");
  file.set(patch("newer"));
  await settle();
  assert.equal(parts(r.container, "diff-review-line").at(-1)!.querySelector("code")!.textContent, "newer");
  assert.equal(parts(r.container, "diff-review-fold")[0] === fold, true);
});
