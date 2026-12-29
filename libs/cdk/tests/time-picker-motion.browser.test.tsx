// The styled TimePicker of `@rivetjs/ui`: its panel belongs to the whole field, not to the small button that opens it.
import { afterEach, expect, it } from "vitest";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { TimeField } from "../../ui/src/components/time-field/index.ts";
import { TimePicker } from "../../ui/src/components/time-picker/index.ts";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (condition: () => unknown) => {
  const end = performance.now() + 3000;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(5);
  }
};
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
const isOpen = () => {
  const panel = slot("time-picker-popover");
  return panel?.dataset.placement && !panel.dataset.entering && !panel.getAnimations({ subtree: true }).length;
};

afterEach(async () => {
  cleanup();
  await flush();
  document.body.replaceChildren();
});

it("stands under the field, with the same end, and what the drums choose is in the field at once", async () => {
  document.body.insertAdjacentHTML(
    "beforeend",
    `<style>[data-slot=date-input-group] { display: flex; width: 320px; height: 60px; align-items: center } [data-slot=date-input-group-suffix] { margin-inline: auto 30px }
      .time-picker__popover { background: white; border-radius: 20px; padding: 8px } .time-picker__wheel { height: 180px; width: 56px; overflow: hidden }</style>`,
  );
  render(() => (
    <div style={{ position: "absolute", left: "60px", top: "40px" }}>
      <TimePicker aria-label="Alarm" defaultValue="09:41">
        <TimeField.Group>
          <TimeField.Input>{(segment) => <TimeField.Segment segment={segment} />}</TimeField.Input>
          <TimeField.Suffix>
            <TimePicker.Trigger aria-label="Choose time" />
          </TimeField.Suffix>
        </TimeField.Group>
        <TimePicker.Popover />
      </TimePicker>
    </div>
  ));
  await flush();
  const field = slot("date-input-group").getBoundingClientRect();
  slot("time-picker-trigger").focus();
  // A mouse: focus that a screen reader moves goes to the panel first.
  const mouse = { bubbles: true, cancelable: true, composed: true, pointerType: "mouse", button: 0, detail: 1 };
  slot("time-picker-trigger").dispatchEvent(new PointerEvent("pointerdown", { ...mouse, buttons: 1 }));
  slot("time-picker-trigger").dispatchEvent(new PointerEvent("pointerup", mouse));
  slot("time-picker-trigger").dispatchEvent(new MouseEvent("click", mouse));
  await until(() => slot("time-picker-popover")?.getAnimations({ subtree: true }).length);
  await until(isOpen);
  const panel = slot("time-picker-popover").getBoundingClientRect();
  expect(panel.right).toBeCloseTo(field.right, 0);
  expect(panel.top).toBeCloseTo(field.bottom + 8, 0);
  expect(document.activeElement!.className).toContain("time-picker__wheel");
  document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
  const hour = document.querySelector<HTMLElement>("[data-slot=date-input-group] [data-type=hour]")!;
  await until(() => hour.textContent === "10");
  expect(hour.getAnimations({ subtree: true })).toHaveLength(0);
  document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  await until(() => document.activeElement === slot("time-picker-trigger"));
  await until(() => !slot("time-picker-popover"));
});
