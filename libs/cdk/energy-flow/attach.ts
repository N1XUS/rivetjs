import {
  attachDrag,
  clamp,
  moveFocus,
  springValue,
  type Gesture,
  type SpringOptions,
} from "../gestures/index.tsx";
import { createDrift } from "./drift.ts";
import { createHours } from "./hours.ts";
import { collectParts } from "./parts.ts";
import type { EnergyFlowController, EnergyFlowOptions } from "./types.ts";
import { createView } from "./view.ts";

const controllers = new WeakMap<HTMLElement, EnergyFlowController>();

/** A day of power under a finger: streams that widen and thin out as the time goes by. Its parts are listed in CLAUDE.md. */
export function attachEnergyFlow(root: HTMLElement, options: EnergyFlowOptions): EnergyFlowController {
  const existing = controllers.get(root);
  if (existing) return existing;

  let parts = collectParts(root);
  const hours = createHours(options);
  const drift = createDrift();
  const view = createView({ root, options, hours, parts: () => parts, time: () => time.get() });
  /** The moment that is seen, in hours. */
  const time = springValue(0, { precision: 0.02, draw: view.paint });
  /** Where the time goes, in hours. */
  let aim = hours.of(options.at ?? options.now);
  let isDragging = false;

  view.read();
  time.set(aim);
  view.open();

  /** Lets the dots drift, as something has changed. */
  const flow = (): void => drift.start(parts.streams.flatMap(({ dots }) => dots ?? []));
  /** Tells the slider where the time goes. Never on the way or under a finger: the next key counts from here, and it is laid out again. */
  const mark = (): void => {
    if (parts.input) parts.input.value = hours.toSteps(aim);
  };
  /** Runs to a moment, and says so to the slider. */
  const go = (goal: number, spring: SpringOptions): void => {
    aim = goal;
    mark();
    time.to(goal, spring);
    flow();
  };

  /** Lets a finger on the day move the time. */
  const follow = (day: HTMLElement): Gesture => {
    let width = 0;
    let from = 0;
    return attachDrag(day, {
      axis: "x",
      onStart() {
        width = day.clientWidth || 1;
        from = time.get();
        time.stop();
        isDragging = true;
        root.toggleAttribute("data-dragging", true);
        flow();
      },
      onMove({ x }) {
        aim = clamp(from + (x / width) * hours.last(), 0, hours.last());
        time.set(aim);
        flow();
      },
      onEnd({ vx }) {
        isDragging = false;
        root.removeAttribute("data-dragging");
        const velocity = (vx / width) * hours.last();
        const goal = hours.settle(time.get() + velocity * 0.16);
        go(goal, { velocity, stiffness: 120, damping: 22 });
      },
      onTap(event) {
        const box = day.getBoundingClientRect();
        const share = (event.clientX - box.left) / (box.width || 1);
        go(hours.settle(share * hours.last()), { stiffness: 170, damping: 26 });
      },
    });
  };

  let drag = parts.day && follow(parts.day);
  /** Looks for the parts again: an app may have drawn others. */
  const recollect = (): void => {
    const { day } = parts;
    parts = collectParts(root);
    if (parts.day === day) return;
    drag?.destroy();
    drag = parts.day && follow(parts.day);
  };
  /** Runs to a moment somebody else asks for, `null` is now. */
  const look = (at: number | null): void => {
    recollect();
    const goal = at === null ? hours.now() : clamp(hours.of(at), 0, hours.last());
    if (isDragging || view.isTold(at) || Math.abs(goal - aim) < 0.001) return;
    go(goal, { stiffness: 90, damping: 19 });
  };

  const controller: EnergyFlowController = {
    press(event) {
      recollect();
      drag?.press(event);
    },
    cancel: () => drag?.cancel(),
    input() {
      recollect();
      if (!parts.input) return;
      aim = hours.fromSteps(parts.input.valueAsNumber);
      time.to(aim, { stiffness: 320, damping: 36 });
      flow();
    },
    goNow() {
      look(null);
      // The button goes away.
      moveFocus(parts.input);
    },
    look,
    refresh() {
      recollect();
      view.read();
      if (!view.isAway() && !time.isMoving && !isDragging) {
        aim = hours.now();
        time.set(aim);
        mark();
      }
      view.blend();
      flow();
    },
    destroy() {
      drag?.destroy();
      time.stop();
      view.stop();
      drift.stop();
      controllers.delete(root);
    },
  };
  controllers.set(root, controller);
  return controller;
}
