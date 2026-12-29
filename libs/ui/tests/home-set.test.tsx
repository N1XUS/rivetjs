// DOM suite of the smart home set on happy-dom: who holds the value, what is asked, what is called back. Drawing, turning and dragging run
// in Chromium (cdk `home-plan`, `color-area`, `door-lock` and `blind-control` `.browser.test.tsx`, and the examples of the docs on resumed pages).
import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { installDom } from "./install-dom.ts";

// The gestures read styles and frames, which Node does not have.
import type { SceneStepState } from "@rivetjs/cdk/device";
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
const { SceneButton, SceneButtonRoot, SceneButtonStatus, useSceneButton } = await import("../src/components/scene-button/index.ts");
const { LightTile, LightTileRoot } = await import("../src/components/light-tile/index.ts");
const { BlindControl, BlindControlRoot } = await import("../src/components/blind-control/index.ts");
const { ClimateDial, ClimateDialRoot, useClimateDial } = await import("../src/components/climate-dial/index.ts");
const { DoorLock, DoorLockRoot, useDoorLock } = await import("../src/components/door-lock/index.ts");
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

test("climate dial: a plan that comes later finds the clock, and the ring becomes the day", async () => {
  const plan = signal<{ at: number; value: number }[]>([]);
  const { container, unmount } = render(() => <ClimateDial label="Room" hasVeil={false} room={21} value={21} plan={plan()} />);
  const root = slot(container, "climate-dial")!;
  await flush();
  assert.equal(root.dataset.resting, undefined);
  plan.set([
    { at: 7, value: 21 },
    { at: 23, value: 18 },
  ]);
  await flush();
  assert.equal(root.dataset.resting, "true");
  assert.equal(root.querySelectorAll("[data-now]").length, 1);
  unmount();
});

test("climate dial: a layout of the app, with its own step, sign and words, also deep inside", async () => {
  const target = signal(21);
  const [ends, order]: [number[], string[]] = [[], []];
  const lost = signal(false);
  const isLocked = signal(false);
  let root: HTMLElement | undefined;
  const Deep = () => {
    const climate = useClimateDial();
    return <em data-t="deep">{`${climate.mode()} ${climate.format(climate.wanted())}`}</em>;
  };
  const { container, unmount } = render(() => (
    <ClimateDial
      ref={(element: HTMLElement) => (root = element)}
      aria-label="Heat pump"
      label="Room"
      room={21}
      value={target}
      isDisabled={isLocked()}
      isUnanswered={lost()}
      formatDegrees={(value) => `${value.toFixed(1)}\u202f°C`}
      onChangeEnd={(value) => ends.push(value)}
      onRetry={() => order.push("retry")}
    >
      {(climate) => (
        <>
          <button data-t="boost" onClick={() => climate.step(2)}>
            Boost
          </button>
          <button data-t="too-far" onClick={() => climate.set(99)}>
            Sauna
          </button>
          <ClimateDial.Stepper aria-label="Steps">
            <ClimateDial.Status>
              <ClimateDial.StatusIcon>{(icon) => <b data-t="sign">{icon.mode()}</b>}</ClimateDial.StatusIcon>
              <span data-t="own">{climate.status()}</span>
            </ClimateDial.Status>
            <ClimateDial.IncrementButton aria-label="Warmer" />
          </ClimateDial.Stepper>
          <ClimateDial.RetryButton onClick={() => order.push("app")}>Once more</ClimateDial.RetryButton>
          <Deep />
        </>
      )}
    </ClimateDial>
  ));
  const at = (name: string) => container.querySelector<HTMLElement>(`[data-t=${name}]`)!;
  assert.equal(root, slot(container, "climate-dial"));
  assert.equal(root!.getAttribute("aria-label"), "Heat pump");
  assert.equal(slot(container, "radial-dial"), null);
  assert.equal(at("deep").textContent, "hold 21.0\u202f°C");
  press(at("boost"));
  await flush();
  assert.equal(target(), 22);
  assert.deepEqual(ends, [22]);
  assert.equal(at("sign").textContent, "heat");
  assert.equal(at("own").textContent, "Warming up");
  assert.equal(at("deep").textContent, "heat 22.0\u202f°C");
  assert.equal(container.querySelector("[role=status]")!.textContent, "Warming up");
  press(at("too-far"));
  assert.equal(target(), 30);
  assert.equal(slot(container, "climate-dial-retry"), null);
  lost.set(true);
  await flush();
  assert.equal(container.querySelectorAll("[role=status]").length, 1);
  assert.equal(container.querySelector("[role=status]")!.textContent, "No answer");
  press(slot(container, "climate-dial-retry"));
  assert.deepEqual(order, ["app", "retry"]);
  isLocked.set(true);
  await flush();
  press(at("boost"));
  assert.equal(target(), 30);
  assert.equal((slot(container, "climate-dial-retry") as HTMLButtonElement).disabled, true);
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

test("blind control: the buttons speak the language of the labels, also when it changes", async () => {
  const labels = signal({ open: "Offen", half: "Halb", closed: "Zu" });
  const { container, unmount } = render(() => <BlindControl label="Blind" labels={labels()} />);
  const names = () => [...container.querySelectorAll("[data-slot=blind-control-stop]")].map((one) => one.textContent);
  assert.deepEqual(names(), ["Offen", "Halb", "Zu"]);
  labels.set({ open: "Ouvert", half: "Moitié", closed: "Fermé" });
  await flush();
  assert.deepEqual(names(), ["Ouvert", "Moitié", "Fermé"]);
  unmount();
});

test("door lock: disabled it names only how the door is, or the reason of the app", async () => {
  const isOff = signal(true);
  const { container, unmount } = render(() => (
    <>
      <DoorLock label="Door" isDisabled={isOff()} />
      <DoorLock label="Cellar" isDisabled={isOff()} defaultValue={false} labels={{ disabled: "No key for this door" }} />
    </>
  ));
  const [door, cellar] = [...container.querySelectorAll<HTMLElement>("[data-slot=door-lock]")];
  const name = (root: HTMLElement) => slot(root, "door-lock-button")!.getAttribute("aria-label");
  const hint = (root: HTMLElement) => slot(root, "door-lock-hint")!.querySelector("[data-words]")!.getAttribute("data-words");
  assert.equal(name(door!), "Door: Locked");
  assert.equal(hint(door!), "");
  assert.equal(name(cellar!), "Cellar: Unlocked");
  assert.equal(hint(cellar!), "No key for this door");
  isOff.set(false);
  await flush();
  assert.equal(name(door!), "Door: Hold to unlock");
  assert.equal(hint(cellar!), "Tap to lock");
  unmount();
});

test("door lock: a garage with a sign and lines of the app; the button may come and go", async () => {
  const locked = signal(false);
  const [isOff, hasButton, lost] = [signal(false), signal(true), signal(false)];
  const log: unknown[] = [];
  let root: HTMLElement | undefined;
  const Deep = () => {
    const door = useDoorLock();
    return <em data-t="deep">{`${door.face()} ${door.seconds()} ${door.status()}`}</em>;
  };
  const { container, unmount } = render(() => (
    <DoorLock
      ref={(element: HTMLElement) => (root = element)}
      label="Garage"
      value={locked}
      isDisabled={isOff()}
      isUnanswered={lost()}
      relockAfter={1}
      onRetry={() => log.push("retry")}
      onChange={(next) => log.push(next)}
    >
      {(door) => (
        <>
          <Deep />
          {hasButton() ? (
            <DoorLock.Button aria-describedby="why" onClick={(event) => (log.push("app"), lost() && event.preventDefault())}>
              <DoorLock.Glyph>{(glyph) => <b data-t="sign">{glyph.face()}</b>}</DoorLock.Glyph>
            </DoorLock.Button>
          ) : null}
          <button data-t="shut" onClick={() => door.lock()}>
            Shut
          </button>
          <DoorLock.RetryButton>Again</DoorLock.RetryButton>
        </>
      )}
    </DoorLock>
  ));
  const at = (name: string) => container.querySelector<HTMLElement>(`[data-t=${name}]`)!;
  assert.equal(root, slot(container, "door-lock"));
  assert.equal(at("sign").textContent, "unlocked");
  assert.equal(slot(container, "door-lock-text"), null);
  assert.equal(container.querySelectorAll("[role=status]").length, 1);
  press(at("shut"));
  assert.equal(locked(), true);
  await flush();
  assert.equal(at("sign").textContent, "locked");
  press(at("shut"));
  assert.deepEqual(log.splice(0), [true]);
  // Without its button the time still runs, and a new one works.
  hasButton.set(false);
  locked.set(false);
  await flush();
  assert.match(at("deep").textContent!, /^unlocked 1/);
  await later(1100);
  assert.deepEqual(log.splice(0), [true]);
  assert.equal(locked(), true);
  hasButton.set(true);
  await flush();
  press(slot(container, "door-lock-button"));
  press(slot(container, "door-lock-button"));
  assert.deepEqual(log.splice(0), ["app", "app", false]);
  lost.set(true);
  await flush();
  press(slot(container, "door-lock-button"));
  assert.deepEqual(log.splice(0), ["app"]);
  press(slot(container, "door-lock-retry"));
  assert.deepEqual(log.splice(0), ["retry"]);
  isOff.set(true);
  await flush();
  press(at("shut"));
  press(slot(container, "door-lock-retry"));
  assert.deepEqual(log, []);
  assert.equal(locked(), false);
  unmount();
});

test("scene button: a dot for every device there is now, and an icon that is made once", async () => {
  const steps = signal<SceneStepState[]>(["done", "asked"]);
  let made = 0;
  const icon = () => {
    made++;
    return <svg />;
  };
  const { container, unmount } = render(() => (
    <SceneButton icon={icon()} steps={steps()}>
      Leave
    </SceneButton>
  ));
  const dots = () => [...container.querySelectorAll("i")];
  const [first] = dots();
  steps.set(["done", "done", "rest"]);
  await flush();
  assert.deepEqual(
    dots().map((dot) => dot.dataset.state),
    ["done", "done", "rest"],
  );
  assert.ok(dots()[0] === first);
  steps.set(["rest"]);
  await flush();
  assert.equal(dots().length, 1);
  assert.equal(made, 1);
  unmount();
});

test("scene button: own pieces in the button, an own line below it, and another try from it", async () => {
  vi.useFakeTimers();
  try {
    let isDown = true;
    const [lamp, blind] = [
      createDevice({ value: 0, send: async () => {} }),
      createDevice({ value: 1, send: () => (isDown ? Promise.reject(new Error("Down")) : Promise.resolve()) }),
    ];
    const set = createScenes({ night: { name: "Good night", steps: [sceneStep("Lamp", lamp, 1), sceneStep("Blind", blind, 0)] } });
    const Deep = () => {
      const scene = useSceneButton();
      return <em data-t="deep">{`${scene.done()} of ${scene.steps().length}`}</em>;
    };
    const { container, unmount } = render(() => (
      <>
        <SceneButton scene={set.scenes.night} icon={<svg />}>
          {(scene) => (
            <>
              <SceneButton.Label class="mine" />
              <Deep />
              <b data-t="on">{scene.isOn() ? "on" : "off"}</b>
            </>
          )}
        </SceneButton>
        <SceneButton.Status scenes={set} labels={{ retry: "Again" }}>
          {(status) => (
            <>
              <b data-t="line">{status.text() || "All well"}</b>
              <SceneButton.RetryButton />
            </>
          )}
        </SceneButton.Status>
      </>
    ));
    const at = (name: string) => container.querySelector<HTMLElement>(`[data-t=${name}]`)!.textContent;
    const button = slot(container, "scene-button")!;
    assert.equal(slot(container, "scene-button-label")!.textContent, "Good night");
    assert.equal(slot(container, "scene-button-icon"), null);
    assert.equal(slot(container, "scene-button-dots"), null);
    assert.equal(at("line"), "All well");
    press(button);
    await vi.advanceTimersByTimeAsync(400);
    assert.equal(at("on"), "on");
    assert.equal(at("deep"), "1 of 2");
    assert.equal(at("line"), "Blind didn’t answer");
    assert.match(container.querySelector("[role=status]")!.textContent!, /Blind didn’t answer/);
    isDown = false;
    assert.equal(slot(container, "scene-button-retry")!.textContent, "Again");
    press(slot(container, "scene-button-retry"));
    await vi.advanceTimersByTimeAsync(400);
    assert.equal(at("deep"), "2 of 2");
    assert.equal(slot(container, "scene-button-retry"), null);
    unmount();
  } finally {
    vi.useRealTimers();
  }
});

test("blind control: a window that is taken away and drawn again shows the blind of now and can be pulled", async () => {
  const isShown = signal(true);
  const open = signal(1);
  const tilt = signal(0);
  const { container, unmount } = render(() => (
    <BlindControl.Root label="Bedroom blind" tilt={tilt} value={open}>
      {isShown() ? <BlindControl.Scene /> : null}
    </BlindControl.Root>
  ));
  const pull = (by: number) => {
    const rail = container.querySelector<HTMLElement>("[data-blind-rail]")!;
    const send = (type: string, y: number) =>
      rail.dispatchEvent(
        new (page.PointerEvent as typeof PointerEvent)(type, { bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true, clientX: 0, clientY: y }),
      );
    send("pointerdown", 0);
    send("pointermove", by / 2);
    send("pointermove", by);
    send("pointerup", by);
  };
  pull(60);
  await flush();
  const before = open();
  assert.ok(before < 1, `the first window: ${before}`);
  tilt.set(0.75);
  open.set(0.5);
  await flush();
  isShown.set(false);
  await flush();
  isShown.set(true);
  await flush();
  const { style } = container.querySelector<HTMLElement>("[data-slot=blind-control-scene]")!;
  assert.equal(style.getPropertyValue("--blind-control-open"), "0.5000");
  assert.equal(style.getPropertyValue("--blind-control-tilt"), "0.7500");
  pull(60);
  await flush();
  assert.ok(open() < 0.5, `the second window: ${open()}`);
  unmount();
});

test("scene button: a second press on its way asks nobody again, the app hears of it", async () => {
  vi.useFakeTimers();
  try {
    let asked = 0;
    let heard = 0;
    const lamp = createDevice({ value: 0, send: () => (asked++, new Promise<void>((resolve) => setTimeout(resolve, 300))) });
    const set = createScenes({ movie: { name: "Movie night", steps: [sceneStep("Lamp", lamp, 0.3)] } });
    const { container, unmount } = render(() => (
      <SceneButton.Group aria-label="Scenes">
        <SceneButton scene={set.scenes.movie} onPress={() => heard++} />
      </SceneButton.Group>
    ));
    assert.equal(container.querySelector("[role=group]")!.getAttribute("data-slot"), "scene-button-group");
    const button = slot(container, "scene-button")!;
    press(button);
    await vi.advanceTimersByTimeAsync(100);
    press(button);
    await vi.advanceTimersByTimeAsync(600);
    assert.deepEqual([asked, heard], [1, 2]);
    unmount();
  } finally {
    vi.useRealTimers();
  }
});

test("scene button: disabled and on without an icon, its dots are hidden from screen readers", () => {
  const { container, unmount } = render(() => (
    <SceneButton isOn isDisabled steps={["done", "unanswered"]} class="mine">
      Leave
    </SceneButton>
  ));
  const button = slot(container, "scene-button")!;
  assert.equal(button.getAttribute("aria-pressed"), "true");
  assert.ok(button.hasAttribute("disabled"));
  assert.match(button.className, /scene-button.* mine/);
  assert.equal(slot(container, "scene-button-icon"), null);
  assert.equal(slot(container, "scene-button-label")!.textContent, "Leave");
  assert.equal(slot(container, "scene-button-dots")!.getAttribute("aria-hidden"), "true");
  assert.deepEqual(
    [...button.querySelectorAll("i")].map((dot) => dot.getAttribute("data-state")),
    ["done", "unanswered"],
  );
  unmount();
});
