// DOM suite of the parts of `LightPad` on happy-dom: what the app draws itself, and lists that change after the first page.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installDom } from "./install-dom.ts";

const page = installDom() as unknown as Record<string, unknown>;
for (const name of ["getComputedStyle", "HTMLButtonElement"]) (globalThis as Record<string, unknown>)[name] ??= page[name];
(page.Element as { prototype: { animate?: unknown } }).prototype.animate = undefined;
globalThis.requestAnimationFrame ??= (callback) => setTimeout(() => callback(performance.now()), 16) as unknown as number;
globalThis.cancelAnimationFrame ??= (id) => clearTimeout(id);

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { LightPad, useLightPad } = await import("../src/components/light-pad/index.ts");
type LightValue = import("@rivetjs/cdk/light-tone").LightValue;
type LightPreset = import("@rivetjs/cdk/light-tone").LightPreset;
type LightKind = import("@rivetjs/cdk/light-tone").LightKind;

const flush = () => new Promise((r) => setTimeout(r, 0));
const press = (element: Element | null | undefined) => {
  assert.ok(element, "nothing to press");
  (element as HTMLElement).click();
};
const white = (name: string, kelvin: number): LightPreset => ({ name, tone: { kind: "white", kelvin } });
const names = (container: ParentNode) => [...container.querySelectorAll("[role=option]")].map((option) => option.getAttribute("data-text-value"));
const kelvinOf = ({ tone }: LightValue) => (tone.kind === "white" ? tone.kelvin : 0);

test("light pad: another lamp brings its own ready lights, and a press takes the one that is seen", async () => {
  const light = signal<LightValue>({ tone: { kind: "white", kelvin: 3300 }, brightness: 0.5 });
  const presets = signal([white("Reading", 3000), white("Work", 5000)]);
  const range = signal<[number, number]>([2200, 6500]);
  const { container, unmount } = render(() => <LightPad label="Lamp" value={light} presets={presets()} kelvinRange={range()} />);
  assert.deepEqual(names(container), ["Reading", "Work"]);
  presets.set([white("Fire", 2200), white("Reading", 3000), white("Moon", 4100)]);
  await flush();
  assert.deepEqual(names(container), ["Fire", "Reading", "Moon"]);
  press(container.querySelectorAll("[role=option]")[1]);
  await flush();
  assert.equal(kelvinOf(light()), 3000);
  press(container.querySelectorAll("[role=option]")[2]);
  await flush();
  assert.equal(kelvinOf(light()), 4100);
  assert.equal(container.querySelector("[aria-selected=true]")?.getAttribute("data-text-value"), "Moon");
  range.set([2700, 4000]);
  await flush();
  assert.deepEqual(names(container), ["Reading"]);
  unmount();
});

test("light pad: own pieces read and change the light, each kind of light and ready light can be drawn by the app", async () => {
  const light = signal<LightValue>({ tone: { kind: "white", kelvin: 2700 }, brightness: 0.5 });
  const ends: LightValue[] = [];
  const Off = () => {
    const pad = useLightPad();
    return (
      <button
        id="off"
        onClick={() => {
          pad.put({ ...pad.light(), brightness: 0 });
          pad.end();
        }}
      >
        {pad.name()}
      </button>
    );
  };
  const { container, unmount } = render(() => (
    <LightPad label="Lamp" value={light} onChangeEnd={(next) => ends.push(next)}>
      <LightPad.Header>
        <LightPad.Title>
          <LightPad.Status>{(pad) => `Now ${pad.name()}`}</LightPad.Status>
        </LightPad.Title>
        <Off />
      </LightPad.Header>
      <LightPad.Modes>
        <LightPad.Mode kind="white" />
        <LightPad.Mode kind="color">{(mode) => `${mode.isSelected() ? "on" : "off"} Farbe`}</LightPad.Mode>
      </LightPad.Modes>
      <LightPad.Presets>
        {(preset) => (
          <LightPad.Preset preset={preset()}>
            {(state) => (
              <>
                {state.defaultChildren()}
                <i>{state.isSelected() ? `(${state.name()})` : state.name()}</i>
              </>
            )}
          </LightPad.Preset>
        )}
      </LightPad.Presets>
    </LightPad>
  ));
  const texts = (selector: string) => [...container.querySelectorAll(selector)].map((element) => element.textContent);
  assert.deepEqual(texts("[data-slot=light-pad-status]"), ["Now Warm white"]);
  assert.deepEqual(texts("[role=radio]"), ["White", "off Farbe"]);
  assert.deepEqual(texts("[role=option] i"), ["Candle", "(Warm white)", "Neutral", "Daylight"]);
  assert.equal(container.querySelectorAll("[role=option] .light-pad__swatch").length, 4);
  press(container.querySelectorAll("[role=radio]")[1]);
  await flush();
  assert.equal(light().tone.kind, "color");
  assert.deepEqual(texts("[role=radio]"), ["White", "on Farbe"]);
  press(container.querySelector("#off"));
  await flush();
  assert.equal(light().brightness, 0);
  assert.equal(ends.length, 2);
  unmount();
});

test("light pad: with a layout of the app no answer is still said once; its try-again listens to the app first", async () => {
  const isUnanswered = signal(true);
  const isRefused = signal(true);
  let tries = 0;
  const { container, unmount } = render(() => (
    <LightPad label="Lamp" isUnanswered={isUnanswered()} onRetry={() => tries++}>
      <LightPad.Field />
      <LightPad.RetryButton onClick={(event) => isRefused() && event.preventDefault()}>Once more</LightPad.RetryButton>
    </LightPad>
  ));
  assert.deepEqual(
    [...container.querySelectorAll("[role=status]")].map((status) => status.textContent),
    ["Lamp Didn’t answer"],
  );
  const retry = () => container.querySelector("[data-slot=light-pad-retry]");
  assert.equal(retry()?.textContent, "Once more");
  press(retry());
  assert.equal(tries, 0);
  isRefused.set(false);
  press(retry());
  assert.equal(tries, 1);
  isUnanswered.set(false);
  await flush();
  assert.equal(retry(), null);
  unmount();
});

test("light pad: modes may change with the lamp", async () => {
  const modes = signal<LightKind[]>(["white"]);
  const { container, unmount } = render(() => <LightPad label="Lamp" modes={modes()} />);
  const off = () => [...container.querySelectorAll("[role=radio]")].map((radio) => radio.hasAttribute("disabled"));
  assert.deepEqual(off(), [false, true, true]);
  modes.set(["white", "color"]);
  await flush();
  assert.deepEqual(off(), [false, false, true]);
  unmount();
});

test("light pad: a ready light or a kind that is off cannot be chosen by a button of the app either", async () => {
  const light = signal<LightValue>({ tone: { kind: "white", kelvin: 2700 } });
  const { container, unmount } = render(() => (
    <LightPad label="Lamp" value={light} presets={[white("Work", 5000)]}>
      <LightPad.Modes>
        <LightPad.Mode kind="color" isDisabled>
          {(mode) => <i class="choose" ref={(element) => element.addEventListener("own", mode.choose)} />}
        </LightPad.Mode>
      </LightPad.Modes>
      <LightPad.Presets>
        {(preset) => (
          <LightPad.Preset preset={preset()} isDisabled>
            {(state) => <i class="choose" ref={(element) => element.addEventListener("own", state.choose)} />}
          </LightPad.Preset>
        )}
      </LightPad.Presets>
    </LightPad>
  ));
  const own = [...container.querySelectorAll(".choose")];
  assert.equal(own.length, 2);
  for (const element of own) element.dispatchEvent(new (page.Event as typeof Event)("own"));
  await flush();
  assert.equal(kelvinOf(light()), 2700);
  unmount();
});

test("light pad: switched off and on again, everything is there", async () => {
  const isDisabled = signal(false);
  const { container, unmount } = render(() => <LightPad label="Lamp" isDisabled={isDisabled()} />);
  assert.equal(names(container).length, 4);
  isDisabled.set(true);
  await flush();
  assert.equal(names(container).length, 4);
  assert.equal(container.querySelector("[role=option]")?.getAttribute("aria-disabled"), "true");
  isDisabled.set(false);
  await flush();
  assert.equal(names(container).length, 4);
  assert.equal(container.querySelector("[role=option]")?.getAttribute("aria-disabled"), null);
  unmount();
});
