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
const { TvRemote, TvRemoteRoot, TvRemoteShelves, useTvRemote, useTvRemoteScreen } = await import("../src/components/tv-remote/index.ts");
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
    <DeviceTile.Timer
      label={minutes() === null ? "Switch off after" : "Switches off soon"}
      options={[15, 60]}
      value={minutes()}
      onChange={(next) => minutes.set(next)}
    />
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
      <TvRemote.Controls />
      <TvRemote.Keys />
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

test("tv remote: a volume, a key and other films that come later", async () => {
  const film = (id: string) => ({ id, title: `Film ${id}`, src: `/${id}.jpg` });
  const volume = signal<number | undefined>(undefined);
  const rows = signal([{ title: "Films", items: ["a", "b", "c"].map(film) }]);
  const { container, unmount } = render(() => (
    <>
      <TvRemote name="Bedroom" volume={volume()} onVolumeChange={(next) => volume.set(next)} />
      <TvRemote name="TV">
        <TvRemote.Shelves rows={rows()} defaultFocused={{ row: 0, column: 1 }} />
      </TvRemote>
    </>
  ));
  const focused = () => [...container.querySelectorAll<HTMLElement>("[data-focused]")];
  const [before] = focused();
  const picture = before!.querySelector("img");
  volume.set(0.4);
  await flush();
  assert.equal(container.querySelector<HTMLInputElement>("[data-tv-input]")?.value, "40");
  rows.set([{ title: "Films", items: ["n", "a", "b", "c"].map(film) }]);
  await flush();
  assert.equal(focused().length, 1);
  assert.equal(focused()[0]!.querySelector("img")!.getAttribute("src"), "/b.jpg");
  assert.ok(focused()[0]!.querySelector("img") === picture, "its picture is not loaded again");
  rows.set([{ title: "Films", items: ["n"].map(film) }]);
  await flush();
  assert.equal(focused()[0]?.querySelector("img")!.getAttribute("src"), "/n.jpg");
  unmount();
});

test("tv remote: keys of the app, its own bar, and actions from elsewhere", async () => {
  const sent: unknown[] = [];
  const [volume, isMuted, isOn, hasPad] = [signal(0.3), signal(false), signal(true), signal(true)];
  let root: HTMLElement | undefined;
  const Deep = () => {
    const remote = useTvRemote();
    return <em data-t="deep">{`${remote.volumeText()} ${remote.isPlaying()} ${remote.asked()} ${remote.isUnanswered()}`}</em>;
  };
  const { container, unmount } = render(() => (
    <TvRemote
      ref={(element: HTMLElement) => (root = element)}
      name="TV"
      value={isOn()}
      volume={volume()}
      formatVolume={(share) => `${share * 50} of 50`}
      isMuted={isMuted()}
      onMove={(...each) => sent.push(each)}
      onBack={() => sent.push("back")}
      onHome={() => sent.push("home")}
      onSelect={() => sent.push("ok")}
      onMutedChange={(next) => isMuted.set(next)}
      onVolumeChange={(next) => volume.set(next)}
    >
      {(remote) => (
        <>
          <Deep />
          {hasPad() ? (
            <TvRemote.Pad>
              <TvRemote.Knob>
                <b>Go</b>
              </TvRemote.Knob>
              <TvRemote.Arrow direction="up">Higher</TvRemote.Arrow>
            </TvRemote.Pad>
          ) : null}
          <TvRemote.Volume>{(bar) => <b data-t="bar">{`${bar.volumeText()}!`}</b>}</TvRemote.Volume>
          <TvRemote.Keys>
            <TvRemote.BackKey onClick={(event) => event.preventDefault()} />
            <TvRemote.HomeKey>H</TvRemote.HomeKey>
            <TvRemote.Key label="Source" data-t="source" onClick={() => sent.push("source")} />
          </TvRemote.Keys>
          <button data-t="quiet" onClick={() => remote.setVolume(0.1)} />
          <button data-t="mute" onClick={() => remote.toggleMute()} />
          <button data-t="twice" onClick={() => remote.move("left", 2)} />
        </>
      )}
    </TvRemote>
  ));
  const at = (name: string) => container.querySelector<HTMLElement>(`[data-t=${name}]`)!;
  const label = (name: string) => container.querySelector<HTMLElement>(`[aria-label=${name}]`)!;
  assert.equal(root, container.querySelector("[data-slot=tv-remote]"));
  assert.equal(at("bar").textContent, "15 of 50!");
  assert.equal(at("deep").textContent, "15 of 50 false undefined false");
  assert.equal(container.querySelector("[data-tv-input]")!.getAttribute("aria-valuetext"), "15 of 50");
  assert.equal(container.querySelectorAll("[data-tv-knob] b, .tv-remote__percent").length, 1);
  assert.equal(label("Up").textContent, "Higher");
  for (const each of [label("Up"), label("Back"), label("Home"), at("source"), at("twice")]) press(each);
  assert.deepEqual(sent.splice(0), [["up", 1], "home", "source", ["left", 2]]);
  press(at("mute"));
  await flush();
  assert.equal(at("bar").textContent, "Muted!");
  press(at("quiet"));
  await flush();
  assert.deepEqual([volume(), isMuted(), at("bar").textContent], [0.1, false, "5 of 50!"]);
  // The pad goes and a new one comes: it takes the keys.
  hasPad.set(false);
  await flush();
  hasPad.set(true);
  await flush();
  container.querySelector("[data-tv-pad]")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  assert.deepEqual(sent.splice(0), ["ok"]);
  isOn.set(false);
  await flush();
  for (const each of [label("Home"), at("source"), at("twice"), at("quiet"), at("mute")]) press(each);
  assert.deepEqual([sent, volume(), isMuted()], [[], 0.1, false]);
  assert.throws(() => render(() => <TvRemote.HomeKey />), /TvRemote\.Key outside TvRemote|TvRemote\.HomeKey outside TvRemote/);
  unmount();
});

test("tv remote: a screen of the app follows the remote until it leaves; a shelf with own films", async () => {
  const log: unknown[] = [];
  const isMenu = signal(false);
  const isPlaying = signal(false);
  const Menu = () => {
    useTvRemoteScreen({ move: (direction) => log.push(`menu ${direction}`), select: () => true, back: () => isMenu.set(false) });
    return <i data-t="menu" />;
  };
  const rows = [
    {
      title: "Films",
      items: [
        { id: "a", title: "Film a", src: "/a.jpg", left: 12 },
        { id: "b", title: "Film b", src: "/b.jpg", left: 0 },
      ],
    },
  ];
  const { container, unmount } = render(() => (
    <TvRemote name="TV" isPlaying={isPlaying()} onPlayPause={(next) => isPlaying.set(next)}>
      <TvRemote.Screen>
        <TvRemote.Shelves rows={rows} onOpenChange={(isOpen, film) => log.push(`${isOpen} ${film.left}`)}>
          <TvRemote.Rows<(typeof rows)[0]["items"][0]>>
            {(row) => (
              <TvRemote.Shelf row={row()}>
                {(film) => (
                  <TvRemote.Item item={film()} class="mine">
                    {(state) => (
                      <>
                        {state.defaultChildren()}
                        <b>{`${state.item().left} min ${state.isFocused()}`}</b>
                      </>
                    )}
                  </TvRemote.Item>
                )}
              </TvRemote.Shelf>
            )}
          </TvRemote.Rows>
          <TvRemote.Opened>{(screen) => <h2>{screen.item()?.title}</h2>}</TvRemote.Opened>
        </TvRemote.Shelves>
        {isMenu() ? <Menu /> : null}
      </TvRemote.Screen>
      <TvRemote.Pad />
    </TvRemote>
  ));
  const key = async (name: string) => {
    container.querySelector("[data-tv-pad]")!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
    await flush();
  };
  const notes = () => [...container.querySelectorAll(".mine b")].map((each) => each.textContent);
  assert.deepEqual(notes(), ["12 min true", "0 min false"]);
  assert.equal(container.querySelectorAll(".mine img").length, 2);
  await key("ArrowRight");
  assert.deepEqual(notes(), ["12 min false", "0 min true"]);
  assert.equal(container.querySelector("h2")!.textContent, "Film b");
  isMenu.set(true);
  await flush();
  await key("ArrowLeft");
  await key("Enter");
  assert.deepEqual([log.splice(0), isPlaying(), notes()[1]], [["menu left"], false, "0 min true"]);
  await key("Escape");
  assert.equal(container.querySelector("[data-t=menu]"), null);
  await key("ArrowLeft");
  await key("Enter");
  assert.deepEqual([log, notes()[0]], [["true 12"], "12 min true"]);
  unmount();
});
