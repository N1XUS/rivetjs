// `@rivetjs/cdk/audio-player` on a fake media element: status, exclusivity, seek / scrub, speed, mute, errors + retry,
// media session, scrubber keys, transcript timing and roving focus.
import assert from "node:assert/strict";
import { afterEach, test } from "vitest";
import { Window } from "happy-dom";
import { createRoot, signal } from "@rivetjs/reactivity";

import { fakeAudio } from "./fake-audio.ts";

const window = new Window({ url: "http://localhost/" });
const frames = new Map<number, () => void>();
let frameId = 0;
Object.assign(globalThis, {
  window,
  document: window.document,
  Element: window.Element,
  HTMLElement: window.HTMLElement,
  MutationObserver: window.MutationObserver,
  getComputedStyle: window.getComputedStyle.bind(window),
  getSelection: () => null,
  matchMedia: window.matchMedia.bind(window),
  requestAnimationFrame: (fn: () => void) => (frames.set(++frameId, fn), frameId),
  cancelAnimationFrame: (id: number) => frames.delete(id),
});
const frame = () => {
  const due = [...frames.values()];
  frames.clear();
  for (const fn of due) fn();
};

const session = { metadata: null as unknown, actions: new Map<string, ((details: object) => void) | null>(), position: undefined as object | undefined };
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: {
    mediaSession: {
      get metadata() {
        return session.metadata;
      },
      set metadata(value: unknown) {
        session.metadata = value;
      },
      setActionHandler: (name: string, fn: ((details: object) => void) | null) => {
        if (name === "seekto" && fn === undefined) throw new TypeError();
        session.actions.set(name, fn);
      },
      setPositionState: (state: object) => (session.position = state),
    },
  },
});
Object.assign(globalThis, {
  MediaMetadata: class {
    constructor(init: object) {
      Object.assign(this, init);
    }
  },
});

const { activeWordAt, createAudioPlayer, createScrubber, createTranscript, timeForKey } = await import("../audio-player/index.tsx");
type Options = Parameters<typeof createAudioPlayer>[0];

const disposers: (() => void)[] = [];
afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
  window.document.body.innerHTML = "";
});
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

const mount = async (options: Options = {}, duration = 100) => {
  const root = window.document.createElement("div") as unknown as HTMLElement;
  root.setAttribute("data-audio-player", "");
  root.innerHTML = "<audio></audio><i data-audio-progress></i>";
  window.document.body.append(root as never);
  const media = fakeAudio(root.querySelector("audio")!);
  let player!: ReturnType<typeof createAudioPlayer>;
  disposers.push(
    createRoot(() => {
      player = createAudioPlayer(options);
      player.ref(media.element);
    }).dispose,
  );
  await tick();
  if (duration) media.load(duration);
  return { player, media, progress: () => root.querySelector<HTMLElement>("[data-audio-progress]")!.style.getPropertyValue("--audio-progress") };
};

test("play, time, pause, end", async () => {
  const seen: unknown[] = [];
  const { player, media, progress } = await mount({ onPlayingChange: (value) => seen.push(value), onEnded: () => seen.push("ended") });
  assert.equal(player.status(), "idle");
  assert.equal(player.duration(), 100);
  player.toggle();
  assert.equal(player.status(), "playing");
  media.advance(25.4);
  frame();
  assert.equal(player.seconds(), 25);
  assert.equal(progress(), "0.254");
  player.toggle();
  assert.equal(player.status(), "paused");
  assert.equal(frames.size, 0, "no frame while paused");
  player.play();
  media.advance(100);
  assert.equal(player.status(), "ended");
  assert.equal(progress(), "1.000");
  assert.deepEqual(seen, [true, false, true, false, "ended"]);
  player.seek(10);
  assert.equal(player.status(), "paused");
});

test("a player that starts pauses the others, unless it is not exclusive", async () => {
  const a = await mount();
  const b = await mount();
  const quiet = await mount({ isExclusive: false });
  a.player.play();
  b.player.play();
  assert.equal(a.player.status(), "paused");
  assert.equal(b.player.status(), "playing");
  quiet.player.play();
  assert.equal(b.player.status(), "playing");
});

test("scrubbing shows a time and moves the sound only at the end", async () => {
  const { player, media, progress } = await mount();
  const times: number[] = [];
  player.watch((time) => times.push(time));
  player.seek(10);
  player.scrub(60);
  assert.equal(media.element.currentTime, 10);
  assert.equal(player.position(), 60);
  assert.equal(player.seconds(), 60);
  assert.equal(progress(), "0.600");
  player.scrub(undefined);
  assert.equal(player.seconds(), 10);
  player.scrub(70);
  player.seek(70);
  assert.equal(media.element.currentTime, 70);
  player.seek(500);
  assert.equal(media.element.currentTime, 100);
  assert.deepEqual(times, [0, 10, 60, 10, 70, 70, 100]);
});

test("known length shows before the file loads and covers recordings without one", async () => {
  const { player, media } = await mount({ duration: 24 }, 0);
  assert.equal(player.duration(), 24);
  media.load(Infinity);
  assert.equal(player.duration(), 24);
  media.load(23.8);
  assert.equal(player.duration(), 23.8);
});

test("speed and mute: own, controlled, and changed on the element", async () => {
  const muted = signal(false);
  const changes: unknown[] = [];
  const { player, media } = await mount({ isMuted: muted, defaultPlaybackRate: 1.5, onPlaybackRateChange: (rate) => changes.push(rate) });
  assert.equal(media.element.playbackRate, 1.5);
  assert.equal(media.element.defaultPlaybackRate, 1.5, "loading a file keeps the speed");
  player.setPlaybackRate(2);
  assert.equal(media.element.playbackRate, 2);
  player.setMuted(true);
  assert.equal(muted(), true);
  assert.equal(media.element.muted, true);
  media.element.muted = false;
  assert.equal(player.isMuted(), false);
  media.element.playbackRate = 1;
  assert.equal(player.playbackRate(), 1);
  assert.deepEqual(changes, [2, 1]);
});

test("an error stops everything; retry loads again and goes on from the same place", async () => {
  const errors: string[] = [];
  const { player, media } = await mount({ onError: (error) => errors.push(error.reason) });
  player.play();
  media.advance(30);
  media.fail(2);
  assert.equal(player.status(), "error");
  assert.equal(frames.size, 0);
  player.play();
  assert.equal(player.status(), "error", "only retry leaves the error");
  player.retry();
  assert.equal(media.loads, 1);
  assert.equal(player.status(), "error", "the message stays until the file plays");
  assert.equal(player.isBuffering(), true);
  media.fail(4);
  assert.equal(player.isBuffering(), false);
  assert.equal(player.failures(), 2);
  player.retry();
  media.load(100);
  assert.equal(player.status(), "playing");
  assert.equal(media.element.currentTime, 30);
  assert.equal(player.failures(), 0);
  assert.deepEqual(errors, ["network", "unsupported"]);
});

test("a retry that is interrupted lets go: another file, or a pause before the sound starts", async () => {
  const { player, media } = await mount();
  const interrupted = async (interrupt: () => void) => {
    media.fail(2);
    media.hold = true;
    player.retry();
    interrupt();
    await tick();
    media.hold = false;
    assert.equal(player.isBuffering(), false);
    assert.notEqual(player.status(), "error");
    player.play();
    media.load(50);
    assert.equal(player.status(), "playing");
  };
  await interrupted(() => {
    media.element.src = "/other.mp3";
    media.element.load();
  });
  assert.equal(player.duration(), 50);
  await interrupted(() => player.pause());
});

test("refused autoplay is not an error", async () => {
  const { player, media } = await mount();
  media.refuse = "NotAllowedError";
  player.play();
  await tick();
  assert.equal(player.status(), "idle");
  media.refuse = undefined;
  player.play();
  assert.equal(player.status(), "playing");
});

test("another file starts over", async () => {
  const { player, media } = await mount();
  player.play();
  media.advance(20);
  media.element.load();
  assert.equal(player.status(), "idle");
  assert.equal(player.seconds(), 0);
  assert.equal(player.duration(), 0);
});

test("disabled: nothing plays or seeks", async () => {
  const { player, media } = await mount({ isDisabled: true });
  player.toggle();
  player.seek(20);
  assert.equal(player.status(), "idle");
  assert.equal(media.element.currentTime, 0);
});

test("media session belongs to the player that plays and is given back", async () => {
  const { player } = await mount({ mediaMetadata: { title: "Standup" } });
  player.play();
  assert.equal((session.metadata as { title: string }).title, "Standup");
  session.actions.get("seekto")!({ seekTime: 40 });
  assert.equal(player.position(), 40);
  session.actions.get("seekbackward")!({});
  assert.equal(player.position(), 30);
  session.actions.get("pause")!({});
  assert.equal(player.status(), "paused");
  assert.deepEqual(session.position, { duration: 100, playbackRate: 1, position: 30 });
  disposers.splice(0).forEach((dispose) => dispose());
  assert.equal(session.metadata, null);
  assert.equal(session.actions.get("play"), null);
});

test("a player that leaves the page stops its sound", async () => {
  const { player, media } = await mount();
  player.play();
  disposers.splice(0).forEach((dispose) => dispose());
  assert.equal(media.element.paused, true);
  assert.equal(frames.size, 0);
  assert.equal(player.status(), "paused");
});

test("timeForKey", () => {
  assert.equal(timeForKey("ArrowRight", 10, 100), 15);
  assert.equal(timeForKey("ArrowLeft", 10, 100), 5);
  assert.equal(timeForKey("ArrowLeft", 10, 100, true), 15, "right to left");
  assert.equal(timeForKey("ArrowUp", 98, 100), 100);
  assert.equal(timeForKey("ArrowRight", 3, 8), 4, "short clip");
  assert.equal(timeForKey("PageDown", 50, 100), 40);
  assert.equal(timeForKey("Home", 50, 100), 0);
  assert.equal(timeForKey("End", 50, 100), 100);
  assert.equal(timeForKey("a", 50, 100), undefined);
});

test("scrubber: drag, hover, cancel, keys", () => {
  const log: unknown[] = [];
  let toggles = 0;
  const scrubber = createScrubber({
    position: () => 20,
    duration: () => 100,
    onScrub: (time) => log.push(["scrub", time]),
    onCommit: (time) => log.push(["commit", time]),
    onCancel: () => log.push("cancel"),
    onTogglePlay: () => toggles++,
  });
  const track = window.document.createElement("div") as unknown as HTMLElement;
  track.innerHTML = '<input type="range">';
  window.document.body.append(track as never);
  track.getBoundingClientRect = () => ({ left: 100, width: 200 }) as DOMRect;
  track.setPointerCapture = () => {
    throw new Error("NotFoundError");
  };
  const at = (clientX: number, more: object = {}) =>
    ({ button: 0, pointerId: 1, pointerType: "mouse", currentTarget: track, clientX, ...more }) as unknown as PointerEvent;
  scrubber.onPointerMove(at(150));
  assert.equal(scrubber.hovered(), 25);
  assert.equal(track.style.getPropertyValue("--scrub-hover"), "0.2500");
  scrubber.onPointerLeave(at(0));
  assert.equal(scrubber.hovered(), undefined);
  const slider = track.querySelector("input")!;
  const focused: unknown[] = [];
  const focus = slider.focus.bind(slider);
  slider.focus = (how) => {
    focused.push(how);
    focus(how);
  };
  scrubber.onPointerDown(at(200));
  assert.ok((window.document.activeElement as unknown) === slider);
  assert.deepEqual(focused, [{ preventScroll: true, focusVisible: false }], "no ring after a press");
  scrubber.onPointerMove(at(400));
  scrubber.onPointerUp(at(400));
  assert.deepEqual(log.splice(0), [
    ["scrub", 50],
    ["scrub", 100],
    ["commit", 100],
  ]);
  scrubber.onPointerDown(at(200, { pointerType: "touch" }));
  scrubber.onPointerCancel(at(200));
  assert.deepEqual(log.splice(0), [["scrub", 50], "cancel"]);
  assert.equal(track.hasAttribute("data-dragging"), false);
  let prevented = 0;
  const key = (name: string, more: object = {}) =>
    scrubber.onKeyDown({ key: name, currentTarget: track, preventDefault: () => prevented++, ...more } as unknown as KeyboardEvent);
  key(" ");
  key("K");
  key("k", { metaKey: true });
  key("m");
  key("ArrowRight");
  assert.equal(toggles, 2);
  assert.equal(prevented, 3, "M is not taken when nothing can be muted");
  assert.deepEqual(log.splice(0), [["commit", 25]]);
  key("ArrowRight", { shiftKey: true });
  key("ArrowDown", { shiftKey: true });
  assert.deepEqual(
    log,
    [
      ["commit", 30],
      ["commit", 10],
    ],
    "Shift + arrow goes as far as a page key",
  );
});

const words = [0, 0.4, 1, 2.5].map((start) => ({ start }));

test("activeWordAt", () => {
  assert.deepEqual(
    [-1, 0, 0.39, 0.4, 2, 9].map((time) => activeWordAt(words, time)),
    [-1, 0, 0, 1, 2, 3],
  );
  assert.equal(activeWordAt([], 1), -1);
});

test("transcript: marks move with time, one tab stop, keys and presses seek", async () => {
  const seeks: number[] = [];
  const transcript = createTranscript({ onSeek: (time) => seeks.push(time), describe: (time) => `Play from ${time}` });
  const box = window.document.createElement("div") as unknown as HTMLElement;
  box.tabIndex = 0;
  box.innerHTML = words.map(({ start }) => `<span data-word data-start="${start}">w${start}</span>`).join(" ");
  window.document.body.append(box as never);
  const marks = (name: string) => [...box.querySelectorAll(`[${name}]`)].map((element) => element.textContent);
  disposers.push(transcript.connect(box));
  transcript.show(1.2);
  assert.deepEqual(marks("data-spoken"), ["w0", "w0.4", "w1"]);
  assert.deepEqual(marks("data-active"), ["w1"]);
  transcript.show(0.1);
  assert.deepEqual(marks("data-spoken"), ["w0"]);
  assert.deepEqual(marks("data-active"), ["w0"]);
  transcript.show(-1);
  assert.deepEqual(marks("data-spoken"), []);
  // Other words while the recording is paused: marked without a new time.
  transcript.show(0.5);
  box.innerHTML = String(box.innerHTML).replace(/ data-(spoken|active)=""/g, "");
  assert.deepEqual(marks("data-spoken"), []);
  await tick();
  assert.deepEqual(marks("data-spoken"), ["w0", "w0.4"]);
  assert.deepEqual(marks("data-active"), ["w0.4"]);
  transcript.show(-1);

  for (const type of ["click", "keydown", "focusin", "focusout"] as const)
    box.addEventListener(type, ((event: never) =>
      ({ click: transcript.onClick, keydown: transcript.onKeyDown, focusin: transcript.onFocusIn, focusout: transcript.onFocusOut })[type](event)) as never);
  const all = [...box.querySelectorAll<HTMLElement>("[data-word]")];
  all[1]!.click();
  assert.deepEqual(seeks, [0.4]);
  assert.equal(window.document.activeElement as unknown, all[1]);
  assert.equal(all[1]!.getAttribute("role"), "button");
  assert.equal(all[1]!.getAttribute("aria-description"), "Play from 0.4");
  assert.equal(box.tabIndex, -1, "Shift+Tab leaves the box");
  const press = (key: string) =>
    window.document.activeElement!.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }) as never);
  press("ArrowRight");
  assert.equal(window.document.activeElement as unknown, all[2]);
  assert.equal(all[1]!.hasAttribute("role"), false, "one button at a time");
  press("End");
  press("Enter");
  assert.deepEqual(seeks, [0.4, 2.5]);
  all[3]!.blur();
  assert.equal(box.tabIndex, 0);
  // Focused before the code came: the first key still works.
  box.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }) as never);
  assert.deepEqual(seeks, [0.4, 2.5, 0]);
  assert.equal(window.document.activeElement as unknown, all[0]);

  // New words: read again.
  box.innerHTML = '<span data-word data-start="0">new</span>';
  await tick();
  transcript.show(5);
  assert.deepEqual(marks("data-active"), ["new"]);
});

test("transcript: a link, a button or a field inside a word keeps its click and its keys", async () => {
  const seeks: number[] = [];
  const transcript = createTranscript({ onSeek: (time) => seeks.push(time) });
  const box = window.document.createElement("div") as unknown as HTMLElement;
  box.innerHTML =
    '<span data-word data-start="1">one <button id="note">note</button><input id="field"></span> <span data-word data-start="2"><b id="plain">two</b></span>';
  window.document.body.append(box as never);
  disposers.push(transcript.connect(box));
  box.addEventListener("click", (event) => transcript.onClick(event));
  box.addEventListener("keydown", (event) => transcript.onKeyDown(event));
  const at = (id: string) => box.querySelector<HTMLElement>(`#${id}`)!;
  const press = (id: string, key: string) => {
    const event = new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    at(id).dispatchEvent(event as never);
    return event.defaultPrevented;
  };
  at("note").click();
  assert.deepEqual([press("note", "Enter"), press("note", " "), press("field", "ArrowLeft"), press("field", " ")], [false, false, false, false]);
  assert.deepEqual(seeks, []);
  // From a button the arrows still go on through the words, and markup that is not a control is part of the word.
  assert.equal(press("note", "ArrowRight"), true);
  assert.equal(window.document.activeElement as unknown, at("plain").parentElement);
  at("plain").click();
  assert.deepEqual(seeks, [2]);
});
