import "../../../out/scene-button.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const sceneButtonVariants = tv({
  slots: {
    base: "scene-button",
    dot: "scene-button__dot",
    dots: "scene-button__dots",
    group: "scene-button-group",
    icon: "scene-button__icon",
    label: "scene-button__label",
    live: "scene-button__live",
    retry: "scene-button__retry",
    status: "scene-button__status",
  },
});

export type SceneButtonVariants = VariantProps<typeof sceneButtonVariants>;
