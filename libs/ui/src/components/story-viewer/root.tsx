import { computed, onCleanup, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, For, Provider, ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { storyViewerVariants } from "../../../styles/src/components/story-viewer/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { StoryViewerContext } from "./context.ts";
import type { StoryPageState, StoryViewerContextValue, StoryViewerState } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { StoryViewerLabels } from "./labels.ts";
import { StoryViewerLayer } from "./layer.tsx";
import type { StoryViewerLayerProps } from "./layer.tsx";
import { StoryViewerTrigger } from "./trigger.tsx";
import type { StoryItem } from "./types.ts";
import { createViewerState } from "./viewer-state.ts";
import type { ViewerProps } from "./viewer-state.ts";

const SLOTS = storyViewerVariants();

/** What an app passes to `StoryViewer`: the stories, what is drawn in its own way, and callbacks. */
export interface StoryViewerRootProps<T extends StoryItem = StoryItem>
  extends ElementProps<"div">, ViewerProps<T> {
  /** Your own layout with one `StoryViewer.Trigger` for each story. @default all faces in a row */
  children?: Content;
  /** Classes of the frame above the page. */
  frameClass?: string;
  /** Draws an item: a video, a card, a poll. Links, buttons and fields in it work. @default the picture */
  renderItem?: (item: () => T, state: StoryPageState<T>) => Content;
  /** What lies over the pictures of one person. @default `StoryViewer.Header` and `StoryViewer.Caption` */
  renderPage?: (state: StoryPageState<T>) => Content;
  /** What stands still while people change. @default `StoryViewer.Controls` */
  renderControls?: (state: StoryViewerState<T>) => Content;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<StoryViewerLabels>;
}

/** Shows the faces of the people, and their stories above the page once a face is pressed. */
export const StoryViewerRoot = <T extends StoryItem = StoryItem>(
  props: StoryViewerRootProps<T>,
): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "frameClass",
    "labels",
    "onOpenChange",
    "onSeen",
    "openStory",
    "ref",
    "renderControls",
    "renderItem",
    "renderPage",
    "stories",
  ]);
  const root = createRef<HTMLDivElement>();
  const layer = createRef<HTMLDivElement>();
  const viewer = createViewerState<T>(local, { root, layer });
  const isRendered = computed(() => viewer.pages().length > 0);
  onCleanup(viewer.destroy);

  // Only for an app that opens it from outside. A page that arrives with an open story starts by itself, others wait for a touch.
  if (viewer.isControlled) {
    if (untrack(viewer.asked) !== undefined) clientEffect(viewer.follow, { when: "load" });
    else clientEffect(viewer.follow, { when: "interaction" });
  }

  const context: StoryViewerContextValue = {
    state: viewer.state as unknown as StoryViewerState,
    label: (key) => local.labels?.[key] ?? DEFAULT_LABELS[key],
    storyOf: (id) => local.stories.find((story) => story.id === id),
    isSeen: viewer.isSeen,
  };
  return (
    <div
      data-slot="story-viewer"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
    >
      <Provider token={StoryViewerContext} value={context}>
        {local.children ?? (
          <For each={local.stories} by={(story) => story.id}>
            {(story) => <StoryViewerTrigger story={story().id} />}
          </For>
        )}
        <Show when={isRendered()}>
          {() => (
            <StoryViewerLayer
              viewer={viewer as unknown as StoryViewerLayerProps["viewer"]}
              layerRef={layer}
              frameClass={local.frameClass}
              renderItem={local.renderItem as unknown as StoryViewerLayerProps["renderItem"]}
              renderPage={local.renderPage as unknown as StoryViewerLayerProps["renderPage"]}
              renderControls={local.renderControls as unknown as StoryViewerLayerProps["renderControls"]}
            />
          )}
        </Show>
      </Provider>
    </div>
  );
};
