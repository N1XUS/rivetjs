// `@rivetjs/cdk/speech-input`: the way from a press to text, and every way it can end early.
import { beforeEach, test } from "vitest";
import assert from "node:assert/strict";
import { installDom } from "./install-dom.ts";
import { errorNamed, FakeRecorder, fakeStream, installFakeMicrophone, installFakeRecorder } from "./fake-microphone.ts";

installDom();
installFakeRecorder();

const { createRoot } = await import("@rivetjs/reactivity");
const speech = await import("../speech-input/index.tsx");
type Props = Parameters<typeof speech.createSpeechState>[0];

const settle = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms));
/** A level the test can turn up and down. */
let level = 0.6;
const voice = () => ({ level, bands: [level, level, level, level, level] as [number, number, number, number, number] });
let fake = installFakeMicrophone();

beforeEach(() => {
  level = 0.6;
  fake = installFakeMicrophone();
  document.body.replaceChildren();
});

let last: ReturnType<typeof speech.createSpeechState>;
/** Until the recording runs and heard a word. */
async function spoken(): Promise<void> {
  for (let i = 0; i < 200 && !(last.step() === "recording" && last.run.heardFor >= 200); i++) await settle(10);
}

function make(props: Partial<Props> = {}) {
  const log: string[] = [];
  const state = createRoot(() =>
    speech.createSpeechState({
      onTranscribe: () => "Hello there",
      voice,
      onStatusChange: (status) => log.push(status),
      onText: (text) => log.push(`text:${text}`),
      onCancel: () => log.push("cancel"),
      ...props,
    }),
  ).value;
  last = state;
  return { state, log };
}

function markup(): { root: HTMLElement; trigger: HTMLElement; confirm: HTMLElement } {
  const root = document.createElement("div");
  root.innerHTML = `<button data-speech-trigger></button><button data-speech-confirm></button>`;
  document.body.append(root);
  return { root, trigger: root.children[0] as HTMLElement, confirm: root.children[1] as HTMLElement };
}

test("speech: press, speak, press: the text arrives, and the microphone was off before the transcription", async () => {
  let stopsAtTranscribe = 0;
  let taken: { audio: Blob; duration: number } | undefined;
  const { state, log } = make({
    onTranscribe: (take) => {
      taken = take;
      stopsAtTranscribe = fake.streams[0]!.track.stops;
      return Promise.resolve("Hello there");
    },
  });
  speech.toggleSpeech(state);
  await spoken();
  assert.equal(speech.speechStatus(state), "recording");
  speech.toggleSpeech(state);
  await settle();
  assert.deepEqual(log, ["requesting", "recording", "transcribing", "ready", "text:Hello there"]);
  assert.equal(state.text(), "Hello there");
  assert.equal(stopsAtTranscribe, 1);
  assert.equal(await taken!.audio.text(), "audio");
  assert.ok(taken!.duration > 0.2 && taken!.duration < 1);
});

test("speech: a stream of the app is recorded and never stopped", async () => {
  const stream = fakeStream();
  const { state } = make({ stream });
  void speech.startSpeech(state);
  await spoken();
  assert.equal(FakeRecorder.made.at(-1)!.stream, stream);
  void speech.finishSpeech(state);
  await settle();
  assert.equal(speech.speechStatus(state), "ready");
  assert.equal(stream.track.stops, 0);
  assert.equal(fake.asked.length, 0);
});

test("speech: a start that fails half way stops recording a stream of the app", async () => {
  const stream = fakeStream();
  const { state } = make({
    stream,
    onStart: () => {
      throw new Error("app");
    },
  });
  await speech.startSpeech(state);
  assert.equal(speech.speechStatus(state), "unavailable");
  assert.equal(FakeRecorder.made.at(-1)!.state, "inactive");
  assert.equal(stream.track.listeners, 0, "nothing listens to the track any more");
});

test("speech: `getStream` is stopped after the recording; `null` records nothing and still transcribes", async () => {
  const stream = fakeStream();
  const own = make({ getStream: () => Promise.resolve(stream) });
  void speech.startSpeech(own.state);
  await spoken();
  void speech.finishSpeech(own.state);
  await settle();
  assert.equal(stream.track.stops, 1);

  let size = -1;
  const demo = make({ getStream: () => Promise.resolve(null), onTranscribe: ({ audio }) => ((size = audio.size), "Demo") });
  void speech.startSpeech(demo.state);
  await spoken();
  void speech.finishSpeech(demo.state);
  await settle();
  assert.equal(size, 0);
  assert.equal(demo.state.text(), "Demo");
  assert.equal(fake.asked.length, 0);
});

test("speech: the errors of the microphone become denied or unavailable", async () => {
  for (const [name, status] of [
    ["NotAllowedError", "denied"],
    ["NotFoundError", "unavailable"],
    ["NotReadableError", "unavailable"],
  ] as const) {
    const errors: unknown[] = [];
    const error = errorNamed(name);
    fake.ask = () => Promise.reject(error);
    const { state } = make({ onError: (reason) => errors.push(reason) });
    void speech.startSpeech(state);
    await settle();
    assert.equal(speech.speechStatus(state), status);
    assert.deepEqual(errors, [error]);
  }
});

test("speech: cancel while the browser asks: the late stream is stopped and nothing records", async () => {
  const late = fakeStream();
  let allow = (_: MediaStream): void => {};
  fake.ask = () => new Promise((resolve) => (allow = resolve));
  const { state, log } = make();
  speech.toggleSpeech(state);
  await settle();
  speech.toggleSpeech(state);
  assert.equal(speech.speechStatus(state), "idle");
  allow(late);
  await settle();
  assert.equal(late.track.stops, 1);
  assert.deepEqual(log, ["requesting", "idle", "cancel"]);
});

test("speech: cancel while recording discards the audio", async () => {
  let calls = 0;
  const { state } = make({ onTranscribe: () => (calls++, "") });
  void speech.startSpeech(state);
  await spoken();
  speech.cancelSpeech(state);
  await settle();
  assert.equal(speech.speechStatus(state), "idle");
  assert.equal(calls, 0);
  assert.equal(fake.streams[0]!.track.stops, 1);
});

test("speech: a canceled transcription is aborted, and its late answer is thrown away", async () => {
  let answer = (_: string): void => {};
  let signal: AbortSignal | undefined;
  const { state, log } = make({
    onTranscribe: (take) => {
      signal = take.signal;
      return new Promise((resolve) => (answer = resolve));
    },
  });
  void speech.startSpeech(state);
  await spoken();
  void speech.finishSpeech(state);
  await settle();
  assert.equal(speech.speechStatus(state), "transcribing");
  speech.cancelSpeech(state);
  assert.equal(signal!.aborted, true);
  answer("Too late");
  await settle();
  assert.equal(speech.speechStatus(state), "idle");
  assert.equal(state.text(), "");
  assert.ok(!log.some((entry) => entry.startsWith("text:")));
});

test("speech: a failed transcription keeps the audio, and retry sends the same one", async () => {
  const sent: Blob[] = [];
  const { state } = make({
    onTranscribe: ({ audio }) => {
      sent.push(audio);
      return sent.length === 1 ? Promise.reject(new Error("offline")) : Promise.resolve("Second time lucky");
    },
  });
  void speech.startSpeech(state);
  await spoken();
  void speech.finishSpeech(state);
  await settle();
  assert.equal(speech.speechStatus(state), "failed");
  speech.retrySpeech(state);
  await settle();
  assert.equal(speech.speechStatus(state), "ready");
  assert.equal(sent[0], sent[1]);
  assert.equal(fake.asked.length, 1);
});

test("speech: silence is not sent, and an empty text means the same", async () => {
  let calls = 0;
  const { state } = make({ onTranscribe: () => (calls++, "  ") });
  level = 0;
  void speech.startSpeech(state);
  await settle(250);
  void speech.finishSpeech(state);
  await settle();
  assert.equal(speech.speechStatus(state), "no-speech");
  assert.equal(calls, 0);
  level = 0.6;
  speech.retrySpeech(state);
  await spoken();
  void speech.finishSpeech(state);
  await settle();
  assert.equal(calls, 1);
  assert.equal(speech.speechStatus(state), "no-speech");
});

test("speech: silence counts down and stops; speaking again takes the countdown back", async () => {
  const { state } = make({ silenceTimeout: 1500 });
  void speech.startSpeech(state);
  await spoken();
  level = 0;
  await settle(900);
  assert.ok(state.countdown() > 0, "counts down");
  level = 0.6;
  await settle(150);
  assert.equal(state.countdown(), 0);
  level = 0;
  await settle(1750);
  assert.equal(speech.speechStatus(state), "ready");
});

test("speech: the longest recording ends by itself with a countdown", async () => {
  const { state } = make({ maxDuration: 400 });
  void speech.startSpeech(state);
  await settle(200);
  assert.equal(state.countdown(), 1);
  await settle(400);
  assert.equal(speech.speechStatus(state), "ready");
});

test("speech: a microphone unplugged mid-sentence keeps what was said", async () => {
  const { state } = make();
  void speech.startSpeech(state);
  await spoken();
  fake.streams[0]!.track.unplug();
  await settle();
  assert.equal(speech.speechStatus(state), "ready");
});

test("speech hold: records until release, wherever the release happens", async () => {
  const { state } = make({ mode: "hold" });
  speech.speechPressStart(state, "mouse");
  await settle(400);
  assert.equal(speech.speechStatus(state), "recording");
  window.dispatchEvent(new Event("pointerup"));
  await settle();
  assert.equal(speech.speechStatus(state), "ready");
});

test("speech hold: leaving the window or the page ends it", async () => {
  for (const type of ["blur", "pagehide"]) {
    const { state } = make({ mode: "hold" });
    speech.speechPressStart(state, "touch");
    await settle(400);
    window.dispatchEvent(new Event(type));
    await settle();
    assert.equal(speech.speechStatus(state), "ready", type);
  }
});

test("speech hold: a tap and a release during the question record nothing", async () => {
  const tap = make({ mode: "hold" });
  speech.speechPressStart(tap.state, "mouse");
  await settle(50);
  window.dispatchEvent(new Event("pointerup"));
  await settle();
  assert.equal(speech.speechStatus(tap.state), "idle");

  const late = fakeStream();
  let allow = (_: MediaStream): void => {};
  fake.ask = () => new Promise((resolve) => (allow = resolve));
  const { state } = make({ mode: "hold" });
  speech.speechPressStart(state, "mouse");
  await settle();
  window.dispatchEvent(new Event("pointerup"));
  allow(late);
  await settle();
  assert.equal(speech.speechStatus(state), "idle");
  assert.equal(late.track.stops, 1);
});

test("speech hold: Escape discards; a screen reader's click toggles", async () => {
  const { state } = make({ mode: "hold" });
  speech.speechPressStart(state, "mouse");
  await settle(350);
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  assert.equal(speech.speechStatus(state), "idle");
  window.dispatchEvent(new Event("pointerup"));
  speech.speechPressStart(state, "virtual");
  await spoken();
  assert.equal(speech.speechStatus(state), "recording");
  speech.speechPressStart(state, "virtual");
  await settle();
  assert.equal(speech.speechStatus(state), "ready");
});

test("speech: focus goes to Done, then back to the trigger, and never leaves a field the visitor went to", async () => {
  const { root, trigger, confirm } = markup();
  trigger.focus();
  const { state } = make();
  void speech.startSpeech(state, root);
  await spoken();
  assert.equal(document.activeElement, confirm);
  void speech.finishSpeech(state, root);
  await settle(20);
  assert.equal(document.activeElement, trigger);

  const field = document.createElement("input");
  document.body.append(field);
  void speech.startSpeech(state, root);
  await spoken();
  field.focus();
  void speech.finishSpeech(state, root);
  await settle(20);
  assert.equal(document.activeElement, field);
});

test("speech: Escape discards and keeps the dialog around it open; idle lets it through", async () => {
  const { state } = make();
  const idle = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
  speech.speechKeyDown(idle, state);
  assert.equal(idle.defaultPrevented, false);
  void speech.startSpeech(state);
  await settle();
  const event = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
  speech.speechKeyDown(event, state);
  assert.equal(event.defaultPrevented, true);
  assert.equal(speech.speechStatus(state), "idle");
});

test("speech: the shortcut starts and stops; a held key does not repeat it", async () => {
  const { state } = make();
  const press = (init: KeyboardEventInit = {}) =>
    speech.speechShortcutKeyDown(
      new KeyboardEvent("keydown", { key: "d", code: "KeyD", altKey: true, shiftKey: true, cancelable: true, ...init }),
      "alt+shift+d",
      state,
    );
  press({ shiftKey: false });
  assert.equal(speech.speechStatus(state), "idle");
  press();
  press({ repeat: true });
  await spoken();
  assert.equal(speech.speechStatus(state), "recording");
  press();
  await settle();
  assert.equal(speech.speechStatus(state), "ready");
});

test("speech: disabled starts nothing; dispose stops the stream without calling back", async () => {
  const off = make({ isDisabled: true });
  speech.toggleSpeech(off.state);
  assert.equal(speech.speechStatus(off.state), "idle");
  const { state, log } = make();
  void speech.startSpeech(state);
  await settle();
  log.length = 0;
  speech.disposeSpeech(state);
  assert.equal(fake.streams[0]!.track.stops, 1);
  assert.deepEqual(log, []);
});
