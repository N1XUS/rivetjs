// A media element whose clock the test turns: happy-dom has `<audio>` without playback.
export interface FakeAudio {
  element: HTMLAudioElement;
  /** The file loaded: its length is known. */
  load(duration: number): void;
  /** Plays for `seconds` of the recording. */
  advance(seconds: number): void;
  fail(code: number, message?: string): void;
  /** What the next `play()` rejects with. */
  refuse: string | undefined;
  /** `play()` waits for the sound, as with a slow connection; a pause or another load rejects it with an `AbortError`. */
  hold: boolean;
  loads: number;
}

export function fakeAudio(element: HTMLAudioElement): FakeAudio {
  const event = (type: string) => element.dispatchEvent(new (element.ownerDocument.defaultView as unknown as { Event: typeof Event }).Event(type));
  const state = { paused: true, ended: false, time: 0, duration: NaN, muted: false, rate: 1, error: null as { code: number; message: string } | null };
  const define = (name: string, get: () => unknown, set?: (value: never) => void) => Object.defineProperty(element, name, { configurable: true, get, set });
  define("paused", () => state.paused);
  define("ended", () => state.ended);
  define("duration", () => state.duration);
  define("error", () => state.error);
  define(
    "currentTime",
    () => state.time,
    (value: number) => {
      state.time = value;
      state.ended = false;
      event("seeked");
    },
  );
  define(
    "muted",
    () => state.muted,
    (value: boolean) => {
      state.muted = value;
      event("volumechange");
    },
  );
  define(
    "playbackRate",
    () => state.rate,
    (value: number) => {
      state.rate = value;
      event("ratechange");
    },
  );
  let abort: (() => void) | undefined;
  const interrupt = () => {
    abort?.();
    abort = undefined;
  };
  const fake: FakeAudio = {
    element,
    refuse: undefined,
    hold: false,
    loads: 0,
    load(duration) {
      state.duration = duration;
      event("durationchange");
      event("canplay");
      if (!state.paused) event("playing");
    },
    advance(seconds) {
      if (state.paused) return;
      state.time = Math.min(state.duration, state.time + seconds * state.rate);
      event("timeupdate");
      if (state.time < state.duration) return;
      state.ended = state.paused = true;
      event("pause");
      event("ended");
    },
    fail(code, message = "broken") {
      state.error = { code, message };
      event("error");
    },
  };
  element.play = () => {
    if (fake.refuse) return Promise.reject(Object.assign(new Error(fake.refuse), { name: fake.refuse }));
    if (!state.paused) return Promise.resolve();
    if (state.ended) state.time = 0;
    state.paused = state.ended = false;
    event("play");
    if (fake.hold) return new Promise((_, reject) => (abort = () => reject(Object.assign(new Error("interrupted"), { name: "AbortError" }))));
    return Promise.resolve();
  };
  element.pause = () => {
    if (state.paused) return;
    state.paused = true;
    event("pause");
    interrupt();
  };
  element.load = () => {
    fake.loads++;
    state.error = null;
    state.paused = true;
    state.time = 0;
    state.duration = NaN;
    event("emptied");
    interrupt();
  };
  return fake;
}
