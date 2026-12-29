import { signal, untrack } from "@rivetjs/reactivity";

/** Where the position comes from. */
interface PositionSources {
  /** The element that plays, once it is in the page. */
  audio: () => HTMLAudioElement | undefined;
  /** Length in seconds, 0 while unknown. */
  duration: () => number;
}

/** The time that is shown: that of the sound, or the one under a pointer. */
export interface Position {
  /** Whole seconds, for text. Tracked. */
  seconds: () => number;
  /** The exact time that is shown. Not tracked. */
  now: () => number;
  /** Writes the time everywhere: whole seconds, `--audio-progress`, watchers. */
  show: () => void;
  /** Shows the time on every frame from now on, or once and no more. */
  setRunning: (isRunning: boolean) => void;
  /** Shows this time in place of that of the sound; `undefined` goes back. */
  hold: (time: number | undefined) => void;
  /** Goes back to the time of the sound with the next `show`. */
  letGo: () => void;
  /** Whether a pointer decides which time is shown. */
  isHeld: () => boolean;
  /** Runs `fn` with each time that is shown. Returns a function that ends it. */
  watch: (fn: (time: number) => void) => () => void;
}

/** Shows the time of a sound. It moves every frame, so it goes to CSS and never through a signal. */
export function createPosition({ audio, duration }: PositionSources): Position {
  const seconds = signal(0);
  const watchers = new Set<(time: number) => void>();
  const progress = createProgress(audio);
  let held: number | undefined;
  /** The frame that is requested, 0 while nothing plays. */
  let frame = 0;

  /** Shows the time, and asks for the next frame. */
  const run = (): void => {
    position.show();
    frame = requestAnimationFrame(run);
  };

  const position: Position = {
    seconds,
    now: () => held ?? audio()?.currentTime ?? 0,
    show() {
      const time = position.now();
      const total = untrack(duration);
      // The clock may stand a rounding error before a whole second.
      const whole = Math.floor(time + 0.001);
      if (whole !== untrack(seconds) || !frame) {
        seconds.set(whole);
        progress.findTargets();
      }
      progress.write(total ? Math.min(1, time / total).toFixed(3) : "0");
      for (const watcher of watchers) watcher(time);
    },
    setRunning(isRunning) {
      cancelAnimationFrame(frame);
      frame = 0;
      if (isRunning) run();
      else position.show();
    },
    hold(time) {
      held = time;
      position.show();
    },
    letGo() {
      held = undefined;
    },
    isHeld: () => held !== undefined,
    watch(fn) {
      watchers.add(fn);
      fn(position.now());
      return () => void watchers.delete(fn);
    },
  };
  return position;
}

/** The elements that get `--audio-progress`, and what they have. */
interface Progress {
  /** Looks for them again: an app may add or remove some at any time. */
  findTargets: () => void;
  /** Writes the played share, 0 to 1, where it is not there yet. */
  write: (share: string) => void;
}

/** Writes the played share to every `[data-audio-progress]` inside the player. */
function createProgress(audio: () => HTMLAudioElement | undefined): Progress {
  let targets: HTMLElement[] = [];
  let written = "";
  const progress: Progress = {
    findTargets() {
      const player = audio()?.closest("[data-audio-player]");
      targets = player ? [...player.querySelectorAll<HTMLElement>("[data-audio-progress]")] : [];
      written = "";
    },
    write(share) {
      if (share === written) return;
      written = share;
      for (const target of targets) target.style.setProperty("--audio-progress", share);
    },
  };
  return progress;
}
