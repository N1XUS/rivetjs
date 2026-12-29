import { controlledValue, setControlledValue } from "@rivetjs/cdk/interactions";
import type { ControlledState } from "@rivetjs/cdk/interactions";
import { attachScenes } from "@rivetjs/cdk/scenes";
import type { ScenesController, ScenesOptions } from "@rivetjs/cdk/scenes";
import { untrack } from "@rivetjs/reactivity";

import { swapIcons } from "../../utils/swap-icons.ts";

/** What the motion reads from the props of the pill, when it needs it. */
interface MotionProps {
  /** Keeps fingers from pulling the pill. */
  isDisabled?: boolean;
  /** Leaves out the vibration of a phone. */
  isSilent?: boolean;
  /** Told how far a pull is, read once. */
  onProgress?: (progress: number, part: HTMLElement) => void;
}

/** Starts the motion of a pill at its first use, and lets a pull write its scene. */
export function createPillMotion(
  props: MotionProps,
  scene: ControlledState<string>,
  root: () => HTMLElement | null | undefined,
) {
  let scenes: ScenesController | undefined;
  let icons: ReturnType<typeof swapIcons> | undefined;

  /** The options of the cdk, read from the props at every use. */
  const createOptions = (): ScenesOptions => {
    const options: ScenesOptions = {
      get isDisabled() {
        return untrack(() => props.isDisabled);
      },
      get isSilent() {
        return untrack(() => props.isSilent);
      },
      onSceneChange(next) {
        setControlledValue(scene, next);
        return untrack(() => controlledValue(scene)) === next;
      },
      onProgress: props.onProgress ? (progress, part) => props.onProgress?.(progress, part) : undefined,
    };
    return options;
  };

  return {
    /** Gives the running motion. The first call starts it, on the markup the server sent. */
    attach: (): ScenesController | undefined =>
      untrack(() => {
        const element = root();
        if (!element) return undefined;
        // An icon that is replaced in a scene on show.
        icons ??= swapIcons(element, "[data-scene-item]:has(> svg)", () => true);
        return (scenes ??= attachScenes(element, createOptions()));
      }),
    /** Stops everything that was started. */
    destroy(): void {
      scenes?.destroy();
      icons?.destroy();
    },
  };
}
