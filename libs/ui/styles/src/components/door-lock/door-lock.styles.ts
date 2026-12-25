import "../../../out/door-lock.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const doorLockVariants = tv({
  defaultVariants: {
    size: "md",
  },
  slots: {
    base: "door-lock",
    body: "door-lock__body",
    bow: "door-lock__bow",
    button: "door-lock__button",
    glyph: "door-lock__glyph",
    groove: "door-lock__groove",
    hint: "door-lock__hint",
    live: "door-lock__live",
    retry: "door-lock__retry",
    ring: "door-lock__ring",
    run: "door-lock__run",
    status: "door-lock__status",
    text: "door-lock__text",
  },
  variants: {
    size: {
      md: {},
      sm: {
        base: "door-lock--sm",
      },
    },
  },
});

export type DoorLockVariants = VariantProps<typeof doorLockVariants>;
