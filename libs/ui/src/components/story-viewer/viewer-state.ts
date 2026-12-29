import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { attachStoryViewer } from "@rivetjs/cdk/story-viewer";
import type { StoryPlace, StoryViewerController, StoryViewerOptions } from "@rivetjs/cdk/story-viewer";
import { signal, untrack } from "@rivetjs/reactivity";

import type { Given } from "../../utils/given.ts";
import { accessorIfLive } from "../../utils/live.tsx";
import type { StoryViewerState } from "./context.ts";
import { createStoryOrder } from "./story-order.ts";
import type { Story, StoryItem } from "./types.ts";

/** The props that say what can be shown, what is open, and who hears about it. */
export interface ViewerProps<T extends StoryItem> {
  /** May change while a story is open. Who comes after whom stays as it was when it opened. */
  stories: readonly Story<T>[];
  /** The id of the open story: a signal, or a value with `onOpenChange`. It follows the person in sight. */
  openStory?: Given<string | undefined>;
  /** Another story is in sight: one opened, or the next person came. `undefined` when the viewer closes. */
  onOpenChange?: (id: string | undefined) => void;
  /** A story was left, by going on or by closing. The ring of the face changes by itself; store it here. */
  onSeen?: (id: string) => void;
}

/** The elements of the viewer, empty until they are on the page. */
interface ViewerElements {
  /** The root, which holds the faces to open from. */
  root: () => HTMLElement | null | undefined;
  /** The layer above the page, which is there only while a story is open. */
  layer: () => HTMLElement | null | undefined;
}

/** What is on show and how it changes, see `createViewerState`. */
export type ViewerState<T extends StoryItem = StoryItem> = ReturnType<typeof createViewerState<T>>;

/** Holds what is on show and attaches the behaviour for as long as a story is open. */
export function createViewerState<T extends StoryItem>(props: ViewerProps<T>, elements: ViewerElements) {
  /** The people in sight, by index; the first one is the one whose turn it is. */
  const pages = signal<readonly number[]>([]);
  /** Which picture each person in sight shows. */
  const items = signal<Readonly<Record<number, number>>>({});
  const seen = signal<readonly string[]>([]);
  const isPaused = signal(false);
  const asked = controllable<string | undefined>(givenStory(props), undefined, (id: string | undefined) =>
    props.onOpenChange?.(id),
  );
  const order = createStoryOrder(() => props.stories);
  let controller: StoryViewerController | undefined;
  /** The person to open at, once the layer is on the page. */
  let first = 0;
  let idInSight: string | undefined;

  /** Tells the app which story is in sight, once per change. */
  const tell = (id: string | undefined): void => {
    if (id === idInSight) return;
    idInSight = id;
    setControlledValue(asked, id);
  };

  /** Draws another picture, and only the page it is on. */
  const showPlace = ({ story, item }: StoryPlace): void => {
    items.set({ ...untrack(items), [story]: item });
    const inSight = untrack(pages);
    if (inSight.length !== 1 || inSight[0] !== story) pages.set([story]);
    tell(order.idAt(story));
  };

  /** Draws a second page for the person who comes, or takes it away. */
  const showNeighbour = (story: number | undefined): void => {
    const [current] = untrack(pages);
    if (story !== undefined) items.set({ ...untrack(items), [story]: 0 });
    pages.set(story === undefined ? [current!] : [current!, story]);
  };

  /** Remembers a story as seen, so that its ring changes. */
  const markSeen = (story: number): void => {
    const id = order.idAt(story);
    if (!untrack(seen).includes(id)) seen.set([...untrack(seen), id]);
    props.onSeen?.(id);
  };

  /** Finds the face of a story when it is needed: most faces of a page never open. */
  const findFace = (story: number): HTMLElement | undefined => {
    const faces = untrack(elements.root)?.querySelectorAll<HTMLElement>("[data-story-trigger]") ?? [];
    return [...faces].find((face) => face.dataset.storyTrigger === order.idAt(story));
  };

  const options: StoryViewerOptions = {
    get storyCount() {
      return order.count();
    },
    itemCount: (story) => untrack(() => order.storyAt(story).items.length),
    durationOf: ({ story, item }) => untrack(() => order.storyAt(story).items[item]?.duration),
    faceOf: findFace,
    onMove: showPlace,
    onNeighbour: showNeighbour,
    onSeen: markSeen,
    onPausedChange: (next) => isPaused.set(next),
    onClose: () => tell(undefined),
    onClosed() {
      controller?.destroy();
      controller = undefined;
      pages.set([]);
    },
  };

  /** Attaches the behaviour to the layer that has just been placed, and opens it. */
  const begin = (): void =>
    untrack(() => {
      const layer = elements.layer();
      if (!layer || controller) return;
      controller = attachStoryViewer(layer, options);
      controller.open(first);
    });

  /** Opens a story by its id, or goes to it when the viewer is open. */
  const open = (id: string): void =>
    untrack(() => {
      if (controller?.isOpen) {
        const index = order.indexOf(id);
        if (index >= 0) controller.open(index);
        return;
      }
      if (!props.stories.some((story) => story.id === id)) return;
      // While it still closes, the pages in sight are counted in the old order.
      if (!controller || order.indexOf(id) < 0) order.renew();
      first = order.indexOf(id);
      isPaused.set(false);
      tell(id);
      if (controller) return controller.open(first);
      items.set({});
      pages.set([first]);
    });

  /** The story whose turn it is, as the app has it now. */
  const story = (): Story<T> | undefined => (pages().length ? order.storyAt(pages()[0]!) : undefined);
  /** Which picture of this story is on show. */
  const index = (): number => items()[pages()[0] ?? 0] ?? 0;
  const state: StoryViewerState<T> = {
    open,
    close: () => controller?.close(),
    next: () => controller?.step(1),
    previous: () => controller?.step(-1),
    setPaused: (next) => controller?.setPaused(next),
    isOpen: () => pages().length > 0 && asked.value() !== undefined,
    story,
    item: () => story()?.items[index()],
    index,
    count: () => story()?.items.length ?? 0,
    isPaused,
  };

  return {
    state,
    pages,
    begin,
    storyAt: order.storyAt,
    /** Which picture a person in sight shows. */
    itemOf: (person: number): number => items()[person] ?? 0,
    /** Tells whether a story was seen before, or just now. */
    isSeen: (one: Story): boolean => one.isSeen === true || seen().includes(one.id),
    /** Whether the app decides which story is open. */
    isControlled: asked.isControlled,
    /** The id of the story the app wants to be open. */
    asked: asked.value,
    /** Opens or closes when the app asks for another story than the one in sight. */
    follow(): void {
      const id = asked.value();
      if (id === idInSight) return;
      if (id === undefined) untrack(() => controller?.close());
      else open(id);
    },
    /** Lets go of the page when the component leaves it. */
    destroy: (): void => controller?.destroy(),
  };
}

/** The open story as the app gave it: a function or Signal as it is, a live value as an accessor. */
const givenStory = <T extends StoryItem>(props: ViewerProps<T>): string | undefined =>
  (typeof props.openStory === "function" ? props.openStory : accessorIfLive(props, "openStory")) as
    string | undefined;
