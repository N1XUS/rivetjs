import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps } from "@rivetjs/cdk/button";
import type { Scene, SceneStepState } from "@rivetjs/cdk/device";
import { tick } from "@rivetjs/cdk/gestures";
import { untrack } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { PartChildren } from "../../utils/part-props.ts";
import { SceneButtonContext } from "./context.ts";
import type { SceneButtonContextValue, SceneButtonState } from "./context.ts";
import { SceneButtonDots, SceneButtonIcon, SceneButtonLabel } from "./parts.tsx";
import { SLOTS } from "./slots.ts";

/** Props of the button that sets several devices with one press. */
export interface SceneButtonRootProps extends Omit<
  ButtonProps,
  "class" | "children" | "isPending" | "name" | "onPress" | "render"
> {
  /** A scene of `createScenes`. A press starts it, and the button shows how far it is. */
  scene?: Scene;
  /**
   * Name on the button. A function draws everything in it, from Icon, Label, Dots and pieces of yours.
   * @default the name of the scene
   */
  children?: PartChildren<SceneButtonState>;
  /** Drawn above the name, to tell scenes apart. */
  icon?: Content;
  /** Without a `scene`: whether the home looks like this one, which marks the button. */
  isOn?: boolean | (() => boolean);
  /** Without a `scene`: what each device does, one dot for each. */
  steps?: readonly SceneStepState[] | (() => readonly SceneStepState[]);
  /** Keeps people from pressing the button. */
  isDisabled?: boolean;
  /** Called after a press. A `scene` has been started by then. */
  onPress?: () => void;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The steps of a button that has none, always the same empty list. */
const NONE: readonly SceneStepState[] = [];

/** One button for several devices. It is marked while the home looks like the scene, whoever made it so. */
export const SceneButtonRoot = (props: SceneButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "icon",
    "isDisabled",
    "isOn",
    "onPress",
    "scene",
    "steps",
  ]);
  /** Whether the button is marked, from the scene or from the props. */
  const isOn = (): boolean =>
    local.scene?.isOn() ?? (typeof local.isOn === "function" ? local.isOn() : !!local.isOn);
  /** What each device does, from the scene or from the props. */
  const steps = (): readonly SceneStepState[] =>
    local.scene?.steps() ?? (typeof local.steps === "function" ? local.steps() : (local.steps ?? NONE));
  /** Whether the app draws everything in the button itself. */
  const isLayout = (): boolean => typeof local.children === "function" && !isSlot(local.children);
  const context: SceneButtonContextValue = {
    scene: {
      isOn,
      /** Whether a device was asked and has not answered. */
      isRunning: () => local.scene?.isRunning() ?? steps().includes("asked"),
      steps,
      /** How many devices have answered so far. */
      done: () => steps().filter((state) => state === "done").length,
      /** Icon, label and dots, for a button without a function. */
      defaultChildren: () => (
        <>
          <SceneButtonIcon />
          <SceneButtonLabel />
          <SceneButtonDots />
        </>
      ),
    },
    icon: () => local.icon,
    name: () => (isLayout() ? undefined : (local.children as Content)) ?? local.scene?.name,
  };
  /** What stands in the button. A function, as the parts have to be made inside the provider. */
  const content = (): Content =>
    isLayout() ? renderChildren(local.children, context.scene) : context.scene.defaultChildren();
  return (
    <Button
      data-slot="scene-button"
      {...rest}
      aria-pressed={isOn() ? "true" : "false"}
      class={composeSlotClassName(SLOTS.base, local.class)}
      isDisabled={local.isDisabled}
      onPress={() => {
        tick(8);
        // A scene that is on its way is not asked twice.
        if (local.scene && !untrack(local.scene.isRunning)) void local.scene.start();
        local.onPress?.();
      }}
    >
      <Provider token={SceneButtonContext} value={context}>
        {content()}
      </Provider>
    </Button>
  );
};

/** Props of the row that holds the buttons of all scenes. */
export interface SceneButtonGroupProps extends Omit<JSX.IntrinsicElements["div"], "class"> {
  /** Name of the group for screen readers, such as "Scenes". */
  "aria-label"?: string;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The row for the buttons, three next to each other. */
export const SceneButtonGroup = (props: SceneButtonGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      role="group"
      data-slot="scene-button-group"
      {...rest}
      class={composeSlotClassName(SLOTS.group, local.class)}
    >
      {local.children}
    </div>
  );
};
