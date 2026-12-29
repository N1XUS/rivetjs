// DOM suite: own indicator, own button, refs. The pull is covered by libs/cdk/tests/pull-to-refresh.browser.test.tsx.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
const { render, flush } = await import("@rivetjs/runtime/testing");
const { PullToRefresh, usePullToRefresh } = await import("../src/components/pull-to-refresh/index.ts");

const settle = async () => {
  for (let i = 0; i < 6; i++) await flush();
};
const TryAgain = () => {
  const list = usePullToRefresh();
  return (
    <button id="again" disabled={list.isRefreshing()} onClick={list.refresh}>
      Look again
    </button>
  );
};

test("pull to refresh: an indicator of the app hears that the list loads; a button in the list loads it", async () => {
  let done = () => {};
  let element: HTMLElement | undefined;
  const r = render(() => (
    <PullToRefresh
      ref={(node) => (element = node)}
      hasButton={false}
      indicatorClass="mine"
      indicator={(state) => <b id="says">{state.isRefreshing() ? "Loading" : state.isArmed() ? "Let go" : "Pull"}</b>}
      onRefresh={() => new Promise<void>((resolve) => (done = resolve))}
    >
      <TryAgain />
    </PullToRefresh>
  ));
  assert.equal(element, r.container.querySelector("[data-pull-to-refresh]"));
  assert.equal(r.container.querySelector("[data-slot='pull-to-refresh-button']"), null);
  const says = r.container.querySelector("#says")!;
  const box = r.container.querySelector("[data-pull-indicator]")!;
  assert.deepEqual([box.className, box.contains(says), says.textContent], ["pull-to-refresh__indicator mine", true, "Pull"]);
  const again = r.container.querySelector<HTMLButtonElement>("#again")!;
  again.click();
  await settle();
  assert.deepEqual([says.textContent, again.disabled], ["Loading", true]);
  done();
  await settle();
  assert.deepEqual([says.textContent, again.disabled], ["Pull", false]);
  assert.throws(() => render(() => <TryAgain />), /usePullToRefresh\(\) outside PullToRefresh/);
});

test("pull to refresh: null leaves the indicator empty", () => {
  const r = render(() => <PullToRefresh indicator={null}>x</PullToRefresh>);
  assert.equal(r.container.querySelector("[data-pull-indicator]")!.children.length, 0);
});
