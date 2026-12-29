import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { livePillVariants } from "../../../styles/src/components/live-pill/index.ts";
import type { LivePillVariants } from "../../../styles/src/components/live-pill/index.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { pillOf } from "./context.ts";
import type { LivePillState } from "./context.ts";

const SLOTS = livePillVariants();

/** What an app passes to `LivePill.Action`: its name and look, and what a press does. */
export interface LivePillActionProps
  extends
    Omit<ElementProps<"button">, "onClick" | "disabled" | "name">,
    DOMRenderProps<"button", LivePillState> {
  /** As on `LivePill.Item`. An action that has another width or colour in the next scene grows into it. */
  name: string;
  /** Stands before the word, or alone. */
  icon?: Content;
  /** The word next to the icon. Without it, give an `aria-label`. */
  children?: Content;
  /** How much the button stands out. @default "default" */
  color?: LivePillVariants["color"];
  /** The button can not be pressed. */
  isDisabled?: boolean;
  /** A press goes to this scene. */
  to?: string;
  /** With `preventDefault()` it goes nowhere. */
  onPress?: (event: MouseEvent) => void;
}

/** A round button in a scene, which changes its shape and color on the way to the next one. */
export const LivePillAction = (props: LivePillActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "color",
    "icon",
    "isDisabled",
    "name",
    "onPress",
    "render",
    "to",
  ]);
  const pill = pillOf("LivePill.Action");

  /** Tells the app about the press, then goes to the scene in `to`. */
  const press = (event: MouseEvent): void => {
    local.onPress?.(event);
    if (!event.defaultPrevented && local.to !== undefined) pill.go(local.to);
  };
  /** The background that is drawn while it moves, the icon and the word. */
  const content = (): Content => (
    <>
      <span class={SLOTS.surface()} data-scene-surface="" aria-hidden="true" />
      {local.icon !== undefined ? <span data-scene-item="icon">{local.icon}</span> : null}
      {local.children !== undefined ? <span data-scene-item="label">{local.children}</span> : null}
    </>
  );
  /** Classes for its color, with those of the app. */
  const classOf = (): string => livePillVariants({ color: local.color }).action({ class: local.class });

  if (local.render) {
    return local.render(
      {
        "data-slot": "live-pill-action",
        ...rest,
        class: classOf,
        "data-scene-item": local.name,
        "data-scene-box": "",
        disabled: () => local.isDisabled,
        onClick: press,
        children: content,
      },
      pill,
    );
  }
  return (
    <button
      type="button"
      data-slot="live-pill-action"
      {...rest}
      class={classOf()}
      data-scene-item={local.name}
      data-scene-box=""
      disabled={local.isDisabled}
      onClick={press}
    >
      {content()}
    </button>
  );
};
