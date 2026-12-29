import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps } from "@rivetjs/cdk/button";
import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import { Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Pause, Play, X } from "lucide";

import { storyViewerVariants } from "../../../styles/src/components/story-viewer/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useNearestState, useViewerContext } from "./context.ts";
import type { StoryViewerState } from "./context.ts";

const SLOTS = storyViewerVariants();

/** Props of the row of buttons above the pages. */
export interface StoryViewerControlsProps extends ElementProps<"div"> {
  /** Buttons of yours next to ours or in their place. @default `StoryViewer.Pause` and `StoryViewer.Close` */
  children?: Content;
}

/** The buttons that stand still while people change. */
export const StoryViewerControls = (props: StoryViewerControlsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      data-slot="story-viewer-controls"
      {...rest}
      class={composeSlotClassName(SLOTS.controls, local.class)}
      data-story-labels=""
    >
      {local.children ?? (
        <>
          <StoryViewerPause />
          <StoryViewerClose />
        </>
      )}
    </div>
  );
};

/** Props of the pause and the close button, which take those of a cdk Button. */
export interface StoryViewerButtonProps extends Omit<ButtonProps, "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** An icon of yours. A function gets the state of the viewer. @default our icon */
  children?: PartChildren<StoryViewerState>;
}

/** Stops the clock and lets it run again. */
export const StoryViewerPause = (props: StoryViewerButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPress"]);
  const { label } = useViewerContext("StoryViewer.Pause");
  const state = useNearestState("StoryViewer.Pause");
  return (
    <Button
      aria-label={state.isPaused() ? label("play") : label("pause")}
      data-slot="story-viewer-pause"
      {...rest}
      class={composeSlotClassName(SLOTS.button, local.class)}
      onPress={(event) => {
        local.onPress?.(event);
        state.setPaused(!untrack(state.isPaused));
      }}
    >
      {local.children === undefined ? (
        <Show when={state.isPaused()} fallback={<Icon icon={Pause} />}>
          <Icon icon={Play} />
        </Show>
      ) : (
        renderChildren(local.children, state)
      )}
    </Button>
  );
};

/** Closes the viewer into the face of the person in sight. */
export const StoryViewerClose = (props: StoryViewerButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPress"]);
  const { label } = useViewerContext("StoryViewer.Close");
  const state = useNearestState("StoryViewer.Close");
  return (
    <Button
      aria-label={label("close")}
      data-slot="story-viewer-close"
      {...rest}
      class={composeSlotClassName(SLOTS.button, local.class)}
      onPress={(event) => {
        local.onPress?.(event);
        state.close();
      }}
    >
      {local.children === undefined ? <Icon icon={X} /> : renderChildren(local.children, state)}
    </Button>
  );
};
