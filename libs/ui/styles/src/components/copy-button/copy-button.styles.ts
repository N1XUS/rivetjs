import "../../../out/copy-button.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const copyButtonVariants = tv({
  slots: {
    alert: "copy-button__alert",
    base: "copy-button",
    check: "copy-button__check",
    copy: "copy-button__copy",
    icon: "copy-button__icon",
  },
});

export type CopyButtonVariants = VariantProps<typeof copyButtonVariants>;
