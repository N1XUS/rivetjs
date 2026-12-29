import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { TagsInSelect } from "../../utils/selected-tags/in-select.tsx";
import type { SelectedTagsProps } from "../../utils/selected-tags/index.ts";
import { SelectContext } from "./context.ts";

/** Props of the chosen options inside the field. */
export interface SelectTagsProps<T = unknown> extends SelectedTagsProps<T> {}

/** What is chosen, as tags in one line; the placeholder while there is nothing. Goes into `Select.Value`. */
export const SelectTags = <T = unknown,>(props: SelectTagsProps<T>): JSX.Element => {
  const context = useContext(SelectContext);
  return (
    <TagsInSelect
      given={props}
      marks={context.marks}
      only={context.only}
      isDisabled={() => context.isDisabled ?? false}
      isRemovable={false}
    />
  );
};
