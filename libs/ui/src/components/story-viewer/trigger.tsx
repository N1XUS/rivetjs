import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { storyViewerVariants } from "../../../styles/src/components/story-viewer/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useViewerContext } from "./context.ts";
import { Letter } from "./letter.tsx";
import type { WithDefault } from "./props.ts";
import type { Story } from "./types.ts";
import { inside } from "../../utils/inside.ts";

const SLOTS = storyViewerVariants();

/** What the function child of a trigger gets. */
export interface StoryViewerTriggerState {
  /** The story it opens, `undefined` when the app has none with this id. */
  story: () => Story | undefined;
  /** Whether it was seen before, or just now. */
  isSeen: () => boolean;
}

const StoryViewerTriggerContext = createContext<StoryViewerTriggerState | undefined>(undefined);

/** Props of the button that opens one story. */
export interface StoryViewerTriggerProps extends Omit<ElementProps<"button">, "type"> {
  /** The id of the story it opens. */
  story: string;
  /**
   * Your own content. The viewer opens from the `StoryViewer.Face` in it, or from what has `data-story-face`. A function gets the
   * story, and ours as `defaultChildren()`.
   *
   * @default `StoryViewer.Face` and the name
   */
  children?: PartChildren<WithDefault<StoryViewerTriggerState>>;
}

/** The button that opens one story out of its face. */
export const StoryViewerTrigger = (props: StoryViewerTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "onPointerDown", "story"]);
  const { isSeen, label, state: viewer, storyOf } = useViewerContext("StoryViewer.Trigger");
  /** The story it opens, as the app has it now. */
  const story = (): Story | undefined => storyOf(local.story);
  const state: StoryViewerTriggerState = {
    story,
    isSeen() {
      const own = story();
      return own !== undefined && isSeen(own);
    },
  };
  /** Draws the round face with the name below it. */
  const defaultChildren = (): Content => (
    <>
      <StoryViewerFace />
      <span class={SLOTS.name()}>{story()?.name}</span>
    </>
  );
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={label("story")(story()?.name ?? "")}
      data-slot="story-viewer-trigger"
      {...rest}
      class={composeSlotClassName(SLOTS.trigger, local.class)}
      data-story-trigger={local.story}
      data-seen={state.isSeen() ? "" : undefined}
      onPointerDown={(event) => {
        local.onPointerDown?.(event);
        // The first picture has the time of the press to load.
        const src = untrack(story)?.items[0]?.src;
        if (src) new Image().src = src;
      }}
      onClick={(event) => {
        local.onClick?.(event);
        if (!event.defaultPrevented) viewer.open(untrack(() => local.story));
      }}
    >
      <Provider token={StoryViewerTriggerContext} value={state}>
        {local.children === undefined
          ? defaultChildren()
          : renderChildren(local.children, { ...state, defaultChildren })}
      </Provider>
    </button>
  );
};

/** Props of the round face inside a trigger. */
export interface StoryViewerFaceProps extends ElementProps<"span"> {
  /** A picture or an `Avatar`, inside the ring. @default the `image` of the story, or the first letter of the name */
  children?: Content;
}

/** The round face in its ring, blue until the story was seen. The viewer opens out of it. */
export const StoryViewerFace = (props: StoryViewerFaceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const trigger = inside(useContext(StoryViewerTriggerContext), "StoryViewer.Face", "StoryViewer.Trigger");
  const { story } = trigger;
  return (
    <span
      {...rest}
      class={composeSlotClassName(SLOTS.face, local.class)}
      data-story-face={local.children === undefined ? undefined : ""}
    >
      {local.children ?? (
        <Show when={story()?.image} fallback={<Letter isFace name={story()?.name} />}>
          <img src={story()?.image} alt="" data-story-face="" draggable={false} />
        </Show>
      )}
    </span>
  );
};
