import { createId } from "@rivetjs/cdk/id";
import { Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { storyViewerVariants } from "../../../styles/src/components/story-viewer/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useNearestState } from "./context.ts";
import type { StoryViewerState } from "./context.ts";

const SLOTS = storyViewerVariants();

/** Props of the words at the bottom of a page. */
export interface StoryViewerCaptionProps extends ElementProps<"p"> {
  /** Words of yours for the item on show. @default the `text` of the item; without one there is no caption */
  children?: PartChildren<StoryViewerState>;
}

/** The words of an item at the bottom of the page. Spoken only while the clock stands. */
export const StoryViewerCaption = (props: StoryViewerCaptionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const state = useNearestState("StoryViewer.Caption");
  const id = createId();
  return (
    <Show when={local.children !== undefined || !!state.item()?.text}>
      {() => (
        <p
          id={id}
          data-slot="story-viewer-caption"
          aria-live={state.isPaused() ? "polite" : "off"}
          {...rest}
          class={composeSlotClassName(SLOTS.caption, local.class)}
          data-story-labels=""
        >
          {local.children === undefined ? state.item()?.text : renderChildren(local.children, state)}
        </p>
      )}
    </Show>
  );
};

/** Props of the bottom of a page for more than a caption. */
export interface StoryViewerFooterProps extends ElementProps<"div"> {
  /** `StoryViewer.Caption`, a field for an answer, buttons. */
  children?: Content;
}

/** The bottom of a page for more than a caption. The clock stands while somebody types in it. */
export const StoryViewerFooter = (props: StoryViewerFooterProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      data-slot="story-viewer-footer"
      {...rest}
      class={composeSlotClassName(SLOTS.footer, local.class)}
      data-story-labels=""
    >
      {local.children}
    </div>
  );
};
