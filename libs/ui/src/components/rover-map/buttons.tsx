import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Pause, Play } from "lucide";

import { roverMapVariants } from "../../../styles/src/components/rover-map/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { useRover } from "./context.ts";
import type { RoverMapPartProps } from "./line.tsx";

const SLOTS = roverMapVariants();

/** The row of buttons. Yours stand in it as they are. */
export const RoverMapActions = (props: RoverMapPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { map } = useRover("RoverMap.Actions");
  return (
    <div
      data-slot="rover-map-actions"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.actions, local.class)}
    >
      {local.children === undefined ? (
        <>
          <RoverMapStartButton />
          <RoverMapDockButton />
        </>
      ) : (
        renderChildren(local.children, map)
      )}
    </div>
  );
};

/** What a function in one of the buttons gets to draw it. */
export interface RoverMapButtonState {
  /** It was pressed and the robot has not answered yet. */
  isAsked: () => boolean;
  /** The word on it now: "Start", "Pause", "Go on". */
  text: () => string;
  /** Does what a press on it does. */
  press: () => void;
  /** What we draw on it ourselves. */
  defaultChildren: () => Content;
}

/** What a function in `StartButton` gets to draw it. */
export interface RoverMapStartState extends RoverMapButtonState {
  /** Whether the robot works, so that a press stops it. */
  isRunning: () => boolean;
}

/** Props of `RoverMap.StartButton`, for start, pause and go on. */
export interface RoverMapStartButtonProps extends ElementProps<"button"> {
  /** What stands on the button. @default an icon and the word */
  children?: PartChildren<RoverMapStartState>;
}

/** Start, pause and go on: one button. */
export const RoverMapStartButton = (props: RoverMapStartButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick", "ref"]);
  const { isFree, label, map, state } = useRover("RoverMap.StartButton");
  /** Whether the robot works, so that a press stops it. */
  const isRunning = (): boolean => state() === "run";
  /** Whether it was pressed and nobody has answered yet. */
  const isAsked = (): boolean => map.asked() !== undefined && map.asked() !== "dock";
  /** The word on it now. */
  const text = (): string => {
    if (isRunning()) return label("pause");
    return label(isFree() || state() === "back" ? "start" : "goOn");
  };
  /** What became of the last press, for the stylesheet. */
  const answer = (): string | undefined => {
    if (isAsked()) return "asked";
    return map.isUnanswered() ? "unanswered" : undefined;
  };
  const button: RoverMapStartState = {
    isRunning,
    isAsked,
    text,
    press: () => (untrack(isRunning) ? map.pause() : map.start()),
    defaultChildren: () => (
      <>
        <span aria-hidden="true" class={SLOTS.icons()} data-turned={isRunning() ? "" : undefined}>
          <Icon data-icon="start" icon={Play} />
          <Icon data-icon="pause" icon={Pause} />
        </span>
        <TextSwapRoot animation="status">{text()}</TextSwapRoot>
      </>
    ),
  };
  return (
    <button
      type="button"
      data-slot="rover-map-start"
      {...rest}
      ref={local.ref}
      aria-busy={isAsked() ? "true" : undefined}
      class={composeSlotClassName(SLOTS.go, local.class)}
      data-state={answer()}
      disabled={state() === "back" || (isFree() && !map.order().length) || local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) button.press();
      }}
    >
      {local.children === undefined ? button.defaultChildren() : renderChildren(local.children, button)}
    </button>
  );
};

/** Props of `RoverMap.DockButton`, which sends the robot home. */
export interface RoverMapDockButtonProps extends ElementProps<"button"> {
  /** What stands on the button. @default the word */
  children?: PartChildren<RoverMapButtonState>;
}

/** Sends the robot to its dock. */
export const RoverMapDockButton = (props: RoverMapDockButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick", "ref"]);
  const { isFree, label, map, state } = useRover("RoverMap.DockButton");
  /** Whether it was pressed and nobody has answered yet. */
  const isAsked = (): boolean => map.asked() === "dock";
  const button: RoverMapButtonState = {
    isAsked,
    text: () => label("dock"),
    press: map.dock,
    defaultChildren: () => <>{label("dock")}</>,
  };
  return (
    <button
      type="button"
      data-slot="rover-map-dock"
      {...rest}
      ref={local.ref}
      aria-busy={isAsked() ? "true" : undefined}
      class={composeSlotClassName(SLOTS.home, local.class)}
      data-state={isAsked() ? "asked" : undefined}
      disabled={isFree() || state() === "back" || local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) button.press();
      }}
    >
      {local.children === undefined ? button.defaultChildren() : renderChildren(local.children, button)}
    </button>
  );
};
