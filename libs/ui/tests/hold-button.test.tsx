// DOM suite: words, icons, refs and handlers. The time, the fill and the ring are covered by libs/cdk/tests/hold-button.browser.test.tsx.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
const { render, flush } = await import("@rivetjs/runtime/testing");
const { HoldButton } = await import("../src/components/hold-button/index.ts");

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const key = (element: Element, type: string): boolean => {
  const event = new window.KeyboardEvent(type, { key: "Enter", bubbles: true, cancelable: true }) as unknown as KeyboardEvent;
  element.dispatchEvent(event);
  return event.defaultPrevented;
};

test("hold button: the reason of a failure is said in the words of the app", async () => {
  const r = render(() => (
    <HoldButton duration={10} labels={{ failed: (error) => `Not sent: ${(error as Error).message}` }} onHold={() => Promise.reject(new Error("no network"))}>
      Send
    </HoldButton>
  ));
  const button = r.container.querySelector("button")!;
  key(button, "keydown");
  await sleep(40);
  await flush();
  assert.equal(r.container.querySelector("[role=status]")!.textContent, "Not sent: no network");
});

test("hold button: words follow the language, the check can be another icon or none", async () => {
  const isGerman = signal(false);
  const r = render(() => (
    <>
      <HoldButton labels={isGerman() ? { hint: "Halten", done: "Weg" } : {}} doneIcon={<i id="mine" />}>
        x
      </HoldButton>
      <HoldButton doneIcon={null}>x</HoldButton>
    </>
  ));
  const [first, second] = r.container.querySelectorAll("button");
  const done = (button: Element) => button.querySelector("[data-slot='hold-button-done']")!;
  assert.deepEqual([first!.getAttribute("aria-description"), done(first!).textContent], ["Press and hold", "Done"]);
  assert.ok(done(first!).querySelector("#mine"));
  assert.equal(done(first!).querySelector("svg"), null);
  assert.equal(done(second!).querySelector("svg"), null);
  isGerman.set(true);
  await flush();
  assert.deepEqual([first!.getAttribute("aria-description"), done(first!).textContent], ["Halten", "Weg"]);
});

test("hold button: the element is given, and a key the app keeps does not hold", async () => {
  let element: HTMLElement | undefined;
  const states: string[] = [];
  const r = render(() => (
    <HoldButton duration={10} ref={(node) => (element = node)} onKeyDown={(event) => event.preventDefault()} onStateChange={(state) => states.push(state)}>
      x
    </HoldButton>
  ));
  assert.equal(element, r.container.querySelector("button"));
  key(element!, "keydown");
  await sleep(30);
  assert.deepEqual(states, []);
});
