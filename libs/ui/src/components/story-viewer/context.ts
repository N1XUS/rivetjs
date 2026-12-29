import { createContext, useContext } from "@rivetjs/reactivity";

import type { StoryViewerLabels } from "./labels.ts";
import type { Story, StoryItem } from "./types.ts";

/** What `useStoryViewer()` and `renderControls` get. */
export interface StoryViewerState<T extends StoryItem = StoryItem> {
  /** Whether a story is open; `false` as soon as it begins to close. */
  isOpen: () => boolean;
  /** Whose turn it is; `undefined` while the viewer is closed. */
  story: () => Story<T> | undefined;
  /** The item on show; `undefined` while the viewer is closed. */
  item: () => T | undefined;
  /** Which of the items it is, from `0`. */
  index: () => number;
  /** How many items this person has. */
  count: () => number;
  /** Whether it was stopped with the button, the space key or `setPaused`. */
  isPaused: () => boolean;
  /** Opens this story, or goes to it while another one is open. */
  open: (id: string) => void;
  /** Closes the viewer into the face of the person in sight. */
  close: () => void;
  /** Goes to the next item, and after the last one to the next person. */
  next: () => void;
  /** Goes to the item before, and from the first one to the person before. */
  previous: () => void;
  /** Stops the clock or lets it run again, as the button does. */
  setPaused: (isPaused: boolean) => void;
}

/** What `renderPage` and `renderItem` get. `story`, `item`, `index` and `count` are those of this page, also while it is not in sight yet. */
export interface StoryPageState<T extends StoryItem = StoryItem> extends StoryViewerState<T> {
  /** The person this page belongs to. */
  story: () => Story<T>;
  /** Whether it is the one in sight. The next one is rendered too, so that it is there at once. */
  isCurrent: () => boolean;
}

/** What the root shares with its parts, more than an app gets. */
export interface StoryViewerContextValue {
  /** What is on show, and the way to change it. */
  state: StoryViewerState;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof StoryViewerLabels>(key: K) => StoryViewerLabels[K];
  /** Finds a story of the app by its id. */
  storyOf: (id: string) => Story | undefined;
  /** Tells whether a story was seen, before or just now. */
  isSeen: (story: Story) => boolean;
}

export const StoryViewerContext = createContext<StoryViewerContextValue | undefined>(undefined);
/** Stands around the parts of one page, which are about that page and not about the one in sight. */
export const StoryPageContext = createContext<StoryPageState | undefined>(undefined);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useViewerContext = (part: string): StoryViewerContextValue => {
  const viewer = useContext(StoryViewerContext);
  if (!viewer) throw new Error(`${part} outside StoryViewer`);
  return viewer;
};

/** Gives a part the state of its page, or of the whole viewer outside of a page. */
export const useNearestState = (part: string): StoryViewerState =>
  useContext(StoryPageContext) ?? useViewerContext(part).state;

/** The viewer around: what is on show, and the way to change it. Inside of a page it is about that page. */
export const useStoryViewer = <T extends StoryItem = StoryItem>(): StoryViewerState<T> =>
  useNearestState("useStoryViewer") as unknown as StoryViewerState<T>;
