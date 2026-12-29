import { removeSelected, selectedItems, selectedKeys, selectPlaceholder, SelectStateContext, toggleSelect } from "@rivetjs/cdk/select/parts";
import type { SelectState } from "@rivetjs/cdk/select/parts";
import { untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { Show } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ChosenItem, ChosenOnly, TagSource } from "./context.ts";
import type { TagMarks } from "./keys.ts";
import { SelectedTags } from "./selected-tags.tsx";
import type { SelectedTagsProps } from "./selected-tags.tsx";

/** Props of the row in a field that keeps its state the way a Select does. */
interface TagsInSelectProps {
  /** What the app gave to the row. */
  given: SelectedTagsProps<any>;
  /** Tells whether the field takes no input. */
  isDisabled: () => boolean;
  /** Holds what the list is narrowed to. */
  only: Signal<ChosenOnly | null> | undefined;
  /** What the keys of the field work on. */
  marks: TagMarks | undefined;
  /** Tags get a cross. Not where the whole field is one button. */
  isRemovable: boolean;
}

/** The option as the tags want it: data of the app, or what was written as a list item. */
function toChosen(item: ReturnType<typeof selectedItems>[number]): ChosenItem {
  const value = "value" in item ? item.value : item;
  return { key: item.key, textValue: item.label, value: value ?? null };
}

/** The tags of `Select` and `Autocomplete`, or the placeholder while nothing is chosen. */
export const TagsInSelect = ({ given, isDisabled, isRemovable, marks, only }: TagsInSelectProps): JSX.Element | null => {
  const state = useContext(SelectStateContext) as SelectState<any> | null;
  if (!state) return null;
  const placeholder = selectPlaceholder();
  const source: TagSource = {
    items: () => selectedItems(state).map(toChosen),
    remove: (key, event) => removeSelected(state, key, event),
    hasCross: isRemovable,
    marks,
    isDisabled,
    // A field that is one button opens by itself, as soon as it is pressed.
    opensOnPress: !isRemovable,
    showChosen(labels, count) {
      if (untrack(isDisabled)) return;
      const isOpen = untrack(state.isOpen);
      if (isOpen && count && !isRemovable) return;
      only?.set({ keys: new Set(untrack(() => selectedKeys(state))), labels });
      if (!isOpen && (isRemovable || !count)) toggleSelect(state);
    },
  };
  return (
    <Show when={() => selectedItems(state).length > 0} fallback={typeof placeholder === "function" ? () => placeholder : placeholder}>
      {() => <SelectedTags {...given} source={source} />}
    </Show>
  );
};
