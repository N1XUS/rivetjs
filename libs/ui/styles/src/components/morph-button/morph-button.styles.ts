import "../../../out/morph-button.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const morphButtonVariants = tv({
  defaultVariants: {
    align: "center",
    side: "center",
  },
  slots: {
    amount: "morph-button__amount",
    bar: "morph-button__bar",
    base: "morph-button",
    card: "morph-button__card",
    disc: "morph-button__disc",
    done: "morph-button__done",
    error: "morph-button__error",
    fill: "morph-button__fill",
    icon: "morph-button__icon",
    idle: "morph-button__idle",
    item: "morph-button__item",
    label: "morph-button__label",
    loader: "morph-button__loader",
    place: "morph-button__place",
    reason: "morph-button__reason",
    retry: "morph-button__retry",
    room: "morph-button__room",
    shape: "morph-button__shape",
    size: "morph-button__size",
    status: "morph-button__status",
    thumbnail: "morph-button__thumbnail",
    word: "morph-button__word",
    words: "morph-button__words",
  },
  variants: {
    align: {
      center: {
        base: "morph-button--align-center",
      },
      end: {
        base: "morph-button--align-end",
      },
      start: {
        base: "morph-button--align-start",
      },
    },
    side: {
      bottom: {
        base: "morph-button--side-bottom",
      },
      center: {
        base: "morph-button--side-center",
      },
      top: {
        base: "morph-button--side-top",
      },
    },
  },
});

export type MorphButtonVariants = VariantProps<typeof morphButtonVariants>;
