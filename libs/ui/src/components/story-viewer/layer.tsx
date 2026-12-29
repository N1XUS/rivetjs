import { Portal } from "@rivetjs/cdk/portal";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX, Ref } from "@rivetjs/runtime/jsx-runtime";

import { storyViewerVariants } from "../../../styles/src/components/story-viewer/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { useViewerContext } from "./context.ts";
import type { StoryViewerState } from "./context.ts";
import { StoryViewerControls } from "./controls.tsx";
import { StoryPage } from "./page.tsx";
import type { StoryPageProps } from "./page.tsx";
import type { ViewerState } from "./viewer-state.ts";

const SLOTS = storyViewerVariants();

/** What the root hands to the layer it draws while a story is open. */
export interface StoryViewerLayerProps extends Pick<StoryPageProps, "renderItem" | "renderPage"> {
  /** What is on show, and the start of the behaviour. */
  viewer: ViewerState;
  /** Receives the layer, which the behaviour is attached to. */
  layerRef: Ref<HTMLDivElement>;
  /** Classes of the app for the frame. */
  frameClass?: string;
  /** Draws what stands still while people change. */
  renderControls?: (state: StoryViewerState) => Content;
}

/** The open viewer above the page: the frame with the people in sight and the controls. */
export const StoryViewerLayer = (props: StoryViewerLayerProps): JSX.Element => {
  const { viewer, layerRef } = props;
  const { state } = viewer;
  const { label } = useViewerContext("StoryViewer");
  return (
    <Portal onPlaced={viewer.begin}>
      <div ref={layerRef} class={SLOTS.layer()} data-slot="story-viewer-layer" data-story-viewer="">
        <div class={SLOTS.veil()} data-story-veil="" />
        <div class={SLOTS.mover()} data-story-mover="">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={label("story")(state.story()?.name ?? "")}
            tabIndex={-1}
            class={composeSlotClassName(SLOTS.frame, props.frameClass)}
            data-slot="story-viewer-frame"
            data-story-frame=""
          >
            <div class={SLOTS.pages()} data-story-pages="">
              <For each={viewer.pages()} by={(person) => person}>
                {(each) => {
                  const person = untrack(each);
                  return (
                    <StoryPage
                      index={person}
                      story={() => viewer.storyAt(person)}
                      item={() => viewer.itemOf(person)}
                      viewer={state}
                      renderItem={props.renderItem}
                      renderPage={props.renderPage}
                    />
                  );
                }}
              </For>
            </div>
            {/* The cdk moves what stands in the frame into its own boxes: one still element, whatever the app draws. */}
            {props.renderControls ? (
              <div class={SLOTS.over()}>{props.renderControls(state)}</div>
            ) : (
              <StoryViewerControls />
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};
