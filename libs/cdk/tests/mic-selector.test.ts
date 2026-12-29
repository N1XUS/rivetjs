// `@rivetjs/cdk/mic-selector`: devices, permission, mute, the preview stream and the level meter.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installDom } from "./install-dom.ts";
import { deviceInfo, errorNamed, fakeStream, installFakeMicrophone } from "./fake-microphone.ts";

installDom();

const { createRoot, signal } = await import("@rivetjs/reactivity");
const mic = await import("../mic-selector/index.tsx");
type Props = NonNullable<Parameters<typeof mic.createMicSelectorState>[0]>;

const BUILT_IN = deviceInfo("built-in", "MacBook Pro Microphone (Built-in)");
const USB = deviceInfo("usb", "Yeti Nano");
const settle = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms));
const make = (props: Props = {}) => createRoot(() => mic.createMicSelectorState(props)).value;

test("mic selector: opening the list asks the browser for nothing, the button does", async () => {
  const fake = installFakeMicrophone([BUILT_IN, USB]);
  const statuses: string[] = [];
  const state = make({ onStatusChange: (status) => statuses.push(status) });
  mic.openMicList(state);
  await settle();
  assert.equal(fake.asked.length, 0);
  assert.equal(mic.micStatus(state), "prompt");
  mic.requestMicrophone(state);
  assert.equal(mic.micStatus(state), "requesting");
  await settle();
  assert.equal(mic.micStatus(state), "ready");
  assert.equal(mic.hasMicLevel(state), true);
  assert.deepEqual(statuses, ["requesting", "ready"]);
  assert.deepEqual(
    mic.micOptions(state).map((option) => [option.id, option.device?.label]),
    [
      [null, "MacBook Pro Microphone"],
      ["built-in", "MacBook Pro Microphone"],
      ["usb", "Yeti Nano"],
    ],
  );
  mic.closeMicList(state);
  assert.equal(fake.streams[0]!.track.stops, 1);
  assert.equal(mic.hasMicLevel(state), false);
});

test("mic selector: allowed before: the level is there as soon as the list opens", async () => {
  const fake = installFakeMicrophone();
  fake.permission = "granted";
  const state = make();
  mic.openMicList(state);
  await settle();
  assert.equal(mic.micStatus(state), "ready");
  assert.equal(fake.streams.length, 1);
  mic.disposeMicSelector(state);
  assert.equal(fake.streams[0]!.track.stops, 1);
  assert.equal(fake.watchers(), 0);
});

test("mic selector: a list the page opened by itself waits for a press", async () => {
  const fake = installFakeMicrophone();
  fake.permission = "granted";
  Object.defineProperty(navigator, "userActivation", { value: { isActive: false }, configurable: true });
  const state = make({ defaultOpen: true });
  mic.openMicList(state);
  await settle();
  assert.equal(fake.asked.length, 0);
  assert.equal(mic.micStatus(state), "prompt");
  mic.requestMicrophone(state);
  await settle();
  assert.equal(mic.hasMicLevel(state), true);
  mic.disposeMicSelector(state);
  Object.defineProperty(navigator, "userActivation", { value: undefined, configurable: true });
});

test("mic selector: asked beside a closed list: the permission and the names stay, the stream does not", async () => {
  const fake = installFakeMicrophone([BUILT_IN, USB]);
  const state = make();
  mic.requestMicrophone(state);
  await settle();
  assert.equal(mic.micStatus(state), "ready");
  assert.equal(mic.micDevices(state)?.length, 2);
  assert.equal(fake.streams[0]!.track.stops, 1);
  assert.equal(mic.hasMicLevel(state), false);
  mic.openMicList(state);
  await settle();
  assert.equal(mic.hasMicLevel(state), true);
  mic.disposeMicSelector(state);
  assert.equal(fake.watchers(), 0);
});

test("mic selector: every error becomes a status and reaches onError", async () => {
  const fake = installFakeMicrophone();
  for (const [name, status] of [
    ["NotAllowedError", "denied"],
    ["NotFoundError", "empty"],
    ["NotReadableError", "unavailable"],
    ["NotSupportedError", "unsupported"],
  ] as const) {
    const errors: unknown[] = [];
    const error = errorNamed(name);
    fake.ask = () => Promise.reject(error);
    const state = make({ onError: (reason) => errors.push(reason) });
    mic.openMicList(state);
    mic.requestMicrophone(state);
    await settle();
    assert.equal(mic.micStatus(state), status);
    assert.deepEqual(errors, [error]);
  }
});

test("mic selector: denied earlier shows at once, without a question", async () => {
  const fake = installFakeMicrophone();
  fake.permission = "denied";
  const state = make();
  mic.openMicList(state);
  await settle();
  assert.equal(mic.micStatus(state), "denied");
  assert.equal(fake.asked.length, 0);
});

test("mic selector: a stream that comes after the list closed is stopped", async () => {
  const fake = installFakeMicrophone();
  const late = fakeStream();
  let allow = (_: MediaStream): void => {};
  fake.ask = () => new Promise((resolve) => (allow = resolve));
  const state = make();
  mic.openMicList(state);
  mic.requestMicrophone(state);
  await settle();
  mic.closeMicList(state);
  assert.equal(mic.micStatus(state), "prompt");
  allow(late);
  await settle();
  assert.equal(late.track.stops, 1);
  assert.equal(mic.hasMicLevel(state), false);
});

test("mic selector: an unplugged choice stays, says so, and comes back by itself", async () => {
  const fake = installFakeMicrophone([BUILT_IN, USB]);
  fake.permission = "granted";
  const state = make({ defaultDeviceId: "usb" });
  mic.openMicList(state);
  await settle();
  fake.plug([BUILT_IN]);
  fake.streams[0]!.track.unplug();
  await settle();
  assert.equal(mic.isMicDisconnected(state), true);
  assert.equal(mic.micStatus(state), "unavailable");
  assert.equal(mic.micSelection(state).device?.label, "Yeti Nano");
  assert.deepEqual(mic.micOptions(state).at(-1), { id: "usb", device: mic.micSelection(state).device, isDisconnected: true });
  fake.plug([BUILT_IN, USB]);
  await settle();
  assert.equal(mic.micStatus(state), "ready");
  assert.equal(mic.hasMicLevel(state), true);
});

test("mic selector: picking a device reports it and moves the preview", async () => {
  const fake = installFakeMicrophone([BUILT_IN, USB]);
  fake.permission = "granted";
  const picked: unknown[] = [];
  const state = make({ onDeviceChange: (id, device) => picked.push([id, device?.label]) });
  mic.openMicList(state);
  await settle();
  mic.selectMicrophone(state, "usb");
  await settle();
  assert.deepEqual(picked, [["usb", "Yeti Nano"]]);
  assert.deepEqual(fake.asked.at(-1), { audio: { deviceId: { exact: "usb" } } });
  assert.equal(fake.streams[0]!.track.stops, 1);
  assert.equal(fake.streams[1]!.track.stops, 0);
});

test("mic selector: mute lets go of the preview, unmute takes it back", async () => {
  const fake = installFakeMicrophone();
  fake.permission = "granted";
  const muted: boolean[] = [];
  const state = make({ onMuteChange: (value) => muted.push(value) });
  mic.openMicList(state);
  await settle();
  mic.toggleMicMuted(state);
  assert.equal(fake.streams[0]!.track.stops, 1);
  assert.equal(mic.hasMicLevel(state), false);
  assert.equal(mic.micVoice(state)().level, 0);
  mic.toggleMicMuted(state);
  await settle();
  assert.equal(fake.streams.length, 2);
  assert.deepEqual(muted, [true, false]);
});

test("mic selector: a stream, a voice or a device list of the app opens nothing", async () => {
  const fake = installFakeMicrophone();
  fake.permission = "granted";
  const stream = fakeStream();
  const level = { level: 0.5, bands: [0.5, 0.5, 0.5, 0.5, 0.5] as [number, number, number, number, number] };
  for (const props of [{ stream }, { voice: () => level }, { devices: [] }] satisfies Props[]) {
    const state = make(props);
    mic.openMicList(state);
    mic.requestMicrophone(state);
    await settle();
    mic.disposeMicSelector(state);
  }
  assert.equal(fake.asked.length, 0);
  assert.equal(stream.track.stops, 0);
  assert.equal(mic.micVoice(make({ voice: () => level }))().level, 0.5);
  assert.equal(mic.micStatus(make({ devices: [] })), "empty");
});

test("mic selector: controlled values answer to the app, a disabled one to nobody", () => {
  installFakeMicrophone();
  const device = signal<string | null>("usb");
  const state = make({ deviceId: device, isMuted: true });
  mic.selectMicrophone(state, null);
  assert.equal(device(), null);
  mic.toggleMicMuted(state);
  assert.equal(mic.isMicMuted(state), true);
  const off = make({ isDisabled: true });
  mic.setMicListOpen(off, true);
  mic.toggleMicMuted(off);
  mic.selectMicrophone(off, "usb");
  assert.deepEqual([mic.isMicListOpen(off), mic.isMicMuted(off), mic.micDeviceId(off)], [false, false, null]);
});

test("mic meter: lights segments, tells the value, and marks an input that is too loud with words", async () => {
  const meter = document.createElement("div");
  for (let i = 0; i < 16; i++) meter.append(Object.assign(document.createElement("span")));
  for (const segment of meter.children) segment.setAttribute("data-segment", "");
  Object.defineProperties(meter, { clientWidth: { value: 160 }, clientHeight: { value: 8 } });
  document.body.append(meter);
  let level = 0.5;
  const stop = mic.drawMicMeter(
    meter,
    () => ({ level, bands: [0, 0, 0, 0, 0] }),
    () => true,
    { clippingText: "Zu laut", valueText: (percent) => `Pegel ${percent}` },
  );
  await settle(700);
  const lit = meter.querySelectorAll("[data-on]").length;
  assert.ok(lit >= 7 && lit <= 9, `${lit} segments`);
  assert.equal(meter.getAttribute("aria-valuetext"), `Pegel ${meter.getAttribute("aria-valuenow")}`);
  assert.equal(meter.hasAttribute("data-clipping"), false);
  level = 1;
  await settle(500);
  assert.equal(meter.hasAttribute("data-clipping"), true);
  assert.equal(meter.getAttribute("aria-valuetext"), "Zu laut");
  stop();
  meter.remove();
});
