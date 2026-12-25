// StoryViewer: stories that open out of the face that was pressed and go back into it.
// Spec: docs/design/specs/2026-12-24-small-components-design.md.
// - Behaviour is `attachStoryViewer` of `@rivetjs/cdk/story-viewer`: the way out of the face, fingers, clock, keys. This file renders
//   the people that are in sight (one, or two while one gives way to the next) and their pictures (the current one and the next).
// - The server renders the faces only.
import { Button } from "@rivetjs/cdk/button";
import { createId } from "@rivetjs/cdk/id";
import { Portal } from "@rivetjs/cdk/portal";
import { attachStoryViewer } from "@rivetjs/cdk/story-viewer";
import type { StoryPlace, StoryViewerController } from "@rivetjs/cdk/story-viewer";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import { For, Provider, ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Pause, Play, X } from "lucide";

import { storyViewerVariants } from "../../../styles/src/components/story-viewer/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";
import { SpinnerRoot } from "../spinner/spinner.tsx";

const SLOTS = storyViewerVariants();

interface StoryItem {
  /** The picture. Left out when `renderItem` draws the item. */
  src?: string;
  /** @default the text */
  alt?: string;
  /** One line at the bottom. */
  text?: string;
  /** How long it stays, in milliseconds. A video stays as long as it is. @default 4200 */
  duration?: number;
}
interface Story<T extends StoryItem = StoryItem> {
  id: string;
  /** Whose it is. */
  name: string;
  /** Their face. */
  image: string;
  items: readonly T[];
  /** Everything of it was seen before: a thin grey ring. */
  isSeen?: boolean;
}
interface StoryItemState {
  /** It is the one in sight. The next one is rendered too, so that it is there at once. */
  isCurrent: () => boolean;
  /** Stopped with the button or the space key. */
  isPaused: () => boolean;
}

interface StoryViewerContextValue {
  storyOf?: (id: string) => Story | undefined;
  isSeen?: (story: Story) => boolean;
  open?: (id: string) => void;
}
const StoryViewerContext = createContext<StoryViewerContextValue>({});

/* -------------------------------------------------------------------------------------------------
 * StoryViewer Root
 * -----------------------------------------------------------------------------------------------*/
interface StoryViewerRootProps<T extends StoryItem = StoryItem> extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  stories: readonly Story<T>[];
  /** Your own layout with one `StoryViewer.Trigger` for each story. @default all faces in a row */
  children?: Content;
  class?: string;
  /** Draws an item: a video, a card, a poll. @default the picture */
  renderItem?: (item: T, state: StoryItemState) => Content;
  /** A story was left, by going on or by closing. The ring of the face changes by itself; store it here. */
  onSeen?: (id: string) => void;
  /** The id of the story that opened, `undefined` when the viewer closes. */
  onOpenChange?: (id: string | undefined) => void;
  /** Name of a face and of the viewer. @default "Mia's story" */
  storyLabel?: (name: string) => string;
  /** @default "Pause" */
  pauseLabel?: string;
  /** @default "Go on" */
  playLabel?: string;
  /** @default "Close" */
  closeLabel?: string;
}

const StoryViewerRoot = <T extends StoryItem = StoryItem>(props: StoryViewerRootProps<T>): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "closeLabel",
    "onOpenChange",
    "onSeen",
    "pauseLabel",
    "playLabel",
    "renderItem",
    "stories",
    "storyLabel",
  ]);
  const layer = createRef<HTMLDivElement>();
  const root = createRef<HTMLDivElement>();
  const isRendered = signal(false);
  const isPaused = signal(false);
  const seen = signal<readonly string[]>([]);
  /** The people in sight, by index; the first one is the one whose turn it is. */
  const pages = signal<readonly number[]>([]);
  /** Which picture of each of them. */
  const items = signal<Readonly<Record<number, number>>>({});
  let viewer: StoryViewerController | undefined;
  let wanted = 0;

  const move = ({ story, item }: StoryPlace): void => {
    items.set({ ...untrack(items), [story]: item });
    if (untrack(pages).length !== 1 || untrack(pages)[0] !== story) pages.set([story]);
  };
  const begin = (): void =>
    untrack(() => {
      const element = layer();
      if (!element || viewer) return;
      viewer = attachStoryViewer(element, {
        get storyCount() {
          return untrack(() => local.stories.length);
        },
        itemCount: (story) => untrack(() => local.stories[story]?.items.length ?? 0),
        durationOf: ({ story, item }) => untrack(() => local.stories[story]?.items[item]?.duration),
        // Looked for when it is needed: most faces of a page never run.
        faceOf: (story) =>
          untrack(() => {
            const id = local.stories[story]?.id;
            const faces = root()?.querySelectorAll<HTMLElement>("[data-story-trigger]") ?? [];
            return [...faces].find((face) => face.getAttribute("data-story-trigger") === id);
          }),
        onMove: move,
        onNeighbour(story) {
          const [current] = untrack(pages);
          if (story !== undefined) items.set({ ...untrack(items), [story]: 0 });
          pages.set(story === undefined ? [current!] : [current!, story]);
        },
        onSeen(story) {
          const id = untrack(() => local.stories[story]!.id);
          if (!untrack(seen).includes(id)) seen.set([...untrack(seen), id]);
          local.onSeen?.(id);
        },
        onPausedChange: (next) => isPaused.set(next),
        onClose: () => local.onOpenChange?.(undefined),
        onClosed() {
          viewer?.destroy();
          viewer = undefined;
          isRendered.set(false);
        },
      });
      viewer.open(wanted);
    });
  const open = (id: string): void =>
    untrack(() => {
      wanted = local.stories.findIndex((story) => story.id === id);
      if (wanted < 0 || viewer?.isOpen) return;
      isPaused.set(false);
      local.onOpenChange?.(id);
      if (viewer) return viewer.open(wanted);
      items.set({});
      pages.set([wanted]);
      isRendered.set(true);
    });
  onCleanup(() => viewer?.destroy());

  const storyLabel = (name: string): string => (local.storyLabel ?? ((whose: string) => `${whose}'s story`))(name);
  const current = (): Story<T> | undefined => local.stories[pages()[0] ?? 0];

  return (
    <div {...rest} ref={root} class={composeSlotClassName(SLOTS.base, local.class)} data-slot="story-viewer">
      <Provider
        token={StoryViewerContext}
        value={{
          storyOf: (id) => local.stories.find((story) => story.id === id),
          isSeen: (story) => story.isSeen === true || seen().includes(story.id),
          open,
        }}
      >
        {local.children ?? (
          <For each={local.stories} by={(story) => story.id}>
            {(story) => <StoryViewerTrigger story={story().id} aria-label={storyLabel(story().name)} />}
          </For>
        )}
      </Provider>
      <Show when={isRendered()}>
        {() => (
          <Portal onPlaced={begin}>
            <div ref={layer} class={SLOTS.layer()} data-slot="story-viewer-layer" data-story-viewer="">
              <div class={SLOTS.veil()} data-story-veil="" />
              <div class={SLOTS.mover()} data-story-mover="">
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label={storyLabel(current()?.name ?? "")}
                  tabIndex={-1}
                  class={SLOTS.frame()}
                  data-slot="story-viewer-frame"
                  data-story-frame=""
                >
                  <div class={SLOTS.pages()} data-story-pages="">
                    <For each={pages()} by={(index) => index}>
                      {(index) => (
                        <StoryPage
                          index={untrack(index)}
                          story={local.stories[untrack(index)]!}
                          item={() => items()[untrack(index)] ?? 0}
                          isPaused={isPaused}
                          renderItem={local.renderItem as StoryPageProps["renderItem"]}
                        />
                      )}
                    </For>
                  </div>
                  <div class={SLOTS.controls()} data-slot="story-viewer-controls" data-story-labels="">
                    <Button
                      class={SLOTS.button()}
                      aria-label={isPaused() ? (local.playLabel ?? "Go on") : (local.pauseLabel ?? "Pause")}
                      data-slot="story-viewer-pause"
                      onPress={() => viewer?.setPaused(!untrack(isPaused))}
                    >
                      <Show when={isPaused()} fallback={<Icon icon={Pause} />}>
                        <Icon icon={Play} />
                      </Show>
                    </Button>
                    <Button class={SLOTS.button()} aria-label={local.closeLabel ?? "Close"} data-slot="story-viewer-close" onPress={() => viewer?.close()}>
                      <Icon icon={X} />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Portal>
        )}
      </Show>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * One person
 * -----------------------------------------------------------------------------------------------*/
interface StoryPageProps {
  index: number;
  story: Story;
  item: () => number;
  isPaused: () => boolean;
  renderItem?: (item: StoryItem, state: StoryItemState) => Content;
}

const StoryPage = (props: StoryPageProps): JSX.Element => {
  const { index, story, item, isPaused, renderItem } = props;
  const id = createId();
  const text = (): string | undefined => story.items[item()]?.text;
  /** The one in sight and the next, so that it is there at once. */
  const near = (): number[] => story.items.map((_, i) => i).filter((i) => i === item() || i === item() + 1);
  return (
    <div class={SLOTS.page()} data-slot="story-viewer-page" data-story-page={String(index)}>
      <For each={near()} by={(i) => i}>
        {(each) => {
          const i = untrack(each);
          const what = story.items[i]!;
          const isCurrent = (): boolean => item() === i;
          return (
            <div class={SLOTS.picture()} data-story-picture="" data-current={isCurrent() ? "" : undefined}>
              {renderItem ? renderItem(what, { isCurrent, isPaused }) : <img src={what.src} alt={what.alt ?? what.text ?? ""} draggable={false} />}
            </div>
          );
        }}
      </For>
      <SpinnerRoot class={SLOTS.spinner()} role="presentation" aria-label={undefined} data-slot="story-viewer-spinner" />
      <div class={SLOTS.top()} data-story-labels="">
        <div class={SLOTS.bars()} aria-hidden="true">
          <For each={story.items} by={(_, i) => i}>
            {(_, i) => (
              <span class={SLOTS.bar()}>
                <span class={SLOTS.fill()} data-story-bar="" data-current={i() === item() ? "" : undefined} data-done={i() < item() ? "" : undefined} />
              </span>
            )}
          </For>
        </div>
        <div class={SLOTS.who()}>
          <img class={SLOTS.avatar()} src={story.image} alt="" draggable={false} />
          <span>{story.name}</span>
        </div>
      </div>
      <Show when={text()}>
        <p id={id} class={SLOTS.caption()} data-slot="story-viewer-caption" data-story-labels="" aria-live={isPaused() ? "polite" : "off"}>
          {text()}
        </p>
      </Show>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * StoryViewer Trigger
 * -----------------------------------------------------------------------------------------------*/
interface StoryViewerTriggerProps extends Omit<JSX.IntrinsicElements["button"], "class" | "children" | "ref" | "type"> {
  /** The id of the story. */
  story: string;
  /** Your own content. Put `data-story-face` on the round part the viewer opens from. @default the face in its ring, and the name */
  children?: Content;
  class?: string;
}

const StoryViewerTrigger = (props: StoryViewerTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "onPointerDown", "story"]);
  const context = useContext(StoryViewerContext);
  const story = (): Story | undefined => context.storyOf?.(local.story);
  const isSeen = (): boolean => {
    const own = story();
    return own !== undefined && context.isSeen?.(own) === true;
  };
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      {...rest}
      class={composeSlotClassName(SLOTS.trigger, local.class)}
      data-slot="story-viewer-trigger"
      data-story-trigger={local.story}
      data-seen={isSeen() ? "" : undefined}
      onPointerDown={(event) => {
        local.onPointerDown?.(event);
        // The first picture has the time of the press to load.
        const src = untrack(story)?.items[0]?.src;
        if (src) new Image().src = src;
      }}
      onClick={(event) => {
        local.onClick?.(event);
        context.open?.(untrack(() => local.story));
      }}
    >
      {local.children ?? (
        <>
          <span class={SLOTS.face()}>
            <img src={story()?.image} alt="" data-story-face="" draggable={false} />
          </span>
          <span class={SLOTS.name()}>{story()?.name}</span>
        </>
      )}
    </button>
  );
};

export { StoryViewerRoot, StoryViewerTrigger };
export type { Story, StoryItem, StoryItemState, StoryViewerRootProps, StoryViewerTriggerProps };
