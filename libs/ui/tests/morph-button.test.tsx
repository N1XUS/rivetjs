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
const { MorphButton, useMorphButton } = await import("../src/components/morph-button/index.ts");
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
      labels={{ pending: "Sending", done: "Sent", card: "Sent to Maya" }}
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
    <MorphButton onPress={send} error={(reason) => `Lost: ${(reason as Error).message}`} labels={{ pending: "Saving", done: "Saved" }}>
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
    <MorphButton status={status} labels={{ pending: isUk() ? "Збереження" : "Saving", done: isUk() ? "Збережено" : "Saved" }}>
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

test("morph button: the card knows the button, and presses it again", async () => {
  vi.useFakeTimers();
  const { calls, send } = request();
  const Again = () => {
    const button = useMorphButton();
    return (
      <button id="again" onClick={() => button.press()}>
        Send again, now {button.status()}
      </button>
    );
  };
  const r = render(() => (
    <MorphButton
      onPress={send}
      progress={40}
      card={(button) => (
        <>
          <i id="share">{button.progress()}</i>
          <Again />
        </>
      )}
    >
      Send
    </MorphButton>
  ));
  const { button, status } = partsOf(r.container);
  const again = r.container.querySelector<HTMLElement>("#again")!;
  assert.equal(r.container.querySelector("#share")!.textContent, "40");
  button.click();
  calls[0]!.resolve();
  await settle();
  vi.advanceTimersByTime(1000);
  await settle();
  assert.equal(status(), "card");
  assert.equal(again.textContent, "Send again, now card");
  again.click();
  await settle();
  assert.equal(calls.length, 2);
  assert.equal(status(), "pending");
  // Not while it waits.
  again.click();
  assert.equal(calls.length, 2);
  r.unmount();
});

test("morph button: another one in the card keeps to itself", async () => {
  const outer = request();
  const inner = request();
  const r = render(() => (
    <MorphButton
      id="outer"
      defaultStatus="card"
      onPress={outer.send}
      card={() => (
        <MorphButton id="inner" onPress={inner.send} card={() => <MorphButton.Close id="close">Back</MorphButton.Close>}>
          Track
        </MorphButton>
      )}
    >
      Order
    </MorphButton>
  ));
  const own = r.container.querySelector<HTMLElement>("#inner")!;
  own.querySelector<HTMLElement>("[data-morph-press]")!.click();
  await settle();
  assert.deepEqual([outer.calls.length, inner.calls.length], [0, 1]);
  assert.equal(own.dataset.status, "pending");
  assert.equal(r.container.querySelector<HTMLElement>("#outer")!.dataset.status, "card");
  // Close belongs to the one it stands in.
  r.container.querySelector<HTMLElement>("#close")!.click();
  await settle();
  assert.equal(own.dataset.status, "idle");
  assert.equal(r.container.querySelector<HTMLElement>("#outer")!.dataset.status, "card");
  r.unmount();
});

test("morph button: sends its form, once", async () => {
  const { calls, send } = request();
  const seen: string[] = [];
  let given: HTMLButtonElement | null = null;
  const r = render(() => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        seen.push("submit");
      }}
    >
      <MorphButton
        onPress={send}
        buttonProps={{
          type: "submit",
          class: "mine",
          "aria-label": "Send the form",
          "aria-describedby": "note",
          ref: (element: HTMLButtonElement) => (given = element),
        }}
      >
        Send
      </MorphButton>
    </form>
  ));
  const { button } = partsOf(r.container);
  assert.equal(given === button, true);
  assert.equal(button.type, "submit");
  assert.equal(button.className, "morph-button__idle mine");
  assert.equal(button.getAttribute("aria-label"), "Send the form");
  button.click();
  await settle();
  assert.deepEqual(seen, ["submit"]);
  assert.equal(button.getAttribute("aria-label"), "Working");
  button.click();
  await settle();
  assert.deepEqual(seen, ["submit"]);
  calls[0]!.reject(new Error("offline"));
  await settle();
  assert.equal(button.getAttribute("aria-describedby"), "note");
  button.click();
  await settle();
  assert.deepEqual(seen, ["submit", "submit"]);
  assert.equal(calls.length, 2);
  r.unmount();
});

test("morph button: a failure with a link in it is still read out as words", async () => {
  const { calls, send } = request();
  const r = render(() => (
    <MorphButton
      onPress={send}
      error={(reason) => (reason as Error).message}
      renderError={(button) => (
        <>
          {button.error()} <a href="/cards">Use another card</a>
        </>
      )}
    >
      Pay
    </MorphButton>
  ));
  const { root, button, said } = partsOf(r.container);
  const drawn = root.querySelector<HTMLElement>("[data-morph-error]")!;
  assert.equal(drawn.textContent, "");
  button.click();
  calls[0]!.reject(new Error("Card declined."));
  await settle();
  assert.equal(drawn.textContent, "Card declined. Use another card");
  assert.equal(said(), "Card declined.");
  assert.equal(button.getAttribute("aria-describedby"), drawn.id);
  // It stays while it goes.
  button.click();
  await settle();
  assert.equal(drawn.textContent, "Card declined. Use another card");
  r.unmount();
});

test("morph button: the element, and the app's handlers first", async () => {
  let given: HTMLElement | null = null;
  const seen: string[] = [];
  const r = render(() => (
    <MorphButton
      ref={(element: HTMLElement) => (given = element)}
      defaultStatus="card"
      onStatusChange={(status) => seen.push(status)}
      onKeyDown={(event) => {
        seen.push(event.key);
        event.preventDefault();
      }}
      card={() => <MorphButton.Item ref={(element: HTMLElement) => seen.push(element.tagName)}>Done</MorphButton.Item>}
    >
      Send
    </MorphButton>
  ));
  const { root, status } = partsOf(r.container);
  assert.equal(given === root, true);
  assert.deepEqual(seen, ["DIV"]);
  root.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }) as unknown as Event);
  await settle();
  assert.deepEqual(seen, ["DIV", "Escape"]);
  assert.equal(status(), "card");
  r.unmount();
});
