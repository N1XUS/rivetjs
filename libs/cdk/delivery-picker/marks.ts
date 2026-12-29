import { pairValue, springValue } from "../gestures/index.tsx";
import type { DeliveryParts } from "./parts.ts";
import { optionPlace } from "./plan.ts";
import type { DeliveryView } from "./view.ts";

const TRAVEL = { stiffness: 380, damping: 34 };

/**
 * The circle under the chosen day and the ring around the chosen option. At rest their places come from variables on the root, so
 * nothing has to be measured when the page gets wider. The sums of the poses stand in the CSS of ui once more: change both.
 */
export function createMarks(root: HTMLElement, parts: DeliveryParts, first: DeliveryView) {
  /** Looked up once per flight, not for every frame of it. */
  let circle: HTMLElement | null = null;
  let dates: HTMLElement | null = null;
  let ring: HTMLElement | null = null;
  let dayCount = first.days.length;

  // A round window over dates that stand still: it goes one way, what is in it the other. Safari cuts an animated `clip-path` with
  // the page's script. `--delivery-side` is -1 where the days run from right to left.
  const circleAt = springValue(chosenDay(first), {
    precision: 0.005,
    pose(at) {
      if (!circle || !dates) return [];
      const middle = ((at + 0.5) / Math.max(1, dayCount) - 0.5) * 100;
      return [
        [circle, { transform: aside(middle) }],
        [dates, { transform: aside(-middle) }],
      ];
    },
  });
  const ringAt = pairValue(optionPlace(Math.max(0, chosenOption(first)), first.options.length), {
    precision: () => 0.005,
    pose(column, row) {
      if (!ring) return [];
      const x = `${steps(column)} * var(--delivery-side, 1))`;
      return [[ring, { transform: `translate3d(${x}, ${steps(row)}), 0)` }]];
    },
  });

  /** Hands the place of the circle back to the variables. */
  const clearCircle = (): void => {
    parts.get("circle")?.style.removeProperty("transform");
    parts.get("lit")?.style.removeProperty("transform");
  };
  /** Hands the place of the ring back to the variables. */
  const clearRing = (): void => void parts.get("mark")?.style.removeProperty("transform");

  /** Lets the circle travel to the chosen day, or puts it there when these are other days. */
  const moveCircle = (before: DeliveryView, now: DeliveryView): void => {
    circle = parts.get("circle");
    dates = parts.get("lit");
    dayCount = now.days.length;
    const [from, to] = [chosenDay(before), chosenDay(now)];
    if (!hasSameDays(before, now)) {
      circleAt.set(to);
      clearCircle();
    } else if (to >= 0 && to !== from) {
      if (!circleAt.isMoving) circleAt.set(from < 0 ? to : from);
      circleAt.to(to, { ...TRAVEL, onRest: clearCircle });
    }
  };

  /** Lets the ring travel to the chosen option, along rows and columns. */
  const moveRing = (before: DeliveryView, now: DeliveryView): void => {
    const [from, to] = [chosenOption(before), chosenOption(now)];
    if (to < 0 || to === from) return;
    ring = parts.get("mark");
    const count = now.options.length;
    if (!ringAt.isMoving) ringAt.set(...optionPlace(from < 0 ? to : from, count));
    ringAt.to(optionPlace(to, count), { ...TRAVEL, onRest: clearRing });
  };

  return {
    /** Goes from the choice of one view to that of the next. */
    move(before: DeliveryView, now: DeliveryView): void {
      writePlaces(root, now);
      moveCircle(before, now);
      // Other days are another picture: there the ring stands at once.
      if (hasSameDays(before, now)) moveRing(before, now);
    },

    /** Stops the motion and removes the styles it wrote. */
    destroy(): void {
      circleAt.stop();
      ringAt.stop();
      clearCircle();
      clearRing();
    },
  };
}

/** Writes the places of what is chosen into variables, and whether anything is. */
function writePlaces(root: HTMLElement, view: DeliveryView): void {
  const [day, option] = [chosenDay(view), chosenOption(view)];
  const [column, row] = optionPlace(Math.max(0, option), view.options.length);
  root.style.setProperty("--delivery-day", String(Math.max(0, day)));
  root.style.setProperty("--delivery-option-column", String(column));
  root.style.setProperty("--delivery-option-row", String(row));
  root.toggleAttribute("data-none", day < 0);
  root.toggleAttribute("data-no-option", option < 0);
}

/** Finds the place of the chosen day in a view, -1 without one. */
export const chosenDay = (view: DeliveryView): number => view.days.findIndex((day) => day.isChosen);

/** Finds the place of the chosen option in a view, -1 without one. */
export const chosenOption = (view: DeliveryView): number =>
  view.options.findIndex((option) => option?.isChosen);

/** Tells whether the days are the ones from before, so that their places can be compared. */
const hasSameDays = (before: DeliveryView, now: DeliveryView): boolean =>
  before.days.length === now.days.length && before.days[0]?.date === now.days[0]?.date;

/** Moves something sideways by a part of its own width, in the direction the days run. */
const aside = (percent: number): string =>
  `translateX(calc(${percent.toFixed(3)}% * var(--delivery-side, 1)))`;

/** Opens a `calc` over a number of steps, each as long as one option and the gap after it. */
const steps = (count: number): string => `calc(${count.toFixed(4)} * (100% + var(--delivery-gap, 8px))`;
