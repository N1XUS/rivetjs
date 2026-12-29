// DOM suite: what the button says, that it cannot be pressed while it waits, focus. happy-dom does not animate: every change is at once;
// how it moves is seen in the production example `modal-invite`.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(window as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (window as unknown as { matchMedia: unknown }).matchMedia;
const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ActionButton } = await import("../src/components/action-button/index.ts");
type Status = import("../src/components/action-button/index.ts").ActionButtonStatus;

const settle = async () => {
  for (let i = 0; i < 6; i++) await flush();
};

test("action button: says each status, waits with focus on it, offers another try", async () => {
  const status = signal<Status>("idle");
  let presses = 0;
  const r = render(() => (
    <ActionButton status={status()} pendingLabel="Sending" doneLabel="Sent" icon={<i id="icon" />} onPress={() => presses++}>
      Send invite
    </ActionButton>
  ));
  const button = r.container.querySelector("button")!;
  const word = () => button.querySelector("[data-slot=text-swap]")!.firstChild!.textContent;
  const line = () => button.querySelector("svg")!.getAttribute("data-loader-line");
  assert.equal(word(), "Send invite");
  assert.equal(line(), null);
  // Room for every word, unseen and unread.
  const sizes = [...button.querySelectorAll(".action-button__size")];
  assert.deepEqual(
    sizes.map((element) => element.textContent),
    ["Send invite", "Sending", "Sent", "Try again"],
  );
  assert.ok(sizes.every((element) => element.getAttribute("aria-hidden") === "true"));
  button.focus();
  button.click();
  await settle();
  assert.equal(presses, 1);

  status.set("pending");
  await settle();
  assert.equal(word(), "Sending");
  assert.equal(button.dataset.status, "pending");
  assert.equal(button.getAttribute("aria-disabled"), "true");
  assert.equal(line(), "spin");
  assert.ok(document.activeElement === button);
  button.click();
  await settle();
  assert.equal(presses, 1);

  status.set("failed");
  await settle();
  assert.equal(word(), "Try again");
  assert.equal(line(), null);
  button.click();
  await settle();
  assert.equal(presses, 2);

  status.set("pending");
  await settle();
  status.set("done");
  await settle();
  assert.equal(word(), "Sent");
  assert.equal(line(), "check");
  assert.equal(button.getAttribute("aria-disabled"), "true");
  r.unmount();
});
