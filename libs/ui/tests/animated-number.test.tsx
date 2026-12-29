// DOM suite (happy-dom has no layout and no animations: values change at once; the motion is covered by
// libs/cdk/tests/text-transition.browser.test.tsx and the production example checks).
import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { installDom } from "./install-dom.ts";

vi.mock("@rivetjs/cdk/text-transition", { spy: true });

installDom();
const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const rolled = vi.mocked((await import("@rivetjs/cdk/text-transition")).rollNumber);
const { AnimatedNumber, AnimatedNumberRoot } = await import("../src/components/animated-number/index.ts");

test("animated number: follows a signal and a live prop, format included", async () => {
  const value = signal(10);
  const digits = signal(0);
  const r = render(() => (
    <>
      <AnimatedNumber id="a" value={value} style="percent" />
      <AnimatedNumber id="b" value={value() * 2} minimumFractionDigits={digits()} />
    </>
  ));
  await flush();
  const a = r.container.querySelector("#a")!;
  const b = r.container.querySelector("#b")!;
  assert.equal(a.textContent, "1,000%");
  assert.equal(b.textContent, "20");
  value.set(-3);
  await flush();
  assert.equal(a.textContent, "-300%");
  assert.equal(b.textContent, "-6");
  assert.equal(a.getAttribute("data-negative"), "true");
  digits.set(2);
  await flush();
  assert.equal(b.textContent, "-6.00");
  // One text node, no leftovers.
  assert.equal(a.querySelector("[data-slot=animated-number-value]")!.childNodes.length, 1);
  assert.equal(AnimatedNumber.Root, AnimatedNumberRoot);
  r.unmount();
});

test("animated number: the direction comes from the number before, not from the first one", async () => {
  rolled.mockClear();
  const value = signal(34);
  const r = render(() => <AnimatedNumber value={value} />);
  await flush();
  for (const next of [68, 34, 68]) {
    value.set(next);
    await flush();
  }
  const changes = rolled.mock.calls.map(([, , options]) => [options?.previousValue, options?.value]).filter(([before, now]) => before !== now);
  assert.deepEqual(changes, [
    [34, 68],
    [68, 34],
    [34, 68],
  ]);
  r.unmount();
});

test("animated number: a text of the app, with the value for the direction", async () => {
  rolled.mockClear();
  const minutes = signal(119);
  const duration = (value: number) => `${Math.floor(value / 60)} h ${value % 60} min`;
  const r = render(() => <AnimatedNumber value={minutes()} formatText={duration} />);
  await flush();
  assert.equal(r.container.textContent, "1 h 59 min");
  minutes.set(120);
  await flush();
  assert.equal(r.container.textContent, "2 h 0 min");
  const [, text, options] = rolled.mock.calls.at(-1)!;
  assert.deepEqual([text, options?.previousValue, options?.value], ["2 h 0 min", 119, 120]);
  r.unmount();
});
