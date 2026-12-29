import "../../../out/artifact-card.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const artifactCardVariants = tv({
  slots: {
    actions: "artifact-card__actions",
    base: "artifact-card",
    body: "artifact-card__body",
    close: "artifact-card__close",
    description: "artifact-card__description",
    frame: "artifact-card__frame",
    head: "artifact-card__head",
    icon: "artifact-card__icon",
    open: "artifact-card__open",
    surface: "artifact-card__surface",
    title: "artifact-card__title",
  },
});

export type ArtifactCardVariants = VariantProps<typeof artifactCardVariants>;
