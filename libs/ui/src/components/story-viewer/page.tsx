import { computed, untrack } from "@rivetjs/reactivity";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { storyViewerVariants } from "../../../styles/src/components/story-viewer/index.ts";
import { SpinnerRoot } from "../spinner/spinner.tsx";
import { StoryViewerCaption } from "./caption.tsx";
import { StoryPageContext } from "./context.ts";
import type { StoryPageState, StoryViewerState } from "./context.ts";
import { StoryViewerHeader } from "./header.tsx";
import type { Story, StoryItem } from "./types.ts";

const SLOTS = storyViewerVariants();

/** What the layer hands to the page of one person. */
export interface StoryPageProps {
  /** The place of this person, by which the behaviour finds the page. */
  index: number;
  /** The story of this person as the app has it now. */
  story: () => Story;
  /** Which picture of the story is on show. */
  item: () => number;
  /** The state of the whole viewer, which the page makes its own. */
  viewer: StoryViewerState;
  /** Draws an item in the way of the app. */
  renderItem?: (item: () => StoryItem, state: StoryPageState) => Content;
  /** Draws what lies over the pictures in the way of the app. */
  renderPage?: (state: StoryPageState) => Content;
}

/** The state of the viewer as seen from item `at` of one page. */
function pageStateAt(props: StoryPageProps, at: () => number): StoryPageState {
  const { story, viewer } = props;
  const state: StoryPageState = {
    ...viewer,
    story,
    item: () => story().items[at()],
    index: at,
    count: () => story().items.length,
    isCurrent: () => viewer.story()?.id === story().id && at() === props.item(),
  };
  return state;
}

/** One person: the picture on show, the next one behind it, and what lies over them. */
export const StoryPage = (props: StoryPageProps): JSX.Element => {
  const page = pageStateAt(props, props.item);
  /** The picture on show and the next, so that it is there at once. */
  const near = (): number[] =>
    [props.item(), props.item() + 1].filter((at) => at < props.story().items.length);
  return (
    <div class={SLOTS.page()} data-slot="story-viewer-page" data-story-page={String(props.index)}>
      <For each={near()} by={(at) => at}>
        {(at) => <StoryPicture at={untrack(at)} page={props} />}
      </For>
      <SpinnerRoot
        class={SLOTS.spinner()}
        role="presentation"
        aria-label={undefined}
        data-slot="story-viewer-spinner"
      />
      <Provider token={StoryPageContext} value={page}>
        {props.renderPage ? (
          () => props.renderPage!(page)
        ) : (
          <>
            <StoryViewerHeader />
            <StoryViewerCaption />
          </>
        )}
      </Provider>
    </div>
  );
};

/** What a page hands to one of its pictures. */
interface StoryPictureProps {
  /** Which item of the story it shows. */
  at: number;
  /** The props of the page it stands on. */
  page: StoryPageProps;
}

/** One item of a story: its picture, or what the app draws for it. */
const StoryPicture = (props: StoryPictureProps): JSX.Element => {
  const { at, page } = props;
  let last: StoryItem | undefined;
  // An item that is taken away is still read once by what shows it.
  const item = computed(() => (last = page.story().items[at] ?? last)!);
  const state = pageStateAt(page, () => at);
  /** Calls the app inside the Provider, so that its parts are about this item. */
  const ownItem = (): Content => page.renderItem!(item, state);
  return (
    <div class={SLOTS.picture()} data-story-picture="" data-current={page.item() === at ? "" : undefined}>
      {page.renderItem ? (
        <Provider token={StoryPageContext} value={state}>
          {ownItem}
        </Provider>
      ) : (
        <img src={item().src} alt={item().alt ?? item().text ?? ""} draggable={false} />
      )}
    </div>
  );
};
