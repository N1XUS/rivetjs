// DOM suite: a second press while the first result still shows, and the words of every state.
import { afterEach, beforeEach, expect, test } from "vitest";
import { installOverlayDom } from "./install-overlay-dom.ts";

const win = installOverlayDom() as unknown as Window & typeof globalThis;
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { CopyButton } = await import("../src/components/copy-button/index.ts");

const wait = (ms = 30) => new Promise((done) => setTimeout(done, ms));
const press = (element: Element) => {
  const at = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, width: 1, height: 1, isPrimary: true };
  element.dispatchEvent(new win.PointerEvent("pointerdown", at));
  element.dispatchEvent(new win.PointerEvent("pointerup", at));
  element.dispatchEvent(new win.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
};
let accepts = true;
Object.defineProperty(navigator, "clipboard", {
  configurable: true,
  value: { writeText: () => (accepts ? Promise.resolve() : Promise.reject(new Error("refused"))) },
});
let unmount = () => {};
beforeEach(() => {
  accepts = true;
  document.execCommand = (() => false) as never;
});
afterEach(() => unmount());
const mount = (view: () => unknown) => {
  const r = render(view as never);
  unmount = () => (r.unmount(), (unmount = () => {}));
  return {
    button: r.container.querySelector("button") as HTMLButtonElement,
    message: () => r.container.querySelector("[role=status]")!.textContent,
    label: () => r.container.querySelector("[data-slot=text-swap]")!.firstChild!.textContent,
  };
};

test("copied twice: the icon moves again, the message is emptied and said again, one rest at the end", async () => {
  const seen: unknown[] = [];
  const { button, message } = mount(() => <CopyButton text="x" copiedFor={70} onStatusChange={(status) => seen.push(status)} />);
  let replays = 0;
  button.getAnimations = () =>
    [
      { animationName: "pop", cancel() {}, play: () => replays++ },
      { cancel() {}, play: () => (replays += 100) },
    ] as never;
  press(button);
  await wait();
  expect([message(), replays]).toEqual(["Copied", 0]);
  press(button);
  expect(message()).toBe("");
  await wait();
  expect([message(), replays]).toEqual(["Copied", 1]);
  await wait(110);
  expect(seen).toEqual(["copied", "copied", undefined]);
  expect(button.hasAttribute("data-status")).toBe(false);
});

test("refused, then copied while the refusal still shows: another state does not start over", async () => {
  accepts = false;
  const { button, message, label } = mount(() => (
    <CopyButton text="x" labels={{ retry: "Nochmal", refused: "Ging nicht" }}>
      Link
    </CopyButton>
  ));
  let replays = 0;
  button.getAnimations = () => [{ animationName: "pop", cancel() {}, play: () => replays++ }] as never;
  press(button);
  await wait();
  expect([label(), message(), button.dataset.status]).toEqual(["Nochmal", "Ging nicht", "refused"]);
  accepts = true;
  press(button);
  await wait();
  expect([label(), message(), button.dataset.status]).toEqual(["Copied", "Copied", "copied"]);
  expect(replays).toBe(0);
});

test("words can change while the button shows them", async () => {
  const labels = signal<{ copy?: string; copied?: string }>({ copy: "Copy key" });
  const { button } = mount(() => <CopyButton text="x" labels={labels()} />);
  expect(button.getAttribute("aria-label")).toBe("Copy key");
  labels.set({ copy: "Schlüssel kopieren" });
  await wait(5);
  expect(button.getAttribute("aria-label")).toBe("Schlüssel kopieren");
  labels.set({});
  await wait(5);
  expect(button.getAttribute("aria-label")).toBe("Copy");
});
