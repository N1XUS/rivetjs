// `ClimateDial` in Chromium, where its pieces meet: the hand and the dial, the day at rest and a change that comes from outside.
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { afterEach, beforeEach, expect, it } from "vitest";
import { ClimateDial } from "../../ui/src/components/climate-dial/index.ts";

const PLAN = [
  { at: 7, value: 21 },
  { at: 23, value: 18 },
];
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const q = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const isResting = () => q("[data-slot=climate-dial]").dataset.resting === "true";
const spoken = () => q("[data-slot=climate-dial] [role=status]").textContent;
const rests = async () => {
  for (let i = 0; i < 60 && !isResting(); i++) await sleep(50);
  return isResting();
};
/** A finger at a place on the ring, counted from its middle. */
const finger = (type: string, x: number, y: number) => {
  const box = q("[data-dial-wheel]").getBoundingClientRect();
  const at = { clientX: box.left + 100 + x, clientY: box.top + 100 + y };
  q("[data-slot=radial-dial-scale]").dispatchEvent(
    new PointerEvent(type, { ...at, bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, buttons: 1, pointerType: "touch" }),
  );
};

let sheet: HTMLStyleElement;
beforeEach(() => {
  sheet = document.createElement("style");
  // No stylesheet here: the ring needs a size.
  sheet.textContent = `[data-dial-wheel]{position:relative;width:200px;height:200px}[data-slot=radial-dial-scale]{position:absolute;inset:0}
    [data-dial-middle]{position:absolute;inset:70px}[data-dial-input]{position:absolute;inset:0;pointer-events:none}`;
  document.head.append(sheet);
});
afterEach(async () => {
  cleanup();
  await flush();
  sheet.remove();
  document.body.replaceChildren();
});

it("the first tap on a dial at rest only brings it back, the next one turns it", async () => {
  const heard: number[] = [];
  render(() => <ClimateDial label="Room" hasVeil={false} room={21} defaultValue={21} plan={PLAN} time={12} onChangeEnd={(value) => heard.push(value)} />);
  await flush();
  expect(isResting()).toBe(true);
  finger("pointerdown", 60, -67);
  finger("pointerup", 60, -67);
  await sleep(500);
  expect([isResting(), heard, q<HTMLInputElement>("[data-dial-input]").value]).toEqual([false, [21], "21"]);
  finger("pointerdown", 60, -67);
  finger("pointerup", 60, -67);
  for (let i = 0; i < 60 && heard.length < 2; i++) await sleep(50);
  expect(heard[1]).toBeGreaterThan(22);
});

it("a finger that stays keeps the day away, and so does a dial that was locked under it", async () => {
  const isDisabled = signal(false);
  render(() => <ClimateDial label="Room" hasVeil={false} room={21} defaultValue={21} plan={PLAN} time={12} isDisabled={isDisabled()} />);
  await flush();
  finger("pointerdown", 0, -90);
  await sleep(1600);
  expect(isResting()).toBe(false);
  isDisabled.set(true);
  finger("pointerup", 0, -90);
  await sleep(1600);
  expect(isResting()).toBe(false);
  isDisabled.set(false);
  expect(await rests()).toBe(true);
});

it("no answer is said at once while the day is shown, and the day comes back after it", async () => {
  const isLost = signal(false);
  render(() => <ClimateDial label="Room" hasVeil={false} room={21} value={21} plan={PLAN} time={12} isUnanswered={isLost} />);
  await flush();
  expect([isResting(), spoken()]).toEqual([true, ""]);
  isLost.set(true);
  await flush();
  expect([isResting(), spoken()]).toEqual([false, "No answer"]);
  isLost.set(false);
  await flush();
  expect([isResting(), spoken()]).toEqual([false, "Just right"]);
  expect(await rests()).toBe(true);
  expect(spoken()).toBe("");
});

it("a step from between two stops goes to the next stop, not a whole step on", async () => {
  const value = signal(21.2);
  render(() => (
    <ClimateDial label="Room" room={21} value={value}>
      {(climate) => (
        <>
          <button id="up" onClick={() => climate.step(1)} />
          <button id="down" onClick={() => climate.step(-1)} />
        </>
      )}
    </ClimateDial>
  ));
  await flush();
  q("#up").click();
  expect(value()).toBe(21.5);
  value.set(21.2);
  await flush();
  q("#down").click();
  expect(value()).toBe(21);
});
