import "../../../out/split-bill.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const splitBillVariants = tv({
  slots: {
    amount: "split-bill__amount",
    bar: "split-bill__bar",
    base: "split-bill",
    button: "split-bill__button",
    check: "split-bill__check",
    footer: "split-bill__footer",
    grip: "split-bill__grip",
    handle: "split-bill__handle",
    head: "split-bill__head",
    hidden: "split-bill__hidden",
    initials: "split-bill__initials",
    name: "split-bill__name",
    part: "split-bill__part",
    fill: "split-bill__fill",
    people: "split-bill__people",
    person: "split-bill__person",
    photo: "split-bill__photo",
    picture: "split-bill__picture",
    title: "split-bill__title",
    total: "split-bill__total",
  },
});

export type SplitBillVariants = VariantProps<typeof splitBillVariants>;
