// DOM suite: actions as links, refusing a press, the state for the app's own parts, refs. The movement is covered by
// libs/cdk/tests/swipe-actions.browser.test.tsx.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
const { render, flush } = await import("@rivetjs/runtime/testing");
const { SwipeActions, useSwipeActions } = await import("../src/components/swipe-actions/index.ts");

/** Prevented here, after our own handler has run, so the fake browser stays on its page. */
const click = (element: Element): boolean => {
  const event = new window.MouseEvent("click", { bubbles: true, cancelable: true }) as unknown as MouseEvent;
  element.dispatchEvent(event);
  return event.defaultPrevented;
};

test("swipe actions: an action as a link keeps its class, its label and its press", async () => {
  const log: string[] = [];
  const isDisabled = signal(false);
  const r = render(() => (
    <SwipeActions>
      <SwipeActions.End>
        <SwipeActions.Action
          color="accent"
          class="mine"
          aria-label="Call Nora"
          icon={<i id="icon" />}
          isDisabled={isDisabled()}
          onAction={() => log.push("called")}
          render={(props) => <a {...props} href="#nora" />}
        >
          Call
        </SwipeActions.Action>
      </SwipeActions.End>
      <SwipeActions.Content>Nora</SwipeActions.Content>
    </SwipeActions>
  ));
  const link = r.container.querySelector<HTMLElement>("a")!;
  assert.match(link.className, /swipe-actions__action--accent.* mine/);
  assert.equal(link.getAttribute("aria-label"), "Call Nora");
  assert.ok(link.querySelector("[data-swipe-action-label] #icon"));
  assert.equal(link.textContent, "Call");
  assert.equal(click(link), false);
  assert.deepEqual(log, ["called"]);
  isDisabled.set(true);
  await flush();
  assert.equal(link.getAttribute("aria-disabled"), "true");
  assert.equal(click(link), true);
  assert.deepEqual(log, ["called"]);
});

test("swipe actions: preventDefault in onClick keeps the action from running", () => {
  const log: string[] = [];
  const r = render(() => (
    <SwipeActions>
      <SwipeActions.End>
        <SwipeActions.Action onClick={(event) => event.preventDefault()} onAction={() => log.push("deleted")}>
          Delete
        </SwipeActions.Action>
      </SwipeActions.End>
      <SwipeActions.Content>Nora</SwipeActions.Content>
    </SwipeActions>
  ));
  click(r.container.querySelector("button")!);
  assert.deepEqual(log, []);
});

const More = () => {
  const row = useSwipeActions();
  return (
    <button id="more" aria-expanded={row.side() === "end" ? "true" : "false"} onClick={() => (row.side() ? row.close() : row.open("end"))}>
      More
    </button>
  );
};

test("swipe actions: a button of the app opens and closes the row and shows it", async () => {
  const log: unknown[] = [];
  let element: HTMLElement | undefined;
  const r = render(() => (
    <SwipeActions ref={(node) => (element = node)} onOpenChange={(side) => log.push(side)}>
      <SwipeActions.End>
        <SwipeActions.Action>Delete</SwipeActions.Action>
      </SwipeActions.End>
      <SwipeActions.Content>
        <More />
      </SwipeActions.Content>
    </SwipeActions>
  ));
  const more = r.container.querySelector("#more")!;
  click(more);
  await flush();
  assert.deepEqual([element!.dataset.open, more.getAttribute("aria-expanded")], ["end", "true"]);
  click(more);
  await flush();
  assert.deepEqual([element!.dataset.open, more.getAttribute("aria-expanded"), log], [undefined, "false", ["end", null]]);
  assert.throws(() => render(() => <More />), /useSwipeActions\(\) outside SwipeActions/);
});
