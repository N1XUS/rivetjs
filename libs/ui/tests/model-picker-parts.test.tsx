// `ModelPicker` and `EffortSlider` in happy-dom: choices the app refuses, lists that change while the panel is open, every key.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
globalThis.matchMedia = ((media: string) => ({
  media,
  matches: /reduce/.test(media),
  addEventListener() {},
  removeEventListener() {},
})) as unknown as typeof matchMedia;

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ModelPicker, useModelPicker } = await import("../src/components/model-picker/index.ts");
const { EFFORT_LEVELS, EffortSlider, useEffortSlider } = await import("../src/components/effort-slider/index.ts");

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const rows = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')];
const chosen = () =>
  rows()
    .filter((row) => row.getAttribute("aria-selected") === "true")
    .map((row) => row.textContent);
/** Moves a slider the way the browser does it for a key or a finger. */
const move = async (input: HTMLInputElement, value: number) => {
  input.value = String(value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await wait();
};

test("model picker: an accessor is only told, and the panel follows it", async () => {
  const model = signal("a");
  const told: string[] = [];
  const models = signal([
    { id: "a", name: "A" },
    { id: "b", name: "B", description: "Second" },
  ]);
  const { container, unmount } = render(() => (
    <ModelPicker
      models={models()}
      model={() => model()}
      levels={null}
      onModelChange={(id) => told.push(id)}
      onOpenChange={(isOpen) => told.push(`open ${isOpen}`)}
      defaultOpen
    />
  ));
  await wait();
  const trigger = container.querySelector<HTMLElement>(".model-picker__trigger")!;
  rows()[1]!.click();
  await wait();
  assert.deepEqual(told, ["b"]);
  assert.deepEqual(chosen(), ["A"]);
  model.set("b");
  await wait();
  assert.deepEqual(chosen(), ["BSecond"]);
  assert.equal(trigger.getAttribute("aria-label"), "Model: B");
  models.set([{ id: "c", name: "C" }]);
  await wait();
  assert.equal(trigger.getAttribute("aria-label"), "Model: C", "a model that is gone gives way to the first one");
  trigger.click();
  await wait();
  assert.equal(told.at(-1), "open false");
  unmount();
});

test("model picker: models that arrive while the panel is open are listed, the others keep their rows", async () => {
  const models = signal([{ id: "a", name: "A" }]);
  const { unmount } = render(() => <ModelPicker models={models()} levels={null} defaultOpen />);
  await wait();
  const [first] = rows();
  models.set([...models(), { id: "b", name: "B" }]);
  await wait();
  assert.deepEqual(
    rows().map((row) => row.textContent),
    ["A", "B"],
  );
  assert.ok(rows()[0] === first, "the first row is the same element");
  assert.deepEqual(chosen(), ["A"]);
  unmount();
});

test("model picker: levels come and go while the panel is open; a level of the slider reaches button, hook and app", async () => {
  const levels = signal<typeof EFFORT_LEVELS | null>(null);
  const effort = signal("high");
  const Ours = () => {
    const picker = useModelPicker();
    return <i id="ours">{`${picker.levels().length}/${picker.level()?.id}/${picker.isOpen()}`}</i>;
  };
  const { container, unmount } = render(() => (
    <ModelPicker models={[{ id: "a", name: "A" }]} levels={levels()} effort={effort} defaultOpen labels={{ effort: "Work" }}>
      <ModelPicker.Trigger />
      <Ours />
      <ModelPicker.Popover />
    </ModelPicker>
  ));
  await wait();
  const ours = () => container.querySelector("#ours")!.textContent;
  assert.equal(ours(), "0/undefined/true");
  assert.equal(document.querySelector(".effort-slider"), null);
  const row = rows()[0];
  levels.set(EFFORT_LEVELS);
  await wait();
  assert.equal(ours(), "6/high/true");
  const slider = document.querySelector<HTMLElement>(".effort-slider")!;
  assert.match(slider.textContent!, /Work/);
  await move(slider.querySelector("input")!, 5);
  assert.equal(effort(), "ultra");
  assert.equal(container.querySelector(".model-picker__level")!.getAttribute("data-tone"), "ultra");
  assert.ok(rows()[0] === row, "the rows stay while the levels change");
  assert.ok(document.querySelector(".effort-slider") === slider);
  levels.set(null);
  await wait();
  assert.equal(document.querySelector(".effort-slider"), null);
  unmount();
  assert.throws(() => render(() => <Ours />), /useModelPicker outside ModelPicker/);
});

test("effort slider: an id nobody knows is the first level, a held value stays, own words and badges", async () => {
  const told: string[] = [];
  const Reset = () => {
    const effort = useEffortSlider();
    return <button onClick={() => effort.select("max")}>{effort.level().id}</button>;
  };
  const { container, unmount } = render(() => (
    <>
      <EffortSlider value="nobody" onChange={(id) => told.push(id)} />
      <EffortSlider defaultValue="low">
        <EffortSlider.Value>{(level) => level.label.toUpperCase()}</EffortSlider.Value>
        <EffortSlider.Badge>{(level) => <b>{level.id}</b>}</EffortSlider.Badge>
        <EffortSlider.Track>
          <EffortSlider.Thumb>{(level) => <em>{level().label}</em>}</EffortSlider.Thumb>
        </EffortSlider.Track>
        <EffortSlider.Hint>one line</EffortSlider.Hint>
        <Reset />
      </EffortSlider>
    </>
  ));
  const [held, own] = container.querySelectorAll<HTMLElement>(".effort-slider");
  assert.equal(held!.querySelector("input")!.getAttribute("aria-valuetext"), "Low");
  assert.equal(held!.querySelectorAll("[data-effort-star]").length, 5);
  await move(held!.querySelector("input")!, 3);
  assert.deepEqual(told, ["extra"]);
  assert.equal(held!.querySelector("input")!.getAttribute("aria-valuetext"), "Low");
  assert.equal(held!.querySelector("[data-filled]:last-of-type"), null);

  const text = (name: string) => own!.querySelector(`.effort-slider__${name}`)!.textContent;
  assert.equal(text("badge-slot"), "mediummaxultra");
  own!.querySelector("button")!.click();
  await wait();
  assert.equal(text("value"), "MAX");
  assert.equal(text("hint"), "one line");
  assert.equal(own!.querySelector("em")!.textContent, "Max");
  assert.equal(own!.dataset.tone, "warning");
  assert.equal(own!.querySelector(".effort-slider__badge[data-current]")!.textContent, "max");
  assert.equal(own!.querySelectorAll("[data-effort-star][data-filled]").length, 5);
  unmount();
  assert.throws(() => render(() => <EffortSlider.Hint />), /EffortSlider\.Hint outside EffortSlider/);
});
