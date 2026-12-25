import "../../../out/morph-icon.css";
import "../../../out/button.css";
import "../../../out/list-box-item.css";
import "../../../out/popover.css";
import "../../../out/waveform.css";
import "../../../out/mic-selector.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const micSelectorVariants = tv({
  defaultVariants: {
    variant: "split",
  },
  slots: {
    alertIcon: "mic-selector__alert-icon",
    bars: "mic-selector__bars",
    base: "mic-selector",
    dialog: "mic-selector__dialog",
    foot: "mic-selector__foot",
    indicator: "mic-selector__indicator morph-chevron",
    item: "mic-selector__item",
    itemIcon: "mic-selector__item-icon",
    itemText: "mic-selector__item-text",
    level: "mic-selector__level",
    levelLabel: "mic-selector__level-label",
    muteButton: "mic-selector__mute-button",
    muteIcon: "mic-selector__mute-icon",
    popover: "popover mic-selector__popover",
    segment: "mic-selector__segment",
    segments: "mic-selector__segments",
    status: "mic-selector__status",
    statusAction: "mic-selector__status-action",
    statusIcon: "mic-selector__status-icon",
    statusText: "mic-selector__status-text",
    trigger: "mic-selector__trigger",
    value: "mic-selector__value",
  },
  variants: {
    variant: {
      icon: {base: "mic-selector--icon"},
      select: {base: "mic-selector--select"},
      split: {base: "mic-selector--split"},
    },
  },
});

export type MicSelectorVariants = VariantProps<typeof micSelectorVariants>;
