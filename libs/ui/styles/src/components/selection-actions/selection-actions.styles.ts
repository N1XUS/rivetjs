import "../../../out/selection-actions.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const selectionActionsVariants = tv({
  slots: {
    action: "selection-actions__action",
    bar: "selection-actions__bar",
    base: "selection-actions",
    content: "selection-actions__content",
  },
});

export type SelectionActionsVariants = VariantProps<typeof selectionActionsVariants>;
