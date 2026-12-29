// DOM suite: words, own parts of the bar, "Delete now", an error of the app, the hook. No layout and no animations here: folding, the
// clock and the focus are covered by libs/cdk/tests/undo-bar.browser.test.tsx.
import { afterEach, test, vi } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(window as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (window as unknown as { matchMedia: unknown }).matchMedia;
const { render, flush } = await import("@rivetjs/runtime/testing");
const { UndoBar, useUndoBar } = await import("../src/components/undo-bar/index.ts");

afterEach(() => vi.useRealTimers());

const settle = async () => {
  for (let i = 0; i < 6; i++) await flush();
};
const partOf = (container: ParentNode, slot: string) => container.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;
const stateOf = (container: ParentNode) => container.querySelector<HTMLElement>("[data-undo-bar]")!.dataset.state;

test("undo bar: labels, and the server's reason in the message", async () => {
  const seen: unknown[] = [];
  const r = render(() => (
    <UndoBar
      duration={Infinity}
      labels={{ deleted: "Removed", undo: "Keep", failed: (error) => `Not removed: ${(error as Error).message}` }}
      onCommit={() => Promise.reject(new Error("in use"))}
      onStateChange={(state, error) => seen.push(error ? [state, (error as Error).message] : state)}
      bar={() => (
        <UndoBar.Bar>
          <UndoBar.Label />
          <UndoBar.Undo />
          <UndoBar.Commit />
        </UndoBar.Bar>
      )}
    >
      <UndoBar.Content>
        <UndoBar.Trigger aria-label="Remove" />
      </UndoBar.Content>
    </UndoBar>
  ));
  assert.equal(partOf(r.container, "undo-bar-label").textContent, "Removed");
  assert.equal(partOf(r.container, "undo-bar-undo").textContent, "Keep");
  assert.equal(partOf(r.container, "undo-bar-commit").textContent, "Delete now");
  assert.equal(r.container.querySelectorAll("[data-undo-ring]").length, 0);
  partOf(r.container, "undo-bar-trigger").click();
  await settle();
  assert.equal(stateOf(r.container), "pending");
  partOf(r.container, "undo-bar-commit").click();
  await settle();
  assert.deepEqual(seen, ["pending", "gone", ["failed", "in use"]]);
  assert.equal(r.container.querySelector("[role=status]")!.textContent, "Not removed: in use");
});

test("undo bar: an error of the app tries again or takes the message away", async () => {
  let calls = 0;
  const r = render(() => (
    <UndoBar
      duration={Infinity}
      onCommit={() => (calls++, Promise.reject(new Error(`no ${calls}`)))}
      bar={(bar) => (
        <UndoBar.Bar>
          <button id="now" onClick={bar.commit}>
            {bar.state()}
          </button>
        </UndoBar.Bar>
      )}
    >
      <UndoBar.Content>
        <UndoBar.Trigger aria-label="Remove" />
      </UndoBar.Content>
      <UndoBar.Error>
        {(failure) => (
          <>
            <b>{failure.error() ? (failure.error() as Error).message : ""}</b>
            <button id="retry" onClick={failure.retry}>
              Try again
            </button>
            <button id="dismiss" onClick={failure.dismiss}>
              Close
            </button>
          </>
        )}
      </UndoBar.Error>
    </UndoBar>
  ));
  const click = async (id: string) => (r.container.querySelector<HTMLElement>(`#${id}`)!.click(), settle());
  const reason = () => r.container.querySelector("b")!.textContent;
  partOf(r.container, "undo-bar-trigger").click();
  await settle();
  assert.equal(r.container.querySelector("#now")!.textContent, "pending");
  await click("now");
  assert.deepEqual([stateOf(r.container), reason()], ["failed", "no 1"]);
  await click("retry");
  assert.deepEqual([stateOf(r.container), reason()], ["pending", ""]);
  await click("now");
  assert.equal(reason(), "no 2");
  await click("dismiss");
  assert.deepEqual([stateOf(r.container), reason()], ["idle", ""]);
});

test("undo bar: useUndoBar deletes from a part of the app, ref and attributes reach the elements", async () => {
  const log: string[] = [];
  let root: HTMLElement | undefined;
  const Menu = () => {
    const bar = useUndoBar();
    return (
      <button id="menu" onClick={bar.remove}>
        {bar.state()}
      </button>
    );
  };
  const r = render(() => (
    <UndoBar duration={Infinity} ref={(element: HTMLElement) => void (root = element)} onUndo={() => log.push("undo")} onCommit={() => log.push("commit")}>
      <UndoBar.Content data-slot="mine">
        <Menu />
      </UndoBar.Content>
    </UndoBar>
  ));
  const menu = r.container.querySelector<HTMLElement>("#menu")!;
  assert.ok(root?.matches("[data-undo-bar]"));
  assert.equal(r.container.querySelector<HTMLElement>("[data-undo-content]")!.dataset.slot, "mine");
  menu.click();
  await settle();
  assert.equal(menu.textContent, "pending");
  partOf(r.container, "undo-bar-undo").click();
  await settle();
  assert.deepEqual([menu.textContent, log], ["idle", ["undo"]]);
  assert.throws(() => render(() => <Menu />), /useUndoBar\(\) outside UndoBar/);
  assert.throws(() => render(() => <UndoBar.Commit />), /UndoBar\.Commit outside UndoBar/);
});
