import "../../../out/layered-card.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const layeredCardVariants = tv({
  slots: {
    arrow: "layered-card__arrow",
    back: "layered-card__back",
    bar: "layered-card__bar",
    base: "layered-card",
    card: "layered-card__card",
    close: "layered-card__close",
    handle: "layered-card__handle",
    heading: "layered-card__heading",
    indicator: "layered-card__indicator",
    label: "layered-card__label",
    refresh: "layered-card__refresh",
    ring: "layered-card__ring",
    skin: "layered-card__skin",
    status: "layered-card__status",
    stop: "layered-card__stop",
    title: "layered-card__title",
    top: "layered-card__top",
    trigger: "layered-card__trigger",
    view: "layered-card__view",
  },
});

export type LayeredCardVariants = VariantProps<typeof layeredCardVariants>;
