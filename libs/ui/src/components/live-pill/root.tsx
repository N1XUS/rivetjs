import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { livePillVariants } from "../../../styles/src/components/live-pill/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { Given } from "../../utils/given.ts";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { LivePillContext } from "./context.ts";
import type { LivePillState } from "./context.ts";
import { createPillMotion } from "./motion.ts";

const SLOTS = livePillVariants();

/** What an app passes to `LivePill`: which scene shows, and what a finger may do. */
export interface LivePillRootProps extends Omit<ElementProps<"div">, "onProgress"> {
  /** One `LivePill.Part`, or two that split and join. */
  children?: Content;
  /** Name of the scene that shows (controlled). */
  scene?: Given<string>;
  /** Name of the first scene (uncontrolled). */
  defaultScene?: string;
  /** A press or a pull asks for another scene. */
  onSceneChange?: (scene: string) => void;
  /** No vibration when a pull changes the scene. */
  isSilent?: boolean;
  /** The pill cannot be pulled. */
  isDisabled?: boolean;
  /**
   * Called while a pull moves, and until it rests: `0` at `from`, `1` at `to`. The same number is in `--scene-progress` on the part
   * then, which is the second argument. Read once.
   */
  onProgress?: (progress: number, part: HTMLElement) => void;
}

/** A small live status that turns from one shape into another. */
export const LivePillRoot = (props: LivePillRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "defaultScene",
    "isDisabled",
    "isSilent",
    "onPointerDown",
    "onProgress",
    "onSceneChange",
    "ref",
    "scene",
  ]);
  // Read when needed: `scene={call()}` is live, a Signal is written as well.
  const given = accessorIfLive(local, "scene") as Given<string> | undefined;
  const state = controllable<string>(given, local.defaultScene ?? "", (scene: string) =>
    local.onSceneChange?.(scene),
  );
  const root = createRef<HTMLDivElement>();
  const first = untrack(state.value);
  const motion = createPillMotion(local, state, root);
  clientEffect(
    () => {
      const scene = state.value();
      motion.attach()?.go(scene);
    },
    { when: "interaction" },
  );
  onCleanup(motion.destroy);
  const pill: LivePillState = { scene: state.value, go: (scene) => setControlledValue(state, scene) };
  return (
    <div
      role="group"
      data-slot="live-pill"
      {...rest}
      ref={(element) => {
        (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-scenes=""
      data-scene={first}
      onPointerDown={(event) => {
        local.onPointerDown?.(event);
        if (!event.defaultPrevented) motion.attach()?.press(event);
      }}
    >
      <div class={SLOTS.shapes()} data-scenes-shapes="" aria-hidden="true" />
      <Provider token={LivePillContext} value={pill}>
        {local.children}
      </Provider>
      <span class={SLOTS.status()} data-scenes-status="" role="status" />
    </div>
  );
};
