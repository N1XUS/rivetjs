import { computed, onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import { For, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { composeSlotClassName } from "../compose.tsx";
import { moveFolded } from "../fold-motion.ts";
import { splitLive } from "../live.tsx";
import { ListMotionContext } from "../motion-context.ts";
import type { ElementProps } from "../part-props.ts";
import { CountContext, SLOTS, TagContext } from "./context.ts";
import type { ChosenItem, SelectedTagsCountState, SelectedTagsLabels, SelectedTagState, TagSource } from "./context.ts";
import { COUNTER } from "./keys.ts";
import { SelectedTag, SelectedTagsCount } from "./tag.tsx";

/** Props of the row of tags, the same in every field. */
export interface SelectedTagsProps<T = unknown> extends ElementProps<"span"> {
  /** Draws one tag: return the `Tag` part of the field with what you want in it. Left out, a tag shows its words. */
  children?: (tag: SelectedTagState<T>) => Content;
  /** Draws the counter: return the `TagsCount` part of the field with what you want in it. */
  renderCount?: (count: SelectedTagsCountState) => Content;
  /** What a screen reader says, in your language. */
  labels?: SelectedTagsLabels;
  /** `false`: tags are in their new places at once. @default true */
  isAnimated?: boolean;
}

/** Props of the row with the field it belongs to. */
interface SelectedTagsRowProps extends SelectedTagsProps<any> {
  /** The field the options were chosen in. */
  source: TagSource;
}

/** Tells two sets of chosen options apart. */
const signOf = (items: readonly ChosenItem[]): string => items.map(({ key, textValue }) => `${typeof key}${key}|${textValue}`).join("\n");

/** Tells whether the counter was pressed, whatever the app has drawn in it. */
const isOnCount = (event: Event): boolean => !!(event.target as Element).closest("[data-fold-count]");

/** Everything chosen in a field, in one line that never gets higher. */
export const SelectedTags = (props: SelectedTagsRowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "labels", "onClick", "onPointerDown", "renderCount", "source"]);
  const { source, renderCount } = local;
  const drawTag = local.children;
  const field = useContext(ListMotionContext);
  const row = createRef<HTMLSpanElement>();
  const beforeChange = moveFolded(
    () => untrack(row),
    () => local.isAnimated ?? field.isAnimated,
  );
  const { marks } = source;
  if (marks) {
    const here = {
      /** Gives the row itself, to look for tags in it. */
      element: () => untrack(row),
      source,
      /** Gives the words for a screen reader as they are now. */
      labels: () => untrack(() => local.labels),
    };
    marks.row = here;
    onCleanup(() => {
      if (marks.row === here) marks.row = null;
    });
  }
  let shown: string | undefined;
  const items = computed(() => {
    const next = source.items();
    const sign = signOf(next);
    if (shown !== undefined && shown !== sign) untrack(beforeChange);
    shown = sign;
    return next;
  });
  /** Tells how many digits the largest count can have, to keep room for them. */
  const digits = (): number => String(Math.max(1, items().length - 1)).length;
  const onClick = local.onClick as ((event: MouseEvent) => void) | undefined;
  const onPointerDown = local.onPointerDown as ((event: PointerEvent) => void) | undefined;
  return (
    <span
      role={source.hasCross ? "group" : undefined}
      aria-label={source.hasCross ? (local.labels?.chosen ?? "Selected") : undefined}
      data-slot="selected-tags"
      {...rest}
      ref={row}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-digits={digits()}
      data-fold=""
      onPointerDown={(event: PointerEvent) => {
        onPointerDown?.(event);
        if (source.opensOnPress && isOnCount(event)) source.showChosen(local.labels, event.target as Element);
      }}
      onClick={(event: MouseEvent) => {
        onClick?.(event);
        if (source.opensOnPress || !isOnCount(event)) return;
        event.stopPropagation();
        source.showChosen(local.labels, event.target as Element);
      }}
    >
      <For each={items()} by={(item) => item.key}>
        {(item, index) => (
          <Row item={item} index={index} total={() => items().length} source={source} labels={local.labels} drawTag={drawTag} drawCount={renderCount} />
        )}
      </For>
    </span>
  );
};

/** Props of one place in the row. */
interface RowProps {
  /** The chosen option that this tag shows. */
  item: () => ChosenItem;
  /** Its place among the chosen ones. */
  index: () => number;
  /** How many are chosen in all. */
  total: () => number;
  /** The field the option was chosen in. */
  source: TagSource;
  /** What a screen reader says. */
  labels: SelectedTagsLabels | undefined;
  /** The app's way to draw a tag. */
  drawTag: SelectedTagsProps["children"];
  /** The app's way to draw the counter. */
  drawCount: SelectedTagsProps["renderCount"];
}

/** One tag with the counter that is seen when it is the newest one folded. */
const Row = ({ item, index, total, source, labels, drawTag, drawCount }: RowProps): JSX.Element => {
  const { key } = untrack(item);
  const tag: SelectedTagState<any> = {
    key,
    text: () => item().textValue,
    value: () => item().value,
    index,
    isMarked: () => source.marks?.marked() === key,
    isRemovable: () => source.hasCross && !source.isDisabled(),
    remove: (event) => {
      if (!untrack(source.isDisabled)) source.remove(key, event);
    },
  };
  const count: SelectedTagsCountState = {
    hidden: () => index() + 1,
    total,
    isMarked: () => source.marks?.marked() === COUNTER,
  };
  /** Draws the tag, by the app or by us. */
  const face = (): Content => (drawTag && !isSlot(drawTag) ? drawTag(tag) : <SelectedTag />);
  /** Draws the counter of the tags that have no room. */
  const number = (): Content => (drawCount ? drawCount(count) : <SelectedTagsCount />);
  return (
    <span class={SLOTS.item()} style={{ order: -index() }} data-fold-item={`${typeof key}:${key}`}>
      <Provider token={TagContext} value={{ tag, labels }}>
        {untrack(face)}
      </Provider>
      <Provider token={CountContext} value={count}>
        {untrack(number)}
      </Provider>
    </span>
  );
};
