import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { X } from "lucide";

import { composeSlotClassName } from "../compose.tsx";
import { splitLive } from "../live.tsx";
import type { PartProps } from "../part-props.ts";
import { CountContext, SLOTS, TagContext } from "./context.ts";
import type { SelectedTagsCountState, SelectedTagState } from "./context.ts";

/** Props of one tag. Without children it shows the words of the option and, where it can be pressed, a cross. */
export interface SelectedTagProps extends PartProps<"span"> {}

/** Props of the words in a tag. Children take the place of the words of the option. */
export interface SelectedTagTextProps extends PartProps<"span"> {}

/** Props of the cross in a tag. Children take the place of our icon. */
export interface SelectedTagRemoveProps extends PartProps<"button"> {}

/** Props of the counter. Children take the place of our `+3`. */
export interface SelectedTagsCountProps extends PartProps<"span"> {}

/** The tag a component stands in, for parts of your own: its words, its data and a way to take it out. */
export function useSelectedTag<T = unknown>(): SelectedTagState<T> {
  const context = useContext(TagContext);
  if (!context) throw new Error("useSelectedTag: only inside a tag of a field (`Select.Tag`, `ComboBox.Tag`)");
  return context.tag as SelectedTagState<T>;
}

/** The numbers of the counter a component stands in. */
export function useSelectedTagsCount(): SelectedTagsCountState {
  const count = useContext(CountContext);
  if (!count) throw new Error("useSelectedTagsCount: only inside the counter of a field (`Select.TagsCount`)");
  return count;
}

/** The words of the option, cut off with dots when the field is narrower. */
export const SelectedTagText = (props: SelectedTagTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const tag = useSelectedTag();
  return (
    <span data-slot="selected-tag-text" {...rest} class={composeSlotClassName(SLOTS.text, local.class)}>
      {local.children ?? tag.text()}
    </span>
  );
};

/** Takes its tag out. The focus stays where it was, so typing goes on. */
export const SelectedTagRemove = (props: SelectedTagRemoveProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "onMouseDown"]);
  const { tag, labels } = useContext(TagContext)!;
  const onClick = local.onClick as ((event: MouseEvent) => void) | undefined;
  const onMouseDown = local.onMouseDown as ((event: MouseEvent) => void) | undefined;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={labels?.remove?.(tag.text()) ?? `Remove ${tag.text()}`}
      data-slot="selected-tag-remove"
      {...(rest as {})}
      class={composeSlotClassName(SLOTS.remove, local.class)}
      onMouseDown={(event: MouseEvent) => {
        onMouseDown?.(event);
        event.preventDefault();
      }}
      onClick={(event: MouseEvent) => {
        onClick?.(event);
        // The field around it would open its list.
        event.stopPropagation();
        tag.remove(event);
      }}
    >
      {local.children ?? <Icon icon={X} />}
    </button>
  );
};

/** One chosen option. The two boxes around the words let it change its width without a bent corner. */
export const SelectedTag = (props: SelectedTagProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const tag = useSelectedTag();
  return (
    <span class={SLOTS.tag()} data-fold-tag="">
      <span
        data-slot="selected-tag"
        {...rest}
        class={composeSlotClassName(SLOTS.body, local.class)}
        data-fold-body=""
        data-marked={tag.isMarked() ? "" : undefined}
      >
        <span class={SLOTS.words()} data-fold-words="">
          {local.children ?? <SelectedTagDefault />}
        </span>
      </span>
    </span>
  );
};

/** What a tag shows when the app gives nothing: the words and the cross. */
const SelectedTagDefault = (): JSX.Element => {
  const tag = useSelectedTag();
  return (
    <>
      <SelectedTagText />
      {tag.isRemovable() ? <SelectedTagRemove /> : null}
    </>
  );
};

/** How many tags had no room. It carries the look of the box; the row puts it in its place. */
export const SelectedTagsCount = (props: SelectedTagsCountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const count = useSelectedTagsCount();
  return (
    <span
      aria-hidden="true"
      data-slot="selected-tags-count"
      {...rest}
      class={composeSlotClassName(SLOTS.count, local.class)}
      data-fold-count=""
      data-marked={count.isMarked() ? "" : undefined}
    >
      {(local.children as Content) ?? <span data-fold-number="">{`+${count.hidden()}`}</span>}
    </span>
  );
};
