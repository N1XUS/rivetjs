import type { Gesture } from "@rivetjs/cdk/gestures";
import { untrack } from "@rivetjs/reactivity";

/** A behaviour of the cdk on an element that an app may take away and draw again. */
export interface Attached<Controller> {
  /** The behaviour on the element that is there now, made when it is needed first. */
  controller(): Controller | undefined;
  /** Lets go of the element. */
  destroy(): void;
}

/** Attaches a behaviour as late as possible, and once for each element. */
export function createAttached<Controller extends Pick<Gesture, "destroy">>(
  findElement: () => HTMLElement | undefined,
  attach: (element: HTMLElement) => Controller,
): Attached<Controller> {
  let controller: Controller | undefined;
  let attachedTo: HTMLElement | undefined;
  const attached: Attached<Controller> = {
    controller() {
      const element = untrack(findElement);
      if (!element) return undefined;
      if (controller && attachedTo === element) return controller;
      controller?.destroy();
      attachedTo = element;
      controller = attach(element);
      return controller;
    },
    destroy: () => controller?.destroy(),
  };
  return attached;
}
