// DOM suite of the smart home set on happy-dom: who holds the value, what is asked, what is called back. Drawing, turning and dragging run
// in Chromium (cdk `home-plan`, `color-area`, `door-lock` and `blind-control` `.browser.test.tsx`, and the examples of the docs on resumed pages).
import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { installDom } from "./install-dom.ts";

// The gestures read styles and frames, which Node does not have.
const page = installDom() as unknown as Record<string, unknown>;
for (const name of ["getComputedStyle", "HTMLButtonElement"]) (globalThis as Record<string, unknown>)[name] ??= page[name];
// Its animations reject a promise when they are cancelled. Without them everything goes there at once.
(page.Element as { prototype: { animate?: unknown } }).prototype.animate = undefined;
globalThis.requestAnimationFrame ??= (callback) => setTimeout(() => callback(performance.now()), 16) as unknown as number;
globalThis.cancelAnimationFrame ??= (id) => clearTimeout(id);
// The focus goes back to a room by `CSS.escape`, which Node does not have.
(globalThis as { CSS?: unknown }).CSS ??= { escape: (text: string) => text };

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { createDevice, createScenes, sceneStep } = await import("@rivetjs/cdk/device");
const { LightPad, LightPadRoot, LightPadField } = await import("../src/components/light-pad/index.ts");
const { SceneButton, SceneButtonRoot, SceneButtonStatus } = await import("../src/components/scene-button/index.ts");
const { LightTile, LightTileRoot } = await import("../src/components/light-tile/index.ts");
const { BlindControl, BlindControlRoot } = await import("../src/components/blind-control/index.ts");
const { ClimateDial, ClimateDialRoot } = await import("../src/components/climate-dial/index.ts");
const { DoorLock, DoorLockRoot } = await import("../src/components/door-lock/index.ts");
const { HomePlan, HomePlanRoot } = await import("../src/components/home-plan/index.ts");
type LightValue = import("@rivetjs/cdk/light-tone").LightValue;

const flush = () => new Promise((r) => setTimeout(r, 0));
const press = (element: Element | null | undefined) => {
  assert.ok(element, "nothing to press");
  (element as HTMLElement).click();
};
const byText = (container: ParentNode, selector: string, text: string) =>
  [...container.querySelectorAll<HTMLElement>(selector)].find((el) => el.textContent?.includes(text));

test("home set: compound statics", () => {
  assert.equal(LightPad.Root, LightPadRoot);
  assert.equal(LightPad.Field, LightPadField);
  assert.equal(SceneButton.Root, SceneButtonRoot);
  assert.equal(SceneButton.Status, SceneButtonStatus);
  assert.equal(HomePlan.Root, HomePlanRoot);
  assert.equal(LightTile.Root, LightTileRoot);
  assert.equal(ClimateDial.Root, ClimateDialRoot);
  assert.equal(BlindControl.Root, BlindControlRoot);
  assert.equal(DoorLock.Root, DoorLockRoot);
});

test("light pad: another kind starts from the light that is on, a ready light replaces it, both end the change", async () => {
  const light = signal<LightValue>({ tone: { kind: "color", color: "hsb(36, 85%, 100%)" }, brightness: 0.6 });
  const ends: LightValue[] = [];
  const { container, unmount } = render(() => <LightPad label="Lamp" value={light} onChangeEnd={(next) => ends.push(next)} />);
  press(byText(container, "[role=radio]", "Gradient"));
  await flush();
  const { tone, brightness } = light();
  assert.equal(brightness, 0.6);
  assert.ok(tone.kind === "gradient" && tone.colors[1] === "hsb(36, 85%, 100%)", JSON.stringify(tone));
  assert.equal(container.querySelector("[data-slot=light-pad]")?.getAttribute("data-kind"), "gradient");
  const chosen = () => [...container.querySelectorAll("[role=option]")].map((option) => option.getAttribute("aria-selected")).indexOf("true");
  press(container.querySelector("[role=option]"));
  await flush();
  assert.equal(chosen(), 0);
  assert.deepEqual(ends.at(-1), light());
  assert.equal(ends.length, 2);
  assert.match(container.querySelector("[data-slot=light-pad-status]")!.textContent!, /Sunset/);
  // The mark follows the light, also from one ready light to the next and away from all of them.
  press(container.querySelectorAll("[role=option]")[2]);
  await flush();
  assert.equal(chosen(), 2);
  light.set({ ...light(), tone: { kind: "gradient", colors: ["hsb(1, 50%, 100%)", "hsb(20, 50%, 100%)", "hsb(40, 50%, 100%)"] } });
  await flush();
  assert.equal(chosen(), -1);
  unmount();
});

test("light pad: a color for a lamp that is off turns it on, as bright as it was", async () => {
  const light = signal<LightValue>({ tone: { kind: "white", kelvin: 2700 }, brightness: 0.4 });
  const { container, unmount } = render(() => <LightPad label="Lamp" value={light} />);
  const option = (n: number) => container.querySelectorAll("[role=option]")[n];
  press(option(0));
  await flush();
  assert.equal(light().brightness, 0.4);
  light.set({ ...light(), brightness: 0 });
  await flush();
  press(option(2));
  await flush();
  assert.deepEqual(light(), { tone: { kind: "white", kelvin: 4000 }, brightness: 0.4 });
  unmount();
});

test("light pad: with a device the pad stands on what was asked, and never writes what is true", async () => {
  vi.useFakeTimers();
  try {
    const lamp = createDevice<LightValue>({
      value: { tone: { kind: "white", kelvin: 2700 }, brightness: 1 },
      send: () => new Promise((_, reject) => setTimeout(() => reject(new Error("No power")), 500)),
    });
    let retries = 0;
    const { container, unmount } = render(() => (
      <LightPad
        label="Lamp"
        value={lamp.value}
        asked={lamp.asked}
        isUnanswered={lamp.isUnanswered}
        onChange={(light) => void lamp.ask(light)}
        onRetry={() => retries++}
      />
    ));
    const pad = container.querySelector("[data-slot=light-pad]")!;
    press(container.querySelectorAll("[role=option]")[3]);
    await vi.advanceTimersByTimeAsync(10);
    assert.equal(pad.getAttribute("data-face"), "asked");
    assert.equal(lamp.value().tone.kind === "white" && (lamp.value().tone as { kelvin: number }).kelvin, 2700);
    await vi.advanceTimersByTimeAsync(600);
    assert.equal(pad.getAttribute("data-face"), "unanswered");
    assert.match(container.querySelector("[role=status]")!.textContent!, /Lamp Didn’t answer/);
    press(container.querySelector("[data-slot=light-pad-retry]"));
    assert.equal(retries, 1);
    unmount();
  } finally {
    vi.useRealTimers();
  }
});

test("scene button: a press asks the devices, a hand on one of them takes the mark away", async () => {
  vi.useFakeTimers();
  try {
    const slow = () => new Promise<void>((resolve) => setTimeout(resolve, 100));
    const [lamp, blind] = [createDevice({ value: 0, send: slow }), createDevice({ value: 1, send: slow })];
    const set = createScenes({ movie: { name: "Movie night", steps: [sceneStep("Lamp", lamp, 0.3), sceneStep("Blind", blind, 0)] } });
    const { container, unmount } = render(() => (
      <>
        <SceneButton scene={set.scenes.movie} />
        <SceneButton.Status scenes={set}>All online</SceneButton.Status>
      </>
    ));
    const button = container.querySelector<HTMLElement>("[data-slot=scene-button]")!;
    const states = () => [...button.querySelectorAll("i")].map((dot) => dot.getAttribute("data-state"));
    const line = () => container.querySelector("[role=status]")!.textContent!.trim();
    press(button);
    await vi.advanceTimersByTimeAsync(150);
    assert.equal(button.getAttribute("aria-pressed"), "true");
    assert.deepEqual(states(), ["done", "asked"]);
    await vi.advanceTimersByTimeAsync(200);
    assert.deepEqual(states(), ["done", "done"]);
    assert.equal(line(), "Movie night is on");
    void lamp.ask(0.8);
    await vi.advanceTimersByTimeAsync(200);
    assert.equal(button.getAttribute("aria-pressed"), "false");
    assert.equal(line(), "Changed by hand");
    unmount();
  } finally {
    vi.useRealTimers();
  }
});

test("home plan: into a room and out again, by press and by Escape; whoever holds the room decides", async () => {
  const plan = {
    rooms: [
      { id: "a", name: "Living room", box: [0, 0, 100, 100] },
      { id: "b", name: "Kitchen", box: [100, 0, 200, 100] },
    ],
    walls: [[0, 0, 200, 0]],
    lamps: [{ id: "one", name: "Ceiling", at: [50, 50], reach: 90 }],
  } as const;
  const seen: (string | null)[] = [];
  const pressed: string[] = [];
  const room = signal<string | null>(null);
  const { container, unmount } = render(() => (
    <HomePlan
      plan={plan}
      room={room}
      defaultView="flat"
      states={{ one: { value: true } }}
      onRoomChange={(id) => seen.push(id)}
      onDevicePress={(id) => pressed.push(id)}
    />
  ));
  const find = (selector: string) => container.querySelector<HTMLElement>(selector);
  press(find("[data-home-plan-room=a]"));
  await flush();
  assert.equal(room(), "a");
  assert.ok(find("[data-home-plan-room=b]")!.hidden);
  press(find("[data-home-plan-device=one]"));
  assert.deepEqual(pressed, ["one"]);
  press(find("[data-home-plan-back]"));
  await flush();
  assert.equal(room(), null);
  assert.ok(!find("[data-home-plan-back]"));
  room.set("b");
  await flush();
  // Nothing of the other room can be pressed.
  assert.ok(!find("[data-home-plan-device=one]"));
  find("[data-slot=home-plan]")!.dispatchEvent(
    new (document.defaultView as typeof globalThis.window & typeof globalThis).KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
  );
  await flush();
  assert.deepEqual(seen, ["a", null, null]);
  unmount();
});

test("home plan: colors are live, words of your own", async () => {
  const floor = signal("#eadccf");
  const plan = { rooms: [{ id: "a", name: "Zimmer", box: [0, 0, 100, 100] }], walls: [] } as const;
  const { container, unmount } = render(() => (
    <HomePlan plan={plan} defaultRoom="a" colors={{ floor: floor() }} labels={{ back: "Ganze Wohnung", standing: "Raum" }} />
  ));
  const root = container.querySelector<HTMLElement>("[data-slot=home-plan]")!;
  assert.equal(root.style.getPropertyValue("--home-plan-floor"), "#eadccf");
  floor.set("#102030");
  await flush();
  assert.equal(root.style.getPropertyValue("--home-plan-floor"), "#102030");
  assert.ok(container.querySelector("[aria-label='Ganze Wohnung']"));
  assert.ok(byText(container, "[role=radio]", "Raum"));
  unmount();
});

test("light tile: a lamp says off, a blind closed and open; no answer is said until something new is asked", async () => {
  const lamp = createDevice({ value: 0, send: () => Promise.reject(new Error("No power")) });
  const blind = signal(0.4);
  const { container, unmount } = render(() => (
    <>
      <LightTile
        label="Lamp"
        value={lamp.value}
        asked={lamp.asked}
        isUnanswered={lamp.isUnanswered}
        onChange={(v) => void lamp.ask(v)}
        onRetry={() => void lamp.retry()}
      />
      <LightTile kind="blind" label="Blind" value={blind} />
    </>
  ));
  const [first, second] = [...container.querySelectorAll("input")];
  const said = (input?: Element) => input!.getAttribute("aria-valuetext");
  const enter = (input?: Element) => input!.dispatchEvent(Object.assign(new Event("keydown", { bubbles: true, cancelable: true }), { key: "Enter" }));
  assert.deepEqual([said(first), said(second)], ["Off", "40%"]);
  enter(first);
  assert.equal(lamp.asked(), 0.7);
  await flush();
  await flush();
  assert.equal(said(first), "No answer");
  assert.equal(lamp.value(), 0);
  enter(first);
  assert.equal(lamp.asked(), 0.7);
  enter(second);
  await flush();
  assert.deepEqual([blind(), said(second)], [0, "Closed"]);
  blind.set(1);
  await flush();
  assert.equal(said(second), "Open");
  unmount();
});

const later = (ms: number) => new Promise((r) => setTimeout(r, ms));
const slot = (container: ParentNode, name: string) => container.querySelector<HTMLElement>(`[data-slot=${name}]`);

test("climate dial: the buttons go by a step, the mode follows the room, no answer goes back to what is set", async () => {
  const boiler = createDevice({ value: 21, send: () => Promise.reject(new Error("No power")) });
  const ends: number[] = [];
  const { container, unmount } = render(() => (
    <ClimateDial
      label="Room"
      hasVeil={false}
      room={21}
      value={boiler.value}
      asked={boiler.asked}
      isUnanswered={boiler.isUnanswered}
      onChangeEnd={(value) => {
        ends.push(value);
        void boiler.ask(value);
      }}
      onRetry={() => void boiler.retry()}
    />
  ));
  const root = slot(container, "climate-dial")!;
  assert.equal(root.dataset.mode, "hold");
  press(slot(container, "number-stepper-increment-button"));
  assert.deepEqual(ends, [21.5]);
  assert.equal(root.dataset.mode, "heat");
  assert.equal(root.dataset.face, "asked");
  await flush();
  await flush();
  assert.equal(root.dataset.mode, "hold");
  assert.equal(root.dataset.face, "unanswered");
  assert.match(root.querySelector("[role=status]")!.textContent!, /No answer/);
  press(slot(container, "climate-dial-retry"));
  assert.equal(root.dataset.mode, "heat");
  unmount();
});

test("climate dial: at rest it is the day, a change wakes it, and it goes back when the room is there", async () => {
  const target = signal(21);
  const room = signal(21);
  const { container, unmount } = render(() => (
    <ClimateDial
      label="Room"
      hasVeil={false}
      room={room()}
      time={12}
      value={target}
      plan={[
        { at: 7, value: 21 },
        { at: 23, value: 18 },
      ]}
    />
  ));
  const root = slot(container, "climate-dial")!;
  assert.equal(root.dataset.resting, "true");
  target.set(23);
  await flush();
  assert.equal(root.dataset.resting, undefined);
  assert.equal(root.dataset.mode, "heat");
  room.set(23);
  await flush();
  assert.equal(root.dataset.mode, "hold");
  assert.equal(root.dataset.resting, undefined);
  await later(1400);
  assert.equal(root.dataset.resting, "true");
  unmount();
});

test("blind control: buttons and keys ask, and say it once; the slats have their own keys", async () => {
  const [open, tilt] = [signal(0.4), signal(0.25)];
  const [ends, turns]: number[][] = [[], []];
  const { container, unmount } = render(() => (
    <BlindControl label="Blind" value={open} tilt={tilt} onChangeEnd={(v) => ends!.push(v)} onTiltChangeEnd={(v) => turns!.push(v)} />
  ));
  const input = slot(container, "blind-control-input")!;
  const hit = (key: string) => input.dispatchEvent(Object.assign(new Event("keydown", { bubbles: true, cancelable: true }), { key }));
  press(byText(container, "button", "Half"));
  assert.equal(open(), 0.5);
  hit("ArrowUp");
  assert.equal(open(), 0.6);
  hit("Home");
  assert.equal(open(), 0);
  await flush();
  assert.equal(input.getAttribute("aria-valuetext"), "Closed");
  assert.deepEqual(ends, [0.5, 0.6, 0]);
  hit("ArrowRight");
  hit("ArrowRight");
  assert.equal(tilt(), 0.75);
  assert.deepEqual(turns, [0.5, 0.75]);
  assert.equal(open(), 0);
  unmount();
});

test("blind control: without a motor of its own the blind is where the finger is, a button takes its time", async () => {
  const { container, unmount } = render(() => <BlindControl label="Blind" defaultValue={0.4} />);
  const scene = container.querySelector<HTMLElement>("[data-slot=blind-control-scene]")!;
  const pane = container.querySelector<HTMLElement>("[data-slot=blind-control-window]")!;
  const send = (target: EventTarget, type: string, y: number) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    target.dispatchEvent(Object.assign(event, { pointerId: 1, isPrimary: true, pointerType: "mouse", button: 0, buttons: 1, clientX: 50, clientY: y }));
  };
  send(pane, "pointerdown", 100);
  send(window, "pointermove", 94);
  send(window, "pointermove", 40);
  await flush();
  const time = () => scene.style.getPropertyValue("--blind-control-time");
  assert.ok(Number(scene.style.getPropertyValue("--blind-control-open")) > 0.6, scene.style.cssText);
  assert.equal(time(), "0ms");
  send(window, "pointerup", 40);
  press(byText(container, "[data-slot=blind-control-stop]", "Closed"));
  await flush();
  assert.ok(parseFloat(time()) > 500, time());
  unmount();
});

test("door lock: one press asks for another, the door opens when the lock says so and locks itself", async () => {
  const asks: boolean[] = [];
  const locked = signal(true);
  const wish = signal<boolean | undefined>(undefined);
  const { container, unmount } = render(() => (
    <DoorLock
      label="Door"
      relockAfter={1}
      value={() => locked()}
      asked={wish}
      onChange={(next) => {
        asks.push(next);
        wish.set(next);
      }}
    />
  ));
  const root = slot(container, "door-lock")!;
  const button = slot(container, "door-lock-button")!;
  press(button);
  assert.deepEqual(asks, []);
  await flush();
  assert.match(button.getAttribute("aria-label")!, /Press again/);
  press(button);
  assert.deepEqual(asks, [false]);
  assert.equal(root.dataset.state, "unlocking");
  locked.set(false);
  wish.set(undefined);
  await flush();
  assert.equal(root.dataset.state, "unlocked");
  await later(1100);
  assert.deepEqual(asks, [false, true]);
  assert.equal(root.dataset.state, "locking");
  unmount();
});
