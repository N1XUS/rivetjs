// `@rivetjs/cdk/voice`: the microphone (open, errors, devices) and the recorder.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installDom } from "./install-dom.ts";
import { deviceInfo, errorNamed, FakeRecorder, fakeStream, FakeTrack, installFakeMicrophone, installFakeRecorder } from "./fake-microphone.ts";

installDom();
installFakeRecorder();

const { listMicrophones, microphonePermission, microphoneStatusOf, openMicrophone, recordVoice, watchMicrophones } = await import("../voice/index.ts");

afterEach(() => {
  FakeRecorder.types = ["audio/webm;codecs=opus", "audio/webm"];
  installFakeRecorder();
});

test("microphone: opens the system default or exactly the picked device, and stops its own tracks", async () => {
  const fake = installFakeMicrophone();
  const first = await openMicrophone();
  await openMicrophone({ deviceId: "usb" });
  assert.deepEqual(fake.asked, [{ audio: true }, { audio: { deviceId: { exact: "usb" } } }]);
  first.stop();
  assert.equal(fake.streams[0]!.track.stops, 1);
  assert.equal(fake.streams[1]!.track.stops, 0);
});

test("microphone: `getStream` takes the place of the browser", async () => {
  const fake = installFakeMicrophone();
  const stream = fakeStream();
  assert.equal((await openMicrophone({ getStream: () => Promise.resolve(stream) })).stream, stream);
  assert.equal(fake.asked.length, 0);
});

test("microphone: every browser error has a status", () => {
  const statuses = {
    NotAllowedError: "denied",
    SecurityError: "denied",
    NotFoundError: "empty",
    NotSupportedError: "unsupported",
    TypeError: "unsupported",
    NotReadableError: "unavailable",
    OverconstrainedError: "unavailable",
    AbortError: "unavailable",
  };
  for (const [name, status] of Object.entries(statuses)) assert.equal(microphoneStatusOf(errorNamed(name)), status, name);
  assert.equal(microphoneStatusOf(undefined), "unavailable");
});

test("microphone: a page without mediaDevices is unsupported and lists nothing", async () => {
  Object.defineProperty(navigator, "mediaDevices", { value: undefined, configurable: true });
  await openMicrophone().then(
    () => assert.fail("opened"),
    (error) => assert.equal(microphoneStatusOf(error), "unsupported"),
  );
  assert.deepEqual(await listMicrophones(), []);
  watchMicrophones(() => {})();
});

test("devices: Chrome's aliases mark the default, names lose their notes, the kind is guessed", async () => {
  installFakeMicrophone([
    deviceInfo("default", "Default - AirPods Pro (Bluetooth)", "g2"),
    deviceInfo("communications", "Communications - AirPods Pro (Bluetooth)", "g2"),
    deviceInfo("a", "MacBook Pro Microphone (Built-in)", "g1"),
    deviceInfo("b", "AirPods Pro (Bluetooth)", "g2"),
    deviceInfo("c", "Yeti Nano (046d:0ab7)", "g3"),
    { ...deviceInfo("d", "Speaker"), kind: "audiooutput" } as MediaDeviceInfo,
  ]);
  assert.deepEqual(
    (await listMicrophones()).map(({ id, label, isDefault, kind }) => [id, label, isDefault, kind]),
    [
      ["a", "MacBook Pro Microphone", false, "built-in"],
      ["b", "AirPods Pro", true, "headset"],
      ["c", "Yeti Nano", false, "external"],
    ],
  );
});

test("devices: before permission the browser hides them, so the list is empty", async () => {
  installFakeMicrophone([deviceInfo("", "", "")]);
  assert.deepEqual(await listMicrophones(), []);
});

test("devices: plugging in calls back until the watcher is removed", () => {
  const fake = installFakeMicrophone();
  let calls = 0;
  const remove = watchMicrophones(() => calls++);
  fake.plug([]);
  assert.equal(calls, 1);
  remove();
  fake.plug([]);
  assert.equal(calls, 1);
  assert.equal(fake.watchers(), 0);
});

test("permission: tells the earlier decision, `prompt` where the browser does not know", async () => {
  const fake = installFakeMicrophone();
  fake.permission = "granted";
  assert.equal(await microphonePermission(), "granted");
  Object.defineProperty(navigator, "permissions", { value: { query: () => Promise.reject(new TypeError("microphone")) }, configurable: true });
  assert.equal(await microphonePermission(), "prompt");
});

test("recorder: gives the audio with its type and duration, and leaves the stream running", async () => {
  const stream = fakeStream();
  const recorder = recordVoice(stream);
  const { audio, duration } = await recorder.stop();
  assert.equal(audio.type, "audio/webm;codecs=opus");
  assert.equal(await audio.text(), "audio");
  assert.ok(duration >= 0 && duration < 1);
  assert.equal(stream.track.stops, 0);
});

test("recorder: picks a type the browser can write, or lets it choose", async () => {
  FakeRecorder.types = ["audio/mp4"];
  recordVoice(fakeStream());
  assert.equal(FakeRecorder.made.at(-1)!.mimeType, "audio/mp4");
  FakeRecorder.types = [];
  recordVoice(fakeStream());
  assert.equal(FakeRecorder.made.at(-1)!.mimeType, "");
});

test("recorder: takes only the sound of a stream with video", () => {
  const video = new FakeTrack();
  video.kind = "video";
  const call = fakeStream();
  call.getTracks = () => [call.track, video] as never;
  const Real = globalThis.MediaStream;
  globalThis.MediaStream = class {
    tracks: unknown[];
    constructor(tracks: unknown[]) {
      this.tracks = tracks;
    }
  } as never;
  recordVoice(call).cancel();
  globalThis.MediaStream = Real;
  assert.deepEqual((FakeRecorder.made.at(-1)!.stream as unknown as { tracks: unknown[] }).tracks, [call.track]);
});

test("recorder: cancel throws the audio away", async () => {
  const recorder = recordVoice(fakeStream());
  recorder.cancel();
  await assert.rejects(recorder.stop(), { name: "AbortError" });
});

test("recorder: a browser without MediaRecorder is unsupported", () => {
  (globalThis as { MediaRecorder?: unknown }).MediaRecorder = undefined;
  assert.throws(() => recordVoice(fakeStream()), { name: "NotSupportedError" });
});
