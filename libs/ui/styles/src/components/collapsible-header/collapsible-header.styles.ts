import "../../../out/collapsible-header.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const collapsibleHeaderVariants = tv({
  defaultVariants: {
    variant: "large-title",
  },
  slots: {
    actions: "collapsible-header__actions",
    avatar: "collapsible-header__avatar",
    background: "collapsible-header__background",
    base: "collapsible-header",
    cover: "collapsible-header__cover",
    picture: "collapsible-header__picture",
    search: "collapsible-header__search",
    searchContent: "collapsible-header__search-content",
    shade: "collapsible-header__shade",
    subtitle: "collapsible-header__subtitle",
    tint: "collapsible-header__tint",
    title: "collapsible-header__title",
  },
  variants: {
    variant: {
      cover: {
        base: "collapsible-header--cover",
      },
      "large-title": {
        base: "collapsible-header--large-title",
      },
    },
  },
});

export type CollapsibleHeaderVariants = VariantProps<typeof collapsibleHeaderVariants>;
