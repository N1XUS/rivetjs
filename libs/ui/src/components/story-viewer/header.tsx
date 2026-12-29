import { For, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { storyViewerVariants } from "../../../styles/src/components/story-viewer/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useNearestState } from "./context.ts";
import type { StoryViewerState } from "./context.ts";
import { Letter } from "./letter.tsx";
import type { WithDefault } from "./props.ts";

const SLOTS = storyViewerVariants();

/** Props of the top of a page. */
export interface StoryViewerHeaderProps extends ElementProps<"div"> {
  /** What stands at the top, in your order. @default `StoryViewer.Bars` and `StoryViewer.Who` */
  children?: Content;
}

/** The top of a page. It fades while a finger rests on the picture. */
export const StoryViewerHeader = (props: StoryViewerHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      data-slot="story-viewer-header"
      {...rest}
      class={composeSlotClassName(SLOTS.top, local.class)}
      data-story-labels=""
    >
      {local.children ?? (
        <>
          <StoryViewerBars />
          <StoryViewerWho />
        </>
      )}
    </div>
  );
};

/** Props of the row of bars, which takes every attribute of a div. */
export interface StoryViewerBarsProps extends ElementProps<"div"> {}

/** One bar for each item; the one whose turn it is fills. */
export const StoryViewerBars = (props: StoryViewerBarsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const state = useNearestState("StoryViewer.Bars");
  return (
    <div
      aria-hidden="true"
      data-slot="story-viewer-bars"
      {...rest}
      class={composeSlotClassName(SLOTS.bars, local.class)}
    >
      <For each={state.story()?.items ?? []} by={(_, i) => i}>
        {(_, i) => (
          <span class={SLOTS.bar()}>
            <span
              class={SLOTS.fill()}
              data-story-bar=""
              data-current={i() === state.index() ? "" : undefined}
              data-done={i() < state.index() ? "" : undefined}
            />
          </span>
        )}
      </For>
    </div>
  );
};

/** Props of the line that says whose story it is. */
export interface StoryViewerWhoProps extends ElementProps<"div"> {
  /** What says whose story it is. A function gets ours as `defaultChildren()`. @default the face and the name */
  children?: PartChildren<WithDefault<StoryViewerState>>;
}

/** Says whose story it is, with a small face and the name. */
export const StoryViewerWho = (props: StoryViewerWhoProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const state = useNearestState("StoryViewer.Who");
  /** Draws the small face and the name. */
  const defaultChildren = (): Content => (
    <>
      <Show
        when={state.story()?.image}
        fallback={<Letter class={SLOTS.avatar()} name={state.story()?.name} />}
      >
        <img class={SLOTS.avatar()} src={state.story()?.image} alt="" draggable={false} />
      </Show>
      <span>{state.story()?.name}</span>
    </>
  );
  return (
    <div data-slot="story-viewer-who" {...rest} class={composeSlotClassName(SLOTS.who, local.class)}>
      {local.children === undefined
        ? defaultChildren()
        : renderChildren(local.children, { ...state, defaultChildren })}
    </div>
  );
};
