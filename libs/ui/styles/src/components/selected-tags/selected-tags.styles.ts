import "../../../out/selected-tags.css";
import type { VariantProps } from "tailwind-variants";

import { tv } from "../../utils/tv.ts";

export const selectedTagsVariants = tv({
  slots: {
    base: "selected-tags",
    item: "selected-tags__item",
    tag: "selected-tags__tag",
    body: "selected-tags__body",
    words: "selected-tags__words",
    text: "selected-tags__text",
    remove: "selected-tags__remove",
    count: "selected-tags__count",
    title: "selected-tags__title",
    showAll: "selected-tags__show-all",
  },
});

export type SelectedTagsVariants = VariantProps<typeof selectedTagsVariants>;
