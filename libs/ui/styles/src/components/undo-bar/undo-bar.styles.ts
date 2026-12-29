import "../../../out/button.css";
import "../../../out/undo-bar.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const undoBarVariants = tv({
  slots: {
    base: "undo-bar",
    commit: "undo-bar__commit",
    content: "undo-bar__content",
    error: "undo-bar__error",
    label: "undo-bar__label",
    pill: "undo-bar__pill",
    ring: "undo-bar__ring",
    skin: "undo-bar__skin",
    status: "undo-bar__status",
    time: "undo-bar__time",
    track: "undo-bar__track",
    trigger: "undo-bar__trigger",
    undo: "undo-bar__undo",
  },
});

export type UndoBarVariants = VariantProps<typeof undoBarVariants>;
