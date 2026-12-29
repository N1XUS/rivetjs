// A bar for the volume: a finger moves it from where it is, a tap on its upper or lower half makes one step.
import { attachDrag, clamp, springValue, tick, type Gesture } from "../gestures/index.tsx";

/** What the bar asks its component for, and what it tells it. */
export interface TvVolumeOptions {
  /** The volume of the app, 0 to 1. */
  readonly volume: number;
  /** Whether finger and taps do nothing. */
  readonly isDisabled?: boolean;
  /** More elements that show the same level. */
  levels?: () => Iterable<HTMLElement>;
  /** Called with whole percents, also while the finger moves. */
  onChange: (volume: number) => void;
}

/** What a component does with its bar. */
export interface TvVolumeController extends Gesture {
  /** Takes over what the range input says now. */
  input(): void;
  /** Goes to the volume of the app, unless a finger is on the bar. */
  refresh(): void;
}

/** What a finger on the bar began with. */
interface Held {
  /** The level it found, 0 to 1. */
  from: number;
  /** The height of the bar in pixels. */
  height: number;
}

/** How much a tap on one half of the bar changes. */
const STEP = 0.05;
const controllers = new WeakMap<HTMLElement, TvVolumeController>();

/** Makes an element a bar for the volume. Its level, `[data-tv-level]`, and its input may be missing. */
export function attachTvVolume(root: HTMLElement, options: TvVolumeOptions): TvVolumeController {
  const existing = controllers.get(root);
  if (existing) return existing;
  // Without one there are no keys, and everything else works.
  const input =
    root.querySelector<HTMLInputElement>("[data-tv-input]") ?? root.ownerDocument.createElement("input");
  /** What was said last. */
  let volume = options.volume;
  let held: Held | undefined;

  const shown = springValue(volume, {
    precision: 0.004,
    pose(share) {
      const style = { transform: tvLevelPlace(share) };
      const levels = [
        ...root.querySelectorAll<HTMLElement>("[data-tv-level]"),
        ...(options.levels?.() ?? []),
      ];
      return levels.map((element) => [element, style] as const);
    },
  });
  /** Tells the app. Whole numbers: a remote says 32, not 32.4. */
  const tell = (next: number): void => {
    const round = Math.round(next * 100) / 100;
    if (round === volume) return;
    if (round === 0 || round === 1) tick();
    volume = round;
    options.onChange(round);
  };
  /** Goes to a volume that was chosen without a finger on the bar. */
  const step = (next: number): void => {
    tell(clamp(next, 0, 1));
    shown.to(volume, { stiffness: 320, damping: 32 });
  };
  /** Gives the input the volume, for the next key. */
  const writeInput = (): void => {
    input.value = String(Math.round(volume * 100));
  };

  const drag = attachDrag(root, {
    canStart: () => !options.isDisabled,
    onStart() {
      const height = root.offsetHeight || 1;
      shown.stop();
      held = { from: shown.get(), height };
      root.toggleAttribute("data-held", true);
    },
    onMove({ y }) {
      if (!held) return;
      const next = clamp(held.from - y / held.height, 0, 1);
      shown.set(next);
      tell(next);
    },
    onEnd() {
      held = undefined;
      root.removeAttribute("data-held");
      writeInput();
    },
    onTap(event) {
      const box = root.getBoundingClientRect();
      const isUpperHalf = event.clientY < box.top + box.height / 2;
      step(volume + (isUpperHalf ? STEP : -STEP));
      writeInput();
    },
  });
  const self: TvVolumeController = {
    press: drag.press,
    cancel: drag.cancel,
    input: () => step(input.valueAsNumber / 100),
    refresh() {
      if (held || options.volume === volume) return;
      volume = options.volume;
      writeInput();
      shown.to(volume, { stiffness: 300, damping: 32 });
    },
    destroy() {
      drag.destroy();
      shown.stop();
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}

/** The place of a level. The server writes the same. */
export const tvLevelPlace = (volume: number): string => `translateY(${((1 - volume) * 100).toFixed(2)}%)`;
