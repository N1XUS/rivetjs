// DOM suite: `CopyButton` press → copied / refused → rest, messages, selection, disabled, cleanup.
import { afterEach, beforeEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const { CopyButton } = await import("../src/components/copy-button/index.ts");

const W = window as unknown as { PointerEvent: typeof PointerEvent; MouseEvent: typeof MouseEvent };
const press = (el: Element) => {
  const o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, width: 1, height: 1, isPrimary: true };
  el.dispatchEvent(new W.PointerEvent("pointerdown", o));
  el.dispatchEvent(new W.PointerEvent("pointerup", o));
  el.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
};
const wait = (ms = 30) => new Promise((done) => setTimeout(done, ms));

let accepts = true;
const written: string[] = [];
Object.defineProperty(navigator, "clipboard", {
  configurable: true,
  value: { writeText: async (text: string) => (accepts ? void written.push(text) : Promise.reject(new Error("refused"))) },
});
beforeEach(() => {
  accepts = true;
  written.length = 0;
  document.execCommand = (() => false) as never;
});
let unmount = () => {};
afterEach(() => unmount());
/** The label without the hidden layer of a running text change. */
const labelOf = (button: Element) => button.querySelector("[data-slot=text-swap]")!.firstChild!.textContent;
const mount = (ui: () => unknown) => {
  const r = render(ui as never);
  unmount = () => (r.unmount(), (unmount = () => {}));
  return {
    button: r.container.querySelector("button") as HTMLButtonElement,
    message: () => r.container.querySelector("[role=status]")!.textContent,
    tip: () => document.querySelector("[data-slot=copy-button-message]")?.textContent,
  };
};

test("copy button: icon only, copied then back to rest", async () => {
  const seen: boolean[] = [];
  const { button, message, tip } = mount(() => <CopyButton text={() => "npm i"} aria-label="Copy command" copiedFor={80} onCopy={(ok) => seen.push(ok)} />);
  press(button);
  await wait();
  assert.deepEqual(written, ["npm i"]);
  assert.deepEqual(seen, [true]);
  assert.equal(button.getAttribute("data-status"), "copied");
  // The name of the button stays; the message says what happened, once.
  assert.equal(button.getAttribute("aria-label"), "Copy command");
  assert.equal(message(), "Copied");
  assert.equal(tip(), "Copied");
  await wait(120);
  assert.equal(button.hasAttribute("data-status"), false);
  assert.equal(message(), "");
});

test("copy button: a label says it, no tooltip on success", async () => {
  const { button, tip } = mount(() => (
    <CopyButton text="x" copiedFor={80} labels={{ copied: "Kopiert" }}>
      Link kopieren
    </CopyButton>
  ));
  assert.equal(labelOf(button), "Link kopieren");
  press(button);
  await wait();
  assert.equal(labelOf(button), "Kopiert");
  assert.equal(tip(), undefined);
  await wait(120);
  assert.equal(labelOf(button), "Link kopieren");
});

test("copy button: refused, the source is selected and the message says so", async () => {
  accepts = false;
  document.body.insertAdjacentHTML("beforeend", `<input id="key" value="sk_test_1">`);
  const field = document.querySelector("#key") as HTMLInputElement;
  const seen: boolean[] = [];
  const { button, message, tip } = mount(() => (
    <CopyButton source="#key" refusedFor={80} onCopy={(ok) => seen.push(ok)}>
      Copy key
    </CopyButton>
  ));
  press(button);
  await wait();
  assert.deepEqual(seen, [false]);
  assert.equal(button.getAttribute("data-status"), "refused");
  assert.equal(labelOf(button), "Try again");
  assert.equal(message(), "Couldn’t copy, text selected");
  assert.equal(tip(), "Couldn’t copy, text selected");
  assert.equal(document.activeElement === field, true, "focus");
  await wait(120);
  assert.equal(labelOf(button), "Copy key");
  field.remove();
});

test("copy button: refused without a source does not claim a selection", async () => {
  accepts = false;
  const { button, message } = mount(() => <CopyButton text="x" />);
  press(button);
  await wait();
  assert.equal(message(), "Couldn’t copy");
});

test("copy button: disabled does nothing; unmounting ends the reset", async () => {
  const disabled = mount(() => <CopyButton text="x" isDisabled />);
  press(disabled.button);
  await wait();
  assert.deepEqual(written, []);
  unmount();
  const live = mount(() => <CopyButton text="x" copiedFor={40} />);
  press(live.button);
  await wait(10);
  unmount();
  await wait(80);
});

test("copy button: own icon and name; the state is told to the app; the check stays", async () => {
  const seen: unknown[] = [];
  const { button } = mount(() => (
    <CopyButton text="x" icon={<i id="own" />} labels={{ copy: "Kopieren" }} copiedFor={60} onStatusChange={(status) => seen.push(status)} />
  ));
  assert.equal(button.getAttribute("aria-label"), "Kopieren");
  assert.ok(button.querySelector(".copy-button__copy > #own"));
  assert.ok(button.querySelector("svg.copy-button__check"));
  press(button);
  await wait();
  assert.deepEqual(seen, ["copied"]);
  await wait(100);
  assert.deepEqual(seen, ["copied", undefined]);
});

test("copy button: no icon at rest with null, ours with undefined", () => {
  const none = mount(() => (
    <CopyButton text="x" icon={null}>
      Copy link
    </CopyButton>
  ));
  assert.equal(none.button.querySelector(".copy-button__copy")!.childElementCount, 0);
  unmount();
  const ours = mount(() => <CopyButton text="x" icon={undefined} />);
  assert.equal(ours.button.querySelectorAll(".copy-button__copy svg").length, 1);
});
