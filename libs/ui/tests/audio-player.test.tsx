// DOM-target suite (happy-dom, fake media element): `AudioPlayer` with `Transcript`: buttons, keyboard, time, speed, mute,
// controlled props, error with focus moves and retry, one player at a time, cleanup.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";
import { fakeAudio } from "../../cdk/tests/fake-audio.ts";

installOverlayDom();
(globalThis as Record<string, unknown>).getSelection = () => null;

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { AudioPlayer, AudioPlayerRoot } = await import("../src/components/audio-player/index.ts");
const { Transcript } = await import("../src/components/transcript/index.ts");
const W = window as unknown as { PointerEvent: typeof PointerEvent; MouseEvent: typeof MouseEvent; KeyboardEvent: typeof KeyboardEvent };

const press = (element: Element) => {
  const init = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, width: 1, height: 1, isPrimary: true };
  element.dispatchEvent(new W.PointerEvent("pointerdown", init));
  element.dispatchEvent(new W.PointerEvent("pointerup", init));
  element.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
};
const key = (element: Element, name: string) => element.dispatchEvent(new W.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
const flush = () => new Promise((resolve) => setTimeout(resolve, 30));

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});
const setup = async (view: () => unknown, duration = 100) => {
  const { container, unmount } = render(view as never);
  cleanups.push(unmount);
  const root = container.querySelector<HTMLElement>("[data-slot=audio-player]")!;
  const media = fakeAudio(root.querySelector("audio")!);
  await flush();
  if (duration) media.load(duration);
  await flush();
  const part = (name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`);
  return { root, media, part, unmount, play: part("audio-player-play-button")!, slider: root.querySelector<HTMLInputElement>("input[type=range]")! };
};

test("exports", () => {
  assert.equal(AudioPlayer, AudioPlayerRoot);
  for (const part of ["Meta", "Title", "Description", "Actions", "Controls", "PlayButton", "Waveform", "Time", "SpeedButton", "VolumeButton", "Error"] as const)
    assert.equal(typeof AudioPlayer[part], "function", part);
});

test("waveformSpacing reaches the bars", async () => {
  const { root } = await setup(() => <AudioPlayer src="/a.mp3" waveformSpacing="tight" />);
  assert.equal(root.querySelectorAll(".waveform__bar").length, 96);
  assert.ok(root.querySelector(".waveform--tight"));
});

test("color: on the root, so the whole player can follow a coloured parent; live", async () => {
  const color = signal<"accent" | "current">("accent");
  const { root } = await setup(() => <AudioPlayer src="/a.mp3" color={color()} />);
  assert.equal(root.dataset.color, "accent");
  color.set("current");
  await flush();
  assert.equal(root.dataset.color, "current");
});

test("play and pause: name, state, time once a second", async () => {
  const seen: boolean[] = [];
  const { root, media, part, play, slider } = await setup(() => <AudioPlayer src="/a.mp3" onPlayingChange={(value) => seen.push(value)} />);
  assert.equal(part("audio-player-time")!.textContent, "0:00 / 1:40", "the length comes from the file");
  press(play);
  await flush();
  assert.equal(root.dataset.status, "playing");
  assert.equal(root.dataset.playing, "true");
  assert.equal(play.getAttribute("aria-label"), "Pause");
  media.advance(12.6);
  await flush();
  assert.equal(part("audio-player-time")!.textContent, "0:12 / 1:40");
  assert.equal(slider.getAttribute("aria-valuetext"), "0:12 of 1:40");
  assert.equal(part("waveform")!.style.getPropertyValue("--audio-progress"), "0.126");
  press(play);
  await flush();
  assert.equal(root.dataset.status, "paused");
  assert.deepEqual(seen, [true, false]);
});

test("keyboard on the waveform", async () => {
  const { root, media, slider } = await setup(() => <AudioPlayer src="/a.mp3" />);
  slider.focus();
  key(slider, "ArrowRight");
  assert.equal(media.element.currentTime, 5);
  key(slider, "PageUp");
  assert.equal(media.element.currentTime, 15);
  key(slider, "End");
  assert.equal(media.element.currentTime, 100);
  key(slider, "Home");
  assert.equal(media.element.currentTime, 0);
  key(slider, " ");
  assert.equal(root.dataset.status, "playing");
  key(slider, "k");
  assert.equal(root.dataset.status, "paused");
  key(slider, "m");
  assert.equal(root.dataset.muted, "true");
  assert.equal(media.element.muted, true);
});

test("speed goes round and shows; short recordings have no speed", async () => {
  const { root, media, part } = await setup(() => <AudioPlayer src="/a.mp3" />);
  const speed = part("audio-player-speed-button")!;
  for (const [rate, label] of [
    [1.25, "1.25×"],
    [1.5, "1.5×"],
    [2, "2×"],
    [1, "1×"],
  ] as const) {
    press(speed);
    await flush();
    assert.equal(media.element.playbackRate, rate);
    assert.equal(speed.textContent, label);
    assert.equal(speed.getAttribute("aria-label"), `${label} speed`);
  }
  assert.equal(root.dataset.short, undefined);
  media.load(8);
  await flush();
  assert.equal(root.dataset.short, "true");
});

test("controlled mute: the page decides", async () => {
  const muted = signal(false);
  const asked: boolean[] = [];
  const { media, part } = await setup(() => <AudioPlayer src="/a.mp3" isMuted={muted()} onMuteChange={(value) => asked.push(value)} />);
  const button = part("audio-player-volume-button")!;
  press(button);
  await flush();
  assert.deepEqual(asked, [true]);
  assert.equal(button.getAttribute("aria-label"), "Mute");
  assert.equal(media.element.muted, false);
  muted.set(true);
  await flush();
  assert.equal(button.getAttribute("aria-label"), "Unmute");
  assert.equal(media.element.muted, true);
});

test("a file that fails: alert, focus to Retry and back to Play", async () => {
  const reasons: string[] = [];
  const { root, media, part, play } = await setup(() => <AudioPlayer src="/a.mp3" onError={(error) => reasons.push(error.reason)} />);
  play.focus();
  press(play);
  media.fail(4);
  await flush();
  const alert = part("audio-player-error")!;
  assert.equal(alert.getAttribute("role"), "alert");
  assert.match(alert.textContent!, /Audio unavailable.*The file could not be loaded\..*Retry/);
  assert.deepEqual(reasons, ["unsupported"]);
  const retry = part("audio-player-retry-button")!;
  assert.equal(document.activeElement, retry);
  press(retry);
  await flush();
  assert.equal(media.loads, 1);
  assert.equal(retry.getAttribute("data-pending"), "true");
  media.fail(4);
  await flush();
  assert.match(part("audio-player-error")!.textContent!, /still could not be loaded/);
  press(retry);
  media.load(100);
  await flush();
  assert.equal(part("audio-player-error"), null);
  assert.equal(root.dataset.status, "playing");
  assert.equal(document.activeElement, play);
});

test("an error elsewhere does not take the focus", async () => {
  const { media, part } = await setup(() => <AudioPlayer src="/a.mp3" />);
  (document.activeElement as HTMLElement | null)?.blur?.();
  media.fail(2);
  await flush();
  assert.ok(part("audio-player-error"));
  assert.equal(document.activeElement, document.body);
});

test("a second player pauses the first; compact shows what is left", async () => {
  const first = await setup(() => <AudioPlayer src="/a.mp3" variant="compact" />, 24);
  const second = await setup(() => <AudioPlayer src="/b.mp3" variant="compact" />, 24);
  assert.equal(first.part("audio-player-time")!.textContent, "0:24");
  press(first.play);
  first.media.advance(5.5);
  await flush();
  assert.equal(first.part("audio-player-time")!.textContent, "0:19");
  press(second.play);
  await flush();
  assert.equal(first.root.dataset.status, "paused");
  assert.equal(second.root.dataset.status, "playing");
});

test("a source set by audioRef stays when there is no src", async () => {
  const { media } = await setup(() => <AudioPlayer duration={5} audioRef={(element) => (element.src = "blob:sound")} />);
  assert.equal(media.element.getAttribute("src"), "blob:sound");
});

test("audioRef gets the element; leaving the page stops the sound", async () => {
  let audio: HTMLAudioElement | undefined;
  const { media, play, unmount } = await setup(() => <AudioPlayer src="/a.mp3" audioRef={(element) => (audio = element)} />);
  assert.equal(audio, media.element);
  press(play);
  assert.equal(media.element.paused, false);
  unmount();
  assert.equal(media.element.paused, true);
});

test("transcript inside a player follows it and seeks it", async () => {
  const words = [
    { text: "Ship", start: 0, speaker: "Maya" },
    { text: "it.", start: 4 },
    { text: "Today?", start: 9, speaker: "Tom" },
  ];
  const { root, media, part, play } = await setup(() => (
    <AudioPlayer src="/a.mp3">
      <AudioPlayer.Controls />
      <Transcript words={words} />
    </AudioPlayer>
  ));
  const active = () => [...root.querySelectorAll("[data-active]")].filter((element) => element.matches("[data-word]")).map((element) => element.textContent);
  assert.deepEqual(active(), []);
  press(play);
  media.advance(4.2);
  await flush();
  assert.deepEqual(active(), ["it."]);
  assert.equal(part("transcript")!.dataset.started, "true");
  const today = [...root.querySelectorAll<HTMLElement>("[data-word]")][2]!;
  today.click();
  await flush();
  assert.equal(media.element.currentTime, 9);
  assert.deepEqual(active(), ["Today?"]);
  assert.equal(root.querySelectorAll('[data-slot="transcript"] [role="button"]').length, 1);
});

test("transcript on its own: currentTime and onSeek", async () => {
  const time = signal(0);
  const seeks: number[] = [];
  const { container, unmount } = render(() => (
    <Transcript currentTime={time()} onSeek={(value) => seeks.push(value)}>
      <Transcript.Turn speaker="Maya">
        <Transcript.Word start={0}>Good</Transcript.Word> <Transcript.Word start={1.5}>morning</Transcript.Word>
      </Transcript.Turn>
    </Transcript>
  ));
  cleanups.push(unmount);
  await flush();
  const active = () => [...container.querySelectorAll("[data-active]")].map((element) => element.textContent);
  assert.deepEqual(active(), []);
  time.set(2);
  await flush();
  assert.deepEqual(active(), ["morning"]);
  container.querySelector<HTMLElement>("[data-word]")!.click();
  assert.deepEqual(seeks, [0]);
});

test("labels: own texts, live; a button keeps its own name and can be disabled alone", async () => {
  const play = signal("Грати");
  const labels = { pause: "Пауза", mute: "Без звуку", position: "Позиція", positionOf: (time: string, all: string) => `${time} з ${all}`, player: "Запис" };
  const { root, part, slider } = await setup(() => <AudioPlayer src="/a.mp3" labels={{ ...labels, play: play(), speed: (rate) => `Швидкість ${rate}` }} />);
  assert.equal(root.getAttribute("aria-label"), "Запис");
  assert.equal(part("audio-player-play-button")!.getAttribute("aria-label"), "Грати");
  assert.equal(part("audio-player-speed-button")!.getAttribute("aria-label"), "Швидкість 1");
  assert.equal(part("audio-player-volume-button")!.getAttribute("aria-label"), "Без звуку");
  assert.equal(slider.getAttribute("aria-label"), "Позиція");
  assert.equal(slider.getAttribute("aria-valuetext"), "0:00 з 1:40");
  play.set("Старт");
  await flush();
  assert.equal(part("audio-player-play-button")!.getAttribute("aria-label"), "Старт");

  const own = await setup(() => (
    <AudioPlayer src="/b.mp3">
      <AudioPlayer.PlayButton aria-label="Play the call" />
      <AudioPlayer.VolumeButton isDisabled />
      <AudioPlayer.Waveform />
    </AudioPlayer>
  ));
  assert.equal(own.play.getAttribute("aria-label"), "Play the call");
  assert.ok(own.part("audio-player-volume-button")!.hasAttribute("disabled"));
  assert.ok(!own.play.hasAttribute("disabled"));
});

test("labels: error texts, and the transcript in its own words", async () => {
  const { media, part, root } = await setup(() => (
    <AudioPlayer src="/a.mp3" labels={{ errorTitle: "Немає звуку", errorDescription: "Файл не відкрився.", retry: "Ще раз" }}>
      <AudioPlayer.Controls />
      <AudioPlayer.Error />
      <Transcript words={[{ text: "Hi", start: 12 }]} labels={{ transcript: "Текст", hint: "Стрілки", playFrom: (time) => `Грати з ${time}` }} />
    </AudioPlayer>
  ));
  const transcript = root.querySelector<HTMLElement>("[data-slot=transcript]")!;
  assert.equal(transcript.getAttribute("aria-label"), "Текст");
  assert.match(transcript.textContent!, /Стрілки/);
  media.fail(4);
  await flush();
  const error = part("audio-player-error")!.textContent!;
  assert.match(error, /Немає звуку/);
  assert.match(error, /Файл не відкрився\./);
  assert.match(error, /Ще раз/);
});
