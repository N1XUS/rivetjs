// DOM suite: the promise, who keeps the status, what is announced, focus. happy-dom has no layout and no animations, so every change
// is at once here; the motion is covered by libs/cdk/tests/morph-button.browser.test.tsx and the production example checks.
import { afterEach, test, vi } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(window as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (window as unknown as { matchMedia: unknown }).matchMedia;
const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { MorphButton } = await import("../src/components/morph-button/index.ts");
type Status = import("../src/components/morph-button/index.ts").MorphButtonStatus;

afterEach(() => vi.useRealTimers());

const settle = async () => {
  for (let i = 0; i < 6; i++) await flush();
};
/** A promise that the test settles. */
const request = () => {
  const calls: { resolve: (value?: unknown) => void; reject: (reason: unknown) => void }[] = [];
  return { calls, send: () => new Promise((resolve, reject) => calls.push({ resolve, reject })) };
};
const partsOf = (container: ParentNode) => {
  const root = container.querySelector<HTMLElement>("[data-morph-button]")!;
  return {
    root,
    button: root.querySelector<HTMLButtonElement>("[data-morph-press]")!,
    said: () => root.querySelector("[role=status]")!.textContent,
    status: () => root.dataset.status,
  };
};

test("morph button: a promise that is kept goes through to the card, Close brings the button back", async () => {
  vi.useFakeTimers();
  const { calls, send } = request();
  const seen: Status[] = [];
  const r = render(() => (
    <MorphButton
      thumbnail="/dune.jpg"
      pendingLabel="Sending"
      doneLabel="Sent"
      cardLabel="Sent to Maya"
      onPress={send}
      onStatusChange={(status) => seen.push(status)}
      card={() => <MorphButton.Close id="undo">Undo</MorphButton.Close>}
    >
      Send
    </MorphButton>
  ));
  const { button, said, status } = partsOf(r.container);
  button.focus();
  button.click();
  await settle();
  assert.equal(status(), "pending");
  assert.equal(said(), "Sending");
  assert.equal(button.getAttribute("aria-disabled"), "true");
  assert.equal(document.activeElement === button, true);
  // Pressing while it waits does nothing.
  button.click();
  assert.equal(calls.length, 1);
  calls[0]!.resolve();
  await settle();
  assert.equal(status(), "done");
  vi.advanceTimersByTime(1000);
  await settle();
  assert.equal(status(), "card");
  assert.equal(said(), "Sent to Maya");
  const undo = r.container.querySelector<HTMLElement>("#undo")!;
  assert.equal(document.activeElement === undo, true);
  undo.click();
  await settle();
  assert.equal(status(), "idle");
  assert.equal(said(), "");
  assert.equal(document.activeElement === button, true);
  assert.deepEqual(seen, ["pending", "done", "card", "idle"]);
  r.unmount();
});

test("morph button: a rejected promise says why, once, and the next press tries again", async () => {
  vi.useFakeTimers();
  const { calls, send } = request();
  const r = render(() => (
    <MorphButton onPress={send} error={(reason) => `Lost: ${(reason as Error).message}`} pendingLabel="Saving" doneLabel="Saved">
      Save
    </MorphButton>
  ));
  const { root, button, said, status } = partsOf(r.container);
  const texts: (string | null)[] = [];
  const watch = new MutationObserver(() => texts.push(said()));
  watch.observe(root.querySelector("[role=status]")!, { childList: true, characterData: true, subtree: true });
  for (const reason of ["one", "two"]) {
    button.click();
    calls.at(-1)!.reject(new Error(reason));
    await settle();
    assert.equal(status(), "failed");
    assert.equal(button.getAttribute("aria-label"), "Try again");
    assert.equal(document.getElementById(button.getAttribute("aria-describedby")!)!.textContent, `Lost: ${reason}`);
    assert.equal(button.hasAttribute("aria-disabled"), false);
  }
  assert.equal(calls.length, 2);
  button.click();
  await settle();
  assert.equal(status(), "pending");
  assert.equal(button.hasAttribute("aria-describedby"), false);
  calls[2]!.resolve();
  await settle();
  assert.equal(status(), "done");
  vi.advanceTimersByTime(1800);
  await settle();
  assert.equal(status(), "idle");
  assert.equal(texts.filter((text) => text === "Lost: one").length <= 1, true);
  watch.disconnect();
  r.unmount();
});

test("morph button: only the last press counts, and nothing runs after it is gone", async () => {
  vi.useFakeTimers();
  const { calls, send } = request();
  const status = signal<Status>("idle");
  const r = render(() => (
    <MorphButton status={status} onPress={send}>
      Save
    </MorphButton>
  ));
  const parts = partsOf(r.container);
  parts.button.click();
  await settle();
  // The app takes it back by its own signal, then a second press.
  status.set("failed");
  await settle();
  parts.button.click();
  await settle();
  calls[0]!.resolve();
  await settle();
  assert.equal(parts.status(), "pending");
  calls[1]!.resolve();
  await settle();
  assert.equal(parts.status(), "done");
  r.unmount();
  vi.advanceTimersByTime(5000);
  assert.equal(status(), "done");
});

test("morph button: a status from outside, a press without a promise, disabled", async () => {
  const status = signal<Status>("idle");
  const share = signal<number | undefined>(0);
  let presses = 0;
  const r = render(() => (
    <MorphButton status={status()} progress={share()} onPress={() => presses++} isDisabled={status() === "failed"}>
      Publish
    </MorphButton>
  ));
  const { root, button, status: shown } = partsOf(r.container);
  button.click();
  await settle();
  assert.equal(presses, 1);
  assert.equal(shown(), "idle");
  status.set("pending");
  share.set(64);
  await settle();
  assert.equal(shown(), "pending");
  assert.equal(root.querySelector("[data-morph-amount]")!.textContent, "64%");
  assert.equal(root.querySelector("[role=progressbar]")!.getAttribute("aria-valuenow"), "64");
  status.set("failed");
  await settle();
  assert.equal(shown(), "failed");
  assert.equal(button.disabled, true);
  r.unmount();
});

test("morph button: labels change with the language, also while it waits", async () => {
  const isUk = signal(false);
  const status = signal<Status>("idle");
  const r = render(() => (
    <MorphButton status={status} pendingLabel={isUk() ? "Збереження" : "Saving"} doneLabel={isUk() ? "Збережено" : "Saved"}>
      {isUk() ? "Зберегти" : "Save"}
    </MorphButton>
  ));
  const { root, said, button } = partsOf(r.container);
  const word = () => root.querySelector("[data-morph-word]")!.textContent;
  isUk.set(true);
  await settle();
  assert.equal(button.textContent, "Зберегти");
  status.set("pending");
  await settle();
  assert.equal(word(), "Збереження");
  isUk.set(false);
  await settle();
  assert.equal(word(), "Saving");
  assert.equal(said(), "Saving");
  r.unmount();
});
