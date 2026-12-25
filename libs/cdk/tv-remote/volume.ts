// A bar for the volume: a finger moves it from where it is, a tap on its upper or lower half makes one step.
//   [data-tv-volume]                 `data-held` while a finger is on it
//     [data-tv-level]                moves down by what is missing; there may be another one on the picture of the screen (`levels`)
//     input[type=range]              0 to 100: keys and assistive technology
import { attachDrag, clamp, springValue, tick, type Gesture } from "../gestures/index.tsx";

export interface TvVolumeOptions {
  /** 0 to 1. */
  readonly volume: number;
  readonly isDisabled?: boolean;
  /** More elements that show the same level. */
  levels?: () => Iterable<HTMLElement>;
  onChange: (volume: number) => void;
}

export interface TvVolumeController extends Gesture {
  /** `input` of the range input. */
  input(): void;
  /** The volume changed. */
  refresh(): void;
}

const STEP = 0.05;
const controllers = new WeakMap<HTMLElement, TvVolumeController>();

export function attachTvVolume(root: HTMLElement, options: TvVolumeOptions): TvVolumeController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const level = root.querySelector<HTMLElement>("[data-tv-level]")!;
  const input = root.querySelector<HTMLInputElement>("input[type=range]")!;
  let from = 0;
  let height = 1;
  let isHeld = false;
  /** What was said last. */
  let volume = options.volume;

  const shown = springValue(volume, {
    precision: 0.004,
    pose(share) {
      const style = { transform: tvLevelPlace(share) };
      return [level, ...(options.levels?.() ?? [])].map((element) => [element, style] as const);
    },
  });
  const tell = (next: number): void => {
    // Whole numbers: a remote says 32, not 32.4.
    const round = Math.round(next * 100) / 100;
    if (round === volume) return;
    if (round === 0 || round === 1) tick();
    volume = round;
    options.onChange(round);
  };
  const step = (next: number): void => {
    tell(clamp(next, 0, 1));
    shown.to(volume, { stiffness: 320, damping: 32 });
  };
  const drag = attachDrag(root, {
    canStart: () => !options.isDisabled,
    onStart() {
      height = root.offsetHeight || 1;
      shown.stop();
      from = shown.get();
      isHeld = true;
      root.toggleAttribute("data-held", true);
    },
    onMove({ y }) {
      const next = clamp(from - y / height, 0, 1);
      shown.set(next);
      tell(next);
    },
    onEnd() {
      isHeld = false;
      root.removeAttribute("data-held");
      input.value = String(Math.round(volume * 100));
    },
    onTap(event) {
      const box = root.getBoundingClientRect();
      step(volume + (event.clientY < box.top + box.height / 2 ? STEP : -STEP));
      input.value = String(Math.round(volume * 100));
    },
  });
  const self: TvVolumeController = {
    press: drag.press,
    cancel: drag.cancel,
    input: () => step(input.valueAsNumber / 100),
    refresh() {
      if (isHeld || options.volume === volume) return;
      volume = options.volume;
      input.value = String(Math.round(volume * 100));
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
