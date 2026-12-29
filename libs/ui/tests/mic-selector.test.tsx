// DOM-target suite: MicSelector in happy-dom with a pretend microphone: open, allow, pick, mute, every status text, meter.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const M = await import("../src/components/mic-selector/index.ts");
const { MicSelector, useMicSelector } = M;

const DEVICES = [
  { id: "built-in", label: "MacBook Pro Microphone", isDefault: true, kind: "built-in" as const, groupId: "1" },
  { id: "usb", label: "Yeti Nano", isDefault: false, kind: "external" as const, groupId: "2" },
];
const VOICE = () => ({ level: 0.5, bands: [0.5, 0.5, 0.5, 0.5, 0.5] as [number, number, number, number, number] });
const flush = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const W = window as unknown as { PointerEvent: typeof PointerEvent; MouseEvent: typeof MouseEvent };
function press(el: Element) {
  const o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, buttons: 1, width: 1, height: 1, isPrimary: true };
  el.dispatchEvent(new W.PointerEvent("pointerdown", o));
  el.dispatchEvent(new W.PointerEvent("pointerup", o));
  el.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
}
const q = (sel: string) => document.querySelector(sel) as HTMLElement | null;
const slot = (name: string) => q(`[data-slot="mic-selector-${name}"]`)!;
const options = () => [...document.querySelectorAll<HTMLElement>("[role=option]")];
const optionOf = (text: string) => options().find((o) => o.textContent!.includes(text))!;
const statusText = () => slot("status").querySelector("[role=status]")!.textContent!.trim();
const action = () => slot("status").querySelector("button");
const errorNamed = (name: string) => Object.assign(new Error(name), { name });
const stream = () => {
  const track = Object.assign(new EventTarget(), { stops: 0, stop: () => void track.stops++ });
  return Object.assign({ getTracks: () => [track], getAudioTracks: () => [track] } as unknown as MediaStream, { track });
};

let view: { unmount(): void } | undefined;
const show = (jsx: () => unknown) => (view = render(jsx as never) as never);
afterEach(async () => {
  view?.unmount();
  view = undefined;
  await flush();
});

test("exports: every part is on the compound and named", () => {
  for (const part of ["Root", "MuteButton", "Trigger", "Popover", "List", "Item", "LevelMeter", "Status", "Alert", "Value", "Indicator", "Footer"] as const)
    assert.equal(MicSelector[part], M[`MicSelector${part}`]);
});

test("opens a named dialog with the devices; picking one reports it, marks it and renames the trigger", async () => {
  const picked: unknown[] = [];
  show(() => <MicSelector devices={DEVICES} onDeviceChange={(id, device) => picked.push([id, device?.label])} />);
  press(slot("trigger"));
  await flush();
  assert.equal(slot("trigger").getAttribute("aria-expanded"), "true");
  assert.ok(q('[role=dialog][aria-label="Microphone"]'));
  assert.deepEqual(
    options().map((o) => o.querySelector('[data-slot="label"]')!.textContent),
    ["System default", "MacBook Pro Microphone", "Yeti Nano"],
  );
  press(optionOf("Yeti"));
  await flush();
  assert.deepEqual(picked, [["usb", "Yeti Nano"]]);
  assert.equal(optionOf("Yeti").getAttribute("aria-selected"), "true");
  assert.equal(slot("trigger").getAttribute("aria-label"), "Microphone: Yeti Nano");
  assert.ok(q("[role=dialog]"), "stays open: the level of the new device is worth a look");
});

test("getStream: allow, level, close stops the stream", async () => {
  const opened = stream();
  let asked = 0;
  show(() => <MicSelector getStream={() => (asked++, Promise.resolve(opened))} />);
  press(slot("trigger"));
  await flush();
  assert.equal(asked, 0);
  assert.match(statusText(), /Allow the microphone/);
  assert.equal(action()!.textContent, "Allow microphone");
  press(action()!);
  await flush();
  assert.equal(asked, 1);
  press(slot("trigger"));
  await flush(60);
  assert.equal(opened.track.stops, 1);
});

test("a refusal says how to allow it and offers another try", async () => {
  let answer: () => Promise<MediaStream> = () => Promise.reject(errorNamed("NotAllowedError"));
  const errors: unknown[] = [];
  show(() => <MicSelector defaultOpen getStream={() => answer()} onError={(error) => errors.push(error)} />);
  await flush();
  press(action()!);
  await flush();
  assert.match(statusText(), /site settings/);
  assert.equal(action()!.textContent, "Try again");
  assert.equal(errors.length, 1);
  answer = () => Promise.reject(errorNamed("NotReadableError"));
  press(action()!);
  await flush();
  assert.match(statusText(), /Another app/);
});

test("every status has words", async () => {
  const status = signal<"prompt" | "requesting" | "ready" | "denied" | "empty" | "unavailable" | "unsupported">("prompt");
  show(() => <MicSelector defaultOpen status={status()} voice={VOICE} />);
  await flush();
  for (const [value, words, button] of [
    ["requesting", /Choose Allow/, undefined],
    ["denied", /access is off/, "Try again"],
    ["empty", /No microphone found/, undefined],
    ["unavailable", /does not start/, "Try again"],
    ["unsupported", /HTTPS/, undefined],
  ] as const) {
    status.set(value);
    await flush();
    assert.match(statusText(), words);
    assert.equal(action()?.textContent, button);
    assert.equal(slot("level-meter").getAttribute("data-hidden"), "true");
  }
  status.set("ready");
  await flush();
  assert.equal(statusText(), "");
  assert.equal(slot("level-meter").getAttribute("data-hidden"), null);
});

test("an unplugged choice stays in the list by name", async () => {
  const devices = signal(DEVICES);
  show(() => <MicSelector defaultOpen devices={devices()} defaultDeviceId="usb" />);
  await flush();
  devices.set(DEVICES.slice(0, 1));
  await flush();
  assert.match(optionOf("Yeti Nano").textContent!, /Disconnected/);
  assert.match(statusText(), /Yeti Nano is not connected/);
  assert.equal(slot("trigger").getAttribute("aria-label"), "Microphone: Yeti Nano, disconnected");
});

test("mute: the button flips its name, the status offers the way back, a Signal follows", async () => {
  const muted = signal(false);
  show(() => <MicSelector devices={DEVICES} voice={VOICE} isMuted={muted} />);
  assert.equal(slot("mute-button").getAttribute("aria-label"), "Mute microphone");
  press(slot("mute-button"));
  await flush();
  assert.equal(muted(), true);
  assert.equal(slot("mute-button").getAttribute("aria-label"), "Unmute microphone");
  press(slot("trigger"));
  await flush();
  assert.match(statusText(), /You are muted/);
  press(action()!);
  await flush();
  assert.equal(muted(), false);
  assert.equal(statusText(), "");
});

test("the meter has a name, a range and sixteen segments", async () => {
  show(() => <MicSelector defaultOpen devices={DEVICES} voice={VOICE} />);
  await flush();
  const meter = q("[role=meter]")!;
  assert.deepEqual(
    ["aria-label", "aria-valuemin", "aria-valuemax"].map((name) => meter.getAttribute(name)),
    ["Input level", "0", "100"],
  );
  assert.equal(meter.querySelectorAll("[data-segment]").length, 16);
});

test("disabled: nothing opens, nothing mutes", async () => {
  show(() => <MicSelector isDisabled devices={DEVICES} />);
  press(slot("trigger"));
  press(slot("mute-button"));
  await flush();
  assert.equal(q("[role=dialog]") === null, true);
  assert.equal(q('[data-slot="mic-selector"]')!.getAttribute("data-muted") === null, true);
});

test("a part outside a MicSelector says so", () => {
  assert.throws(() => render(() => <MicSelector.Trigger />), /MicSelector\.Trigger outside MicSelector/);
});

test("the round button says that it is muted; labels are live", async () => {
  const labels = signal<{ microphone?: string }>({});
  const isMuted = signal(true);
  show(() => <MicSelector variant="icon" devices={DEVICES} isMuted={isMuted()} labels={labels()} />);
  assert.equal(slot("trigger").getAttribute("aria-label"), "Microphone: System default, muted");
  isMuted.set(false);
  labels.set({ microphone: "Мікрофон" });
  await flush();
  assert.equal(slot("trigger").getAttribute("aria-label"), "Мікрофон: System default");
});

test("one device with a badge, one with an own icon; name, note and check mark stay ours", async () => {
  show(() => (
    <MicSelector devices={DEVICES} defaultDeviceId="usb" defaultOpen>
      <MicSelector.Trigger />
      <MicSelector.Popover>
        <MicSelector.List>
          {(option) => (
            <MicSelector.Item option={option} icon={option.id === null ? null : undefined}>
              {(state) => (
                <>
                  {state.defaultChildren()}
                  {option.id === "usb" ? <b>{`${state.kind} 80%`}</b> : null}
                </>
              )}
            </MicSelector.Item>
          )}
        </MicSelector.List>
        <MicSelector.Footer class="mine">
          <MicSelector.Status />
        </MicSelector.Footer>
      </MicSelector.Popover>
    </MicSelector>
  ));
  await flush();
  assert.equal(options().length, 3);
  assert.equal(optionOf("Yeti Nano").querySelector("b")!.textContent, "external 80%");
  assert.equal(options()[1]!.querySelector("b") === null, true);
  assert.equal(optionOf("Yeti Nano").getAttribute("aria-selected"), "true");
  assert.equal(optionOf("System default").querySelector(".mic-selector__item-icon") === null, true);
  assert.ok(options()[1]!.querySelector("svg.mic-selector__item-icon"));
  assert.ok(q(".mic-selector__foot.mine"));
});

test("own trigger text beside our alert and arrow; the state follows", async () => {
  const devices = signal(DEVICES);
  show(() => (
    <MicSelector devices={devices()} defaultDeviceId="usb">
      <MicSelector.Trigger>
        {(state) => (
          <>
            <MicSelector.Alert />
            <i>{`Mic ${state.name()} ${state.isDisconnected()}`}</i>
            <MicSelector.Indicator />
          </>
        )}
      </MicSelector.Trigger>
    </MicSelector>
  ));
  assert.equal(slot("trigger").textContent, "Mic Yeti Nano false");
  assert.equal(slot("trigger").querySelector(".mic-selector__alert-icon") === null, true);
  devices.set(DEVICES.slice(0, 1));
  await flush();
  assert.match(slot("trigger").textContent!, /true$/);
  assert.ok(slot("trigger").querySelector(".mic-selector__alert-icon"));
  assert.ok(slot("trigger").querySelector(".mic-selector__indicator"));
});

test("own status: a link beside our text, one live region, the press still helps", async () => {
  const muted = signal(true);
  show(() => (
    <MicSelector defaultOpen devices={DEVICES} voice={VOICE} isMuted={muted}>
      <MicSelector.Popover>
        <MicSelector.List />
        <MicSelector.Status>
          {(state) => (
            <>
              {state.defaultChildren()}
              <a href="/help">Help</a>
              <button type="button" id="own" onClick={() => state.press()}>
                {state.action()}
              </button>
            </>
          )}
        </MicSelector.Status>
      </MicSelector.Popover>
    </MicSelector>
  ));
  await flush();
  assert.equal(slot("status").getAttribute("role"), "status");
  assert.equal(slot("status").querySelector("[role=status]") === null, true);
  assert.match(slot("status").textContent!, /You are muted.*Help/);
  document.getElementById("own")!.click();
  await flush();
  assert.equal(muted(), false);
});

test("useMicSelector: a component of the app reads and acts; outside it says so", async () => {
  const Own = () => {
    const mic = useMicSelector();
    return (
      <button type="button" id="own" onClick={() => (mic.select("usb"), mic.toggleMuted(), mic.setOpen(true))}>
        {`${mic.selected().device?.label} ${mic.options().length} ${mic.isMuted()} ${mic.status()}`}
      </button>
    );
  };
  show(() => (
    <MicSelector devices={DEVICES}>
      <Own />
      <MicSelector.Popover />
    </MicSelector>
  ));
  const own = document.getElementById("own")!;
  assert.equal(own.textContent, "MacBook Pro Microphone 3 false ready");
  own.click();
  await flush();
  assert.equal(own.textContent, "Yeti Nano 3 true ready");
  assert.ok(q("[role=dialog]"));
  assert.throws(() => render(() => <Own />), /useMicSelector outside MicSelector/);
});

test("words are said as they are written; a disabled selector keeps its parts disabled", async () => {
  show(() => (
    <MicSelector variant="icon" isDisabled devices={DEVICES} isMuted labels={{ mutedState: "Stumm" }}>
      <MicSelector.Trigger isDisabled={false} />
    </MicSelector>
  ));
  assert.equal(slot("trigger").getAttribute("aria-label"), "Microphone: System default, Stumm");
  assert.equal((slot("trigger") as HTMLButtonElement).disabled, true);
});
