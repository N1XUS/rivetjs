// `RulerSlider`: own layout and buttons through the hook, who holds the value, refs. The movement is covered by
// libs/cdk/tests/ruler-slider.browser.test.tsx.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
const { render, flush } = await import("@rivetjs/runtime/testing");
const { RulerSlider, useRulerSlider } = await import("../src/components/ruler-slider/index.ts");

const Step = (props: { by: number }) => {
  const { isDisabled, set, text, value } = useRulerSlider();
  return (
    <button type="button" data-by={props.by} disabled={isDisabled()} onClick={() => set(value() + props.by)}>
      {text()}
    </button>
  );
};
const wait = () => new Promise((resolve) => setTimeout(resolve, 30));

test("ruler slider: own buttons beside the number set the value, on a mark and inside the range", async () => {
  const log: string[] = [];
  let element: HTMLElement | undefined;
  const r = render(() => (
    <RulerSlider
      ref={(node) => (element = node)}
      aria-label="Weight"
      min={40}
      max={50}
      step={0.5}
      unit="kg"
      defaultValue={48}
      onChange={(value) => log.push(`change ${value}`)}
      onChangeEnd={(value) => log.push(`end ${value}`)}
    >
      <div>
        <Step by={-1} />
        <RulerSlider.Value />
        <Step by={1.6} />
      </div>
      <RulerSlider.Scale />
    </RulerSlider>
  ));
  await flush();
  const root = r.container as unknown as HTMLElement;
  assert.equal(element, root.querySelector("[data-slot='ruler-slider']"));
  const more = root.querySelector<HTMLElement>("[data-by='1.6']")!;
  const input = root.querySelector("input")!;
  assert.equal(more.textContent, "48.0");
  more.click();
  await wait();
  assert.deepEqual([more.textContent, input.value, log.splice(0)], ["49.5", "49.5", ["change 49.5", "end 49.5"]]);
  assert.equal(input.getAttribute("aria-valuetext"), "49.5 kg");
  more.click();
  more.click();
  await wait();
  assert.deepEqual([more.textContent, log], ["50.0", ["change 50", "end 50"]]);
  r.unmount();
});

test("ruler slider: a signal is written, a disabled one is left alone, a number that comes later shows the value of now", async () => {
  const value = signal(20);
  const isDisabled = signal(false);
  const hasNumber = signal(false);
  const r = render(() => (
    <RulerSlider aria-label="Tip" value={value} isDisabled={isDisabled()}>
      <RulerSlider.Scale />
      <Step by={5} />
      {hasNumber() ? <RulerSlider.Value /> : null}
    </RulerSlider>
  ));
  await flush();
  const root = r.container as unknown as HTMLElement;
  const step = root.querySelector<HTMLButtonElement>("[data-by]")!;
  step.click();
  await wait();
  assert.equal(value(), 25);
  hasNumber.set(true);
  await flush();
  assert.equal(root.querySelector("[data-ruler-number]")!.textContent, "25");
  isDisabled.set(true);
  await flush();
  assert.equal(step.disabled, true);
  r.unmount();
});

test("ruler slider: a part outside says so", () => {
  assert.throws(() => render(() => <RulerSlider.Scale />), /RulerSlider\.Scale outside RulerSlider/);
  assert.throws(() => render(() => <Step by={1} />), /useRulerSlider\(\) outside RulerSlider/);
});
