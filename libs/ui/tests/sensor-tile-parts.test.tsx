// DOM suite of the parts of `SensorTile` on happy-dom: what the app draws itself, what it leaves out, and data that changes later.
// Dragging and the motion of an alarm run in Chromium (cdk `sensor-tile.browser.test.tsx`).
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
// Texts change at once.
globalThis.matchMedia = ((media: string) => ({ media, matches: true })) as unknown as typeof matchMedia;

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { SensorTile, useSensorTile } = await import("../src/components/sensor-tile/index.ts");

const flush = () => new Promise((r) => setTimeout(r, 0));
const HOUR = 3_600_000;
const press = (element: Element | null | undefined) => {
  assert.ok(element, "nothing to press");
  (element as HTMLElement).click();
};

test("sensor tile: a new report moves the marks, it does not make them again", async () => {
  const events = signal([{ from: 2 * HOUR, to: 2.4 * HOUR }]);
  const { container, unmount } = render(() => <SensorTile name="Door" events={events()} now={24 * HOUR} />);
  const marks = [...container.querySelectorAll<HTMLElement>("[data-sensor-marks] > i")];
  assert.equal(marks.length, 48);
  events.set([...events(), { from: 20 * HOUR, to: 20.4 * HOUR }]);
  await flush();
  const after = [...container.querySelectorAll<HTMLElement>("[data-sensor-marks] > i")];
  assert.ok(after.every((mark, i) => mark === marks[i]));
  assert.ok(after[40]!.hasAttribute("data-on"));
  unmount();
});

test("sensor tile: without `now` it ends at its last point", () => {
  const { container, unmount } = render(() => (
    <SensorTile
      name="Bedroom"
      history={[
        { at: 40 * HOUR, value: 20 },
        { at: 50 * HOUR, value: 31 },
      ]}
      limits={[{ value: 25, side: "above", level: "warning" }]}
    />
  ));
  assert.equal(container.querySelector("[data-sensor-value]")!.textContent, "31");
  assert.match(container.querySelector("[data-sensor-note]")!.textContent!, /^31 at /);
  unmount();
});

test("sensor tile: own words with our value in them follow the sensor, ours stay where they were", async () => {
  const value = signal(20);
  const history = [{ at: 0, value: 10 }];
  const Battery = () => {
    const tile = useSensorTile();
    return <i id="battery">{tile.level() ?? "ok"}</i>;
  };
  const { container, unmount } = render(() => (
    <SensorTile name="Bedroom" history={history} value={value()} now={24 * HOUR} limits={[{ value: 25, side: "above", level: "warning", text: "warm" }]}>
      {(tile) => (
        <>
          <SensorTile.Plot />
          <SensorTile.Name class="own-name">{() => <b>{tile.at() / HOUR}</b>}</SensorTile.Name>
          <SensorTile.Value>
            {(state) => (
              <>
                {state.defaultChildren()}
                <small>°C</small>
              </>
            )}
          </SensorTile.Value>
          <SensorTile.Note>{() => <em>{tile.text()}</em>}</SensorTile.Note>
          <SensorTile.Extra class="own-place">
            <Battery />
          </SensorTile.Extra>
        </>
      )}
    </SensorTile>
  ));
  const find = (selector: string) => container.querySelector(selector);
  assert.equal(find("[data-sensor-action]"), null);
  assert.equal(find("[data-sensor-hours]"), null);
  assert.equal(find(".own-name")!.textContent, "24");
  assert.equal(find("[data-sensor-value]")!.textContent, "20°C");
  assert.ok(!find("[data-sensor-value]")!.hasAttribute("data-sensor-value-text"));
  assert.equal(find(".sensor-tile__text")!.textContent, "20");
  const small = find("small");
  value.set(30);
  await flush();
  assert.equal(find("[data-sensor-value]")!.textContent, "30°C");
  assert.equal(find("small"), small);
  assert.equal(find("em")!.textContent, "30");
  assert.equal(find("#battery")!.textContent, "warning");
  assert.equal(find("[data-sensor-tile]")!.getAttribute("data-level"), "warning");
  unmount();
});

test("sensor tile: pieces beside ours, a button of the alarm with an icon, and one that asks elsewhere", async () => {
  type Alarm = import("../src/components/sensor-tile/index.ts").SensorAlarm;
  const alarm = signal<Alarm | undefined>(undefined);
  let presses = 0;
  const { container, unmount } = render(() => (
    <SensorTile
      name="Sink"
      events={[]}
      now={24 * HOUR}
      alarm={alarm()}
      onAlarmAction={() => {
        presses++;
        return Promise.reject(new Error("no"));
      }}
    >
      {(tile) => (
        <>
          <SensorTile.Value />
          <SensorTile.Note />
          <SensorTile.Action onClick={(event) => presses === 1 && event.preventDefault()}>
            {(button) => (
              <>
                <i id="valve" />
                {button.defaultChildren()}
              </>
            )}
          </SensorTile.Action>
          <SensorTile.Extra>
            <button id="other" onClick={tile.act}>
              {tile.isUnanswered() ? "Again" : "Close"}
            </button>
          </SensorTile.Extra>
        </>
      )}
    </SensorTile>
  ));
  const action = container.querySelector<HTMLButtonElement>("[data-sensor-action]")!;
  assert.ok(action.hasAttribute("inert"));
  alarm.set({ title: "Water!", action: "Close the valve" });
  await flush();
  assert.equal(container.querySelector("[data-sensor-value]")!.textContent, "Water!");
  assert.equal(action.textContent, "Close the valve");
  press(action);
  await flush();
  assert.equal(presses, 1);
  assert.equal(action.textContent, "Try again");
  assert.ok(action.querySelector("#valve"));
  assert.equal(container.querySelector("#other")!.textContent, "Again");
  press(action);
  await flush();
  assert.equal(presses, 1, "refused by the app");
  press(container.querySelector("#other"));
  await flush();
  assert.equal(presses, 2);
  unmount();
});

test("sensor tile: a piece beside the default, and a part that comes later says what is true then", async () => {
  const isLater = signal(false);
  const value = signal(20);
  const { container, unmount } = render(() => (
    <>
      <SensorTile id="plain" name="A" events={[]} now={24 * HOUR}>
        <SensorTile.Extra>
          <i id="icon" />
        </SensorTile.Extra>
      </SensorTile>
      <SensorTile name="B" history={[{ at: 0, value: 1 }]} value={value()} now={24 * HOUR} class="b" style={{ color: "red" }}>
        {() => <>{isLater() ? <SensorTile.Value /> : null}</>}
      </SensorTile>
    </>
  ));
  const plain = [...container.querySelector("#plain")!.children].map((child) => child.getAttribute("data-slot"));
  assert.deepEqual(plain.slice(1, 9), [
    "sensor-tile-plot",
    "sensor-tile-hours",
    "sensor-tile-water",
    "sensor-tile-name",
    "sensor-tile-value",
    "sensor-tile-note",
    "sensor-tile-extra",
    "sensor-tile-action",
  ]);
  value.set(27);
  await flush();
  isLater.set(true);
  await flush();
  assert.equal(container.querySelector(".b [data-sensor-value]")!.textContent, "27");
  unmount();
  assert.throws(() => render(() => <SensorTile.Name />), /SensorTile.Name outside SensorTile/);
});
