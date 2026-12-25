// DOM suite of the device set on happy-dom: what is asked, what is called back, late and failed answers. Dragging, opening and the motion of
// both run in Chromium (cdk `sensor-tile` / `device-tile` / `energy-flow.browser.test.tsx`, and the examples of the docs on resumed pages).
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
// Texts change at once.
globalThis.matchMedia = ((media: string) => ({ media, matches: true })) as unknown as typeof matchMedia;

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { SensorTile, SensorTileRoot, SensorTileGroup } = await import("../src/components/sensor-tile/index.ts");
const { DeviceTile, DeviceTileRoot, DeviceTileGroup, DeviceTileHistory, DeviceTileTimer } = await import("../src/components/device-tile/index.ts");
const { EnergyFlow, EnergyFlowRoot } = await import("../src/components/energy-flow/index.ts");
const { CameraTile, CameraTileRoot } = await import("../src/components/camera-tile/index.ts");
const { RuleSentence, RuleSentenceRoot } = await import("../src/components/rule-sentence/index.ts");
const { TvRemote, TvRemoteRoot, TvRemoteShelves } = await import("../src/components/tv-remote/index.ts");
type SensorAlarm = import("../src/components/sensor-tile/index.ts").SensorAlarm;

const flush = () => new Promise((r) => setTimeout(r, 0));
const press = (element: Element | null | undefined) => {
  assert.ok(element, "nothing to press");
  (element as HTMLElement).click();
};
/** A promise that is settled from outside. */
const later = () => {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
};

test("device set: compound statics", () => {
  assert.equal(SensorTile.Root, SensorTileRoot);
  assert.equal(SensorTile.Group, SensorTileGroup);
  assert.equal(DeviceTile.Root, DeviceTileRoot);
  assert.equal(DeviceTile.Group, DeviceTileGroup);
  assert.equal(DeviceTile.History, DeviceTileHistory);
  assert.equal(DeviceTile.Timer, DeviceTileTimer);
  assert.equal(EnergyFlow.Root, EnergyFlowRoot);
  assert.equal(CameraTile.Root, CameraTileRoot);
  assert.equal(RuleSentence.Root, RuleSentenceRoot);
  assert.equal(TvRemote.Root, TvRemoteRoot);
  assert.equal(TvRemote.Shelves, TvRemoteShelves);
});

test("device tile: a press asks, changes nothing by itself, and shows how the answer came back", async () => {
  const value = signal(false);
  const asked: boolean[] = [];
  let answer = later();
  const { container, unmount } = render(() => (
    <DeviceTile
      name="Fan"
      value={value()}
      onChange={(next) => {
        asked.push(next);
        return answer.promise;
      }}
    />
  ));
  const tile = container.querySelector("[data-device-tile]")!;
  const power = container.querySelector("[role=switch]")!;
  press(power);
  await flush();
  assert.deepEqual(asked, [true]);
  assert.equal(tile.getAttribute("data-state"), "asked");
  assert.equal(power.getAttribute("aria-busy"), "true");
  assert.equal(power.getAttribute("aria-checked"), "true");
  answer.reject(new Error("no answer"));
  await flush();
  assert.equal(tile.getAttribute("data-state"), "unanswered");
  assert.equal(power.getAttribute("aria-checked"), "false");
  assert.match(container.querySelector("[role=status]")!.textContent!, /Fan\. No answer/);
  answer = later();
  press(power);
  await flush();
  assert.equal(tile.getAttribute("data-state"), "asked");
  value.set(true);
  answer.resolve();
  await flush();
  assert.equal(tile.getAttribute("data-state"), "on");
  assert.equal(container.querySelector("[role=status]")!.textContent, "");
  unmount();
});

test("device tile: a second press asks for the opposite, and the first answer does not count any more", async () => {
  const answers = [later(), later()];
  const asked: boolean[] = [];
  const { container, unmount } = render(() => (
    <DeviceTile
      name="Fan"
      value={false}
      onChange={(next) => {
        asked.push(next);
        return answers[asked.length - 1]!.promise;
      }}
    />
  ));
  const state = () => container.querySelector("[data-device-tile]")!.getAttribute("data-state");
  press(container.querySelector("[role=switch]"));
  press(container.querySelector("[role=switch]"));
  await flush();
  assert.deepEqual(asked, [true, false]);
  answers[0]!.reject(new Error("late"));
  await flush();
  assert.equal(state(), "off");
  answers[1]!.reject(new Error("no"));
  await flush();
  assert.equal(state(), "unanswered");
  unmount();
});

test("device tile: opens and closes, held by the app or by itself", async () => {
  const seen: boolean[] = [];
  const { container, unmount } = render(() => (
    <DeviceTile.Group>
      <DeviceTile name="TV" value={true} onOpenChange={(next) => seen.push(next)}>
        Details
      </DeviceTile>
      <DeviceTile isOpen={false} name="Fan" value={true} onOpenChange={(next) => seen.push(next)}>
        Details
      </DeviceTile>
    </DeviceTile.Group>
  ));
  const [tv, fan] = container.querySelectorAll("[data-device-tile]");
  press(tv!.querySelector("[data-device-expand]"));
  await flush();
  assert.ok(tv!.hasAttribute("data-open"));
  assert.equal(tv!.querySelector("[data-device-expand]")!.getAttribute("aria-expanded"), "true");
  press(tv!.querySelector("[data-device-close]"));
  await flush();
  assert.ok(!tv!.hasAttribute("data-open"));
  // The app says no.
  press(fan!.querySelector("[data-device-expand]"));
  await flush();
  assert.ok(!fan!.hasAttribute("data-open"));
  assert.deepEqual(seen, [true, false, true]);
  unmount();
});

test("device tile timer: one time, and none when it is pressed again", async () => {
  const minutes = signal<number | null>(null);
  const { container, unmount } = render(() => (
    <DeviceTile.Timer options={[15, 60]} value={minutes()} onChange={(next) => minutes.set(next)}>
      {minutes() === null ? "Switch off after" : "Switches off soon"}
    </DeviceTile.Timer>
  ));
  const chips = () => [...container.querySelectorAll("button")];
  press(chips()[1]);
  await flush();
  assert.equal(minutes(), 60);
  assert.deepEqual(
    chips().map((chip) => chip.getAttribute("aria-pressed")),
    ["false", "true"],
  );
  press(chips()[1]);
  await flush();
  assert.equal(minutes(), null);
  unmount();
});

test("sensor tile: an alarm asks once, says that nobody answered, and is over when the app says so", async () => {
  const alarm = signal<SensorAlarm | undefined>(undefined);
  let answer = later();
  let presses = 0;
  const { container, unmount } = render(() => (
    <SensorTile
      name="Sink"
      events={[]}
      labels={{ off: "Dry" }}
      now={86_400_000}
      note="Checked"
      alarm={alarm()}
      onAlarmAction={() => {
        presses++;
        return answer.promise;
      }}
    />
  ));
  const tile = container.querySelector("[data-sensor-tile]")!;
  const text = (name: string) => container.querySelector(`[data-sensor-${name}]`)!.textContent;
  const button = container.querySelector("button")!;
  assert.equal(text("value"), "Dry");
  assert.ok(button.hasAttribute("inert"));
  alarm.set({ kind: "water", title: "Water!", text: "Since 15:10", action: "Close the valve" });
  await flush();
  assert.equal(text("value"), "Water!");
  assert.ok(tile.hasAttribute("data-raised"));
  assert.ok(!button.hasAttribute("inert"));
  press(button);
  press(button);
  await flush();
  assert.equal(presses, 1);
  assert.equal(text("note"), "Asked, no answer yet");
  assert.equal(button.getAttribute("aria-disabled"), "true");
  answer.reject(new Error("no"));
  await flush();
  assert.equal(text("note"), "No answer");
  assert.equal(button.textContent, "Try again");
  answer = later();
  press(button);
  await flush();
  answer.resolve();
  alarm.set({ title: "Valve closed", isOver: true });
  await flush();
  assert.equal(text("value"), "Valve closed");
  assert.equal(tile.getAttribute("data-alarm"), "over");
  assert.ok(button.hasAttribute("inert"));
  alarm.set(undefined);
  await flush();
  assert.equal(text("value"), "Dry");
  assert.equal(text("note"), "Checked");
  assert.ok(!tile.hasAttribute("data-raised"));
  assert.equal(container.querySelector("[role=alert]")!.textContent, "");
  unmount();
});

test("sensor tile: a late answer to an old alarm says nothing about the next one", async () => {
  const alarm = signal<SensorAlarm | undefined>({ title: "Smoke!", action: "Silence" });
  const answer = later();
  const { container, unmount } = render(() => <SensorTile name="Hall" events={[]} now={86_400_000} alarm={alarm()} onAlarmAction={() => answer.promise} />);
  press(container.querySelector("button"));
  await flush();
  alarm.set(undefined);
  await flush();
  alarm.set({ title: "Smoke again!", text: "Now", action: "Silence" });
  await flush();
  answer.reject(new Error("late"));
  await flush();
  assert.equal(container.querySelector("[data-sensor-note]")!.textContent, "Now");
  unmount();
});

test("sensor tile: new values change words, line and marks", async () => {
  const value = signal(20);
  const { container, unmount } = render(() => (
    <SensorTile
      name="Bedroom"
      history={[
        { at: 0, value: 20 },
        { at: 100, value: value() },
      ]}
      now={100}
      span={100}
      limits={[{ value: 25, side: "above", level: "warning" }]}
      range={[10, 40]}
    />
  ));
  const path = () => container.querySelector("path")!.getAttribute("d");
  const before = path();
  assert.equal(container.querySelector("[data-sensor-note]")!.textContent, "Fine all day");
  value.set(30);
  await flush();
  assert.notEqual(path(), before);
  assert.equal(container.querySelector("[data-sensor-value]")!.textContent, "30");
  assert.equal(container.querySelector("[data-sensor-tile]")!.getAttribute("data-level"), "warning");
  assert.match(container.querySelector("[data-sensor-note]")!.textContent!, /^30 at /);
  unmount();
});

test("energy flow: new moments change the numbers, the sentence is yours", async () => {
  const home = signal(1);
  const { container, unmount } = render(() => (
    <EnergyFlow
      describe={(moment, flows) => `${moment.home} used, ${flows.gridHome} bought`}
      moments={[
        { at: 0, home: home() },
        { at: 86_400_000, home: home() },
      ]}
      now={43_200_000}
    />
  ));
  assert.equal(container.querySelector("[data-energy-text]")!.textContent, "1 used, 1 bought");
  home.set(3);
  await new Promise((r) => setTimeout(r, 900));
  assert.equal(container.querySelector("[data-energy-text]")!.textContent, "3 used, 3 bought");
  assert.equal(container.querySelector("[data-energy-place=home] [data-energy-value]")!.textContent, "3.0 kW");
  unmount();
});

const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 24, 13, 10);

test("camera tile: a cover that was asked is pale and hides nothing; without an answer the button says so and asks again", async () => {
  const isCovered = signal(false);
  const asked: boolean[] = [];
  let answer = later();
  const { container, unmount } = render(() => (
    <CameraTile
      name="Yard"
      now={NOW}
      src="/yard.jpg"
      cover={{ value: isCovered() }}
      coveredAt={NOW}
      onCoverChange={(next) => {
        asked.push(next);
        return answer.promise;
      }}
    />
  ));
  const root = container.querySelector("[data-camera-tile]")!;
  const picture = container.querySelector<HTMLElement>("[data-camera-picture]")!;
  const cover = container.querySelector("[data-camera-cover]")!;
  press(cover);
  await flush();
  assert.deepEqual(asked, [true]);
  assert.equal(root.getAttribute("data-covered"), "asked");
  assert.equal(cover.getAttribute("data-state"), "asked");
  assert.match(cover.textContent, /Covering/);
  assert.notEqual(picture.style.visibility, "hidden");
  answer.reject(new Error("stuck"));
  await flush();
  assert.equal(root.hasAttribute("data-covered"), false);
  assert.equal(cover.getAttribute("data-state"), "unanswered");
  assert.match(container.querySelector("[role=status]")!.textContent, /No answer/);
  answer = later();
  press(cover);
  isCovered.set(true);
  answer.resolve();
  await flush();
  await flush();
  assert.deepEqual(asked, [true, true]);
  assert.equal(root.getAttribute("data-covered"), "true");
  assert.equal(picture.style.visibility, "hidden");
  assert.equal(picture.inert, true);
  assert.match(container.querySelector("[data-camera-lid]")!.textContent, /Covered since 1:10/);
  unmount();
});

test("camera tile: no answer keeps the picture, retry fails late, a camera that is back is live", async () => {
  const isLost = signal(true);
  const answer = later();
  let tries = 0;
  const { container, unmount } = render(() => (
    <CameraTile
      name="Yard"
      now={NOW}
      src="/yard.jpg"
      isUnanswered={isLost()}
      answeredAt={NOW - HOUR}
      onRetry={() => {
        tries++;
        return answer.promise;
      }}
    />
  ));
  const tag = container.querySelector("[data-camera-tag]")!;
  const retry = container.querySelector<HTMLElement>(".camera-tile__retry")!;
  assert.match(tag.textContent, /No answer since 12:10/);
  assert.ok(container.querySelector("img[src='/yard.jpg']"));
  press(retry);
  await flush();
  assert.match(tag.textContent, /Asking again/);
  press(retry);
  assert.equal(tries, 1, "one question at a time");
  answer.reject(new Error("gone"));
  await flush();
  await flush();
  assert.match(tag.textContent, /Still no answer/);
  assert.equal(retry.getAttribute("data-failed"), "true");
  isLost.set(false);
  await flush();
  await flush();
  assert.equal(tag.textContent, "Live");
  assert.equal(retry.inert, true);
  unmount();
});

test("rule sentence: a choice is pale until it is saved, and the old word comes back when it was not", async () => {
  const value = signal("low");
  let answer = later();
  const asked: unknown[] = [];
  const { container, unmount } = render(() => (
    <RuleSentence
      name="Night"
      parts={["Keep it ", { slot: "level" }]}
      slots={[
        {
          id: "level",
          label: "Level",
          value: value(),
          options: [
            { value: "low", text: "cool" },
            { value: "high", text: "warm" },
          ],
        },
      ]}
      next="Tonight"
      onChange={(slot, next) => {
        asked.push([slot, next]);
        return answer.promise;
      }}
    />
  ));
  const slot = () => container.querySelector("[data-rule-slot]")!;
  const status = container.querySelector("[role=status]")!;
  press(slot());
  await flush();
  const options = container.querySelectorAll("[role=option]");
  assert.deepEqual(
    [...options].map((option) => [option.textContent, option.getAttribute("aria-selected")]),
    [
      ["cool", "true"],
      ["warm", "false"],
    ],
  );
  press(options[1]);
  await flush();
  await flush();
  assert.deepEqual(asked, [["level", "high"]]);
  assert.equal(slot().textContent, "warm");
  assert.equal(slot().getAttribute("aria-busy"), "true");
  assert.equal(container.querySelector("[role=listbox]"), null);
  answer.reject(new Error("no"));
  await flush();
  await flush();
  assert.equal(slot().textContent, "cool");
  assert.match(status.textContent, /Not saved/);
  answer = later();
  press(slot());
  await flush();
  press(container.querySelectorAll("[role=option]")[1]);
  value.set("high");
  answer.resolve();
  await flush();
  await flush();
  assert.equal(slot().textContent, "warm");
  assert.equal(slot().getAttribute("aria-busy"), null);
  assert.match(status.textContent, /Tonight/);
  unmount();
});

test("rule sentence: a condition can be added and taken away; a try-out that fails says so", async () => {
  const value = signal<string | null>(null);
  const { container, unmount } = render(() => (
    <RuleSentence
      parts={["Run", { slot: "if", before: " when " }]}
      slots={[
        { id: "if", label: "Condition", value: value(), addLabel: "Add a condition", noneText: "Always", options: [{ value: "rain", text: "it rains" }] },
      ]}
      onChange={(_slot, next) => {
        value.set(next);
      }}
      onTry={() => Promise.reject(new Error("offline"))}
    />
  ));
  const slot = () => container.querySelector("[data-rule-slot]")!;
  assert.equal(slot().getAttribute("aria-label"), "Add a condition");
  press(slot());
  await flush();
  assert.equal(container.querySelectorAll("[role=option]").length, 1, "nothing to take away yet");
  press(container.querySelector("[role=option]"));
  await flush();
  await flush();
  assert.match(container.querySelector(".rule-sentence__whole")!.textContent, /^Run when it rains$/);
  press(slot());
  await flush();
  press(container.querySelectorAll("[role=option]")[1]);
  await flush();
  await flush();
  assert.equal(value(), null);
  assert.equal(container.querySelector(".rule-sentence__whole")!.textContent, "Run");
  press(container.querySelector("[data-rule-try]"));
  await flush();
  await flush();
  assert.match(container.querySelector("[role=status]")!.textContent, /Could not try it/);
  unmount();
});

test("tv remote: keys go to the app and to the shelves; an opened film plays, pauses, and goes back", async () => {
  const sent: string[] = [];
  const isPlaying = signal(false);
  const items = ["a", "b", "c"].map((id) => ({ id, title: `Film ${id}`, src: `/${id}.jpg` }));
  const { container, unmount } = render(() => (
    <TvRemote
      name="TV"
      isPlaying={isPlaying()}
      onMove={(direction, steps) => sent.push(`${direction} ${steps}`)}
      onSelect={() => sent.push("ok")}
      onBack={() => sent.push("back")}
      onPlayPause={(next) => isPlaying.set(next)}
    >
      <TvRemote.Shelves
        rows={[{ title: "Films", items }]}
        onFocusedChange={(place, item) => sent.push(`at ${place.column} ${item.id}`)}
        onOpenChange={(isOpen, item) => {
          sent.push(`${isOpen ? "open" : "close"} ${item.id}`);
          isPlaying.set(isOpen);
        }}
      />
    </TvRemote>
  ));
  const pad = container.querySelector("[data-tv-pad]")!;
  const key = async (name: string) => {
    pad.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
    await flush();
  };
  await key("ArrowRight");
  await key("Enter");
  assert.deepEqual(sent, ["at 1 b", "right 1", "open b", "ok"]);
  assert.equal(container.querySelector("[data-tv-shelves]")!.getAttribute("data-open"), "");
  assert.ok(container.querySelector("[aria-label=Pause]"));
  await key("Enter");
  assert.equal(isPlaying(), false);
  assert.equal(container.querySelector("[data-tv-shelves]")!.getAttribute("data-open"), "");
  await key("ArrowRight");
  assert.equal(sent.filter((each) => each.startsWith("at")).length, 1, "nothing moves behind an open film");
  await key("Escape");
  assert.deepEqual(sent.slice(-2), ["close b", "back"]);
  unmount();
});

test("tv remote: power is asked, answers late or not at all, and a television that is off takes no key", async () => {
  const isOn = signal(true);
  const sent: string[] = [];
  let answer = later();
  const { container, unmount } = render(() => (
    <TvRemote
      name="TV"
      value={isOn()}
      volume={0.5}
      onVolumeChange={(next) => sent.push(String(next))}
      onMove={() => sent.push("move")}
      onPowerChange={() => answer.promise}
    />
  ));
  const power = container.querySelector("[data-power]")!;
  press(power);
  await flush();
  assert.equal(power.getAttribute("data-state"), "asked");
  answer.reject(new Error("asleep"));
  await flush();
  assert.equal(power.getAttribute("data-state"), "unanswered");
  assert.match(container.querySelector("[role=status]")!.textContent, /No answer/);
  answer = later();
  press(power);
  isOn.set(false);
  answer.resolve();
  await flush();
  assert.equal(power.getAttribute("data-state"), null);
  assert.equal(power.getAttribute("aria-label"), "Switch on");
  container.querySelector("[data-tv-pad]")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
  assert.deepEqual(sent, []);
  unmount();
});
