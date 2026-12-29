// `ChainOfThought` in happy-dom: folding by hand and by itself, live words, seconds and statuses.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ChainOfThought, ChainOfThoughtRoot, chainOfThoughtVariants } = await import("../src/components/chain-of-thought/index.ts");
const W = window as unknown as {
  PointerEvent: typeof PointerEvent;
  MouseEvent: typeof MouseEvent;
  KeyboardEvent: typeof KeyboardEvent;
  Event: typeof Event;
  InputEvent: typeof InputEvent;
};
const press = (el: Element) => {
  const o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, width: 1, height: 1, isPrimary: true };
  el.dispatchEvent(new W.PointerEvent("pointerdown", o));
  el.dispatchEvent(new W.PointerEvent("pointerup", o));
  el.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
};
const flush = () => new Promise((r) => setTimeout(r, 20));

test("chain-of-thought: exports + variants", () => {
  assert.equal(ChainOfThought, ChainOfThoughtRoot);
  assert.equal(chainOfThoughtVariants().base(), "chain-of-thought");
});

test("chain-of-thought: toggle + streaming", async () => {
  const streaming = signal(true);
  const r = render(() => (
    <ChainOfThought isStreaming={() => streaming()}>
      <ChainOfThought.Trigger>Thinking</ChainOfThought.Trigger>
      <ChainOfThought.Content>
        <ChainOfThought.Steps>
          <ChainOfThought.Step label="Search" status="error" />
        </ChainOfThought.Steps>
      </ChainOfThought.Content>
    </ChainOfThought>
  ));
  const root = r.container.querySelector("[data-chain-of-thought]")!;
  assert.equal(root.getAttribute("data-streaming"), "true");
  const trigger = r.container.querySelector("[data-slot=chain-of-thought-trigger]") as HTMLElement;
  assert.equal(trigger.getAttribute("aria-expanded"), "true", "open while it goes on");
  press(trigger);
  await flush();
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  press(trigger);
  await flush();
  streaming.set(false);
  await flush();
  assert.equal(root.getAttribute("data-streaming"), null);
  assert.equal(r.container.querySelector("[role=listitem]")!.getAttribute("data-status"), "error");
  r.unmount();
});

test("chain-of-thought: a step's status is live (attribute and mark follow a signal)", async () => {
  const done = signal(0);
  const r = render(() => (
    <ChainOfThought defaultExpanded>
      <ChainOfThought.Trigger>Working</ChainOfThought.Trigger>
      <ChainOfThought.Content>
        <ChainOfThought.Steps>
          <ChainOfThought.Step id="s0" label="Search" status={done() > 0 ? "complete" : "active"} />
          <ChainOfThought.Step id="s1" label="Write" status={done() > 1 ? "complete" : done() === 1 ? "active" : "pending"} />
        </ChainOfThought.Steps>
      </ChainOfThought.Content>
    </ChainOfThought>
  ));
  const step = (id: string) => r.container.querySelector(`#${id}`)!;
  const mark = (id: string) => step(id).querySelector(".run-mark")!.getAttribute("data-status");
  assert.equal(step("s0").getAttribute("data-status"), "active");
  assert.equal(step("s1").getAttribute("data-status"), "pending");
  assert.equal(mark("s1"), "pending");
  done.set(1);
  await flush();
  assert.equal(step("s0").getAttribute("data-status"), "complete");
  assert.equal(step("s1").getAttribute("data-status"), "active");
  assert.equal(mark("s0"), "done");
  assert.equal(mark("s1"), "running");
  done.set(2);
  await flush();
  assert.equal(step("s1").getAttribute("data-status"), "complete");
  r.unmount();
});

test("chain-of-thought: folds after its end, unless somebody has pressed it; words and seconds are live", async () => {
  const streaming = signal(false);
  const time = signal(900);
  const changes: boolean[] = [];
  const r = render(() => (
    <ChainOfThought isStreaming={streaming} onExpandedChange={(isOpen) => changes.push(isOpen)}>
      <ChainOfThought.Trigger label={streaming() ? "Thinking" : "Found it in"} duration={time()} />
      <ChainOfThought.Content>
        <ChainOfThought.Steps>
          <ChainOfThought.Step label="Search" detail={streaming() ? "Searching" : "12 found"} />
        </ChainOfThought.Steps>
      </ChainOfThought.Content>
    </ChainOfThought>
  ));
  const trigger = r.container.querySelector("[data-slot=chain-of-thought-trigger]") as HTMLElement;
  const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
  assert.equal(trigger.querySelector("[data-slot=chain-of-thought-duration]")!.textContent, "", "less than a second is not worth a number");
  streaming.set(true);
  await flush();
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  time.set(72_400);
  streaming.set(false);
  await flush();
  assert.match(trigger.querySelector("[data-slot=chain-of-thought-duration]")!.textContent!, /1 min 12 s/);
  assert.equal(r.container.querySelector("[data-words='12 found']") !== null, true);
  await wait(1500);
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  streaming.set(true);
  await flush();
  press(trigger);
  press(trigger);
  streaming.set(false);
  await wait(1500);
  assert.equal(trigger.getAttribute("aria-expanded"), "true", "somebody reads it");
  assert.deepEqual(changes, [true, false, true, false, true]);
  r.unmount();
});
