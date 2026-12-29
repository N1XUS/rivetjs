import "../../../out/disclosure.css";
import "../../../out/context-meter.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const contextMeterVariants = tv({
  slots: {
    amount: "context-meter__amount",
    bar: "context-meter__bar",
    barPart: "context-meter__bar-part",
    cleanup: "context-meter__cleanup",
    dot: "context-meter__dot",
    footer: "context-meter__footer",
    header: "context-meter__header",
    item: "context-meter__item",
    items: "context-meter__items",
    list: "context-meter__list",
    mark: "context-meter__mark",
    name: "context-meter__name",
    panel: "context-meter__panel",
    part: "context-meter__part",
    percent: "context-meter__percent",
    popover: "context-meter__popover",
    remaining: "context-meter__remaining",
    remove: "context-meter__remove",
    row: "context-meter__row",
    share: "context-meter__share",
    track: "context-meter__track",
    title: "context-meter__title",
    trigger: "context-meter__trigger",
    used: "context-meter__used",
  },
});

export type ContextMeterVariants = VariantProps<typeof contextMeterVariants>;
