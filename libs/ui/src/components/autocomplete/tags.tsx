import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { TagsInSelect } from "../../utils/selected-tags/in-select.tsx";
import type { SelectedTagsProps } from "../../utils/selected-tags/index.ts";
import { AutocompleteContext } from "./context.ts";

/** Props of the chosen options inside the field. */
export interface AutocompleteTagsProps<T = unknown> extends SelectedTagsProps<T> {}

/** What is chosen, as tags in one line; the placeholder while there is nothing. Goes into `Autocomplete.Value`. */
export const AutocompleteTags = <T = unknown,>(props: AutocompleteTagsProps<T>): JSX.Element => {
  const context = useContext(AutocompleteContext);
  return (
    <TagsInSelect
      given={props}
      marks={context.marks}
      only={context.only}
      isDisabled={() => context.isDisabled ?? false}
      isRemovable={true}
    />
  );
};
