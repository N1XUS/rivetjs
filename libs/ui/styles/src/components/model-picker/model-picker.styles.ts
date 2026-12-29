import "../../../out/label.css";
import "../../../out/value-bubble.css";
import "../../../out/slider.css";
import "../../../out/effort-slider.css";
import "../../../out/model-picker.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const modelPickerVariants = tv({
  slots: {
    effort: "model-picker__effort",
    flag: "model-picker__flag",
    flagIcon: "model-picker__flag-icon",
    indicator: "model-picker__indicator",
    item: "model-picker__item",
    itemText: "model-picker__item-text",
    level: "model-picker__level effort-light-text",
    list: "model-picker__list",
    mark: "model-picker__mark",
    name: "model-picker__name",
    option: "model-picker__option",
    panel: "model-picker__panel",
    popover: "model-picker__popover",
    trigger: "model-picker__trigger",
  },
});

export type ModelPickerVariants = VariantProps<typeof modelPickerVariants>;
