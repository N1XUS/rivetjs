// DOM-target suite (happy-dom): `Transcript`: words that arrive while somebody speaks, turns and words drawn by the app, controls in a word.
// Following a player: audio-player.test.tsx. Marks and keys: libs/cdk/tests/audio-player.test.ts.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
(globalThis as Record<string, unknown>).getSelection = () => null;

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Transcript } = await import("../src/components/transcript/index.ts");

const flush = () => new Promise((resolve) => setTimeout(resolve, 20));
const W = window as unknown as { KeyboardEvent: typeof KeyboardEvent };
let view: { unmount(): void } | undefined;
const show = (jsx: () => unknown) => (view = render(jsx as never) as never);
afterEach(() => {
  view?.unmount();
  view = undefined;
});
const box = () => document.querySelector<HTMLElement>("[data-slot=transcript]")!;
const word = (text: string) => [...box().querySelectorAll<HTMLElement>("[data-word]")].find((element) => element.textContent!.includes(text))!;
const marked = (name: string) => [...box().querySelectorAll(`[${name}]`)].map((element) => element.textContent);

const WORDS = [
  { text: "Hi", start: 0, end: 0.4, speaker: "Mia" },
  { text: "there.", start: 0.5, end: 1, speaker: "Mia" },
  { text: "Hello", start: 1.2, end: 2, speaker: "Leo" },
];

test("words that arrive leave the others alone: node, focus and marks stay", async () => {
  const words = signal(WORDS);
  const time = signal(0.7);
  show(() => <Transcript words={words()} currentTime={time()} onSeek={() => {}} />);
  await flush();
  const there = word("there.");
  there.click();
  assert.equal(document.activeElement === there, true);
  assert.deepEqual(marked("data-active"), ["there."]);
  // A new list, as a recogniser sends it: the last word is corrected, one more follows, then another person.
  words.set([
    ...WORDS.slice(0, 2).map((one) => ({ ...one })),
    { ...WORDS[2]!, text: "Hello," },
    { text: "Mia.", start: 2.1 },
    { text: "So", start: 3, speaker: "Mia" },
  ] as never);
  await flush();
  assert.equal(word("there.") === there, true, "the same node");
  assert.equal(document.activeElement === there, true, "the focus stays");
  assert.deepEqual(marked("data-spoken"), ["Hi", "there."]);
  assert.equal(box().textContent!.includes("Hello, Mia. "), true);
  assert.equal(box().querySelectorAll("[data-slot=transcript-turn]").length, 3);
  time.set(2.2);
  await flush();
  assert.deepEqual(marked("data-active"), ["Mia."]);
});

test("a word whose time is corrected is marked by its new time", async () => {
  const words = signal(WORDS);
  show(() => <Transcript words={words()} currentTime={0.7} onSeek={() => {}} />);
  await flush();
  words.set([WORDS[0]!, { ...WORDS[1]!, start: 0.9 }, WORDS[2]!]);
  await flush();
  assert.deepEqual(marked("data-active"), ["Hi"]);
});

test("one turn and one word drawn by the app, the others as they were", async () => {
  show(() => (
    <Transcript words={WORDS}>
      {(turn) => (
        <Transcript.Turn turn={turn()} speaker={<b>{`${turn().speaker} ${turn().start}`}</b>}>
          {(one) => <Transcript.Word word={one()}>{one().text === "there." ? <mark>{one().text}</mark> : one().text}</Transcript.Word>}
        </Transcript.Turn>
      )}
    </Transcript>
  ));
  assert.deepEqual(
    [...box().querySelectorAll("[data-slot=transcript-speaker]")].map((element) => element.textContent),
    ["Mia 0", "Leo 1.2"],
  );
  assert.deepEqual(
    [...box().querySelectorAll<HTMLElement>("[data-word]")].map((element) => `${element.dataset.start} ${element.textContent}`),
    ["0 Hi", "0.5 there.", "1.2 Hello"],
  );
  assert.equal(box().querySelectorAll("mark").length, 1);
});

test("a button in a word keeps its press; the app's handler comes first and may refuse", async () => {
  const seeks: number[] = [];
  const notes: string[] = [];
  const isLocked = signal(false);
  show(() => (
    <Transcript onSeek={(time) => seeks.push(time)} onClick={(event) => isLocked() && event.preventDefault()}>
      <Transcript.Turn>
        <Transcript.Word start={4}>
          four{" "}
          <button type="button" id="note" onClick={() => notes.push("note")}>
            1
          </button>
        </Transcript.Word>
      </Transcript.Turn>
    </Transcript>
  ));
  await flush();
  const note = document.getElementById("note")!;
  note.click();
  const enter = new W.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
  note.dispatchEvent(enter);
  assert.deepEqual([notes, seeks, enter.defaultPrevented], [["note"], [], false]);
  word("four").click();
  assert.deepEqual(seeks, [4]);
  isLocked.set(true);
  word("four").click();
  assert.deepEqual(seeks, [4]);
});
