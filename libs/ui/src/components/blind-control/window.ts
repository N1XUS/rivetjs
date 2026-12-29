import { attachBlindControl } from "@rivetjs/cdk/blind-control";
import type { BlindControlController } from "@rivetjs/cdk/blind-control";
import { signal, untrack } from "@rivetjs/reactivity";

import type { BlindControlRootProps } from "./root-props.ts";
import type { BlindValues } from "./values.ts";

/** The motor is this close to where it was asked to go: say where, not that it moves. */
export const NEAR = 0.03;
/** The way of the rail, in pixels: the height of the window less a pile of slats. As in the stylesheet. */
const TRAVEL = 174;
/** Milliseconds a blind that is on its way needs to be at the hand. */
const CATCH = 160;

/** The window as it is drawn, and the hand on it. */
export interface BlindWindow {
  /** Whether somebody pulls the blind right now. */
  isHeld(): boolean;
  /** The level a scene is drawn with. */
  firstOpen(): number;
  /** The tilt a scene is drawn with. */
  firstTilt(): number;
  /** The gestures on the window that is there now, attached when they are needed first. */
  controller(): BlindControlController | undefined;
  /** Moves the drawn blind there, as fast as a motor or as the hand. */
  drawLevel(scene: HTMLElement, next: number): void;
  /** Remembers the tilt for a scene that is drawn later. */
  keepTilt(next: number): void;
  /** Lets go of the window. */
  destroy(): void;
}

/** The elements of the window, which an app may take away and draw again. */
interface WindowElements {
  /** Has the numbers for the stylesheet. */
  scene: () => HTMLElement | undefined;
  /** Takes the gestures of the hand. */
  pane: () => HTMLElement | undefined;
}

/** Writes level and tilt into the scene: the level with the time a motor needs, the tilt by a spring. */
export function createBlindWindow(
  props: BlindControlRootProps,
  values: BlindValues,
  { pane, scene }: WindowElements,
): BlindWindow {
  const isHeld = signal(false);
  const firstOpen = signal(untrack(values.value));
  const firstTilt = signal(untrack(values.tilt));
  let controller: BlindControlController | undefined;
  let attachedTo: HTMLElement | undefined;
  /** Until then a blind that was on its way comes to the hand that took it. */
  let caughtUntil = 0;
  /** Where the blind is drawn, also on its way. */
  const drawnLevel = (): number =>
    parseFloat(getComputedStyle(untrack(scene)!).getPropertyValue("--blind-control-open"));
  /** Attaches the gestures to a window. */
  const attach = (element: HTMLElement): BlindControlController =>
    attachBlindControl(element, {
      level: () => untrack(values.wanted),
      tilt: firstTilt(),
      travel: () => TRAVEL,
      get isDisabled() {
        return untrack(() => props.isDisabled);
      },
      onLevel(next) {
        if (!untrack(isHeld)) {
          const isOnItsWay = Math.abs(drawnLevel() - untrack(values.wanted)) > NEAR;
          caughtUntil = performance.now() + (isOnItsWay ? CATCH : 0);
        }
        isHeld.set(true);
        values.move(Math.round(next * 100) / 100);
      },
      onLevelEnd() {
        isHeld.set(false);
        props.onChangeEnd?.(untrack(values.wanted));
      },
      drawTilt: (next) => scene()?.style.setProperty("--blind-control-tilt", next.toFixed(4)),
      onTilt: values.turn,
      onTiltEnd: (next) => props.onTiltChangeEnd?.(next),
    });
  /** Milliseconds from where the blind is drawn to its next place. */
  const timeTo = (next: number): number => {
    // Without a device the hand moves the blind itself. A device tells where it is: it goes there as fast as a motor.
    const isMovedByHand = isHeld() && values.asked() === undefined;
    if (isMovedByHand) return Math.max(0, caughtUntil - performance.now());
    return (Math.abs(next - drawnLevel()) / (props.speed ?? 0.62)) * 1000;
  };

  const blindWindow: BlindWindow = {
    isHeld,
    firstOpen,
    firstTilt,
    controller: () =>
      untrack(() => {
        const element = pane();
        if (!element || (controller && attachedTo === element)) return element && controller;
        controller?.destroy();
        isHeld.set(false);
        attachedTo = element;
        controller = attach(element);
        return controller;
      }),
    drawLevel(element, next) {
      element.style.setProperty("--blind-control-time", `${Math.round(timeTo(next))}ms`);
      element.style.setProperty("--blind-control-open", next.toFixed(4));
      firstOpen.set(next);
    },
    keepTilt: (next) => firstTilt.set(next),
    destroy: () => controller?.destroy(),
  };
  return blindWindow;
}
