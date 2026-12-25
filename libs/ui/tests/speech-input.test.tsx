// DOM-target suite: SpeechInput in happy-dom with a made-up voice: which parts show in each step, focus, live region, Escape,
// hold, own children. The state machine itself: libs/cdk/tests/speech-input.test.ts.
import { afterEach, beforeEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const M = await import("../src/components/speech-input/index.ts");
const { SpeechInput } = M;

const flush = (ms = 30) => new Promise((r) => setTimeout(r, ms));
let level = 0.6;
const voice = () => ({ level, bands: [level, level, level, level, level] as [number, number, number, number, number] });
/** Nothing is recorded: the level is made up, the text is given. */
const demo = { voice, getStream: () => Promise.resolve(null) };
const W = window as unknown as { PointerEvent: typeof PointerEvent; MouseEvent: typeof MouseEvent; KeyboardEvent: typeof KeyboardEvent };
const POINTER = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, buttons: 1, width: 1, height: 1, isPrimary: true };
const down = (el: Element) => el.dispatchEvent(new W.PointerEvent("pointerdown", POINTER));
function up(el: Element) {
  el.dispatchEvent(new W.PointerEvent("pointerup", POINTER));
  el.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
}
const press = (el: Element) => (down(el), up(el));
const part = (name: string) => document.querySelector(`[data-slot="speech-input-${name}"]`) as HTMLElement;
const root = () => document.querySelector('[data-slot="speech-input"]') as HTMLElement;
const said = () => part("announcement").textContent!.trim();
const PARTS = ["trigger", "cancel-button", "label", "timer", "retry-button", "confirm-button"];
const shown = () => PARTS.filter((name) => part(name).getAttribute("data-hidden") !== "true");

let view: { unmount(): void } | undefined;
const show = (jsx: () => unknown) => (view = render(jsx as never) as never);
beforeEach(() => void (level = 0.6));
afterEach(() => {
  view?.unmount();
  view = undefined;
});

test("exports: every part is on the compound and named", () => {
  for (const name of ["Root", "Bar", "Trigger", "Label", "Timer", "Waveform", "CancelButton", "ConfirmButton", "RetryButton"] as const)
    assert.equal(SpeechInput[name], M[`SpeechInput${name}`]);
});

test("press, speak, done: parts trade places, focus follows, each step is said once, the text arrives", async () => {
  const texts: string[] = [];
  let answer = (_: string): void => {};
  show(() => <SpeechInput {...demo} onTranscribe={() => new Promise<string>((resolve) => (answer = resolve))} onText={(text) => texts.push(text)} />);
  assert.deepEqual(shown(), ["trigger", "label"]);
  assert.equal(document.querySelector(".waveform"), null);
  part("trigger").focus();
  press(part("trigger"));
  await flush(250);
  assert.equal(root().getAttribute("data-status"), "recording");
  assert.deepEqual(shown(), ["cancel-button", "timer", "confirm-button"]);
  assert.ok(document.querySelector(".waveform"));
  assert.equal(document.activeElement, part("confirm-button"));
  assert.equal(part("confirm-button").getAttribute("aria-label"), "Stop recording");
  assert.equal(part("timer").textContent, "0:00");
  assert.equal(said(), "Recording");
  press(part("confirm-button"));
  await flush();
  assert.equal(said(), "Transcribing…");
  assert.deepEqual(shown(), ["cancel-button", "label", "confirm-button"]);
  assert.equal(document.activeElement, part("confirm-button"));
  answer("Book a table for two");
  await flush();
  assert.deepEqual(texts, ["Book a table for two"]);
  assert.deepEqual(shown(), ["trigger", "label"]);
  assert.equal(part("label").textContent, "Book a table for two");
  assert.equal(document.activeElement, part("trigger"));
});

test("Escape throws the dictation away and gives the focus back", async () => {
  let canceled = 0;
  show(() => <SpeechInput {...demo} onTranscribe={() => "no"} onCancel={() => canceled++} />);
  part("trigger").focus();
  press(part("trigger"));
  await flush(60);
  part("confirm-button").dispatchEvent(new W.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  await flush();
  assert.equal(canceled, 1);
  assert.equal(root().getAttribute("data-status"), "idle");
  assert.equal(document.activeElement, part("trigger"));
});

test("a failed transcription offers another try with the same audio", async () => {
  let calls = 0;
  show(() => <SpeechInput {...demo} onTranscribe={() => (++calls === 1 ? Promise.reject(new Error("offline")) : Promise.resolve("Hello"))} />);
  press(part("trigger"));
  await flush(250);
  press(part("confirm-button"));
  await flush();
  assert.equal(part("label").textContent, "Could not transcribe");
  assert.equal(part("retry-button").textContent, "Try again");
  press(part("retry-button"));
  await flush();
  assert.equal(calls, 2);
  assert.equal(part("label").textContent, "Hello");
});

test("every early end has words and a way on", async () => {
  const status = signal<"denied" | "no-speech" | "unavailable">("denied");
  show(() => <SpeechInput status={status()} onTranscribe={() => ""} />);
  for (const [value, words] of [
    ["denied", "Microphone access is off"],
    ["no-speech", "No speech detected"],
    ["unavailable", "Microphone unavailable"],
  ] as const) {
    status.set(value);
    await flush();
    assert.equal(part("label").textContent, words);
    assert.equal(said(), words);
    assert.deepEqual(shown(), ["trigger", "label", "retry-button"]);
  }
});

test("the countdown shows every second and is said once", async () => {
  show(() => <SpeechInput {...demo} maxDuration={2400} onTranscribe={() => "Done"} />);
  press(part("trigger"));
  await flush(250);
  assert.equal(part("timer").textContent, "Stopping in 3");
  assert.equal(said(), "Stopping in 3");
  await flush(500);
  assert.equal(part("timer").textContent, "Stopping in 2");
  assert.equal(said(), "Stopping in 3");
});

test("hold: the button stays under the finger, release sends", async () => {
  show(() => <SpeechInput {...demo} mode="hold" onTranscribe={() => "Held"} />);
  down(part("trigger"));
  await flush(400);
  assert.equal(root().getAttribute("data-status"), "recording");
  assert.deepEqual(shown(), ["trigger", "timer"]);
  up(part("trigger"));
  await flush();
  assert.equal(part("label").textContent, "Held");
});

test("the shortcut works from anywhere on the page", async () => {
  show(() => <SpeechInput {...demo} shortcut="alt+shift+d" onTranscribe={() => "Hi"} />);
  await flush();
  window.dispatchEvent(new W.KeyboardEvent("keydown", { key: "d", code: "KeyD", altKey: true, shiftKey: true, bubbles: true, cancelable: true }) as never);
  await flush();
  assert.equal(root().getAttribute("data-status"), "recording");
});

test("own children, disabled, and a part outside", async () => {
  show(() => (
    <SpeechInput isDisabled onTranscribe={() => ""}>
      <SpeechInput.Bar>
        <SpeechInput.Trigger>Talk</SpeechInput.Trigger>
      </SpeechInput.Bar>
    </SpeechInput>
  ));
  assert.equal(part("trigger").textContent, "Talk");
  press(part("trigger"));
  await flush();
  assert.equal(root().getAttribute("data-status"), "idle");
  assert.throws(() => render(() => <SpeechInput.Trigger />), /must be inside a SpeechInput/);
});

test("labels are live", async () => {
  const labels = signal<{ hint?: string }>({});
  show(() => <SpeechInput {...demo} onTranscribe={() => ""} labels={labels()} />);
  labels.set({ hint: "Натисніть і говоріть" });
  await flush();
  assert.equal(part("label").textContent, "Натисніть і говоріть");
});
