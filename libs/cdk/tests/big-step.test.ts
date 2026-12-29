import { test } from "vitest";
import assert from "node:assert/strict";
import { Window } from "happy-dom";

const window = new Window();
const { document, KeyboardEvent, Event } = window as unknown as typeof globalThis;
Object.assign(globalThis, { document, KeyboardEvent, Event });
globalThis.getComputedStyle = ((element: HTMLElement) => window.getComputedStyle(element as never)) as never;
const { bigStep, pageKey } = await import("../keys/index.ts");

/** A key press as a page gets it. */
const press = (key: string, more: KeyboardEventInit = {}) => new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...more });

test("pageKey: Shift turns an arrow into the page key of the same way, also from right to left", () => {
  assert.equal(pageKey(press("ArrowUp")), "ArrowUp");
  assert.equal(pageKey(press("ArrowUp", { shiftKey: true })), "PageUp");
  assert.equal(pageKey(press("ArrowDown", { shiftKey: true })), "PageDown");
  assert.equal(pageKey(press("ArrowRight", { shiftKey: true })), "PageUp");
  assert.equal(pageKey(press("ArrowRight", { shiftKey: true }), -1), "PageDown");
  assert.equal(pageKey(press("ArrowLeft", { shiftKey: true }), -1), "PageUp");
  assert.equal(pageKey(press("Home", { shiftKey: true })), "Home");
});

test("bigStep: a tenth of a native slider for Shift + arrow, nothing for other keys", () => {
  const input = Object.assign(document.createElement("input"), { type: "range", min: "0", max: "60", step: "1" });
  document.body.append(input);
  input.value = "30";
  const sent: string[] = [];
  for (const type of ["input", "change"]) input.addEventListener(type, () => sent.push(`${type} ${input.value}`));
  input.addEventListener("keydown", bigStep);
  /** Presses a key and tells whether the browser was kept from moving the slider itself. */
  const taken = (key: string, more?: KeyboardEventInit) => !input.dispatchEvent(press(key, more));

  assert.equal(taken("ArrowUp"), false);
  assert.equal(taken("ArrowUp", { shiftKey: true, metaKey: true }), false);
  assert.deepEqual(sent, []);
  assert.equal(taken("ArrowUp", { shiftKey: true }), true);
  assert.equal(taken("ArrowLeft", { shiftKey: true }), true);
  assert.deepEqual(sent, ["input 36", "change 36", "input 30", "change 30"]);
  input.value = "60";
  assert.equal(taken("ArrowUp", { shiftKey: true }), true, "the page does not scroll at the end either");
  assert.equal(sent.length, 4);
});
