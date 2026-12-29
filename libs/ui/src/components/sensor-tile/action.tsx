import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { sensorTileVariants } from "../../../styles/src/components/sensor-tile/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useTile } from "./context.ts";

const SLOTS = sensorTileVariants();

/** What a function in `Action` gets to draw the button. */
export interface SensorTileActionState {
  /** What the button says: the `action` of the alarm, or "Try again". */
  text: () => string;
  /** The action was asked and has not answered yet. */
  isAsked: () => boolean;
  /** The action was asked, and nothing came back. */
  isUnanswered: () => boolean;
  /** Does what a press on the button does. */
  act: () => void;
  /** The words as we draw them. They turn into "Try again". */
  defaultChildren: () => Content;
}

/** Props of `SensorTile.Action`, the button of the alarm. */
export interface SensorTileActionProps extends ElementProps<"button"> {
  /** What stands on the button. @default the `action` of the alarm */
  children?: PartChildren<SensorTileActionState>;
}

/** The one thing to do about the alarm. There while the alarm has an `action`. */
export const SensorTileAction = (props: SensorTileActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick"]);
  const { action, button, tile } = useTile("SensorTile.Action");
  const { act, alarm, isAsked, isUnanswered } = tile;
  /** Our words. The root changes them from here on. */
  const text = (): Content => <span ref={button}>{untrack(action)}</span>;
  const state: SensorTileActionState = { text: action, isAsked, isUnanswered, act, defaultChildren: text };
  /** What became of the last press, for the stylesheet. */
  const answer = (): string | undefined => {
    if (isAsked()) return "asked";
    return isUnanswered() ? "unanswered" : undefined;
  };
  return (
    <button
      type="button"
      data-slot="sensor-tile-action"
      {...rest}
      class={composeSlotClassName(SLOTS.action, local.class)}
      aria-disabled={isAsked() ? "true" : undefined}
      data-sensor-action=""
      data-state={answer()}
      inert={!alarm()?.action || alarm()!.isOver}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) act();
      }}
    >
      {local.children === undefined ? text() : renderChildren(local.children, state)}
    </button>
  );
};
