// DOM suite of the parts of `DeviceTile` on happy-dom: what the app draws itself, what it leaves out, and data that changes later.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
// Texts change at once.
globalThis.matchMedia = ((media: string) => ({ media, matches: true })) as unknown as typeof matchMedia;

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { DeviceTile, useDeviceTile } = await import("../src/components/device-tile/index.ts");

const flush = () => new Promise((r) => setTimeout(r, 0));
const press = (element: Element | null | undefined) => {
  assert.ok(element, "nothing to press");
  (element as HTMLElement).click();
};

test("device tile: a layout of the app, with its own button in place of the switch and a badge beside our pieces", async () => {
  const value = signal(false);
  const asked: boolean[] = [];
  const { container, unmount } = render(() => (
    <DeviceTile
      name="Robot"
      icon={<i id="ours" />}
      value={value()}
      status={value() ? "Cleaning" : "Charged"}
      onChange={(next) => {
        asked.push(next);
        value.set(next);
      }}
    >
      {(tile) => (
        <>
          <DeviceTile.Icon>
            <b id="mine" />
          </DeviceTile.Icon>
          <DeviceTile.Name class="own-name" />
          <DeviceTile.Status>{() => <em>{tile.status()}!</em>}</DeviceTile.Status>
          <DeviceTile.Extra class="own-place">
            <button id="start" onClick={() => tile.toggle()}>
              {tile.value() ? "Stop" : "Start"}
            </button>
          </DeviceTile.Extra>
        </>
      )}
    </DeviceTile>
  ));
  const find = (selector: string) => container.querySelector(selector);
  assert.equal(find("[role=switch]"), null);
  assert.equal(find("#ours"), null, "our icon is not made");
  assert.ok(find("[data-device-icon-face] > #mine"));
  assert.equal(find(".own-name")!.className, "device-tile__name own-name");
  assert.equal(find("[data-device-status]")!.textContent, "Charged!");
  const status = find("em");
  press(find("#start"));
  await flush();
  assert.deepEqual(asked, [true]);
  assert.equal(find("[data-device-status]")!.textContent, "Cleaning!");
  assert.equal(find("#start")!.textContent, "Stop");
  assert.ok(find("em") === status, "the words were made again");
  assert.equal(find("[data-device-tile]")!.getAttribute("data-state"), "on");
  unmount();
});

test("device tile: a component deep inside knows the device, switches, retries and closes it", async () => {
  const answers = [Promise.reject(new Error("no")), Promise.resolve()];
  const Deep = () => {
    const tile = useDeviceTile();
    return (
      <>
        <output>{`${tile.state()} ${tile.isUnanswered() ? "lost" : "fine"} ${tile.isOpen() ? "open" : "shut"}`}</output>
        <button id="again" onClick={() => tile.toggle()} />
        <button id="done" onClick={() => tile.close()} />
      </>
    );
  };
  const { container, unmount } = render(() => (
    <DeviceTile.Group>
      <DeviceTile name="Fan" value={false} onChange={() => answers.shift()}>
        <Deep />
      </DeviceTile>
    </DeviceTile.Group>
  ));
  const find = (selector: string) => container.querySelector(selector);
  const says = () => find("output")!.textContent;
  press(find("[role=switch]"));
  await flush();
  assert.equal(says(), "unanswered lost shut");
  press(find("[data-device-expand]"));
  await flush();
  assert.equal(says(), "unanswered lost open");
  press(find("#again"));
  await flush();
  assert.equal(says(), "off fine open");
  press(find("#done"));
  await flush();
  assert.equal(says(), "off fine shut");
  unmount();
  assert.throws(() => render(() => <Deep />), /useDeviceTile outside DeviceTile/);
});

test("device tile: in a layout the details may come later and go again", async () => {
  const has = signal(false);
  const { container, unmount } = render(() => (
    <DeviceTile.Group>
      <DeviceTile name="TV" value={true} detail="0.3 kWh">
        {(tile) => (
          <>
            {has() ? <DeviceTile.OpenButton /> : null}
            {tile.defaultChildren()}
            {has() ? (
              <>
                <DeviceTile.CloseButton />
                <DeviceTile.Panel>
                  <p id="details">Details</p>
                </DeviceTile.Panel>
              </>
            ) : null}
          </>
        )}
      </DeviceTile>
    </DeviceTile.Group>
  ));
  const find = (selector: string) => container.querySelector(selector);
  assert.equal(find("[data-device-expand]"), null);
  assert.ok(find("[role=switch]"));
  has.set(true);
  await flush();
  press(find("[data-device-expand]"));
  await flush();
  assert.ok(find("[data-device-tile]")!.hasAttribute("data-open"));
  assert.ok(find("[data-device-panel] > #details"));
  assert.equal(find(".device-tile__detail"), null, "Detail is a part: not there unless written");
  press(find("[data-device-close]"));
  await flush();
  assert.ok(!find("[data-device-tile]")!.hasAttribute("data-open"));
  unmount();
});

test("device tile: the app hears a press first and may keep ours from it; disabled stops every way", async () => {
  const asked: boolean[] = [];
  const opened: boolean[] = [];
  const isDisabled = signal(false);
  const refuses = signal(true);
  let tile!: ReturnType<typeof useDeviceTile>;
  const { container, unmount } = render(() => (
    <DeviceTile.Group>
      <DeviceTile name="Heater" value={false} isDisabled={isDisabled()} onChange={(next) => void asked.push(next)} onOpenChange={(next) => opened.push(next)}>
        {(state) => {
          tile = state;
          return (
            <>
              <DeviceTile.OpenButton disabled={false} />
              <DeviceTile.Switch disabled={false} onClick={(event) => refuses() && event.preventDefault()} />
            </>
          );
        }}
      </DeviceTile>
    </DeviceTile.Group>
  ));
  const power = container.querySelector("[role=switch]") as HTMLButtonElement;
  press(power);
  assert.deepEqual(asked, []);
  refuses.set(false);
  press(power);
  assert.deepEqual(asked, [true]);
  isDisabled.set(true);
  await flush();
  assert.ok(power.disabled);
  assert.ok((container.querySelector("[data-device-expand]") as HTMLButtonElement).disabled);
  tile.toggle();
  tile.open();
  await flush();
  assert.deepEqual(asked, [true]);
  assert.deepEqual(opened, []);
  unmount();
});

test("device tile: ref and handlers of the app reach the tile, Escape can be kept", async () => {
  let element: HTMLElement | undefined;
  let keeps = true;
  const { container, unmount } = render(() => (
    <DeviceTile.Group>
      <DeviceTile defaultOpen name="TV" value={true} ref={(node: HTMLElement) => void (element = node)} onKeyDown={(event) => keeps && event.preventDefault()}>
        Details
      </DeviceTile>
    </DeviceTile.Group>
  ));
  const root = container.querySelector("[data-device-tile]") as HTMLElement;
  assert.ok(element === root);
  const escape = () => root.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  escape();
  await flush();
  assert.ok(root.hasAttribute("data-open"));
  keeps = false;
  escape();
  await flush();
  assert.ok(!root.hasAttribute("data-open"));
  unmount();
});

test("device tile history: a new value moves its bar, it does not draw all of them again", async () => {
  const values = signal([1, 2, 4]);
  const { container, unmount } = render(() => <DeviceTile.History aria-label="Power" values={values()} labels={["0", "Now"]} />);
  const bars = [...container.querySelectorAll("i")];
  values.set([2, 2, 4]);
  await flush();
  const next = [...container.querySelectorAll("i")];
  assert.equal(next.length, 3);
  assert.ok(
    next.every((bar, i) => bar === bars[i]),
    "other bars",
  );
  assert.equal((next[0] as HTMLElement).style.height, "50%");
  unmount();
});

test("device tile timer: another list of times keeps the buttons that are in both", async () => {
  const options = signal([15, 30]);
  const { container, unmount } = render(() => <DeviceTile.Timer label="Switch off after" options={options()} value={null} />);
  const [first] = container.querySelectorAll("button");
  options.set([15, 60]);
  await flush();
  const next = [...container.querySelectorAll("button")];
  assert.deepEqual(
    next.map((button) => button.textContent),
    ["15 min", "1 hr"],
  );
  assert.ok(next[0] === first, "made again");
  unmount();
});

test("device tile timer: each time can be drawn by the app and still chooses", async () => {
  const minutes = signal<number | null>(null);
  const { container, unmount } = render(() => (
    <DeviceTile.Timer label="Switch off after" options={[15, 60]} value={minutes()} onChange={(next) => minutes.set(next)}>
      {(option) => (
        <DeviceTile.TimerOption minutes={option()}>
          {(state) => (
            <>
              {state.defaultChildren()}
              <small>{state.isChosen() ? "chosen" : `${state.minutes() / 60} kWh`}</small>
            </>
          )}
        </DeviceTile.TimerOption>
      )}
    </DeviceTile.Timer>
  ));
  const buttons = [...container.querySelectorAll("button")];
  assert.deepEqual(
    buttons.map((button) => button.textContent),
    ["15 min0.25 kWh", "1 hr1 kWh"],
  );
  assert.equal(container.querySelector("[role=group]")!.getAttribute("aria-label"), "Switch off after");
  press(buttons[1]);
  await flush();
  assert.equal(minutes(), 60);
  assert.equal(buttons[1]!.textContent, "1 hrchosen");
  assert.equal(buttons[1]!.getAttribute("aria-pressed"), "true");
  press(buttons[1]);
  await flush();
  assert.equal(minutes(), null);
  unmount();
});
