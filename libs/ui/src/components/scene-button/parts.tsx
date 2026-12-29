import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useSceneContext } from "./context.ts";
import type { SceneButtonState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of the icon above the name. */
export interface SceneButtonIconProps extends ElementProps<"span"> {
  /** An icon of yours, or a function that gets the state. @default the `icon` of the button */
  children?: PartChildren<SceneButtonState>;
}

/** The icon above the name. Nothing is drawn when there is none. */
export const SceneButtonIcon = (props: SceneButtonIconProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { icon, scene } = useSceneContext("SceneButton.Icon");
  /** The icon in its place, or nothing at all. */
  const wrap = (content: Content): Content =>
    content ? (
      <span
        aria-hidden="true"
        data-slot="scene-button-icon"
        {...rest}
        class={composeSlotClassName(SLOTS.icon, local.class)}
      >
        {content}
      </span>
    ) : null;
  // Read once: every read of a JSX value makes it anew.
  return <>{wrap(local.children === undefined ? icon() : renderChildren(local.children, scene))}</>;
};

/** Props of the name on the button. */
export interface SceneButtonLabelProps extends ElementProps<"span"> {
  /** A name of yours, or a function that gets the state. @default the name of the scene */
  children?: PartChildren<SceneButtonState>;
}

/** The name on the button, that of the scene unless you give it children. */
export const SceneButtonLabel = (props: SceneButtonLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { name, scene } = useSceneContext("SceneButton.Label");
  return (
    <span data-slot="scene-button-label" {...rest} class={composeSlotClassName(SLOTS.label, local.class)}>
      {local.children === undefined ? name() : renderChildren(local.children, scene)}
    </span>
  );
};

/** Props of the row of dots. */
export interface SceneButtonDotsProps extends ElementProps<"span"> {
  /**
   * Something of yours that shows how far it is, or a function that gets the state.
   * @default a dot for every device
   */
  children?: PartChildren<SceneButtonState>;
}

/**
 * A dot for every device that fills when it answers. Screen readers skip it: `SceneButton.Status` says it in
 * words.
 */
export const SceneButtonDots = (props: SceneButtonDotsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { scene } = useSceneContext("SceneButton.Dots");
  /** The dots by place: one changes its state, it is not made again. */
  const places = (): number[] => scene.steps().map((_, index) => index);
  return (
    <span
      aria-hidden="true"
      data-slot="scene-button-dots"
      {...rest}
      class={composeSlotClassName(SLOTS.dots, local.class)}
    >
      {local.children === undefined ? (
        <For each={places()} by={(index) => index}>
          {(index) => <i class={SLOTS.dot()} data-state={scene.steps()[index()]} />}
        </For>
      ) : (
        renderChildren(local.children, scene)
      )}
    </span>
  );
};
