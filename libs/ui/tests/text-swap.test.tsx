// DOM suite (no animations in happy-dom: texts change at once; the motion is covered by
// libs/cdk/tests/text-transition.browser.test.tsx and the production example checks).
import { test } from "vitest";
import assert from "node:assert/strict";
import { installDom } from "./install-dom.ts";

installDom();
const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { TextSwap, TextSwapRoot } = await import("../src/components/text-swap/index.ts");

test("text swap: follows live children of every kind, keeps one text node", async () => {
  const state = signal("Save");
  const count = signal(1);
  const r = render(() => (
    <>
      <TextSwap id="a">{state()}</TextSwap>
      <TextSwap id="b">{state}</TextSwap>
      <TextSwap id="c">
        {count()} {count() === 1 ? "file" : "files"}
      </TextSwap>
    </>
  ));
  await flush();
  const text = (id: string) => r.container.querySelector(id)!.textContent;
  assert.deepEqual(["#a", "#b", "#c"].map(text), ["Save", "Save", "1 file"]);
  const node = r.container.querySelector("#a")!.firstChild;
  state.set("Saved");
  count.set(2);
  await flush();
  assert.deepEqual(["#a", "#b", "#c"].map(text), ["Saved", "Saved", "2 files"]);
  assert.equal(r.container.querySelector("#a")!.childNodes.length, 1);
  assert.equal(r.container.querySelector("#a")!.firstChild === node, true);
  state.set("");
  await flush();
  assert.equal(r.container.querySelector("#a")!.getAttribute("data-empty"), "true");
  assert.equal(TextSwap.Root, TextSwapRoot);
  r.unmount();
});

test("text swap: a part made of it can carry its own data-slot", () => {
  const r = render(() => (
    <>
      <TextSwap id="own" data-slot="model-name">
        Save
      </TextSwap>
      <TextSwap id="usual">Save</TextSwap>
    </>
  ));
  const slotOf = (id: string) => r.container.querySelector(id)!.getAttribute("data-slot");
  assert.deepEqual(["#own", "#usual"].map(slotOf), ["model-name", "text-swap"]);
  r.unmount();
});
