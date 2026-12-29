import {
  comboSelectedItems,
  comboSelectedKeys,
  ComboBoxStateContext,
  isComboReadOnly,
  setComboValue,
  showComboAll,
  showComboChosen,
} from "@rivetjs/cdk/combobox";
import type { ComboBoxState } from "@rivetjs/cdk/combobox";
import { isHidden } from "@rivetjs/cdk/collections/components";
import { untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { ChosenTitle, SelectedTags } from "../../utils/selected-tags/index.ts";
import type { ChosenOnly, SelectedTagsProps, TagSource } from "../../utils/selected-tags/index.ts";
import { ComboBoxContext } from "./combo-box-context.ts";

/** State of a field that keeps several options, or one. */
type State = ComboBoxState<any, "single" | "multiple">;

/** Props of the chosen options inside the field. */
export interface ComboBoxTagsProps<T = unknown> extends SelectedTagsProps<T> {}

/** Takes one option out and leaves the others as they are. */
const takeOut = (state: State, key: string | number): void =>
  setComboValue(
    state as never,
    untrack(() => comboSelectedKeys(state as never)).filter((one) => one !== key),
  );

/** What is chosen, as tags in front of the place where you type. Goes into `ComboBox.InputGroup`, before the `Input`. */
export const ComboBoxTags = <T = unknown,>(props: ComboBoxTagsProps<T>): JSX.Element | null => {
  const state = useContext(ComboBoxStateContext) as State | null;
  const { marks, only } = useContext(ComboBoxContext);
  // The field draws its children once more only to count the options.
  if (isHidden() || !state) return null;
  const source: TagSource = {
    items: () =>
      comboSelectedItems(state as never).map((item) => ({
        key: item.key,
        textValue: item.textValue,
        value: item.value ?? null,
      })),
    remove: (key) => takeOut(state, key),
    hasCross: true,
    isDisabled: () => state.isDisabled || isComboReadOnly(state as never),
    marks,
    showChosen(labels, count) {
      if (state.isDisabled) return;
      count
        ?.closest("[data-fold]")
        ?.parentElement?.querySelector<HTMLInputElement>("input:not([type=hidden])")
        ?.focus();
      showComboChosen(state as never);
      only?.set({ keys: new Set(untrack(() => comboSelectedKeys(state as never))), labels });
    },
  };
  return <SelectedTags {...(props as SelectedTagsProps<any>)} source={source} />;
};

/** Props of the line above the list. */
interface ComboBoxChosenTitleProps {
  /** Holds what the list is narrowed to. */
  only: Signal<ChosenOnly | null>;
}

/** The line above a list that shows only what is chosen. */
export const ComboBoxChosenTitle = ({ only }: ComboBoxChosenTitleProps): JSX.Element => {
  const state = useContext(ComboBoxStateContext) as State | null;
  return <ChosenTitle only={only} onShowAll={() => state && showComboAll(state as never)} />;
};
