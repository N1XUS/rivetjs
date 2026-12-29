import { clamp, directionOf, springValue } from "../gestures/index.tsx";
import { createLabelsCopy } from "./labels-copy.ts";

/** How much smaller the button is when it is pressed all the way. */
const SQUEEZE = 0.03;
/** The spring that takes fill and button back after letting go. */
const BACK = { velocity: 0, stiffness: 180, damping: 24 };

/** What is seen of the time: the fill or the ring, and how far the button is pressed in. */
export interface HoldFill {
  /** Gets everything ready for a run, before the state changes. */
  prepare: () => void;
  /** Runs to the end. `start`: when it was, or would have been, at 0. Returns the milliseconds that are left. */
  run: (start: number, duration: number) => number;
  /** Stops where it is, and returns how much is filled: 0 to 1. */
  stop: () => number;
  /** Fills it all, and lets the button come out again. */
  complete: () => void;
  /** Goes back to empty with a spring. */
  goBack: () => void;
  /** Empties it at once and leaves nothing behind. */
  destroy: () => void;
}

/** A run to the end, on its way. */
interface Run {
  /** When it was, or would have been, at 0. */
  start: number;
  /** Milliseconds from empty to full. */
  duration: number;
  /** What the browser plays: one for each element that moves. */
  animations: Animation[];
}

/** An element with the styles it has at one value. */
type Styled = [HTMLElement, Record<string, string | number>];

/** Moves the fill or the ring. One linear animation that runs off the main thread; letting go turns it into a spring. */
export function createFill(button: HTMLElement): HoldFill {
  /** Finds a part of the button by its attribute. */
  const part = (name: string): HTMLElement | null => button.querySelector<HTMLElement>(`[data-hold-${name}]`);
  const fill = part("fill");
  const content = part("fill-content");
  const rings = [...button.querySelectorAll<HTMLElement>("[data-hold-ring] > *")];
  const labels = createLabelsCopy(part("labels"), content);
  let sign: 1 | -1 = 1;
  let run: Run | undefined;

  /** The fill comes in from the side, and its content stands still on it. */
  const pose = (value: number): Styled[] => {
    const share = clamp(value, 0, 1);
    const parts: Styled[] = [];
    if (fill) parts.push([fill, { transform: shift(share, -sign) }]);
    if (content) parts.push([content, { transform: shift(share, sign) }]);
    rings.forEach((ring, i) => parts.push(...turnHalf(ring, clamp(share * 2 - i, 0, 1))));
    return parts;
  };
  /** The button gets a little smaller under the finger. */
  const squeeze = (value: number): Styled[] => [
    [button, { transform: value ? `scale(${1 - SQUEEZE * clamp(value, 0, 1)})` : "" }],
  ];
  const filled = springValue(0, { pose, precision: 0.01 });
  /** How far the button is pressed in. It comes out again when the time is over, the fill stays. */
  const pressed = springValue(0, { pose: squeeze, precision: 0.01 });

  /** How much is filled at this moment, by the clock or by the spring. */
  const progress = (): number =>
    run ? clamp((performance.now() - run.start) / run.duration, 0, 1) : filled.get();

  const self: HoldFill = {
    prepare() {
      sign = directionOf(button);
      button.setAttribute("data-active", "");
      labels.show();
    },
    run(start, duration) {
      const first = clamp((performance.now() - start) / duration, 0, 1);
      const left = (1 - first) * duration;
      run = { start, duration, animations: [] };
      // Not a decoration: with reduced motion it still shows how long to hold.
      if (typeof button.animate === "function") {
        run.animations = playFrom(first, left, (value) => [...pose(value), ...squeeze(value)]);
      }
      return left;
    },
    stop() {
      const value = progress();
      const last = run;
      run = undefined;
      filled.set(value);
      if (last) pressed.set(value);
      last?.animations.forEach((animation) => animation.cancel());
      return value;
    },
    complete() {
      filled.set(1);
      pressed.to(0, { velocity: 0, damping: 24 });
    },
    goBack() {
      button.setAttribute("data-active", "");
      pressed.to(0, BACK);
      filled.to(0, {
        ...BACK,
        onRest: () => {
          button.removeAttribute("data-active");
          labels.hide();
        },
      });
    },
    destroy() {
      filled.set(0);
      pressed.set(0);
      labels.hide();
    },
  };
  return self;
}

/** Out by its own width. One pixel more: buttons are rarely a whole number of pixels wide, and the rest would shine through. */
const shift = (share: number, side: number): string =>
  `translate3d(calc(${side * (1 - share) * 100}% + ${side * (1 - share)}px), 0, 0)`;

/** Each half of the ring turns behind a still window: the first one in the first half of the time. */
const turnHalf = (ring: HTMLElement, share: number): Styled[] => [
  [ring, { transform: `rotate(${(share - 1) * 180}deg)` }],
  [ring.parentElement!, { opacity: share ? 1 : 0 }],
];

/** Plays a pose from the share `first` to the end, evenly, in `duration` milliseconds. */
function playFrom(first: number, duration: number, poseAt: (value: number) => Styled[]): Animation[] {
  // Half way the ring changes over, so that moment needs a keyframe of its own.
  const stops = first < 0.5 ? [first, 0.5, 1] : [first, 1];
  const poses = stops.map(poseAt);
  /** When a stop is reached, as a share of the way that is left. */
  const offsetOf = (at: number): number => (first < 1 ? (stops[at]! - first) / (1 - first) : at);
  return poses[0]!.map(([element], i) => {
    const frames = poses.map((parts, at) => ({ ...atOnce(parts[i]![1]), offset: offsetOf(at) }));
    return element.animate(frames as Keyframe[], { duration, fill: "forwards" });
  });
}

/** A half of the ring is there at once when its time begins, it does not fade in. */
const atOnce = (style: Styled[1]): Styled[1] =>
  "opacity" in style ? { ...style, easing: "steps(1, start)" } : style;
