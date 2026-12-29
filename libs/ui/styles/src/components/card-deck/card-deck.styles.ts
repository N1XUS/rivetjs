import "../../../out/card-deck.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const cardDeckVariants = tv({
  slots: {
    action: "card-deck__action",
    actions: "card-deck__actions",
    base: "card-deck",
    card: "card-deck__card",
    empty: "card-deck__empty",
    mark: "card-deck__mark",
    place: "card-deck__place",
    stack: "card-deck__stack",
  },
});

export type CardDeckVariants = VariantProps<typeof cardDeckVariants>;
