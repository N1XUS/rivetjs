import { attachDeviceTile } from "@rivetjs/cdk/device-tile";
import type { DeviceTileController } from "@rivetjs/cdk/device-tile";
import { untrack } from "@rivetjs/reactivity";

/** What the behaviour of a tile depends on. */
export interface TileFacts {
  /** Whether the details are to be seen. */
  isOpen: boolean;
  /** Whether the work of the device is done. */
  isFinished: boolean;
}

/** The behaviour of the cdk on a tile, attached when somebody touches it first. */
export interface TileBehavior {
  /** Attaches it, if there is an element by now. */
  attach(): DeviceTileController | undefined;
  /** Tells the tile what has changed. */
  update(next: TileFacts): void;
  /** Lets go of the tile. */
  destroy(): void;
}

/** What the behaviour starts with, and whom it tells. */
interface TileBehaviorOptions {
  /** Finds the element of the tile. */
  root: () => HTMLElement | undefined;
  /** What the page was drawn with. */
  first: TileFacts;
  /** Called by Escape in an open tile. */
  onClose: () => void;
}

/** A change that wakes a cold tile finds it as it was drawn, and moves it from there. */
export function createTileBehavior({ first, onClose, root }: TileBehaviorOptions): TileBehavior {
  /** What the tile was told last. */
  let shown = first;
  let controller: DeviceTileController | undefined;
  const behavior: TileBehavior = {
    attach: () =>
      untrack(() => {
        const element = root();
        if (!element) return undefined;
        controller ??= attachDeviceTile(element, {
          get isOpen() {
            return shown.isOpen;
          },
          get isFinished() {
            return shown.isFinished;
          },
          onClose,
        });
        return controller;
      }),
    update(next) {
      if (next.isOpen === shown.isOpen && next.isFinished === shown.isFinished) return;
      const attached = behavior.attach();
      shown = next;
      attached?.refresh();
    },
    destroy: () => controller?.destroy(),
  };
  return behavior;
}
