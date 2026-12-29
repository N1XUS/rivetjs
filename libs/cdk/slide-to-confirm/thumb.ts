import { clamp, springValue } from "../gestures/index.tsx";
import type { SlideBar } from "./bar.ts";
import { buzz } from "./feedback.ts";
import type { SlideKey } from "./keys.ts";
import { poseThumb, shareOf } from "./thumb-pose.ts";
import type { SlideToConfirmOptions } from "./types.ts";

/** The end counts from this share of the way on. */
const NEAR = 0.92;
/** So many arrow keys go from one end to the other. */
const STEPS = 5;

/** The thumb: where it is, where the keys have sent it, and what a screen reader hears about it. */
export interface SlideThumb {
  /** Tells that it is so close to the end that letting go confirms. */
  readonly isNear: boolean;
  /** Tells that the keys have sent it away from the start. */
  readonly isSent: boolean;
  /** Tells that the keys have sent it to the end, and a press may confirm. */
  readonly isSentToEnd: boolean;
  /** A finger takes it where it is. */
  take(): void;
  /** The finger has moved this far from where it took it. */
  drag(dx: number): void;
  /** Tells whether letting go with this speed confirms. */
  reaches(speed: number): boolean;
  /** Moves it for a key. */
  send(key: SlideKey): void;
  /** Shows with a small jump which way it goes. */
  hop(): void;
  /** Lets it spring back to the start. */
  back(velocity?: number): void;
  /** Puts it at one of the ends, at once. */
  put(isAtEnd: boolean): void;
  /** Stays where it is, for good. */
  stop(): void;
}

/** Creates the thumb of a bar. `onProgress` is asked for once: following every frame costs the page. */
export function createThumb(bar: SlideBar, options: SlideToConfirmOptions): SlideThumb {
  const { root, thumb: element } = bar;
  let isNear = false;
  /** Where a finger has taken it. */
  let from = 0;
  /** Where the keys have sent it. It may still be on its way. */
  let goal = 0;

  /** Tells the page and the app how far it is. */
  const report = (value: number): void => {
    const progress = shareOf(bar, value);
    root.style.setProperty("--slide-progress", progress.toFixed(3));
    options.onProgress?.(progress);
  };
  const spring = springValue(0, {
    pose: (value) => poseThumb(bar, value),
    follow: options.onProgress ? report : undefined,
  });

  /** Marks that letting go confirms, and says it to the hand. */
  const setNear = (isOn: boolean): void => {
    if (isOn === isNear) return;
    isNear = isOn;
    root.toggleAttribute("data-near", isOn);
    if (isOn) buzz(options, 10);
  };
  /** Says the value to a screen reader. */
  const speak = (value: number): void => {
    const percent = Math.round(shareOf(bar, value) * 100);
    const isReady = percent >= NEAR * 100;
    const usual = isReady ? "Press Enter to confirm" : `${percent}%`;
    element.setAttribute("aria-valuenow", String(percent));
    element.setAttribute("aria-valuetext", options.valueText?.(percent, isReady) ?? usual);
  };
  /** Finds where a key sends it. */
  const goalOf = (key: SlideKey): number => {
    if (key === "start") return 0;
    if (key === "end") return bar.longest();
    const step = bar.longest() / STEPS;
    return clamp(key === "forward" ? goal + step : goal - step, 0, bar.longest());
  };

  const thumb: SlideThumb = {
    get isNear() {
      return isNear;
    },
    get isSent() {
      return goal > 0;
    },
    get isSentToEnd() {
      return isNear && goal >= bar.longest() * NEAR;
    },
    take() {
      from = spring.get();
      spring.stop();
      bar.wake();
    },
    drag(dx) {
      const value = clamp(from + bar.sign * dx, 0, bar.longest());
      spring.set(value);
      setNear(value > bar.longest() * NEAR);
    },
    reaches: (speed) => (isNear ? speed > -500 : spring.get() + speed * 0.08 > bar.longest()),
    send(key) {
      bar.wake();
      goal = goalOf(key);
      speak(goal);
      setNear(goal > bar.longest() * NEAR);
      spring.to(goal, { stiffness: 600, damping: 50, onRest: goal ? undefined : bar.rest });
    },
    hop() {
      bar.wake();
      spring.to(0, { velocity: 420, stiffness: 240, damping: 18, onRest: bar.rest });
    },
    back(velocity) {
      goal = 0;
      setNear(false);
      speak(0);
      spring.to(0, { velocity, stiffness: 240, damping: 22, onRest: bar.rest });
    },
    put(isAtEnd) {
      setNear(isAtEnd);
      goal = isAtEnd ? bar.longest() : 0;
      spring.set(goal);
      speak(goal);
    },
    stop: () => spring.stop(),
  };
  return thumb;
}
